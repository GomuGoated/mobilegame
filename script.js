const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');
const playerScoreEl = document.getElementById('player-score');
const aiScoreEl = document.getElementById('ai-score');
const startScreen = document.getElementById('start-screen');
const startButton = document.getElementById('start-button');

// Joystick elements
const joystickBase = document.getElementById('joystick-base');
const joystickStick = document.getElementById('joystick-stick');
const joystickContainer = document.getElementById('joystick-container');

// Game Constants
const PADDLE_WIDTH = 12;
const PADDLE_HEIGHT = 100;
const BALL_SIZE = 12;
const INITIAL_BALL_SPEED_X = 5;
const INITIAL_BALL_SPEED_Y = 5;
const SPEED_INCREMENT = 1.025; // Reduced from 1.05 to make it way easier
const AI_SPEED = 0.035; // Reduced from 0.08 to make it much easier

// Game State
let gameState = 'START'; // 'START', 'PLAYING', 'GAMEOVER'
let playerScore = 0;
let aiScore = 0;

// Joystick logic
let isDragging = false;
let joystickOffset = { x: 0, y: 0 };
let paddleVelocity = 0;
const PADDLE_MAX_SPEED = 8;

// Game Objects
const player = {
    x: 20,
    y: 0, // Initialized in resizeCanvas or reset
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    color: '#00f2ff'
};

const ai = {
    x: 0, // Initialized in resizeCanvas
    y: 0,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    color: '#ff007b'
};

const ball = {
    x: 0,
    y: 0,
    size: BALL_SIZE,
    speedX: INITIAL_BALL_SPEED_X,
    speedY: INITIAL_BALL_SPEED_Y,
    color: '#ffffff'
};

// Set Canvas Resolution (Scaled for sharp rendering)
function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    // Initialize positions based on new canvas size
    player.y = (canvas.height - player.height) / 2;
    ai.x = canvas.width - 20 - ai.width;
    ai.y = (canvas.height - ai.height) / 2;

    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;

    draw(); // Redraw on resize
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Joystick Events
function handleJoystickDown(e) {
    isDragging = true;
    handleJoystickMove(e);
}

function handleJoystickMove(e) {
    if (!isDragging) return;

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const rect = joystickBase.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = clientX - centerX;
    let dy = clientY - centerY;

    const distance = Math.min(60, Math.sqrt(dx * dx + dy * dy));
    const angle = Math.atan2(dy, dx);

    dx = distance * Math.cos(angle);
    dy = distance * Math.sin(angle);

    joystickStick.style.transform = `translate(${dx}px, ${dy}px)`;

    // Use the vertical offset to move the paddle
    paddleVelocity = (dy / 60) * PADDLE_MAX_SPEED;
}

function handleJoystickUp() {
    isDragging = false;
    joystickStick.style.transform = `translate(0px, 0px)`;
    paddleVelocity = 0;
}

joystickBase.addEventListener('mousedown', handleJoystickDown);
window.addEventListener('mousemove', handleJoystickMove);
window.addEventListener('mouseup', handleJoystickUp);

joystickBase.addEventListener('touchstart', handleJoystickDown, { passive: false });
window.addEventListener('touchmove', handleJoystickMove, { passive: false });
window.addEventListener('touchend', handleJoystickUp);

// Legacy Mouse Control (optional alongside joystick)
function handleMouseMove(e) {
    if (gameState !== 'PLAYING' || isDragging) return;
    const rect = canvas.getBoundingClientRect();
    const mouseY = (e.clientY - rect.top) / (rect.bottom - rect.top) * canvas.height;
    player.y = mouseY - player.height / 2;
}
window.addEventListener('mousemove', handleMouseMove);
// Removed original touchmove listener as joystick handles touch

startButton.addEventListener('click', () => {
    gameState = 'PLAYING';
    startScreen.style.display = 'none';
    resetBall();
    update();
});

function resetBall() {
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.speedX = (Math.random() > 0.5 ? 1 : -1) * INITIAL_BALL_SPEED_X;
    ball.speedY = (Math.random() - 0.5) * 8;
}

function drawRect(x, y, w, h, color, glow = false) {
    if (glow) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
    } else {
        ctx.shadowBlur = 0;
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    // Rounded corners for paddles
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
}

function drawBall(x, y, size, color) {
    ctx.shadowBlur = 15;
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
}

function drawNet() {
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
}

function update() {
    if (gameState !== 'PLAYING') return;

    // Paddle movement with joystick velocity
    player.y += paddleVelocity;

    // Player boundaries
    if (player.y < 0) player.y = 0;
    if (player.y > canvas.height - player.height) player.y = canvas.height - player.height;

    // Ball movement
    ball.x += ball.speedX;
    ball.y += ball.speedY;

    // AI logic (Easier: slower tracking)
    const aiTarget = ball.y - ai.height / 2;
    ai.y += (aiTarget - ai.y) * AI_SPEED;

    // AI boundaries
    if (ai.y < 0) ai.y = 0;
    if (ai.y > canvas.height - ai.height) ai.y = canvas.height - ai.height;

    // Wall collision (Top/Bottom)
    if (ball.y - ball.size < 0 || ball.y + ball.size > canvas.height) {
        ball.speedY *= -1;
    }

    // Paddle collision
    const paddle = (ball.x < canvas.width / 2) ? player : ai;

    if (collision(ball, paddle)) {
        // Find hit position relative to paddle center
        let collidePoint = ball.y - (paddle.y + paddle.height / 2);
        // Normalize
        collidePoint = collidePoint / (paddle.height / 2);
        // Calculate angle
        let angleRad = collidePoint * (Math.PI / 4);

        // Mirror direction
        let direction = (ball.x < canvas.width / 2) ? 1 : -1;

        // Speed increase
        let speed = Math.sqrt(ball.speedX * ball.speedX + ball.speedY * ball.speedY) * SPEED_INCREMENT;
        if (speed > 15) speed = 15; // Max speed cap

        ball.speedX = direction * speed * Math.cos(angleRad);
        ball.speedY = speed * Math.sin(angleRad);
    }

    // Scoring
    if (ball.x - ball.size < 0) {
        aiScore++;
        aiScoreEl.innerText = aiScore;
        resetBall();
    } else if (ball.x + ball.size > canvas.width) {
        playerScore++;
        playerScoreEl.innerText = playerScore;
        resetBall();
    }

    draw();
    requestAnimationFrame(update);
}

function collision(b, p) {
    return b.x + b.size > p.x && b.y + b.size > p.y && b.x - b.size < p.x + p.width && b.y - b.size < p.y + p.height;
}

function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawNet();
    drawRect(player.x, player.y, player.width, player.height, player.color, true);

    // AI Paddle Position Adjustment is now handled in resizeCanvas
    drawRect(ai.x, ai.y, ai.width, ai.height, ai.color, true);

    drawBall(ball.x, ball.y, ball.size, ball.color);
}

// Initial draw
draw();
