import * as THREE from './vendor/three.module.min.js';
import { cloneNormalized } from './assets.js';

const CAR_COLORS = [0xff2a85, 0x00e5ff, 0xffd166, 0xff6e3b, 0x7b61ff];
const CAR_BODY_GEO = new THREE.BoxGeometry(2.1, 0.52, 4.2);
const CAR_CABIN_GEO = new THREE.BoxGeometry(1.5, 0.42, 1.8);
const WHEEL_GEO = new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16);
WHEEL_GEO.rotateZ(Math.PI / 2);

function makeNpcCar(colorHex) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.7 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1, metalness: 0.9 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });

    const body = new THREE.Mesh(CAR_BODY_GEO, bodyMat);
    body.position.set(0, 0.56, 0);
    const cabin = new THREE.Mesh(CAR_CABIN_GEO, cabinMat);
    cabin.position.set(0, 1.00, 0);

    const wheels = [];
    const wheelPositions = [
        { x: -1.1, y: 0.35, z: 1.4 },
        { x: 1.1, y: 0.35, z: 1.4 },
        { x: -1.1, y: 0.35, z: -1.4 },
        { x: 1.1, y: 0.35, z: -1.4 }
    ];
    wheelPositions.forEach(pos => {
        const wheel = new THREE.Mesh(WHEEL_GEO, wheelMat);
        wheel.position.set(pos.x, pos.y, pos.z);
        group.add(wheel);
        wheels.push(wheel);
    });

    const headlightL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), headlightMat);
    headlightL.position.set(-0.7, 0.58, 2.12);
    const headlightR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), headlightMat);
    headlightR.position.set(0.7, 0.58, 2.12);
    group.add(headlightL, headlightR);

    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.1), tailLightMat);
    tailLight.position.set(0, 0.62, -2.12);
    group.add(tailLight);

    group.add(body, cabin);
    return { mesh: group, wheels, speed: 0, dir: 1 };
}

function initTraffic(scene, assets) {
    const cars = [];
    const peds = [];

    for (let i = 0; i < 10; i++) {
        const color = CAR_COLORS[i % CAR_COLORS.length];
        let npc;
        if (assets && assets.trafficCars && assets.trafficCars.length > 0) {
            npc = { mesh: cloneNormalized(assets.trafficCars[i % assets.trafficCars.length], { targetLength: 4.5, rotY: 0 }), wheels: [], speed: 14 + (i % 4) * 2, dir: (i % 2 === 0) ? 1 : -1 };
        } else {
            npc = makeNpcCar(color);
        }
        const laneX = (i % 2 === 0) ? 117 : 123.5;
        const dir = (i % 2 === 0) ? 1 : -1;
        const z = -200 + (i * 38);
        npc.mesh.position.set(laneX, 0.25, z);
        npc.mesh.rotation.y = dir === 1 ? 0 : Math.PI;
        npc.speed = 14 + (i % 4) * 2;
        npc.dir = dir;
        scene.add(npc.mesh);
        npc.axis = 'z';
        cars.push(npc);
    }

    // Add 8 Downtown NPC vehicles
    for (let d = 0; d < 8; d++) {
        let npc;
        if (assets && assets.trafficCars && assets.trafficCars.length > 0) {
            npc = { mesh: cloneNormalized(assets.trafficCars[d % assets.trafficCars.length], { targetLength: 4.5, rotY: 0 }), wheels: [], speed: 12 + (d % 3) * 2, dir: (d % 2 === 0) ? 1 : -1 };
        } else {
            npc = makeNpcCar(CAR_COLORS[d % CAR_COLORS.length]);
        }
        if (d < 4) {
            // axis: 'x' on zVals=[-120,-60,0,60], x starting across [-90,-30,33,80]
            const zVals = [-120, -60, 0, 60];
            const xVals = [-90, -30, 33, 80];
            npc.axis = 'x';
            npc.mesh.position.set(xVals[d], 0.25, zVals[d]);
            npc.mesh.rotation.y = npc.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        } else {
            // axis: 'z' on xVals=[-60,-60,60,60], z starting across [-150,-40,40,140]
            const xVals = [-60, -60, 60, 60];
            const zVals = [-150, -40, 40, 140];
            npc.axis = 'z';
            npc.mesh.position.set(xVals[d - 4], 0.25, zVals[d - 4]);
            npc.mesh.rotation.y = npc.dir === 1 ? 0 : Math.PI;
        }
        npc.speed = 12 + (d % 3) * 2;
        npc.dir = (d % 2 === 0) ? 1 : -1;
        scene.add(npc.mesh);
        cars.push(npc);
    }

    const shirtColors = [0xffb6c1, 0x87ceeb, 0x98fb98, 0xffdab9, 0xdda0dd, 0xf0e68c, 0xafeeee];
    for (let i = 0; i < 14; i++) {
        let group;
        if (assets && assets.peds && assets.peds.length > 0) {
            group = cloneNormalized(assets.peds[i % assets.peds.length], { targetHeight: 1.7, rotY: 0 });
        } else {
            group = new THREE.Group();
            const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColors[i % shirtColors.length] });
            const pantsMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
            const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.3), shirtMat);
            torso.position.y = 0.85;
            const legs = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.3), pantsMat);
            legs.position.y = 0.35;
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: 0xffccaa }));
            head.position.y = 1.45;
            group.add(torso, legs, head);
        }
        const sidewalkX = (i % 2 === 0) ? 108.5 : 132.5;
        const z = -180 + (i * 25);
        group.position.set(sidewalkX, 0.32, z);
        group.userData = { speed: 2 + (i % 3), time: i * 10 };
        scene.add(group);
        peds.push(group);
    }

    let playerGroup;
    if (assets && assets.heroChar) {
        playerGroup = cloneNormalized(assets.heroChar, { targetHeight: 1.75, rotY: Math.PI });
    } else {
        playerGroup = new THREE.Group();
        const jacketMat = new THREE.MeshStandardMaterial({ color: 0x008080 });
        const trousersMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const headMat = new THREE.MeshStandardMaterial({ color: 0xffccaa });
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.4), jacketMat);
        torso.position.y = 1.0;
        const legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.4), trousersMat);
        legs.position.y = 0.4;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), headMat);
        head.position.y = 1.55;
        const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x111111 }));
        glasses.position.set(0, 1.58, 0.18);
        playerGroup.add(torso, legs, head, glasses);
    }
    playerGroup.visible = false;
    scene.add(playerGroup);

    function update(dt, playerPos, mode, activeCar) {
        cars.forEach(c => {
            if (c.mesh === activeCar) return;
            if (c.axis === 'x') {
                c.mesh.position.x += c.speed * c.dir * dt;
                if (c.mesh.position.x > 108) c.mesh.position.x = -125;
                if (c.mesh.position.x < -125) c.mesh.position.x = 108;
            } else {
                c.mesh.position.z += c.speed * c.dir * dt;
                if (c.mesh.position.z > 220) c.mesh.position.z = -220;
                if (c.mesh.position.z < -220) c.mesh.position.z = 220;
            }
            c.wheels.forEach(w => w.rotation.x += c.speed * dt);
        });
        peds.forEach((p, i) => {
            p.userData.time += dt;
            p.position.z += p.userData.speed * (i % 2 === 0 ? 1 : -1) * dt;
            if (p.position.z > 200) p.position.z = -200;
            if (p.position.z < -200) p.position.z = 200;
            p.rotation.y = Math.sin(p.userData.time) * 0.2;
            p.position.y = 0.32 + Math.abs(Math.sin(p.userData.time * 4)) * 0.05;
        });
        playerGroup.position.set(playerPos.x, 0.25, playerPos.z);
        playerGroup.visible = (mode === 'foot');
    }

    function findNearestCar(pos, fallbackCar) {
        let nearest = null;
        let minDist = Infinity;
        const allCars = [...cars];
        if (fallbackCar) allCars.push(fallbackCar);
        allCars.forEach(c => {
            const obj = c.mesh || c;
            const dist = obj.position.distanceTo(new THREE.Vector3(pos.x, 0, pos.z));
            if (dist < minDist) {
                minDist = dist;
                nearest = c;
            }
        });
        if (nearest && minDist <= 18) return nearest.mesh || nearest;
        const fbObj = fallbackCar && (fallbackCar.mesh || fallbackCar);
        if (fbObj && fbObj.position.distanceTo(new THREE.Vector3(pos.x, 0, pos.z)) <= 35) return fbObj;
        return null;
    }

    return { cars, peds, playerAvatar: playerGroup, update, findNearestCar };
}

export { initTraffic };
