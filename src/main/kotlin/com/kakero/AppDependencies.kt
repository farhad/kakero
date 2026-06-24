package com.kakero

import io.vertx.core.Vertx
import io.vertx.pgclient.PgConnectOptions
import io.vertx.redis.client.Redis
import io.vertx.redis.client.RedisAPI
import io.vertx.redis.client.RedisOptions
import io.vertx.sqlclient.PoolOptions
import io.vertx.sqlclient.SqlClient
import io.vertx.sqlclient.Tuple
import io.vertx.kotlin.coroutines.coAwait

class AppDependencies(
  val postgres: SqlClient,
  val redis: RedisAPI,
  val schema: Schema,
  val matchRepository: MatchRepository,
  val passRepository: PassRepository,
  val leaderboardRepository: LeaderboardRepository,
  val matchmaking: MatchmakingService
) {
  companion object {
    fun create(vertx: Vertx, config: AppConfig): AppDependencies {
      val postgres = io.vertx.pgclient.PgPool.client(
        vertx,
        PgConnectOptions()
          .setHost(config.postgresHost)
          .setPort(config.postgresPort)
          .setDatabase(config.postgresDatabase)
          .setUser(config.postgresUser)
          .setPassword(config.postgresPassword),
        PoolOptions().setMaxSize(12)
      )
      val redis = RedisAPI.api(
        Redis.createClient(
          vertx,
          RedisOptions().setConnectionString("redis://${config.redisHost}:${config.redisPort}")
        )
      )
      val schema = Schema(postgres)
      val matchRepository = MatchRepository(postgres)
      val passRepository = PassRepository(postgres)
      val leaderboardRepository = LeaderboardRepository(postgres)
      val matchmaking = MatchmakingService(redis, matchRepository, leaderboardRepository, passRepository, config)

      return AppDependencies(
        postgres,
        redis,
        schema,
        matchRepository,
        passRepository,
        leaderboardRepository,
        matchmaking
      )
    }
  }
}

class Schema(private val postgres: SqlClient) {
  suspend fun ensure() {
    val statements = listOf(
      """create table if not exists players (
        id text primary key,
        created_at timestamptz not null default now()
      )""",
      """create table if not exists passes (
        id bigserial primary key,
        player_id text not null references players(id),
        kind text not null,
        starts_at timestamptz not null default now(),
        expires_at timestamptz not null,
        created_at timestamptz not null default now()
      )""",
      """create table if not exists matches (
        id text primary key,
        player_one_id text not null references players(id),
        player_two_id text,
        opponent_type text not null,
        player_one_score int not null,
        player_two_score int not null,
        winner_id text,
        created_at timestamptz not null default now()
      )""",
      """create table if not exists rounds (
        id bigserial primary key,
        match_id text not null references matches(id),
        round_number int not null,
        kicker_id text not null,
        keeper_id text not null,
        kicker_zone int not null,
        keeper_zone int not null,
        scored boolean not null,
        created_at timestamptz not null default now()
      )""",
      """create table if not exists leaderboard_entries (
        player_id text not null references players(id),
        week_start date not null,
        wins int not null default 0,
        goals int not null default 0,
        saves int not null default 0,
        paid_eligible boolean not null default false,
        updated_at timestamptz not null default now(),
        primary key (player_id, week_start)
      )""",
      """create table if not exists free_play_quotas (
        player_id text not null references players(id),
        play_date date not null default current_date,
        matches_played int not null default 0,
        primary key (player_id, play_date)
      )""",
      """create table if not exists payment_events (
        id text primary key,
        player_id text not null references players(id),
        kind text not null,
        amount_cents int not null,
        created_at timestamptz not null default now()
      )""",
      """create table if not exists abuse_events (
        id bigserial primary key,
        player_id text,
        reason text not null,
        created_at timestamptz not null default now()
      )"""
    )
    for (statement in statements) {
      postgres.query(statement).execute().coAwait()
    }
  }
}

class MatchRepository(private val postgres: SqlClient) {
  suspend fun ensurePlayer(playerId: String) {
    postgres.preparedQuery("insert into players(id) values ($1) on conflict do nothing")
      .execute(Tuple.of(playerId))
      .coAwait()
  }

  suspend fun incrementQuota(playerId: String): Int {
    ensurePlayer(playerId)
    val rows = postgres.preparedQuery(
      """
      insert into free_play_quotas(player_id, play_date, matches_played)
      values ($1, current_date, 1)
      on conflict (player_id, play_date)
      do update set matches_played = free_play_quotas.matches_played + 1
      returning matches_played
      """.trimIndent()
    ).execute(Tuple.of(playerId)).coAwait()
    return rows.first().getInteger("matches_played")
  }

  suspend fun saveMatch(summary: MatchSummary) {
    ensurePlayer(summary.playerOneId)
    summary.playerTwoId?.let { ensurePlayer(it) }
    postgres.preparedQuery(
      """
      insert into matches(id, player_one_id, player_two_id, opponent_type, player_one_score, player_two_score, winner_id)
      values ($1, $2, $3, $4, $5, $6, $7)
      on conflict (id)
      do update set
        player_one_score = excluded.player_one_score,
        player_two_score = excluded.player_two_score,
        winner_id = excluded.winner_id
      """.trimIndent()
    ).execute(
      Tuple.of(
        summary.matchId,
        summary.playerOneId,
        summary.playerTwoId,
        summary.opponentType,
        summary.playerOneScore,
        summary.playerTwoScore,
        summary.winnerId
      )
    ).coAwait()
  }

  suspend fun saveRound(round: PersistedRound) {
    postgres.preparedQuery(
      """
      insert into rounds(match_id, round_number, kicker_id, keeper_id, kicker_zone, keeper_zone, scored)
      values ($1, $2, $3, $4, $5, $6, $7)
      """.trimIndent()
    ).execute(
      Tuple.of(
        round.matchId,
        round.roundNumber,
        round.kickerId,
        round.keeperId,
        round.kickerZone,
        round.keeperZone,
        round.scored
      )
    ).coAwait()
  }
}

class PassRepository(private val postgres: SqlClient) {
  suspend fun hasActivePass(playerId: String): Boolean {
    val rows = postgres.preparedQuery(
      "select 1 from passes where player_id = $1 and expires_at > now() limit 1"
    ).execute(Tuple.of(playerId)).coAwait()
    return rows.size() > 0
  }
}

class LeaderboardRepository(private val postgres: SqlClient) {
  suspend fun record(playerId: String, win: Boolean, goals: Int, saves: Int, paidEligible: Boolean) {
    postgres.preparedQuery(
      """
      insert into leaderboard_entries(player_id, week_start, wins, goals, saves, paid_eligible, updated_at)
      values ($1, date_trunc('week', current_date)::date, $2, $3, $4, $5, now())
      on conflict (player_id, week_start)
      do update set
        wins = leaderboard_entries.wins + excluded.wins,
        goals = leaderboard_entries.goals + excluded.goals,
        saves = leaderboard_entries.saves + excluded.saves,
        paid_eligible = leaderboard_entries.paid_eligible or excluded.paid_eligible,
        updated_at = now()
      """.trimIndent()
    ).execute(Tuple.of(playerId, if (win) 1 else 0, goals, saves, paidEligible)).coAwait()
  }

  suspend fun top(limit: Int): List<LeaderboardRow> {
    val rows = postgres.preparedQuery(
      """
      select player_id, wins, goals, saves, paid_eligible
      from leaderboard_entries
      where week_start = date_trunc('week', current_date)::date
      order by wins desc, goals desc, saves desc, updated_at asc
      limit $1
      """.trimIndent()
    ).execute(Tuple.of(limit)).coAwait()
    return rows.map {
      LeaderboardRow(
        it.getString("player_id"),
        it.getInteger("wins"),
        it.getInteger("goals"),
        it.getInteger("saves"),
        it.getBoolean("paid_eligible")
      )
    }
  }
}
