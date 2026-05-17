import * as THREE from "three";
import "./styles.css";

const canvas = document.querySelector("#world");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x071014, 0.035);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(0, 1.1, 11.6);

const clock = new THREE.Clock();
const pointer = new THREE.Vector2();
const state = {
  mode: "ocean",
  fold: 0.64,
  strike: 0.42,
  orbit: true,
};

const palettes = {
  forest: {
    sky: 0x172b24,
    core: 0x5ef0c4,
    secondary: 0x80b266,
    accent: 0xf0d27b,
    fog: 0x101b18,
  },
  desert: {
    sky: 0x342512,
    core: 0xffc36d,
    secondary: 0xee7f4f,
    accent: 0x82efe5,
    fog: 0x1d120b,
  },
  ocean: {
    sky: 0x0b2940,
    core: 0x70e7ff,
    secondary: 0x3b79d8,
    accent: 0xf7f6dc,
    fog: 0x071923,
  },
  stars: {
    sky: 0x0c1026,
    core: 0xcbb7ff,
    secondary: 0x5ee8ff,
    accent: 0xffe28c,
    fog: 0x060812,
  },
};

const world = new THREE.Group();
const shards = new THREE.Group();
const attacks = new THREE.Group();
scene.add(world, shards, attacks);

const ambient = new THREE.HemisphereLight(0xcfefff, 0x12100d, 1.7);
scene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xbffcff, 3.2);
keyLight.position.set(-5, 6, 5);
scene.add(keyLight);

const rimLight = new THREE.PointLight(0x70e7ff, 8, 26, 1.6);
rimLight.position.set(4.3, 1.2, 4.8);
scene.add(rimLight);

const innerLight = new THREE.PointLight(0x70fff0, 6, 18, 1.2);
scene.add(innerLight);

function makeWorldTexture(mode) {
  const size = 512;
  const textureCanvas = document.createElement("canvas");
  textureCanvas.width = size;
  textureCanvas.height = size;
  const ctx = textureCanvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, size, size);

  if (mode === "forest") {
    grad.addColorStop(0, "#10261c");
    grad.addColorStop(0.46, "#3e875a");
    grad.addColorStop(1, "#b6c778");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 130; i += 1) {
      const x = Math.random() * size;
      const h = 38 + Math.random() * 130;
      ctx.strokeStyle = `rgba(${30 + Math.random() * 70}, ${90 + Math.random() * 110}, ${55 + Math.random() * 50}, .55)`;
      ctx.lineWidth = 2 + Math.random() * 4;
      ctx.beginPath();
      ctx.moveTo(x, size);
      ctx.lineTo(x + (Math.random() - 0.5) * 34, size - h);
      ctx.stroke();
    }
  } else if (mode === "desert") {
    grad.addColorStop(0, "#4d2714");
    grad.addColorStop(0.52, "#dc8a43");
    grad.addColorStop(1, "#f6d882");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let y = 68; y < size; y += 34) {
      ctx.strokeStyle = "rgba(255, 231, 158, .34)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x < size; x += 18) {
        ctx.lineTo(x, y + Math.sin(x * 0.025 + y) * 16);
      }
      ctx.stroke();
    }
  } else if (mode === "ocean") {
    grad.addColorStop(0, "#061a2a");
    grad.addColorStop(0.48, "#147aa6");
    grad.addColorStop(1, "#b9f6ef");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let y = 22; y < size; y += 30) {
      ctx.strokeStyle = "rgba(223, 255, 253, .45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < size; x += 16) {
        ctx.lineTo(x, y + Math.sin(x * 0.035 + y * 0.08) * 12);
      }
      ctx.stroke();
    }
  } else {
    grad.addColorStop(0, "#030610");
    grad.addColorStop(0.5, "#22225d");
    grad.addColorStop(1, "#6fcef2");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 340; i += 1) {
      const radius = Math.random() * 1.9 + 0.35;
      ctx.fillStyle = `rgba(255, 255, ${190 + Math.random() * 65}, ${0.38 + Math.random() * 0.62})`;
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

const textures = {
  forest: makeWorldTexture("forest"),
  desert: makeWorldTexture("desert"),
  ocean: makeWorldTexture("ocean"),
  stars: makeWorldTexture("stars"),
};

const crystalMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x95fff4,
  map: textures.forest,
  roughness: 0.18,
  metalness: 0.03,
  transmission: 0.5,
  thickness: 1.9,
  transparent: true,
  opacity: 0.52,
  ior: 1.8,
  clearcoat: 1,
  clearcoatRoughness: 0.08,
  emissive: 0x0a5e66,
  emissiveIntensity: 0.22,
  flatShading: true,
});

const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(3.35, 2), crystalMaterial);
crystal.rotation.set(-0.2, 0.38, 0.12);
world.add(crystal);

const edgeMaterial = new THREE.LineBasicMaterial({
  color: 0xdffef8,
  transparent: true,
  opacity: 0.22,
});
const edges = new THREE.LineSegments(new THREE.EdgesGeometry(crystal.geometry, 18), edgeMaterial);
world.add(edges);

const haloMaterial = new THREE.MeshBasicMaterial({
  color: 0x77fff1,
  transparent: true,
  opacity: 0.08,
  side: THREE.BackSide,
  depthWrite: false,
});
const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(3.72, 2), haloMaterial);
world.add(halo);

const paneGeometry = new THREE.PlaneGeometry(0.56, 0.86, 1, 1);
const paneMaterials = Array.from({ length: 108 }, (_, i) => {
  const modes = ["forest", "desert", "ocean", "stars"];
  const mode = modes[i % modes.length];
  return new THREE.MeshPhysicalMaterial({
    color: palettes[mode].core,
    map: textures[mode],
    transparent: true,
    opacity: 0.34,
    roughness: 0.25,
    metalness: 0,
    side: THREE.DoubleSide,
    emissive: palettes[mode].secondary,
    emissiveIntensity: 0.18,
    depthWrite: false,
  });
});

const paneData = [];
for (let i = 0; i < 108; i += 1) {
  const phi = Math.acos(1 - 2 * ((i + 0.5) / 108));
  const theta = i * Math.PI * (3 - Math.sqrt(5));
  const radius = 4.4 + ((i % 9) * 0.095);
  const normal = new THREE.Vector3(
    Math.cos(theta) * Math.sin(phi),
    Math.sin(theta) * Math.sin(phi),
    Math.cos(phi),
  );
  const mesh = new THREE.Mesh(paneGeometry, paneMaterials[i]);
  mesh.position.copy(normal).multiplyScalar(radius);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  mesh.rotateZ((i % 12) * 0.42);
  mesh.scale.setScalar(0.78 + (i % 7) * 0.055);
  mesh.userData = {
    base: mesh.position.clone(),
    normal,
    phase: i * 0.39,
    spin: (i % 2 ? 1 : -1) * (0.2 + (i % 5) * 0.03),
  };
  paneData.push(mesh);
  world.add(mesh);
}

const shardGeometry = new THREE.ConeGeometry(0.18, 1.2, 3, 1);
const shardMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xb9fff4,
  roughness: 0.16,
  metalness: 0.05,
  transparent: true,
  opacity: 0.32,
  transmission: 0.42,
  side: THREE.DoubleSide,
  emissive: 0x0b787c,
  emissiveIntensity: 0.2,
});

for (let i = 0; i < 42; i += 1) {
  const shard = new THREE.Mesh(shardGeometry, shardMaterial);
  const angle = i * 0.87;
  const radius = 5.2 + Math.random() * 4.6;
  shard.position.set(
    Math.cos(angle) * radius,
    (Math.random() - 0.5) * 5.8,
    Math.sin(angle) * radius * 0.42,
  );
  shard.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
  shard.scale.setScalar(0.5 + Math.random() * 1.5);
  shard.userData = { phase: Math.random() * 10, speed: 0.2 + Math.random() * 0.5 };
  shards.add(shard);
}

const attackMaterial = new THREE.LineBasicMaterial({
  color: 0xfff1a8,
  transparent: true,
  opacity: 0.68,
});
const attackLines = [];
for (let i = 0; i < 32; i += 1) {
  const geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, 0),
  ]);
  const line = new THREE.Line(geometry, attackMaterial.clone());
  line.userData = {
    angle: Math.random() * Math.PI * 2,
    phase: Math.random() * 8,
    height: (Math.random() - 0.5) * 4.6,
  };
  attackLines.push(line);
  attacks.add(line);
}

const starMaterial = new THREE.PointsMaterial({
  color: 0xdafbf5,
  size: 0.035,
  transparent: true,
  opacity: 0.58,
});
const starPositions = new Float32Array(900 * 3);
for (let i = 0; i < starPositions.length; i += 3) {
  const r = 18 + Math.random() * 34;
  const a = Math.random() * Math.PI * 2;
  const h = (Math.random() - 0.5) * 20;
  starPositions[i] = Math.cos(a) * r;
  starPositions[i + 1] = h;
  starPositions[i + 2] = Math.sin(a) * r;
}
const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(starPositions, 3)), starMaterial);
scene.add(stars);

function applyMode(mode) {
  state.mode = mode;
  const palette = palettes[mode];
  crystalMaterial.map = textures[mode];
  crystalMaterial.color.setHex(palette.core);
  crystalMaterial.emissive.setHex(palette.secondary);
  haloMaterial.color.setHex(palette.core);
  rimLight.color.setHex(palette.core);
  innerLight.color.setHex(palette.core);
  scene.fog.color.setHex(palette.fog);
  renderer.setClearColor(palette.sky, 1);
  document.querySelectorAll(".mode").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.position.z = width < 820 ? 13.6 : 11.6;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
window.addEventListener("pointermove", (event) => {
  pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
  pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
});

document.querySelectorAll(".mode").forEach((button) => {
  button.addEventListener("click", () => applyMode(button.dataset.mode));
});

document.querySelector("#fold").addEventListener("input", (event) => {
  state.fold = Number(event.currentTarget.value);
});

document.querySelector("#strike").addEventListener("input", (event) => {
  state.strike = Number(event.currentTarget.value);
});

document.querySelector("#orbit").addEventListener("change", (event) => {
  state.orbit = event.currentTarget.checked;
});

function animate() {
  const t = clock.getElapsedTime();
  const palette = palettes[state.mode];
  const pulse = 0.5 + Math.sin(t * 1.65) * 0.5;

  world.rotation.y += state.orbit ? 0.0028 : 0.0006;
  world.rotation.x = THREE.MathUtils.lerp(world.rotation.x, pointer.y * 0.11 - 0.08, 0.04);
  world.rotation.z = THREE.MathUtils.lerp(world.rotation.z, pointer.x * -0.08, 0.035);

  crystal.rotation.y += 0.0018;
  crystal.rotation.x += 0.0008;
  edges.rotation.copy(crystal.rotation);
  halo.rotation.copy(crystal.rotation);
  halo.scale.setScalar(1.02 + pulse * 0.028 + state.fold * 0.035);
  crystalMaterial.emissiveIntensity = 0.18 + pulse * 0.18 + state.strike * 0.28;
  edgeMaterial.opacity = 0.16 + pulse * 0.14;
  innerLight.intensity = 4.4 + pulse * 4.2 + state.strike * 5.4;
  innerLight.color.setHex(palette.core);

  paneData.forEach((mesh, index) => {
    const data = mesh.userData;
    const wave = Math.sin(t * 1.4 + data.phase);
    const foldRadius = 3.2 + state.fold * 2.2 + wave * state.fold * 0.28;
    mesh.position.copy(data.normal).multiplyScalar(foldRadius + (index % 6) * 0.05);
    mesh.position.x += Math.sin(t * 0.7 + data.phase) * state.fold * 0.18;
    mesh.position.y += Math.cos(t * 0.9 + data.phase) * state.fold * 0.15;
    mesh.rotation.z += data.spin * 0.004;
    mesh.scale.setScalar(0.64 + state.fold * 0.36 + pulse * 0.045);
    mesh.material.opacity = 0.16 + state.fold * 0.32 + Math.max(0, wave) * 0.1;
    mesh.material.emissiveIntensity = 0.12 + state.strike * 0.24 + pulse * 0.08;
  });

  shards.children.forEach((shard) => {
    const data = shard.userData;
    shard.rotation.x += 0.003 * data.speed;
    shard.rotation.y += 0.006 * data.speed;
    shard.position.y += Math.sin(t * data.speed + data.phase) * 0.003;
  });

  attackLines.forEach((line, index) => {
    const data = line.userData;
    const active = (Math.sin(t * 2.8 + data.phase) + 1) * 0.5 < state.strike;
    const r1 = 6.8 + Math.sin(t + index) * 1.4;
    const r2 = 1.2 + Math.cos(t * 0.8 + index) * 0.8;
    const angle = data.angle + t * (0.18 + state.strike * 0.42);
    const start = new THREE.Vector3(Math.cos(angle) * r1, data.height, Math.sin(angle) * r1 * 0.55);
    const end = new THREE.Vector3(Math.cos(angle + 0.8) * r2, data.height * 0.28, Math.sin(angle + 0.8) * r2);
    line.geometry.setFromPoints([start, end]);
    line.material.opacity = active ? 0.18 + state.strike * 0.7 : 0.02;
    line.material.color.setHex(index % 3 === 0 ? palette.accent : palette.core);
  });

  stars.rotation.y -= 0.0006;
  stars.material.opacity = state.mode === "stars" ? 0.86 : 0.45;

  camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.55, 0.03);
  camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.1 - pointer.y * 0.36, 0.03);
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

resize();
applyMode("ocean");
animate();
