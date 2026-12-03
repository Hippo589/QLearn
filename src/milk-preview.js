import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMilkPour } from './milk-pour.js';

const stage = document.querySelector('#preview');
const pour = document.querySelector('#pour');
const reset = document.querySelector('#reset');
const status = document.querySelector('#preview-status');

async function setup() {
  const loader = new GLTFLoader();
  const assets = import.meta.env.BASE_URL + 'assets/';
  const [{ scene: bowl }, { scene: bottle }] = await Promise.all([
    loader.loadAsync(assets + 'glass-mixing-bowl.glb'),
    loader.loadAsync(assets + 'milk-bottle.glb'),
  ]);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.append(renderer.domElement);
  const scene = new THREE.Scene();
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(environment).texture;
  environment.dispose();
  pmrem.dispose();
  scene.background = new THREE.Color(0x463f36);
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 25);
  camera.position.set(0.62, 1.98, 3.05);
  camera.lookAt(-0.39, 0.43, 0);

  const light = new THREE.DirectionalLight(0xffebd8, 2.6);
  light.position.set(-2, 4, 2);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = 0.014;
  scene.add(light);
  const worktop = new THREE.Mesh(new THREE.PlaneGeometry(100, 100),
    new THREE.MeshStandardMaterial({ color: 0x494941, roughness: 0.78 }));
  worktop.rotation.x = -Math.PI / 2;
  worktop.receiveShadow = true;
  scene.add(worktop);

  bowl.scale.setScalar(6.55);
  bowl.traverse((part) => {
    if (part.isMesh) {
      part.castShadow = !part.material.transmission && !Array.isArray(part.material);
      part.receiveShadow = true;
    }
  });
  scene.add(bowl);
  const drawMilk = createMilkPour(scene, bottle);

  let position = 0;
  let frame;
  function draw(progress) {
    position = progress;
    drawMilk(position);
    renderer.render(scene, camera);
  }
  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1.05 ? 67 : 39;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw(position);
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  function finish() {
    frame = undefined;
    draw(1);
    status.textContent = 'Pour complete. Milk has collected in the bowl.';
  }

  pour.onclick = () => {
    pour.disabled = true;
    status.textContent = 'Pouring milk.';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    const start = performance.now();
    function animate(now) {
      const progress = Math.min(1, (now - start) / 2850);
      if (progress < 1) {
        draw(progress);
        frame = requestAnimationFrame(animate);
      } else {
        finish();
      }
    }
    frame = requestAnimationFrame(animate);
  };

  reset.onclick = () => {
    cancelAnimationFrame(frame);
    frame = undefined;
    draw(0);
    pour.disabled = false;
    status.textContent = 'Milk bottle and empty bowl ready.';
    pour.focus();
  };
  pour.disabled = false;
  reset.disabled = false;
  status.textContent = 'Milk bottle and empty bowl ready.';
}

setup().catch((error) => {
  console.warn(error);
  status.textContent = 'The 3D milk preview could not load.';
});
