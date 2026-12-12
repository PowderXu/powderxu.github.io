import * as THREE from "./vendor/three.module.min.js";
import { connectionCurve, createWorkStage, objectFor } from "./work-scene.js";

const stations = {
  request: { kind: "document", x: -2.85, z: -0.60, color: 0xa7cfbd },
  cache: { kind: "disk", x: -1.65, z: 1.22, color: 0x9cddcb },
  router: { kind: "coordinator", x: 0.05, z: -0.18, color: 0xaadbc8 },
  small: { kind: "stack", x: 2.55, z: -1.30, color: 0xd6ed8b },
  large: { kind: "rack", x: 2.55, z: 1.30, color: 0xcabaf3 },
};
const idleWireColor = 0x576a60;

export function createRoutingScene(visual, initialRoute, writeStep, onCycleEnd) {
  const canvas = visual.querySelector("canvas");
  const stage = createWorkStage(visual);
  const { scene, camera, renderer } = stage;
  const nodes = {};
  for (const [id, station] of Object.entries(stations)) {
    const { object, base } = objectFor(station.kind, station.color);
    object.position.set(station.x, 0, station.z);
    scene.add(object);
    nodes[id] = { object, base, label: visual.querySelector(`[data-node="${id}"]`) };
  }

  function connect(from, to) {
    const path = connectionCurve(nodes[from].object.position, nodes[to].object.position);
    const wire = new THREE.MeshBasicMaterial({ color: idleWireColor });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 14, 0.021, 5), wire));
    return { path, wire };
  }

  const traces = {
    lookup: connect("request", "cache"),
    route: connect("cache", "router"),
    small: connect("router", "small"),
    large: connect("router", "large"),
  };
  const lookup = { wire: "lookup", node: "cache", title: "Check the cache", caption: "Redis looks for an accepted answer to a semantically similar request." };
  const miss = { wire: "route", node: "router", title: "Choose a model", caption: "On a cache miss, Gemma evaluates how much reasoning the request needs." };
  const routes = {
    small: [lookup, miss, { wire: "small", node: "small", title: "Route to Qwen 9B", caption: "The smaller model summarizes a single source at lower inference cost." }],
    large: [lookup, miss, { wire: "large", node: "large", title: "Route to Qwen 27B", caption: "The larger model reasons across the conflicting sources." }],
    cache: [lookup, { wire: "lookup", node: "request", reverse: true, title: "Return the cached answer", caption: "Redis sends the saved answer back. Both generation models stay idle." }],
  };
  const pulse = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xfaffec }),
  );
  pulse.visible = false;
  scene.add(pulse);

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let currentRoute = initialRoute;
  let frame = 0;
  let contextAvailable = true;
  let inView = false;
  let cycleTimer;

  function resize() {
    if (contextAvailable) stage.resize(Object.values(nodes));
  }

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(cycleTimer);
  }

  function select(route) {
    currentRoute = route;
    stop();
    if (!contextAvailable) return;
    const steps = routes[route];
    function highlight(index, staticView = false) {
      const active = steps[index];
      for (const trace of Object.values(traces)) trace.wire.color.setHex(idleWireColor);
      for (const node of Object.values(nodes)) node.base.material.emissiveIntensity = 0.07;
      if (staticView) {
        for (const step of steps) traces[step.wire].wire.color.setHex(stations[step.node].color);
      } else {
        traces[active.wire].wire.color.setHex(stations[active.node].color);
      }
      nodes[active.node].base.material.emissiveIntensity = 0.75;
      for (const [id, node] of Object.entries(nodes)) {
        node.label.classList.toggle("transferring", id === active.node);
      }
      writeStep(active.title, active.caption, staticView ? -1 : index, steps.length);
    }

    if (reducedMotion.matches || !inView || document.hidden) {
      pulse.visible = false;
      highlight(steps.length - 1, true);
      renderer.render(scene, camera);
      return;
    }

    const start = performance.now();
    const legMs = 2800;
    let previousLeg = -1;
    function draw(now) {
      // A frame timestamp can precede a selection made during that frame.
      const elapsed = Math.max(0, now - start);
      const index = Math.floor(elapsed / legMs);
      if (index >= steps.length) {
        pulse.visible = false;
        highlight(steps.length - 1);
        renderer.render(scene, camera);
        cycleTimer = setTimeout(onCycleEnd, 4000);
        return;
      }
      if (index !== previousLeg) {
        highlight(index);
        previousLeg = index;
      }
      const step = steps[index];
      // Linger briefly at the destination so the decision is legible.
      const progress = Math.min((elapsed % legMs) / (legMs - 220), 1);
      traces[step.wire].path.getPoint(step.reverse ? 1 - progress : progress, pulse.position);
      // Lift the packet above the station when it arrives or departs.
      pulse.position.y += 0.70 * Math.cos(progress * Math.PI) ** 4;
      pulse.visible = true;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    }
    draw(start);
  }

  function replay() {
    select(currentRoute);
  }

  resize();
  replay();
  visual.dataset.rendered = "";
  new ResizeObserver(resize).observe(visual);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
    replay();
  }, { threshold: 0.15 }).observe(visual);
  reducedMotion.addEventListener("change", replay);
  document.addEventListener("visibilitychange", replay);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextAvailable = false;
    stop();
    const last = routes[currentRoute].at(-1);
    writeStep(last.title, last.caption);
    delete visual.dataset.rendered;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    contextAvailable = true;
    resize();
    replay();
    visual.dataset.rendered = "";
  });
  return { select };
}
