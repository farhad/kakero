FROM gradle:8-jdk21-alpine AS build
WORKDIR /app
COPY settings.gradle.kts build.gradle.kts ./
COPY src ./src
RUN gradle test installDist --no-daemon

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
ENV PORT=8080
COPY --from=build /app/build/install/kakero ./
EXPOSE 8080
CMD ["bin/kakero"]
