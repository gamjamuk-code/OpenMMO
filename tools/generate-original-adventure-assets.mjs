import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import * as THREE from '../client/node_modules/three/build/three.module.js'
import { GLTFExporter } from '../client/node_modules/three/examples/jsm/exporters/GLTFExporter.js'

if (!globalThis.FileReader) {
  globalThis.FileReader = class {
    result = null
    onloadend = null

    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((result) => {
        this.result = result
        this.onloadend?.()
      })
    }

    readAsDataURL(blob) {
      blob.arrayBuffer().then((result) => {
        this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`
        this.onloadend?.()
      })
    }
  }
}

const root = resolve(import.meta.dirname, '..')
const output = (relativePath) => resolve(root, 'client', 'public', relativePath)

function material(color, roughness = 0.8) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.05 })
}

function mesh(geometry, mat, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const value = new THREE.Mesh(geometry, mat)
  value.position.set(...position)
  value.rotation.set(...rotation)
  value.castShadow = true
  value.receiveShadow = true
  return value
}

function pivot(name, position, parent) {
  const node = new THREE.Group()
  node.name = name
  node.position.set(...position)
  parent.add(node)
  return node
}

function addHeroMesh(rootNode) {
  const navy = material(0x254f85)
  const steel = material(0xbcc9d6, 0.4)
  const leather = material(0x57351f)
  const skin = material(0xe7ad7d)
  const hair = material(0x38251e)
  const boot = material(0x1a263a)
  const hips = pivot('Hips', [0, 0.98, 0], rootNode)
  const spine = pivot('Spine', [0, 0.43, 0], hips)
  const head = pivot('Head', [0, 0.58, 0], spine)
  const leftArm = pivot('LeftArm', [-0.37, 0.42, 0], spine)
  const rightArm = pivot('RightArm', [0.37, 0.42, 0], spine)
  const leftLeg = pivot('LeftLeg', [-0.2, -0.28, 0], hips)
  const rightLeg = pivot('RightLeg', [0.2, -0.28, 0], hips)
  const rightHand = pivot('RightHand', [0, -0.47, 0], rightArm)

  hips.add(mesh(new THREE.BoxGeometry(0.58, 0.38, 0.36), navy))
  spine.add(mesh(new THREE.CylinderGeometry(0.39, 0.31, 0.7, 6), navy, [0, 0.24, 0]))
  spine.add(mesh(new THREE.BoxGeometry(0.64, 0.55, 0.08), steel, [0, 0.28, 0.2]))
  head.add(mesh(new THREE.IcosahedronGeometry(0.29, 1), skin, [0, 0.3, 0]))
  head.add(mesh(new THREE.ConeGeometry(0.31, 0.18, 5), hair, [0, 0.54, 0]))
  for (const arm of [leftArm, rightArm]) {
    arm.add(mesh(new THREE.BoxGeometry(0.2, 0.64, 0.22), navy, [0, -0.3, 0]))
    arm.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), skin, [0, -0.67, 0]))
  }
  for (const leg of [leftLeg, rightLeg]) {
    leg.add(mesh(new THREE.BoxGeometry(0.24, 0.74, 0.26), navy, [0, -0.37, 0]))
    leg.add(mesh(new THREE.BoxGeometry(0.26, 0.16, 0.42), boot, [0, -0.77, 0.08]))
  }
  rightHand.add(mesh(new THREE.BoxGeometry(0.08, 0.92, 0.08), steel, [0, -0.5, 0], [0, 0, -0.18]))
  rightHand.add(mesh(new THREE.BoxGeometry(0.42, 0.08, 0.12), leather, [0, -0.15, 0], [0, 0, -0.18]))
}

function addSlimeMesh(rootNode) {
  const body = material(0x67c65d)
  const belly = material(0xa8e27d)
  const eye = material(0x1e2533, 0.3)
  const crown = material(0xf1c34e, 0.35)
  const hips = pivot('SlimeRoot', [0, 0.52, 0], rootNode)
  const head = pivot('SlimeHead', [0, 0.2, 0], hips)
  const leftArm = pivot('SlimeLeftArm', [-0.48, 0.05, 0], hips)
  const rightArm = pivot('SlimeRightArm', [0.48, 0.05, 0], hips)
  hips.add(mesh(new THREE.SphereGeometry(0.62, 12, 8), body))
  hips.add(mesh(new THREE.SphereGeometry(0.45, 10, 6), belly, [0, -0.06, 0.34]))
  head.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), eye, [-0.19, 0.07, 0.55]))
  head.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), eye, [0.19, 0.07, 0.55]))
  head.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 5), crown, [0, 0.56, 0]))
  leftArm.add(mesh(new THREE.CapsuleGeometry(0.1, 0.34, 4, 6), body, [0, -0.18, 0], [0, 0, -0.4]))
  rightArm.add(mesh(new THREE.CapsuleGeometry(0.1, 0.34, 4, 6), body, [0, -0.18, 0], [0, 0, 0.4]))
}

function quaternionTrack(node, times, angles) {
  const values = []
  for (const angle of angles) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...angle))
    values.push(q.x, q.y, q.z, q.w)
  }
  return new THREE.QuaternionKeyframeTrack(`${node}.quaternion`, times, values)
}

function vectorTrack(node, times, values) {
  return new THREE.VectorKeyframeTrack(`${node}.position`, times, values.flat())
}

function heroClips() {
  const idle = (name, sway) => new THREE.AnimationClip(name, 1.6, [
    vectorTrack('Hips', [0, 0.8, 1.6], [[0, 0.98, 0], [0, 1.015, 0], [0, 0.98, 0]]),
    quaternionTrack('Spine', [0, 0.8, 1.6], [[0, 0, -sway], [0, 0, sway], [0, 0, -sway]]),
  ])
  const locomotion = (name, speed) => new THREE.AnimationClip(name, 0.72 / speed, [
    quaternionTrack('LeftArm', [0, 0.18 / speed, 0.36 / speed, 0.54 / speed, 0.72 / speed], [[0.65, 0, 0], [-0.65, 0, 0], [0.65, 0, 0], [-0.65, 0, 0], [0.65, 0, 0]]),
    quaternionTrack('RightArm', [0, 0.18 / speed, 0.36 / speed, 0.54 / speed, 0.72 / speed], [[-0.65, 0, 0], [0.65, 0, 0], [-0.65, 0, 0], [0.65, 0, 0], [-0.65, 0, 0]]),
    quaternionTrack('LeftLeg', [0, 0.18 / speed, 0.36 / speed, 0.54 / speed, 0.72 / speed], [[-0.55, 0, 0], [0.55, 0, 0], [-0.55, 0, 0], [0.55, 0, 0], [-0.55, 0, 0]]),
    quaternionTrack('RightLeg', [0, 0.18 / speed, 0.36 / speed, 0.54 / speed, 0.72 / speed], [[0.55, 0, 0], [-0.55, 0, 0], [0.55, 0, 0], [-0.55, 0, 0], [0.55, 0, 0]]),
  ])
  const attack = (name, direction) => new THREE.AnimationClip(name, 0.72, [
    quaternionTrack('Spine', [0, 0.24, 0.5, 0.72], [[0, 0, 0], [0, -0.32 * direction, 0], [0, 0.5 * direction, 0], [0, 0, 0]]),
    quaternionTrack('RightArm', [0, 0.24, 0.5, 0.72], [[0.1, 0, 0], [-1.9, -0.2 * direction, 0.4 * direction], [0.8, 0.1 * direction, -0.7 * direction], [0.1, 0, 0]]),
  ])
  const clips = [idle('idle1', 0.02), idle('idle2', 0.04), idle('idle3', -0.03), idle('idle4', 0.05), idle('idle5', -0.05), locomotion('walk', 0.72), locomotion('jog', 1), locomotion('run', 1.35)]
  clips.push(new THREE.AnimationClip('jump', 0.65, [vectorTrack('Hips', [0, 0.28, 0.65], [[0, 0.98, 0], [0, 1.5, 0], [0, 0.98, 0]])]))
  for (const [name, direction] of [['slash1', 1], ['slash2', -1], ['slash3', 1], ['slash4', -1], ['slash5', 1], ['attack1', 1], ['attack2', -1], ['attack3', 1], ['attack4', -1]]) clips.push(attack(name, direction))
  clips.push(new THREE.AnimationClip('dying', 1.1, [quaternionTrack('Hips', [0, 0.55, 1.1], [[0, 0, 0], [0, 0, -0.65], [0, 0, -1.45]])]))
  return clips
}

function slimeClips() {
  const bounce = (name, height, duration) => new THREE.AnimationClip(name, duration, [vectorTrack('SlimeRoot', [0, duration / 2, duration], [[0, 0.52, 0], [0, 0.52 + height, 0], [0, 0.52, 0]])])
  return [
    bounce('Sword_Idle_Rig', 0.04, 1.2),
    bounce('Walk_Loop_Rig', 0.16, 0.75),
    bounce('Jog_Fwd_Loop_Rig', 0.24, 0.5),
    new THREE.AnimationClip('Sword_Attack_Rig', 0.6, [quaternionTrack('SlimeRightArm', [0, 0.22, 0.42, 0.6], [[0, 0, 0], [-1.5, 0, 0.45], [0.7, 0, -0.6], [0, 0, 0]])]),
    new THREE.AnimationClip('Hit_Chest_Rig', 0.42, [vectorTrack('SlimeRoot', [0, 0.16, 0.42], [[0, 0.52, 0], [0, 0.4, -0.12], [0, 0.52, 0]])]),
    new THREE.AnimationClip('Death01_Rig', 0.9, [vectorTrack('SlimeRoot', [0, 0.5, 0.9], [[0, 0.52, 0], [0, 0.22, 0], [0, 0.14, 0]])]),
  ]
}

async function exportGlb(scene, animations, relativePath) {
  scene.updateMatrixWorld(true)
  const result = await new GLTFExporter().parseAsync(scene, { binary: true, animations })
  const filePath = output(relativePath)
  await mkdir(dirname(filePath), { recursive: true })
  await writeFile(filePath, Buffer.from(result))
  console.log(`${relativePath} (${result.byteLength} bytes)`)
}

const hero = new THREE.Scene()
hero.name = 'OriginalAdventureKnight'
hero.userData.originalAdventureRig = true
addHeroMesh(pivot('AdventureKnightRoot', [0, 0, 0], hero))

const slime = new THREE.Scene()
slime.name = 'OriginalAdventureSlime'
slime.userData.originalAdventureMonster = true
addSlimeMesh(pivot('AdventureSlimeRoot', [0, 0, 0], slime))

await exportGlb(hero, heroClips(), 'models/characters/knight.glb')
await exportGlb(slime, slimeClips(), 'models/monsters/goblin.glb')
