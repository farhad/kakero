package com.kakero

import kotlin.test.Test
import kotlin.test.assertEquals

class AppConfigTest {
  @Test
  fun `given defaults when config is loaded then redis and postgres defaults are present`() {
    val config = AppConfig.fromEnv()

    assertEquals(8080, config.port)
    assertEquals("localhost", config.redisHost)
    assertEquals("localhost", config.postgresHost)
  }
}
