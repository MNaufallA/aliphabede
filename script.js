// Mengambil elemen HTML
const screens = {
    start: document.getElementById('start-screen'),
    game: document.getElementById('game-screen'),
    gameOver: document.getElementById('game-over-screen'),
    victory: document.getElementById('victory-screen'),
    card: document.getElementById('card-screen'),
};
const buttons = {
    start: document.getElementById('start-button'),
    retry: document.getElementById('retry-button'),
};
const prizeBox = document.getElementById('prize-box');
const scoreDisplay = document.getElementById('score-display');
const finalScoreEl = document.getElementById('final-score');
const confettiContainer = document.getElementById('confetti-container');
const powerGaugeFill = document.getElementById('power-gauge-fill');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const playerNametag = document.getElementById('player-nametag');
const startMarker = document.getElementById('start-marker');
const finishMarker = document.getElementById('finish-marker');

canvas.width = 800;
canvas.height = 400;

// Variabel & Konstanta Game
let score = 0;
const WIN_SCORE = 22;
let platforms = [];
let clouds = [];
let isMouseDown = false;
let power = 0;
let gameIsActive = false;
let lastLandedPlatformIndex = 0;
const MAX_POWER = 100;
const JUMP_POWER_MULTIPLIER = 13;
const JUMP_FORWARD_MULTIPLIER = 9;
const GRAVITY = 0.5;
const CAMERA_OFFSET_X = 100;

const player = {
    x: 50, y: 300, width: 60, height: 35, color: '#002366',
    velocityX: 0, velocityY: 0, isJumping: false,
    currentPlatform: null,

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        const wheelRadius = 8;
        ctx.fillStyle = '#1C1C1C'; ctx.beginPath(); ctx.arc(12, this.height - wheelRadius, wheelRadius, 0, Math.PI * 2); ctx.arc(this.width - 15, this.height - wheelRadius, wheelRadius, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = this.color; ctx.beginPath(); ctx.moveTo(0, this.height - wheelRadius); ctx.lineTo(0, 18); ctx.lineTo(5, 10); ctx.lineTo(this.width - 25, 0); ctx.lineTo(this.width - 15, 10); ctx.lineTo(this.width - 5, 12); ctx.lineTo(this.width, this.height - wheelRadius - 5); ctx.lineTo(this.width, this.height - wheelRadius * 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#87CEEB'; ctx.beginPath(); ctx.moveTo(27, 10); ctx.lineTo(27, 2); ctx.lineTo(this.width - 22, 2); ctx.lineTo(this.width - 18, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = this.color; ctx.fillRect(0, 10, 10, 2); ctx.fillRect(4, 12, 5, 5);
        ctx.fillStyle = 'red'; ctx.beginPath(); ctx.arc(1, this.height - 15, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'white'; ctx.beginPath(); ctx.moveTo(this.width - 3, 13); ctx.lineTo(this.width - 8, 12); ctx.lineTo(this.width - 8, 15); ctx.lineTo(this.width - 3, 16); ctx.closePath(); ctx.fill();
        ctx.restore();
    },

    jump() {
        if (!this.isJumping) {
            this.isJumping = true;
            this.currentPlatform = null;
            const p = power / MAX_POWER;
            this.velocityY = -p * JUMP_POWER_MULTIPLIER;
            this.velocityX = p * JUMP_FORWARD_MULTIPLIER;
        }
    },

    update() {
        if (this.isJumping) {
            this.x += this.velocityX;
            this.y += this.velocityY;
            this.velocityY += GRAVITY;
        }
        if (this.y > canvas.height) {
            endGame(false);
        }
    }
};

function createPlatform(x, width, type = 'normal') {
    let color = '#264653';
    if (type === 'falling') color = '#FFA500';
    if (type === 'moving') color = '#8A2BE2';

    return {
        x, y: 350, width, height: 20, color, type, isFalling: false, 
        fallTimer: 70, // PERUBAHAN: Durasi jatuh dikurangi (70 = 1.5 detik)
        initialX: x,
        moveRange: 100 + Math.random() * 50,
        moveSpeed: 0.5 + Math.random() * 0.5,
        moveDir: 1,
        draw(shakeOffset = 0) {
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x + shakeOffset, this.y, this.width, this.height);
        }
    };
}

function generateInitialPlatforms() {
    platforms = [];
    platforms.push(createPlatform(0, 200, 'normal'));
    
    for (let i = 0; i < WIN_SCORE + 5; i++) {
        const lastPlatform = platforms[platforms.length - 1];

        const minGap = 65;
        const maxGap = 120 + i * 2.4;
        let gap = minGap + Math.random() * (maxGap - minGap);

        if (lastPlatform.type === 'moving') {
            gap += lastPlatform.moveRange;
        }
        
        const minWidth = 120;
        const maxWidth = 200;
        const width = minWidth + Math.random() * (maxWidth - minWidth);
        
        const nextX = lastPlatform.x + lastPlatform.width + gap;
        
        let type = 'normal';
        if (i > 2) {
            const rand = Math.random();
            if (rand < 0.25) {
                type = 'falling';
            } else if (rand < 0.45) {
                type = 'moving';
            }
        }
        platforms.push(createPlatform(nextX, width, type));
    }
}

function updatePlatforms() {
    platforms.forEach(p => {
        if (p.type === 'falling' && p.fallTimer < 70 && p.fallTimer > 0) { // PERUBAHAN: Durasi disesuaikan
            p.fallTimer--;
            if (p.fallTimer <= 0) p.isFalling = true;
        }
        if (p.isFalling) p.y += 5;

        if (p.type === 'moving') {
            p.x += p.moveSpeed * p.moveDir;
            if (p.x > p.initialX + p.moveRange || p.x < p.initialX) {
                p.moveDir *= -1;
            }
        }
    });
}

function showScreen(screenName) {
    for (const key in screens) {
        screens[key].classList.remove('active');
    }
    screens[screenName].classList.add('active');
}

function generateClouds() {
    if (clouds.length > 0) return;
    for (let i = 0; i < 10; i++) {
        clouds.push({ x: Math.random() * canvas.width, y: Math.random() * 150, radius: 20 + Math.random() * 20, speed: 0.2 + Math.random() * 0.5 });
    }
}

function drawClouds() {
    clouds.forEach(cloud => {
        cloud.x -= cloud.speed;
        if (cloud.x + cloud.radius * 2 < 0) {
            cloud.x = canvas.width + cloud.radius * 2;
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(cloud.x, cloud.y, cloud.radius, 0, Math.PI * 2);
        ctx.arc(cloud.x + cloud.radius * 0.8, cloud.y, cloud.radius * 0.8, 0, Math.PI * 2);
        ctx.arc(cloud.x - cloud.radius * 0.8, cloud.y, cloud.radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
    });
}

function startGame() {
    score = 0;
    power = 0;
    player.x = 50;
    player.y = 300;
    player.isJumping = false;
    player.velocityY = 0;
    player.velocityX = 0;
    player.currentPlatform = null;
    gameIsActive = true;
    lastLandedPlatformIndex = 0;
    playerNametag.classList.add('visible');
    startMarker.classList.add('visible');
    finishMarker.classList.remove('visible');
    updateScoreDisplay();
    generateInitialPlatforms();
    generateClouds();
    confettiContainer.innerHTML = '';
    if (prizeBox) prizeBox.classList.remove('opening');
    showScreen('game');
    gameLoop();
}

function endGame(isWin) {
    gameIsActive = false;
    playerNametag.classList.remove('visible');
    startMarker.classList.remove('visible');
    finishMarker.classList.remove('visible');
    if (isWin) {
        showScreen('victory');
    } else {
        finalScoreEl.innerText = score;
        showScreen('gameOver');
    }
}

function gameLoop() {
    if (!gameIsActive) return;

    if (!player.isJumping && player.currentPlatform && player.currentPlatform.type === 'moving') {
        player.x += player.currentPlatform.moveSpeed * player.currentPlatform.moveDir;
    }

    player.update();
    handleCollision();
    updatePlatforms();

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawClouds();

    const cameraX = -player.x + CAMERA_OFFSET_X;
    ctx.save();
    ctx.translate(cameraX, 0);

    platforms.forEach(p => {
        let shakeOffset = 0;
        if (p.type === 'falling' && p.fallTimer < 70 && p.fallTimer > 0) { // PERUBAHAN: Durasi disesuaikan
            shakeOffset = (Math.random() - 0.5) * 2;
        }
        p.draw(shakeOffset);
    });
    player.draw();

    ctx.restore();
    
    const playerScreenX = player.x + cameraX + player.width / 2;
    const playerScreenY = player.y - player.height / 2;
    playerNametag.style.left = `${playerScreenX}px`;
    playerNametag.style.top = `${playerScreenY - 20}px`;

    if (platforms.length > 0) {
        const firstPlatform = platforms[0];
        startMarker.style.left = `${firstPlatform.x + cameraX + firstPlatform.width / 2}px`;
        startMarker.style.top = `${firstPlatform.y - 80}px`;
    }

    // PERBAIKAN: Logika kapan finish marker muncul
    if (platforms.length > WIN_SCORE) {
        const finishPlatform = platforms[WIN_SCORE];
        finishMarker.style.left = `${finishPlatform.x + cameraX + finishPlatform.width / 2}px`;
        finishMarker.style.top = `${finishPlatform.y - 80}px`;
        
        // Tampilkan garis finish jika pemain sudah mencapai skor 20
        if (score >= WIN_SCORE - 2) { 
             finishMarker.classList.add('visible');
        } else {
            finishMarker.classList.remove('visible');
        }
    }

    requestAnimationFrame(gameLoop);
}

function handleCollision() {
    if (player.isJumping && player.velocityY < 0) return;
    let onAnyPlatform = false;
    platforms.forEach((platform, index) => {
        if (player.x + player.width > platform.x && player.x < platform.x + platform.width &&
            player.y + player.height >= platform.y && player.y + player.height <= platform.y + platform.height) {
            onAnyPlatform = true;
            if (player.isJumping) {
                player.isJumping = false;
                player.y = platform.y - player.height;
                player.velocityY = 0;
                player.velocityX = 0;
                player.currentPlatform = platform;

                if (platform.type === 'falling') {
                    platform.fallTimer--;
                }
                if (index > lastLandedPlatformIndex) {
                    score++;
                    lastLandedPlatformIndex = index;
                    updateScoreDisplay();
                    if (score >= WIN_SCORE) endGame(true);
                }
            }
        }
    });
    if (!onAnyPlatform && !player.isJumping) {
        player.isJumping = true;
        player.currentPlatform = null;
    }
}

function updateScoreDisplay() {
    scoreDisplay.innerHTML = `⭐ SKOR: ${score}`;
    scoreDisplay.classList.add('score-popped');
    setTimeout(() => scoreDisplay.classList.remove('score-popped'), 300);
}

function createConfetti() {
    const colors = ['#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#264653'];
    for (let i = 0; i < 100; i++) {
        const confetti = document.createElement('div');
        confetti.classList.add('confetti');
        confetti.style.left = `${Math.random() * 100}%`;
        confetti.style.top = `${-20 + Math.random() * 50}%`;
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
        confetti.style.animationDelay = `${Math.random() * 0.5}s`;
        confettiContainer.appendChild(confetti);
    }
}

if (prizeBox) {
    prizeBox.addEventListener('click', () => {
        if (prizeBox.classList.contains('opening')) return;
        prizeBox.classList.add('opening');
        createConfetti();
        setTimeout(() => {
            showScreen('card');
        }, 1500);
    });
}

buttons.start.addEventListener('click', startGame);
buttons.retry.addEventListener('click', startGame);

window.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'BUTTON' || !gameIsActive || player.isJumping) return;
    isMouseDown = true;
    power = 0;
    const charge = () => {
        if (isMouseDown && power < MAX_POWER) {
            power += 2;
            powerGaugeFill.style.width = `${power}%`;
            requestAnimationFrame(charge);
        }
    }
    charge();
});

window.addEventListener('mouseup', () => {
    if (!isMouseDown || !gameIsActive) return;
    isMouseDown = false;
    player.jump();
    setTimeout(() => {
        power = 0;
        powerGaugeFill.style.width = '0%';
    }, 200);
});

showScreen('start');