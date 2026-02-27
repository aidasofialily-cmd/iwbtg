/**
 * I Want To Be The Guy (Clone)
 * Game Engine
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const deathCountElement = document.getElementById('death-count');

// Game constants
const WIDTH = 800;
const HEIGHT = 608;
const BLOCK_SIZE = 32;
const GRAVITY = 0.4;
const JUMP_FORCE = -8.5;
const DOUBLE_JUMP_FORCE = -7;
const MOVE_SPEED = 3;
const BULLET_SPEED = 7;

canvas.width = WIDTH;
canvas.height = HEIGHT;

// Level data
const levelMap = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,2,2,2,0,0,0,0,0,0,0,0,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,2,2,2,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

const platforms = [];
const spikes = [];
const apples = [];
const bullets = [];

class Bullet {
    constructor(x, y, dir) {
        this.x = x;
        this.y = y;
        this.vx = dir * BULLET_SPEED;
        this.width = 4;
        this.height = 4;
        this.active = true;
    }

    update() {
        this.x += this.vx;
        if (this.x < 0 || this.x > WIDTH) this.active = false;

        // Bullet vs Platform collision
        platforms.forEach(p => {
            if (this.x < p.x + p.width &&
                this.x + this.width > p.x &&
                this.y < p.y + p.height &&
                this.y + this.height > p.y) {
                this.active = false;
            }
        });
    }

    draw() {
        ctx.fillStyle = 'yellow';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
}

class Apple {
    constructor(x, y) {
        this.spawnX = x;
        this.spawnY = y;
        this.x = x;
        this.y = y;
        this.radius = 10;
        this.vy = 0;
        this.triggered = false;
        this.triggerRange = 100;
        this.active = true;
    }

    reset() {
        this.x = this.spawnX;
        this.y = this.spawnY;
        this.vy = 0;
        this.triggered = false;
        this.active = true;
    }

    update(player) {
        if (!this.active) return;

        if (!this.triggered) {
            if (Math.abs(player.x - this.x) < this.triggerRange && player.y > this.y) {
                this.triggered = true;
            }
        } else {
            this.vy += GRAVITY;
            this.y += this.vy;
        }

        if (!player.isDead) {
            const dx = player.x + player.width / 2 - this.x;
            const dy = player.y + player.height / 2 - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < this.radius + 5) {
                player.die();
            }
        }

        // Bullet vs Apple collision
        bullets.forEach(b => {
            const dx = b.x - this.x;
            const dy = b.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < this.radius) {
                this.active = false;
                b.active = false;
            }
        });
    }

    draw() {
        if (!this.active) return;
        ctx.fillStyle = '#f00';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4a0';
        ctx.fillRect(this.x - 2, this.y - this.radius - 4, 4, 6);
    }
}

function initLevel() {
    platforms.length = 0;
    spikes.length = 0;
    apples.length = 0;
    bullets.length = 0;
    for (let y = 0; y < levelMap.length; y++) {
        for (let x = 0; x < levelMap[y].length; x++) {
            const type = levelMap[y][x];
            const px = x * BLOCK_SIZE;
            const py = y * BLOCK_SIZE;
            if (type === 1) {
                platforms.push({ x: px, y: py, width: BLOCK_SIZE, height: BLOCK_SIZE });
            } else if (type >= 2 && type <= 5) {
                spikes.push({ x: px, y: py, type: type });
            }
        }
    }
    apples.push(new Apple(300, 200));
    apples.push(new Apple(500, 100));
}

initLevel();

const keys = {};
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

class Player {
    constructor(x, y) {
        this.spawnX = x;
        this.spawnY = y;
        this.reset();
        this.width = 11;
        this.height = 21;
    }

    reset() {
        this.x = this.spawnX;
        this.y = this.spawnY;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.canDoubleJump = false;
        this.facing = 1;
        this.isDead = false;
        apples.forEach(a => a.reset());
        bullets.length = 0;
    }

    die() {
        if (this.isDead) return;
        this.isDead = true;
        deaths++;
        deathCountElement.textContent = `Deaths: ${deaths}`;
    }

    jump() {
        if (this.isDead) return;
        if (this.onGround) {
            this.vy = JUMP_FORCE;
            this.onGround = false;
            this.canDoubleJump = true;
        } else if (this.canDoubleJump) {
            this.vy = DOUBLE_JUMP_FORCE;
            this.canDoubleJump = false;
        }
    }

    shoot() {
        if (this.isDead) return;
        if (bullets.length < 4) { // Original IWBTG limit
            bullets.push(new Bullet(this.x + (this.facing === 1 ? this.width : 0), this.y + 10, this.facing));
        }
    }

    update() {
        if (this.isDead) return;

        if (keys['ArrowLeft']) {
            this.vx = -MOVE_SPEED;
            this.facing = -1;
        } else if (keys['ArrowRight']) {
            this.vx = MOVE_SPEED;
            this.facing = 1;
        } else {
            this.vx = 0;
        }

        this.vy += GRAVITY;

        this.x += this.vx;
        this.checkPlatformCollision(this.vx, 0);

        this.y += this.vy;
        this.onGround = false;
        this.checkPlatformCollision(0, this.vy);

        this.checkSpikeCollision();

        if (this.x < 0) this.x = 0;
        if (this.x + this.width > WIDTH) this.x = WIDTH - this.width;
        if (this.y > HEIGHT) this.die();
    }

    checkPlatformCollision(vx, vy) {
        platforms.forEach(p => {
            if (this.x < p.x + p.width &&
                this.x + this.width > p.x &&
                this.y < p.y + p.height &&
                this.y + this.height > p.y) {

                if (vx > 0) {
                    this.x = p.x - this.width;
                    this.vx = 0;
                } else if (vx < 0) {
                    this.x = p.x + p.width;
                    this.vx = 0;
                }

                if (vy > 0) {
                    this.y = p.y - this.height;
                    this.vy = 0;
                    this.onGround = true;
                    this.canDoubleJump = false;
                } else if (vy < 0) {
                    this.y = p.y + p.height;
                    this.vy = 0;
                }
            }
        });
    }

    checkSpikeCollision() {
        spikes.forEach(s => {
            const padding = 4;
            if (this.x < s.x + BLOCK_SIZE - padding &&
                this.x + this.width > s.x + padding &&
                this.y < s.y + BLOCK_SIZE - padding &&
                this.y + this.height > s.y + padding) {
                this.die();
            }
        });
    }

    draw() {
        if (this.isDead) {
            ctx.fillStyle = '#f00';
            for (let i = 0; i < 8; i++) {
                ctx.fillRect(this.x + Math.random() * 20 - 10, this.y + Math.random() * 20 - 10, 4, 4);
            }
            return;
        }
        ctx.fillStyle = '#00f';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = 'white';
        const eyeX = this.facing === 1 ? this.x + this.width - 4 : this.x + 2;
        ctx.fillRect(eyeX, this.y + 4, 2, 2);
    }
}

const player = new Player(64, 500);

function drawLevel() {
    ctx.fillStyle = '#555';
    platforms.forEach(p => {
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.strokeStyle = '#333';
        ctx.strokeRect(p.x, p.y, p.width, p.height);
    });

    spikes.forEach(s => {
        ctx.fillStyle = '#f00';
        ctx.beginPath();
        if (s.type === 2) { // Up
            ctx.moveTo(s.x, s.y + BLOCK_SIZE);
            ctx.lineTo(s.x + BLOCK_SIZE / 2, s.y);
            ctx.lineTo(s.x + BLOCK_SIZE, s.y + BLOCK_SIZE);
        } else if (s.type === 3) { // Down
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x + BLOCK_SIZE / 2, s.y + BLOCK_SIZE);
            ctx.lineTo(s.x + BLOCK_SIZE, s.y);
        }
        ctx.fill();
    });

    apples.forEach(a => a.draw());
    bullets.forEach(b => b.draw());
}

window.addEventListener('keydown', e => {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') player.jump();
    if (e.code === 'KeyR') player.reset();
    if (e.code === 'KeyZ') player.shoot();
});

let lastTime = 0;
let deaths = 0;

function update(deltaTime) {
    player.update();
    apples.forEach(a => a.update(player));

    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].update();
        if (!bullets[i].active) bullets.splice(i, 1);
    }
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawLevel();
    player.draw();

    if (player.isDead) {
        ctx.fillStyle = 'white';
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', WIDTH / 2, HEIGHT / 2);
        ctx.font = '24px Arial';
        ctx.fillText('Press R to Restart', WIDTH / 2, HEIGHT / 2 + 50);
        ctx.textAlign = 'left';
    }
}

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    update(deltaTime);
    draw();
    requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
