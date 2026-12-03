import * as THREE from 'three';

const { lerp, smoothstep } = THREE.MathUtils;
const segments = 36;
const sides = 14;

function createStream() {
  const geometry = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3);
  vertices.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', vertices);
  const faces = [];
  for (let ring = 0; ring < segments; ring++) {
    for (let side = 0; side < sides; side++) {
      const first = ring * sides + side;
      const next = ring * sides + (side + 1) % sides;
      faces.push(first, next, next + sides, first, next + sides, first + sides);
    }
  }
  geometry.setIndex(faces);
  return geometry;
}

/**
 * Draw a milk pour at normalised progress 0..1. The bottle is the loaded GLB
 * scene. The target is the liquid surface at the intended impact position.
 */
export function createMilkPour(scene, bottle, {
  target = new THREE.Vector3(0.06, 0.205, 0.05),
  scale = 4.2,
} = {}) {
  const mouth = bottle.getObjectByName('PourMouth');
  const cap = bottle.getObjectByName('Cap');
  const milkVolume = bottle.getObjectByName('MilkVolume');
  if (!mouth || !cap) throw new Error('Milk bottle requires PourMouth and Cap nodes.');
  const capHeight = new THREE.Box3().setFromObject(cap).min.y;

  const rig = new THREE.Group();
  rig.add(bottle);
  rig.scale.setScalar(scale);
  scene.add(rig);
  bottle.traverse((part) => {
    if (part.isMesh) {
      part.castShadow = !part.material.transmission;
      part.receiveShadow = true;
    }
  });

  const looseCap = cap.clone();
  looseCap.scale.setScalar(scale);
  scene.add(looseCap);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xf7f3e6,
    roughness: 0.31,
    clearcoat: 0.56,
    clearcoatRoughness: 0.23,
  });
  const stream = new THREE.Mesh(createStream(), material);
  stream.frustumCulled = false;
  stream.castShadow = true;
  scene.add(stream);
  const pool = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16), material);
  pool.receiveShadow = true;
  scene.add(pool);

  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.79, 1, 56),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  ripple.rotation.x = -Math.PI / 2;
  scene.add(ripple);

  const droplets = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), material, 9);
  droplets.frustumCulled = false;
  scene.add(droplets);
  const droplet = new THREE.Object3D();

  const source = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const mouthLocal = mouth.position.clone().multiplyScalar(scale);
  const inlet = target.clone().add(new THREE.Vector3(-0.39, 0.81, -0.025));
  const rest = target.clone().add(new THREE.Vector3(-1.26, -target.y + 0.003, 0.20));
  const vertices = stream.geometry.attributes.position;

  return (progress) => {
    const elapsed = THREE.MathUtils.clamp(progress, 0, 1);
    const lift = smoothstep(elapsed, 0.14, 0.34) - smoothstep(elapsed, 0.77, 1);
    rig.rotation.z = -1.86 * lift;
    offset.copy(mouthLocal).applyEuler(rig.rotation);
    rig.position.copy(rest).lerp(inlet, lift);
    rig.position.addScaledVector(offset, -lift);
    rig.updateMatrixWorld(true);
    mouth.getWorldPosition(source);

    const removal = smoothstep(elapsed, 0.025, 0.13);
    cap.visible = elapsed === 0;
    looseCap.visible = elapsed > 0;
    looseCap.position.set(rest.x + removal * 0.35, (1 - removal) * (capHeight * scale + 0.015)
      - capHeight * scale + 0.006, rest.z + removal * 0.19);

    const delivered = smoothstep(elapsed, 0.38, 0.82);
    if (milkVolume) {
      milkVolume.scale.y = 1 - delivered * 0.32;
      milkVolume.position.y = 0.011 * (1 - milkVolume.scale.y);
    }
    pool.visible = delivered > 0;
    pool.position.set(target.x, target.y - 0.05 + delivered * 0.038, target.z);
    const poolWidth = Math.sqrt(delivered);
    pool.scale.set(0.48 * poolWidth, 0.052, 0.455 * poolWidth);

    stream.visible = elapsed > 0.29 && elapsed < 0.83;
    if (stream.visible) {
      const front = smoothstep(elapsed, 0.29, 0.39);
      const tail = smoothstep(elapsed, 0.755, 0.83);
      const height = Math.max(0.02, source.y - target.y);
      for (let ring = 0; ring <= segments; ring++) {
        const fraction = ring / segments;
        const t = lerp(tail, front, fraction);
        const y = source.y - height * t ** 1.45;
        const x = lerp(source.x, target.x, t) + 0.11 * Math.sin(Math.PI * t);
        const z = lerp(source.z, target.z, t);
        const taper = lerp(0.028, 0.016, t);
        const pulse = 1 + 0.14 * Math.sin(43 * t - elapsed * 92);
        for (let side = 0; side < sides; side++) {
          const angle = side * Math.PI * 2 / sides;
          const radius = taper * pulse;
          vertices.setXYZ(ring * sides + side, x + radius * Math.cos(angle), y, z + radius * Math.sin(angle));
        }
      }
      vertices.needsUpdate = true;
      stream.geometry.computeVertexNormals();
    }

    ripple.visible = elapsed > 0.38 && elapsed < 0.87;
    if (ripple.visible) {
      const wave = ((elapsed - 0.38) * 7) % 1;
      const radius = Math.min(0.43 * poolWidth, lerp(0.035, 0.35, wave));
      ripple.scale.set(radius, radius, 1);
      ripple.position.set(target.x, pool.position.y + 0.053, target.z);
      ripple.material.opacity = 0.25 * (1 - wave) * (1 - smoothstep(elapsed, 0.77, 0.87));
    }
    droplets.visible = elapsed > 0.39 && elapsed < 0.81;
    if (droplets.visible) {
      for (let index = 0; index < droplets.count; index++) {
        const angle = index * 2.3999;
        const arc = (elapsed * 6 + index * 0.31) % 1;
        const spread = 0.044 + arc * (0.087 + index * 0.009);
        droplet.position.set(target.x + Math.cos(angle) * spread,
          target.y + 0.018 + Math.sin(arc * Math.PI) * (0.025 + 0.008 * (index % 4)),
          target.z + Math.sin(angle) * spread);
        droplet.scale.setScalar((0.004 + 0.0015 * (index % 3)) * (1 - arc * 0.4));
        droplet.updateMatrix();
        droplets.setMatrixAt(index, droplet.matrix);
      }
      droplets.instanceMatrix.needsUpdate = true;
    }
  };
}
