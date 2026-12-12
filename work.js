import { setupAgentLab } from "./agent-lab.js";
import { setupStudySystem } from "./study-scene.js";
import { setupModelRouting } from "./home.js";
import { setupPlatformDemo } from "./platform-demo.js";
import {
  platformStages,
  researchStages,
  simulateDispatch,
} from "./work-stories.js";

const gallery = document.querySelector(".work-gallery");
const panels = [...gallery.querySelectorAll(".work-exhibit")];
const links = [...gallery.querySelectorAll(".work-projects a")];
const motion = matchMedia("(prefers-reduced-motion: reduce)");

function bindStepBox(panel) {
  const box = panel.querySelector(".scene-step");
  const heading = box.querySelector("[data-step-title]");
  const count = box.querySelector("[data-step-count]");
  const body = box.querySelector("[data-step-caption]");
  return (title, caption, index = -1, total = 0) => {
    heading.textContent = title;
    body.textContent = caption;
    count.textContent = index < 0 ? "" : `Step ${index + 1} of ${total}`;
  };
}

// Keep the current diagram while the renderer loads or WebGL is unavailable.
function setupBoard(panel, initialDiagram) {
  const visual = panel.querySelector(".work-visual");
  const fallback = visual.querySelector(".work-static");
  const accent = getComputedStyle(panel)
    .getPropertyValue("--work-accent")
    .trim();
  const writeStep = bindStepBox(panel);
  let diagram = initialDiagram;
  let scene;

  function showStep(index) {
    const step = diagram.steps[index];
    writeStep(
      step?.title ?? diagram.title,
      step?.caption ?? diagram.note ?? diagram.description,
      index,
      diagram.steps.length,
    );
    diagram.showTransfer?.(index);
  }

  function show(next) {
    diagram = next;
    showStep(-1);
    const paths = diagram.paths ?? diagram.steps.flatMap(step => step.routes.map(route => route.stops));
    const lines = diagram.description ? [diagram.description] : paths.map(stops =>
      stops.map(i => diagram.nodes[i][0]).join(" → ")
    );
    fallback.replaceChildren(...lines.map(line => {
      const row = document.createElement("p");
      row.textContent = line;
      return row;
    }));
    scene?.show(diagram, accent);
  }
  const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try {
      const { createWorkScene } = await import("./work-scene.js");
      scene = createWorkScene(panel, motion, showStep);
      scene.show(diagram, accent);
    } catch {
      // The current stage and labeled paths remain available in HTML.
    }
  });
  show(initialDiagram);
  observer.observe(visual.closest(".study-system") ?? visual);
  return show;
}

function setupStageBoard(panel, stages, initialStage) {
  panel.dataset.stage = initialStage;
  const controls = panel.querySelector(".stage-options");
  const buttons = controls.querySelectorAll("button");
  const note = panel.querySelector("[data-architecture-note]");
  const draw = setupBoard(panel, stages[initialStage]);
  function select(stage) {
    const diagram = stages[stage];
    panel.dataset.stage = stage;
    draw(diagram);
    note.textContent = diagram.note;
    for (const button of buttons)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.stage === stage),
      );
  }
  for (const button of buttons)
    button.addEventListener("click", () => select(button.dataset.stage));
  note.textContent = stages[initialStage].note;
  controls.hidden = false;
  return select;
}

const platform = document.querySelector("#full-stack");
const showPlatformStage = setupStageBoard(platform, platformStages, "overview");
setupPlatformDemo(platform.querySelector(".data-workspace"), showPlatformStage);

const gpu = document.querySelector("#gpu-dispatch");
const initialDispatch = simulateDispatch("balanced");
const gpuBoard = setupBoard(gpu, initialDispatch);
const options = gpu.querySelector(".gpu-options");
const workloads = [...options.querySelectorAll("button")];
function showDispatch(workload) {
  const dispatch = simulateDispatch(workload);
  gpuBoard(dispatch);
  gpu.querySelector("[data-queues]").textContent = dispatch.queues;
  gpu.querySelector("[data-routes]").textContent = dispatch.routes;
  gpu.querySelector("[data-dispatch-note]").textContent = dispatch.note;
  for (const button of workloads)
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.workload === workload),
    );
}
for (const button of workloads)
  button.addEventListener("click", () => showDispatch(button.dataset.workload));
showDispatch("balanced");
options.hidden = false;

const routing = gallery.querySelector(".work-routing");
setupStudySystem(gallery.querySelector("#study-view"), setupBoard);
const research = gallery.querySelector("#research-view");
const chunks = research.querySelectorAll("[data-chunk]");
const tables = researchStages.tables;
const showResearchStage = setupStageBoard(research, {
  ...researchStages,
  tables: {
    ...tables,
    showTransfer(index) {
      const active = tables.steps[index]?.chunk;
      for (const card of chunks) card.classList.toggle("in-flight", card.dataset.chunk === active);
    },
  },
}, "tables");
const selectAgentView = setupAgentLab(
  gallery.querySelector("#agent-routing"),
  showResearchStage,
);
const showRouting = setupModelRouting(routing, bindStepBox(routing));
const routingObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  routingObserver.disconnect();
  showRouting();
});
routingObserver.observe(routing.querySelector(".route-visual"));

function selectCase(id) {
  for (const panel of panels) panel.hidden = panel.id !== id;
  for (const link of links) {
    if (link.hash === "#" + id) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}

function selectDestination(hash) {
  const viewId = hash.slice(1);
  if (["study-view", "research-view", "routing-view"].includes(viewId)) {
    selectCase("agent-routing");
    selectAgentView(viewId);
    return;
  }
  const caseId = panels.find((panel) => panel.id === viewId)?.id ?? panels[0].id;
  selectCase(caseId);
  if (caseId === "agent-routing") selectAgentView();
}

// Reveal the destination before the browser follows its fragment link.
for (const link of document.querySelectorAll('main a[href^="#"]')) {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    selectDestination(link.hash);
  });
}
window.addEventListener("hashchange", () => selectDestination(location.hash));
selectDestination(location.hash);
