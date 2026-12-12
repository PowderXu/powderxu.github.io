function transfer(title, caption, stops, color = 0xe2bd7d) {
  return { title, caption, routes: [{ stops, color }] };
}

const researchNodes = [
  ["Query", "document", -2.95, 0],
  ["BM25", "terms", -1.0, -1.4, "#e7bd7d"],
  ["S3 Vectors", "vectors", -0.8, 1.35, "#a7b8e9"],
  ["Reasoner", "chip", 0.90, -0.55, "#c7e2ad"],
  ["Verify", "chart", 2.75, -1.35, "#89cfc4"],
];

export const researchStages = {
  tables: {
    title: "Table evidence",
    nodes: [
      ["Source PDF", "document", -2.8, 0],
      ["Text windows", "terms", -0.4, -1.35, "#e7bd7d"],
      ["Whole table", "table", -0.4, 1.35, "#9cddcb"],
      ["Partial row", "row", 2.48, -1.35, "#e7bd7d"],
      ["Table evidence", "table", 2.48, 1.35, "#9cddcb"],
    ],
    steps: [
      { title: "Retrieve a text window", caption: "The retrieved row contains two numbers. Its column headers fell outside the chunk.", chunk: "window", routes: [{ stops: [0, 1, 3], color: 0xe7bd7d }] },
      { title: "Retrieve the whole table", caption: "The batch row stays with its timeout header and unit. The cell reads 120 seconds.", chunk: "table", routes: [{ stops: [0, 2, 4], color: 0x9cddcb }] },
    ],
    durationMs: 2300,
    pathStagger: 3500,
    replayDelayMs: 2600,
    description: "Same PDF and metadata filter. Text windows can separate values from headers. Whole-table chunks preserve their relationship.",
    note: "Both paths use the same metadata filter. Follow what reaches the answer after reranking.",
  },
  retrieve: {
    title: "Hybrid search",
    nodes: researchNodes,
    steps: [
      {
        title: "Search both indexes",
        caption: "BM25 looks for matching terms while S3 Vectors looks for similar meanings.",
        routes: [{ stops: [0, 1], color: 0xfbdd98 }, { stops: [0, 2], color: 0xb7c3ff }],
      },
      {
        title: "Combine the passages",
        caption: "The reasoner uses the ranked passages from both searches to draft an answer.",
        routes: [{ stops: [1, 3], color: 0xfbdd98 }, { stops: [2, 3], color: 0xb7c3ff }],
      },
      transfer("Verify the claims", "Check each claim against the passages that support it.", [3, 4], 0x9cddcb),
    ],
    note: "BM25 finds exact terms. S3 Vectors finds related passages. The reasoner combines both, then the answer is checked.",
  },
  followup: {
    title: "Evidence check",
    nodes: [...researchNodes, ["Answer", "screen", 2.65, 1.30, "#9cddcb"]],
    steps: [
      {
        title: "Hybrid lookup",
        caption: "BM25 matches terms. S3 Vectors finds passages with similar meaning.",
        routes: [
          { stops: [0, 1, 3], color: 0xfbdd98 },
          { stops: [0, 2, 3], color: 0xb7c3ff },
        ],
      },
      {
        title: "Check sources",
        caption: "The policy gives the retention period. The API endpoint still needs a source.",
        routes: [{ stops: [3, 4], color: 0x9cddcb }],
      },
      {
        title: "Find the missing citation",
        caption: "BM25 searches the v2 API guide for “GET” and “result”.",
        routes: [{ stops: [4, 0, 1, 3], color: 0xfbdd98 }],
      },
      {
        title: "Recheck the evidence",
        caption: "The API guide confirms the endpoint. The policy confirms the 30-day retention period.",
        routes: [{ stops: [3, 4], color: 0x9cddcb }],
      },
      {
        title: "Return the cited answer",
        caption: "Yes. At day 14, use GET /runs/{id}/result (v2 policy §3 and v2 API §2).",
        routes: [{ stops: [4, 5], color: 0x9cddcb }],
      },
    ],
    durationMs: 1750,
    pathStagger: 3300,
    replayDelayMs: 4000,
    description: "Query → BM25 and S3 Vectors → Reasoner → Verify. One missing API citation prompts a keyword lookup, then Verify → Answer.",
    note: "Return a cited answer once the sources support each claim. This run searches v2 documents only.",
  },
};

const serviceNodes = [
  ["React UI", "workspace", -2.8, 0.6, "#85c9d4"],
  ["Flask API", "chip", -0.5, -0.4],
  ["SageMaker", "rack", 2.4, -1.25],
  ["EKS worker", "rack", 2.4, 1.25],
];
const resultNodes = [
  ["React UI", "workspace", -2.85, 0.8, "#85c9d4"],
  ["Query cache", "stack", -1, -1.25, "#acd9b2"],
  ["Flask API", "chip", 0.95, 0.8],
  ["EKS worker", "rack", 2.7, -1.2],
];

export const platformStages = {
  overview: {
    title: "Training and serving",
    note: "Training jobs run on SageMaker. Interactive predictions go to preloaded EKS workers.",
    nodes: serviceNodes,
    steps: [
      transfer("Start a training job", "The user starts training in React. Flask sends the job to SageMaker.", [0, 1, 2]),
      transfer("Request a prediction", "The user submits a prediction in React. Flask routes it to a model already loaded on EKS.", [0, 1, 3], 0x9cddcb),
    ],
  },
  validate: {
    title: "Upload validation",
    note: "The upload check identifies the incomplete row and returns field-level feedback to the React form.",
    nodes: [
      ["React UI", "workspace", -2.6, 0.65, "#85c9d4"],
      ["Flask API", "chip", 0, -1.2],
      ["Validation", "document", 2.5, 0.65],
    ],
    steps: [
      transfer("Submit the dataset", "React sends the imported rows to the Flask API for validation.", [0, 1]),
      transfer("Check the rows", "The validation step locates the missing observation.", [1, 2]),
      transfer("Flag the field", "Flask returns the affected field so the user can correct the row.", [2, 1, 0]),
    ],
  },
  access: {
    title: "Project authorization",
    note: "Flask REST and AppSync GraphQL share a project permission policy backed by DynamoDB. A read-only role can inspect data and cannot start training.",
    nodes: [
      ["Flask REST", "chip", -2.65, -1.3],
      ["AppSync", "rack", -2.65, 1.3],
      ["Policy", "stack", -0.1, 0],
      ["DynamoDB", "disk", 2.6, 0],
    ],
    steps: [
      {
        title: "Check project access",
        caption: "Flask REST and AppSync GraphQL apply the same project permission policy.",
        routes: [{ stops: [0, 2], color: 0xe2bd7d }, { stops: [1, 2], color: 0x9cddcb }],
      },
      transfer("Read the role", "The policy looks up the user’s project role in DynamoDB.", [2, 3]),
      transfer("Apply permissions", "The role determines whether the user can inspect runs or start training.", [3, 2]),
    ],
  },
  train: {
    title: "Training and model selection",
    note: "A training run ties the input configuration, validation scores and selected model artifact to one job ID.",
    nodes: [
      ["Config", "document", -2.7, 0.45],
      ["SageMaker", "rack", -0.55, -0.3],
      ["CV scores", "chart", 2.55, -1.25, "#acd9b2"],
      ["Artifact", "disk", 2.55, 1.25],
    ],
    steps: [
      transfer("Start the run", "The configuration supplies the dataset and model settings to a SageMaker job.", [0, 1]),
      transfer("Compare candidates", "Validation scores show which candidate has the lowest error.", [1, 2]),
      transfer("Save the model", "The selected model artifact is recorded under the training run ID.", [1, 3]),
    ],
  },
  evaluation: {
    title: "Saved evaluation",
    note: "Open the existing run by its ID to inspect the stored model scores. The training job stays idle.",
    nodes: [
      ["React UI", "workspace", -2.6, 0.6, "#85c9d4"],
      ["Run record", "disk", 0, -0.65],
      ["CV scores", "chart", 2.5, 0.6, "#acd9b2"],
    ],
    steps: [
      transfer("Open a saved run", "React requests the existing run record by ID.", [0, 1]),
      transfer("Inspect the scores", "The record points to the saved validation scores for that run.", [1, 2]),
    ],
  },
  serve: {
    title: "First prediction",
    note: "On a cache miss the view waits for inference. The project used preloaded EKS workers for interactive predictions.",
    nodes: resultNodes,
    steps: [
      transfer("Check the result cache", "React looks for a fresh prediction under this result key.", [0, 1]),
      transfer("Forward the cache miss", "The query calls Flask because this prediction is missing.", [1, 2]),
      transfer("Run inference", "Flask sends the input to the model already loaded on EKS.", [2, 3]),
      transfer("Return the prediction", "The worker returns its estimate through Flask. The query caches it for React.", [3, 2, 1, 0]),
    ],
  },
  cache: {
    title: "Cached result",
    note: "The same result key can be served from a fresh TanStack Query entry. The inference worker stays idle.",
    nodes: resultNodes,
    steps: [
      transfer("Look up the result", "React requests the same prediction using the same query key.", [0, 1]),
      transfer("Serve from cache", "A fresh cached estimate returns to the view. The EKS worker stays idle.", [1, 0]),
    ],
  },
};

const gpuNodes = [
  ["Queue", "stack", -2.9, 0],
  ["Router", "chip", -0.8, -0.9],
  ["GPU 0", "gpu", 2.5, -1.25],
  ["GPU 1", "gpu", 2.5, 1.25],
];

// The two arrivals have equal estimated cost. Existing requests stay queued
// during this short window. Prefix affinity is a separate illustrative policy.
const workloads = {
  balanced: { pending: [0, 0], prefixes: [null, null] },
  backlog: { pending: [3, 0], prefixes: [null, null] },
  prefix: { pending: [0, 1], prefixes: [null, "shared"] },
};

// Pending requests are gray. Each new block takes the color of its incoming path.
function mountGpuQueues(THREE, objects, pending, steps) {
  const shape = new THREE.BoxGeometry(0.35, 0.108, 0.31);
  const nextSlot = [...pending];
  function addBlock(gpu, slot, color) {
    const block = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color }));
    block.position.set(-1.17, 0.14 + slot * 0.155, 0.47);
    objects[gpu + 2].add(block);
    return block;
  }
  pending.forEach((count, gpu) => {
    for (let i = 0; i < count; i++) addBlock(gpu, i, 0x94a39f);
  });
  const arrivals = [];
  steps.forEach((step, index) => {
    const { stops, color } = step.routes[0];
    if (stops[0] !== 1) return;
    const gpu = stops.at(-1) - 2;
    arrivals.push({ index, block: addBlock(gpu, nextSlot[gpu]++, color) });
  });
  return (step, progress) => {
    const current = step ? steps.indexOf(step) : steps.length;
    for (const { index, block } of arrivals) {
      const time = current - index + progress;
      block.scale.y = THREE.MathUtils.smoothstep(time, 0.58, 0.72);
      block.visible = block.scale.y > 0;
    }
  };
}

export function simulateDispatch(workload) {
  const { pending, prefixes } = workloads[workload];
  const counts = [...pending];
  const requests = [
    { request: "A", prefix: "shared" },
    { request: "B", prefix: "other" },
  ];
  const assignments = requests.map(({ request, prefix }) => {
    const warmReplica = prefixes.indexOf(prefix);
    const leastLoaded = counts[0] <= counts[1] ? 0 : 1;
    const gpu = warmReplica >= 0 ? warmReplica : leastLoaded;
    let reason;
    if (warmReplica >= 0) reason = "Its prefix matches cached KV blocks on this GPU.";
    else if (counts[0] === counts[1]) reason = "The queues are tied, so GPU 0 takes the request.";
    else reason = `GPU ${gpu} has fewer pending requests.`;
    counts[gpu]++;
    return { request, gpu, reason };
  });
  const note =
    workload === "prefix"
      ? "A reuses matching KV blocks on GPU 1, saving prefill work. B has a different prefix and goes to idle GPU 0. Both still decode their own output."
      : "Each arrival goes to the replica with fewer pending requests. A tie goes to GPU 0.";
  return {
    nodes: gpuNodes.map((node, index) => {
      const gpu = index - 2;
      if (gpu < 0) return node;
      const [name, kind, x, z] = node;
      if (prefixes[gpu]) return [name + " · KV", kind, x, z, "#d5aff3"];
      if (pending[gpu]) return [name + " · busy", kind, x, z, "#e7ba75"];
      return node;
    }),
    title: "GPU request dispatch",
    steps: assignments.flatMap(({ request, gpu, reason }, i) => {
      const color = i === 0 ? 0xffdd83 : 0xd4afff;
      return [
        transfer(`Receive request ${request}`, `The queue passes request ${request} to the router for placement.`, [0, 1], color),
        transfer(`Dispatch ${request} to GPU ${gpu}`, reason, [1, 2 + gpu], color),
      ];
    }),
    finalStepMs: 3300,
    mountMarkers(THREE, objects) {
      return mountGpuQueues(THREE, objects, pending, this.steps);
    },
    paths: assignments.map(({ gpu }) => [0, 1, 2 + gpu]),
    note,
    queues: pending.map((n, gpu) => `GPU ${gpu}: ${n} pending`).join(" · "),
    routes: assignments
      .map(({ request, gpu }) => `${request} → GPU ${gpu}`)
      .join(" · "),
  };
}
