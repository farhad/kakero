package com.kakero

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class GameEngineTest {
  @Test
  fun `given kicker and keeper choose same zone when resolving round then goalkeeper earns save`() {
    val result = GameEngine.resolve(5, 5)

    assertFalse(result.scored)
    assertEquals(0, result.kickerPoint)
    assertEquals(1, result.keeperPoint)
  }

  @Test
  fun `given kicker and keeper choose different zones when resolving round then kicker scores`() {
    val result = GameEngine.resolve(1, 9)

    assertTrue(result.scored)
    assertEquals(1, result.kickerPoint)
    assertEquals(0, result.keeperPoint)
  }

  @Test
  fun `given a new match when rounds alternate then player roles switch each round`() {
    val match = GameEngine.newMatch("p1", "p2")
    val afterRound = GameEngine.applyRound(match, 1, 2).first

    assertEquals("kicker", match.roleFor("p1"))
    assertEquals("keeper", match.roleFor("p2"))
    assertEquals("keeper", afterRound.roleFor("p1"))
    assertEquals("kicker", afterRound.roleFor("p2"))
  }

  @Test
  fun `given five resolved rounds when checking completion then match is complete`() {
    var match = GameEngine.newMatch("p1", "p2")
    repeat(5) {
      match = GameEngine.applyRound(match, 1, 2).first
    }

    assertTrue(GameEngine.isComplete(match))
  }

  @Test
  fun `given a cpu seed when choosing zone then it returns one of nine zones`() {
    assertEquals(1, GameEngine.cpuZone(0))
    assertEquals(9, GameEngine.cpuZone(-1))
  }
}
