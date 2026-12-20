import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildDimensions, buildMachine, framePoints, UNIT, type Dimensions } from "./build";
import type { Machine } from "./types";

export interface Stage {
  scene: THREE.Scene;
  machine: THREE.Group;
  dims: Dimensions;
  target: THREE.Vector3;
  points: (withDims: boolean) => THREE.Vector3[];
}

/** Renderer nền trong suốt, dùng chung cho khung xem trên web và lúc quay video */
export function createRenderer(canvas?: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !canvas });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  return renderer;
}

export function createEnvironment(renderer: THREE.WebGLRenderer) {
  const generator = new THREE.PMREMGenerator(renderer);
  const texture = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  generator.dispose();
  return texture;
}

/** Sân khấu: máy, đường kích thước, đèn và bóng đổ xuống sàn */
export function createStage(data: Machine, environment: THREE.Texture): Stage {
  const scene = new THREE.Scene();
  scene.environment = environment;
  scene.environmentIntensity = 0.5;
  const machine = buildMachine(data);
  const { lift, totalWidth } = machine.userData as { lift: number; totalWidth: number };
  const dims = buildDimensions(data, lift);
  scene.add(machine, dims.group);

  const reach = Math.max(totalWidth, data.size.d, data.size.h) * UNIT;
  const sun = new THREE.DirectionalLight("#ffffff", 1.65);
  sun.position.set(reach * 0.9, reach * 1.9, reach * 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -reach * 1.4, right: reach * 1.4, top: reach * 1.4, bottom: -reach * 1.4, near: 0.1, far: reach * 6 });
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(reach * 3, 48), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  return {
    scene,
    machine,
    dims,
    target: new THREE.Vector3(0, ((data.size.h + lift) / 2) * UNIT, 0),
    points: (withDims) => framePoints(data, totalWidth, lift, withDims),
  };
}
