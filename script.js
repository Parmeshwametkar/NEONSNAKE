// your code goes here
/**
 * NEON SNAKE GAME ENGINE
 * Architecture: Optimized requestAnimationFrame structural game loop
 */

document.addEventListener('DOMContentLoaded', () => {
    // Structural DOM Bindings
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    
    // UI Screens
    const introScreen = document.getElementById('introScreen');
    const countdownScreen = document.getElementById('countdownScreen');
    const pauseScreen = document.getElementById('pauseScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const settingsScreen = document.getElementById('settingsScreen');
    
    // Values & Elements
    const currentScoreEl = document.getElementById('currentScore');
    const highScoreEl = document.getElementById('highScore');
    const finalScoreEl = document.getElementById('finalScore');
    const finalHighScoreEl = document.getElementById('finalHighScore');
    const countdownNumberEl = document.getElementById('countdownNumber');
    const newHighScoreBadge = document.getElementById('newHighScoreBadge');
    
    // Operational Control Nodes
    const initGameBtn = document.getElementById('initGameBtn');
    const resumeBtn = document.getElementById('resumeBtn');
    const restartBtn = document.getElementById('restartBtn');
    const panelPauseBtn = document.getElementById('panelPauseBtn');
    const panelRestartBtn = document.getElementById('panelRestartBtn');
    const settingsToggle = document.getElementById('settingsToggle');
    const closeSettingsBtn = document.getElementById('closeSettingsBtn');
    const themeToggle = document.getElementById('themeToggle');
    const muteToggle = document.getElementById('muteToggle');
    const fullscreenToggle = document.getElementById('fullscreenToggle');
    const difficultySelect = document.getElementById('difficultySelect');

    // D-Pad Nodes
    const dpadUp = document.getElementById('touchUp');
    const dpadDown = document.getElementById('touchDown');
    const dpadLeft = document.getElementById('touchLeft');
    const dpadRight = document.getElementById('touchRight');

    // Structural System States
    const GRID_SIZE = 20;
    let tileCount = canvas.width / GRID_SIZE;
    
    let snake = [];
    let food = { x: 0, y: 0 };
    let particles = [];
    
    let direction = { x: 0, y: 0 };
    let nextDirection = { x: 0, y: 0 };
    
    let score = 0;
    let highScore = localStorage.getItem('neonSnakeHighScore') ? parseInt(localStorage.getItem('neonSnakeHighScore'), 10) : 0;
    
    let difficulty = 'medium';
    let gameSpeedDelay = 100; // Time step per block movement in milliseconds
    
    let isPlaying = false;
    let isPaused = false;
    let isMuted = false;
    let isHighRecordBeaten = false;
    
    // Game Loop Timing Architecture
    let lastRenderTime = 0;
    let animationFrameId = null;

    // Web Audio Synthesis Core Architecture
    let audioCtx = null;
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playTone(freq, type, duration, vol) {
        if (isMuted) return;
        try {
            initAudio();
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc.type = type;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            
            gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {
            console.warn("Audio Context blocked or unsupported:", e);
        }
    }

    function playEatSound() {
        playTone(523.25, 'sine', 0.15, 0.2); // C5 Node
        setTimeout(() => playTone(659.25, 'sine', 0.2, 0.2), 60); // E5 Node
    }

    function playCrashSound() {
        playTone(180, 'sawtooth', 0.4, 0.3);
        setTimeout(() => playTone(90, 'sawtooth', 0.5, 0.4), 100);
    }

    // Initialize Global State
    highScoreEl.textContent = formatScoreNumber(highScore);

    // Dynamic Visual Setup Architecture
    function formatScoreNumber(num) {
        return num.toString().padStart(3, '0');
    }

    function handleResize() {
        // Enforce internal canvas layout parity regardless of CSS scaling
        canvas.width = 400;
        canvas.height = 400;
        tileCount = canvas.width / GRID_SIZE;
    }
    window.addEventListener('resize', handleResize);
    handleResize();

    // Game Core State Procedures
    function resetGameState() {
        snake = [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];
        // Start moving right by default
        direction = { x: 1, y: 0 };
        nextDirection = { x: 1, y: 0 };
        score = 0;
        isHighRecordBeaten = false;
        currentScoreEl.textContent = formatScoreNumber(score);
        newHighScoreBadge.style.display = 'none';
        particles = [];
        
        // Define difficulty step values
        if (difficulty === 'easy') gameSpeedDelay = 140;
        else if (difficulty === 'medium') gameSpeedDelay = 95;
        else if (difficulty === 'hard') gameSpeedDelay = 65;

        repositionFood();
    }

    function repositionFood() {
        let validSpace = false;
        while (!validSpace) {
            food.x = Math.floor(Math.random() * tileCount);
            food.y = Math.floor(Math.random() * tileCount);
            
            // Validate food position does not intercept snake structure
            validSpace = !snake.some(segment => segment.x === food.x && segment.y === food.y);
        }
    }

    // Overlay Navigation Controllers
    function startCountdown() {
        closeAllScreens();
        countdownScreen.classList.add('active');
        let count = 3;
        countdownNumberEl.textContent = count;
        
        playTone(440, 'square', 0.1, 0.15); // Tick

        const interval = setInterval(() => {
            count--;
            if (count > 0) {
                countdownNumberEl.textContent = count;
                playTone(440, 'square', 0.1, 0.15);
            } else if (count === 0) {
                countdownNumberEl.textContent = "GO!";
                playTone(880, 'square', 0.2, 0.2); // Tock high
            } else {
                clearInterval(interval);
                countdownScreen.classList.remove('active');
                executeSystemActivation();
            }
        }, 600);
    }

    function executeSystemActivation() {
        isPlaying = true;
        isPaused = false;
        panelPauseBtn.disabled = false;
        panelPauseBtn.textContent = "PAUSE";
        lastRenderTime = performance.now();
        animationFrameId = requestAnimationFrame(mainGameLoop);
    }

    function closeAllScreens() {
        introScreen.classList.remove('active');
        countdownScreen.classList.remove('active');
        pauseScreen.classList.remove('active');
        gameOverScreen.classList.remove('active');
        settingsScreen.classList.remove('active');
    }

    function togglePause() {
        if (!isPlaying) return;
        if (isPaused) {
            pauseScreen.classList.remove('active');
            isPaused = false;
            panelPauseBtn.textContent = "PAUSE";
            lastRenderTime = performance.now();
            animationFrameId = requestAnimationFrame(mainGameLoop);
        } else {
            cancelAnimationFrame(animationFrameId);
            pauseScreen.classList.add('active');
            isPaused = true;
            panelPauseBtn.textContent = "RESUME";
        }
    }

    function executeGameOver() {
        isPlaying = false;
        panelPauseBtn.disabled = true;
        cancelAnimationFrame(animationFrameId);
        playCrashSound();
        
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('neonSnakeHighScore', highScore);
            highScoreEl.textContent = formatScoreNumber(highScore);
        }

        finalScoreEl.textContent = score;
        finalHighScoreEl.textContent = highScore;
        gameOverScreen.classList.add('active');
    }

    // Engine Core Processing Architecture Loop
    function mainGameLoop(currentTime) {
        if (!isPlaying || isPaused) return;

        animationFrameId = requestAnimationFrame(mainGameLoop);
        const elapsedSeconds = currentTime - lastRenderTime;

        if (elapsedSeconds < gameSpeedDelay) {
            // Render non-gameplay structural frames smoothly (particle animations)
            renderParticlesOnly();
            return;
        }

        lastRenderTime = currentTime;
        processGameLogicTick();
        renderCompleteStage();
    }

    function processGameLogicTick() {
        direction = nextDirection;
        
        // Calculate structural translation vectors
        const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

        // Outer Bound Perimeter Collision Detection
        if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
            executeGameOver();
            return;
        }

        // Inner Structural Self-Intersect Collision Detection
        if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            executeGameOver();
            return;
        }

        // Advance Position Vector
        snake.unshift(head);

        // Check Target Node Consumption interception
        if (head.x === food.x && head.y === food.y) {
            score += 10;
            currentScoreEl.textContent = formatScoreNumber(score);
            playEatSound();
            spawnBurstParticles(food.x, food.y);
            
            if (score > highScore && !isHighRecordBeaten) {
                isHighRecordBeaten = true;
                newHighScoreBadge.style.display = 'block';
            }
            
            repositionFood();
        } else {
            snake.pop(); // Retain dimension stability if node not absorbed
        }

        // Handle Active Frame Processing for Ambient Particle Arrays
        updateParticles();
    }

    // Visual Render Compositing Core
    function renderCompleteStage() {
        // Fetch computing canvas tokens dynamically for CSS variables integration
        const style = getComputedStyle(document.body);
        const cyanColor = style.getPropertyValue('--neon-cyan').trim() || '#00f2fe';
        const greenColor = style.getPropertyValue('--neon-green').trim() || '#05ffc0';
        
        // Clean Buffer Matrix
        ctx.fillStyle = '#05050a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Grid Matrix Subtle Baseline Trace
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= tileCount; i++) {
            ctx.beginPath();
            ctx.moveTo(i * GRID_SIZE, 0);
            ctx.lineTo(i * GRID_SIZE, canvas.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * GRID_SIZE);
            ctx.lineTo(canvas.width, i * GRID_SIZE);
            ctx.stroke();
        }

        // Draw Food Energy Vector Node
        const foodPulse = Math.sin(performance.now() * 0.01) * 2;
        ctx.shadowBlur = 12 + foodPulse;
        ctx.shadowColor = greenColor;
        ctx.fillStyle = greenColor;
        ctx.beginPath();
        ctx.arc(
            (food.x * GRID_SIZE) + GRID_SIZE / 2, 
            (food.y * GRID_SIZE) + GRID_SIZE / 2, 
            (GRID_SIZE / 2) - 2, 0, Math.PI * 2
        );
        ctx.fill();

        // Draw Particle Arrays
        ctx.shadowBlur = 0;
        particles.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.alpha;
            ctx.fillRect(p.x, p.y, p.size, p.size);
        });
        ctx.globalAlpha = 1.0; // Reset canvas transparency buffer

        // Draw Snake Structure
        snake.forEach((segment, index) => {
            const isHead = index === 0;
            ctx.shadowBlur = isHead ? 14 : 4;
            ctx.shadowColor = cyanColor;
            ctx.fillStyle = isHead ? cyanColor : 'rgba(0, 242, 254, 0.6)';

            const padding = 2;
            const size = GRID_SIZE - padding * 2;
            
            // Render smooth rounded elements for structure
            drawRoundedRect(
                (segment.x * GRID_SIZE) + padding, 
                (segment.y * GRID_SIZE) + padding, 
                size, size, isHead ? 6 : 4
            );
        });
        
        // Reset Global Shadow Matrix State
        ctx.shadowBlur = 0;
    }

    function renderParticlesOnly() {
        // Optimize rendering pipeline to update particles without recalculating snake states
        updateParticles();
        renderCompleteStage();
    }

    function drawRoundedRect(x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.fill();
    }

    // Performance Particle Systems
    function spawnBurstParticles(gridX, gridY) {
        const targetX = (gridX * GRID_SIZE) + GRID_SIZE / 2;
        const targetY = (gridY * GRID_SIZE) + GRID_SIZE / 2;
        const style = getComputedStyle(document.body);
        const color = style.getPropertyValue('--neon-green').trim() || '#05ffc0';
        
        for (let i = 0; i < 12; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 3;
            particles.push({
                x: targetX,
                y: targetY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                alpha: 1,
                size: 2 + Math.random() * 3,
                color: color
            });
        }
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.alpha -= 0.04;
            if (p.alpha <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    // Direction Vector Validation Controls
    function handleDirectionInput(targetX, targetY) {
        if (!isPlaying || isPaused) return;
        
        // Block strict 180-degree immediate reverse axis input configurations
        if (targetX !== 0 && direction.x !== 0) return;
        if (targetY !== 0 && direction.y !== 0) return;
        
        nextDirection = { x: targetX, y: targetY };
    }

    // Hardware Event Interception Hooking
    window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        
        if (key === ' ' || key === 'spacebar') {
            e.preventDefault(); // Halt document scrolling defaults
            togglePause();
            return;
        }

        switch (e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                handleDirectionInput(0, -1);
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                handleDirectionInput(0, 1);
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                handleDirectionInput(-1, 0);
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                handleDirectionInput(1, 0);
                break;
        }
    });

    // Mobile D-Pad Control Listeners
    dpadUp.addEventListener('touchstart', (e) => { e.preventDefault(); handleDirectionInput(0, -1); });
    dpadDown.addEventListener('touchstart', (e) => { e.preventDefault(); handleDirectionInput(0, 1); });
    dpadLeft.addEventListener('touchstart', (e) => { e.preventDefault(); handleDirectionInput(-1, 0); });
    dpadRight.addEventListener('touchstart', (e) => { e.preventDefault(); handleDirectionInput(1, 0); });
    
    // Fallback mouse clicks for mobile components debugging on desktop layouts
    dpadUp.addEventListener('click', () => handleDirectionInput(0, -1));
    dpadDown.addEventListener('click', () => handleDirectionInput(0, 1));
    dpadLeft.addEventListener('click', () => handleDirectionInput(-1, 0));
    dpadRight.addEventListener('click', () => handleDirectionInput(1, 0));

    // Functional Interface Event Bindings
    initGameBtn.addEventListener('click', () => {
        initAudio();
        resetGameState();
        startCountdown();
    });

    resumeBtn.addEventListener('click', togglePause);
    
    restartBtn.addEventListener('click', () => {
        resetGameState();
        startCountdown();
    });

    panelPauseBtn.addEventListener('click', togglePause);
    
    panelRestartBtn.addEventListener('click', () => {
        cancelAnimationFrame(animationFrameId);
        resetGameState();
        startCountdown();
    });

    settingsToggle.addEventListener('click', () => {
        if (isPlaying && !isPaused) togglePause();
        settingsScreen.classList.add('active');
    });

    closeSettingsBtn.addEventListener('click', () => {
        difficulty = difficultySelect.value;
        settingsScreen.classList.remove('active');
    });

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        document.body.classList.toggle('dark-theme');
        setTimeout(renderCompleteStage, 50); // Force canvas redrawing sequence matching new colors
    });

    muteToggle.addEventListener('click', () => {
        isMuted = !isMuted;
        document.body.classList.toggle('muted', isMuted);
    });

    fullscreenToggle.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error(`Error enabling fullscreen system options: ${err.message}`);
            });
        } else {
            document.exitFullscreen();
        }
    });

    // Baseline Render Layout on initial setup presentation
    resetGameState();
    renderCompleteStage();
});