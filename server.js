const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

let players = [];
let ranking = [];

let countdownStarted = false;
let countdown = 60;

io.on("connection", (socket) => {

    console.log("Jugador conectado:", socket.id);

    // 👤 JOIN
    socket.on("join", (name) => {

        const exists = players.find(p => p.id === socket.id);

        if (!exists) {
            players.push({
                id: socket.id,
                name: name,
                score: 0
            });
        }

        sendPlayers();
        startCountdownOnce();
    });

    // 📊 UPDATE SCORE EN VIVO
    socket.on("updateScore", (data) => {

        const player = players.find(p => p.id === socket.id);

        if (player) {
            player.name = data.name;
            player.score = data.score;
        }

        sendPlayers();
    });

    // 🏆 GAME FINISHED (TOP SOLO DE ESTA PARTIDA)
    socket.on("gameFinished", (data) => {

        ranking.push({
            name: data.name,
            score: data.score,
            time: data.time
        });

        ranking.sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }
            return a.time - b.time;
        });

        ranking = ranking.slice(0, 10);

        io.emit("rankingUpdate", ranking);
    });

    // 📊 PLAYERS LIST
    function sendPlayers() {
        const sorted = [...players].sort((a, b) => b.score - a.score);
        io.emit("playersUpdate", sorted);
    }

    // ⏱️ COUNTDOWN + RESET PARTIDA
    function startCountdownOnce() {

        if (countdownStarted) return;

        countdownStarted = true;

        const timer = setInterval(() => {

            io.emit("countdown", countdown);

            countdown--;

            if (countdown < 0) {
                clearInterval(timer);

                // 🔥 INICIA PARTIDA
                io.emit("startGame");

                // 🔥 RESET PARA NUEVA PARTIDA
                ranking = [];
                players.forEach(p => p.score = 0);

                io.emit("rankingUpdate", ranking);
                sendPlayers();

                countdownStarted = false;
                countdown = 60;
            }

        }, 1000);
    }

    // ❌ DISCONNECT
    socket.on("disconnect", () => {

        players = players.filter(p => p.id !== socket.id);
        sendPlayers();

        console.log("Jugador desconectado:", socket.id);
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
    console.log("Servidor iniciado en puerto " + PORT);
});