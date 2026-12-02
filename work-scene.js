import * as THREE from "./vendor/three.module.min.js";

function finish(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.54 });
}

function block(group, surface, [width, height, depth], [x, y, z]) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    surface,
  );
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function addGpuCard(object, enamel, silver, face) {
  block(object, enamel, [1.68, 0.12, 0.78], [0, 0.29, 0]);
  block(object, face, [1.5, 0.18, 0.68], [0, 0.43, 0]);
  block(object, silver, [0.08, 0.45, 0.92], [-0.84, 0.41, 0]);
  const fanHub = new THREE.CylinderGeometry(0.087, 0.087, 0.07, 16);
  for (const x of [-0.37, 0.37]) {
    const hub = new THREE.Mesh(fanHub, silver);
    hub.position.set(x, 0.57, 0);
    object.add(hub);
    for (let i = 0; i < 7; i++) {
      const angle = (i * Math.PI * 2) / 7;
      const blade = block(
        object,
        enamel,
        [0.15, 0.045, 0.08],
        [x + 0.175 * Math.cos(angle), 0.55, 0.175 * Math.sin(angle)],
      );
      blade.rotation.y = -angle + 0.45;
    }
  }
}

export function objectFor(kind, color) {
  const object = new THREE.Group();
  const enamel = finish(color);
  const silver = finish(0xc8d4cb);
  const face = finish(0x142321);
  const baseMaterial = new THREE.MeshStandardMaterial({
    color: 0x26302e,
    emissive: color,
    emissiveIntensity: 0.07,
    roughness: 0.48,
  });
  const base = block(object, baseMaterial, [1.13, 0.17, 0.92], [0, 0.09, 0]);

  switch (kind) {
    case "table":
    case "row": {
      const rows = kind === "table" ? 3 : 1;
      const height = rows * 0.20;
      block(object, face, [0.99, height + 0.08, 0.08], [0, 0.26 + height / 2, 0]);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 3; col++) {
          const cell = row === rows - 1 ? enamel : silver;
          block(object, cell, [0.27, 0.15, 0.05], [(col - 1) * 0.31, 0.36 + row * 0.20, 0.06]);
        }
      }
      break;
    }
    case "coordinator": {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.04, 8, 32),
        enamel,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.34;
      object.add(collar);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), enamel);
      core.position.y = 0.64;
      object.add(core);
      break;
    }
    case "sandbox": {
      // The Python chamber shares its base with the data and skill mounts.
      base.scale.x = 1.4;
      for (let i = 0; i < 3; i++) {
        const disk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.09, 20), silver,
        );
        disk.position.set(0.62, 0.24 + i * 0.12, 0.19);
        object.add(disk);
        block(object, enamel, [0.2, 0.36 - i * 0.055, 0.04],
          [-0.63, 0.37 - i * 0.025, -0.11 + i * 0.09]);
      }
      block(object, face, [1.02, 0.08, 0.77], [0, 0.24, 0]);
      for (const x of [-0.47, 0.47]) {
        for (const z of [-0.32, 0.32]) {
          block(object, silver, [0.055, 0.72, 0.055], [x, 0.62, z]);
        }
        block(object, enamel, [0.07, 0.065, 0.7], [x, 0.99, 0]);
      }
      for (const z of [-0.32, 0.32])
        block(object, enamel, [1, 0.065, 0.07], [0, 0.99, z]);
      block(object, enamel, [0.66, 0.45, 0.1], [0, 0.59, -0.08]);
      for (const [y, width] of [
        [0.69, 0.4],
        [0.59, 0.27],
        [0.49, 0.34],
      ])
        block(
          object,
          face,
          [width, 0.035, 0.025],
          [-0.21 + width / 2, y, -0.015],
        );
      break;
    }
    case "gpu":
      addGpuCard(object, enamel, silver, face);
      break;
    case "terms":
      // A row of posting lists, with tabs like an index file.
      for (let i = 0; i < 4; i++) {
        const z = -0.32 + i * 0.21;
        const height = 0.64 - i * 0.07;
        block(object, enamel, [0.76, height, 0.055], [0, 0.18 + height / 2, z]);
        block(
          object,
          silver,
          [0.16, 0.08, 0.055],
          [-0.28 + i * 0.18, 0.2 + height, z],
        );
      }
      break;
    case "vectors": {
      // Embeddings illustrated as two neighborhoods in a low-dimensional space.
      const point = new THREE.IcosahedronGeometry(0.085);
      for (const [x, y, z] of [
        [-0.32, 0.48, 0.12],
        [-0.21, 0.67, 0.04],
        [-0.35, 0.72, -0.12],
        [-0.09, 0.51, 0.23],
        [0.19, 0.79, -0.14],
        [0.35, 0.7, -0.24],
        [0.3, 0.92, -0.04],
      ]) {
        const sample = new THREE.Mesh(point, x < 0 ? enamel : silver);
        sample.position.set(x, y, z);
        object.add(sample);
      }
      break;
    }
    case "screen":
      block(object, enamel, [0.94, 0.65, 0.12], [0, 0.53, -0.06]);
      block(object, face, [0.82, 0.51, 0.04], [0, 0.53, 0.015]);
      for (let i = 0; i < 3; i++) {
        block(
          object,
          silver,
          [0.53 - i * 0.09, 0.025, 0.015],
          [-0.04, 0.67 - i * 0.12, 0.04],
        );
      }
      break;
    case "document":
      block(object, enamel, [0.61, 0.7, 0.085], [0, 0.52, 0]).rotation.x =
        -0.16;
      for (let i = 0; i < 4; i++) {
        const y = 0.72 - i * 0.113;
        block(
          object,
          face,
          [0.39 - i * 0.038, 0.024, 0.018],
          [0, y, 0.055 - (y - 0.52) * 0.16],
        );
      }
      break;
    case "chip":
      block(object, enamel, [0.81, 0.34, 0.66], [0, 0.36, 0]);
      block(object, face, [0.56, 0.036, 0.42], [0, 0.553, 0]);
      block(object, enamel, [0.36, 0.026, 0.24], [0, 0.586, 0]);
      for (const z of [-0.38, 0.38]) {
        for (let i = -2; i <= 2; i++) {
          block(object, silver, [0.055, 0.035, 0.14], [i * 0.14, 0.19, z]);
        }
      }
      break;
    case "disk":
      for (let i = 0; i < 3; i++) {
        const disk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.36, 0.15, 24),
          enamel,
        );
        disk.position.y = 0.27 + i * 0.19;
        object.add(disk);
      }
      break;
    case "chart":
      for (let i = 0; i < 4; i++) {
        const height = 0.17 + i * 0.15;
        block(
          object,
          i === 3 ? silver : enamel,
          [0.15, height, 0.27],
          [-0.33 + i * 0.22, 0.18 + height / 2, 0],
        );
      }
      break;
    case "signal": {
      const warning = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.34),
        finish(0xefb27d),
      );
      warning.rotation.z = Math.PI / 4;
      warning.position.y = 0.55;
      object.add(warning);
      break;
    }
    default: {
      const rack = kind === "rack";
      for (let i = 0; i < 3; i++) {
        const y = 0.26 + i * (rack ? 0.24 : 0.16);
        block(object, enamel, [0.82, rack ? 0.19 : 0.1, 0.64], [0, y, 0]);
        for (let j = 0; j < 3; j++) {
          block(
            object,
            j === 0 ? silver : face,
            [0.07, 0.045, 0.024],
            [-0.23 + j * 0.14, y, 0.33],
          );
        }
      }
    }
  }
  // A few shapes use only one of the shared finishes.
  for (const surface of [enamel, silver, face]) {
    if (!object.children.some((mesh) => mesh.material === surface))
      surface.dispose();
  }
  return { object, base };
}

function dispose(group) {
  const geometries = new Set();
  const materials = new Set();
  group.traverse((mesh) => {
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) materials.add(mesh.material);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((surface) => surface.dispose());
}

export function createWorkStage(visual) {
  const canvas = visual.querySelector("canvas");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  const isStudy = visual.closest(".study-system") !== null;
  const depth = isStudy ? 5.6 : 3.95;
  camera.position.set(2.3, isStudy ? 14 : 9.5, 13);
  camera.lookAt(0, 0.12, 0);
  camera.updateMatrixWorld();
  scene.add(new THREE.HemisphereLight(0xf0f8ff, 0x39484f, 1.75));
  const key = new THREE.DirectionalLight(0xffedd1, 2.35);
  key.position.set(-4, 7, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9c9fc, 1.35);
  rim.position.set(3, 3, -6);
  scene.add(rim);

  const board = finish(0x293530);
  block(scene, board, [7.35, 0.18, depth], [0, -0.1, 0]);
  block(scene, finish(0x68756b), [7.28, 0.04, depth - 0.08], [0, -0.21, 0]);
  block(scene, finish(0x1c2523), [7.19, 0.12, depth - 0.15], [0, -0.29, 0]);
  const grid = new THREE.GridHelper(7.2, 22, 0x4a5c51, 0x394a40);
  grid.scale.z = (depth - 0.2) / 7.2;
  scene.add(grid);

  const projected = new THREE.Vector3();
  function resize(nodes) {
    const { clientWidth: width, clientHeight: height } = visual;
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(2, depth * 0.45, 4.1 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    nodes.forEach(({ object, label }) => {
      projected.copy(object.position).project(camera);
      const left = (projected.x / 2 + 0.5) * width;
      const inset = label.offsetWidth / 2 + 3;
      label.style.left = `${THREE.MathUtils.clamp(left, inset, width - inset)}px`;
      label.style.top = `${(0.5 - projected.y / 2) * height}px`;
    });
    renderer.render(scene, camera);
  }

  return { scene, camera, renderer, resize };
}

export function connectionCurve(start, end) {
  const from = start.clone().setY(0.25);
  const to = end.clone().setY(0.25);
  const middle = from.clone().lerp(to, 0.5).setY(0.56);
  return new THREE.QuadraticBezierCurve3(from, middle, to);
}

export function createWorkScene(panel, motion, showStep) {
  const visual = panel.querySelector(".work-visual");
  const canvas = visual.querySelector("canvas");
  const labels = visual.querySelector(".work-labels");
  const stage = createWorkStage(visual);
  const { scene, camera, renderer } = stage;
  let objects;
  let nodes = [];
  let pulses = [];
  let updateMarkers;
  let frame = 0;
  let replayTimer;
  let inView = false;
  let contextAvailable = true;
  let latest;

  function resize() {
    if (contextAvailable && objects) stage.resize(nodes);
  }

  function stopPlayback() {
    cancelAnimationFrame(frame);
    clearTimeout(replayTimer);
  }

  function replay() {
    stopPlayback();
    if (!contextAvailable || !objects || !inView || document.hidden) return;
    const start = performance.now();
    const { demo } = latest;
    const duration = demo.durationMs ?? 1800;
    const stagger = demo.pathStagger ?? 3300;
    const lastStep = demo.steps.length - 1;
    const finalStepMs = demo.finalStepMs ?? duration;
    const totalDuration = finalStepMs + lastStep * stagger;
    let activeTransfer;
    function draw(now) {
      const elapsed = now - start;
      const playing = !motion.matches && elapsed < totalDuration;
      const index = motion.matches
        ? -1
        : Math.min(Math.floor(elapsed / stagger), lastStep);
      const step = demo.steps[index];
      if (index !== activeTransfer) {
        activeTransfer = index;
        showStep(index);
        const active = index < 0 ? pulses : pulses.filter((pulse) => pulse.step === index);
        const activeNodes = new Set(step?.focus ?? active.flatMap((pulse) => pulse.stops));
        nodes.forEach(({ label }, i) =>
          label.classList.toggle("transferring", activeNodes.has(i)),
        );
        for (const pulse of pulses) {
          for (const trace of pulse.traces) trace.color.setHex(0x576a60);
        }
        for (const pulse of active)
          for (const trace of pulse.traces) trace.color.setHex(pulse.color);
      }
      if (updateMarkers) {
        const stepMs = index === lastStep ? finalStepMs : stagger;
        const progress = motion.matches ? 1 : Math.min((elapsed - index * stagger) / stepMs, 1);
        updateMarkers(step, progress);
      }
      pulses.forEach(({ pulse, path, step: routeStep }) => {
        if (!pulse) return;
        const routeTime = elapsed - routeStep * stagger;
        pulse.visible = playing && routeTime >= 0 && routeTime < duration;
        if (pulse.visible) path.getPoint(routeTime / duration, pulse.position);
      });
      nodes.forEach(({ base, object }) => {
        const reached = pulses.some(
          ({ pulse }) =>
            pulse?.visible && pulse.position.distanceTo(object.position) < 0.68,
        );
        base.material.emissiveIntensity = reached ? 0.75 : 0.07;
      });
      renderer.render(scene, camera);
      if (playing) {
        frame = requestAnimationFrame(draw);
      } else if (!motion.matches) {
        replayTimer = setTimeout(replay, demo.replayDelayMs ?? 4000);
      }
    }
    draw(start);
  }

  function show(demo, color) {
    latest = { demo, color };
    if (!contextAvailable) return;
    if (objects) {
      scene.remove(objects);
      dispose(objects);
    }
    objects = new THREE.Group();
    scene.add(objects);

    labels.replaceChildren();
    const routes = demo.steps.flatMap((item, step) =>
      item.routes.map((route) => ({ ...route, step })),
    );
    const activeNodes = new Set(routes.flatMap(({ stops }) => stops));
    nodes = demo.nodes.map(([name, kind, x, z, nodeColor = color], index) => {
      const active = activeNodes.has(index);
      const { object, base } = objectFor(kind, active ? nodeColor : 0x46534c);
      object.position.set(x, 0, z);
      objects.add(object);
      const label = document.createElement("span");
      label.dataset.kind = kind;
      if (!active) label.className = "inactive";
      label.textContent = name;
      labels.append(label);
      return { object, base, label };
    });
    updateMarkers = demo.mountMarkers?.(THREE, nodes.map((node) => node.object));
    updateMarkers?.(motion.matches ? undefined : demo.steps[0], 0);

    const pulseShape = new THREE.BoxGeometry(0.22, 0.16, 0.12);
    const segments = new Map();
    pulses = routes.map((route) => {
      const { stops } = route;
      const path = new THREE.CurvePath();
      const traces = [];
      for (let i = 1; i < stops.length; i++) {
        const before = nodes[stops[i - 1]].object.position;
        const next = nodes[stops[i]].object.position;
        const segment = connectionCurve(before, next);
        path.add(segment);
        const key = [stops[i - 1], stops[i]].sort((a, b) => a - b).join("-");
        if (!segments.has(key)) {
          const trace = new THREE.MeshBasicMaterial({
            color: 0x576a60,
          });
          objects.add(
            new THREE.Mesh(
              new THREE.TubeGeometry(segment, 14, 0.021, 5),
              trace,
            ),
          );
          segments.set(key, trace);
        }
        traces.push(segments.get(key));
      }
      if (route.traceOnly) return { ...route, traces };
      const pulse = new THREE.Mesh(pulseShape, new THREE.MeshBasicMaterial({ color: route.color }));
      pulse.visible = false;
      objects.add(pulse);
      return { ...route, path, pulse, traces };
    });
    visual.dataset.rendered = "";
    resize();
    replay();
  }

  new ResizeObserver(resize).observe(visual);
  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      replay();
    },
    { threshold: 0.15 },
  ).observe(visual.closest(".study-system") ?? visual);
  document.addEventListener("visibilitychange", replay);
  motion.addEventListener("change", replay);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextAvailable = false;
    stopPlayback();
    delete visual.dataset.rendered;
    showStep(-1);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    contextAvailable = true;
    if (latest) show(latest.demo, latest.color);
  });
  return { show };
}
