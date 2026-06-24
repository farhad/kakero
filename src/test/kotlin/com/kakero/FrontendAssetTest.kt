package com.kakero

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class FrontendAssetTest {
  @Test
  fun `given mobile game shell when html is loaded then it includes viewport and nine goal zones`() {
    val html = resource("webroot/index.html")

    assertTrue(html.contains("width=device-width"))
    assertEquals(9, Regex("data-zone=\"[1-9]\"").findAll(html).count())
    assertTrue(html.contains("Kakero Penalty Clash"))
  }

  @Test
  fun `given mobile stylesheet when css is loaded then it uses mobile first game constraints`() {
    val css = resource("webroot/styles.css")

    assertTrue(css.contains("100svh"))
    assertTrue(css.contains("position: fixed"))
    assertTrue(css.contains("min-height: 64px"))
    assertTrue(css.contains("@media (min-width: 720px)"))
  }

  @Test
  fun `given frontend script when loaded then it connects with websocket and handles quota prompts`() {
    val js = resource("webroot/app.js")

    assertTrue(js.contains("new WebSocket"))
    assertTrue(js.contains("type: \"join\""))
    assertTrue(js.contains("message.type === \"quota\""))
  }

  private fun resource(path: String): String {
    return requireNotNull(javaClass.classLoader.getResource(path)).readText()
  }
}
