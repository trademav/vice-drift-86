import * as THREE from "./vendor/three.module.min.js";

const SPARK_POOL_SIZE = 24;
const SKID_POOL_SIZE = 60;

let sparkPool = [];
let skidPool = [];
let skidIndex = 0;
let crashCooldown = 0;
let skidTimer = 0;

function createSpark() {
    const geometry = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const color = Math.random() > 0.5 ? 0xff6600 : 0x00ccff;
    const material = new THREE.MeshBasicMaterial({ color: color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    return { mesh, vx: 0, vy: 0, vz: 0, life: 0 };
}

function createSkidmark() {
    const geometry = new THREE.PlaneGeometry(0.32, 1.1);
    const material = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.6 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(0, 0.27, 0);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    return { mesh };
}

function initPhysics(scene) {
    sparkPool = [];
    skidPool = [];
    skidIndex = 0;
    crashCooldown = 0;
    skidTimer = 0;

    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
        const s = createSpark();
        scene.add(s.mesh);
        sparkPool.push(s);
    }

    for (let i = 0; i < SKID_POOL_SIZE; i++) {
        const s = createSkidmark();
        scene.add(s.mesh);
        skidPool.push(s);
    }

    function spawnSparks(x, y, z) {
        for (let i = 0; i < 8; i++) {
            const spark = sparkPool[i];
            spark.mesh.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
            spark.vx = (Math.random() - 0.5) * 8;
            spark.vy = Math.random() * 6;
            spark.vz = (Math.random() - 0.5) * 8;
            spark.life = 0.5;
            spark.mesh.visible = true;
        }
    }

    function resolveCollisions(playerPos, speedObj, colliders, trafficCars, activeCar, police, dt, drifting, heading) {
        if (crashCooldown > 0) crashCooldown -= dt;
        if (skidTimer > 0) skidTimer -= dt;

        for (const c of colliders) {
            const p = c.geometry?.parameters || {};
            const hw = (p.width || 14) / 2 + 1.5;
            const hd = (p.depth || 14) / 2 + 1.5;
            const cpos = (c.mesh || c).position;
            const dx = Math.abs(playerPos.x - cpos.x);
            const dz = Math.abs(playerPos.z - cpos.z);
            if (dx < hw && dz < hd) {
                const ox = hw - dx;
                const oz = hd - dz;
                if (ox < oz) {
                    playerPos.x += (playerPos.x < cpos.x ? -1 : 1) * ox;
                } else {
                    playerPos.z += (playerPos.z < cpos.z ? -1 : 1) * oz;
                }
                speedObj.speed = -speedObj.speed * 0.35;
                spawnSparks(playerPos.x, 0.8, playerPos.z);
            }
        }

        for (const c of trafficCars) {
            if (c.mesh && c.mesh !== activeCar) {
                const dist = Math.hypot(playerPos.x - c.mesh.position.x, playerPos.z - c.mesh.position.z);
                if (dist < 3.0) {
                    c.mesh.position.x += (c.mesh.position.x >= playerPos.x ? 1.5 : -1.5);
                    c.speed *= 0.45;
                    speedObj.speed *= 0.55;
                    spawnSparks(playerPos.x, 0.8, playerPos.z);
                    if (crashCooldown <= 0) {
                        crashCooldown = 1.5;
                        police?.triggerHeat(Math.min(5, (police.getStars() || 0) + 1));
                    }
                }
            }
        }

        if (drifting && Math.abs(speedObj.speed) > 14 && skidTimer <= 0) {
            const skid1 = skidPool[skidIndex % SKID_POOL_SIZE];
            const skid2 = skidPool[(skidIndex + 1) % SKID_POOL_SIZE];
            const rearX = playerPos.x - Math.sin(heading) * 2;
            const rearZ = playerPos.z - Math.cos(heading) * 2;
            skid1.mesh.position.set(rearX - 0.8, 0.27, rearZ);
            skid2.mesh.position.set(rearX + 0.8, 0.27, rearZ);
            skid1.mesh.rotation.y = heading;
            skid2.mesh.rotation.y = heading;
            skid1.mesh.visible = true;
            skid2.mesh.visible = true;
            skidIndex += 2;
            skidTimer = 0.06;
        }
    }

    function updateFX(dt) {
        for (const spark of sparkPool) {
            if (spark.life > 0) {
                spark.life -= dt;
                spark.mesh.position.x += spark.vx * dt;
                spark.mesh.position.y += spark.vy * dt;
                spark.mesh.position.z += spark.vz * dt;
                spark.vy -= 9.8 * dt;
                if (spark.mesh.position.y <= 0) {
                    spark.mesh.position.y = 0;
                    spark.vy = -spark.vy * 0.5;
                }
                if (spark.life <= 0) {
                    spark.mesh.visible = false;
                }
            }
        }

        for (const skid of skidPool) {
            if (skid.life && skid.life > 0) {
                skid.life -= dt;
                if (skid.life <= 0) {
                    skid.mesh.visible = false;
                }
            }
        }
    }

    return { resolveCollisions, updateFX };
}

export { initPhysics };
