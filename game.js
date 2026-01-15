const GAME_CONFIG = {
    width: 900,
    height: 600,
    lanes: [-180, 0, 180],
    bikeY: 430,
    baseSpeed: 220,
    maxSpeed: 620,
    nitroMaxSpeed: 900,
    accelRate: 260,
    brakeRate: 420,
    friction: 180,
    distanceScale: 0.06,
    obstacleSpawnBase: 1.3,
    coinSpawnInterval: 1.1,
    powerUpSpawnInterval: 9,
    nearMissDistance: 80,
    speedLineThreshold: 380,
    dustThreshold: 120
};

const COUNTRIES = [
    {
        name: "India",
        distance: 1200,
        background: 0x87CEEB,
        roadColor: 0x444444,
        obstacleMultiplier: 1,
        timeOfDay: "day"
    },
    {
        name: "Kenya",
        distance: 1500,
        background: 0xFFB347,
        roadColor: 0x333333,
        obstacleMultiplier: 0.85,
        timeOfDay: "sunset"
    },
    {
        name: "Norway",
        distance: 1900,
        background: 0x10162A,
        roadColor: 0x222222,
        obstacleMultiplier: 0.7,
        timeOfDay: "night"
    }
];

let app;
let world;
let road;
let bike;
let speedLinesContainer;
let dustContainer;
let hudContainer;
let distanceText;
let coinsText;
let speedText;
let centerText;
let blurFilter = null;

let textures = {};
const ONLINE_TEXTURES = {
    bike: "https://cdn.jsdelivr.net/gh/encharm/Font-Awesome-SVG-PNG/black/png/128/motorcycle.png"
};

let sounds = {
    accelerate: null,
    brake: null,
    gameMusic: null,
    animal: null
};

let state = {
    currentCountryIndex: 0,
    unlockedCountries: 1,
    speed: 0,
    targetSpeed: 260,
    distance: 0,
    coins: 0,
    totalCoins: 0,
    laneIndex: 1,
    laneAnimating: false,
    laneFromX: 0,
    laneToX: 0,
    laneT: 0,
    obstacleSpawnTimer: 0,
    coinSpawnTimer: 0,
    powerUpSpawnTimer: 0,
    shieldActive: false,
    shieldTimer: 0,
    nitroActive: false,
    nitroTimer: 0,
    slowActive: false,
    slowTimer: 0,
    timeScale: 1,
    shakeTime: 0,
    shakeStrength: 0,
    shakeDuration: 0,
    gamePhase: "running",
    upgradeLevels: {
        speed: 0,
        brake: 0,
        skin: 0
    }
};

let inputState = {
    accelerating: false,
    braking: false
};

let swipeStart = null;

let obstacles = [];
let coins = [];
let powerUps = [];

function initGame() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) {
        return;
    }

    const country = COUNTRIES[state.currentCountryIndex];

    app = new PIXI.Application({
        width: GAME_CONFIG.width,
        height: GAME_CONFIG.height,
        backgroundColor: country.background,
        view: canvas,
        antialias: true
    });

    world = new PIXI.Container();
    app.stage.addChild(world);

    speedLinesContainer = new PIXI.Container();
    dustContainer = new PIXI.Container();

    loadTextures();
    setupRoad();
    setupBike();
    setupEffectsContainers();
    setupHud();
    setupFilters();
    setupSounds();
    setupInput();

    app.ticker.add(gameLoop);
}

function loadTextures() {
    try {
        textures.bike = PIXI.Texture.from("assets/bike.png");
    } catch (e) {
        textures.bike = null;
    }
    try {
        textures.road = PIXI.Texture.from("assets/platform.jpg");
    } catch (e) {
        textures.road = null;
    }
    try {
        textures.bridge = PIXI.Texture.from("assets/bridge.png");
    } catch (e) {
        textures.bridge = null;
    }
    try {
        textures.bridge2 = PIXI.Texture.from("assets/bridge-2.png");
    } catch (e) {
        textures.bridge2 = null;
    }
}

function setupRoad() {
    const country = COUNTRIES[state.currentCountryIndex];
    const g = new PIXI.Graphics();
    g.beginFill(country.roadColor);
    g.drawRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
    g.endFill();
    road = g;
    road.x = 0;
    road.y = 0;
    world.addChild(road);

    const laneLine = new PIXI.Graphics();
    laneLine.lineStyle(2, 0xffffff, 0.25);
    const lanes = GAME_CONFIG.lanes;
    lanes.forEach(xOffset => {
        const x = GAME_CONFIG.width / 2 + xOffset;
        laneLine.moveTo(x, 0);
        laneLine.lineTo(x, GAME_CONFIG.height);
    });
    road.addChild(laneLine);
}

function setupBike() {
    let candidateTexture = textures.bike;
    let sprite = null;
    if (candidateTexture && candidateTexture.baseTexture && candidateTexture.baseTexture.valid) {
        sprite = new PIXI.Sprite(candidateTexture);
    } else {
        const remote = PIXI.Texture.from(ONLINE_TEXTURES.bike);
        if (remote && remote.baseTexture) {
            if (remote.baseTexture.valid) {
                sprite = new PIXI.Sprite(remote);
            } else {
                const temp = new PIXI.Graphics();
                temp.beginFill(0xff3333);
                temp.drawRoundedRect(-25, -45, 50, 90, 10);
                temp.endFill();
                bike = temp;
                bike.x = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[state.laneIndex];
                bike.y = GAME_CONFIG.bikeY;
                world.addChild(bike);
                remote.baseTexture.once("loaded", () => {
                    const s = new PIXI.Sprite(remote);
                    s.anchor.set(0.5, 0.5);
                    const targetHeight = 90;
                    const scale = targetHeight / s.height;
                    s.scale.set(scale);
                    s.x = bike.x;
                    s.y = bike.y;
                    world.removeChild(bike);
                    bike = s;
                    applyBikeSkinTint();
                    world.addChild(bike);
                });
                applyBikeSkinTint();
                return;
            }
        }
    }
    if (!sprite) {
        const g = new PIXI.Graphics();
        g.beginFill(0xff3333);
        g.drawRoundedRect(-25, -45, 50, 90, 10);
        g.endFill();
        bike = g;
    } else {
        sprite.anchor.set(0.5, 0.5);
        const targetHeight = 90;
        const scale = targetHeight / sprite.height;
        sprite.scale.set(scale);
        bike = sprite;
    }
    bike.x = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[state.laneIndex];
    bike.y = GAME_CONFIG.bikeY;

    applyBikeSkinTint();

    world.addChild(bike);
}

function setupEffectsContainers() {
    world.addChild(speedLinesContainer);
    world.addChild(dustContainer);
}

function setupHud() {
    hudContainer = new PIXI.Container();
    app.stage.addChild(hudContainer);

    const baseStyle = new PIXI.TextStyle({
        fill: "#ffffff",
        fontSize: 18,
        fontFamily: "Arial",
        fontWeight: "bold"
    });

    distanceText = new PIXI.Text("", baseStyle);
    distanceText.x = 20;
    distanceText.y = 20;

    coinsText = new PIXI.Text("", baseStyle);
    coinsText.x = 20;
    coinsText.y = 50;

    speedText = new PIXI.Text("", baseStyle);
    speedText.x = 20;
    speedText.y = 80;

    const centerStyle = new PIXI.TextStyle({
        fill: "#ffd700",
        fontSize: 28,
        fontFamily: "Arial",
        fontWeight: "bolder",
        align: "center"
    });

    centerText = new PIXI.Text("", centerStyle);
    centerText.anchor.set(0.5, 0.5);
    centerText.x = GAME_CONFIG.width / 2;
    centerText.y = 120;

    hudContainer.addChild(distanceText);
    hudContainer.addChild(coinsText);
    hudContainer.addChild(speedText);
    hudContainer.addChild(centerText);

    updateHud();
}

function setupFilters() {
    if (PIXI.filters && PIXI.filters.BlurFilter) {
        blurFilter = new PIXI.filters.BlurFilter();
        blurFilter.blur = 0;
        world.filters = [blurFilter];
    }
}

function setupSounds() {
    try {
        sounds.accelerate = new Audio("assets/accelerate.mp3");
        sounds.accelerate.loop = true;
        sounds.accelerate.volume = 0.5;
        sounds.accelerate.preload = "auto";
    } catch (e) {
        sounds.accelerate = null;
    }

    try {
        sounds.brake = new Audio("assets/brake.mp3");
        sounds.brake.loop = true;
        sounds.brake.volume = 0.6;
        sounds.brake.preload = "auto";
    } catch (e) {
        sounds.brake = null;
    }

    try {
        sounds.gameMusic = new Audio("assets/game-music.mp3");
        sounds.gameMusic.loop = true;
        sounds.gameMusic.volume = 0.3;
        sounds.gameMusic.preload = "auto";

        const startMusic = () => {
            if (sounds.gameMusic) {
                sounds.gameMusic.play().catch(() => {});
            }
        };

        startMusic();
        document.addEventListener("click", startMusic, { once: true });
        document.addEventListener("keydown", startMusic, { once: true });
    } catch (e) {
        sounds.gameMusic = null;
    }

    try {
        sounds.animal = new Audio("assets/animal.mp3");
        sounds.animal.volume = 0.7;
        sounds.animal.preload = "auto";
    } catch (e) {
        sounds.animal = null;
    }
}

function setupInput() {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    const view = app.view;
    view.addEventListener("pointerdown", handlePointerDown);
    view.addEventListener("pointerup", handlePointerUp);
    view.addEventListener("pointercancel", handlePointerCancel);
}

function handleKeyDown(e) {
    if (state.gamePhase === "gameOver") {
        if (e.code === "Space" || e.code === "Enter") {
            restartLevel();
        }
        return;
    }

    if (state.gamePhase === "levelComplete") {
        if (e.code === "Space" || e.code === "Enter") {
            openUpgradePhaseOrNext();
        }
        return;
    }

    if (state.gamePhase === "upgrade") {
        if (e.key === "1") {
            applyUpgrade("speed");
        } else if (e.key === "2") {
            applyUpgrade("brake");
        } else if (e.key === "3") {
            applyUpgrade("skin");
        } else if (e.code === "Space" || e.code === "Enter") {
            moveToNextCountryOrFinish();
        }
        return;
    }

    if (state.gamePhase !== "running") {
        return;
    }

    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        changeLane(-1);
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        changeLane(1);
    } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        inputState.accelerating = true;
        startAccelerateSound();
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        inputState.braking = true;
        startBrakeSound();
    }
}

function handleKeyUp(e) {
    if (state.gamePhase !== "running") {
        return;
    }

    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        inputState.accelerating = false;
        stopAccelerateSound();
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        inputState.braking = false;
        stopBrakeSound();
    }
}

function handlePointerDown(e) {
    if (state.gamePhase === "gameOver") {
        restartLevel();
        return;
    }
    if (state.gamePhase === "levelComplete") {
        openUpgradePhaseOrNext();
        return;
    }
    if (state.gamePhase === "upgrade") {
        moveToNextCountryOrFinish();
        return;
    }
    const pos = e.data ? e.data.global : { x: e.clientX, y: e.clientY };
    swipeStart = {
        x: pos.x,
        y: pos.y,
        time: performance.now()
    };
}

function handlePointerUp(e) {
    if (!swipeStart) {
        return;
    }
    const pos = e.data ? e.data.global : { x: e.clientX, y: e.clientY };
    const dx = pos.x - swipeStart.x;
    const dy = pos.y - swipeStart.y;
    const dt = performance.now() - swipeStart.time;
    swipeStart = null;

    if (dt > 600) {
        return;
    }
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const threshold = 40;
    if (absX < threshold && absY < threshold) {
        return;
    }

    if (state.gamePhase !== "running") {
        return;
    }

    if (absX > absY) {
        if (dx < 0) {
            changeLane(-1);
        } else {
            changeLane(1);
        }
    } else {
        if (dy < 0) {
            inputState.accelerating = true;
            startAccelerateSound();
            setTimeout(() => {
                inputState.accelerating = false;
                stopAccelerateSound();
            }, 300);
        } else {
            inputState.braking = true;
            startBrakeSound();
            setTimeout(() => {
                inputState.braking = false;
                stopBrakeSound();
            }, 400);
        }
    }
}

function handlePointerCancel() {
    swipeStart = null;
}

function changeLane(direction) {
    if (state.laneAnimating) {
        return;
    }
    const newIndex = state.laneIndex + direction;
    if (newIndex < 0 || newIndex > 2) {
        return;
    }
    state.laneAnimating = true;
    state.laneFromX = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[state.laneIndex];
    state.laneToX = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[newIndex];
    state.laneT = 0;
    state.laneIndex = newIndex;
}

function startAccelerateSound() {
    if (sounds.accelerate && sounds.accelerate.paused) {
        sounds.accelerate.currentTime = 0;
        sounds.accelerate.play().catch(() => {});
    }
}

function stopAccelerateSound() {
    if (sounds.accelerate && !sounds.accelerate.paused) {
        sounds.accelerate.pause();
        sounds.accelerate.currentTime = 0;
    }
}

function startBrakeSound() {
    if (sounds.brake && sounds.brake.paused) {
        sounds.brake.currentTime = 0;
        sounds.brake.play().catch(() => {});
    }
}

function stopBrakeSound() {
    if (sounds.brake && !sounds.brake.paused) {
        sounds.brake.pause();
        sounds.brake.currentTime = 0;
    }
}

function restartLevel() {
    clearEntities();
    state.speed = 0;
    state.targetSpeed = 260 + state.upgradeLevels.speed * 40;
    state.distance = 0;
    state.coins = 0;
    state.timeScale = 1;
    state.shieldActive = false;
    state.shieldTimer = 0;
    state.nitroActive = false;
    state.nitroTimer = 0;
    state.slowActive = false;
    state.slowTimer = 0;
    state.obstacleSpawnTimer = 0;
    state.coinSpawnTimer = 0;
    state.powerUpSpawnTimer = 0;
    state.gamePhase = "running";
    centerText.text = "";
    bike.x = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[state.laneIndex];
    bike.y = GAME_CONFIG.bikeY;
}

function clearEntities() {
    obstacles.forEach(o => world.removeChild(o.sprite));
    coins.forEach(c => world.removeChild(c.sprite));
    powerUps.forEach(p => world.removeChild(p.sprite));
    obstacles = [];
    coins = [];
    powerUps = [];
}

function openUpgradePhaseOrNext() {
    if (state.currentCountryIndex < COUNTRIES.length - 1) {
        state.gamePhase = "upgrade";
        centerText.text = "Destination Reached!\nCoins: " + state.totalCoins + "\n1: Speed  2: Brake  3: Bike Skin\nSpace: Next Country";
    } else {
        moveToNextCountryOrFinish();
    }
}

function moveToNextCountryOrFinish() {
    if (state.currentCountryIndex < COUNTRIES.length - 1) {
        state.currentCountryIndex += 1;
        if (state.unlockedCountries < state.currentCountryIndex + 1) {
            state.unlockedCountries = state.currentCountryIndex + 1;
        }
        world.removeChild(road);
        setupRoad();
        clearEntities();
        state.distance = 0;
        state.coins = 0;
        state.gamePhase = "running";
        centerText.text = "";
        state.targetSpeed = 260 + state.upgradeLevels.speed * 40;
        bike.x = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[1];
        state.laneIndex = 1;
        applyBikeSkinTint();
    } else {
        state.gamePhase = "finished";
        centerText.text = "Journey Complete!\nThanks for riding with Abrar.";
    }
}

function applyUpgrade(type) {
    const cost = 10;
    if (state.totalCoins < cost) {
        return;
    }
    state.totalCoins -= cost;
    if (type === "speed") {
        state.upgradeLevels.speed += 1;
        state.targetSpeed = 260 + state.upgradeLevels.speed * 40;
    } else if (type === "brake") {
        state.upgradeLevels.brake += 1;
    } else if (type === "skin") {
        state.upgradeLevels.skin += 1;
        applyBikeSkinTint();
    }
    updateHud();
}

function applyBikeSkinTint() {
    if (!bike) {
        return;
    }
    const level = state.upgradeLevels ? state.upgradeLevels.skin : 0;
    const tints = [0xffffff, 0xffc107, 0x00e5ff, 0xff4f81];
    const index = Math.min(level, tints.length - 1);
    bike.tint = tints[index];
}

function spawnObstacle(deltaSeconds) {
    const country = COUNTRIES[state.currentCountryIndex];
    state.obstacleSpawnTimer -= deltaSeconds;
    const baseInterval = GAME_CONFIG.obstacleSpawnBase * country.obstacleMultiplier;
    if (state.obstacleSpawnTimer <= 0) {
        const laneIndex = Math.floor(Math.random() * 3);
        const typeRoll = Math.random();
        let type = "car";
        if (typeRoll > 0.7 && typeRoll <= 0.9) {
            type = "bike";
        } else if (typeRoll > 0.9) {
            type = "animal";
        }
        const sprite = createObstacleSprite(type);
        sprite.x = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[laneIndex];
        sprite.y = -80;
        world.addChild(sprite);
        obstacles.push({
            sprite,
            type,
            laneIndex,
            passed: false
        });

        if (type === "animal" && sounds.animal) {
            sounds.animal.currentTime = 0;
            sounds.animal.play().catch(() => {});
        }

        state.obstacleSpawnTimer = baseInterval * (0.75 + Math.random() * 0.5);
    }
}

function createObstacleSprite(type) {
    const g = new PIXI.Graphics();
    if (type === "car") {
        g.beginFill(0x2196f3);
        g.drawRoundedRect(-30, -55, 60, 110, 10);
        g.endFill();
    } else if (type === "bike") {
        g.beginFill(0x4caf50);
        g.drawRoundedRect(-20, -45, 40, 90, 12);
        g.endFill();
    } else if (type === "animal") {
        g.beginFill(0xff9800);
        g.drawCircle(0, -20, 25);
        g.endFill();
    } else {
        g.beginFill(0x9e9e9e);
        g.drawRoundedRect(-20, -40, 40, 80, 10);
        g.endFill();
    }
    return g;
}

function spawnCoin(deltaSeconds) {
    state.coinSpawnTimer -= deltaSeconds;
    if (state.coinSpawnTimer <= 0) {
        const laneIndex = Math.floor(Math.random() * 3);
        const sprite = createCoinSprite();
        sprite.x = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[laneIndex];
        sprite.y = -60;
        world.addChild(sprite);
        coins.push({
            sprite,
            laneIndex
        });
        state.coinSpawnTimer = GAME_CONFIG.coinSpawnInterval * (0.7 + Math.random() * 0.6);
    }
}

function createCoinSprite() {
    const g = new PIXI.Graphics();
    g.beginFill(0xffd700);
    g.drawCircle(0, 0, 14);
    g.endFill();
    const inner = new PIXI.Graphics();
    inner.beginFill(0xfff9c4);
    inner.drawCircle(0, 0, 7);
    inner.endFill();
    g.addChild(inner);
    return g;
}

function spawnPowerUp(deltaSeconds) {
    state.powerUpSpawnTimer -= deltaSeconds;
    if (state.powerUpSpawnTimer <= 0) {
        const laneIndex = Math.floor(Math.random() * 3);
        const typeRoll = Math.random();
        let type = "shield";
        if (typeRoll > 0.66 && typeRoll <= 0.88) {
            type = "nitro";
        } else if (typeRoll > 0.88) {
            type = "slow";
        }
        const sprite = createPowerUpSprite(type);
        sprite.x = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[laneIndex];
        sprite.y = -70;
        world.addChild(sprite);
        powerUps.push({
            sprite,
            laneIndex,
            type
        });
        state.powerUpSpawnTimer = GAME_CONFIG.powerUpSpawnInterval * (0.9 + Math.random() * 0.6);
    }
}

function createPowerUpSprite(type) {
    const g = new PIXI.Graphics();
    if (type === "shield") {
        g.beginFill(0x00e5ff, 0.4);
        g.drawCircle(0, 0, 22);
        g.endFill();
        const inner = new PIXI.Graphics();
        inner.beginFill(0x00e5ff, 0.9);
        inner.drawCircle(0, 0, 10);
        inner.endFill();
        g.addChild(inner);
    } else if (type === "nitro") {
        g.beginFill(0xff1744, 0.9);
        g.drawPolygon([-12, -20, 12, -20, 18, 12, -18, 12]);
        g.endFill();
    } else if (type === "slow") {
        g.beginFill(0x9575cd, 0.9);
        g.drawRoundedRect(-18, -18, 36, 36, 8);
        g.endFill();
    } else {
        g.beginFill(0xffffff, 0.7);
        g.drawCircle(0, 0, 16);
        g.endFill();
    }
    return g;
}

function updateSpeed(deltaSeconds) {
    const targetBase = state.targetSpeed;
    let target = targetBase;
    if (state.nitroActive) {
        target = GAME_CONFIG.nitroMaxSpeed;
    }
    if (state.slowActive) {
        target *= 0.4;
    }

    if (inputState.accelerating) {
        state.speed += GAME_CONFIG.accelRate * deltaSeconds;
    } else if (inputState.braking) {
        const brakeBonus = state.upgradeLevels.brake * 40;
        const totalBrake = GAME_CONFIG.brakeRate + brakeBonus;
        state.speed -= totalBrake * deltaSeconds;
    } else {
        if (state.speed < target) {
            state.speed += GAME_CONFIG.accelRate * 0.4 * deltaSeconds;
        } else if (state.speed > target) {
            state.speed -= GAME_CONFIG.friction * deltaSeconds;
        }
    }

    if (state.speed < 0) {
        state.speed = 0;
    }
    const max = state.nitroActive ? GAME_CONFIG.nitroMaxSpeed : GAME_CONFIG.maxSpeed + state.upgradeLevels.speed * 40;
    if (state.speed > max) {
        state.speed = max;
    }

    updateAudioPitch();
}

function updateAudioPitch() {
    const normalized = Math.max(0, Math.min(1, state.speed / GAME_CONFIG.maxSpeed));
    if (sounds.accelerate) {
        const minRate = 0.8;
        const maxRate = 1.5;
        sounds.accelerate.playbackRate = minRate + (maxRate - minRate) * normalized;
    }
    if (sounds.gameMusic) {
        const minRate = 0.9;
        const maxRate = 1.1;
        sounds.gameMusic.playbackRate = minRate + (maxRate - minRate) * normalized;
    }
}

function updateBikePosition(deltaSeconds) {
    if (state.laneAnimating) {
        const duration = 0.18;
        state.laneT += deltaSeconds / duration;
        const t = Math.min(1, state.laneT);
        const eased = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        bike.x = state.laneFromX + (state.laneToX - state.laneFromX) * eased;
        const direction = state.laneToX > state.laneFromX ? 1 : -1;
        bike.rotation = direction * 0.25 * (1 - Math.abs(0.5 - t) * 2);
        if (t >= 1) {
            state.laneAnimating = false;
            bike.rotation = 0;
        }
    } else {
        bike.x = GAME_CONFIG.width / 2 + GAME_CONFIG.lanes[state.laneIndex];
        bike.rotation *= 0.85;
    }
}

function updateDistance(deltaSeconds) {
    const effectiveSpeed = state.speed * state.timeScale;
    state.distance += effectiveSpeed * deltaSeconds * GAME_CONFIG.distanceScale;
    const country = COUNTRIES[state.currentCountryIndex];
    if (state.distance >= country.distance && state.gamePhase === "running") {
        onDestinationReached();
    }
}

function onDestinationReached() {
    state.gamePhase = "levelComplete";
    state.totalCoins += state.coins;
    updateHud();
    centerText.text = "Destination Reached!\n" + COUNTRIES[state.currentCountryIndex].name + "\nPress Space or Tap";
}

function updateEntities(deltaSeconds) {
    const scroll = state.speed * deltaSeconds * state.timeScale;

    if (road && road.tilePosition) {
        road.tilePosition.y += scroll * 0.6;
    }

    obstacles.forEach(o => {
        o.sprite.y += scroll;
    });
    obstacles = obstacles.filter(o => {
        if (o.sprite.y > GAME_CONFIG.height + 120) {
            world.removeChild(o.sprite);
            return false;
        }
        return true;
    });

    coins.forEach(c => {
        c.sprite.y += scroll;
    });
    coins = coins.filter(c => {
        if (c.sprite.y > GAME_CONFIG.height + 80) {
            world.removeChild(c.sprite);
            return false;
        }
        return true;
    });

    powerUps.forEach(p => {
        p.sprite.y += scroll;
    });
    powerUps = powerUps.filter(p => {
        if (p.sprite.y > GAME_CONFIG.height + 80) {
            world.removeChild(p.sprite);
            return false;
        }
        return true;
    });
}

function circlesIntersect(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    const distSq = dx * dx + dy * dy;
    const radius = r1 + r2;
    return distSq <= radius * radius;
}

function updateCollisions(deltaSeconds) {
    const bikeRadius = 26;

    obstacles.forEach(o => {
        const sprite = o.sprite;
        const r = sprite.height ? sprite.height * 0.25 : 30;
        const hit = circlesIntersect(bike.x, bike.y, bikeRadius, sprite.x, sprite.y, r);
        if (hit && state.gamePhase === "running") {
            if (state.shieldActive) {
                state.shieldActive = false;
                state.shieldTimer = 0;
                triggerShake(10, 0.18);
                world.removeChild(sprite);
                o.toRemove = true;
            } else {
                triggerGameOver();
            }
        } else if (!hit && !o.passed && sprite.y > bike.y && Math.abs(sprite.x - bike.x) < GAME_CONFIG.nearMissDistance) {
            o.passed = true;
            triggerShake(4, 0.12);
        }
    });

    obstacles = obstacles.filter(o => {
        if (o.toRemove) {
            world.removeChild(o.sprite);
            return false;
        }
        return true;
    });

    coins.forEach(c => {
        const sprite = c.sprite;
        const r = 14;
        const hit = circlesIntersect(bike.x, bike.y, bikeRadius, sprite.x, sprite.y, r);
        if (hit) {
            state.coins += 1;
            state.totalCoins += 1;
            c.toRemove = true;
        }
    });
    coins = coins.filter(c => {
        if (c.toRemove) {
            world.removeChild(c.sprite);
            return false;
        }
        return true;
    });

    powerUps.forEach(p => {
        const sprite = p.sprite;
        const r = 20;
        const hit = circlesIntersect(bike.x, bike.y, bikeRadius, sprite.x, sprite.y, r);
        if (hit) {
            if (p.type === "shield") {
                state.shieldActive = true;
                state.shieldTimer = 6;
            } else if (p.type === "nitro") {
                state.nitroActive = true;
                state.nitroTimer = 4;
                triggerShake(8, 0.15);
            } else if (p.type === "slow") {
                state.slowActive = true;
                state.slowTimer = 5;
            }
            p.toRemove = true;
        }
    });
    powerUps = powerUps.filter(p => {
        if (p.toRemove) {
            world.removeChild(p.sprite);
            return false;
        }
        return true;
    });
}

function triggerGameOver() {
    state.gamePhase = "gameOver";
    state.speed = 0;
    stopAccelerateSound();
    stopBrakeSound();
    triggerShake(14, 0.25);
    centerText.text = "Game Over\nPress Space or Tap to Retry";
}

function updatePowerUpTimers(deltaSeconds) {
    if (state.shieldActive) {
        state.shieldTimer -= deltaSeconds;
        if (state.shieldTimer <= 0) {
            state.shieldActive = false;
        }
    }
    if (state.nitroActive) {
        state.nitroTimer -= deltaSeconds;
        if (state.nitroTimer <= 0) {
            state.nitroActive = false;
        }
    }
    if (state.slowActive) {
        state.slowTimer -= deltaSeconds;
        if (state.slowTimer <= 0) {
            state.slowActive = false;
        }
    }
    state.timeScale = state.slowActive ? 0.45 : 1;
}

function updateHud() {
    const country = COUNTRIES[state.currentCountryIndex];
    const remaining = Math.max(0, Math.round(country.distance - state.distance));
    distanceText.text = "Country: " + country.name + "  Distance: " + remaining + " m";
    coinsText.text = "Coins: " + state.totalCoins;
    speedText.text = "Speed: " + Math.round(state.speed) + " km/h";
}

function spawnSpeedLines(deltaSeconds) {
    if (state.speed < GAME_CONFIG.speedLineThreshold) {
        return;
    }

    const intensity = (state.speed - GAME_CONFIG.speedLineThreshold) / (GAME_CONFIG.maxSpeed - GAME_CONFIG.speedLineThreshold + 1);
    const count = 1 + Math.floor(intensity * 4);

    for (let i = 0; i < count; i++) {
        const g = new PIXI.Graphics();
        g.beginFill(0xffffff, 0.7);
        const length = 30 + Math.random() * 50;
        g.drawRect(-2, -length, 4, length);
        g.endFill();
        g.x = bike.x + (Math.random() - 0.5) * 220;
        g.y = bike.y - 20;
        g.alpha = 0.9;
        g.speedFactor = 1.4 + Math.random() * 0.5;
        speedLinesContainer.addChild(g);
    }

    const lines = speedLinesContainer.children.slice();
    lines.forEach(line => {
        line.y += state.speed * deltaSeconds * 2.2 * line.speedFactor;
        line.alpha -= deltaSeconds * 3;
        if (line.y > GAME_CONFIG.height || line.alpha <= 0) {
            speedLinesContainer.removeChild(line);
        }
    });
}

function spawnDust(deltaSeconds) {
    if (state.speed < GAME_CONFIG.dustThreshold) {
        return;
    }
    const chance = 0.3 + (state.speed / GAME_CONFIG.maxSpeed) * 0.5;
    if (Math.random() < chance) {
        const g = new PIXI.Graphics();
        g.beginFill(0x795548, 0.7);
        const r = 4 + Math.random() * 4;
        g.drawCircle(0, 0, r);
        g.endFill();
        g.x = bike.x + (Math.random() - 0.5) * 40;
        g.y = bike.y + 18;
        g.alpha = 0.8;
        g.vy = 60 + Math.random() * 60;
        g.vx = (Math.random() - 0.5) * 40;
        dustContainer.addChild(g);
    }

    const particles = dustContainer.children.slice();
    particles.forEach(p => {
        p.y += p.vy * deltaSeconds;
        p.x += p.vx * deltaSeconds;
        p.alpha -= deltaSeconds * 1.5;
        if (p.alpha <= 0 || p.y > GAME_CONFIG.height + 20) {
            dustContainer.removeChild(p);
        }
    });
}

function updateBlurFromSpeed() {
    if (!blurFilter) {
        return;
    }
    const threshold = GAME_CONFIG.speedLineThreshold;
    if (state.speed <= threshold) {
        blurFilter.blur = 0;
        return;
    }
    const normalized = Math.max(0, Math.min(1, (state.speed - threshold) / (GAME_CONFIG.maxSpeed - threshold + 1)));
    blurFilter.blur = 1 + normalized * 4;
}

function triggerShake(strength, duration) {
    state.shakeStrength = strength;
    state.shakeDuration = duration;
    state.shakeTime = duration;
}

function updateShake(deltaSeconds) {
    if (state.shakeTime > 0) {
        state.shakeTime -= deltaSeconds;
        const progress = Math.max(0, state.shakeTime / state.shakeDuration);
        const magnitude = state.shakeStrength * progress;
        world.x = (Math.random() - 0.5) * magnitude;
        world.y = (Math.random() - 0.5) * magnitude;
    } else {
        world.x = 0;
        world.y = 0;
    }
}

function gameLoop(delta) {
    if (!bike || !road) {
        return;
    }

    const deltaSeconds = (delta / 60) * state.timeScale;

    if (state.gamePhase === "running") {
        updateSpeed(deltaSeconds);
        updateBikePosition(deltaSeconds);
        updateDistance(deltaSeconds);

        spawnObstacle(deltaSeconds);
        spawnCoin(deltaSeconds);
        spawnPowerUp(deltaSeconds);

        updateEntities(deltaSeconds);
        updateCollisions(deltaSeconds);
        updatePowerUpTimers(deltaSeconds);
        updateHud();
    }

    spawnSpeedLines(deltaSeconds);
    spawnDust(deltaSeconds);
    updateBlurFromSpeed();
    updateShake(deltaSeconds);
}

window.addEventListener("load", () => {
    initGame();
});
