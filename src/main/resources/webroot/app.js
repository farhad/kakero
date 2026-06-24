const state = {
  socket: null,
  playerId: localStorage.getItem("kakeroPlayerId") || crypto.randomUUID(),
  active: false
};

localStorage.setItem("kakeroPlayerId", state.playerId);

const statusEl = document.querySelector("#status");
const rolePill = document.querySelector("#role-pill");
const playerScore = document.querySelector("#player-score");
const opponentScore = document.querySelector("#opponent-score");
const playButton = document.querySelector("#play-button");
const shareButton = document.querySelector("#share-button");
const leaderboard = document.querySelector("#leaderboard");
const zones = [...document.querySelectorAll(".zone")];

function connect() {
  if (state.socket && state.socket.readyState <= 1) return state.socket;
  const protocol = location.protocol === "https:" ? "wss" : "ws";
  state.socket = new WebSocket(`${protocol}://${location.host}/ws/play?playerId=${state.playerId}`);
  state.socket.addEventListener("message", event => handleMessage(JSON.parse(event.data)));
  state.socket.addEventListener("close", () => {
    statusEl.textContent = "Connection dropped. Tap play to reconnect.";
    state.active = false;
  });
  return state.socket;
}

function send(message) {
  const socket = connect();
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  } else {
    socket.addEventListener("open", () => socket.send(JSON.stringify(message)), { once: true });
  }
}

function handleMessage(message) {
  if (message.type === "hello") {
    state.playerId = message.playerId;
    localStorage.setItem("kakeroPlayerId", state.playerId);
  }
  if (message.type === "waiting") {
    statusEl.textContent = "Looking for a rival. CPU jumps in if nobody arrives.";
    rolePill.textContent = "Queue";
  }
  if (["matched", "pending", "round", "state", "complete"].includes(message.type) && message.match) {
    renderMatch(message.match, message.type);
  }
  if (message.type === "quota") {
    statusEl.textContent = `Free plays used. Unlock unlimited today for $${message.dayPass / 100} or the weekly prize race for $${message.weekPass / 100}.`;
    rolePill.textContent = "Pass needed";
  }
  if (message.type === "error") {
    statusEl.textContent = message.message;
  }
}

function renderMatch(match, type) {
  state.active = !match.complete;
  playerScore.textContent = match.playerScore;
  opponentScore.textContent = match.opponentScore;
  rolePill.textContent = match.complete ? "Finished" : match.role;
  zones.forEach(zone => zone.classList.remove("selected"));
  if (type === "pending") {
    statusEl.textContent = "Locked in. Waiting for the other side.";
  } else if (type === "round") {
    statusEl.textContent = `Round ${match.round - 1} settled. You are ${match.role} next.`;
  } else if (type === "complete") {
    statusEl.textContent = match.winner === "player" ? "You won the shootout." : match.winner === "opponent" ? "Rival wins this one." : "Draw. Run it back.";
  } else {
    statusEl.textContent = `Round ${match.round}. You are ${match.role}. Pick a zone.`;
  }
}

function loadLeaderboard() {
  fetch("/api/leaderboard")
    .then(response => response.json())
    .then(rows => {
      leaderboard.innerHTML = "";
      if (rows.length === 0) {
        const empty = document.createElement("li");
        empty.textContent = "No winners yet. First match can own the board.";
        leaderboard.append(empty);
        return;
      }
      rows.forEach(row => {
        const item = document.createElement("li");
        item.textContent = `${row.playerId}: ${row.wins}W ${row.goals}G ${row.saves}S${row.paidEligible ? " Prize eligible" : ""}`;
        leaderboard.append(item);
      });
    });
}

playButton.addEventListener("click", () => send({ type: "join" }));

shareButton.addEventListener("click", async () => {
  const text = `I am playing Kakero Penalty Clash. Beat me: ${location.href}`;
  if (navigator.share) {
    await navigator.share({ title: "Kakero Penalty Clash", text, url: location.href });
  } else {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = "Challenge copied.";
  }
});

zones.forEach(zone => {
  zone.addEventListener("click", () => {
    zones.forEach(item => item.classList.remove("selected"));
    zone.classList.add("selected");
    send({ type: "choose", zone: Number(zone.dataset.zone) });
  });
});

document.querySelector("#refresh-board").addEventListener("click", loadLeaderboard);
document.querySelector("#day-pass").addEventListener("click", () => fetch("/api/passes/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "day" }) }));
document.querySelector("#week-pass").addEventListener("click", () => fetch("/api/passes/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "week" }) }));

connect();
loadLeaderboard();
