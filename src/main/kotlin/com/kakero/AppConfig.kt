package com.kakero

data class AppConfig(
  val port: Int,
  val postgresHost: String,
  val postgresPort: Int,
  val postgresDatabase: String,
  val postgresUser: String,
  val postgresPassword: String,
  val redisHost: String,
  val redisPort: Int,
  val freeMatchesPerDay: Int
) {
  companion object {
    fun fromEnv(): AppConfig {
      return AppConfig(
        port = envInt("PORT", 8080),
        postgresHost = env("POSTGRES_HOST", "localhost"),
        postgresPort = envInt("POSTGRES_PORT", 5432),
        postgresDatabase = env("POSTGRES_DB", "kakero"),
        postgresUser = env("POSTGRES_USER", "kakero"),
        postgresPassword = env("POSTGRES_PASSWORD", "kakero"),
        redisHost = env("REDIS_HOST", "localhost"),
        redisPort = envInt("REDIS_PORT", 6379),
        freeMatchesPerDay = envInt("FREE_MATCHES_PER_DAY", 5)
      )
    }

    private fun env(key: String, fallback: String): String = System.getenv(key)?.takeIf { it.isNotBlank() } ?: fallback

    private fun envInt(key: String, fallback: Int): Int = env(key, fallback.toString()).toInt()
  }
}
