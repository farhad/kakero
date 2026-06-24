plugins {
  kotlin("jvm") version "2.0.21"
  application
}

group = "com.kakero"
version = "0.1.0"

java {
  toolchain {
    languageVersion.set(JavaLanguageVersion.of(21))
  }
}

application {
  mainClass.set("com.kakero.MainKt")
}

dependencies {
  implementation("io.vertx:vertx-web:4.5.11")
  implementation("io.vertx:vertx-lang-kotlin:4.5.11")
  implementation("io.vertx:vertx-lang-kotlin-coroutines:4.5.11")
  implementation("io.vertx:vertx-pg-client:4.5.11")
  implementation("io.vertx:vertx-redis-client:4.5.11")
  implementation("io.vertx:vertx-config:4.5.11")
  implementation("com.ongres.scram:client:2.1")
  implementation("ch.qos.logback:logback-classic:1.5.12")
  testImplementation(kotlin("test"))
  testImplementation("io.vertx:vertx-junit5:4.5.11")
  testImplementation("org.junit.jupiter:junit-jupiter:5.11.3")
}

tasks.test {
  useJUnitPlatform()
}
