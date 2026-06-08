const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const livesElement = document.getElementById("lives");

const playersCount = document.getElementById("playersCount");
const playersList = document.getElementById("playersList");
const playerInput = document.getElementById("playerName");

let score = 0;
let lives = 3;
let lastUpdate = 0; 

let powerMode = false;
let powerTimer = 0;
let warningTime = 60;

let gameOver = false;
let gameWon = false;
let gameStarted = false;

let playerName = "";
let startTime = 0;
let finishTime = 0;

const socket = io();

/* =========================
   SOCKET: players update
========================= */
socket.on("playersUpdate", (data) => {
    const list = document.getElementById("playersList");

    list.innerHTML = "<h3>👥 Jugadores</h3>";

    data.forEach((p, i) => {
        list.innerHTML += `
            <div>
                ${i + 1}. ${p.name} - ${p.score || 0}
            </div>
        `;
    });

    playersCount.textContent =
        "Jugadores conectados: " + data.length;
});
socket.on("rankingUpdate", (ranking) => {
    const list = document.getElementById("globalRanking");

    list.innerHTML = "<h3>🏆 TOP GLOBAL</h3>";

    ranking.forEach((p, i) => {
        list.innerHTML += `
            <div>
                ${i + 1}. ${p.name} - ${p.score} pts - ${p.time}s
            </div>
        `;
    });
});


/* ❌ ESTE ERROR ESTABA FUERA DEL SOCKET Y USABA "data" SIN EXISTIR
   YA LO ELIMINÉ PORQUE ROMPE EL JUEGO */

/* =========================
   PARTICLES
========================= */
const particles = [];

function spawnExplosion(x, y) {
    for (let i = 0; i < 50; i++) {
        particles.push({
            x,
            y,
            dx: (Math.random() - 0.5) * 10,
            dy: (Math.random() - 0.5) * 10,
            alpha: 1
        });
    }
}
const highScoreElement = document.getElementById("highScore");
let highScore = localStorage.getItem("pacmanHighScore") || 0;
highScore = Number(highScore);

function updateHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("pacmanHighScore", highScore);
        highScoreElement.textContent = highScore;
    }
}
const floatingTexts = [];
const musicNormal = new Audio("miusic.mp3");
const musicPower = new Audio("power.mp3");

musicNormal.loop = true;
musicPower.loop = true;

musicNormal.volume = 0.3;
musicPower.volume = 0.3;

/* (repetido en tu código, lo dejo TAL CUAL como pediste) */



function startMusic() {
    audioCtx.resume();

    musicNormal.currentTime = 0;
    musicNormal.play().catch(() => {});
}

document.addEventListener("click", startMusic, { once: true });
document.addEventListener("keydown", startMusic, { once: true });
function beep(freq = 440, duration = 0.1) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.type = "square";
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function fruitSound() {
    beep(900, 0.06);

    setTimeout(() => {
        beep(1200, 0.08);
    }, 80);

    setTimeout(() => {
        beep(1500, 0.05);
    }, 160);
}
const pacman = {
    x: 60,
    y: 680,
    radius: 18,
    speed: 4,
    dx: 0,
    dy: 0,
    angle: 0
};

const ghosts = [
    { x: 300, y: 300, startX: 300, startY: 300, radius: 18, speed: 2, color: "red", dx: 1, dy: 0 },
    { x: 350, y: 300, startX: 350, startY: 300, radius: 18, speed: 2, color: "pink", dx: -1, dy: 0 },
    { x: 400, y: 300, startX: 400, startY: 300, radius: 18, speed: 2, color: "cyan", dx: 0, dy: 1 },
    { x: 450, y: 300, startX: 450, startY: 300, radius: 18, speed: 2, color: "orange", dx: 0, dy: -1 }
];

let mouth = 0.2;
let mouthDirection = 0.02;


const walls = [
    {x:0,y:0,w:672,h:20},
    {x:0,y:724,w:672,h:20},
    {x:0,y:0,w:20,h:744},
    {x:652,y:0,w:20,h:744},
    {x:60,y:80,w:120,h:20},
    {x:60,y:80,w:20,h:100},
    {x:160,y:80,w:20,h:100},
    {x:492,y:80,w:120,h:20},
    {x:492,y:80,w:20,h:100},
    {x:592,y:80,w:20,h:100},
    {x:250,y:80,w:170,h:20},
    {x:120,y:220,w:20,h:120},
    {x:532,y:220,w:20,h:120},
    {x:240,y:250,w:180,h:20},
    {x:236,y:320,w:200,h:20},
    {x:236,y:320,w:20,h:100},
    {x:416,y:320,w:20,h:100},
    {x:236,y:400,w:200,h:20},
    {x:80,y:500,w:150,h:20},
    {x:442,y:500,w:150,h:20},
    {x:316,y:420,w:20,h:150},
    {x:80,y:600,w:120,h:20},
    {x:80,y:600,w:20,h:80},
    {x:180,y:600,w:20,h:80},
    {x:472,y:600,w:120,h:20},
    {x:472,y:600,w:20,h:80},
    {x:572,y:600,w:20,h:80}
];

document.addEventListener("keydown", (e) => {
    switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
            pacman.dx = 0;
            pacman.dy = -pacman.speed;
            pacman.angle = -Math.PI / 2;
            break;

        case "ArrowDown":
        case "s":
        case "S":
            pacman.dx = 0;
            pacman.dy = pacman.speed;
            pacman.angle = Math.PI / 2;
            break;

        case "ArrowLeft":
        case "a":
        case "A":
            pacman.dx = -pacman.speed;
            pacman.dy = 0;
            pacman.angle = Math.PI;
            break;

        case "ArrowRight":
        case "d":
        case "D":
            pacman.dx = pacman.speed;
            pacman.dy = 0;
            pacman.angle = 0;
            break;
    }
});

function checkWallCollision(x, y) {
    for (const w of walls) {
        if (
            x + pacman.radius > w.x &&
            x - pacman.radius < w.x + w.w &&
            y + pacman.radius > w.y &&
            y - pacman.radius < w.y + w.h
        ) return true;
    }
    return false;
}
const pellets = [];

const TILE = 20;

for (let y = 40; y < canvas.height - 40; y += TILE) {
    for (let x = 40; x < canvas.width - 40; x += TILE) {

        if (!checkWallCollision(x, y)) {
            pellets.push({
                x,
                y,
                radius: 3
            });
        }
    }
}
const powerPellets = [
    { x: 40, y: 40, radius: 10 },
    { x: 632, y: 40, radius: 10 },
    { x: 40, y: 704, radius: 10 },
    { x: 632, y: 704, radius: 10 }
];
const fruits = [];
let fruitTimer = 0;
function ghostCanMove(x, y, r) {
    for (const w of walls) {
        if (
            x + r > w.x &&
            x - r < w.x + w.w &&
            y + r > w.y &&
            y - r < w.y + w.h
        ) {
            return false;
        }
    }
    return true;
}
function drawWalls() {
    ctx.fillStyle = "blue";
    walls.forEach(w => ctx.fillRect(w.x, w.y, w.w, w.h));
}

function drawPacman() {
    mouth += mouthDirection;
    if (mouth > 0.35 || mouth < 0.05) mouthDirection *= -1;

    ctx.beginPath();
    ctx.arc(
        pacman.x,
        pacman.y,
        pacman.radius,
        pacman.angle + mouth * Math.PI,
        pacman.angle + (2 - mouth) * Math.PI
    );
    ctx.lineTo(pacman.x, pacman.y);
    ctx.fillStyle = "yellow";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(pacman.x, pacman.y - 8, 3, 0, Math.PI * 2);
    ctx.fillStyle = "black";
    ctx.fill();
}

function drawPellets() {
    pellets.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = "white";
        ctx.fill();
    });
}

function drawPowerPellets() {
    powerPellets.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = "white";
        ctx.fill();
    });
}

function drawGhosts() {
    ghosts.forEach(g => {
        let flicker = false;

if (powerMode && powerTimer <= warningTime) {
    flicker = Math.floor(powerTimer / 5) % 2 === 0;
}

ctx.fillStyle = (powerMode && !flicker) ? "blue" : g.color;

        ctx.beginPath();
        ctx.arc(g.x, g.y, g.radius, Math.PI, 0);
        ctx.fill();

        ctx.fillRect(g.x - g.radius, g.y, g.radius * 2, g.radius);

        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(g.x - 6, g.y - 5, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(g.x + 6, g.y - 5, 4, 0, Math.PI * 2);
        ctx.fill();
    });
}

function update() {
    let nx = pacman.x + pacman.dx;
    let ny = pacman.y + pacman.dy;

    if (!checkWallCollision(nx, pacman.y)) pacman.x = nx;
    if (!checkWallCollision(pacman.x, ny)) pacman.y = ny;

    // 🍬 pellets
    for (let i = pellets.length - 1; i >= 0; i--) {
        const d = Math.hypot(pacman.x - pellets[i].x, pacman.y - pellets[i].y);

        if (d < pacman.radius + pellets[i].radius) {
            pellets.splice(i, 1);
            score += 10;
            scoreElement.textContent = score;
            beep(800, 0.03);
            updateHighScore();
        }
    }

    // ⚡ power pellets
    for (let i = powerPellets.length - 1; i >= 0; i--) {
        const d = Math.hypot(pacman.x - powerPellets[i].x, pacman.y - powerPellets[i].y);

     if (d < pacman.radius + powerPellets[i].radius) {
    powerPellets.splice(i, 1);

    powerMode = true;
    powerTimer = 300;

    musicNormal.pause();
    musicPower.currentTime = 0;
    musicPower.play();
     }
    }

   if (powerMode) {
    powerTimer--;

    if (powerTimer <= 0) {
        powerMode = false;

        musicPower.pause();
        musicNormal.play();
    }
}

    // 🍒 FRUTAS BONUS
    fruitTimer++;

    if (fruitTimer > 600) {
        fruitTimer = 0;

        const fx = Math.floor(Math.random() * (canvas.width - 80)) + 40;
        const fy = Math.floor(Math.random() * (canvas.height - 80)) + 40;

        fruits.push({
            x: fx,
            y: fy,
            radius: 10
        });
    }

    // 🍒 COMER FRUTAS
    for (let i = fruits.length - 1; i >= 0; i--) {
        const d = Math.hypot(pacman.x - fruits[i].x, pacman.y - fruits[i].y);

        if (d < pacman.radius + fruits[i].radius) {
            fruits.splice(i, 1);
            score += 100;
            scoreElement.textContent = score;

            fruitSound();

            floatingTexts.push({
                x: pacman.x,
                y: pacman.y,
                text: "+100",
                alpha: 1,
                dy: -1.5
            });

            updateHighScore();
        }
    }

    // 💥 actualizar textos flotantes (SOLO UNA VEZ)
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const t = floatingTexts[i];

        t.y += t.dy;
        t.alpha -= 0.03;

        if (t.alpha <= 0) {
            floatingTexts.splice(i, 1);
        }
    }

    if (score >= 8000 && !gameWon) {

    finishTime = Math.floor((Date.now() - startTime) / 1000);
    socket.emit("gameFinished", {
    name: playerName,
    score: score,
    time: finishTime
});

  gameWon = true;
}
}
socket.emit("updateScore", {
    name: playerName,
    score: score
});
function updateGhosts() {
    ghosts.forEach(g => {

        const dx = pacman.x - g.x;
        const dy = pacman.y - g.y;
        const distance = Math.hypot(dx, dy);

        // 🧠 SI PACMAN TIENE POWER → HUIR
        if (powerMode) {

            let moveX = 0;
            let moveY = 0;

            // huir en dirección contraria a Pac-Man
            if (Math.abs(dx) > Math.abs(dy)) {
                moveX = dx > 0 ? -g.speed : g.speed;
            } else {
                moveY = dy > 0 ? -g.speed : g.speed;
            }

            if (ghostCanMove(g.x + moveX, g.y + moveY, g.radius)) {
                g.x += moveX;
                g.y += moveY;
            }

        }

        // 👻 SI NO TIENES POWER → TE PERSIGUEN
        else if (distance < 180) {

            let moveX = 0;
            let moveY = 0;

            if (Math.abs(dx) > Math.abs(dy)) {
                moveX = dx > 0 ? g.speed : -g.speed;
            } else {
                moveY = dy > 0 ? g.speed : -g.speed;
            }

            if (ghostCanMove(g.x + moveX, g.y + moveY, g.radius)) {
                g.x += moveX;
                g.y += moveY;
            }

        }

        // 🎲 MOVIMIENTO ALEATORIO NORMAL
        else {

            let nextX = g.x + g.dx;
            let nextY = g.y + g.dy;

            if (ghostCanMove(nextX, nextY, g.radius)) {
                g.x = nextX;
                g.y = nextY;
            } else {

                const dirs = [
                    {x: g.speed, y: 0},
                    {x: -g.speed, y: 0},
                    {x: 0, y: g.speed},
                    {x: 0, y: -g.speed}
                ];

                const valid = dirs.filter(d =>
                    ghostCanMove(g.x + d.x, g.y + d.y, g.radius)
                );

                if (valid.length > 0) {
                    const pick = valid[Math.floor(Math.random() * valid.length)];
                    g.dx = pick.x;
                    g.dy = pick.y;
                }
            }
        }
    });
}
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 🔴 GAME OVER / WIN primero
if (gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "red";
    ctx.font = "bold 60px Arial";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVERRRR", canvas.width / 2, 300);

    ctx.fillStyle = "white";
    ctx.font = "24px Arial";
    ctx.fillText("Presiona R para jugar otra vez", canvas.width / 2, 380);

    // 👇 AÑADE ESTO
    ctx.fillText("Récord: " + highScore, canvas.width / 2, 430);

    return;
}

   if (gameWon) {
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "gold";
    ctx.font = "bold 60px Arial";
    ctx.textAlign = "center";
    ctx.fillText("¡GANASTEEE!", canvas.width / 2, 300);

    ctx.fillStyle = "white";
    ctx.font = "30px Arial";
    ctx.fillText("Puntuación: " + score, canvas.width / 2, 360);

    // 👇 ESTA ES LA IMPORTANTE
    ctx.fillText("Récord: " + highScore, canvas.width / 2, 400);

    ctx.font = "24px Arial";
    ctx.fillText("Presiona R para jugar otra vez", canvas.width / 2, 430);
    const ranking =
JSON.parse(localStorage.getItem("pacmanRanking")) || [];

ctx.font = "20px Arial";

ctx.fillText(
    "Tiempo: " + finishTime + " segundos",
    canvas.width / 2,
    470
);

ctx.fillText(
    "TOP 3",
    canvas.width / 2,
    520
);

ranking.forEach((r, i) => {
    ctx.fillText(
        `${i + 1}. ${r.nombre} - ${r.puntos} pts - ${r.tiempo}s`,
        canvas.width / 2,
        560 + i * 30
    );
});

    return;
}

  drawWalls();
drawPellets();
drawPowerPellets();
drawFruits();
floatingTexts.forEach(t => {
    ctx.fillStyle = `rgba(255,255,255,${t.alpha})`;
    ctx.font = "20px Arial";
    ctx.textAlign = "center";
    ctx.fillText(t.text, t.x, t.y);
});
drawGhosts();
drawPacman();
for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.x += p.dx;
    p.y += p.dy;
    p.alpha -= 0.02;

    ctx.fillStyle = `rgba(255, 200, 0, ${p.alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();

    if (p.alpha <= 0) {
        particles.splice(i, 1);
    }
}
}


function gameLoop() {

    if (gameStarted && !gameOver && !gameWon) {
        update();
        updateGhosts();
        checkGhostCollision();
    }

    draw();

    requestAnimationFrame(gameLoop);
}
gameLoop();
function checkGhostCollision() {
    for (const g of ghosts) {
        const d = Math.hypot(pacman.x - g.x, pacman.y - g.y);

        if (d < pacman.radius + g.radius) {

            // =========================
            // 🧠 SI TIENES POWER
            // =========================
            if (powerMode) {

                g.x = g.startX;
                g.y = g.startY;

                score += 200;
                scoreElement.textContent = score;
                updateHighScore();

                beep(300, 0.08);
                setTimeout(() => beep(500, 0.08), 80);

                continue;
            }

            // =========================
            // 💀 SI NO TIENES POWER
            // =========================
            lives--;
            livesElement.textContent = lives;

            beep(180, 0.25);
            spawnExplosion(pacman.x, pacman.y);

            pacman.x = 60;
            pacman.y = 680;

            ghosts.forEach(gg => {
                gg.x = gg.startX;
                gg.y = gg.startY;
            });

            // =========================
            // ❌ GAME OVER
            // =========================
            if (lives <= 0) {

                updateHighScore();

                finishTime = Math.floor((Date.now() - startTime) / 1000);

                // 👉 ENVIAR AL SERVER (IMPORTANTE)
                socket.emit("gameFinished", {
                    name: playerName,
                    score: score,
                    time: finishTime
                });

                beep(500, 0.08);

                setTimeout(() => beep(350, 0.12), 120);
                setTimeout(() => beep(180, 0.6), 280);

                gameOver = true;
            }

            break;
        }
    }
}
document.addEventListener("keydown", (e) => {

    if (
        (gameOver || gameWon) &&
        (e.key === "r" || e.key === "R")
    ) {
        location.reload();
    }
    
});
function drawFruits() {
    fruits.forEach(f => {

        // cereza doble estilo arcade
        ctx.fillStyle = "red";

        // izquierda
        ctx.beginPath();
        ctx.arc(f.x - 4, f.y, 6, 0, Math.PI * 2);
        ctx.fill();

        // derecha
        ctx.beginPath();
        ctx.arc(f.x + 4, f.y, 6, 0, Math.PI * 2);
        ctx.fill();

        // tallo
        ctx.beginPath();
        ctx.moveTo(f.x, f.y - 6);
        ctx.lineTo(f.x, f.y - 18);
        ctx.strokeStyle = "green";
        ctx.lineWidth = 2;
        ctx.stroke();
    });
}

document.getElementById("startBtn").addEventListener("click", () => {

    playerName = playerInput.value.trim();

    if (!playerName) {
        alert("Escribe un nombre");
        return;
    }

    socket.emit("join", playerName);
});
socket.on("startGame", () => {

    document.getElementById("startScreen").style.display = "none";

    gameStarted = true;

    startTime = Date.now();

});
socket.on("countdown", (time) => {

    console.log("COUNTDOWN:", time);

    document.getElementById("countdown").textContent =
        "La partida inicia en: " + time;

});