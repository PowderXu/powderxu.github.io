import * as THREE from "./vendor/three.module.min.js";
import { roundedBox, glowTexture } from "./scene-parts.js";
import { studyScores } from "./study-scene.js";

const stations = {
  platform: { x: -3.82, z: 0, color: 0x8ae4c5, build: dashboard },
  research: { x: 0, z: -3.78, color: 0xbfa2ff, build: documents },
  routing: { x: 3.65, z: 0, color: 0x95c4ff, build: router },
  workers: { x: 0, z: 3.55, color: 0xd5fa79, build: workers },
};

// Directions are relative to Z-Agent. A call and its reply share a single step.
const stepSeconds = 5;
const steps = [
  {
    node: "platform",
    action: "Plan study",
    receive: "Target + budget",
    caption: "“Can we improve this prediction?” Z-Agent checks the data and finds blanks.",
  },
  {
    node: "research",
    action: "Find evidence",
    send: "Define blanks",
    receive: "Project guide",
    caption: "Z-Agent asks what a blank means. Search returns the project guide.",
  },
  {
    node: "routing",
    action: "Route task",
    send: "Summarize guide",
    receive: "9B · “Unrecorded”",
    caption: "The router picks Qwen 9B to read one guide. Blanks mean “unrecorded.”",
  },
  {
    node: "workers",
    action: "Split trials",
    send: "A · Fit / B · Test",
    receive: "B finds a signal",
    caption: "A fits a baseline while B tests whether missing values help predict the target.",
  },
  {
    node: "workers",
    action: "Retest idea",
    retest: true,
    send: "A vs. A + B’s flag",
    receive: `MAE ${studyScores.baseline.toFixed(1)} → ${studyScores.candidate.toFixed(1)}`,
    caption: "Z-Agent retests A’s model with and without B’s missing-value flag on the same rows.",
  },
  {
    node: "platform",
    action: "Select model",
    send: "Study report",
    caption: studyScores.improved
      ? "The flag lowers error. Z-Agent sends the winning model’s scores and predictions."
      : "The flag adds no benefit. Z-Agent keeps the baseline and returns its predictions.",
  },
];

const lime = 0xcafa65;
const graphite = surface(0x202927);
const slate = surface(0x404d4c);
const dark = surface(0x0b1011);
const silver = surface(0x99aeac);
const glowMap = glowTexture();

function surface(color) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.38 });
}

function luminous(color) {
  return new THREE.MeshBasicMaterial({ color });
}

function box(parent, material, size, position, bevel = 0) {
  const geometry = bevel ? roundedBox(...size, bevel) : new THREE.BoxGeometry(...size);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function halo(parent, color, diameter, opacity) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowMap, color, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  sprite.scale.setScalar(diameter);
  parent.add(sprite);
  return sprite;
}

function pedestal(scene, x, z, size, tint) {
  const stand = new THREE.Group();
  stand.position.set(x, 0, z);
  scene.add(stand);
  const trim = luminous(tint);
  box(stand, dark, [size, 0.16, size], [0, -0.12, 0], 0.07);
  box(stand, trim, [size - 0.09, 0.034, size - 0.09], [0, -0.035, 0], 0.016);
  box(stand, graphite, [size, 0.215, size], [0, 0.085, 0], 0.07);
  box(stand, slate, [size - 0.12, 0.033, size - 0.12], [0, 0.2, 0], 0.015);
  box(stand, dark, [size - 0.16, 0.042, size - 0.16], [0, 0.21, 0], 0.02);

  for (const side of [0, Math.PI / 2]) {
    const panel = new THREE.Group();
    panel.rotation.y = side;
    stand.add(panel);
    for (let i = 0; i < 8; i++) {
      box(panel, dark, [0.037, 0.08, 0.018], [-size / 2 + 0.2 + i * 0.068, 0.09, size / 2]);
    }
    box(panel, trim, [0.19, 0.028, 0.012], [size / 2 - 0.26, 0.09, size / 2]);
  }
  const glow = halo(stand, tint, size * 1.75, 0.2);
  glow.position.y = 0.14;
  return { stand, glow };
}

// A lattice of small cells on a single instanced draw call.
function coordinator(scene) {
  const { stand } = pedestal(scene, 0, 0, 2.14, lime);
  box(stand, graphite, [1.74, 0.14, 1.74], [0, 0.3, 0], 0.05);
  box(stand, luminous(lime), [1.58, 0.044, 1.58], [0, 0.38, 0], 0.02);
  box(stand, dark, [1.53, 0.06, 1.53], [0, 0.405, 0], 0.025);
  const cells = new THREE.InstancedMesh(
    roundedBox(0.176, 0.176, 0.176, 0.018),
    new THREE.MeshStandardMaterial({ roughness: 0.24, metalness: 0.12 }), 7 ** 3,
  );
  const transform = new THREE.Matrix4();
  const shade = new THREE.Color();
  let i = 0;
  for (let x = -3; x <= 3; x++) {
    for (let y = -3; y <= 3; y++) {
      for (let z = -3; z <= 3; z++) {
        const noise = Math.sin(x * 19 + y * 3 + z * 47) ** 2;
        const light = y + noise * 3;
        shade.setHex(light > 4 ? 0xe6ff9c : light > 1 ? 0xb6f248 : light > -1 ? 0x74b942 : 0x305d35);
        cells.setColorAt(i, shade);
        cells.setMatrixAt(i++, transform.makeTranslation(x * 0.199, y * 0.199, z * 0.199));
      }
    }
  }
  stand.add(cells);
  halo(cells, lime, 3.9, 0.27);
  const light = new THREE.PointLight(lime, 4.1, 3.4);
  light.position.y = 0.76;
  stand.add(light);
  return { cells, light };
}

function dashboard(parent, tint) {
  const screen = new THREE.Group();
  screen.rotation.y = 0.27;
  parent.add(screen);
  box(screen, slate, [0.68, 0.08, 0.36], [0, 0.29, 0], 0.03);
  box(screen, silver, [0.19, 0.35, 0.1], [0, 0.42, 0]);
  box(screen, silver, [1.35, 0.92, 0.12], [0, 0.87, 0], 0.05);
  box(screen, dark, [1.29, 0.86, 0.03], [0, 0.87, 0.055]);
  const ink = luminous(tint);
  box(screen, ink, [0.32, 0.045, 0.02], [-0.37, 1.18, 0.08]);
  for (let i = 0; i < 5; i++) {
    box(screen, slate, [1.07, 0.016, 0.01], [0, 0.56 + i * 0.116, 0.075]);
  }
  const dataset = new THREE.Group();
  screen.add(dataset);
  [0.15, 0.32, 0.23, 0.38, 0.28, 0.48, 0.55].forEach((h, i) => {
    box(dataset, ink, [0.085, h, 0.022], [-0.47 + i * 0.155, 0.56 + h / 2, 0.09]);
  });
  box(screen, slate, [0.92, 0.045, 0.23], [0, 0.275, 0.45], 0.02);

  const report = new THREE.Group();
  screen.add(report);
  const { baseline, candidate } = studyScores;
  [baseline, candidate].forEach((score, i) => {
    const length = 0.92 * score / Math.max(baseline, candidate, 1);
    box(report, i ? luminous(lime) : silver, [length, 0.13, 0.025],
      [length / 2 - 0.48, 0.95 - i * 0.23, 0.1]);
  });
  return (step, progress) => {
    report.visible = Boolean(step?.send) && progress > 0.68;
    dataset.visible = !report.visible;
  };
}

function documents(parent, tint) {
  const paper = surface(tint);
  const sheets = [];
  const ink = luminous(0x3e325c);
  for (let i = 0; i < 3; i++) {
    const doc = new THREE.Group();
    doc.position.set(0.15 - i * 0.15, 0.77 + (2 - i) * 0.07, i * 0.26 - 0.27);
    doc.rotation.set(-0.16, -0.15, 0);
    parent.add(doc);
    sheets.push(doc);
    box(doc, paper, [0.85, 1.03, 0.07], [0, 0, 0], 0.025);
    box(doc, ink, [0.28, 0.11, 0.01], [-0.14, 0.3, 0.04]);
    for (let j = 0; j < 5; j++) {
      box(doc, ink, [j === 4 ? 0.38 : 0.57, 0.036, 0.01], [j === 4 ? -0.09 : 0, 0.113 - j * 0.1, 0.04]);
    }
  }
  return (step, progress) => {
    const found = step ? THREE.MathUtils.smoothstep(progress, 0.25, 0.5) : 0;
    sheets[2].position.y = 0.77 + 0.38 * found;
  };
}

function workers(parent, tint) {
  const bars = [];
  for (const x of [-0.34, 0.34]) {
    const led = luminous(x > 0 ? 0xc0adff : tint);
    for (let i = 0; i < 3; i++) {
      const y = 0.38 + i * 0.29;
      box(parent, slate, [0.58, 0.25, 0.91], [x, y, 0], 0.04);
      box(parent, dark, [0.51, 0.17, 0.025], [x, y, 0.45]);
      box(parent, led, [0.24, 0.044, 0.028], [x - 0.07, y, 0.46]);
      box(parent, led, [0.044, 0.044, 0.028], [x + 0.16, y, 0.46]);
    }
    for (let i = 0; i < 6; i++)
      box(parent, dark, [0.35, 0.018, 0.06], [x, 1.088, i * 0.105 - 0.26]);
    const bar = box(parent, led, [0.22, 1, 0.22], [x, 1.12, 0], 0.02);
    bar.geometry.translate(0, 0.5, 0);
    bars.push(bar);
  }
  return (step, progress) => {
    const growth = step?.retest ? THREE.MathUtils.smoothstep(progress, 0.32, 0.56) : 0;
    const { baseline, candidate } = studyScores;
    const scale = 0.54 * growth / Math.max(baseline, candidate, 1);
    bars[0].scale.y = baseline * scale;
    bars[1].scale.y = candidate * scale;
    for (const bar of bars) bar.visible = growth > 0;
  };
}

function router(parent, tint) {
  const ink = luminous(tint);
  for (const z of [-0.32, 0.32]) {
    box(parent, ink, [0.56, 0.025, 0.048], [0.06, 0.25, z]);
    box(parent, slate, [0.49, 0.17, 0.52], [0.36, 0.32, z], 0.048);
    const count = z < 0 ? 2 : 4;
    for (let i = 0; i < count; i++)
      box(parent, i === count - 1 ? ink : silver, [0.42, 0.086, 0.45], [0.36, 0.47 + i * 0.15, z], 0.03);
  }
  box(parent, ink, [0.048, 0.025, 0.68], [-0.22, 0.25, 0]);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), surface(tint));
  diamond.position.set(-0.4, 0.68, 0);
  parent.add(diamond);
  return (step, progress) => {
    const choice = step ? THREE.MathUtils.smoothstep(progress, 0.2, 0.5) : 0;
    diamond.position.set(-0.4 + 0.76 * choice, 0.68 + 0.36 * choice, -0.32 * choice);
  };
}

// Keep a visible arrowhead on each live path, including during the handoff.
function connect(scene, camera, station, offset, tint) {
  const end = new THREE.Vector3(station.x, 0, station.z);
  const direction = end.clone().normalize();
  const side = new THREE.Vector3(-direction.z, 0, direction.x);
  const start = direction.clone().multiplyScalar(1.03);
  end.addScaledVector(direction, -0.78);
  for (const point of [start, end]) {
    point.y = 0.12;
    point.addScaledVector(side, offset);
  }
  const path = new THREE.LineCurve3(start, end);
  const rail = luminous(tint);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(path, 1, 0.032, 8), rail);
  scene.add(wire);
  // Face the camera so a return arrow stays legible on the far side of the cube.
  const head = new THREE.Shape();
  head.moveTo(0.19, 0);
  head.lineTo(-0.16, 0.15);
  head.lineTo(-0.095, 0);
  head.lineTo(-0.16, -0.15);
  head.closePath();
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(head), luminous(0xf6ffe5));
  const view = direction.transformDirection(camera.matrixWorldInverse);
  const angle = Math.atan2(view.y, view.x);
  halo(arrow, tint, 0.68, 0.75);
  scene.add(arrow);
  return (active, receiving, travel) => {
    arrow.visible = active;
    rail.color.setHex(tint).multiplyScalar(active ? 1 : 0.12);
    wire.scale.y = active ? 1 : 0.65;
    if (!active) return;
    arrow.quaternion.copy(camera.quaternion);
    arrow.rotateZ(receiving ? angle + Math.PI : angle);
    const distance = 0.27 + travel * 0.46;
    path.getPoint(receiving ? 1 - distance : distance, arrow.position);
  };
}

function createHero(map) {
  const canvas = map.querySelector("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const grid = new THREE.GridHelper(11, 30, 0x4b6450, 0x425647);
  grid.position.y = -0.36;
  grid.material.transparent = true;
  grid.material.opacity = 0.25;
  scene.add(grid);
  const camera = new THREE.OrthographicCamera();
  camera.position.set(8.7, 9.8, 10);
  camera.lookAt(0, 0.44, 0);
  camera.updateMatrixWorld();
  scene.add(new THREE.HemisphereLight(0xe7f2ff, 0x799586, 1.42));
  const key = new THREE.DirectionalLight(0xfffee9, 2.12);
  key.position.set(-4, 7, 4);
  const rim = new THREE.DirectionalLight(0xcdd8ff, 2.55);
  rim.position.set(2, 3, -6);
  scene.add(key, rim);
  const core = coordinator(scene);
  // The cube floats vertically, so its projected width stays constant in world units.
  core.cells.computeBoundingBox();
  const bounds = core.cells.boundingBox.clone().applyMatrix4(camera.matrixWorldInverse);
  const coreWidth = bounds.max.x - bounds.min.x;
  const coordinatorLabel = map.querySelector(".coordinator-label");
  const decision = map.querySelector("[data-decision]");
  const nodes = Object.entries(stations).map(([id, station]) => {
    const { x, z, color, build } = station;
    const link = map.querySelector(`[data-node="${id}"]`);
    const title = link.textContent;
    const payload = document.createElement("span");
    payload.className = "payload";
    payload.setAttribute("aria-hidden", "true");
    link.append(payload);
    const { stand, glow } = pedestal(scene, x, z, 1.62, color);
    const animate = build(stand, color);
    const paths = id === "workers"
      ? [connect(scene, camera, station, 0.28, lime), connect(scene, camera, station, -0.28, 0xc0adff)]
      : [connect(scene, camera, station, 0, color)];
    return { id, stand, glow, title, link, payload, animate, paths };
  });

  const caption = map.parentElement.querySelector("figcaption");
  const route = caption.querySelector("[data-route]");
  const progressLabel = caption.querySelector("[data-progress]");
  const operation = caption.querySelector("[data-operation]");
  const overview = { title: route.textContent, text: operation.textContent };
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame;
  let inView = false;
  let start = performance.now();
  let previousStep;
  let previousDirection;

  function describe(step, index, receiving) {
    for (const { id, link, title, payload } of nodes) {
      const active = step?.node === id;
      link.classList.toggle("active", active);
      payload.textContent = active ? (receiving ? step.receive : step.send) : "";
      if (!active) continue;
      caption.style.setProperty("--signal", getComputedStyle(link).getPropertyValue("--tint"));
      route.textContent = receiving ? `${title} → Z-Agent` : `Z-Agent → ${title}`;
    }
    if (!step) {
      caption.style.removeProperty("--signal");
      route.textContent = overview.title;
    }
    decision.textContent = step?.action ?? "";
    progressLabel.textContent = step ? `Simulated · ${index + 1}/${steps.length}` : "";
    operation.textContent = step?.caption ?? overview.text;
  }

  function render(now) {
    const time = Math.max(0, now - start) / 1000;
    const index = Math.floor(time / stepSeconds) % steps.length;
    const progress = (time % stepSeconds) / stepSeconds;
    const step = motion.matches ? undefined : steps[index];
    const roundTrip = Boolean(step?.send && step.receive);
    const receiving = roundTrip ? progress >= 0.5 : Boolean(step?.receive);
    const leg = roundTrip ? (progress * 2) % 1 : progress;
    const travel = THREE.MathUtils.smoothstep(leg, 0.03, 0.8);
    if (step !== previousStep || receiving !== previousDirection) {
      describe(step, index, receiving);
      previousStep = step;
      previousDirection = receiving;
    }
    core.cells.position.y = 1.31 + (step ? Math.sin(time * 1.6) * 0.075 : 0);
    core.light.intensity = step ? 3 + 4 * (receiving ? travel : 1 - travel) : 4;
    for (const { id, paths, stand, glow, animate } of nodes) {
      const active = step?.node === id;
      for (const path of paths) path(active, receiving, travel);
      stand.position.y = active ? 0.075 : 0;
      glow.material.opacity = active ? 0.55 : 0.15;
      animate(active ? step : undefined, progress);
    }
    renderer.render(scene, camera);
    if (!motion.matches) frame = requestAnimationFrame(render);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (inView && !document.hidden && !renderer.getContext().isContextLost()) render(performance.now());
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = map;
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(3.35, 4.5 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = -camera.left;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    const scale = height / (2 * halfHeight);
    const top = new THREE.Vector3(0, 2.7, 0).project(camera);
    const labelTop = Math.max(0, (1 - top.y) * height / 2 - coordinatorLabel.offsetHeight);
    const corner = new THREE.Vector3(1.05, -0.22, 1.05).project(camera);
    const baseY = (1 - corner.y) * height / 2;
    coordinatorLabel.style.top = labelTop + "px";
    coordinatorLabel.style.setProperty("--core-width", coreWidth * scale + "px");
    coordinatorLabel.style.setProperty("--core-height", baseY - labelTop + "px");
    decision.style.top = baseY + 5 + "px";
    for (const { stand, link } of nodes) {
      const anchor = stand.position.clone().setY(-0.83).project(camera);
      link.style.left = (anchor.x + 1) * width / 2 + "px";
      link.style.top = (1 - anchor.y) * height / 2 + "px";
      link.style.setProperty("--hit", scale * 2 + "px");
    }
    refresh();
  }

  map.classList.add("rendered");
  new ResizeObserver(resize).observe(map);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) start = performance.now();
    refresh();
  }).observe(map);
  document.addEventListener("visibilitychange", refresh);
  motion.addEventListener("change", refresh);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    map.classList.remove("rendered");
    describe();
    previousStep = undefined;
    cancelAnimationFrame(frame);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    map.classList.add("rendered");
    resize();
  });
  resize();
}

const map = document.querySelector(".hero-map");
try {
  createHero(map);
} catch {
  // Component links are usable even without a WebGL context.
  map.classList.remove("rendered");
}
