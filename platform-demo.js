const sampleCsv = "x,y\n1,2\n2,4\n3,\n4,8";

export function fitLine(points) {
  const meanX = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const meanY = points.reduce((sum, p) => sum + p.y, 0) / points.length;
  const covariance = points.reduce(
    (sum, p) => sum + (p.x - meanX) * (p.y - meanY),
    0,
  );
  const variance = points.reduce((sum, p) => sum + (p.x - meanX) ** 2, 0);
  const slope = covariance / variance;
  return { slope, intercept: meanY - slope * meanX };
}

function fitMean(points) {
  return {
    slope: 0,
    intercept: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  };
}

export function evaluateModels(points) {
  // Each observation is scored by a model fitted without that observation.
  const candidates = [
    ["Mean baseline", fitMean],
    ["Linear fit", fitLine],
  ];
  return candidates.map(([name, fit]) => {
    const errors = points.map((sample, i) => {
      const model = fit(points.filter((_, j) => i !== j));
      return Math.abs(sample.y - (model.slope * sample.x + model.intercept));
    });
    return {
      name,
      mae: errors.reduce((sum, error) => sum + error, 0) / errors.length,
      model: fit(points),
    };
  });
}

function drawPrediction(canvas, points, model, nextX) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const predict = (x) => model.intercept + model.slope * x;
  const ys = [...points.map((p) => p.y), predict(1), predict(nextX)];
  const min = Math.min(...ys);
  const range = Math.max(...ys) - min || 1;
  const xPos = (x) => 18 + ((x - 1) / (nextX - 1)) * (canvas.width - 36);
  const yPos = (y) =>
    canvas.height - 16 - ((y - min) / range) * (canvas.height - 32);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#bac9bb";
  ctx.lineWidth = 1;
  for (const p of points) {
    ctx.beginPath();
    ctx.moveTo(xPos(p.x), 5);
    ctx.lineTo(xPos(p.x), canvas.height - 5);
    ctx.stroke();
  }
  ctx.strokeStyle = "#446a54";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(xPos(1), yPos(predict(1)));
  ctx.lineTo(xPos(nextX), yPos(predict(nextX)));
  ctx.stroke();
  ctx.fillStyle = "#244e39";
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(xPos(p.x), yPos(p.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ba6326";
  ctx.beginPath();
  ctx.arc(xPos(nextX), yPos(predict(nextX)), 6, 0, Math.PI * 2);
  ctx.fill();
}

export function setupPlatformDemo(workspace, showArchitecture) {
  const form = workspace.querySelector("form");
  const steps = workspace.querySelectorAll("[data-step]");
  const body = form.querySelector("tbody");
  const hint = form.querySelector(".value-hint");
  const submit = form.querySelector("[type=submit]");
  const importButton = workspace.querySelector("[data-import]");
  const resultNote = workspace.querySelector("[data-result-note]");
  const access = form.querySelector("[data-access]");
  const permissionNote = form.querySelector(".permission-note");
  const savedRuns = new Map();
  let currentRun;
  const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
  let points = [];
  let missingIndex;
  let field;

  function show(step) {
    for (const panel of steps) panel.hidden = panel.dataset.step !== step;
  }

  function updateValidation() {
    const valid = field.validity.valid;
    field.setAttribute("aria-invalid", String(!valid));
    hint.textContent = valid
      ? "All four rows are ready."
      : "Enter a number from 0 to 100 for the third observation. Try 6 to continue the pattern.";
    const run = valid ? savedRuns.get(field.valueAsNumber) : undefined;
    if (!run) submit.textContent = "Train & evaluate";
    else
      submit.textContent =
        run.prediction === undefined
          ? "Open evaluation"
          : "Reopen saved result";
  }

  importButton.addEventListener("click", () => {
    points = sampleCsv
      .split("\n")
      .slice(1)
      .map((row) => {
        const [x, y] = row.split(",");
        return { x: Number(x), y: y === "" ? null : Number(y) };
      });
    missingIndex = points.findIndex((p) => p.y === null);
    body.replaceChildren();
    for (const p of points) {
      const row = body.insertRow();
      row.insertCell().textContent = String(p.x);
      const cell = row.insertCell();
      if (p.y !== null) {
        cell.textContent = String(p.y);
        continue;
      }
      field = document.createElement("input");
      field.type = "number";
      field.required = true;
      field.min = "0";
      field.max = "100";
      field.step = "any";
      field.placeholder = "Missing";
      field.setAttribute("aria-label", "Observed value for x = " + p.x);
      field.setAttribute("aria-describedby", hint.id);
      field.addEventListener("input", updateValidation);
      cell.append(field);
    }
    updateValidation();
    show("review");
    showArchitecture("validate");
    field.focus();
  });

  access.addEventListener("change", () => {
    permissionNote.hidden = false;
    permissionNote.textContent =
      access.value === "viewer"
        ? "Read-only access. You can inspect saved runs; new training requires the Editor role."
        : "Editor access. You can start a new training job.";
    showArchitecture("access");
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = field.valueAsNumber;
    // The sample has one editable cell, so its value identifies this dataset.
    const existingRun = savedRuns.get(value);
    if (!existingRun && access.value === "viewer") {
      permissionNote.hidden = false;
      permissionNote.textContent =
        "Training blocked by project permissions. Switch to Editor to start a new run.";
      showArchitecture("access");
      access.focus();
      return;
    }
    points[missingIndex].y = value;
    if (existingRun) {
      currentRun = existingRun;
    } else {
      const candidates = evaluateModels(points);
      const best = candidates.reduce((a, b) => (a.mae <= b.mae ? a : b));
      currentRun = { id: "local-" + (savedRuns.size + 1), candidates, best };
      savedRuns.set(value, currentRun);
    }
    if (currentRun.prediction !== undefined) {
      displayPrediction(true);
      return;
    }

    const scores = workspace.querySelector("[data-scores]");
    scores.replaceChildren();
    for (const candidate of currentRun.candidates) {
      const row = scores.insertRow();
      row.insertCell().textContent = candidate.name;
      row.insertCell().textContent = number.format(candidate.mae);
    }
    workspace.querySelector("[data-job-summary]").textContent =
      currentRun.id + " · 4 held-out predictions per candidate";
    workspace.querySelector("[data-selection]").textContent =
      currentRun.best.name + " selected by lowest validation error.";
    show("trained");
    showArchitecture(existingRun ? "evaluation" : "train");
    workspace.querySelector("[data-training-title]").focus();
  });

  function displayPrediction(cached) {
    const nextX = points.at(-1).x + 1;
    const { model, name } = currentRun.best;
    if (!cached) currentRun.prediction = model.intercept + model.slope * nextX;
    workspace.querySelector("[data-estimate]").textContent = number.format(
      currentRun.prediction,
    );
    resultNote.textContent = [
      currentRun.id,
      name,
      cached ? "Result cache hit" : "New prediction",
    ].join(" · ");
    show("result");
    showArchitecture(cached ? "cache" : "serve");
    drawPrediction(workspace.querySelector("canvas"), points, model, nextX);
    workspace.querySelector("#result-title").focus();
  }

  workspace
    .querySelector("[data-predict]")
    .addEventListener("click", () => displayPrediction(false));
  for (const review of workspace.querySelectorAll("[data-review]")) {
    review.addEventListener("click", () => {
      updateValidation();
      permissionNote.hidden = true;
      show("review");
      showArchitecture("overview");
      field.focus();
    });
  }
  for (const reset of workspace.querySelectorAll("[data-reset]")) {
    reset.addEventListener("click", () => {
      savedRuns.clear();
      access.value = "editor";
      permissionNote.hidden = true;
      show("import");
      showArchitecture("overview");
      importButton.focus();
    });
  }
  workspace.hidden = false;
}
