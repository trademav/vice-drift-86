import * as THREE from './vendor/three.module.min.js';

const STATIONS = ['FLASH FM 86.4', 'WAVE 103 SYNTH', 'FEVER 105 FUNK', 'V-ROCK DRIVE'];
const GATES = [{x:120,z:-80,name:"OCEAN DRIVE NORTH"},{x:0,z:-60,name:"DOWNTOWN CROSSING"},{x:0,z:60,name:"NEON PLAZA SOUTH"},{x:98,z:45,name:"PAY N SPRAY ALLEY"},{x:150,z:-40,name:"VICE BEACH SPRINT"}];
const PATTERNS = [
    [110,131,147,165,196,220,247,262],
    [130.81,155.56,174.61,196,233.08,261.63,293.66,311.13],
    [146.83,174.61,196,220,261.63,293.66,329.63,349.23],
    [164.81,196,220,246.94,293.66,329.63,369.99,392]
];
let stationIndex = 0;
let audioCtx = null;
let oscillator = null;
let gainNode = null;

function initHudAudio(scene) {
    let activeMission = null;
    let beaconMesh = null;
    let torusMesh = null;
    let cash = 0;
    let radioOscillator = null;
    let radioGain = null;
    let gateIdx = 0;
    let missionDist = 80;
    let engineOsc = null;
    let engineGain = null;
    let leadOsc = null;
    let sirenOsc = null;
    let sirenGain = null;

    function createRadioAudio() {
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            radioOscillator = audioCtx.createOscillator();
            radioGain = audioCtx.createGain();
            radioOscillator.type = 'sine';
            radioOscillator.frequency.value = 440;
            radioGain.gain.value = 0.1;
            radioOscillator.connect(radioGain);
            radioGain.connect(audioCtx.destination);
            radioOscillator.start();
            engineOsc = audioCtx.createOscillator();
            engineGain = audioCtx.createGain();
            engineOsc.type = 'sawtooth';
            engineOsc.frequency.value = 45;
            engineGain.gain.value = 0.05;
            engineOsc.connect(engineGain);
            engineGain.connect(audioCtx.destination);
            engineOsc.start();
            leadOsc = audioCtx.createOscillator();
            const leadGain = audioCtx.createGain();
            leadOsc.type = 'sawtooth';
            leadOsc.frequency.value = PATTERNS[stationIndex][0];
            leadGain.gain.value = 0.08;
            leadOsc.connect(leadGain);
            leadGain.connect(audioCtx.destination);
            leadOsc.start();
            sirenOsc = audioCtx.createOscillator();
            sirenGain = audioCtx.createGain();
            sirenOsc.type = 'triangle';
            sirenOsc.frequency.value = 660;
            sirenGain.gain.value = 0;
            sirenOsc.connect(sirenGain);
            sirenGain.connect(audioCtx.destination);
            sirenOsc.start();
        } catch (e) {
            // Muted headless Chrome - ignore
        }
    }

    function startNearestMission(pos) {
        if (beaconMesh) scene.remove(beaconMesh);
        if (torusMesh) scene.remove(torusMesh);
        const gate = GATES[gateIdx];
        activeMission = {
            title: gate.name,
            target: { x: gate.x, z: gate.z },
            reward: 2500
        };
        const cylinderGeo = new THREE.CylinderGeometry(2.4, 2.4, 34, 16);
        const cylinderMat = new THREE.MeshBasicMaterial({ color: 0xff00ff, transparent: true, opacity: 0.7 });
        beaconMesh = new THREE.Mesh(cylinderGeo, cylinderMat);
        beaconMesh.position.set(gate.x, 17, gate.z);
        scene.add(beaconMesh);
        const torusGeo = new THREE.TorusGeometry(3.2, 0.25, 8, 24);
        const torusMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.7 });
        torusMesh = new THREE.Mesh(torusGeo, torusMat);
        torusMesh.position.set(gate.x, 3.5, gate.z);
        torusMesh.rotation.x = Math.PI / 2;
        scene.add(torusMesh);
        beaconMesh.userData = { torus: torusMesh };
        createRadioAudio();
    }

    function switchRadio() {
        stationIndex = (stationIndex + 1) % STATIONS.length;
        try {
            if (radioOscillator && audioCtx) {
                radioOscillator.frequency.value = 400 + (stationIndex * 100);
            }
        } catch (e) {
            // Ignore muted errors
        }
        return STATIONS[stationIndex];
    }

    function playChime() { try { if (!audioCtx) return; const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(523.25, audioCtx.currentTime); o.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.08); g.gain.setValueAtTime(0.12, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25); o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.26); } catch (e) {} }

    function getState() {
        return {
            station: STATIONS[stationIndex],
            activeMission: activeMission ? true : false,
            beaconVisible: beaconMesh !== null,
            cash: cash
        };
    }

    function update(playerPos, heading, trafficCars, policeCruisers) {
        try {
            if (sirenOsc && sirenGain && audioCtx) {
                const active = Array.isArray(policeCruisers) && policeCruisers.some(c => c && c.visible);
                sirenGain.gain.value = active ? 0.045 : 0;
                if (active) sirenOsc.frequency.value = Math.sin(Date.now() * 0.008) > 0 ? 880 : 660;
            }
        } catch (e) {}
        if (beaconMesh) {
            beaconMesh.userData.torus.rotation.z += 0.02;
            const dist = Math.sqrt(Math.pow(playerPos.x - 120, 2) + Math.pow(playerPos.z - beaconMesh.position.z, 2));
            if (dist < 12 && activeMission) {
                cash += activeMission.reward;
                activeMission = null;
                scene.remove(beaconMesh);
                scene.remove(torusMesh);
                beaconMesh = null;
                torusMesh = null;
            }
        }
        const canvas = document.getElementById('minimap-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2, 88, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#0c1230';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.translate(88, 88);
        ctx.scale(0.6, 0.6);
        ctx.translate(-playerPos.x, -playerPos.z);
        ctx.fillStyle = '#0e4a6b';
        ctx.fillRect(172, -200, 428, 400);
        ctx.fillStyle = '#c89b6d';
        ctx.fillRect(138, -200, 34, 400);
        ctx.fillStyle = '#263238';
        ctx.fillRect(120, -200, 6, 400);
        for (let i = -180; i <= 180; i += 60) {
            if (i !== 120) {
                ctx.fillRect(i - 3, -200, 6, 400);
            }
        }
        ctx.fillStyle = '#00bcd4';
        ctx.fillRect(98 - 4, 45 - 4, 8, 8);
        ctx.fillStyle = '#fff';
        ctx.font = '8px Arial';
        ctx.fillText('P', 96, 50);
        ctx.fillStyle = '#e91e63';
        ctx.fillRect(98 - 4, -25 - 4, 8, 8);
        ctx.fillStyle = '#fff';
        ctx.fillText('H', 96, -20);
        trafficCars.forEach(c => {
            const car = c.mesh || c;
            ctx.fillStyle = '#ffeb3b';
            ctx.fillRect(car.position.x - 2, car.position.z - 2, 4, 4);
        });
        policeCruisers.forEach(c => {
            ctx.fillStyle = Math.floor(Date.now() / 200) % 2 === 0 ? '#f44336' : '#2196f3';
            ctx.fillRect(c.position.x - 3, c.position.z - 3, 6, 6);
        });
        if (activeMission && beaconMesh) {
            ctx.strokeStyle = '#9c27b0';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(120, beaconMesh.position.z, 15 + Math.sin(Date.now() / 300) * 5, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = '#00bcd4';
        ctx.beginPath();
        ctx.moveTo(88, 88);
        ctx.lineTo(88 + 5 * Math.cos(-heading), 88 + 5 * Math.sin(-heading));
        ctx.lineTo(88 - 3 * Math.cos(-heading - 0.5), 88 - 3 * Math.sin(-heading - 0.5));
        ctx.lineTo(88 - 3 * Math.cos(-heading + 0.5), 88 - 3 * Math.sin(-heading + 0.5));
        ctx.closePath();
        ctx.fill();
    }

    return { startNearestMission, switchRadio, getState, update };
}

export { initHudAudio };
