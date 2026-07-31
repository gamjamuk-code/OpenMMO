import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'

/**
 * Module-level GLB cache shared across all Threlte contexts.
 * Threlte's useLoader cache is scoped to each <Canvas> — when switching
 * from character select to game scene (separate Canvas), GLBs are re-downloaded.
 * This cache persists across Canvas lifecycles.
 */
const cache = new Map<string, GLTF>()
const inflight = new Map<string, Promise<GLTF>>()
const loader = new GLTFLoader()
const warned = new Set<string>()

function placeholderMaterial(color: number) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0.05,
  })
}

function addBox(
  group: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  color: number
) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    placeholderMaterial(color)
  )
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
}

function createPlaceholderScene(url: string): THREE.Group {
  const group = new THREE.Group()
  group.name = `placeholder:${url}`
  group.userData.placeholderAsset = url

  if (url.includes('/animations/')) return group
  if (url.includes('/weapons/')) {
    addBox(group, [0.12, 1.25, 0.12], [0, 0.62, 0], 0xc9ccd3)
    addBox(group, [0.48, 0.1, 0.12], [0, 0.12, 0], 0x8b5a2b)
    return group
  }
  if (url.includes('/monsters/')) {
    addBox(group, [0.95, 1.1, 0.72], [0, 0.75, 0], 0xb5483e)
    addBox(group, [0.68, 0.62, 0.62], [0, 1.6, 0], 0xd0604f)
    addBox(group, [0.18, 0.65, 0.18], [-0.28, 0.12, 0], 0x74352f)
    addBox(group, [0.18, 0.65, 0.18], [0.28, 0.12, 0], 0x74352f)
    return group
  }
  if (url.includes('/characters/')) {
    addBox(group, [0.72, 1.05, 0.45], [0, 1.15, 0], 0x3f78b5)
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 12),
      placeholderMaterial(0xe5b98b)
    )
    head.position.set(0, 1.92, 0)
    head.castShadow = true
    group.add(head)
    addBox(group, [0.2, 0.9, 0.2], [-0.22, 0.45, 0], 0x273b62)
    addBox(group, [0.2, 0.9, 0.2], [0.22, 0.45, 0], 0x273b62)
    return group
  }

  addBox(group, [0.9, 0.9, 0.9], [0, 0.45, 0], 0x8b7b68)
  return group
}

function createPlaceholderGLTF(url: string): GLTF {
  const scene = createPlaceholderScene(url)
  return {
    scene,
    scenes: [scene],
    animations: [],
    cameras: [],
    asset: { version: '2.0', generator: 'Small Adventure placeholder' },
    parser: undefined,
    userData: { placeholderAsset: url },
  } as unknown as GLTF
}

export function loadGLB(url: string): Promise<GLTF> {
  const cached = cache.get(url)
  if (cached) return Promise.resolve(cached)

  const existing = inflight.get(url)
  if (existing) return existing

  const promise = loader
    .loadAsync(url)
    .then((gltf) => {
      cache.set(url, gltf)
      inflight.delete(url)
      return gltf
    })
    .catch((err) => {
      inflight.delete(url)
      if (!warned.has(url)) {
        warned.add(url)
        console.warn(`Using procedural placeholder for ${url}`, err)
      }
      const gltf = createPlaceholderGLTF(url)
      cache.set(url, gltf)
      return gltf
    })
  inflight.set(url, promise)
  return promise
}
