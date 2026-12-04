import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const palette = { skin: 0xd9a079, mint: 0x78bca8, navy: 0x233f4b, sleeve: 0xe8ede4, mitt: 0x638e9d };
const inverse = new THREE.Matrix4();

function part(parent, dimensions, colour, radius = .02, segments = 1) {
  const object = new THREE.Mesh(new RoundedBoxGeometry(...dimensions, segments, radius),
    new THREE.MeshStandardMaterial({ color: colour, roughness: .8, flatShading: true }));
  parent.add(object);
  return object;
}

// Rigid weights retain the authored finger shapes while the whole hand renders once.
function bindParts(hand, root) {
  hand.updateWorldMatrix(true, true);
  inverse.copy(hand.matrixWorld).invert();
  const bones = [], parts = [];
  root.traverse((object) => {
    if (object.isBone) bones.push(object);
    if (object.isMesh) parts.push(object);
  });
  const geometries = parts.map((object) => {
    const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
    for (const name of Object.keys(geometry.attributes))
      if (!['position', 'normal'].includes(name)) geometry.deleteAttribute(name);
    const count = geometry.attributes.position.count;
    const colours = new Float32Array(count * 3);
    const indices = new Uint16Array(count * 4);
    const weights = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      object.material.color.toArray(colours, i * 3);
      indices[i * 4] = bones.indexOf(object.parent);
      weights[i * 4] = 1;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
    geometry.clearGroups();
    return geometry;
  });
  const skin = new THREE.SkinnedMesh(mergeGeometries(geometries), new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: .8, flatShading: true,
  }));
  geometries.forEach((geometry) => geometry.dispose());
  for (const object of parts) {
    object.removeFromParent(); object.geometry.dispose(); object.material.dispose();
  }
  skin.add(root); hand.add(skin);
  skin.bind(new THREE.Skeleton(bones));
  skin.castShadow = skin.receiveShadow = true;
  skin.frustumCulled = false;
  return skin;
}

/** A project-authored low-poly hand, or a padded oven mitt, with stable tool grips. */
export function createKitchenHand(scene, { mirrored = false, mitten = false, name = 'KitchenHand' } = {}) {
  const hand = new THREE.Group(); hand.name = name; scene.add(hand);
  const root = new THREE.Bone(); hand.add(root);
  const fingers = [];
  const thumb = new THREE.Bone();
  if (mitten) {
    part(root, [.25, .135, .32], palette.mitt, .052, 2).position.z = -.035;
    thumb.position.set(-.135, -.01, .01); thumb.rotation.y = .55; root.add(thumb);
    part(thumb, [.105, .115, .16], palette.mitt, .04).position.z = -.04;
    for (let i = 0; i < 3; i++) {
      const stitch = part(root, [.19, .003, .006], 0x90b5bd, .002);
      stitch.position.set(0, .069, -.11 + i * .08); stitch.rotation.y = .25;
    }
  } else {
    part(root, [.23, .09, .25], palette.skin, .035, 2);
    for (const [index, length] of [.115, .145, .135, .105].entries()) {
      const joint = new THREE.Bone(); joint.position.set(-.083 + index * .054, 0, -.102); root.add(joint);
      part(joint, [.047, .067, length], palette.skin, .021).position.z = -length / 2;
      const tip = new THREE.Bone(); tip.position.z = -length; joint.add(tip);
      part(tip, [.043, .060, .075], palette.skin, .020).position.z = -.028;
      fingers.push([joint, tip]);
    }
    thumb.position.set(-.125, -.006, .035); thumb.rotation.y = .72; root.add(thumb);
    part(thumb, [.071, .073, .13], palette.skin, .028).position.z = -.045;
    part(root, [.16, .075, .09], palette.skin, .025).position.z = .145;
  }
  part(root, [.22, .12, .10], mitten ? palette.navy : palette.mint, .025).position.set(0, .012, .195);
  part(root, [.224, .123, .018], palette.navy, .006).position.set(0, .012, .153);
  part(root, [.24, .145, .24], palette.sleeve, .032, 2).position.set(0, .024, .36);
  const skin = bindParts(hand, root);
  if (mirrored) hand.scale.x = -1;
  const worldPosition = new THREE.Vector3(), worldRotation = new THREE.Quaternion();
  const localRotation = new THREE.Quaternion(), euler = new THREE.Euler();
  const retreat = new THREE.Vector3();
  function flex(curl) {
    for (const [joint, tip] of fingers) { joint.rotation.x = -curl * .62; tip.rotation.x = -curl; }
    thumb.rotation.x = -curl * (mitten ? .1 : .28);
  }
  return {
    group: hand,
    skin,
    pose(visible, position = [0, 0, 0], rotation = [0, 0, 0], curl = 0) {
      hand.visible = visible;
      if (!visible) return;
      hand.position.set(...position); hand.rotation.set(...rotation); flex(curl);
    },
    // Local grip coordinates belong to the tool. Hand size remains in world units.
    follow(target, grip, { visible = true, rotation = [0, 0, 0], curl = .8, reach = 1 } = {}) {
      hand.visible = visible;
      if (!visible) return;
      target.updateWorldMatrix(true, false);
      worldPosition.set(...grip); target.localToWorld(worldPosition);
      target.getWorldQuaternion(worldRotation);
      localRotation.setFromEuler(euler.set(...rotation));
      hand.quaternion.copy(worldRotation).multiply(localRotation);
      retreat.set(0, .11, .32).applyQuaternion(hand.quaternion).multiplyScalar(1 - reach);
      hand.position.copy(worldPosition).add(retreat);
      flex(curl * reach);
    },
  };
}
