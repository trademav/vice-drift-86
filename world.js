import * as THREE from './vendor/three.module.min.js';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import { cloneNormalized } from './assets.js';

// World constants
export const WORLD = {
    // Define world boundaries and properties
    urbanGround: { x: [-260, 138] },
    wetAsphaltRoads: { x: [-120, -60, 0, 60, 120], z: [-180, -120, -60, 0, 60, 120, 180] },
    sandyBeach: { x: [138, 172] },
    shimmeringOcean: { x: [172, 672] },
    oceanDrive: { x: 120 }
};

export function buildWorld(scene, renderer, camera, assets) {
    // Configure renderer
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    
    // Setup post-processing
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.38,
        0.35,
        0.88
    );
    const composer = new EffectComposer(renderer);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    
    // Procedural Vice City sunset+neon reflection map
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x3a125c);
    const envHemisphereLight = new THREE.HemisphereLight(0xff88cc, 0x1a0b38, 2.8);
    envScene.add(envHemisphereLight);
    const coralPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.MeshBasicMaterial({ color: 0xff6e3b, side: THREE.DoubleSide })
    );
    coralPlane.position.set(50, 0, 0);
    envScene.add(coralPlane);
    const cyanPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.MeshBasicMaterial({ color: 0x00ffff, side: THREE.DoubleSide })
    );
    cyanPlane.position.set(-50, 0, 0);
    envScene.add(cyanPlane);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    const rimLight = new THREE.DirectionalLight(0x66e0ff, 0.7);
    rimLight.position.set(-220, 90, 180);
    scene.add(rimLight);
    
    // Sky dome
    const skyGeometry = new THREE.SphereGeometry(500, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
            color1: { value: new THREE.Color(0x08041c) },
            color2: { value: new THREE.Color(0x2a0a4a) },
            color3: { value: new THREE.Color(0xa81c6b) },
            color4: { value: new THREE.Color(0xff6e3b) }
        },
        vertexShader: `
            varying vec3 vWorldPosition;
            void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPosition.xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 color1;
            uniform vec3 color2;
            uniform vec3 color3;
            uniform vec3 color4;
            varying vec3 vWorldPosition;
            void main() {
                float h = clamp(normalize(vWorldPosition).y, 0.0, 1.0);
                vec3 col = mix(color4, color3, smoothstep(0.0, 0.16, h));
                col = mix(col, color2, smoothstep(0.14, 0.42, h));
                col = mix(col, color1, smoothstep(0.38, 0.82, h));
                gl_FragColor = vec4(col, 1.0);
            }
        `
    });
    const skyDome = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(skyDome);
    
    // Giant iconic synthwave striped sunset sun at (195, 42, -340)
    const sunCanvas = document.createElement('canvas');
    sunCanvas.width = 256;
    sunCanvas.height = 256;
    const sunCtx = sunCanvas.getContext('2d');
    const sunGrad = sunCtx.createLinearGradient(0, 0, 0, 256);
    sunGrad.addColorStop(0, '#ff5e2b');
    sunGrad.addColorStop(0.5, '#d91b7a');
    sunGrad.addColorStop(1, '#ff2a85');
    sunCtx.fillStyle = sunGrad;
    sunCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) {
        sunCtx.fillStyle = 'rgba(0,0,0,0.08)';
        sunCtx.fillRect(0, y, 256, 2);
    }
    for (let sy = 140; sy < 252; sy += 16) {
        sunCtx.fillStyle = '#2a0a4a';
        sunCtx.fillRect(0, sy, 256, Math.min(10, 2 + (sy - 140) * 0.08));
    }
    const sunTex = new THREE.CanvasTexture(sunCanvas);
    const sunGeometry = new THREE.SphereGeometry(42, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({ map: sunTex, fog: false, toneMapped: false });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.set(195, 42, -340);
    scene.add(sun);
    
    // Stars
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 1000;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
        starPositions[i] = (Math.random() - 0.5) * 1000;
        starPositions[i + 1] = Math.random() * 500;
        starPositions[i + 2] = (Math.random() - 0.5) * 1000;
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 1.5,
        sizeAttenuation: true
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);
    
    // Fog
    scene.fog = new THREE.FogExp2(0x16092b, 0.0032);
    
    // Lighting
    const hemisphereLight = new THREE.HemisphereLight(0xffffbb, 0x080820, 1.25);
    scene.add(hemisphereLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffddaa, 1.2);
    directionalLight.position.set(520, 100, -140);
    scene.add(directionalLight);
    
    // Ground
    const groundGeometry = new THREE.PlaneGeometry(1000, 1000);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x2b3044,
        roughness: 0.72,
        metalness: 0.2
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    scene.add(ground);
    
    // Wet asphalt road with 512x512 repeating CanvasTexture
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512;
    roadCanvas.height = 512;
    const rctx = roadCanvas.getContext('2d');
    rctx.fillStyle = '#262a3a';
    rctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) {
        rctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.15})`;
        rctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    for (let p = 0; p < 25; p++) {
        rctx.fillStyle = `rgba(30, 35, 50, ${0.3 + Math.random() * 0.4})`;
        rctx.beginPath();
        rctx.ellipse(Math.random() * 512, Math.random() * 512, 8 + Math.random() * 12, 4 + Math.random() * 8, Math.random() * Math.PI, 0, Math.PI * 2);
        rctx.fill();
    }
    rctx.strokeStyle = '#ffffff';
    rctx.lineWidth = 8;
    rctx.beginPath();
    rctx.moveTo(24, 0);
    rctx.lineTo(24, 512);
    rctx.stroke();
    rctx.beginPath();
    rctx.moveTo(488, 0);
    rctx.lineTo(488, 512);
    rctx.stroke();
    const roadTex = new THREE.CanvasTexture(roadCanvas);
    roadTex.wrapS = THREE.RepeatWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 45);
    const roadMaterial = new THREE.MeshStandardMaterial({ 
        map: roadTex,
        roughness: 0.54,
        metalness: 0.12,
        envMapIntensity: 0.65
    });
    
    // Left sidewalk - light concrete Art Deco
    const leftSidewalk = new THREE.Mesh(
        new THREE.BoxGeometry(9, 0.32, 1000),
        new THREE.MeshStandardMaterial({ color: 0x7a7d8f, roughness: 0.72 })
    );
    leftSidewalk.position.set(108.5, 0.16, 0);
    scene.add(leftSidewalk);
    
    // Right promenade - light concrete Art Deco
    const rightSidewalk = new THREE.Mesh(
        new THREE.BoxGeometry(6.5, 0.32, 1000),
        new THREE.MeshStandardMaterial({ color: 0x7a7d8f, roughness: 0.72 })
    );
    rightSidewalk.position.set(131.75, 0.16, 0);
    scene.add(rightSidewalk);
    
    // Road lanes
    const roadLanes = [];
    const lanePositions = [-120, -60, 0, 60, 120];
    const laneWidth = 14;
    
    for (const x of lanePositions) {
        const road = new THREE.Mesh(
            new THREE.BoxGeometry(laneWidth, 0.5, 1000),
            roadMaterial
        );
        road.position.set(x, 0, 0);
        scene.add(road);
        roadLanes.push(road);
    }
    
    // Street lanes - clamp to x=-260..136 so roads don't slice beach/ocean
    const streetPositions = [-180, -120, -60, 0, 60, 120, 180];
    for (const z of streetPositions) {
        const road = new THREE.Mesh(
            new THREE.BoxGeometry(396, 0.5, laneWidth),
            roadMaterial
        );
        road.position.set(-62, 0, z);
        scene.add(road);
        roadLanes.push(road);
    }

    // Crisp center dash stripe
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd9a844, roughness: 0.72 });
    for (let z = -180; z <= 180; z += 20) {
        const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.03, 5.5),
            stripeMat
        );
        stripe.position.set(120, 0.27, z);
        scene.add(stripe);
    }

    // Beach (x=138..172)
    const beachGeometry = new THREE.PlaneGeometry(34, 1000);
    const beachCanvas = document.createElement('canvas');
    beachCanvas.width = 512;
    beachCanvas.height = 512;
    const beachCtx = beachCanvas.getContext('2d');
    beachCtx.fillStyle = '#c89b6d';
    beachCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) {
        beachCtx.fillStyle = `rgba(${180 + Math.random() * 30}, ${140 + Math.random() * 30}, ${100 + Math.random() * 30}, ${0.1 + Math.random() * 0.2})`;
        beachCtx.beginPath();
        beachCtx.arc(Math.random() * 512, Math.random() * 512, Math.random() * 2, 0, Math.PI * 2);
        beachCtx.fill();
    }
    for (let i = 0; i < 200; i++) {
        beachCtx.strokeStyle = `rgba(200, 160, 120, ${0.05 + Math.random() * 0.1})`;
        beachCtx.lineWidth = 1 + Math.random() * 2;
        beachCtx.beginPath();
        beachCtx.moveTo(Math.random() * 512, Math.random() * 512);
        beachCtx.lineTo(Math.random() * 512, Math.random() * 512);
        beachCtx.stroke();
    }
    const beachTexture = new THREE.CanvasTexture(beachCanvas);
    beachTexture.wrapS = THREE.RepeatWrapping;
    beachTexture.wrapT = THREE.RepeatWrapping;
    beachTexture.repeat.set(4, 4);
    const beachMaterial = new THREE.MeshStandardMaterial({ 
        map: beachTexture,
        roughness: 0.7,
        metalness: 0.1
    });
    const beach = new THREE.Mesh(beachGeometry, beachMaterial);
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(155, 0, 0);
    scene.add(beach);
    
    // Shimmering sunset water reflection path
    const reflectionGeometry = new THREE.PlaneGeometry(70, 680);
    const reflectionCanvas = document.createElement('canvas');
    reflectionCanvas.width = 256;
    reflectionCanvas.height = 256;
    const reflectionCtx = reflectionCanvas.getContext('2d');
    reflectionCtx.clearRect(0, 0, 256, 256);
    const refGrad = reflectionCtx.createLinearGradient(0, 0, 256, 0);
    refGrad.addColorStop(0, 'rgba(255,110,59,0)');
    refGrad.addColorStop(0.5, 'rgba(255,170,90,0.42)');
    refGrad.addColorStop(1, 'rgba(255,90,138,0)');
    reflectionCtx.fillStyle = refGrad;
    reflectionCtx.fillRect(0, 0, 256, 256);
    for (let s = 0; s < 12; s++) {
        reflectionCtx.fillStyle = `rgba(255,215,0,${0.3 + Math.random() * 0.4})`;
        reflectionCtx.fillRect(120 + Math.random() * 16, 120 + Math.random() * 16, 2 + Math.random() * 4, 1 + Math.random() * 2);
    }
    const reflectionTexture = new THREE.CanvasTexture(reflectionCanvas);
    reflectionTexture.wrapS = THREE.RepeatWrapping;
    reflectionTexture.wrapT = THREE.RepeatWrapping;
    reflectionTexture.repeat.set(1, 8);
    const reflectionMaterial = new THREE.MeshBasicMaterial({ map: reflectionTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const reflection = new THREE.Mesh(reflectionGeometry, reflectionMaterial);
    reflection.rotation.x = -Math.PI / 2;
    reflection.position.set(225, 0.06, -110);
    scene.add(reflection);
    
    // Seawall - Art Deco concrete with neon rail
    const seawallGeometry = new THREE.BoxGeometry(1.6, 1.4, 1000);
    const seawallMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xd8dce8,
        roughness: 0.65,
        metalness: 0.1
    });
    const seawall = new THREE.Mesh(seawallGeometry, seawallMaterial);
    seawall.position.set(136, 0.45, 0);
    scene.add(seawall);
    
    // Neon rail on seawall
    const railGeometry = new THREE.BoxGeometry(0.18, 0.12, 1000);
    const railMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x00f0ff,
        emissive: 0x00f0ff,
        emissiveIntensity: 1.6,
        roughness: 0.3,
        metalness: 0.6
    });
    const rail = new THREE.Mesh(railGeometry, railMaterial);
    rail.position.set(136, 1.22, 0);
    scene.add(rail);
    
    // Ocean (x=172..672)
    const oceanGeometry = new THREE.PlaneGeometry(500, 1000);
    const oceanMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x0e6e8c,
        emissive: 0x073447,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.5
    });
    const ocean = new THREE.Mesh(oceanGeometry, oceanMaterial);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(422, 0, 0);
    scene.add(ocean);
    
    // Shoreline surf foam strip
    const foamGeometry = new THREE.PlaneGeometry(2.2, 1000);
    const foamMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xd8f8ff,
        emissive: 0x66c8e0,
        emissiveIntensity: 0.35,
        roughness: 0.5,
        metalness: 0.2
    });
    const foam = new THREE.Mesh(foamGeometry, foamMaterial);
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(172.5, 0.04, 0);
    scene.add(foam);
    
    // Art Deco Miami Buildings
    const buildings = [];
    const colliders = [];
    const neonColors = [0xff2a85, 0x00f0ff, 0xffb830];
    
    function createLitWindows(width, height, depth) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, 512, 512);
        const rows = 16, cols = 10;
        const w = 512 / cols, h = 512 / rows;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (Math.random() > 0.25) {
                    const colors = ['#ffe4a0', '#8cf7ff', '#ff9eb5'];
                    const color = colors[Math.floor(Math.random() * colors.length)];
                    const glow = Math.random() > 0.5 ? 0.9 : 0.5;
                    ctx.fillStyle = color;
                    ctx.globalAlpha = glow;
                    ctx.fillRect(c * w + 3, r * h + 3, w - 6, h - 6);
                    ctx.globalAlpha = 1.0;
                }
            }
        }
        ctx.fillStyle = '#1a1a1a';
        for (let r = 0; r <= rows; r++) {
            ctx.fillRect(0, r * h, 512, 2);
        }
        for (let c = 0; c <= cols; c++) {
            ctx.fillRect(c * w, 0, 2, 512);
        }
        ctx.fillStyle = '#ffe4a0';
        ctx.globalAlpha = 0.9;
        for (let c = 0; c < cols; c++) {
            ctx.fillRect(c * w + 4, 15 * h + 4, w - 8, h - 8);
        }
        ctx.globalAlpha = 1.0;
        return new THREE.CanvasTexture(canvas);
    }
    
    for (let i = 0; i < 50; i++) {
        const width = 10 + Math.random() * 12;
        const depth = 10 + Math.random() * 12;
        const height = 25 + Math.random() * 55;
        const x = -250 + Math.random() * 350;
        const z = -140 + Math.random() * 280;
        
        if (x > 104 || Math.abs(x - (-120)) < 15 || Math.abs(x - (-60)) < 15 || 
            Math.abs(x - 0) < 15 || Math.abs(x - 60) < 15 || Math.abs(x - 120) < 15 ||
            Math.abs(z - (-180)) < 15 || Math.abs(z - (-120)) < 15 || Math.abs(z - (-60)) < 15 ||
            Math.abs(z - 0) < 15 || Math.abs(z - 60) < 15 || Math.abs(z - 120) < 15 || Math.abs(z - 180) < 15) {
            i--;
            continue;
        }
        
        if (assets && assets.buildings && assets.buildings.length && assets.skyscrapers && assets.skyscrapers.length) { const pool = x > 55 ? assets.buildings : assets.skyscrapers; const h = x > 55 ? (16 + Math.random() * 12) : (28 + Math.random() * 26); const bModel = cloneNormalized(pool[i % pool.length], { targetHeight: h, rotY: Math.floor(Math.random() * 4) * (Math.PI / 2) }); bModel.position.set(x, 0, z); scene.add(bModel); buildings.push(bModel); const sz = new THREE.Box3().setFromObject(bModel).getSize(new THREE.Vector3()); const collider = new THREE.Mesh(new THREE.BoxGeometry(sz.x, sz.y, sz.z), new THREE.MeshBasicMaterial({ visible: false })); collider.position.set(x, sz.y / 2, z); scene.add(collider); colliders.push(collider); const nc = neonColors[Math.floor(Math.random() * neonColors.length)]; const rim = new THREE.Mesh(new THREE.BoxGeometry(sz.x * 0.92, 0.45, sz.z * 0.92), new THREE.MeshStandardMaterial({ color: nc, emissive: nc, emissiveIntensity: 1.4, roughness: 0.3 })); rim.position.set(x, sz.y + 0.1, z); scene.add(rim); continue; }
        
        const pastelColors = [0xffb6c1, 0xadd8e6, 0xf0e68c, 0x98fb98, 0xd8bfd8, 0xffdab9];
        const facadeColor = pastelColors[Math.floor(Math.random() * pastelColors.length)];
        const windowTex = createLitWindows(width, height, depth);
        
        const buildingMat = new THREE.MeshStandardMaterial({
            color: facadeColor,
            roughness: 0.6,
            metalness: 0.3,
            emissiveMap: windowTex,
            emissive: 0xffaa00,
            emissiveIntensity: 0.8
        });
        
        const buildingGeo = new THREE.BoxGeometry(width, height, depth);
        const building = new THREE.Mesh(buildingGeo, buildingMat);
        building.position.set(x, height / 2, z);
        scene.add(building);
        buildings.push(building);
        
        const colliderGeo = new THREE.BoxGeometry(width, height, depth);
        const collider = new THREE.Mesh(colliderGeo, new THREE.MeshBasicMaterial({ visible: false }));
        collider.position.set(x, height / 2, z);
        scene.add(collider);
        colliders.push(collider);
        
        const neonColor = neonColors[Math.floor(Math.random() * neonColors.length)];
        const neonGeo = new THREE.BoxGeometry(width + 0.5, 1, depth + 0.5);
        const neonMat = new THREE.MeshStandardMaterial({
            color: neonColor,
            emissive: neonColor,
            emissiveIntensity: 2.5,
            roughness: 0.3,
            metalness: 0.7
        });
        const neonStrip = new THREE.Mesh(neonGeo, neonMat);
        neonStrip.position.set(x, height - 0.5, z);
        scene.add(neonStrip);
        
        const crownGeo = new THREE.BoxGeometry(width * 0.68, height * 0.22, depth * 0.68);
        const crown = new THREE.Mesh(crownGeo, buildingMat);
        crown.position.set(x, height + height * 0.11, z);
        scene.add(crown);
        
        const neonCrownGeo = new THREE.BoxGeometry(width * 0.72, 0.7, depth * 0.72);
        const neonCrownMat = new THREE.MeshStandardMaterial({
            color: neonColor,
            emissive: neonColor,
            emissiveIntensity: 2.5,
            roughness: 0.3,
            metalness: 0.7
        });
        const neonCrown = new THREE.Mesh(neonCrownGeo, neonCrownMat);
        neonCrown.position.set(x, height + height * 0.22, z);
        scene.add(neonCrown);
        
        if (x > 55) {
            const cornerGeo = new THREE.BoxGeometry(0.5, height * 0.85, 0.5);
            const cornerMat = new THREE.MeshStandardMaterial({
                color: neonColor,
                emissive: neonColor,
                emissiveIntensity: 2.5,
                roughness: 0.3,
                metalness: 0.7
            });
            const cornerStrip = new THREE.Mesh(cornerGeo, cornerMat);
            cornerStrip.position.set(x + width / 2 + 0.25, height / 2, z);
            scene.add(cornerStrip);
        }
    }
    
    // Add curved palm trees along Ocean Drive and beach
    const palmTreeCount = 40;
    for (let i = 0; i < palmTreeCount; i++) {
        let x, z;
        if (i < 14) {
            // Boulevard palms on sidewalks (x=108.5 and x=133.5)
            x = i % 2 === 0 ? 108.5 : 133.5;
            z = -160 + (i / 13) * 320;
        } else if (i < 28) {
            // Beach palms with natural jitter
            const beachIdx = i - 14;
            x = 144 + Math.random() * 20;
            z = -160 + (beachIdx / 11) * 320 + (Math.random() - 0.5) * 26;
        } else {
            // Sandy beach (x=145..164, z=-150..150)
            const beachIdx = i - 28;
            x = 145 + (beachIdx % 4) * 6;
            z = -150 + Math.floor(beachIdx / 4) * 100;
        }
        
        if (assets && assets.palms && assets.palms.length) { const palm = cloneNormalized(assets.palms[i % assets.palms.length], { targetHeight: 11 + Math.random() * 5, rotY: Math.random() * Math.PI * 2 }); palm.position.set(x, x > 136 ? 0.0 : 0.32, z); scene.add(palm); continue; }
        if (assets && assets.palms && assets.palms.length) { const palm = cloneNormalized(assets.palms[i % assets.palms.length], { targetHeight: 11 + Math.random() * 5, rotY: Math.random() * Math.PI * 2 }); palm.position.set(x, x > 136 ? 0.0 : 0.32, z); scene.add(palm); continue; }
        const height = 10 + Math.random() * 7;
        const trunkSegments = 8;
        const baseRadius = 0.40;
        const crownRadius = 0.16;
        
        // Curved trunk segments with smooth tapering
        let prevTipX = x;
        let prevTipZ = z;
        for (let s = 0; s < trunkSegments; s++) {
            const t0 = s / trunkSegments;
            const t1 = (s + 1) / trunkSegments;
            const rBot = baseRadius * (1 - t0 * 0.62);
            const rTop = baseRadius * (1 - t1 * 0.62);
            const x0 = x + Math.pow(t0, 1.5) * 1.3;
            const x1 = x + Math.pow(t1, 1.5) * 1.3;
            const y0 = t0 * height;
            const y1 = t1 * height;
            const segHeight = (height / trunkSegments) * 1.15;
            const trunkGeo = new THREE.CylinderGeometry(rTop, rBot, segHeight, 8);
            const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.9 });
            const trunkSeg = new THREE.Mesh(trunkGeo, trunkMat);
            trunkSeg.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
            trunkSeg.rotation.z = -Math.atan2(x1 - x0, y1 - y0);
            scene.add(trunkSeg);
            prevTipX = x1;
            prevTipZ = z;
        }
        const crownX = x + 1.3;
        const crownZ = z;
        const crownY = height;
        
        // Create frondGroup at crown top
        const frondGroup = new THREE.Group();
        frondGroup.position.set(crownX, crownY, crownZ);
        scene.add(frondGroup);
        
        // Add 11 gracefully arching & drooping 3-segment fronds per palm
        const frondCount = 11;
        for (let f = 0; f < frondCount; f++) {
            const angle = (f / frondCount) * Math.PI * 2;
            const frondGroupSeg = new THREE.Group();
            frondGroupSeg.rotation.y = angle;
            
            // First segment: base of frond
            const frondGeo1 = new THREE.BoxGeometry(0.50, 0.05, 1.5);
            const frondMat = new THREE.MeshStandardMaterial({ color: 0x22a84a, emissive: 0x0c3d1b, emissiveIntensity: 0.4, roughness: 0.7 });
            const frondSeg1 = new THREE.Mesh(frondGeo1, frondMat);
            frondSeg1.position.set(0, 0.22, 0.75);
            frondSeg1.rotation.x = -0.26;
            frondGroupSeg.add(frondSeg1);
            
            // Second segment: middle of frond
            const frondGeo2 = new THREE.BoxGeometry(0.40, 0.04, 1.7);
            const frondSeg2 = new THREE.Mesh(frondGeo2, frondMat);
            frondSeg2.position.set(0, 0.18, 2.15);
            frondSeg2.rotation.x = 0.24;
            frondGroupSeg.add(frondSeg2);
            
            // Third segment: tip of frond (arched and drooping)
            const frondGeo3 = new THREE.BoxGeometry(0.24, 0.04, 1.5);
            const frondSeg3 = new THREE.Mesh(frondGeo3, frondMat);
            frondSeg3.position.set(0, -0.45, 3.35);
            frondSeg3.rotation.x = 0.72;
            frondGroupSeg.add(frondSeg3);
            
            frondGroup.add(frondGroupSeg);
        }
        
        // Add 3 small dark coconuts underneath the frond group
        for (let c = 0; c < 3; c++) {
            const coconutGeo = new THREE.SphereGeometry(0.15, 8, 8);
            const coconutMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.9 });
            const coconut = new THREE.Mesh(coconutGeo, coconutMat);
            const coconutAngle = (c / 3) * Math.PI * 2;
            coconut.position.set(
                Math.cos(coconutAngle) * 0.25,
                -0.3,
                Math.sin(coconutAngle) * 0.25
            );
            frondGroup.add(coconut);
        }
    }
    
    // Add Art Deco streetlamps along Ocean Drive
    for (let i = 0; i < 20; i++) {
        const t = i / 20;
        const lampX = i % 2 === 0 ? 111.5 : 130.5;
        const lampZ = -160 + t * 320;
        
        if (assets && assets.streetLamp) { const lamp = cloneNormalized(assets.streetLamp, { targetHeight: 7.5, rotY: i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2 }); lamp.position.set(lampX, 0.32, lampZ); scene.add(lamp); const lampCol = i % 2 === 0 ? 0x00ffff : 0xffd700; const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshStandardMaterial({ color: lampCol, emissive: lampCol, emissiveIntensity: 1.8 })); bulb.position.set(lampX, 7.1, lampZ); scene.add(bulb); if (i % 4 === 0) { const pl = new THREE.PointLight(i % 2 === 0 ? 0x00ffff : 0xffd700, 0.95, 18); pl.position.set(lampX, 6.2, lampZ); scene.add(pl); } continue; }
        
        const poleGeo = new THREE.CylinderGeometry(0.15, 0.15, 6, 8);
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 });
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(lampX, 3, lampZ);
        scene.add(pole);
        
        const globeGeo = new THREE.SphereGeometry(0.4, 16, 16);
        const globeColor = i % 2 === 0 ? 0x00ffff : 0xffd700;
        const globeMat = new THREE.MeshStandardMaterial({
            color: globeColor,
            emissive: globeColor,
            emissiveIntensity: 3
        });
        const globe = new THREE.Mesh(globeGeo, globeMat);
        globe.position.set(lampX, 6, lampZ);
        scene.add(globe);
        
        if (i % 4 === 0) {
            const pl = new THREE.PointLight(globeColor, 2.2, 26);
            pl.position.set(lampX, 5.5, lampZ);
            scene.add(pl);
        }
    }
    
    if (assets?.parasols?.length) { for (let p = 0; p < 12; p++) { const para = cloneNormalized(assets.parasols[p % assets.parasols.length], { targetHeight: 2.6, rotY: Math.random() * Math.PI * 2 }); para.position.set(145 + (p % 3) * 6.5, 0, -140 + Math.floor(p / 3) * 85); scene.add(para); } }
    
    // Add 'OCEAN VIEW' Art Deco hotel at x=98, z=-25
    const hotelX = 98;
    const hotelZ = -25;
    const hotelHeight = 10;
    const hotelWidth = 12;
    const hotelDepth = 8;
    const hotelMat = new THREE.MeshStandardMaterial({ color: 0xffb6c1, map: createLitWindows(12,10,8), emissiveMap: createLitWindows(12,10,8), emissive: 0xffaa66, emissiveIntensity: 0.55, roughness: 0.55 });
    const hotelGeo = new THREE.BoxGeometry(hotelWidth, hotelHeight, hotelDepth);
    const hotel = new THREE.Mesh(hotelGeo, hotelMat);
    hotel.position.set(hotelX, hotelHeight / 2, hotelZ);
    scene.add(hotel);
    
    // Stepped pastel-pink roof crown
    const roofGeo = new THREE.BoxGeometry(hotelWidth + 2, 0.8, hotelDepth + 2);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xffb6c1, roughness: 0.6 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(hotelX + hotelWidth / 2, hotelHeight + 0.4, hotelZ + hotelDepth / 2);
    scene.add(roof);
    
    // Glowing pink entrance canopy
    const canopyGeo = new THREE.BoxGeometry(2.5, 0.25, 5);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xff69b4, emissive: 0xff69b4, emissiveIntensity: 0.8, roughness: 0.5 });
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(hotelX + hotelWidth / 2 + 1.2, 3.2, hotelZ);
    scene.add(canopy);
    
    // CanvasTexture neon sign for 'OCEAN VIEW'
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#ff69b4';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OCEAN VIEW', 128, 32);
    const signTex = new THREE.CanvasTexture(canvas);
    const signGeo = new THREE.PlaneGeometry(8, 2);
    const signMat = new THREE.MeshStandardMaterial({
        color: 0x111118,
        map: signTex,
        emissiveMap: signTex,
        emissive: 0xffffff,
        emissiveIntensity: 1.35
    });
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.set(hotelX + hotelWidth / 2 + 0.15, hotelHeight - 1.6, hotelZ);
    sign.rotation.y = Math.PI / 2;
    scene.add(sign);
    
    // Add 'PAY N SPRAY' neon garage at x=98, z=45
    const garageX = 98;
    const garageZ = 45;
    const garageHeight = 6;
    const garageWidth = 10;
    const garageDepth = 6;
    const garageMat = new THREE.MeshStandardMaterial({ color: 0x6ed4cc, roughness: 0.7 });
    const garageGeo = new THREE.BoxGeometry(garageWidth, garageHeight, garageDepth);
    const garage = new THREE.Mesh(garageGeo, garageMat);
    garage.position.set(garageX, garageHeight / 2, garageZ);
    scene.add(garage);
    
    // Cyan/magenta neon sign for 'PAY N SPRAY'
    const canvas2 = document.createElement('canvas');
    canvas2.width = 256;
    canvas2.height = 64;
    const ctx2 = canvas2.getContext('2d');
    ctx2.fillStyle = '#000000';
    ctx2.fillRect(0, 0, 256, 64);
    ctx2.fillStyle = '#00ffff';
    ctx2.font = 'bold 32px Arial';
    ctx2.textAlign = 'center';
    ctx2.textBaseline = 'middle';
    ctx2.fillText('PAY N SPRAY', 128, 28);
    ctx2.fillStyle = '#ff00ff';
    ctx2.fillText('PAY N SPRAY', 128, 36);
    const signTex2 = new THREE.CanvasTexture(canvas2);
    const signGeo2 = new THREE.PlaneGeometry(8, 2);
    const signMat2 = new THREE.MeshStandardMaterial({
        color: 0x111118,
        map: signTex2,
        emissiveMap: signTex2,
        emissive: 0xffffff,
        emissiveIntensity: 1.35
    });
    const sign2 = new THREE.Mesh(signGeo2, signMat2);
    sign2.position.set(garageX + garageWidth / 2 + 0.15, garageHeight - 1.3, garageZ);
    sign2.rotation.y = Math.PI / 2;
    scene.add(sign2);
    
    // Return the world components
    return {
        buildingCount: buildings.length,
        colliders: colliders,
        composer: composer,
        update: function(dt, elapsed) {
            // Update logic here if needed
        }
    };
}
