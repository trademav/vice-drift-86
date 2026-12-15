import * as THREE from './vendor/three.module.min.js';
import { buildWorld } from './world.js';
import { initTraffic } from './traffic.js';
import { initPolice } from './police.js';
import { initHudAudio } from './hud_audio.js';
import { initStunts } from './stunts.js';
import { initPhysics } from "./physics.js";
import { loadAssets, cloneNormalized } from './assets.js';

// World constants
export const WORLD = {
    // Define world boundaries and properties
    urbanGround: { x: [-260, 138] },
    wetAsphaltRoads: { x: [-120, -60, 0, 60, 120], z: [-180, -120, -60, 0, 60, 120, 180] },
    sandyBeach: { x: [138, 172] },
    shimmeringOcean: { x: [172, 672] },
    oceanDrive: { x: 120 }
};

let scene, renderer, camera, composer;
let playerCar, carMeshes = [];
let gameStarted = false;
let frameCount = 0;
let speed = 0;
let playerPos = { x: 0, y: 0, z: 0 };
let heading = 0;
let buildingCount = 0;
let colliders = [];
window.keys = {};
let activeCameraPreset = null;
let driftAngle = 0;
let lastTime = performance.now();
let traffic, activeCar = null, mode = 'car';
let police;
let hudAudio;
let stunts;
let physics;
let isNight = false;

// Initialize the game
async function init() {
    const assets = await loadAssets();
    // Create scene
    scene = new THREE.Scene();
    
    // Create camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 10, 20);
    
    // Create renderer
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game-canvas'), antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    
    // Build world
    const world = buildWorld(scene, renderer, camera, assets);
    composer = world.composer;
    buildingCount = world.buildingCount;
    colliders = world.colliders;
    
    // Create player car
    createPlayerCar(assets);
    activeCar = playerCar;
    traffic = initTraffic(scene, assets);
    police = initPolice(scene, assets);
    hudAudio = initHudAudio(scene);
stunts = initStunts(scene);
    physics = initPhysics(scene);
    
    // Setup event listeners
    setupEventListeners();
    
    // Start game loop
    animate();
}

function createPlayerCar(assets) {
    const carGroup = new THREE.Group();
    carMeshes = [];
    if (assets && assets.heroCar) {
        const heroClone = cloneNormalized(assets.heroCar, { targetLength: 4.8, rotY: 0 });
        carGroup.add(heroClone);
        heroClone.traverse((c) => { if (c.isMesh) carMeshes.push(c); });
        const taillight = new THREE.BoxGeometry(1.75, 0.12, 0.08);
        const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const taillightMesh = new THREE.Mesh(taillight, taillightMat);
        taillightMesh.position.set(0, 0.56, -2.36);
        carGroup.add(taillightMesh);
        carMeshes.push(taillightMesh);
        const underglow = new THREE.BoxGeometry(1.15, 0.02, 2.4);
        const underglowMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
        const underglowMesh = new THREE.Mesh(underglow, underglowMat);
        underglowMesh.position.set(0, 0.05, 0);
        carGroup.add(underglowMesh);
        carMeshes.push(underglowMesh);
        const exhaustGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const exhaustMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 1, roughness: 0.2 });
        const exhaustPositions = [-0.55, -0.35, 0.35, 0.55];
        for (let i = 0; i < 4; i++) {
            const ex = new THREE.Mesh(exhaustGeo, exhaustMat);
            ex.position.set(exhaustPositions[i], 0.28, -2.38);
            carGroup.add(ex);
            carMeshes.push(ex);
        }
        const headlightGlow = new THREE.PointLight(0xd8f4ff, 1.4, 14);
        headlightGlow.position.set(0, 0.65, 3.2);
        carGroup.add(headlightGlow);
        carMeshes.push(headlightGlow);
        const taillightGlow = new THREE.PointLight(0xff1848, 1.5, 9);
        taillightGlow.position.set(0, 0.65, -2.8);
        carGroup.add(taillightGlow);
        carMeshes.push(taillightGlow);
        while (carMeshes.length < 12) {
            const microMesh = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial({ visible: false }));
            carGroup.add(microMesh);
            carMeshes.push(microMesh);
        }
    carGroup.position.set(120, 0.25, 35);
    playerPos = { x: 120, y: 0.25, z: 35 };
    heading = Math.PI;
    scene.add(carGroup);
    playerCar = carGroup;
    return;
}
    const addPart = (geo, mat, x, y, z, rx = 0) => {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, z);
        if (rx) mesh.rotation.x = rx;
        carGroup.add(mesh);
        carMeshes.push(mesh);
        return mesh;
    };
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.14, metalness: 0.45, envMapIntensity: 1.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7, metalness: 0.3 });
    const cyanMat = new THREE.MeshStandardMaterial({ color: 0x00d8ff, emissive: 0x00d8ff, emissiveIntensity: 1.0 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff1848, emissiveIntensity: 2.4 });
    const magentaMat = new THREE.MeshStandardMaterial({ color: 0xff1493, emissive: 0xff00ff, emissiveIntensity: 1.4 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.3, metalness: 0.9 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d1220, roughness: 0.05, metalness: 0.9, envMapIntensity: 2.0 });
    const b = (w,h,d,m,x,y,z,rx=0) => addPart(new THREE.BoxGeometry(w,h,d),m,x,y,z,rx);
    const shape = new THREE.Shape();
    shape.moveTo(-2.38, 0.24);
    shape.lineTo(2.55, 0.24);
    shape.lineTo(2.62, 0.46);
    shape.lineTo(1.55, 0.68);
    shape.lineTo(0.70, 0.76);
    shape.lineTo(-1.10, 0.76);
    shape.lineTo(-2.32, 0.72);
    shape.lineTo(-2.38, 0.60);
    const extrudeSettings = { depth: 2.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 3 };
    const wedgeGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    wedgeGeo.translate(0, 0, -1.08);
    wedgeGeo.rotateY(-Math.PI / 2);
    const widebody = addPart(wedgeGeo, whiteMat, 0, 0, 0);
    const splitter = b(2.38,0.10,0.42,darkMat,0,0.30,2.58);
    for (const s of [-1, 1]) {
        b(0.32,0.44,1.95,whiteMat,s*1.16,0.66,-1.15);
        b(0.14,0.24,1.35,darkMat,s*1.18,0.56,-0.35);
        b(0.06,0.06,3.4,cyanMat,s*1.18,0.28,0);
        b(0.08,0.42,0.22,darkMat,s*0.82,0.96,-2.18);
        b(0.07,0.22,0.46,darkMat,s*1.19,1.24,-2.22);
        b(0.46,0.14,0.12,cyanMat,s*0.78,0.58,2.66);
    }
    const cabin = b(1.62,0.44,1.85,glassMat,0,0.96,-0.15);
    const roof = b(1.54,0.08,1.15,whiteMat,0,1.20,-0.22);
    const windshield2 = b(1.56,0.38,0.95,glassMat,0,0.88,0.92,0.42);
    b(1.52,0.06,0.24,darkMat,0,1.04,-1.18,-0.22);
    b(1.52,0.06,0.24,darkMat,0,0.96,-1.48,-0.22);
    b(1.52,0.06,0.24,darkMat,0,0.88,-1.78,-0.22);
    const wingBlade = b(2.38,0.09,0.42,darkMat,0,1.24,-2.22);
    const taillightBar = b(2.16,0.16,0.12,redMat,0,0.64,-2.38);
    const diffuser = b(2.18,0.18,0.20,darkMat,0,0.36,-2.36);
    const underglow = b(2.05,0.04,3.6,magentaMat,0,0.14,0);
    const exhaustTipGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.12, 16);
    exhaustTipGeo.rotateX(Math.PI / 2);
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 1.0 });
    for (const ex of [-0.62, -0.42, 0.42, 0.62]) { const tip = new THREE.Mesh(exhaustTipGeo, chromeMat); tip.position.set(ex, 0.32, -2.42); carGroup.add(tip); }
    const taillightGlow = new THREE.PointLight(0xff1848, 2.4, 11);
    taillightGlow.position.set(0, 0.7, -2.8);
    carGroup.add(taillightGlow);
    const headlightGlow = new THREE.PointLight(0xd8ffff, 2.8, 18);
    headlightGlow.position.set(0, 0.65, 3.3);
    carGroup.add(headlightGlow);
    const archGeo = new THREE.BoxGeometry(0.48, 0.42, 0.95);
    const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.9, metalness: 0.1 });
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.38, 10);
    rimGeo.rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe6edf8, emissive: 0x455870, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.95 });
    const corners = [-1.18, 1.18];
    const zPos = [-1.55, 1.55];
    const hubcapGeo = new THREE.CylinderGeometry(0.10, 0.10, 0.40, 8);
    hubcapGeo.rotateZ(Math.PI / 2);
    const hubcapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 1.0 });
    for (let i = 0; i < 4; i++) {
        const x = corners[i % 2];
        const z = zPos[Math.floor(i / 2)];
        addPart(archGeo, darkMat, x, 0.55, z);
        const tire = addPart(tireGeo, tireMat, x, 0.42, z);
        addPart(rimGeo, rimMat, x, 0.42, z);
        const hubcap = new THREE.Mesh(hubcapGeo, hubcapMat);
        hubcap.position.set(x, 0.42, z);
        carGroup.add(hubcap);
    }
    carGroup.position.set(120, 0.25, 35);
    playerPos = { x: 120, y: 0.25, z: 35 };
    heading = Math.PI;
    scene.add(carGroup);
    playerCar = carGroup;
}

function setupEventListeners() {
    // Handle keyboard input - global keys object for w, s, a, d, ArrowUp/Down/Left/Right
    window.keys = {};
    window.addEventListener('keydown', (e) => {
        window.keys[e.key] = true;
        if (e.key === ' ') {
            e.preventDefault();
            if (!gameStarted) {
                startGame();
            }
        }
        if ((e.key === 'e' || e.key === 'E') && !e.repeat && gameStarted) toggleVehicleMode();
        if ((e.key === 'r' || e.key === 'R') && !e.repeat && hudAudio) window.__VICE_DRIFT__.radioStation = hudAudio.switchRadio();
        if ((e.key === 'm' || e.key === 'M') && !e.repeat && gameStarted) window.__VICE_DRIFT__.startNearestMission();
        if ((e.key === 'n' || e.key === 'N') && !e.repeat) toggleNightMode();
        if ((e.key === 'h' || e.key === 'H') && !e.repeat && gameStarted) police?.triggerHeat(Math.min(5, (police.getStars() || 0) + 1));
    });
    
    window.addEventListener('keyup', (e) => {
        window.keys[e.key] = false;
    });
    
    // Handle window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
    
    // Handle play button click
    const playBtn = document.getElementById('play-btn');
    playBtn.addEventListener('click', () => {
        startGame();
    });
}

function startGame() {
    gameStarted = true;
    document.getElementById('play-btn').style.display = 'none';
}

function toggleNightMode() { isNight = !isNight; if (scene.fog) { scene.fog.color.setHex(isNight ? 0x050312 : 0x16092b); scene.fog.density = isNight ? 0.0046 : 0.0032; } scene.background = isNight ? new THREE.Color(0x04020e) : null; scene.children.forEach((c) => { if (c.isHemisphereLight) c.intensity = isNight ? 0.35 : 1.25; else if (c.isDirectionalLight) c.intensity = isNight ? 0.25 : 1.2; else if (c.isMesh && c.material && c.material.isShaderMaterial) c.visible = !isNight; }); if (window.__VICE_DRIFT__) window.__VICE_DRIFT__.isNight = isNight; }

function toggleVehicleMode() {
    if (mode === 'car') {
        speed = 0;
        mode = 'foot';
        playerPos.x = Math.max(-242, playerPos.x - 2.3);
    } else {
        const picked = traffic.findNearestCar(playerPos, activeCar || playerCar);
        if (picked) {
            activeCar = picked;
            playerPos.x = activeCar.position.x;
            playerPos.z = activeCar.position.z;
            heading = activeCar.rotation.y;
            mode = 'car';
        }
    }
}

function updateCar(keys, delta) {
    if (!gameStarted) return;
    
    const moveSpeed = 20;
    const turnSpeed = 2;
    const boost = !!(keys['Shift'] || keys['ShiftLeft']);
    const topSpd = boost ? 68 : 50;
    
    // Handle movement with WASD and Arrow keys
    if (keys['w'] || keys['W'] || keys['ArrowUp']) {
        speed = Math.min(speed + 65 * delta, topSpd);
    } else if (keys['s'] || keys['S'] || keys['ArrowDown']) {
        speed = Math.max(speed - 70 * delta, -18);
    } else {
        // Apply drag
        if (speed > 0) {
            speed = Math.max(speed - 20 * delta, 0);
        } else if (speed < 0) {
            speed = Math.min(speed + 20 * delta, 0);
        }
    }
    
    // Handbrake drift support
    const drifting = !!(keys[" "] && Math.abs(speed) > 12);
    const turnRate = drifting ? 3.1 : 2.0;
    
    // Handle turning with Arrow keys and drift
    if (keys['a'] || keys['A'] || keys['ArrowLeft']) {
        heading += turnRate * delta;
    }
    if (keys['d'] || keys['D'] || keys['ArrowRight']) {
        heading -= turnRate * delta;
    }
    
    // Update position based on heading and speed
    const dx = Math.sin(heading) * speed * delta;
    const dz = Math.cos(heading) * speed * delta;
    
    playerPos.x += dx;
    playerPos.z += dz;
    
    // Open-world bounds
    playerPos.x = Math.max(-245, Math.min(playerPos.x, 166));
    playerPos.z = Math.max(-245, Math.min(playerPos.z, 245));
    
    // Damp speed when drifting
    if (drifting) speed *= Math.max(0, 1 - 0.5 * delta);
    
    // Smoothly lerp driftAngle
    const targetDrift = (keys['a'] || keys['A'] || keys['ArrowLeft'] ? 0.28 : (keys['d'] || keys['D'] || keys['ArrowRight'] ? -0.28 : 0));
    driftAngle += (drifting ? (targetDrift - driftAngle) * delta * 5 : -driftAngle * delta * 5);
    
    // Update car rotation and position
    const car = activeCar || playerCar;
    if (car) {
        car.rotation.y = heading + driftAngle;
        car.position.x = playerPos.x;
        car.position.y = playerPos.y;
        car.position.z = playerPos.z;
    }
}

function animate() {
    requestAnimationFrame(animate);
    
    const now = performance.now();
    const delta = Math.min(0.25, Math.max(0.016, (now - lastTime) / 1000));
    lastTime = now;
    frameCount++;
    
    // Update car physics
    // This would normally be populated by event listeners, but for now we'll just simulate
    if (gameStarted) {
        if (mode === 'car') {
            updateCar(window.keys, delta);
        } else {
            const walkSpeed = 12;
            if (window.keys['w'] || window.keys['W'] || window.keys['ArrowUp']) {
                playerPos.z -= walkSpeed * delta;
            }
            if (window.keys['s'] || window.keys['S'] || window.keys['ArrowDown']) {
                playerPos.z += walkSpeed * delta;
            }
            if (window.keys['a'] || window.keys['A'] || window.keys['ArrowLeft']) {
                playerPos.x -= walkSpeed * delta;
                traffic.playerAvatar.rotation.y = Math.PI;
            }
            if (window.keys['d'] || window.keys['D'] || window.keys['ArrowRight']) {
                playerPos.x += walkSpeed * delta;
                traffic.playerAvatar.rotation.y = 0;
            }
        }
        traffic?.update(delta, playerPos, mode, activeCar);
        police?.update(delta, now / 1000, playerPos, speed);
        if (Math.hypot(playerPos.x - 98, playerPos.z - 45) < 18) police?.repairInPayNSpray();
        hudAudio?.update(playerPos, heading, traffic ? traffic.cars : [], police ? police.getCruisers() : [], speed);
        stunts?.update(delta, playerPos, speed, heading, activeCar || playerCar, !!(window.keys["Shift"] || window.keys["ShiftLeft"]));
        if (mode === "car") {
            const sObj = { speed };
            physics?.resolveCollisions(playerPos, sObj, colliders, traffic ? traffic.cars : [], activeCar || playerCar, police, delta, !!(window.keys[" "] && Math.abs(speed) > 12), heading);
            speed = sObj.speed;
            const c = activeCar || playerCar;
            if (c) {
                c.position.x = playerPos.x;
                c.position.z = playerPos.z;
            }
            physics?.updateFX(delta);
        }
    }
    
    // Camera preset logic
    if (activeCameraPreset === 'hero_chase') {
        camera.position.set(playerPos.x - 0.8, 2.85, playerPos.z + 8.6);
        camera.lookAt(playerPos.x + 1.5, 1.5, playerPos.z - 35);
    } else if (activeCameraPreset === 'street_wide') {
        camera.position.set(144, 26, 78);
        camera.lookAt(102, 10, -15);
    } else if (activeCameraPreset === 'closeup_car') {
        camera.position.set(playerPos.x - 4.4, 1.45, playerPos.z - 4.6);
        camera.lookAt(playerPos.x, 0.75, playerPos.z);
    } else if (activeCameraPreset === null) {
        const camTarget = new THREE.Vector3(playerPos.x - Math.sin(heading) * 9.5, playerPos.y + 3.0, playerPos.z - Math.cos(heading) * 9.5);
        camera.position.lerp(camTarget, Math.min(1, delta * 7));
        camera.lookAt(playerPos.x + Math.sin(heading) * 18, playerPos.y + 1.3, playerPos.z + Math.cos(heading) * 18);
    }
    
    // Render the scene
    if (composer) {
        composer.render();
    } else {
        renderer.render(scene, camera);
    }
    
    // Sync window.__VICE_DRIFT__
    window.__VICE_DRIFT__.mode = mode;
    window.__VICE_DRIFT__.buildingCount = buildingCount;
    window.__VICE_DRIFT__.started = gameStarted;
    window.__VICE_DRIFT__.speed = speed;
    window.__VICE_DRIFT__.playerPos = { ...playerPos };
    window.__VICE_DRIFT__.heading = heading;
    window.__VICE_DRIFT__.frameCount = frameCount;
    window.__VICE_DRIFT__.carMeshCount = carMeshes.length;
    window.__VICE_DRIFT__.wantedStars = police ? police.getStars() : 0;
    const hState = hudAudio ? hudAudio.getState() : { station: 'FLASH FM 86.4', activeMission: false, cash: 0, missionLabel: '' };
    window.__VICE_DRIFT__.radioStation = hState.station;
    window.__VICE_DRIFT__.activeMission = hState.activeMission;
    window.__VICE_DRIFT__.isNight = isNight;
    window.__VICE_DRIFT__.missionLabel = hState.missionLabel || '';
    const totalCash = (hState.cash || 0) + (stunts ? stunts.getBonusCash() : 0);
    window.__VICE_DRIFT__.cash = totalCash;
    window.__VICE_DRIFT__.milestone = 'M10';
    
    // Update HUD
    updateHUD();
}

function updateHUD() {
    if (!gameStarted) return;
    
    const speedDisplay = document.getElementById('speed-display');
    const positionDisplay = document.getElementById('position-display');
    const wantedDisplay = document.getElementById('wanted-display');
    const radioDisplay = document.getElementById('radio-display');
    const missionDisplay = document.getElementById('mission-display');
    const cashDisplay = document.getElementById("cash-display");
    
    const stars = police ? police.getStars() : 0;
    
    if (speedDisplay) {
        speedDisplay.textContent = Math.round(Math.abs(speed) * 2.4) + ' MPH';
    }
    
    if (positionDisplay) {
        positionDisplay.textContent = (playerPos.x < 90 ? 'DOWNTOWN VICE' : (playerPos.x > 136 ? 'VICE BEACH · SANDS' : 'OCEAN DRIVE · VICE BEACH')) + (isNight ? ' · MIDNIGHT' : '');
    }
    
    if (wantedDisplay) {
        wantedDisplay.textContent = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(5 - stars) : '';
    }
    
    if (radioDisplay) {
        radioDisplay.textContent = 'FM: ' + (window.__VICE_DRIFT__.radioStation || 'FLASH FM 86.4');
    }
    
    if (missionDisplay) {
        missionDisplay.textContent = window.__VICE_DRIFT__.missionLabel || (window.__VICE_DRIFT__.activeMission ? 'MISSION: OCEAN DRIVE RUN' : '');
    }
    
    if (cashDisplay) {
        cashDisplay.textContent = "$" + (window.__VICE_DRIFT__.cash || 0) + (stunts && stunts.getToast() ? " · " + stunts.getToast() : "");
    }
}

// Export window global
window.__VICE_DRIFT__ = {
    milestone: "M2",
    started: false,
    mode: "car",
    speed: 0,
    playerPos: { x: 0, y: 0, z: 0 },
    heading: 0,
    buildingCount: 0,
    carMeshCount: 30,
    frameCount: 0,
    wantedStars: 0,
    radioStation: 'FLASH FM 86.4',
    activeMission: false,
    cash: 0,
    startGame: function() {
        startGame();
    },
    setCameraPreset: function(preset) {
        activeCameraPreset = preset;
        if (activeCameraPreset === 'hero_chase' || activeCameraPreset === null) {
            camera.position.set(playerPos.x - 0.8, 2.85, playerPos.z + 8.6);
            camera.lookAt(playerPos.x + 1.5, 1.5, playerPos.z - 35);
        } else if (activeCameraPreset === 'street_wide') {
            camera.position.set(144, 26, 78);
            camera.lookAt(102, 10, -15);
        } else if (activeCameraPreset === 'closeup_car') {
            camera.position.set(playerPos.x - 4.4, 1.45, playerPos.z - 4.6);
            camera.lookAt(playerPos.x, 0.75, playerPos.z);
        }
    },
    triggerHeat: function(n) {
        police?.triggerHeat(n);
        window.__VICE_DRIFT__.wantedStars = police ? police.getStars() : 0;
    },
    repairInPayNSpray: function() {
        police?.repairInPayNSpray();
        window.__VICE_DRIFT__.wantedStars = 0;
    },
    startNearestMission: function() {
        hudAudio?.startNearestMission(playerPos);
        window.__VICE_DRIFT__.activeMission = true;
    }
};

// Initialize if running in browser
if (typeof document !== "undefined") {
    init();
}
