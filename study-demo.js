import { evaluateModels } from "./platform-demo.js";

// Simulated pilot measurements: batch size, epochs, validation error (%), training minutes.
export const observedRuns = [
  [16, 2, 19.4, 12.0],
  [16, 4, 15.8, 23.5],
  [16, 6, 12.6, 35.0],
  [16, 8, 9.7, 47.0],
  [32, 2, 20.4, 8.2],
  [32, 4, 16.5, 15.7],
  [32, 6, 13.6, 23.6],
  [32, 8, 10.8, 31.4],
  [64, 2, 24.0, 5.6],
  [64, 4, 20.8, 10.7],
  [64, 6, 18.2, 16.4],
  [64, 8, 15.8, 21.9],
].map(([batch, epochs, error, time]) => ({ batch, epochs, error, time }));

const metrics = {
  error: {
    label: "validation error",
    unit: "%",
    caps: [10, 13, 16, 20],
    initialCap: 20,
  },
  time: {
    label: "training time",
    unit: " min",
    caps: [7, 15, 30, 45],
    initialCap: 30,
  },
};

function fitMetric(runs, target) {
  const points = runs.map((run) => ({ x: run.epochs, y: run[target] }));
  const [, linear] = evaluateModels(points);
  return linear;
}

const fits = [16, 32, 64].map((batch) => {
  const runs = observedRuns.filter((run) => run.batch === batch);
  return {
    batch,
    error: fitMetric(runs, "error"),
    time: fitMetric(runs, "time"),
  };
});

function predict(fit, epochs) {
  return fit.model.intercept + fit.model.slope * epochs;
}

export function exploreRuns(target, limit) {
  const constraint = target === "error" ? "time" : "error";
  const candidates = fits.flatMap((fit) =>
    [3, 5, 7].map((epochs) => {
      const run = {
        batch: fit.batch,
        epochs,
        error: predict(fit.error, epochs),
        time: predict(fit.time, epochs),
      };
      return { ...run, eligible: run[constraint] <= limit };
    }),
  );
  const ranked = candidates
    .filter((run) => run.eligible)
    .sort((a, b) => a[target] - b[target]);
  const [bestPast] = observedRuns
    .filter((run) => run[constraint] <= limit)
    .sort((a, b) => a[target] - b[target]);
  // All three batch sizes have the same number of leave-one-run-out predictions.
  const mae = fits.reduce((sum, fit) => sum + fit[target].mae, 0) / fits.length;
  return {
    target,
    constraint,
    limit,
    candidates,
    ranked,
    best: ranked[0],
    bestPast,
    mae,
  };
}

export function setupStudyImpact(panel) {
  const controls = panel.querySelector(".study-inputs");
  const targets = [...controls.querySelectorAll("[data-target]")];
  const cap = controls.querySelector("select");
  const table = panel.querySelector("tbody");
  const savedCaps = {
    error: metrics.error.initialCap,
    time: metrics.time.initialCap,
  };
  let result;

  function render(target, limit) {
    result = exploreRuns(target, limit);
    const { constraint, candidates, best, bestPast, ranked, mae } = result;
    const bounded = metrics[constraint];
    for (const button of targets)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.target === target),
      );
    panel.querySelector("[data-limit-label]").textContent =
      "Maximum " + bounded.label;
    if (cap.dataset.metric !== constraint) {
      cap.replaceChildren(
        ...bounded.caps.map((value) => new Option(value + bounded.unit, value)),
      );
      cap.dataset.metric = constraint;
    }
    cap.value = String(limit);
    panel.querySelector("[data-result-label]").textContent =
      ranked.length +
      " of " +
      candidates.length +
      " candidates within the predicted limit";
    panel.querySelector("[data-proposal]").textContent = best
      ? "Top untried setting · " +
        best.epochs +
        " epochs at batch size " +
        best.batch
      : "No untried setting meets this limit";
    panel.querySelector("[data-prediction]").textContent = best
      ? "Predicted " +
        best.error.toFixed(1) +
        "% validation error and " +
        best.time.toFixed(1) +
        " min training time."
      : "Try a wider limit to explore other settings.";
    panel.querySelector("[data-comparison]").textContent = bestPast
      ? `Best observed within this limit · ${bestPast.epochs} epochs, batch ${bestPast.batch}. Measured ${bestPast.error.toFixed(1)}% error in ${bestPast.time.toFixed(1)} min.`
      : "No previous run met this limit.";
    const unit = target === "error" ? " percentage points" : " min";
    panel.querySelector("[data-diagnostic]").textContent =
      "Leaving out one observed run at a time, the mean absolute prediction error for " +
      metrics[target].label +
      " is " +
      mae.toFixed(2) +
      unit +
      ". Candidate limits use point estimates.";

    table.replaceChildren();
    const csv = [
      [
        "target_to_minimize",
        "constraint",
        "maximum",
        "epochs",
        "batch_size",
        "predicted_error_pct",
        "predicted_minutes",
        "status",
      ].join(","),
    ];
    // Keep the recommendation first, followed by other eligible and excluded settings.
    const ordered = [...ranked, ...candidates.filter((run) => !run.eligible)];
    for (const run of [...ordered, ...observedRuns]) {
      const candidate = "eligible" in run;
      const status = !candidate
        ? "Past run"
        : run === best
          ? "Top candidate"
          : run.eligible
            ? "Within limit"
            : "Over limit";
      const values = [
        run.epochs,
        run.batch,
        run.error.toFixed(1),
        run.time.toFixed(1),
      ];
      const row = table.insertRow();
      for (const value of [status, ...values])
        row.insertCell().textContent = value;
      if (candidate)
        csv.push([target, constraint, limit, ...values, status].join(","));
    }
    panel.querySelector("[data-export]").href =
      "data:text/csv;charset=utf-8," + encodeURIComponent(csv.join("\n"));
    panel.querySelector("[data-study-question]").textContent =
      target === "error"
        ? `With a ${limit}-minute budget, which training run should we try next?`
        : `With validation error capped at ${limit}%, which training run is likely to finish fastest?`;
  }

  function selectTarget(target) {
    const limitMetric = target === "error" ? "time" : "error";
    render(target, savedCaps[limitMetric]);
  }
  for (const button of targets)
    button.addEventListener("click", () => selectTarget(button.dataset.target));
  cap.addEventListener("change", () => {
    savedCaps[result.constraint] = Number(cap.value);
    selectTarget(result.target);
  });
  selectTarget("error");
  controls.hidden = false;
  panel.querySelector(".study-data").hidden = false;
}
