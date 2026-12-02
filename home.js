const routes = {
  small: {
    model: "Qwen3.5-9B",
    reason: "Condense one source at lower inference cost.",
    trace: ["Redis miss", "Gemma router", "Qwen 9B summary"],
  },
  large: {
    model: "Qwen3.8-27B",
    reason: "Spend more compute to reason across conflicting sources.",
    trace: ["Redis miss", "Gemma router", "Qwen 27B synthesis"],
  },
  cache: {
    model: "Redis semantic cache",
    reason:
      "This sample paraphrase matches an accepted cached answer. Both generation models stay idle.",
    trace: ["Repeat question", "Redis hit", "Saved answer"],
  },
};

export function setupModelRouting(panel, writeStep) {
  const choices = panel.querySelector(".routing-options");
  const buttons = choices.querySelectorAll("button");
  const order = Array.from(buttons, (button) => button.dataset.choice);
  const output = panel.querySelector(".execution-result");
  const result = panel.querySelector(".route-result");
  const traceList = panel.querySelector(".agent-trace");
  let scene;
  let started = false;
  let chosenRoute;

  function selectRoute(route, announce = false) {
    output.setAttribute("aria-live", announce ? "polite" : "off");
    panel.dataset.route = route;
    buttons.forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.choice === route),
      );
    });

    const { model, reason, trace } = routes[route];
    writeStep(model, reason);
    const label = document.createElement("strong");
    label.textContent = model + ".";
    result.replaceChildren(label, " " + reason);
    traceList.replaceChildren(
      ...trace.map((step) => {
        const item = document.createElement("li");
        item.textContent = step;
        return item;
      }),
    );
    scene?.select(route);
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      chosenRoute = button.dataset.choice;
      selectRoute(chosenRoute, true);
    });
  });
  selectRoute(panel.dataset.route);
  choices.hidden = false;

  return async function showRouting() {
    if (started) return;
    started = true;
    try {
      const { createRoutingScene } = await import("./routing-scene.js");
      scene = createRoutingScene(
        panel.querySelector(".route-visual"),
        panel.dataset.route,
        writeStep,
        () => {
          if (chosenRoute) {
            scene.select(chosenRoute);
            return;
          }
          const next = (order.indexOf(panel.dataset.route) + 1) % order.length;
          selectRoute(order[next]);
        },
      );
    } catch {
      // The HTML diagram keeps the same routes available without WebGL.
    }
  };
}
