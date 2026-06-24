package com.kakero

import io.vertx.core.Vertx
import io.vertx.kotlin.coroutines.CoroutineVerticle
import io.vertx.kotlin.coroutines.coAwait
import io.vertx.kotlin.coroutines.dispatcher
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking

fun main() {
  val vertx = Vertx.vertx()
  runBlocking {
    vertx.deployVerticle(KakeroVerticle()).coAwait()
  }
}

class KakeroVerticle : CoroutineVerticle() {
  override suspend fun start() {
    val config = AppConfig.fromEnv()
    val dependencies = AppDependencies.create(vertx, config)
    dependencies.schema.ensure()
    val router = AppRouter(vertx, config, dependencies).create()

    vertx.createHttpServer()
      .requestHandler(router)
      .listen(config.port, "0.0.0.0")
      .coAwait()

    println("Kakero listening on ${config.port}")

    launch(vertx.dispatcher()) {
      dependencies.matchmaking.startCpuFallbackLoop()
    }
  }
}
