// Инициализация игры
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Элементы интерфейса
const scoreElement = document.getElementById('score');
const coinsElement = document.getElementById('coins');
const highScoreElement = document.getElementById('highScore');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const jumpBtn = document.getElementById('jumpBtn');
const gameState = document.getElementById('gameState');
const stateTitle = document.getElementById('stateTitle');
const stateMessage = document.getElementById('stateMessage');
const stateActionBtn = document.getElementById('stateActionBtn');
const pauseModal = document.getElementById('pauseModal');
const resumeBtn = document.getElementById('resumeBtn');
const restartFromPauseBtn = document.getElementById('restartFromPauseBtn');
const pauseStats = document.getElementById('pauseStats');
const timerCountElement = document.getElementById('timerCount');

// Глобальные переменные для аниме-анимации
let animeTimer = null;
let animeCountdown = 5;
let lastCoinCount = 0;

// Константы игры (ИЗМЕНЕНИЕ: сила прыжка = 7)
const GRAVITY = 0.5;
const JUMP_STRENGTH = -7; // ИЗМЕНЕНО с -10 на -7
const PIPE_SPEED = 3;
const PIPE_GAP = 150;
const PIPE_WIDTH = 80;
const PIPE_FREQUENCY = 1500;
const BIRD_SIZE = 40;
const FLOOR_HEIGHT = 80;
const COIN_SPAWN_CHANCE = 0.4; // 40% шанс появления монеты

// Цвета
const COLORS = {
    SKY: '#0f3460',
    BIRD: '#ffd700',
    BIRD_EYE: '#000',
    BIRD_BEAK: '#ff6b35',
    BIRD_WING: '#ff9500',
    PIPE: '#1a5f7a',
    PIPE_EDGE: '#21867a',
    FLOOR: '#3a2519',
    GRASS: '#5a8f29',
    CLOUD: 'rgba(255, 255, 255, 0.7)',
    TEXT: '#ffffff',
    TEXT_SHADOW: '#000000',
    COIN_GOLD: '#ffd700',
    COIN_YELLOW: '#ffed4e',
    COIN_ORANGE: '#ffa500'
};

// Игровые переменные
let game = {
    score: 0,
    coins: 0,
    highScore: localStorage.getItem('flappyHighScore') || 0,
    highCoins: localStorage.getItem('flappyHighCoins') || 0,
    state: 'start',
    pipes: [],
    coinsList: [],
    particles: [],
    lastPipeTime: 0,
    floorX: 0,
    animationId: null,
    lastCoinTime: 0,
    coinFrequency: 2000 // монета каждые 2 секунды
};

// Частицы для фейерверка
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = Math.random() * 8 + 3; // Уменьшил размер
        this.speedX = Math.random() * 4 - 2; // Уменьшил скорость
        this.speedY = Math.random() * 4 - 2;
        this.life = 25; // Уменьшил время жизни
        this.gravity = 0.08;
    }
    
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.speedY += this.gravity;
        this.life--;
        this.size *= 0.95;
    }
    
    draw() {
        ctx.globalAlpha = this.life / 25;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// Птица
const bird = {
    x: canvas.width / 3,
    y: canvas.height / 2,
    velocity: 0,
    size: BIRD_SIZE,
    rotation: 0,
    wingState: 0,
    wingSpeed: 0.3,
    alive: true,
    trail: [],
    
    jump() {
        if (this.alive && game.state === 'playing') {
            this.velocity = JUMP_STRENGTH;
            this.rotation = -30;
            playSound('jump');
            
            // Добавляем частицы при прыжке
            for (let i = 0; i < 5; i++) {
                game.particles.push(new Particle(
                    this.x,
                    this.y,
                    ['#ffd700', '#ff9500', '#ff6b35'][Math.floor(Math.random() * 3)]
                ));
            }
        }
    },
    
    update() {
        if (game.state === 'playing' && this.alive) {
            // Гравитация
            this.velocity += GRAVITY;
            this.y += this.velocity;
            
            // Вращение птицы
            this.rotation = Math.max(-30, Math.min(this.velocity * 3, 90));
            
            // Анимация крыльев
            this.wingState = (this.wingState + this.wingSpeed) % (Math.PI * 2);
            
            // Добавляем позицию в след
            this.trail.push({x: this.x, y: this.y});
            if (this.trail.length > 10) {
                this.trail.shift();
            }
            
            // Проверка границ
            if (this.y < 0) {
                this.y = 0;
                this.velocity = 0;
            }
            
            if (this.y > canvas.height - FLOOR_HEIGHT - this.size) {
                this.gameOver();
            }
        }
    },
    
    draw() {
        // Рисуем след
        for (let i = 0; i < this.trail.length; i++) {
            const point = this.trail[i];
            const alpha = i / this.trail.length * 0.3;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = COLORS.BIRD;
            ctx.beginPath();
            ctx.arc(point.x, point.y, this.size / 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        
        // Рисуем птицу
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation * Math.PI / 180);
        
        // Тело птицы
        ctx.fillStyle = COLORS.BIRD;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.size / 2, this.size / 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Крыло
        const wingFlap = Math.sin(this.wingState) * 8;
        ctx.fillStyle = COLORS.BIRD_WING;
        ctx.beginPath();
        ctx.ellipse(-10, wingFlap, 15, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Глаз
        ctx.fillStyle = COLORS.BIRD_EYE;
        ctx.beginPath();
        ctx.arc(15, -8, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(17, -10, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Клюв
        ctx.fillStyle = COLORS.BIRD_BEAK;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(40, -5);
        ctx.lineTo(20, 5);
        ctx.closePath();
        ctx.fill();
        
        // Блеск на клюве
        ctx.fillStyle = '#ffed4e';
        ctx.beginPath();
        ctx.ellipse(25, 0, 5, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    },
    
    getRect() {
        return {
            x: this.x - this.size/2,
            y: this.y - this.size/2,
            width: this.size,
            height: this.size
        };
    },
    
    gameOver() {
        if (this.alive) {
            this.alive = false;
            game.state = 'gameOver';
            updateHighScore();
            showGameState('gameOver');
            playSound('hit');
            
            // Создаем фейерверк при проигрыше
            createFirework(this.x, this.y);
        }
    },
    
    reset() {
        this.x = canvas.width / 3;
        this.y = canvas.height / 2;
        this.velocity = 0;
        this.rotation = 0;
        this.wingState = 0;
        this.alive = true;
        this.trail = [];
    }
};

// Монеты
class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.collected = false;
        this.spin = 0;
        this.bounce = 0;
        this.bounceSpeed = 0.1;
        this.originalY = y;
    }
    
    update() {
        this.spin += 0.1;
        this.bounce += this.bounceSpeed;
        this.y = this.originalY + Math.sin(this.bounce) * 10;
    }
    
    draw() {
        if (!this.collected) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.spin);
            
            // Внешний круг монеты
            ctx.fillStyle = COLORS.COIN_GOLD;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Внутренний круг
            ctx.fillStyle = COLORS.COIN_YELLOW;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 0.8, 0, Math.PI * 2);
            ctx.fill();
            
            // Блеск
            ctx.fillStyle = COLORS.COIN_ORANGE;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 0.5, 0, Math.PI * 2);
            ctx.fill();
            
            // Буква "В" на монете
            ctx.fillStyle = COLORS.COIN_GOLD;
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('В', 0, 0);
            
            // Блестящий эффект
            ctx.globalAlpha = 0.7;
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(-this.radius * 0.3, -this.radius * 0.3, this.radius * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            
            ctx.restore();
        }
    }
    
    getRect() {
        return {
            x: this.x - this.radius,
            y: this.y - this.radius,
            width: this.radius * 2,
            height: this.radius * 2
        };
    }
    
    collect() {
        if (!this.collected) {
            this.collected = true;
            game.coins++;
            coinsElement.textContent = game.coins;
            playSound('coin');
            showCongratMessage();
            createFirework(this.x, this.y);
            
            // Проверяем, собрано ли 5 монет
            if (game.coins % 5 === 0 && game.coins > 0 && game.coins !== lastCoinCount) {
                lastCoinCount = game.coins;
                setTimeout(() => {
                    showAnimeGirlAnimation();
                }, 800); // Небольшая задержка перед показом анимации
            }
            
            return true;
        }
        return false;
    }
}

// Трубы
class Pipe {
    constructor() {
        this.x = canvas.width;
        this.width = PIPE_WIDTH;
        this.height = Math.random() * (canvas.height - FLOOR_HEIGHT - PIPE_GAP - 100) + 50;
        this.passed = false;
        this.topColor = COLORS.PIPE;
        this.edgeColor = '#2a9d8f';
        this.hasCoin = Math.random() < COIN_SPAWN_CHANCE;
        this.coin = null;
        
        // Создаем монету, если нужно
        if (this.hasCoin) {
            const coinY = this.height + PIPE_GAP / 2;
            this.coin = new Coin(this.x + this.width / 2, coinY);
        }
    }
    
    update() {
        this.x -= PIPE_SPEED;
        
        // Обновляем монету
        if (this.coin && !this.coin.collected) {
            this.coin.x = this.x + this.width / 2;
            this.coin.update();
        }
    }
    
    draw() {
        // Верхняя труба
        ctx.fillStyle = this.topColor;
        ctx.fillRect(this.x, 0, this.width, this.height);
        
        // Крышка верхней трубы
        ctx.fillStyle = this.edgeColor;
        ctx.fillRect(this.x - 10, this.height - 20, this.width + 20, 20);
        
        // Нижняя труба
        const bottomY = this.height + PIPE_GAP;
        ctx.fillStyle = this.topColor;
        ctx.fillRect(this.x, bottomY, this.width, canvas.height - bottomY - FLOOR_HEIGHT);
        
        // Крышка нижней трубы
        ctx.fillStyle = this.edgeColor;
        ctx.fillRect(this.x - 10, bottomY, this.width + 20, 20);
        
        // Рисуем монету
        if (this.coin && !this.coin.collected) {
            this.coin.draw();
        }
    }
    
    getRectTop() {
        return {
            x: this.x,
            y: 0,
            width: this.width,
            height: this.height
        };
    }
    
    getRectBottom() {
        return {
            x: this.x,
            y: this.height + PIPE_GAP,
            width: this.width,
            height: canvas.height - (this.height + PIPE_GAP) - FLOOR_HEIGHT
        };
    }
    
    isOffScreen() {
        return this.x < -this.width;
    }
    
    collidesWith(rect) {
        const top = this.getRectTop();
        const bottom = this.getRectBottom();
        
        return (rect.x < top.x + top.width &&
                rect.x + rect.width > top.x &&
                rect.y < top.y + top.height &&
                rect.y + rect.height > top.y) ||
               (rect.x < bottom.x + bottom.width &&
                rect.x + rect.width > bottom.x &&
                rect.y < bottom.y + bottom.height &&
                rect.y + rect.height > bottom.y);
    }
    
    checkCoinCollision(birdRect) {
        if (this.coin && !this.coin.collected) {
            const coinRect = this.coin.getRect();
            if (birdRect.x < coinRect.x + coinRect.width &&
                birdRect.x + birdRect.width > coinRect.x &&
                birdRect.y < coinRect.y + coinRect.height &&
                birdRect.y + birdRect.height > coinRect.y) {
                return this.coin.collect();
            }
        }
        return false;
    }
}

// Облака
const clouds = [
    { x: 100, y: 80, speed: 0.5, size: 60 },
    { x: 300, y: 120, speed: 0.3, size: 80 },
    { x: 500, y: 60, speed: 0.7, size: 70 },
    { x: 700, y: 100, speed: 0.4, size: 90 }
];

// Звуки
const sounds = {
    jump: new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ'),
    hit: new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ'),
    point: new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ'),
    coin: new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ')
};

// Создаем простые звуки
function createSounds() {
    try {
        // Звук прыжка
        const jumpAudioContext = new (window.AudioContext || window.webkitAudioContext)();
        const jumpOscillator = jumpAudioContext.createOscillator();
        const jumpGain = jumpAudioContext.createGain();
        
        jumpOscillator.connect(jumpGain);
        jumpGain.connect(jumpAudioContext.destination);
        
        jumpOscillator.frequency.value = 600;
        jumpGain.gain.value = 0.2;
        
        jumpOscillator.start();
        jumpOscillator.stop(jumpAudioContext.currentTime + 0.1);
        
        // Звук монеты
        const coinAudioContext = new (window.AudioContext || window.webkitAudioContext)();
        const coinOscillator = coinAudioContext.createOscillator();
        const coinGain = coinAudioContext.createGain();
        
        coinOscillator.connect(coinGain);
        coinGain.connect(coinAudioContext.destination);
        
        coinOscillator.frequency.value = 1200;
        coinGain.gain.value = 0.3;
        
        coinOscillator.start();
        coinOscillator.stop(coinAudioContext.currentTime + 0.2);
    } catch (e) {
        console.log('Звуки не поддерживаются');
    }
}

// Фейерверк
function createFirework(x, y) {
    const colors = ['#ffd700', '#ff9500', '#ff6b35', '#ff4757'];
    for (let i = 0; i < 15; i++) { // Уменьшил количество частиц
        game.particles.push(new Particle(x, y, colors[Math.floor(Math.random() * colors.length)]));
    }
}

// Показать сообщение "Красава Вова!" в стиле iOS баннера
function showCongratMessage() {
    const banner = document.getElementById('congratMessage');
    
    // Скрываем предыдущее сообщение если оно видимо
    banner.classList.remove('show');
    
    // Даем время для завершения анимации скрытия
    setTimeout(() => {
        // Сбрасываем анимацию прогресса
        const progressBar = banner.querySelector('.banner-progress');
        progressBar.style.animation = 'none';
        
        // Показываем баннер
        banner.classList.add('show');
        
        // Запускаем анимацию прогресса
        setTimeout(() => {
            progressBar.style.animation = 'progressBar 2.5s linear forwards';
        }, 10);
        
        // Автоматически скрываем через 2.5 секунды
        setTimeout(() => {
            banner.classList.remove('show');
        }, 2500);
        
    }, 300);
}

// Показать анимацию танцующей девушки
function showAnimeGirlAnimation() {
    if (game.state === 'playing') {
        // Сохраняем состояние игры
        game.state = 'paused';
        
        // Показываем анимацию
        const animeContainer = document.getElementById('animeGirlAnimation');
        animeContainer.classList.add('show');
        
        // Сбрасываем и запускаем таймер
        animeCountdown = 5;
        timerCountElement.textContent = animeCountdown;
        
        // Сбрасываем анимацию прогресс-бара
        const progressBar = document.querySelector('.timer-progress');
        progressBar.style.animation = 'none';
        setTimeout(() => {
            progressBar.style.animation = 'timerCountdown 5s linear forwards';
        }, 10);
        
        // Запускаем обратный отсчет
        clearInterval(animeTimer);
        animeTimer = setInterval(() => {
            animeCountdown--;
            timerCountElement.textContent = animeCountdown;
            
            if (animeCountdown <= 0) {
                hideAnimeGirlAnimation();
            }
        }, 1000);
        
        // Играем праздничный звук
        playSound('celebration');
    }
}

// Скрыть анимацию танцующей девушки
function hideAnimeGirlAnimation() {
    clearInterval(animeTimer);
    
    const animeContainer = document.getElementById('animeGirlAnimation');
    animeContainer.classList.remove('show');
    
    // Возвращаем игру через небольшую задержку
    setTimeout(() => {
        if (!bird.alive) {
            game.state = 'gameOver';
            showGameState('gameOver');
        } else {
            game.state = 'playing';
            playGame();
        }
    }, 500);
}

// Создать праздничный звук
function createCelebrationSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Создаем несколько осцилляторов для праздничного звука
        for (let i = 0; i < 3; i++) {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800 + i * 200;
            oscillator.type = 'sine';
            
            gainNode.gain.value = 0.1;
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 1);
        }
    } catch (e) {
        console.log('Звук праздника не поддерживается');
    }
}

function playSound(type) {
    try {
        if (type === 'celebration') {
            createCelebrationSound();
            return;
        }
        
        if (sounds[type]) {
            sounds[type].currentTime = 0;
            sounds[type].play();
        }
    } catch (e) {
        // Если звуки не загружены, игнорируем
    }
}

// Инициализация игры
function init() {
    highScoreElement.textContent = game.highScore;
    createSounds();
    draw();
    setupEventListeners();
}

// Настройка обработчиков событий
function setupEventListeners() {
    // Клавиатура
    document.addEventListener('keydown', (e) => {
        switch(e.code) {
            case 'Space':
            case 'ArrowUp':
                e.preventDefault();
                bird.jump();
                if (game.state === 'start') startGame();
                break;
            case 'KeyP':
                togglePause();
                break;
            case 'KeyR':
                restartGame();
                break;
        }
    });
    
    // Мышь
    canvas.addEventListener('click', () => {
        bird.jump();
        if (game.state === 'start') startGame();
    });
    
    // Кнопки интерфейса
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', restartGame);
    pauseBtn.addEventListener('click', togglePause);
    jumpBtn.addEventListener('click', () => bird.jump());
    stateActionBtn.addEventListener('click', handleStateAction);
    resumeBtn.addEventListener('click', resumeGame);
    restartFromPauseBtn.addEventListener('click', restartGame);
}

// Начало игры
function startGame() {
    if (game.state === 'start' || game.state === 'gameOver') {
        game.state = 'playing';
        game.score = 0;
        game.coins = 0;
        lastCoinCount = 0;
        game.pipes = [];
        game.coinsList = [];
        game.particles = [];
        game.lastPipeTime = Date.now();
        game.lastCoinTime = Date.now();
        game.floorX = 0;
        bird.reset();
        updateScore();
        updateCoins();
        hideGameState();
        playGame();
    }
}

// Перезапуск игры
function restartGame() {
    // Очищаем таймер аниме
    clearInterval(animeTimer);
    
    // Скрываем анимацию если она показывается
    const animeContainer = document.getElementById('animeGirlAnimation');
    animeContainer.classList.remove('show');
    
    game.state = 'playing';
    game.score = 0;
    game.coins = 0;
    lastCoinCount = 0;
    game.pipes = [];
    game.coinsList = [];
    game.particles = [];
    game.lastPipeTime = Date.now();
    game.lastCoinTime = Date.now();
    game.floorX = 0;
    bird.reset();
    updateScore();
    updateCoins();
    hideGameState();
    hidePauseModal();
    playGame();
}

// Пауза
function togglePause() {
    if (game.state === 'playing') {
        // Если показывается аниме-анимация, не ставим паузу
        const animeContainer = document.getElementById('animeGirlAnimation');
        if (animeContainer.classList.contains('show')) {
            return;
        }
        
        game.state = 'paused';
        pauseStats.textContent = `Собрано монет: ${game.coins} | Счет: ${game.score}`;
        showPauseModal();
    } else if (game.state === 'paused') {
        resumeGame();
    }
}

// Продолжить игру
function resumeGame() {
    if (game.state === 'paused') {
        game.state = 'playing';
        hidePauseModal();
        playGame();
    }
}

// Основной игровой цикл
function playGame() {
    if (game.animationId) {
        cancelAnimationFrame(game.animationId);
    }
    
    function gameLoop() {
        update();
        draw();
        
        if (game.state === 'playing') {
            game.animationId = requestAnimationFrame(gameLoop);
        }
    }
    
    gameLoop();
}

// Обновление игрового состояния
function update() {
    if (game.state !== 'playing') return;
    
    // Обновление птицы
    bird.update();
    
    // Генерация труб
    const currentTime = Date.now();
    if (currentTime - game.lastPipeTime > PIPE_FREQUENCY) {
        game.pipes.push(new Pipe());
        game.lastPipeTime = currentTime;
    }
    
    // Обновление труб и проверка столкновений
    for (let i = game.pipes.length - 1; i >= 0; i--) {
        const pipe = game.pipes[i];
        pipe.update();
        
        // Проверка столкновений с трубой
        if (pipe.collidesWith(bird.getRect())) {
            bird.gameOver();
            return;
        }
        
        // Проверка сбора монеты
        pipe.checkCoinCollision(bird.getRect());
        
        // Проверка счета за трубу
        if (!pipe.passed && pipe.x + pipe.width < bird.x) {
            pipe.passed = true;
            game.score++;
            updateScore();
            playSound('point');
        }
        
        // Удаление труб за экраном
        if (pipe.isOffScreen()) {
            game.pipes.splice(i, 1);
        }
    }
    
    // Обновление облаков
    clouds.forEach(cloud => {
        cloud.x -= cloud.speed;
        if (cloud.x < -cloud.size * 2) {
            cloud.x = canvas.width + cloud.size;
            cloud.y = Math.random() * 150 + 30;
        }
    });
    
    // Обновление частиц
    for (let i = game.particles.length - 1; i >= 0; i--) {
        game.particles[i].update();
        if (game.particles[i].life <= 0) {
            game.particles.splice(i, 1);
        }
    }
    
    // Обновление пола
    game.floorX = (game.floorX - PIPE_SPEED) % 35;
}

// Отрисовка игры
function draw() {
    // Небо
    ctx.fillStyle = COLORS.SKY;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Облака
    ctx.fillStyle = COLORS.CLOUD;
    clouds.forEach(cloud => {
        ctx.beginPath();
        ctx.arc(cloud.x, cloud.y, cloud.size * 0.4, 0, Math.PI * 2);
        ctx.arc(cloud.x + cloud.size * 0.3, cloud.y - cloud.size * 0.2, cloud.size * 0.35, 0, Math.PI * 2);
        ctx.arc(cloud.x + cloud.size * 0.6, cloud.y, cloud.size * 0.4, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Трубы
    game.pipes.forEach(pipe => pipe.draw());
    
    // Частицы
    game.particles.forEach(particle => particle.draw());
    
    // Птица
    bird.draw();
    
    // Пол
    for (let i = 0; i < Math.ceil(canvas.width / 35) + 1; i++) {
        const x = i * 35 - game.floorX;
        
        // Земля
        ctx.fillStyle = COLORS.FLOOR;
        ctx.fillRect(x, canvas.height - FLOOR_HEIGHT, 35, FLOOR_HEIGHT);
        
        // Трава
        ctx.fillStyle = COLORS.GRASS;
        ctx.fillRect(x, canvas.height - FLOOR_HEIGHT, 35, 15);
        
        // Текстура земли
        ctx.fillStyle = '#a0522d';
        ctx.fillRect(x + 5, canvas.height - FLOOR_HEIGHT + 20, 25, 5);
        ctx.fillRect(x + 10, canvas.height - FLOOR_HEIGHT + 35, 15, 5);
    }
    
    // Счет
    ctx.fillStyle = COLORS.TEXT_SHADOW;
    ctx.font = 'bold 48px Arial';
    ctx.fillText(game.score, canvas.width / 2 + 2, 62);
    
    ctx.fillStyle = COLORS.TEXT;
    ctx.fillText(game.score, canvas.width / 2, 60);
    
    // Счетчик монет в углу
    ctx.font = 'bold 36px Arial';
    ctx.fillStyle = '#000';
    ctx.fillText(`🪙 ${game.coins}`, 20 + 2, 60 + 2);
    ctx.fillStyle = '#ffd700';
    ctx.fillText(`🪙 ${game.coins}`, 20, 60);
    
    // Статус игры
    if (game.state === 'paused') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 60px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('ПАУЗА', canvas.width / 2, canvas.height / 2);
        ctx.font = 'bold 30px Arial';
        ctx.fillText('Собрано монет: ' + game.coins, canvas.width / 2, canvas.height / 2 + 60);
        ctx.textAlign = 'left';
    }
}

// Обновление счета
function updateScore() {
    scoreElement.textContent = game.score;
}

// Обновление счетчика монет
function updateCoins() {
    coinsElement.textContent = game.coins;
}

// Обновление рекорда
function updateHighScore() {
    if (game.score > game.highScore) {
        game.highScore = game.score;
        localStorage.setItem('flappyHighScore', game.highScore);
        highScoreElement.textContent = game.highScore;
    }
    
    if (game.coins > game.highCoins) {
        game.highCoins = game.coins;
        localStorage.setItem('flappyHighCoins', game.highCoins);
    }
}

// Показать состояние игры
function showGameState(state) {
    gameState.style.display = 'flex';
    
    switch(state) {
        case 'start':
            stateTitle.textContent = 'Flappy Bird';
            stateMessage.textContent = 'Собирай монеты и становись чемпионом!';
            stateActionBtn.innerHTML = '<i class="fas fa-play"></i> Начать игру';
            break;
        case 'gameOver':
            stateTitle.textContent = 'Игра окончена!';
            stateMessage.textContent = `Счет: ${game.score} | Монеты: ${game.coins}`;
            stateActionBtn.innerHTML = '<i class="fas fa-redo"></i> Играть снова';
            break;
    }
}

// Скрыть состояние игры
function hideGameState() {
    gameState.style.display = 'none';
}

// Показать модальное окно паузы
function showPauseModal() {
    pauseModal.style.display = 'flex';
}

// Скрыть модальное окно паузы
function hidePauseModal() {
    pauseModal.style.display = 'none';
}

// Обработка действия в состоянии игры
function handleStateAction() {
    if (game.state === 'start' || game.state === 'gameOver') {
        startGame();
    }
}

// Инициализация при загрузке
window.addEventListener('load', () => {
    init();
    showGameState('start');
});

// Адаптация размера canvas
function resizeCanvas() {
    const container = canvas.parentElement;
    const containerWidth = container.clientWidth;
    const aspectRatio = 800 / 600;
    
    canvas.width = containerWidth;
    canvas.height = containerWidth / aspectRatio;
    
    // Перерисовываем
    draw();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();