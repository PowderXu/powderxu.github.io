// Facts from Fangze's AIKU résumé. Keep this aligned with the visible résumé.
export const profile = {
  name: "Fangze Xu",
  title: "Founding Software Engineer (AI/ML)",
  summary:
    "3+ years of startup experience building AI agent systems and full-stack ML platforms, partnering with customers from requirements and proof of concept through deployment and maintenance.",
  contact: {
    email: "fzgundam98@gmail.com",
    github: "https://github.com/PowderXu",
    linkedin: "https://www.linkedin.com/in/fangze-xu-828b0017a/",
  },
  experience: [
    {
      employer: "ZW LLC",
      role: "Founding Software Engineer (AI/ML)",
      dates: "August 2023–present, as listed in the résumé",
      facts: [
        "Owned full-stack engineering for a no-code manufacturing data platform, from customer requirements through deployment, using React/Vite and Flask.",
        "Built a multi-agent assistant using Bedrock AgentCore and MCP, reducing glass-melter candidate setpoint discovery from weeks to days.",
        "Fine-tuned a Gemma 12B decision model and implemented cascaded routing with vLLM Semantic Router on EKS across Qwen models, reducing cost per successful task 22% versus single-model routing.",
        "Redis semantic caching reduced p50 latency 89.7% at 94.3% cache-hit precision.",
        "Online and offline agent evaluation with 100+ manufacturing engineering cases reduced manual diagnosis time 62%.",
        "An agentic RAG architecture improved answer accuracy 31.1% on a curated subset of FRAMES; structure-aware chunking and metadata filtering improved retrieval nDCG@10 21% versus the prior pipeline.",
        "Built multimodal ingestion and hybrid retrieval for engineering PDFs with Bedrock Knowledge Bases, S3 Vectors, and a separate BM25 index.",
        "Optimizing GPU inference serving increased SLO-compliant throughput 52%; evaluated FP8/FP16 accuracy–latency–throughput tradeoffs under accuracy constraints and tail-latency SLOs.",
        "Developed infrastructure as code and CI/CD using GitHub Actions and Argo CD for Kubernetes GPU clusters.",
      ],
    },
    {
      employer: "Microsoft",
      role: "Software Engineer Intern (C#)",
      dates: "May–August 2022",
      impact:
        "Improved Cloud PC installation under network failures, reducing network-related installation failures 96% and setup time 41%.",
    },
  ],
  education: [
    "Duke University, M.E. in Electrical & Computer Engineering, September 2021–May 2023",
    "University of Electronic Science and Technology of China (UESTC), B.Eng. in Electronic Information Engineering, September 2017–July 2021",
  ],
  skills: [
    "Python",
    "C++",
    "TypeScript",
    "SQL",
    "React",
    "Vite",
    "Flask",
    "FastAPI",
    "Node.js",
    "AWS",
    "Bedrock",
    "SageMaker",
    "EKS",
    "Kubernetes",
    "Docker",
    "Argo CD",
    "LangGraph",
    "Strands",
    "RAG",
    "MCP",
    "PyTorch",
    "LoRA",
    "vLLM",
    "MLflow",
  ],
  projects: [
    {
      name: "DocsQA",
      href: "https://github.com/PowderXu/DocsQA",
      facts: [
        "Public research repository exploring retrieval methods and agents for documentation questions.",
      ],
    },
  ],
  unknown:
    "Current availability, work authorization, compensation, private client details, and references are not provided. Refer these questions to Fangze directly.",
};

const faq = [
  {
    keys: ["manufacturing", "platform", "melter", "制造", "平台"],
    text: "Fangze led full-stack engineering for a no-code manufacturing data platform using React/Vite and Flask. He built a multi-agent assistant on Bedrock AgentCore with MCP, reducing glass-melter candidate setpoint discovery from weeks to days.",
    zh: "Fangze 负责无代码制造业数据平台的全栈工程，使用 React/Vite 与 Flask。他基于 Bedrock AgentCore 和 MCP 构建多智能体助手，将玻璃熔炉候选设定点的探索时间从数周缩短到数天。",
    href: "#agents",
    label: "Manufacturing AI work",
  },
  {
    keys: ["agent", "agents", "assistant", "cost", "智能体", "助手", "成本"],
    text: "Fangze built a Bedrock AgentCore multi-agent assistant with MCP tools. Cascaded routing reduced cost per successful task by 22% versus single-model routing. Evaluation using 100+ manufacturing engineering cases reduced manual diagnosis time by 62%.",
    zh: "Fangze 使用 Bedrock AgentCore 和 MCP 构建多智能体助手。级联路由相对于单模型路由使每个成功任务成本降低 22%；使用 100 多个制造业工程案例的评估流程使人工诊断时间减少 62%。",
    href: "#agents",
    label: "Agent experience",
  },
  {
    keys: ["rag", "retrieval", "cache", "检索", "缓存"],
    text: "An agentic RAG architecture improved answer accuracy by 31.1% on a curated subset of FRAMES. Structure-aware chunking and metadata filtering improved nDCG@10 by 21% versus the previous pipeline. Redis semantic caching reduced p50 latency by 89.7% at 94.3% cache-hit precision.",
    zh: "Agentic RAG 在 FRAMES 精选子集上使回答准确率提高 31.1%；结构感知分块与元数据过滤相对原系统使 nDCG@10 提高 21%。Redis 语义缓存以 94.3% 的命中准确率使 p50 延迟降低 89.7%。",
    href: "#manufacturing",
    label: "Retrieval experience",
  },
  {
    keys: ["inference", "gpu", "kubernetes", "throughput", "推理", "吞吐"],
    text: "Fangze automated deployment of heterogeneous inference workloads on Kubernetes GPU clusters and optimized resource allocation, worker configuration, and routing. SLO-compliant throughput increased by 52%. He also evaluated FP8/FP16 accuracy, latency, and throughput tradeoffs.",
    zh: "Fangze 自动化部署 Kubernetes GPU 集群上的异构推理工作负载，优化资源分配、worker 配置和路由，使满足 SLO 的吞吐提高 52%；他还评估了 FP8/FP16 的准确率、延迟和吞吐取舍。",
    href: "#inference",
    label: "Inference experience",
  },
  {
    keys: ["duke", "uestc", "education", "university", "school", "undergraduate", "bachelor", "教育", "学历", "杜克", "本科", "电子科技大学"],
    text: "Fangze earned a B.Eng. in Electronic Information Engineering from the University of Electronic Science and Technology of China (UESTC) in 2021 and an M.E. in Electrical & Computer Engineering from Duke University in 2023.",
    zh: "Fangze 于 2021 年获得电子科技大学电子信息工程学士学位，2023 年获得杜克大学电气与计算机工程硕士学位。",
    href: "/#education",
    label: "Education",
  },
  {
    keys: ["microsoft", "intern", "微软", "实习"],
    text: "At Microsoft, Fangze improved Cloud PC resource installation under network failures, reducing network-related installation failures by 96% and setup time by 41%.",
    zh: "在微软实习期间，Fangze 优化了 Cloud PC 的资源安装，将网络相关安装失败减少 96%，安装时间缩短 41%。",
    href: "#experience",
    label: "Experience",
  },
  {
    keys: ["skills", "strongest", "strengths", "stack", "技能", "技术栈"],
    text: "Fangze works across full-stack engineering, AI agents and cloud infrastructure: Python, TypeScript, React, Flask, AWS, Bedrock, Kubernetes, RAG, MCP, and vLLM.",
    zh: "Fangze 的工作涵盖全栈工程、AI Agent 和云基础设施，技术包括 Python、TypeScript、React、Flask、AWS、Bedrock、Kubernetes、RAG、MCP 和 vLLM。",
    href: "#skills",
    label: "Toolkit",
  },
  {
    keys: ["contact", "email", "resume", "résumé", "联系", "邮箱", "简历"],
    text: "You can reach Fangze at fzgundam98@gmail.com. His résumé, GitHub, and LinkedIn are linked on this page.",
    zh: "你可以通过 fzgundam98@gmail.com 联系 Fangze。页面上也提供简历、GitHub 和 LinkedIn 链接。",
    href: "#contact",
    label: "Contact Fangze",
  },
  {
    keys: ["docsqa", "github", "开源"],
    text: "DocsQA is Fangze’s public research repository exploring retrieval and agents for documentation questions. See the repository for its methods and limitations.",
    zh: "DocsQA 是 Fangze 的公开研究项目，探索检索方法和 Agent 回答文档问题的能力。具体方法和局限性见仓库。",
    href: "https://github.com/PowderXu/DocsQA",
    label: "DocsQA on GitHub",
  },
  {
    general: true,
    keys: ["who is fangze", "experience", "projects", "介绍", "经历", "项目"],
    text: "Fangze is a founding software engineer with over three years of startup experience building AI agents and full-stack ML platforms. At ZW LLC, his work spans manufacturing assistants, retrieval, and GPU inference; he previously interned at Microsoft and earned an engineering master's degree at Duke.",
    zh: "Fangze 是一名拥有三年以上创业公司经验的创始软件工程师，开发 AI 智能体和全栈机器学习平台。他在 ZW LLC 的工作涵盖制造业助手、检索和 GPU 推理，曾在微软实习，并获得杜克大学工程硕士学位。",
    href: "#experience",
    label: "Experience",
  },
];
export function previewReply(question) {
  const chinese = /[\u3400-\u9fff]/u.test(question);
  const normalized = question.toLowerCase();
  const unsupported =
    /salary|compensation|visa|authorization|available|availability|薪资|签证|工签|入职/u.test(
      normalized,
    );
  const entry = faq
    .map((item) => ({
      item,
      score: item.keys.reduce(
        (score, key) =>
          score +
          (/[\u3400-\u9fff]/u.test(key)
            ? normalized.includes(key)
            : new RegExp(`\\b${key}\\b`, "u").test(normalized)) *
            (item.general ? 0.1 : 1),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score)[0];
  if (unsupported || !entry.score)
    return {
      text: chinese
        ? "这个本地预览只提供准备好的简历问答。资料未包含的内容，请直接联系 Fangze。"
        : "This local preview answers a prepared set of résumé questions. I don’t have a supported answer to that question; please contact Fangze directly.",
      href: "#contact",
      label: chinese ? "联系 Fangze" : "Contact Fangze",
    };
  return {
    text: chinese ? entry.item.zh : entry.item.text,
    href: entry.item.href,
    label: entry.item.label,
  };
}
