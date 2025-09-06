class EnhancedSnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gridSize = 24;
        this.tileCount = this.canvas.width / this.gridSize;
        
        // 游戏状态
        this.gameState = 'waiting'; // waiting, playing, paused, gameOver
        this.gameLoop = null;
        this.animationId = null;
        
        // 蛇的状态
        this.snake = [{x: 10, y: 10}];
        this.direction = {x: 1, y: 0};
        this.nextDirection = {x: 1, y: 0};
        
        // 食物
        this.food = {x: 15, y: 15};
        this.specialFood = null;
        this.specialFoodTimer = 0;
        
        // 分数和等级
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('snakeHighScore')) || 0;
        this.level = 1;
        this.baseSpeed = 200;
        this.currentSpeed = this.baseSpeed;
        
        // 设置
        this.settings = {
            speed: 5,
            sound: true,
            theme: 'classic'
        };
        
        // 成就系统
        this.achievements = {
            firstScore: { unlocked: false, name: '初出茅庐', desc: '获得第一分' },
            hundred: { unlocked: false, name: '百分达人', desc: '得分达到100分' },
            speedKing: { unlocked: false, name: '速度之王', desc: '达到最高速度等级' }
        };
        
        // 音效（使用Web Audio API模拟）
        this.audioContext = null;
        this.initAudio();
        
        // 粒子效果
        this.particles = [];
        
        this.initializeGame();
        this.setupEventListeners();
        this.loadSettings();
        this.updateDisplay();
    }
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    playSound(frequency, duration, type = 'sine') {
        if (!this.settings.sound || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }
    
    initializeGame() {
        this.loadAchievements();
        this.generateFood();
        this.drawGame();
        this.showOverlay('准备开始游戏', '按空格键或点击开始按钮开始游戏');
    }
    
    setupEventListeners() {
        // 按钮事件
        document.getElementById('startButton').addEventListener('click', () => this.startGame());
        document.getElementById('pauseButton').addEventListener('click', () => this.togglePause());
        document.getElementById('restartButton').addEventListener('click', () => this.restartGame());
        
        // 设置事件
        document.getElementById('speedSlider').addEventListener('input', (e) => this.updateSpeed(e.target.value));
        document.getElementById('soundToggle').addEventListener('change', (e) => this.toggleSound(e.target.checked));
        document.getElementById('themeSelect').addEventListener('change', (e) => this.changeTheme(e.target.value));
        
        // 键盘事件
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        // 防止页面滚动
        document.addEventListener('keydown', (e) => {
            if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code) > -1) {
                e.preventDefault();
            }
        }, false);
    }
    
    handleKeyPress(e) {
        const key = e.key;
        
        // 空格键控制游戏状态
        if (key === ' ') {
            e.preventDefault();
            if (this.gameState === 'waiting') {
                this.startGame();
            } else if (this.gameState === 'playing') {
                this.togglePause();
            } else if (this.gameState === 'paused') {
                this.togglePause();
            } else if (this.gameState === 'gameOver') {
                this.restartGame();
            }
            return;
        }
        
        // 方向键控制
        if (this.gameState !== 'playing') return;
        
        switch (key) {
            case 'ArrowLeft':
                if (this.direction.x !== 1) {
                    this.nextDirection = {x: -1, y: 0};
                }
                break;
            case 'ArrowUp':
                if (this.direction.y !== 1) {
                    this.nextDirection = {x: 0, y: -1};
                }
                break;
            case 'ArrowRight':
                if (this.direction.x !== -1) {
                    this.nextDirection = {x: 1, y: 0};
                }
                break;
            case 'ArrowDown':
                if (this.direction.y !== -1) {
                    this.nextDirection = {x: 0, y: 1};
                }
                break;
        }
    }
    
    startGame() {
        if (this.gameState === 'playing') return;
        
        this.gameState = 'playing';
        this.hideOverlay();
        this.updateButtonStates();
        this.gameLoop = setInterval(() => this.update(), this.currentSpeed);
        this.animate();
        this.playSound(440, 0.1);
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            clearInterval(this.gameLoop);
            this.showOverlay('游戏暂停', '按空格键继续游戏');
            this.playSound(330, 0.1);
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.hideOverlay();
            this.gameLoop = setInterval(() => this.update(), this.currentSpeed);
            this.playSound(440, 0.1);
        }
        this.updateButtonStates();
    }
    
    restartGame() {
        this.gameState = 'waiting';
        clearInterval(this.gameLoop);
        
        // 重置游戏状态
        this.snake = [{x: 10, y: 10}];
        this.direction = {x: 1, y: 0};
        this.nextDirection = {x: 1, y: 0};
        this.score = 0;
        this.level = 1;
        this.currentSpeed = this.baseSpeed;
        this.particles = [];
        this.specialFood = null;
        this.specialFoodTimer = 0;
        
        this.generateFood();
        this.updateDisplay();
        this.updateButtonStates();
        this.showOverlay('准备开始游戏', '按空格键或点击开始按钮开始游戏');
        this.drawGame();
        this.playSound(220, 0.2);
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        // 更新方向
        this.direction = {...this.nextDirection};
        
        // 移动蛇
        this.moveSnake();
        
        // 检查碰撞
        if (this.checkCollision()) {
            this.gameOver();
            return;
        }
        
        // 检查食物碰撞
        if (this.checkFoodCollision()) {
            this.eatFood();
        }
        
        // 检查特殊食物碰撞
        if (this.specialFood && this.checkSpecialFoodCollision()) {
            this.eatSpecialFood();
        }
        
        // 更新特殊食物计时器
        this.updateSpecialFood();
        
        // 更新粒子
        this.updateParticles();
    }
    
    moveSnake() {
        const head = {
            x: this.snake[0].x + this.direction.x,
            y: this.snake[0].y + this.direction.y
        };
        
        this.snake.unshift(head);
        
        // 如果没有吃到食物，移除尾部
        if (!this.checkFoodCollision() && !this.checkSpecialFoodCollision()) {
            this.snake.pop();
        }
    }
    
    checkCollision() {
        const head = this.snake[0];
        
        // 检查墙壁碰撞
        if (head.x < 0 || head.x >= this.tileCount || head.y < 0 || head.y >= this.tileCount) {
            return true;
        }
        
        // 检查自身碰撞
        for (let i = 1; i < this.snake.length; i++) {
            if (head.x === this.snake[i].x && head.y === this.snake[i].y) {
                return true;
            }
        }
        
        return false;
    }
    
    checkFoodCollision() {
        const head = this.snake[0];
        return head.x === this.food.x && head.y === this.food.y;
    }
    
    checkSpecialFoodCollision() {
        if (!this.specialFood) return false;
        const head = this.snake[0];
        return head.x === this.specialFood.x && head.y === this.specialFood.y;
    }
    
    eatFood() {
        this.score += 10;
        this.generateFood();
        this.updateLevel();
        this.updateDisplay();
        this.checkAchievements();
        this.createParticles(this.food.x * this.gridSize, this.food.y * this.gridSize, '#48bb78');
        this.playSound(660, 0.1);
        
        // 随机生成特殊食物
        if (Math.random() < 0.3 && !this.specialFood) {
            this.generateSpecialFood();
        }
    }
    
    eatSpecialFood() {
        this.score += 50;
        this.createParticles(this.specialFood.x * this.gridSize, this.specialFood.y * this.gridSize, '#ffd700');
        this.specialFood = null;
        this.specialFoodTimer = 0;
        this.updateDisplay();
        this.checkAchievements();
        this.playSound(880, 0.2, 'square');
    }
    
    generateFood() {
        let newFood;
        do {
            newFood = {
                x: Math.floor(Math.random() * this.tileCount),
                y: Math.floor(Math.random() * this.tileCount)
            };
        } while (this.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y) ||
                 (this.specialFood && newFood.x === this.specialFood.x && newFood.y === this.specialFood.y));
        
        this.food = newFood;
    }
    
    generateSpecialFood() {
        let newSpecialFood;
        do {
            newSpecialFood = {
                x: Math.floor(Math.random() * this.tileCount),
                y: Math.floor(Math.random() * this.tileCount)
            };
        } while (this.snake.some(segment => segment.x === newSpecialFood.x && segment.y === newSpecialFood.y) ||
                 (newSpecialFood.x === this.food.x && newSpecialFood.y === this.food.y));
        
        this.specialFood = newSpecialFood;
        this.specialFoodTimer = 300; // 5秒（假设60fps）
    }
    
    updateSpecialFood() {
        if (this.specialFood) {
            this.specialFoodTimer--;
            if (this.specialFoodTimer <= 0) {
                this.specialFood = null;
            }
        }
    }
    
    updateLevel() {
        const newLevel = Math.floor(this.score / 100) + 1;
        if (newLevel > this.level) {
            this.level = newLevel;
            this.currentSpeed = Math.max(50, this.baseSpeed - (this.level - 1) * 20);
            clearInterval(this.gameLoop);
            this.gameLoop = setInterval(() => this.update(), this.currentSpeed);
            this.playSound(1100, 0.3, 'sawtooth');
        }
    }
    
    createParticles(x, y, color) {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: x + this.gridSize / 2,
                y: y + this.gridSize / 2,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                life: 30,
                maxLife: 30,
                color: color
            });
        }
    }
    
    updateParticles() {
        this.particles = this.particles.filter(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.life--;
            return particle.life > 0;
        });
    }
    
    checkAchievements() {
        // 第一分
        if (this.score >= 10 && !this.achievements.firstScore.unlocked) {
            this.unlockAchievement('firstScore');
        }
        
        // 百分达人
        if (this.score >= 100 && !this.achievements.hundred.unlocked) {
            this.unlockAchievement('hundred');
        }
        
        // 速度之王
        if (this.level >= 10 && !this.achievements.speedKing.unlocked) {
            this.unlockAchievement('speedKing');
        }
    }
    
    unlockAchievement(achievementKey) {
        this.achievements[achievementKey].unlocked = true;
        this.saveAchievements();
        this.updateAchievementDisplay();
        this.playSound(1320, 0.5, 'triangle');
        
        // 显示成就通知
        this.showAchievementNotification(this.achievements[achievementKey]);
    }
    
    showAchievementNotification(achievement) {
        const notification = document.createElement('div');
        notification.className = 'achievement-notification';
        notification.innerHTML = `
            <div class="achievement-notification-content">
                <h4>🏆 成就解锁!</h4>
                <p><strong>${achievement.name}</strong></p>
                <p>${achievement.desc}</p>
            </div>
        `;
        
        // 添加样式
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #48bb78, #38a169);
            color: white;
            padding: 15px;
            border-radius: 10px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
            z-index: 1000;
            animation: slideInRight 0.5s ease-out;
            max-width: 300px;
        `;
        
        document.body.appendChild(notification);
        
        // 3秒后移除
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.5s ease-out';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 500);
        }, 3000);
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        clearInterval(this.gameLoop);
        
        // 更新最高分
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
        }
        
        this.updateDisplay();
        this.updateButtonStates();
        this.showOverlay('游戏结束!', `得分: ${this.score} | 最高分: ${this.highScore}\n按空格键重新开始`);
        this.playSound(220, 1, 'sawtooth');
    }
    
    animate() {
        this.drawGame();
        if (this.gameState === 'playing' || this.gameState === 'paused') {
            this.animationId = requestAnimationFrame(() => this.animate());
        }
    }
    
    drawGame() {
        // 清空画布
        this.ctx.fillStyle = '#1a202c';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格
        this.drawGrid();
        
        // 绘制食物
        this.drawFood();
        
        // 绘制特殊食物
        if (this.specialFood) {
            this.drawSpecialFood();
        }
        
        // 绘制蛇
        this.drawSnake();
        
        // 绘制粒子
        this.drawParticles();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = '#2d3748';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= this.tileCount; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.gridSize, 0);
            this.ctx.lineTo(i * this.gridSize, this.canvas.height);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.gridSize);
            this.ctx.lineTo(this.canvas.width, i * this.gridSize);
            this.ctx.stroke();
        }
    }
    
    drawSnake() {
        this.snake.forEach((segment, index) => {
            const x = segment.x * this.gridSize;
            const y = segment.y * this.gridSize;
            
            if (index === 0) {
                // 蛇头
                this.ctx.fillStyle = '#38a169';
                this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, this.gridSize - 4);
                
                // 眼睛
                this.ctx.fillStyle = '#ffffff';
                this.ctx.fillRect(x + 6, y + 6, 3, 3);
                this.ctx.fillRect(x + 15, y + 6, 3, 3);
            } else {
                // 蛇身
                const alpha = 1 - (index / this.snake.length) * 0.3;
                this.ctx.fillStyle = `rgba(72, 187, 120, ${alpha})`;
                this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, this.gridSize - 4);
            }
        });
    }
    
    drawFood() {
        const x = this.food.x * this.gridSize;
        const y = this.food.y * this.gridSize;
        
        this.ctx.fillStyle = '#e53e3e';
        this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, this.gridSize - 4);
        
        // 添加光泽效果
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.fillRect(x + 4, y + 4, this.gridSize - 12, this.gridSize - 12);
    }
    
    drawSpecialFood() {
        const x = this.specialFood.x * this.gridSize;
        const y = this.specialFood.y * this.gridSize;
        
        // 闪烁效果
        const alpha = 0.7 + 0.3 * Math.sin(Date.now() * 0.01);
        this.ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
        this.ctx.fillRect(x + 1, y + 1, this.gridSize - 2, this.gridSize - 2);
        
        // 内部
        this.ctx.fillStyle = '#ffd700';
        this.ctx.fillRect(x + 4, y + 4, this.gridSize - 8, this.gridSize - 8);
    }
    
    drawParticles() {
        this.particles.forEach(particle => {
            const alpha = particle.life / particle.maxLife;
            this.ctx.fillStyle = particle.color.replace(')', `, ${alpha})`);
            this.ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
        });
    }
    
    showOverlay(title, message) {
        const overlay = document.getElementById('gameOverlay');
        const titleElement = document.getElementById('overlayTitle');
        const messageElement = document.getElementById('overlayMessage');
        
        titleElement.textContent = title;
        messageElement.textContent = message;
        overlay.classList.remove('hidden');
    }
    
    hideOverlay() {
        const overlay = document.getElementById('gameOverlay');
        overlay.classList.add('hidden');
    }
    
    updateDisplay() {
        document.getElementById('current-score').textContent = this.score;
        document.getElementById('high-score').textContent = this.highScore;
        document.getElementById('game-level').textContent = this.level;
    }
    
    updateButtonStates() {
        const startBtn = document.getElementById('startButton');
        const pauseBtn = document.getElementById('pauseButton');
        const restartBtn = document.getElementById('restartButton');
        
        switch (this.gameState) {
            case 'waiting':
                startBtn.disabled = false;
                pauseBtn.disabled = true;
                pauseBtn.textContent = '暂停';
                break;
            case 'playing':
                startBtn.disabled = true;
                pauseBtn.disabled = false;
                pauseBtn.textContent = '暂停';
                break;
            case 'paused':
                startBtn.disabled = true;
                pauseBtn.disabled = false;
                pauseBtn.textContent = '继续';
                break;
            case 'gameOver':
                startBtn.disabled = false;
                pauseBtn.disabled = true;
                pauseBtn.textContent = '暂停';
                break;
        }
    }
    
    updateSpeed(value) {
        this.settings.speed = parseInt(value);
        document.getElementById('speedValue').textContent = value;
        this.baseSpeed = 300 - (value - 1) * 25;
        this.currentSpeed = Math.max(50, this.baseSpeed - (this.level - 1) * 20);
        
        if (this.gameState === 'playing') {
            clearInterval(this.gameLoop);
            this.gameLoop = setInterval(() => this.update(), this.currentSpeed);
        }
        
        this.saveSettings();
    }
    
    toggleSound(enabled) {
        this.settings.sound = enabled;
        this.saveSettings();
    }
    
    changeTheme(theme) {
        this.settings.theme = theme;
        document.body.setAttribute('data-theme', theme);
        this.saveSettings();
    }
    
    saveSettings() {
        localStorage.setItem('snakeSettings', JSON.stringify(this.settings));
    }
    
    loadSettings() {
        const saved = localStorage.getItem('snakeSettings');
        if (saved) {
            this.settings = {...this.settings, ...JSON.parse(saved)};
            
            // 应用设置
            document.getElementById('speedSlider').value = this.settings.speed;
            document.getElementById('speedValue').textContent = this.settings.speed;
            document.getElementById('soundToggle').checked = this.settings.sound;
            document.getElementById('themeSelect').value = this.settings.theme;
            
            this.updateSpeed(this.settings.speed);
            this.changeTheme(this.settings.theme);
        }
    }
    
    saveAchievements() {
        localStorage.setItem('snakeAchievements', JSON.stringify(this.achievements));
    }
    
    loadAchievements() {
        const saved = localStorage.getItem('snakeAchievements');
        if (saved) {
            const savedAchievements = JSON.parse(saved);
            Object.keys(savedAchievements).forEach(key => {
                if (this.achievements[key]) {
                    this.achievements[key].unlocked = savedAchievements[key].unlocked;
                }
            });
        }
        this.updateAchievementDisplay();
    }
    
    updateAchievementDisplay() {
        const achievementElements = document.querySelectorAll('.achievement-item');
        const achievementKeys = ['firstScore', 'hundred', 'speedKing'];
        
        achievementElements.forEach((element, index) => {
            const key = achievementKeys[index];
            if (key && this.achievements[key]) {
                if (this.achievements[key].unlocked) {
                    element.classList.remove('locked');
                    element.classList.add('unlocked');
                } else {
                    element.classList.remove('unlocked');
                    element.classList.add('locked');
                }
            }
        });
    }
}

// 添加动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// 初始化游戏
window.addEventListener('DOMContentLoaded', () => {
    new EnhancedSnakeGame();
});