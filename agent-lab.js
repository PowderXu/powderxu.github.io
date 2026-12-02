// A deliberately small, local corpus keeps each retrieval decision inspectable.
const researchDocuments = [
  {
    title: "v1 guide · §4",
    version: "v1",
    text: "Job results are retained for 7 days.",
    days: 7,
  },
  {
    title: "v2 policy · §3",
    version: "v2",
    text: "Completed runs expire after 30 days.",
    days: 30,
  },
  {
    title: "v2 API · §2",
    version: "v2",
    text: "Fetch a saved result with GET /runs/{id}/result.",
    route: "GET /runs/{id}/result",
  },
];

export function searchResearchDocuments(query, version) {
  const terms = new Set(query.toLowerCase().match(/[a-z0-9]+/g));
  let best;
  let highest = 0;
  for (const doc of researchDocuments) {
    if (version !== "all" && doc.version !== version) continue;
    const words = new Set(doc.text.toLowerCase().match(/[a-z0-9]+/g));
    let matches = 0;
    for (const term of terms) if (words.has(term)) matches++;
    if (matches > highest) {
      highest = matches;
      best = doc;
    }
  }
  return best;
}

function showFinding(lane, source, answer, check, verified) {
  const card = lane.querySelector(".source-card");
  card.hidden = !source;
  lane.querySelector(".missing-source").hidden = Boolean(source);
  if (source) {
    card.querySelector("summary").textContent = source.title;
    card.querySelector("p").textContent = source.text;
  }
  lane.classList.toggle("verified", verified);
  lane.querySelector(".finding strong").textContent = answer;
  lane.querySelector(".finding small").textContent = check;
}

function setupResearch(panel, showStage) {
  const controls = panel.querySelector(".research-controls");
  const filters = [...controls.querySelectorAll("[data-version]")];
  const lookup = controls.querySelector("[data-lookup]");
  const retention = panel.querySelector('[data-claim="retention"]');
  const endpoint = panel.querySelector('[data-claim="endpoint"]');
  const firstQuery = "job results retained days";
  let version = "all";
  let query;
  let policy;
  let api;

  function findPolicy(filter, terms = firstQuery) {
    version = filter;
    query = terms;
    policy = searchResearchDocuments(query, filter);
  }

  function hasRetentionEvidence() {
    return (
      policy?.version === "v2" &&
      policy.days === Number(retention.dataset.reference)
    );
  }

  function hasEndpointEvidence() {
    return api?.version === "v2" && api.route === endpoint.dataset.reference;
  }

  function render() {
    for (const button of filters)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.version === version),
      );
    const policyOK = hasRetentionEvidence();
    const routeOK = hasEndpointEvidence();
    let policyCheck = "Open question";
    if (policy) {
      policyCheck = policyOK ? "Verified for v2" : "Answer mismatch";
      if (policy.version !== "v2") policyCheck = "Version mismatch";
    }
    showFinding(
      retention,
      policy,
      policy?.days !== undefined ? policy.days + " days" : "Unknown",
      policyCheck,
      policyOK,
    );
    const routeCheck = api ? "Answer mismatch" : "Open question";
    showFinding(
      endpoint,
      api,
      api?.route ?? "Unknown",
      routeOK ? "Verified for v2" : routeCheck,
      routeOK,
    );
    const count = Number(policyOK) + Number(routeOK);
    panel.querySelector("meter").value = count;
    lookup.textContent = count === 2 ? "Restart research" : "Find next source";
    panel.querySelector("[data-search-trace]").textContent =
      query + " · " + (version === "v2" ? "v2" : "all versions");
    const coverage = count + " / 2 claims verified";
    panel.querySelector("[data-coverage]").textContent =
      count < 2
        ? coverage
        : coverage +
          (policy.days > 14
            ? " · Yes, the result is still available on day 14."
            : " · The result has expired by day 14.");
  }
  for (const button of filters)
    button.addEventListener("click", () => {
      findPolicy(button.dataset.version);
      showStage("retrieve");
      render();
    });
  lookup.addEventListener("click", () => {
    if (!hasRetentionEvidence()) {
      findPolicy("v2", "completed runs expire days");
      showStage("followup");
    } else if (!hasEndpointEvidence()) {
      query = "fetch saved result GET";
      api = searchResearchDocuments(query, "v2");
      showStage("followup");
    } else {
      api = undefined;
      findPolicy("all");
      showStage("retrieve");
    }
    render();
  });
  findPolicy("all");
  render();
  controls.hidden = false;
}

export function setupAgentLab(panel, showResearchStage) {
  setupResearch(panel.querySelector("#research-view"), showResearchStage);
  const choices = panel.querySelector(".agent-views");
  const buttons = [...choices.querySelectorAll("button")];
  const firstView = buttons[0].getAttribute("aria-controls");
  const views = panel.querySelectorAll(".agent-view");
  const impacts = panel.querySelectorAll("[data-impact-for]");
  function select(id = firstView) {
    for (const view of views) view.hidden = view.id !== id;
    for (const impact of impacts)
      impact.hidden = impact.dataset.impactFor !== id;
    for (const button of buttons)
      button.setAttribute(
        "aria-pressed",
        String(button.getAttribute("aria-controls") === id),
      );
  }
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const id = button.getAttribute("aria-controls");
      select(id);
      history.replaceState(null, "", "#" + id);
    });
  }
  select();
  choices.hidden = false;
  return select;
}
