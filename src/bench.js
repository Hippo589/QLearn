import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createIngredients } from './ingredients.js';
import { createPreparation } from './preparation.js';

const { smoothstep, lerp, clamp } = THREE.MathUtils;
const material = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });

function solid(parent, geometry, color, at = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createKitchen(scene) {
  const set = new THREE.Group();
  scene.add(set);
  // Authored low-poly set. Large, quiet shapes leave the food action readable.
  solid(set, new RoundedBoxGeometry(8, 0.22, 7, 1, 0.07), 0xdee0d4, [0, -0.12, -0.5]);
  solid(set, new THREE.BoxGeometry(8, 2.8, 0.12), 0xc4d8c8, [0, 1.25, -3.1]);
  const grout = new THREE.MeshStandardMaterial({ color: 0xaecab9, roughness: 1 });
  for (let i = -8; i <= 8; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.008, 2.8, 0.008), grout);
    line.position.set(i * 0.47, 1.25, -3.034);
    set.add(line);
  }
  for (let y = 0.18; y < 2.6; y += 0.37) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(8, 0.008, 0.008), grout);
    line.position.set(0, y, -3.034);
    set.add(line);
  }
  solid(set, new RoundedBoxGeometry(2.5, 0.08, 0.35, 1, 0.025), 0xb39872, [-1.6, 1.2, -2.84]);
  // Two storage tins and a small herb pot provide scale, without phototextures.
  for (const [x, h, color] of [[-2.42, 0.30, 0xe8debb], [-1.96, 0.41, 0x729d8c]]) {
    solid(set, new THREE.CylinderGeometry(0.15, 0.15, h, 12), color, [x, 1.24 + h / 2, -2.81]);
    solid(set, new THREE.CylinderGeometry(0.156, 0.156, 0.035, 12), 0x355d58, [x, 1.26 + h, -2.81]);
  }
  solid(set, new THREE.CylinderGeometry(0.14, 0.10, 0.23, 8), 0xb86a42, [-1.39, 1.36, -2.8]);
  for (let i = 0; i < 7; i++) {
    const leaf = solid(set, new THREE.IcosahedronGeometry(0.13, 0), i % 2 ? 0x47785b : 0x6f9664,
      [-1.39 + Math.sin(i * 2.4) * 0.1, 1.6 + (i % 3) * 0.065, -2.80 + Math.cos(i * 2.4) * 0.08]);
    leaf.scale.set(0.5, 1.1, 0.6);
    leaf.rotation.z = Math.sin(i) * 0.8;
  }
  // The board top is .015, matching the food contact plane in preparation.js.
  const board = new THREE.Group();
  scene.add(board);
  solid(board, new RoundedBoxGeometry(2.5, 0.06, 1.78, 1, 0.045), 0xac8054, [0.32, -0.015, 0.12]);
  for (let i = 0; i < 6; i++) {
    solid(board, new THREE.BoxGeometry(0.002, 0.001, 1.68), 0x926b47, [-0.7 + i * 0.41, 0.016, 0.12]);
  }
  // Combine immobile parts with vertex colours: same silhouettes and palette,
  // far fewer submissions for browsers with limited graphics resources.
  for (const group of [set, board]) {
    const geometries = [], materials = new Set();
    group.updateMatrixWorld(true);
    for (const object of [...group.children]) {
      if (!object.isMesh) continue;
      const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      geometry.applyMatrix4(object.matrix);
      for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal'].includes(name)) geometry.deleteAttribute(name);
      const colours = new Float32Array(geometry.attributes.position.count * 3);
      for (let i = 0; i < colours.length; i += 3) object.material.color.toArray(colours, i);
      geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
      geometries.push(geometry);
      materials.add(object.material);
      group.remove(object);
      object.geometry.dispose();
    }
    // Quiet matte set surfaces do not need per-pixel specular/environment work.
    // Keep the richer material response on food, glass and the moving tools.
    const merged = new THREE.Mesh(mergeGeometries(geometries), new THREE.MeshLambertMaterial({ vertexColors: true }));
    merged.castShadow = merged.receiveShadow = true;
    group.add(merged);
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((mat) => mat.dispose());
  }
  board.visible = false;
  return board;
}

export async function createBench(container, readTrial, options = {}) {
  const loader = new GLTFLoader();
  const assetPath = import.meta.env.BASE_URL + 'assets/';
  const [bowlAsset, ingredientKit] = await Promise.all([
    loader.loadAsync(assetPath + 'low-poly-bowl.glb'),
    loader.loadAsync(assetPath + 'low-poly-ingredient-kit.glb'),
  ]);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  const context = renderer.getContext();
  const rendererInfo = context.getExtension('WEBGL_debug_renderer_info');
  const softwareRenderer = rendererInfo && /swiftshader|llvmpipe|software/i.test(context.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL));
  let motionRenderScale = Math.min(devicePixelRatio, softwareRenderer ? 0.65 : 1.25);
  const stillRenderScale = Math.min(devicePixelRatio, 1.25);
  let renderScale = motionRenderScale;
  renderer.setPixelRatio(renderScale);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = softwareRenderer ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe7dc);
  scene.fog = new THREE.Fog(0xdfe7dc, 7, 18);
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, 0.06);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.35;
  studio.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(38, 1, 0.08, 35);
  scene.add(new THREE.HemisphereLight(0xfff9e6, 0x839c86, 1.0));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.7);
  key.position.set(-3.5, 6, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(softwareRenderer ? 512 : 1024, softwareRenderer ? 512 : 1024);
  key.shadow.camera.left = -3.5;
  key.shadow.camera.right = 3.5;
  key.shadow.camera.top = 3.5;
  key.shadow.camera.bottom = -3.5;
  key.shadow.camera.near = 0.2;
  key.shadow.camera.far = 14;
  key.shadow.normalBias = 0.014;
  key.shadow.bias = -0.0001;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd5f5ec, 0.6);
  fill.position.set(4, 3, -1);
  scene.add(fill);
  const board = createKitchen(scene);

  const bowl = bowlAsset.scene;
  const bounds = new THREE.Box3().setFromObject(bowl);
  const size = bounds.getSize(new THREE.Vector3());
  bowl.scale.multiplyScalar(1.78 / Math.max(size.x, size.z));
  bounds.setFromObject(bowl);
  const centre = bounds.getCenter(new THREE.Vector3());
  bowl.position.sub(new THREE.Vector3(centre.x, bounds.min.y - 0.015, centre.z));
  const bowlRest = bowl.position.clone();
  bowl.traverse((object) => {
    if (!object.isMesh) return;
    const restyle = (mat) => {
      if (!mat.transmission) {
        mat.color.set(0x34645f);
        mat.roughness = 0.6;
        return mat;
      }
      mat.dispose();
      return new THREE.MeshStandardMaterial({ color: 0x94c8c0, roughness: 0.36,
        metalness: 0.08, transparent: true, opacity: 0.24, depthWrite: false,
        side: THREE.DoubleSide, flatShading: true });
    };
    object.material = Array.isArray(object.material) ? object.material.map(restyle) : restyle(object.material);
    object.castShadow = false;
    object.receiveShadow = false;
    object.renderOrder = 3;
  });
  scene.add(bowl);

  const flourGeometry = new THREE.IcosahedronGeometry(1, 2);
  const points = flourGeometry.attributes.position;
  for (let index = 0; index < points.count; index++) {
    const x = points.getX(index), y = points.getY(index), z = points.getZ(index);
    const uneven = 1 + Math.sin(9 * x + 7 * y) * Math.cos(11 * z) * 0.055;
    points.setXYZ(index, x * uneven, Math.max(-0.28, y * uneven), z * uneven);
  }
  flourGeometry.computeVertexNormals();
  const flourMaterial = material(0xfff1ce, 1);
  flourMaterial.flatShading = true;
  const flour = new THREE.Mesh(flourGeometry, flourMaterial);
  flour.receiveShadow = true;
  const flourBase = 0.21;
  flour.position.y = flourBase;
  scene.add(flour);

  const grainGeometry = new THREE.IcosahedronGeometry(0.009, 0);
  const grainMaterial = material(0xfff5dc, 1);
  const flecks = new THREE.InstancedMesh(grainGeometry, grainMaterial, 230);
  flecks.frustumCulled = false;
  scene.add(flecks);
  const stream = new THREE.InstancedMesh(grainGeometry, grainMaterial, 320);
  stream.frustumCulled = false;
  scene.add(stream);
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.018, 0),
    new THREE.MeshBasicMaterial({ color: 0xfff8e4, transparent: true, opacity: 0.2, depthWrite: false }), 36);
  dust.frustumCulled = false;
  scene.add(dust);
  const transform = new THREE.Object3D();
  let seed = 403;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const grains = Array.from({ length: 230 }, () => {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 0.94;
    return [Math.cos(angle) * radius, Math.sqrt(1 - radius ** 2), Math.sin(angle) * radius];
  });
  const falls = Array.from({ length: 320 }, () => [random(), random(), random()]);
  const drawIngredients = createIngredients(scene, ingredientKit.scene);
  const drawPreparation = createPreparation(scene, null, ingredientKit.scene, { bowl });

  let currentStep = readTrial().step;
  let currentElapsed = 1;
  let previousStep = currentStep;
  let currentContext = { kneaded: readTrial().kneaded, previousKneaded: readTrial().kneaded, target: readTrial().target };
  let frameId = 0;
  let activeClip;
  let lastAction;
  let playbackRate = 1;
  let inspectionView = 'front';
  let disposed = false;
  let explicitReduction = false;
  let lastMetrics = {};
  const isReduced = () => options.reducedMotion?.() ?? (explicitReduction || matchMedia('(prefers-reduced-motion: reduce)').matches);

  function draw(step, elapsed = 1, previous = step, frameContext = currentContext) {
    if (disposed) return;
    currentStep = step;
    currentElapsed = elapsed;
    previousStep = previous;
    currentContext = frameContext;
    const source = drawIngredients(step, elapsed);
    const amount = step === 1 ? Math.max(0.001, smoothstep(elapsed, 0.29, 0.88))
      : step === 4 ? 1 - smoothstep(elapsed, 0.12, 0.78) : 1;
    flour.visible = step >= 1 && step <= 4 && amount > 0;
    flecks.visible = flour.visible;
    stream.visible = step === 1 && elapsed >= 0.22 && elapsed < 0.87;
    dust.visible = step === 1 && elapsed > 0.32 && elapsed < 0.94;
    if (flour.visible) {
      // During mixing the authored flour mound loses volume as clumps gather,
      // rather than disappearing quadratically while the dough is still small.
      const remaining = Math.cbrt(amount);
      const spread = .48 * (step === 4 ? remaining : Math.sqrt(amount));
      const height = .19 * (step === 4 ? remaining : amount);
      flour.scale.set(spread, height, spread);
      grains.forEach(([x, y, z], index) => {
        transform.position.set(x * spread, flourBase + y * height + 0.002, z * spread);
        transform.scale.setScalar(0.65 + (index % 5) * 0.16);
        transform.updateMatrix();
        flecks.setMatrixAt(index, transform.matrix);
      });
      flecks.instanceMatrix.needsUpdate = true;
    }
    if (stream.visible) {
      let visible = 0;
      falls.forEach(([delay, horizontal, depth]) => {
        const fall = (elapsed - 0.22 - delay * 0.43) / 0.22;
        if (fall < 0 || fall >= 1) return;
        transform.position.set(source.x * (1 - fall) + (horizontal - 0.5) * (0.035 + 0.29 * fall),
          lerp(source.y, flourBase + amount * 0.17, fall * fall),
          source.z * (1 - fall) + (depth - 0.5) * (0.03 + 0.24 * fall));
        transform.scale.setScalar(0.7 + depth * 0.5);
        transform.updateMatrix();
        stream.setMatrixAt(visible++, transform.matrix);
      });
      stream.count = visible;
      stream.instanceMatrix.needsUpdate = true;
    }
    if (dust.visible) {
      for (let i = 0; i < 36; i++) {
        const life = (elapsed * 2.7 + i * 0.618) % 1;
        const angle = i * 2.4;
        transform.position.set(Math.cos(angle) * (0.03 + life * 0.3),
          flourBase + amount * 0.18 + Math.sin(life * Math.PI) * 0.16, Math.sin(angle) * life * 0.3);
        transform.scale.setScalar(Math.sin(life * Math.PI) * 0.7);
        transform.updateMatrix();
        dust.setMatrixAt(i, transform.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;
    }
    const transfer = step === 5 && previous === 4;
    bowl.visible = step <= 4 || (transfer && elapsed < 0.94);
    bowl.position.copy(bowlRest);
    bowl.rotation.z = transfer ? -Math.sin(elapsed * Math.PI) * 0.3 : 0;
    if (transfer) bowl.position.x -= smoothstep(elapsed, 0, 0.94) * 1.42;
    board.visible = step >= 5;
    board.scale.setScalar(transfer ? lerp(0.88, 1, smoothstep(elapsed, 0, 0.4)) : 1);
    drawPreparation(step, elapsed, previous, currentContext);
    const loading = step === 9 ? smoothstep(elapsed, 0, 0.24) - smoothstep(elapsed, 0.62, 0.76) : 0;
    const closeUp = step === 9 ? smoothstep(elapsed, 0.76, 0.88) : Number(step === 10);
    const benchFocus = step >= 5 && step <= 7 ? (transfer ? smoothstep(elapsed, 0, 1) : 1)
      : step === 8 ? 1 - smoothstep(elapsed, 0, 0.22) : 0;
    const ovenFocus = step === 9 ? smoothstep(elapsed, 0.26, 0.36) - smoothstep(elapsed, 0.58, 0.70) : 0;
    camera.position.set(1.65, 3.3 + loading * 0.25, 3.4 + loading * 0.2)
      .lerp(new THREE.Vector3(1.12, 1.7, 2.45), benchFocus)
      .lerp(new THREE.Vector3(1.25, 1.75, 0.7), ovenFocus)
      .lerp(new THREE.Vector3(0.64, 1.04, 1.52), closeUp);
    const target = new THREE.Vector3(0.02, 0.27, -0.03)
      .lerp(new THREE.Vector3(0.38, 0.15, 0.02), benchFocus)
      .lerp(new THREE.Vector3(0, 0.4, -1.73), ovenFocus)
      .lerp(new THREE.Vector3(0.22, 0.15, 0.60), closeUp);
    if (step >= 9 && elapsed === 1 && inspectionView !== 'front') {
      // Preset views keep the food at its actual scale and the cut face visible.
      const view = inspectionView === 'left' ? [-0.48, .92, 1.34] : [1.0, .95, 1.40];
      camera.position.set(...view);
      target.set(.22, .15, .60);
    }
    camera.lookAt(target);
    renderer.render(scene, camera);
  }

  function resize() {
    if (disposed || !container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.fov = camera.aspect < 1 ? 47 : 38;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    // Resizing must preserve the in-flight pose instead of skipping to the end.
    draw(currentStep, currentElapsed, previousStep);
  }
  function setDrawingQuality(moving) {
    const next = moving ? motionRenderScale : stillRenderScale;
    if (Math.abs(renderScale - next) < .001) return;
    renderScale = next;
    renderer.setPixelRatio(renderScale);
    renderer.setSize(container.clientWidth || 1, container.clientHeight || 1, false);
  }
  function playbackState() {
    return {
      active: Boolean(activeClip), paused: Boolean(activeClip?.paused),
      replaying: Boolean(activeClip?.replaying), canReplay: Boolean(lastAction) && !activeClip && !disposed,
      rate: playbackRate, canInspect: !activeClip && !disposed && readTrial().step >= 9,
      inspectionView,
    };
  }
  function notifyPlayback() { options.onPlaybackChange?.(playbackState()); }
  function cancel() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    const interrupted = activeClip;
    activeClip = undefined;
    interrupted?.resolve(false);
    notifyPlayback();
  }
  const observer = new ResizeObserver(resize);
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancel();
    observer.disconnect();
    renderer.domElement.removeEventListener('webglcontextlost', contextLost);
    const geometries = new Set(), materials = new Set(), textures = new Set();
    scene.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      for (const mat of [object.material].flat().filter(Boolean)) {
        materials.add(mat);
        for (const value of Object.values(mat)) if (value?.isTexture) textures.add(value);
      }
    });
    for (const item of [...geometries, ...materials, ...textures]) item.dispose();
    environment.dispose();
    renderer.dispose();
  }
  function contextLost(event) {
    event.preventDefault();
    cancel();
    options.onUnavailable?.();
  }
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  container.replaceChildren(renderer.domElement);
  observer.observe(container);
  resize();

  // Prepare hidden cooking materials while the loading state is still active.
  // Compiling at the first pour can otherwise consume most of a short clip.
  const visibility = [];
  scene.traverse((object) => { visibility.push([object, object.visible]); object.visible = true; });
  const compilation = renderer.compileAsync(scene, camera);
  visibility.forEach(([object, visible]) => { object.visible = visible; });
  await compilation;
  // The closed oven adds a point light. Also prepare the normal bench lighting
  // variant, then prime shadow/skin/instance buffers before enabling controls.
  await renderer.compileAsync(scene, camera);
  const initialFrame = [currentStep, currentElapsed, previousStep];
  for (const frame of [[1, .5, 0], [4, .5, 3], [5, .5, 5], [8, .5, 7], [9, .5, 8], [9, 1, 8]]) draw(...frame);
  draw(...initialFrame);
  context.finish();

  function finishClip(clip) {
    if (activeClip !== clip || disposed) return;
    cancelAnimationFrame(frameId);
    frameId = 0;
    if (clip.paused) clip.pausedMs += performance.now() - clip.pausedAt;
    setDrawingQuality(false);
    draw(clip.next.step, 1, clip.previous.step, clip.context);
    if (clip.restore) {
      inspectionView = clip.restore.inspectionView;
      draw(clip.restore.step, clip.restore.elapsed, clip.restore.previous, clip.restore.context);
    }
    options.onProgress?.(1);
    lastMetrics = {
      step: clip.next.step, reducedMotion: isReduced(), replaying: clip.replaying,
      frames: clip.frames, renderScale: motionRenderScale, stillRenderScale,
      playbackRate, pausedMs: Math.round(clip.pausedMs),
      elapsedMs: Math.round(performance.now() - clip.started),
      meanFrameMs: clip.intervals.length ? clip.intervals.reduce((a, b) => a + b, 0) / clip.intervals.length : null,
      maxTriangles: Math.max(clip.maxTriangles, renderer.info.render.triangles),
      maxDrawCalls: Math.max(clip.maxDrawCalls, renderer.info.render.calls),
    };
    activeClip = undefined;
    notifyPlayback();
    container.dispatchEvent(new CustomEvent('kitchen:metrics', { bubbles: true, detail: lastMetrics }));
    clip.resolve(true);
  }

  function animateFrame(now) {
    const clip = activeClip;
    if (!clip || clip.paused || disposed) return;
    try {
      const interval = Math.max(0, now - clip.lastTime);
      clip.elapsedMs += interval * playbackRate;
      clip.lastTime = now;
      const progress = isReduced() ? 1 : clamp(clip.elapsedMs / clip.duration, 0, 1);
      draw(clip.next.step, progress, clip.previous.step, clip.context);
      options.onProgress?.(progress);
      clip.intervals.push(interval);
      clip.frames++;
      clip.maxTriangles = Math.max(clip.maxTriangles, renderer.info.render.triangles);
      clip.maxDrawCalls = Math.max(clip.maxDrawCalls, renderer.info.render.calls);
      if (clip.frames % 14 === 0 && motionRenderScale > .65) {
        const recent = clip.intervals.slice(-12);
        if (recent.reduce((a, b) => a + b, 0) / recent.length > 43) {
          motionRenderScale = Math.max(.65, motionRenderScale * .82);
          setDrawingQuality(true);
        }
      }
      if (progress < 1) frameId = requestAnimationFrame(animateFrame);
      else finishClip(clip);
    } catch (error) {
      activeClip = undefined;
      notifyPlayback();
      clip.reject(error);
    }
  }

  function playClip(previous, next, replaying = false) {
    if (disposed) return Promise.resolve(false);
    const restore = replaying ? {
      step: currentStep, elapsed: currentElapsed, previous: previousStep,
      context: { ...currentContext }, inspectionView,
    } : undefined;
    cancel();
    inspectionView = 'front';
    const durations = [0, 2000, 2400, 2100, 2400, 1600, 1600, 1700, 3800, 9000, 380];
    const duration = previous.step === 5 ? 1700 : durations[next.step];
    if (!replaying && next.step >= 1 && next.step <= 9)
      lastAction = { previous: { ...previous }, next: { ...next } };
    const clip = {
      previous: { ...previous }, next: { ...next }, restore, replaying,
      context: { kneaded: next.kneaded, previousKneaded: previous.kneaded, target: next.target },
      duration, started: performance.now(), lastTime: performance.now(), elapsedMs: 0,
      frames: 0, intervals: [], maxTriangles: 0, maxDrawCalls: 0,
      paused: false, pausedMs: 0, pausedAt: 0,
    };
    return new Promise((resolve, reject) => {
      clip.resolve = resolve;
      clip.reject = reject;
      activeClip = clip;
      options.onProgress?.(0);
      notifyPlayback();
      if (!duration || isReduced()) finishClip(clip);
      else {
        setDrawingQuality(true);
        frameId = requestAnimationFrame(animateFrame);
      }
    });
  }

  setDrawingQuality(false);
  draw(currentStep, currentElapsed, previousStep, currentContext);
  notifyPlayback();
  return {
    cancel,
    dispose,
    getPlaybackState: playbackState,
    setReducedMotion(value) {
      explicitReduction = value;
      if (value && activeClip) finishClip(activeClip);
      notifyPlayback();
    },
    setPlaybackRate(value) {
      const nextRate = Number(value);
      if (!Number.isFinite(nextRate) || nextRate < .25 || nextRate > 2) return;
      if (activeClip && !activeClip.paused) {
        const now = performance.now();
        activeClip.elapsedMs += (now - activeClip.lastTime) * playbackRate;
        activeClip.lastTime = now;
      }
      playbackRate = nextRate;
      notifyPlayback();
    },
    setPaused(value) {
      const clip = activeClip;
      if (!clip || isReduced() || clip.paused === Boolean(value)) return false;
      clip.paused = Boolean(value);
      if (clip.paused) {
        cancelAnimationFrame(frameId);
        frameId = 0;
        clip.pausedAt = performance.now();
        setDrawingQuality(false);
        draw(currentStep, currentElapsed, previousStep, currentContext);
      } else {
        clip.pausedMs += performance.now() - clip.pausedAt;
        clip.lastTime = performance.now();
        setDrawingQuality(true);
        frameId = requestAnimationFrame(animateFrame);
      }
      notifyPlayback();
      return true;
    },
    replayLastAction() {
      if (!lastAction || activeClip || disposed) return Promise.resolve(false);
      return playClip(lastAction.previous, lastAction.next, true);
    },
    inspect(view) {
      if (!['front', 'left', 'right'].includes(view) || !playbackState().canInspect) return false;
      inspectionView = view;
      setDrawingQuality(false);
      draw(currentStep, currentElapsed, previousStep, currentContext);
      notifyPlayback();
      return true;
    },
    getDiagnostics() {
      return { ...lastMetrics, renderScale, motionRenderScale, stillRenderScale,
        triangles: renderer.info.render.triangles, drawCalls: renderer.info.render.calls };
    },
    reset() {
      cancel();
      lastAction = undefined;
      inspectionView = 'front';
      currentContext = { kneaded: 0, previousKneaded: 0, target: readTrial().target };
      setDrawingQuality(false);
      draw(0, 1, 0, currentContext);
      options.onProgress?.(0);
      notifyPlayback();
      if (!isReduced()) renderer.domElement.animate([{ opacity: .5 }, { opacity: 1 }], { duration: 240 });
    },
    transition(previous, next) { return playClip(previous, next); },
  };
}
