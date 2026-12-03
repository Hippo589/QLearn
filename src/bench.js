import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createIngredients } from './ingredients.js';
import { createPreparation } from './preparation.js';

const material = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness });

export async function createBench(container, readTrial) {
  const loader = new GLTFLoader();
  const textureLoader = new THREE.TextureLoader();
  const assetPath = import.meta.env.BASE_URL + 'assets/';
  const [bowlAsset, handAsset, ingredientKit, worktopColour, worktopNormal, worktopRoughness] = await Promise.all([
    loader.loadAsync(assetPath + 'glass-mixing-bowl.glb'),
    loader.loadAsync(assetPath + 'posable-hand.glb'),
    loader.loadAsync(assetPath + 'scone-ingredient-kit.glb'),
    textureLoader.loadAsync(assetPath + 'table-colour.jpg'),
    textureLoader.loadAsync(assetPath + 'table-normal.jpg'),
    textureLoader.loadAsync(assetPath + 'table-roughness.jpg'),
  ]);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x302820);
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio).texture;
  studio.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 30);
  camera.position.set(1.56, 2.16, 2.68);
  camera.lookAt(0, 0.23, 0);

  const key = new THREE.DirectionalLight(0xffe8ce, 2.2);
  key.position.set(-3, 5, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.022;
  key.shadow.radius = 3;
  scene.add(key);

  for (const texture of [worktopColour, worktopNormal, worktopRoughness]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(10, 10);
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  }
  worktopColour.colorSpace = THREE.SRGBColorSpace;
  const bench = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({
    color: 0xc3b2a1,
    map: worktopColour,
    normalMap: worktopNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: worktopRoughness,
  }));
  bench.rotation.x = -Math.PI / 2;
  bench.receiveShadow = true;
  scene.add(bench);

  const bowl = bowlAsset.scene;
  const bounds = new THREE.Box3().setFromObject(bowl);
  const size = bounds.getSize(new THREE.Vector3());
  bowl.scale.multiplyScalar(1.78 / Math.max(size.x, size.z));
  bounds.setFromObject(bowl);
  const centre = bounds.getCenter(new THREE.Vector3());
  bowl.position.sub(new THREE.Vector3(centre.x, bounds.min.y - 0.015, centre.z));
  bowl.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = !object.material.transmission && !Array.isArray(object.material);
      object.receiveShadow = true;
    }
  });
  scene.add(bowl);

  const flourGeometry = new THREE.SphereGeometry(1, 64, 24);
  const points = flourGeometry.attributes.position;
  const random = () => THREE.MathUtils.seededRandom();
  for (let index = 0; index < points.count; index++) {
    const x = points.getX(index);
    const y = points.getY(index);
    const z = points.getZ(index);
    const unevenness = 1 + Math.sin(14 * x + 7 * y) * Math.cos(11 * z) * 0.032;
    points.setXYZ(index, x * unevenness, Math.max(-0.25, y * unevenness), z * unevenness);
  }
  flourGeometry.computeVertexNormals();
  const flour = new THREE.Mesh(flourGeometry, material(0xf1e0bd, 0.96));
  flour.receiveShadow = true;
  const flourBase = 0.21;
  flour.position.y = flourBase;
  scene.add(flour);

  const flecks = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.008, 0),
    material(0xeee2c9, 0.95),
    650,
  );
  const transform = new THREE.Object3D();
  const grainPositions = Array.from({ length: flecks.count }, () => {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 0.95;
    return [Math.cos(angle) * radius, Math.sqrt(1 - radius ** 2), Math.sin(angle) * radius];
  });
  scene.add(flecks);

  const stream = new THREE.InstancedMesh(flecks.geometry, flecks.material, 420);
  stream.frustumCulled = false;
  const streamOffsets = Array.from({ length: stream.count }, () => [random(), random(), random()]);
  scene.add(stream);
  const drawIngredients = createIngredients(scene, ingredientKit.scene);
  const drawPreparation = createPreparation(scene, handAsset.scene, ingredientKit.scene);

  function draw(step, elapsed = 1, previousStep = step) {
    const flourSource = drawIngredients(step, elapsed);
    const amount = step === 1
      ? Math.max(0.001, THREE.MathUtils.smoothstep(elapsed, 0.40, 1))
      : step === 4 ? 1 - THREE.MathUtils.smoothstep(elapsed, 0.12, 0.76) : 1;
    flour.visible = step >= 1 && step <= 4 && amount > 0;
    flecks.visible = flour.visible;
    stream.visible = step === 1 && elapsed >= 0.20 && elapsed < 1;
    if (flour.visible) {
      const spread = 0.48 * Math.sqrt(amount);
      const height = 0.19 * amount;
      flour.scale.set(spread, height, spread);
      grainPositions.forEach(([x, y, z], index) => {
        transform.position.set(x * spread, flourBase + y * height + 0.003, z * spread);
        transform.updateMatrix();
        flecks.setMatrixAt(index, transform.matrix);
      });
      flecks.instanceMatrix.needsUpdate = true;
      flecks.computeBoundingSphere();
    }
    if (stream.visible) {
      let visible = 0;
      for (const [delay, horizontal, depth] of streamOffsets) {
        const fall = (elapsed - 0.20 - delay * 0.51) / 0.27;
        if (fall < 0 || fall >= 1) continue;
        transform.position.set(
          flourSource.x * (1 - fall) + (horizontal - 0.5) * (0.045 + 0.31 * fall),
          THREE.MathUtils.lerp(flourSource.y, flourBase + amount * 0.17, fall ** 2),
          flourSource.z * (1 - fall) + (depth - 0.5) * (0.035 + 0.25 * fall),
        );
        transform.updateMatrix();
        stream.setMatrixAt(visible++, transform.matrix);
      }
      stream.count = visible;
      stream.instanceMatrix.needsUpdate = true;
    }
    const transfer = step === 5 && previousStep === 4;
    bowl.visible = step <= 4 || (transfer && elapsed < 1);
    bowl.rotation.z = transfer ? -Math.sin(elapsed * Math.PI) * 0.30 : 0;
    bowl.position.x = transfer ? -THREE.MathUtils.smoothstep(elapsed, 0, 1) * 1.42 : 0;
    drawPreparation(step, elapsed, previousStep);
    const loading = step === 9
      ? THREE.MathUtils.smoothstep(elapsed, 0, 0.24) - THREE.MathUtils.smoothstep(elapsed, 0.75, 1)
      : 0;
    const closeUp = step === 9 ? THREE.MathUtils.smoothstep(elapsed, 0.89, 1) : Number(step === 10);
    camera.position.set(1.56 - closeUp * 0.72, 2.16 + loading * 0.24 - closeUp * 1.03,
      2.68 + loading * 0.44 - closeUp * 0.89);
    camera.lookAt(closeUp * 0.21, 0.23 - closeUp * 0.11, closeUp * 0.47 - loading * 0.52);
    renderer.render(scene, camera);
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1 ? 49 : 37;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw(currentStep);
  }

  let currentStep = readTrial().step;
  container.replaceChildren(renderer.domElement);
  new ResizeObserver(resize).observe(container);
  resize();

  return {
    reset() {
      currentStep = 0;
      draw(currentStep);
    },
    async transition(previous, next) {
      currentStep = next.step;
      const durations = [0, 1050, 1450, 1050, 1350, 1000, 620, 700, 2300, 3450];
      const duration = previous.step === 5 ? 850 : durations[currentStep];
      if (duration && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const start = performance.now();
        await new Promise((resolve, reject) => {
          function frame(now) {
            try {
              const elapsed = THREE.MathUtils.clamp((now - start) / duration, 0, 1);
              draw(currentStep, elapsed, previous.step);
              if (elapsed < 1) requestAnimationFrame(frame);
              else resolve();
            } catch (error) {
              reject(error);
            }
          }
          requestAnimationFrame(frame);
        });
      }
      draw(currentStep);
    },
  };
}
