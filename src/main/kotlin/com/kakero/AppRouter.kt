package com.kakero

import io.vertx.core.Vertx
import io.vertx.core.http.ServerWebSocket
import io.vertx.core.json.JsonArray
import io.vertx.core.json.JsonObject
import io.vertx.ext.web.Router
import io.vertx.ext.web.RoutingContext
import io.vertx.ext.web.handler.BodyHandler
import io.vertx.ext.web.handler.StaticHandler
import io.vertx.kotlin.coroutines.coAwait
import io.vertx.kotlin.coroutines.dispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import java.util.UUID

class AppRouter(
  private val vertx: Vertx,
  private val config: AppConfig,
  private val dependencies: AppDependencies
) {
  private val scope = CoroutineScope(vertx.dispatcher())

  fun create(): Router {
    val router = Router.router(vertx)
    router.route("/api/*").handler(BodyHandler.create())
    router.get("/api/health").handler { it.json(JsonObject().put("ok", true).put("redis", "enabled").put("database", "postgres")) }
    router.get("/api/leaderboard").handler { context ->
      scope.launch {
        val rows = dependencies.matchmaking.leaderboard()
        context.json(JsonArray(rows.map {
          JsonObject()
            .put("playerId", it.playerId.take(8))
            .put("wins", it.wins)
            .put("goals", it.goals)
            .put("saves", it.saves)
            .put("paidEligible", it.paidEligible)
        }))
      }
    }
    router.post("/api/passes/checkout").handler { context ->
      val body = context.body().asJsonObject()
      val kind = body.getString("kind", "day")
      val amount = if (kind == "week") 500 else 100
      context.json(
        JsonObject()
          .put("checkoutReady", false)
          .put("provider", "stripe")
          .put("amountCents", amount)
          .put("message", "Stripe Checkout wiring point for production payments.")
      )
    }
    router.route("/ws/play").handler { context -> handleSocket(context) }
    router.route().handler(StaticHandler.create("webroot").setIndexPage("index.html"))
    router.route().handler { context -> context.reroute("/index.html") }
    return router
  }

  private fun handleSocket(context: RoutingContext) {
    context.request().toWebSocket().onSuccess { socket ->
      val playerId = context.request().getParam("playerId")?.takeIf { it.isNotBlank() } ?: UUID.randomUUID().toString()
      socket.write(JsonObject().put("type", "hello").put("playerId", playerId))
      socket.handler { buffer ->
        scope.launch {
          val message = JsonObject(buffer.toString())
          when (message.getString("type")) {
            "join" -> join(socket, playerId)
            "choose" -> choose(socket, playerId, message.getInteger("zone", 0))
            "state" -> state(socket, playerId)
            else -> socket.write(JsonObject().put("type", "error").put("message", "Unknown action."))
          }
        }
      }
    }.onFailure {
      context.response().setStatusCode(400).end("WebSocket upgrade failed")
    }
  }

  private suspend fun join(socket: ServerWebSocket, playerId: String) {
    when (val result = dependencies.matchmaking.join(playerId)) {
      JoinResult.Waiting -> socket.write(JsonObject().put("type", "waiting"))
      is JoinResult.Matched -> socket.write(JsonObject().put("type", "matched").put("match", matchJson(result.match, playerId)))
      is JoinResult.QuotaExceeded -> socket.write(
        JsonObject()
          .put("type", "quota")
          .put("limit", result.limit)
          .put("dayPass", 100)
          .put("weekPass", 500)
      )
    }
  }

  private suspend fun choose(socket: ServerWebSocket, playerId: String, zone: Int) {
    when (val result = dependencies.matchmaking.choose(playerId, zone)) {
      is ChoiceResult.Pending -> socket.write(JsonObject().put("type", "pending").put("match", matchJson(result.match, playerId)))
      is ChoiceResult.Resolved -> socket.write(
        JsonObject()
          .put("type", "round")
          .put("match", matchJson(result.match, playerId))
          .put("round", roundJson(result.round))
      )
      is ChoiceResult.Complete -> socket.write(JsonObject().put("type", "complete").put("match", matchJson(result.match, playerId)))
      is ChoiceResult.Rejected -> socket.write(JsonObject().put("type", "error").put("message", result.message))
    }
  }

  private suspend fun state(socket: ServerWebSocket, playerId: String) {
    val match = dependencies.matchmaking.activeMatchFor(playerId)
    socket.write(JsonObject().put("type", "state").put("match", match?.let { matchJson(it, playerId) }))
  }

  private fun ServerWebSocket.write(json: JsonObject) {
    writeTextMessage(json.encode())
  }

  private fun RoutingContext.json(json: Any) {
    response().putHeader("content-type", "application/json").end(
      when (json) {
        is JsonObject -> json.encode()
        is JsonArray -> json.encode()
        else -> JsonObject.mapFrom(json).encode()
      }
    )
  }

  private fun matchJson(match: LiveMatch, playerId: String): JsonObject {
    return JsonObject()
      .put("matchId", match.matchId)
      .put("role", match.roleFor(playerId))
      .put("round", match.round)
      .put("playerScore", if (playerId == match.playerOneId) match.playerOneScore else match.playerTwoScore)
      .put("opponentScore", if (playerId == match.playerOneId) match.playerTwoScore else match.playerOneScore)
      .put("opponentType", match.opponentType)
      .put("complete", GameEngine.isComplete(match))
      .put("winner", GameEngine.winner(match)?.let { if (it == playerId) "player" else "opponent" } ?: "draw")
  }

  private fun roundJson(round: PersistedRound): JsonObject {
    return JsonObject()
      .put("matchId", round.matchId)
      .put("roundNumber", round.roundNumber)
      .put("kickerId", round.kickerId.take(8))
      .put("keeperId", round.keeperId.take(8))
      .put("kickerZone", round.kickerZone)
      .put("keeperZone", round.keeperZone)
      .put("scored", round.scored)
  }
}
