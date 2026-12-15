import * as THREE from './vendor/three.module.min.js';

function initStunts(scene) {
    const ramps = [];
    const rampPositions = [
        { x: 120, y: 0.25, z: -85 },
        { x: 120, y: 0.25, z: 95 },
        { x: 150, y: 0.0, z: -50 },
        { x: 150, y: 0.0, z: 60 }
    ];

    rampPositions.forEach(pos => {
        const rampGroup = new THREE.Group();
        rampGroup.position.set(pos.x, pos.y, pos.z);

        const deckGeo = new THREE.BoxGeometry(5.2, 0.35, 9.0);
        const deckMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.9, roughness: 0.1 });
        const deck = new THREE.Mesh(deckGeo, deckMat);
        deck.position.y = 1.25;
        deck.rotation.x = 0.28;
        rampGroup.add(deck);

        const railGeo = new THREE.BoxGeometry(0.3, 0.35, 9.0);
        const leftRail = new THREE.Mesh(railGeo, new THREE.MeshStandardMaterial({ color: 0xff2a85, emissive: 0xff2a85, emissiveIntensity: 0.8 }));
        leftRail.position.set(-2.45, 1.40, 0);
        leftRail.rotation.x = 0.28;
        rampGroup.add(leftRail);

        const rightRail = new THREE.Mesh(railGeo, new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.8 }));
        rightRail.position.set(2.45, 1.40, 0);
        rightRail.rotation.x = 0.28;
        rampGroup.add(rightRail);

        scene.add(rampGroup);
        ramps.push(pos);
    });

    let vy = 0, airborne = false, bonusCash = 0, toast = '', toastTimer = 0;

    const boostGroup = new THREE.Group();
    const flameGeo = new THREE.ConeGeometry(0.18, 1.4, 8);
    const leftFlame = new THREE.Mesh(flameGeo, new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.2 }));
    leftFlame.rotation.x = -Math.PI / 2;
    leftFlame.position.set(-0.48, 0.34, -2.95);
    boostGroup.add(leftFlame);

    const rightFlame = new THREE.Mesh(flameGeo, new THREE.MeshStandardMaterial({ color: 0xff2a85, emissive: 0xff2a85, emissiveIntensity: 1.2 }));
    rightFlame.rotation.x = -Math.PI / 2;
    rightFlame.position.set(0.48, 0.34, -2.95);
    boostGroup.add(rightFlame);

    boostGroup.visible = false;

    function update(dt, playerPos, speed, heading, activeCar, boostActive) {
        if (activeCar && !activeCar.userData.boostGroupAttached) {
            activeCar.add(boostGroup);
            activeCar.userData.boostGroupAttached = true;
        }
        boostGroup.visible = !!boostActive;

        if (!airborne && Math.abs(speed) > 16) {
            for (const r of ramps) {
                if (Math.abs(playerPos.x - r.x) < 3.5 && Math.abs(playerPos.z - r.z) < 4.8) {
                    vy = 13;
                    airborne = true;
                    break;
                }
            }
        }

        if (airborne) {
            vy -= 26 * dt;
            playerPos.y += vy * dt;
            if (playerPos.y <= 0.25) {
                playerPos.y = 0.25;
                vy = 0;
                airborne = false;
                bonusCash += 1500;
                toast = 'INSANE STUNT BONUS! +1500';
                toastTimer = 3.0;
            }
        }

        if (activeCar) {
            activeCar.rotation.x = airborne ? -0.18 : 0;
        }

        if (toastTimer > 0) {
            toastTimer -= dt;
            if (toastTimer <= 0) {
                toast = '';
            }
        }
    }

    function getBonusCash() { return bonusCash; }
    function getToast() { return toast; }

    return { update, getBonusCash, getToast };
}

export { initStunts };
