package com.kakero

import io.vertx.core.json.JsonObject
import io.vertx.kotlin.coroutines.coAwait
import io.vertx.redis.client.RedisAPI
import io.vertx.redis.client.Response
import kotlinx.coroutines.delay

class MatchmakingService(
  private val redis: RedisAPI,
  private val matchRepository: MatchRepository,
  private val leaderboardRepository: LeaderboardRepository,
  private val passRepository: PassRepository,
  private val config: AppConfig
) {
  suspend fun join(playerId: String): JoinResult {
    matchRepository.ensurePlayer(playerId)
    val activePass = passRepository.hasActivePass(playerId)
    val plays = if (activePass) 0 else matchRepository.incrementQuota(playerId)
    if (!activePass && plays > config.freeMatchesPerDay) {
      return JoinResult.QuotaExceeded(config.freeMatchesPerDay)
    }

    val waiting = redis.lpop(listOf("queue:players")).coAwait()?.toString()
    if (waiting != null && waiting != playerId) {
      val match = GameEngine.newMatch(waiting, playerId)
      saveLiveMatch(match)
      redis.hset(listOf("player:match", waiting, match.matchId)).coAwait()
      redis.hset(listOf("player:match", playerId, match.matchId)).coAwait()
      return JoinResult.Matched(match)
    }

    redis.rpush(listOf("queue:players", playerId)).coAwait()
    redis.set(listOf("queue:joined:$playerId", System.currentTimeMillis().toString(), "EX", "8")).coAwait()
    return JoinResult.Waiting
  }

  suspend fun activeMatchFor(playerId: String): LiveMatch? {
    val matchId = redis.hget("player:match", playerId).coAwait()?.toString() ?: return null
    return loadLiveMatch(matchId)
  }

  suspend fun choose(playerId: String, zone: Int): ChoiceResult {
    if (zone !in 1..9) return ChoiceResult.Rejected("Choose one of the 9 goal zones.")
    val match = activeMatchFor(playerId) ?: return ChoiceResult.Rejected("No active match.")
    if (!match.isParticipant(playerId)) return ChoiceResult.Rejected("Not in this match.")

    val withChoice = if (playerId == match.playerOneId) {
      match.copy(playerOneChoice = zone)
    } else {
      match.copy(playerTwoChoice = zone)
    }

    val ready = withChoice.playerOneChoice != null && (withChoice.playerTwoChoice != null || withChoice.opponentType == "cpu")
    if (!ready) {
      saveLiveMatch(withChoice)
      return ChoiceResult.Pending(withChoice)
    }

    val playerTwoChoice = withChoice.playerTwoChoice ?: GameEngine.cpuZone()
    val (updated, round) = GameEngine.applyRound(withChoice, withChoice.playerOneChoice ?: GameEngine.cpuZone(), playerTwoChoice)
    saveMatchSnapshot(withChoice)
    matchRepository.saveRound(round)

    if (GameEngine.isComplete(updated)) {
      complete(updated)
      return ChoiceResult.Complete(updated)
    }

    saveLiveMatch(updated)
    return ChoiceResult.Resolved(updated, round)
  }

  suspend fun leaderboard(): List<LeaderboardRow> = leaderboardRepository.top(10)

  suspend fun startCpuFallbackLoop() {
    while (true) {
      delay(1000)
      val playerId = redis.lpop(listOf("queue:players")).coAwait()?.toString()
      if (playerId != null) {
        val joined = redis.get("queue:joined:$playerId").coAwait()
        if (joined == null) {
          val match = GameEngine.newMatch(playerId, null)
          saveLiveMatch(match)
          redis.hset(listOf("player:match", playerId, match.matchId)).coAwait()
        } else {
          redis.rpush(listOf("queue:players", playerId)).coAwait()
        }
      }
    }
  }

  private suspend fun complete(match: LiveMatch) {
    val winnerId = GameEngine.winner(match)
    matchRepository.saveMatch(
      MatchSummary(
        match.matchId,
        match.playerOneId,
        match.playerTwoId,
        match.opponentType,
        match.playerOneScore,
        match.playerTwoScore,
        winnerId
      )
    )
    leaderboardRepository.record(
      match.playerOneId,
      winnerId == match.playerOneId,
      match.playerOneGoals,
      match.playerOneSaves,
      passRepository.hasActivePass(match.playerOneId)
    )
    match.playerTwoId?.let {
      leaderboardRepository.record(
        it,
        winnerId == it,
        match.playerTwoGoals,
        match.playerTwoSaves,
        passRepository.hasActivePass(it)
      )
    }
    redis.del(listOf("match:${match.matchId}", "player:match:${match.playerOneId}")).coAwait()
    match.playerTwoId?.let { redis.del(listOf("player:match:$it")).coAwait() }
  }

  private suspend fun saveMatchSnapshot(match: LiveMatch) {
    matchRepository.saveMatch(
      MatchSummary(
        match.matchId,
        match.playerOneId,
        match.playerTwoId,
        match.opponentType,
        match.playerOneScore,
        match.playerTwoScore,
        null
      )
    )
  }

  private suspend fun saveLiveMatch(match: LiveMatch) {
    redis.set(listOf("match:${match.matchId}", match.toJson().encode(), "EX", "900")).coAwait()
  }

  private suspend fun loadLiveMatch(matchId: String): LiveMatch? {
    val response: Response = redis.get("match:$matchId").coAwait() ?: return null
    return JsonObject(response.toString()).toLiveMatch()
  }

  private fun LiveMatch.toJson(): JsonObject {
    return JsonObject()
      .put("matchId", matchId)
      .put("playerOneId", playerOneId)
      .put("playerTwoId", playerTwoId)
      .put("opponentType", opponentType)
      .put("round", round)
      .put("playerOneScore", playerOneScore)
      .put("playerTwoScore", playerTwoScore)
      .put("playerOneGoals", playerOneGoals)
      .put("playerTwoGoals", playerTwoGoals)
      .put("playerOneSaves", playerOneSaves)
      .put("playerTwoSaves", playerTwoSaves)
      .put("playerOneChoice", playerOneChoice)
      .put("playerTwoChoice", playerTwoChoice)
      .put("createdAt", createdAt)
  }

  private fun JsonObject.toLiveMatch(): LiveMatch {
    return LiveMatch(
      getString("matchId"),
      getString("playerOneId"),
      getString("playerTwoId"),
      getString("opponentType"),
      getInteger("round"),
      getInteger("playerOneScore"),
      getInteger("playerTwoScore"),
      getInteger("playerOneGoals"),
      getInteger("playerTwoGoals"),
      getInteger("playerOneSaves"),
      getInteger("playerTwoSaves"),
      getInteger("playerOneChoice"),
      getInteger("playerTwoChoice"),
      getLong("createdAt")
    )
  }
}

sealed class JoinResult {
  data object Waiting : JoinResult()
  data class Matched(val match: LiveMatch) : JoinResult()
  data class QuotaExceeded(val limit: Int) : JoinResult()
}

sealed class ChoiceResult {
  data class Pending(val match: LiveMatch) : ChoiceResult()
  data class Resolved(val match: LiveMatch, val round: PersistedRound) : ChoiceResult()
  data class Complete(val match: LiveMatch) : ChoiceResult()
  data class Rejected(val message: String) : ChoiceResult()
}
