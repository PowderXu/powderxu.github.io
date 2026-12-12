const ui = 0;
const coordinator = 1;
const workerA = 2;
const workerB = 3;
const sandboxA = 4;
const sandboxB = 5;
const skills = 6;
const table = 7;
const rag = 8;
const green = 0xd6ed8b;
const violet = 0xcabaf3;
const mint = 0x9cddcb;
const amber = 0xf1c985;
const blue = 0x9ccdeb;
const nodes = [
  ["Platform UI", "screen", -2.55, -2.0, "#a7cfbd"],
  ["Coordinator", "coordinator", -2.55, -0.05, "#aadbc8"],
  ["Worker A", "chip", 0, -2.0, "#d6ed8b"],
  ["Worker B", "chip", 0, 2.05, "#cabaf3"],
  ["Sandbox A", "sandbox", 2.55, -2.0, "#d6ed8b"],
  ["Sandbox B", "sandbox", 2.55, 2.05, "#cabaf3"],
  ["Agent skills", "terms", 0.1, 0.34, amber],
  ["Data table", "table", 2.58, -0.15, blue],
  ["RAG docs", "document", -2.62, 2.05, mint],
];

// Paired predictions from one simulated validation split: target, A, A with B’s flag.
const validation = [
  [10, 12, 11], [12, 10, 11], [16, 18, 17], [18, 16, 17],
  [20, 22, 21], [22, 20, 21], [26, 28, 27], [28, 26, 27],
];

export function compareStudyPredictions(rows) {
  if (!rows.length) throw new Error("The comparison needs validation predictions.");
  const mae = (column) => rows.reduce(
    (sum, row) => sum + Math.abs(row[column] - row[0]), 0,
  ) / rows.length;
  const baseline = mae(1);
  const candidate = mae(2);
  return { baseline, candidate, improved: candidate < baseline };
}

export const studyScores = compareStudyPredictions(validation);
const baselineTrial = { color: green, stops: [coordinator, workerA, sandboxA] };
const flagTrial = { color: violet, stops: [coordinator, workerB, sandboxB] };
const baselineResult = { color: green, stops: [sandboxA, workerA, coordinator] };
const flagResult = { color: violet, stops: [sandboxB, workerB, coordinator] };

const steps = [
  {
    title: "Study brief",
    question: "How well can we predict the selected target?",
    routes: [{ color: mint, stops: [ui, coordinator] }],
    caption: "The platform sends the selected target column and trial budget to the coordinator.",
  },
  {
    title: "Inspect the data table",
    question: "What can we predict from these rows?",
    routes: [{ color: blue, stops: [coordinator, table, coordinator] }],
    caption: "inspect_dataset returns column types, units and sample rows. One input column has gaps.",
  },
  {
    title: "Check the project docs",
    question: "What does a missing value mean here?",
    routes: [{ color: mint, stops: [coordinator, rag, coordinator] }],
    caption: "A retrieved guide defines blanks as “unrecorded.” This citation gives B an idea: test a missing-value flag.",
  },
  {
    title: "Plan with an ML skill",
    question: "How should we test the two ideas?",
    routes: [
      { color: amber, stops: [skills, coordinator, workerA] },
      { color: amber, stops: [skills, coordinator, workerB] },
    ],
    caption: "The design-ml-study skill guides the baseline, validation split and error metric for both workers.",
  },
  {
    title: "Prepare the Python sessions",
    question: "What can each worker run?",
    routes: [
      { color: blue, stops: [table, sandboxA] }, { color: blue, stops: [table, sandboxB] },
      { color: amber, stops: [skills, sandboxA] }, { color: amber, stops: [skills, sandboxB] },
    ],
    caption: "Both Python sessions mount the same read-only table and the skill library’s helper scripts.",
  },
  {
    title: "Round 1 · Explore",
    question: "Which approach gives us a useful baseline?",
    routes: [{ color: green, stops: [workerA, sandboxA] }, { color: violet, stops: [workerB, sandboxB] }],
    caption: "Each worker writes Python. A fits a baseline. B tests whether missingness predicts the target.",
  },
  {
    title: "Round 2 · Replan",
    question: "Would flagging missing values improve A’s model?",
    routes: [baselineResult, flagResult],
    caption: "A has the lower error. The coordinator brings B’s finding into the next trial.",
  },
  {
    title: "Round 2 · Re-test",
    question: "Can the candidate beat the current best?",
    routes: [baselineTrial, flagTrial],
    view: "running",
    caption: "Both workers get the same training data, validation rows, metric and trial budget.",
  },
  {
    title: "Round 2 · Score",
    question: "Which model makes smaller prediction errors?",
    routes: [baselineResult, flagResult],
    view: "scored",
    caption: `On the same ${validation.length} validation rows, A’s baseline scores ${studyScores.baseline.toFixed(1)} MAE. Adding B’s flag gives ${studyScores.candidate.toFixed(1)} MAE.`,
  },
  {
    title: "Select and return the result",
    question: "Which model should the user try?",
    routes: [{ color: mint, stops: [coordinator, ui], traceOnly: true }],
    focus: [coordinator, studyScores.improved ? workerB : workerA, ui],
    view: "sending",
    caption: "Only a lower error replaces the baseline. The report carries both scores and the saved predictions.",
  },
  {
    title: "Report delivered",
    question: "What should we try next?",
    routes: [],
    focus: [ui],
    view: "delivered",
    caption: "The user can inspect the evidence and ask the next question: does the gain hold on a new split?",
  },
];

// The same sheet leaves the coordinator and becomes the result on the platform screen.
function mountStudyReport(THREE, objects, scores, maxScore) {
  const sheet = new THREE.Group();
  objects[ui].add(sheet);
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.48, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xe1f1df, roughness: 0.75 }),
  );
  sheet.add(paper);
  function ink(parent, width, height, x, y, color) {
    const mark = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ color }),
    );
    mark.position.set(x, y, 0.018);
    parent.add(mark);
    return mark;
  }
  ink(sheet, 0.33, 0.035, -0.13, 0.14, 0x32483e);
  scores.forEach((score, i) => {
    const width = 0.52 * score / maxScore;
    ink(sheet, width, 0.065, -0.30 + width / 2, 0.025 - i * 0.14, i === 0 ? 0x658237 : 0x77609a);
  });
  const check = new THREE.Group();
  check.position.set(0.27, 0.135, 0);
  sheet.add(check);
  ink(check, 0.077, 0.033, -0.033, -0.018, 0x226d55).rotation.z = -0.74;
  ink(check, 0.13, 0.033, 0.025, 0.005, 0x226d55).rotation.z = 0.84;

  const source = objects[coordinator].position.clone().sub(objects[ui].position);
  source.x += 0.24;
  source.y = 1.02;
  const screen = new THREE.Vector3(0, 0.53, 0.083);
  return (travel, size, confirmed) => {
    sheet.visible = size > 0;
    if (!sheet.visible) return;
    const lift = Math.sin(Math.PI * travel);
    sheet.position.lerpVectors(source, screen, travel);
    sheet.position.x += 0.85 * lift;
    sheet.position.y += 0.38 * lift;
    sheet.rotation.set(-0.42 * (1 - travel), -0.22 * lift, 0.09 * (1 - travel));
    sheet.scale.setScalar(size * (1 + 0.18 * lift));
    check.scale.setScalar(confirmed);
  };
}

function mountStudyMarkers(THREE, objects) {
  const scores = [studyScores.baseline, studyScores.candidate];
  const maxScore = Math.max(...scores, 1);
  const workers = [workerA, workerB];
  const bars = workers.map((worker, i) => {
    const height = 0.95 * scores[i] / maxScore;
    const column = new THREE.BoxGeometry(0.21, height, 0.21);
    column.translate(0, height / 2, 0);
    const bar = new THREE.Mesh(
      column,
      new THREE.MeshStandardMaterial({ color: i === 0 ? green : violet }),
    );
    bar.position.y = 0.61;
    objects[worker].add(bar);
    return bar;
  });
  const rings = workers.map((worker) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.65, 0.042, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xe7fc9b, transparent: true, depthWrite: false }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.22;
    objects[worker].add(ring);
    return ring;
  });
  const showReport = mountStudyReport(THREE, objects, scores, maxScore);
  const phaseStart = { running: 0, scored: 1, sending: 2, delivered: 3 };

  return (step, progress) => {
    // A static overview shows the delivered report halfway through its hold.
    const time = step ? (phaseStart[step.view] ?? -1) + progress : phaseStart.delivered + 0.5;
    const ease = (phase, from, to) => THREE.MathUtils.smoothstep(time - phaseStart[phase], from, to);
    const remaining = 1 - ease("delivered", 0.86, 1);
    const growth = ease("scored", 0.16, 0.58);
    for (const bar of bars) {
      bar.scale.y = growth * remaining;
      bar.visible = bar.scale.y > 0;
    }

    const ringStrength = ease("running", 0, 0.25) * remaining;
    const candidateShare = studyScores.improved ? ease("sending", 0, 0.23) : 0;
    rings.forEach((ring, i) => {
      const strength = (i === 0 ? 1 - candidateShare : candidateShare) * ringStrength;
      ring.material.opacity = strength;
      ring.visible = strength > 0;
    });

    showReport(
      ease("sending", 0.30, 0.96),
      ease("sending", 0.12, 0.34) * remaining,
      ease("delivered", 0, 0.14),
    );
  };
}

export function setupStudySystem(panel, setupBoard) {
  const question = panel.querySelector("[data-round-question]");
  const overviewQuestion = question.textContent;

  function showTransfer(index) {
    question.textContent = steps[index]?.question ?? overviewQuestion;
  }

  setupBoard(panel, {
    title: "Two-round study",
    note: "Two workers test ideas on the same validation rows. The coordinator returns the model with the lower error.",
    nodes, steps, mountMarkers: mountStudyMarkers, showTransfer,
    durationMs: 2150, pathStagger: 4800, finalStepMs: 8600, replayDelayMs: 0,
    description: panel.querySelector(".work-static p").textContent.trim(),
  });
}
