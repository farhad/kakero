package com.kakero

import java.time.Instant
import java.util.UUID
import kotlin.random.Random

data class RoundResolution(
  val kickerZone: Int,
  val keeperZone: Int,
  val scored: Boolean,
  val kickerPoint: Int,
  val keeperPoint: Int
)

data class MatchSummary(
  val matchId: String,
  val playerOneId: String,
  val playerTwoId: String?,
  val opponentType: String,
  val playerOneScore: Int,
  val playerTwoScore: Int,
  val winnerId: String?
)

data class PersistedRound(
  val matchId: String,
  val roundNumber: Int,
  val kickerId: String,
  val keeperId: String,
  val kickerZone: Int,
  val keeperZone: Int,
  val scored: Boolean
)

data class LeaderboardRow(
  val playerId: String,
  val wins: Int,
  val goals: Int,
  val saves: Int,
  val paidEligible: Boolean
)

data class LiveMatch(
  val matchId: String,
  val playerOneId: String,
  val playerTwoId: String?,
  val opponentType: String,
  val round: Int,
  val playerOneScore: Int,
  val playerTwoScore: Int,
  val playerOneGoals: Int,
  val playerTwoGoals: Int,
  val playerOneSaves: Int,
  val playerTwoSaves: Int,
  val playerOneChoice: Int?,
  val playerTwoChoice: Int?,
  val createdAt: Long
) {
  fun roleFor(playerId: String): String {
    val playerOneKicks = round % 2 == 1
    return if ((playerId == playerOneId && playerOneKicks) || (playerId == playerTwoId && !playerOneKicks)) "kicker" else "keeper"
  }

  fun isParticipant(playerId: String): Boolean = playerId == playerOneId || playerId == playerTwoId
}

object GameEngine {
  fun newMatch(playerOneId: String, playerTwoId: String?): LiveMatch {
    return LiveMatch(
      matchId = UUID.randomUUID().toString(),
      playerOneId = playerOneId,
      playerTwoId = playerTwoId,
      opponentType = if (playerTwoId == null) "cpu" else "pvp",
      round = 1,
      playerOneScore = 0,
      playerTwoScore = 0,
      playerOneGoals = 0,
      playerTwoGoals = 0,
      playerOneSaves = 0,
      playerTwoSaves = 0,
      playerOneChoice = null,
      playerTwoChoice = null,
      createdAt = Instant.now().toEpochMilli()
    )
  }

  fun resolve(kickerZone: Int, keeperZone: Int): RoundResolution {
    require(kickerZone in 1..9)
    require(keeperZone in 1..9)
    val scored = kickerZone != keeperZone
    return RoundResolution(kickerZone, keeperZone, scored, if (scored) 1 else 0, if (scored) 0 else 1)
  }

  fun cpuZone(seed: Int = Random.nextInt()): Int {
    val normalized = (seed % 9 + 9) % 9
    return normalized + 1
  }

  fun applyRound(match: LiveMatch, playerOneChoice: Int, playerTwoChoice: Int): Pair<LiveMatch, PersistedRound> {
    val playerOneKicks = match.round % 2 == 1
    val kickerId = if (playerOneKicks) match.playerOneId else match.playerTwoId ?: "cpu"
    val keeperId = if (playerOneKicks) match.playerTwoId ?: "cpu" else match.playerOneId
    val kickerZone = if (playerOneKicks) playerOneChoice else playerTwoChoice
    val keeperZone = if (playerOneKicks) playerTwoChoice else playerOneChoice
    val result = resolve(kickerZone, keeperZone)
    val playerOneGetsPoint = if (playerOneKicks) result.kickerPoint else result.keeperPoint
    val playerTwoGetsPoint = if (playerOneKicks) result.keeperPoint else result.kickerPoint
    val updated = match.copy(
      round = match.round + 1,
      playerOneScore = match.playerOneScore + playerOneGetsPoint,
      playerTwoScore = match.playerTwoScore + playerTwoGetsPoint,
      playerOneGoals = match.playerOneGoals + if (playerOneKicks && result.scored) 1 else 0,
      playerTwoGoals = match.playerTwoGoals + if (!playerOneKicks && result.scored) 1 else 0,
      playerOneSaves = match.playerOneSaves + if (!playerOneKicks && !result.scored) 1 else 0,
      playerTwoSaves = match.playerTwoSaves + if (playerOneKicks && !result.scored) 1 else 0,
      playerOneChoice = null,
      playerTwoChoice = null
    )
    val persistedRound = PersistedRound(
      match.matchId,
      match.round,
      kickerId,
      keeperId,
      kickerZone,
      keeperZone,
      result.scored
    )
    return updated to persistedRound
  }

  fun isComplete(match: LiveMatch): Boolean = match.round > 5

  fun winner(match: LiveMatch): String? {
    return when {
      match.playerOneScore > match.playerTwoScore -> match.playerOneId
      match.playerTwoScore > match.playerOneScore -> match.playerTwoId
      else -> null
    }
  }
}
