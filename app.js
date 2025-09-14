// Game variables
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const playerScoreElement = document.getElementById('player-score');
const aiScoreElement = document.getElementById('ai-score');
const resetButton = document.getElementById('resetButton');

// Game settings
const PADDLE_WIDTH = 20;
const PADDLE_HEIGHT = 100;
const BALL_RADIUS = 15;
const PADDLE_SPEED = 7;
const AI_SPEED = 5.5;
const BALL_SPEED = 6;

// Game state
let gameRunning = false;
let animationFrameId = null;
let keys = {};

// Game objects
const game = {
    player: {
        x: 30,
        y: canvas.height / 2 - PADDLE_HEIGHT / 2,
        width: PADDLE_WIDTH,
        height: PADDLE_HEIGHT,
        speed: PADDLE_SPEED,
        dy: 0
    },
    ai: {
        x: canvas.width - 30 - PADDLE_WIDTH,
        y: canvas.height / 2 - PADDLE_HEIGHT / 2,
        width: PADDLE_WIDTH,
        height: PADDLE_HEIGHT,
        speed: AI_SPEED
    },
    ball: {
        x: canvas.width / 2,
        y: canvas.height / 2,
        radius: BALL_RADIUS,
        dx: BALL_SPEED * (Math.random() > 0.5 ? 1 : -1),
        dy: BALL_SPEED * (Math.random() - 0.5),
        glowIntensity: 0
    },
    score: {
        player: 0,
        ai: 0
    }
};

// Input handling
document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    keys[e.code] = true;
});

document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    keys[e.code] = false;
});

// Reset button
resetButton.addEventListener('click', resetGame);

function resetGame() {
    // Stop the current game loop
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
    
    // Reset scores
    game.score.player = 0;
    game.score.ai = 0;
    
    // Reset paddle positions
    game.player.y = canvas.height / 2 - PADDLE_HEIGHT / 2;
    game.player.dy = 0;
    game.ai.y = canvas.height / 2 - PADDLE_HEIGHT / 2;
    
    // Reset ball
    resetBall();
    
    // Update score display
    updateScore();
    
    // Restart the game
    gameRunning = true;
    gameLoop();
}

function resetBall() {
    game.ball.x = canvas.width / 2;
    game.ball.y = canvas.height / 2;
    // Random direction with some angle variation
    const angle = (Math.random() - 0.5) * Math.PI / 3; // ±60 degrees
    const direction = Math.random() > 0.5 ? 1 : -1;
    game.ball.dx = BALL_SPEED * Math.cos(angle) * direction;
    game.ball.dy = BALL_SPEED * Math.sin(angle);
    game.ball.glowIntensity = 0;
}

function updatePlayerPaddle() {
    // Handle smooth movement
    game.player.dy = 0;
    
    if (keys['w'] || keys['ArrowUp']) {
        game.player.dy = -game.player.speed;
    }
    if (keys['s'] || keys['ArrowDown']) {
        game.player.dy = game.player.speed;
    }
    
    // Update position
    game.player.y += game.player.dy;
    
    // Keep paddle within bounds
    if (game.player.y < 0) {
        game.player.y = 0;
    }
    if (game.player.y > canvas.height - game.player.height) {
        game.player.y = canvas.height - game.player.height;
    }
}

function updateAIPaddle() {
    const aiCenter = game.ai.y + game.ai.height / 2;
    const ballCenter = game.ball.y;
    
    // AI follows ball with some smoothing and imperfection
    const diff = ballCenter - aiCenter;
    const maxMove = game.ai.speed;
    
    if (Math.abs(diff) > 5) { // Dead zone to prevent jittery movement
        if (diff > 0) {
            game.ai.y += Math.min(maxMove, diff * 0.1);
        } else {
            game.ai.y += Math.max(-maxMove, diff * 0.1);
        }
    }
    
    // Keep AI paddle within bounds
    if (game.ai.y < 0) {
        game.ai.y = 0;
    }
    if (game.ai.y > canvas.height - game.ai.height) {
        game.ai.y = canvas.height - game.ai.height;
    }
}

function updateBall() {
    game.ball.x += game.ball.dx;
    game.ball.y += game.ball.dy;
    
    // Fade glow effect
    game.ball.glowIntensity *= 0.95;
    
    // Bounce off top and bottom walls
    if (game.ball.y - game.ball.radius <= 0 || game.ball.y + game.ball.radius >= canvas.height) {
        game.ball.dy = -game.ball.dy;
        game.ball.y = Math.max(game.ball.radius, Math.min(canvas.height - game.ball.radius, game.ball.y));
        game.ball.glowIntensity = 1;
    }
    
    // Check collision with player paddle
    if (game.ball.x - game.ball.radius <= game.player.x + game.player.width &&
        game.ball.x + game.ball.radius >= game.player.x &&
        game.ball.y + game.ball.radius >= game.player.y &&
        game.ball.y - game.ball.radius <= game.player.y + game.player.height &&
        game.ball.dx < 0) {
        
        // Calculate hit position for angle
        const hitPos = (game.ball.y - (game.player.y + game.player.height / 2)) / (game.player.height / 2);
        const angle = hitPos * Math.PI / 4; // Max 45 degrees
        
        game.ball.dx = Math.abs(game.ball.dx);
        game.ball.dy = BALL_SPEED * Math.sin(angle);
        game.ball.x = game.player.x + game.player.width + game.ball.radius;
        game.ball.glowIntensity = 1;
    }
    
    // Check collision with AI paddle
    if (game.ball.x + game.ball.radius >= game.ai.x &&
        game.ball.x - game.ball.radius <= game.ai.x + game.ai.width &&
        game.ball.y + game.ball.radius >= game.ai.y &&
        game.ball.y - game.ball.radius <= game.ai.y + game.ai.height &&
        game.ball.dx > 0) {
        
        // Calculate hit position for angle
        const hitPos = (game.ball.y - (game.ai.y + game.ai.height / 2)) / (game.ai.height / 2);
        const angle = hitPos * Math.PI / 4; // Max 45 degrees
        
        game.ball.dx = -Math.abs(game.ball.dx);
        game.ball.dy = BALL_SPEED * Math.sin(angle);
        game.ball.x = game.ai.x - game.ball.radius;
        game.ball.glowIntensity = 1;
    }
    
    // Check for scoring
    if (game.ball.x < -game.ball.radius) {
        // AI scores
        game.score.ai++;
        updateScore();
        resetBall();
    } else if (game.ball.x > canvas.width + game.ball.radius) {
        // Player scores
        game.score.player++;
        updateScore();
        resetBall();
    }
}

function updateScore() {
    playerScoreElement.textContent = `Player: ${game.score.player}`;
    aiScoreElement.textContent = `AI: ${game.score.ai}`;
}

function drawPaddle(paddle, glowIntensity = 0) {
    ctx.fillStyle = '#ffffff';
    
    // Add glow effect if specified
    if (glowIntensity > 0) {
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10 * glowIntensity;
    }
    
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
    
    // Reset shadow
    ctx.shadowBlur = 0;
}

function drawBall() {
    ctx.fillStyle = '#ffffff';
    
    // Add glow effect based on intensity
    if (game.ball.glowIntensity > 0) {
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 15 * game.ball.glowIntensity;
    }
    
    ctx.beginPath();
    ctx.arc(game.ball.x, game.ball.y, game.ball.radius, 0, Math.PI * 2);
    ctx.fill();
    
    // Reset shadow
    ctx.shadowBlur = 0;
}

function drawCenterLine() {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([15, 15]);
    
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    
    ctx.setLineDash([]); // Reset line dash
}

function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw center line
    drawCenterLine();
    
    // Draw game objects
    drawPaddle(game.player);
    drawPaddle(game.ai);
    drawBall();
}

function gameLoop() {
    if (!gameRunning) return;
    
    // Update game objects
    updatePlayerPaddle();
    updateAIPaddle();
    updateBall();
    
    // Draw everything
    draw();
    
    // Continue the game loop
    animationFrameId = requestAnimationFrame(gameLoop);
}

// Initialize game
function init() {
    updateScore();
    gameRunning = true;
    gameLoop();
}

// Start the game when page loads
init();