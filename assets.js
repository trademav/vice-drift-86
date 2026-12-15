import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';

export async function loadAssets() {
  const loader = new GLTFLoader();
  const assets = {
    heroCar: 'car/race-future.glb',
    policeCar: 'car/police.glb',
    trafficCars: [
      'car/sedan-sports.glb',
      'car/hatchback-sports.glb',
      'car/taxi.glb',
      'car/suv-luxury.glb',
      'car/van.glb',
      'car/sedan.glb'
    ],
    heroChar: 'mini-characters/character-male-a.glb',
    peds: [
      'mini-characters/character-female-a.glb',
      'mini-characters/character-female-b.glb',
      'mini-characters/character-male-b.glb',
      'mini-characters/character-male-c.glb'
    ],
    skyscrapers: [
      'city-commercial/building-skyscraper-a.glb',
      'city-commercial/building-skyscraper-b.glb',
      'city-commercial/building-skyscraper-c.glb',
      'city-commercial/building-skyscraper-d.glb',
      'city-commercial/building-skyscraper-e.glb'
    ],
    buildings: [
      'city-commercial/building-a.glb',
      'city-commercial/building-b.glb',
      'city-commercial/building-c.glb',
      'city-commercial/building-d.glb',
      'city-commercial/building-e.glb',
      'city-commercial/building-f.glb'
    ],
    palms: [
      'nature/tree_palmDetailedTall.glb',
      'nature/tree_palmDetailedShort.glb',
      'nature/tree_palmBend.glb'
    ],
    parasols: [
      'city-commercial/detail-parasol-a.glb',
      'city-commercial/detail-parasol-b.glb'
    ],
    streetLamp: 'retro-urban/detail-light-single.glb'
  };

  const promises = Object.entries(assets).map(async ([key, value]) => {
    if (Array.isArray(value)) {
      const results = await Promise.all(
        value.map(async (file) => {
          try {
            const { scene } = await loader.loadAsync(`./assets/models/${file}`);
            return scene;
          } catch (error) {
            console.error(`Failed to load ${file}:`, error);
            return null;
          }
        })
      );
      return [key, results.filter(Boolean)];
    } else {
      try {
        const { scene } = await loader.loadAsync(`./assets/models/${value}`);
        return [key, scene];
      } catch (error) {
        console.error(`Failed to load ${value}:`, error);
        return [key, null];
      }
    }
  });

  const results = await Promise.all(promises);
  const loadedAssets = Object.fromEntries(results);

  return loadedAssets;
}

export function cloneNormalized(template, opts = {}) {
  const {
    targetHeight,
    targetLength,
    targetWidth,
    rotY = 0,
    tintHex = null,
    emissiveHex = null,
    emissiveIntensity = 0
  } = opts;

  const clone = template.clone(true);
  const wrapper = new THREE.Group();
  wrapper.add(clone);

  // Rotate first to align bounding box correctly
  clone.rotation.y = rotY;

  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  let scale;
  if (targetLength && size.z !== 0) {
    scale = targetLength / size.z;
  } else if (targetHeight && size.y !== 0) {
    scale = targetHeight / size.y;
  } else if (targetWidth && size.x !== 0) {
    scale = targetWidth / size.x;
  } else {
    scale = 1;
  }

  clone.scale.setScalar(scale);

  // Adjust position to make the bottom flush at y=0 and center in X and Z
  const newPosition = new THREE.Vector3(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale
  );
  clone.position.copy(newPosition);

  // Apply material modifications if needed
  if (tintHex !== null || emissiveHex !== null) {
    clone.traverse((child) => {
      if (child.isMesh) {
        const originalMaterial = child.material;
        if (originalMaterial) {
          const newMaterial = originalMaterial.clone();
          if (tintHex !== null) {
            newMaterial.color.setHex(tintHex);
          }
          if (emissiveHex !== null) {
            newMaterial.emissive.setHex(emissiveHex);
            newMaterial.emissiveIntensity = emissiveIntensity;
          }
          if (newMaterial.metalness !== undefined) {
            newMaterial.roughness = Math.min(newMaterial.roughness, 0.65);
          }
          child.material = newMaterial;
        }
      }
    });
  }

  return wrapper;
}
