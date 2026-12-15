import * as THREE from './vendor/three.module.min.js';
import { cloneNormalized } from './assets.js';

let stars = 0;
let playerPosRef = { x: 0, z: 0 };
let lightbarFlashTime = 0;
let cruiserGroups = [];
let chopperGroup = null;

function createCruiser(assets) {
    const group = new THREE.Group();
    group.position.y = 0.25;
    if (assets && assets.policeCar) {
        const model = cloneNormalized(assets.policeCar, { targetLength: 4.7, rotY: 0 });
        group.add(model);
        const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.28), new THREE.MeshBasicMaterial({ color: 0xff1030 }));
        redLight.position.set(-0.32, 1.68, 0);
        group.add(redLight);
        const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.28), new THREE.MeshBasicMaterial({ color: 0x1070ff }));
        blueLight.position.set(0.32, 1.68, 0);
        group.add(blueLight);
        const lightbarLight = new THREE.PointLight(0xff2040, 0, 16);
        lightbarLight.position.set(0, 1.8, 0);
        group.add(lightbarLight);
        group.userData.lightbarLight = lightbarLight;
        group.visible = false;
        return group;
    }

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.6 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.52, 4.4), bodyMat);
    body.position.y = 0.56;
    group.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.44, 1.9), cabinMat);
    cabin.position.y = 1.00;
    group.add(cabin);

    const wheelPositions = [
        { x: -1.05, z: 1.4 }, { x: 1.05, z: 1.4 },
        { x: -1.05, z: -1.4 }, { x: 1.05, z: -1.4 }
    ];
    wheelPositions.forEach(pos => {
        const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.6), wheelMat);
        wheel.position.set(pos.x, 0.36, pos.z);
        group.add(wheel);
    });

    const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffcc, emissive: 0xffffcc, emissiveIntensity: 0.5 });
    const headlightL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.1), headlightMat);
    headlightL.position.set(-0.6, 0.6, 2.22);
    group.add(headlightL);
    const headlightR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.1), headlightMat);
    headlightR.position.set(0.6, 0.6, 2.22);
    group.add(headlightR);

    const taillightMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.8 });
    const taillightL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.1), taillightMat);
    taillightL.position.set(-0.6, 0.6, -2.22);
    group.add(taillightL);
    const taillightR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.1), taillightMat);
    taillightR.position.set(0.6, 0.6, -2.22);
    group.add(taillightR);

    const lightbarMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const lightbar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.8), lightbarMat);
    lightbar.position.y = 1.26;
    group.add(lightbar);

    const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.3), new THREE.MeshBasicMaterial({ color: 0xff1030 }));
    redLight.position.set(-0.35, 1.26, 0);
    group.add(redLight);
    const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.3), new THREE.MeshBasicMaterial({ color: 0x1070ff }));
    blueLight.position.set(0.35, 1.26, 0);
    group.add(blueLight);

    const lightbarLight = new THREE.PointLight(0xff2040, 0, 18);
    lightbarLight.position.set(0, 1.3, 0);
    group.add(lightbarLight);
    group.userData.lightbarLight = lightbarLight;

    group.visible = false;
    return group;
}

function createChopper(assets) {
    const group = new THREE.Group();
    const fuselageMat = new THREE.MeshStandardMaterial({ color: 0x001a33, roughness: 0.7 });
    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 4.8), fuselageMat);
    group.add(fuselage);

    const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 3.5), fuselageMat);
    tailBoom.position.set(0, 0.2, -3.0);
    group.add(tailBoom);

    const rotorMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
    const mainRotor = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.1, 0.32), rotorMat);
    mainRotor.position.y = 1.0;
    group.add(mainRotor);
    group.userData.mainRotor = mainRotor;

    const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.2), rotorMat);
    tailRotor.position.set(1.0, 0.2, -3.0);
    group.add(tailRotor);
    group.userData.tailRotor = tailRotor;

    const strobeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const strobe1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), strobeMat);
    strobe1.position.set(0, 0.5, 2.0);
    group.add(strobe1);
    const strobe2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), strobeMat);
    strobe2.position.set(0, 0.5, -2.0);
    group.add(strobe2);

    const searchlightMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const searchlight = new THREE.Mesh(new THREE.ConeGeometry(5.5, 22, 16), searchlightMat);
    searchlight.position.y = -11;
    group.add(searchlight);

    group.visible = false;
    return group;
}

function initPolice(scene, assets) {
    for (let i = 0; i < 3; i++) {
        const cruiser = createCruiser(assets);
        scene.add(cruiser);
        cruiserGroups.push(cruiser);
    }
    chopperGroup = createChopper();
    scene.add(chopperGroup);
    return { triggerHeat, repairInPayNSpray, getStars, getCruisers, update };
}

function triggerHeat(n) {
    stars = Math.max(0, Math.min(5, Math.round(n)));
    cruiserGroups.forEach((cruiser, i) => {
        const offsets = [
            { x: 117.5, z: playerPosRef.z + 14 },
            { x: 124, z: playerPosRef.z - 22 },
            { x: 118.5, z: playerPosRef.z + 28 }
        ];
        cruiser.position.set(offsets[i].x, 0.25, offsets[i].z);
        cruiser.rotation.y = Math.PI;
        cruiser.visible = true;
    });
    if (stars >= 3) {
        chopperGroup.position.set(playerPosRef.x + 10, 22, playerPosRef.z - 24);
        chopperGroup.rotation.y = Math.PI;
        chopperGroup.visible = true;
    }
}

function repairInPayNSpray() {
    stars = 0;
    cruiserGroups.forEach(c => c.visible = false);
    chopperGroup.visible = false;
}

function getStars() {
    return stars;
}

function getCruisers() {
    return cruiserGroups;
}

function update(dt, elapsed, playerPos, speed) {
    playerPosRef = { x: playerPos.x, z: playerPos.z };
    lightbarFlashTime += dt;
    const flash = Math.sin(elapsed * 8) > 0;
    const intensity = flash ? 2.5 : 0;
    cruiserGroups.forEach((c, idx) => {
        if (c.userData.lightbarLight) {
            c.userData.lightbarLight.intensity = intensity;
            c.userData.lightbarLight.color.setHex(flash ? 0xff2040 : 0x1070ff);
        }
        const tX = Math.max(-240, Math.min(162, playerPos.x + [-5.5, 5.5, 0][idx])); const tZ = playerPos.z + [13, -18, 22][idx]; c.position.x += (tX - c.position.x) * Math.min(1, dt * 3); c.position.z += (tZ - c.position.z) * Math.min(1, dt * 3); c.rotation.y = Math.atan2(playerPos.x - c.position.x, playerPos.z - c.position.z);
    });
    if (chopperGroup.visible) {
        chopperGroup.userData.mainRotor.rotation.y += dt * 15;
        chopperGroup.userData.tailRotor.rotation.y += dt * 15;
        chopperGroup.position.x = playerPos.x + 10 + Math.sin(elapsed * 0.5) * 5;
        chopperGroup.position.z = playerPos.z - 24 + Math.cos(elapsed * 0.3) * 3;
    }
}

export { initPolice };
