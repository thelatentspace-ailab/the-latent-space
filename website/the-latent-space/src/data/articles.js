export const ARTICLES = [
  {
    id: "tls-001",
    identifier: "ARTICLE 002",
    category: "LLM Fundamentals",
    title: "Why Do LLMs Hallucinate?",
    description:
      "Language models can generate confident, plausible-sounding answers that are entirely wrong. We look at why hallucinations happen and how to spot them.",
    readTime: "6 min",
    route: "/articles/why-llms-hallucinate",
    published: false,
  },
  {
    id: "tls-002",
    identifier: "ARTICLE 003",
    category: "AI Security",
    title: "Can a PDF Manipulate Your AI Assistant?",
    description:
      "Indirect prompt injection shows how a malicious document can influence an LLM's behaviour without the user ever typing a dangerous prompt.",
    readTime: "8 min",
    route: "/articles/can-a-pdf-manipulate-your-ai-assistant",
    published: false,
  },
  {
    id: "tls-003",
    identifier: "ARTICLE 004",
    category: "AI Agents",
    title: "What Actually Makes an AI Agent Autonomous?",
    description:
      "Tool calling, memory and planning loops turn a chat model into an agent. Here is what autonomy really means in practice.",
    readTime: "7 min",
    route: "/articles/what-makes-an-ai-agent-autonomous",
    published: false,
  },
  {
    id: "tls-004",
    identifier: "ARTICLE 005",
    category: "LLM Fundamentals",
    title: "Understanding Embeddings",
    description:
      "Embeddings turn text into vectors that encode meaning. We explore how similarity search works beneath the surface.",
    readTime: "6 min",
    route: "/articles/understanding-embeddings",
    published: false,
  },
  {
    id: "tls-005",
    identifier: "ARTICLE 006",
    category: "LLM Fundamentals",
    title: "How Does Attention Work?",
    description:
      "The attention mechanism is the heart of the transformer. A visual explanation of how models weigh every token against every other token.",
    readTime: "9 min",
    route: "/articles/how-does-attention-work",
    published: false,
  },
  {
    id: "tls-007",
    identifier: "ARTICLE 007",
    category: "AI Agents · Systems Engineering",
    title: "Harness Engineering: Building the System Around an AI Agent",
    subtitle: "A practical guide to agent harnesses: control loops, tools, memory, approvals, adapters, evaluation, and the limits of plug-and-play systems.",
    description: "A beginner-friendly field guide to harness engineering in agentic systems, with a browser-agent walkthrough, security boundaries, replay-based evaluation, and an open-source workbench.",
    readTime: "14 min",
    difficulty: "Beginner to Intermediate",
    route: "/articles/harness-engineering-for-agents",
    published: true,
  },
  {
    id: "tls-006",
    identifier: "ARTICLE 001",
    category: "Foundations / Machine Learning",
    title: "From Data to Intelligence: Understanding the Machine Learning Development Life Cycle",
    subtitle: "A visual and practical guide to how machine learning systems are conceived, developed, evaluated, deployed, and continuously improved.",
    description:
      "A structured walkthrough of the ten stages of the ML development lifecycle, from problem definition to monitoring, using a house-price prediction example. Beginner-friendly, with an interactive lifecycle diagram and practical metrics.",
    readTime: "12–15 min",
    difficulty: "Beginner",
    route: "/articles/ml-development-lifecycle",
    featured: true,
    published: true,
  },
  {
    id: "tls-008",
    identifier: "ARTICLE 008",
    category: "AI Agents · Observability",
    title: "How Do You Debug an AI Agent That Failed?",
    subtitle: "A practical guide to AI execution forensics: ingest traces, rebuild the execution graph, and turn deterministic detectors into evidence-backed findings.",
    description:
      "A practical field guide to AI execution forensics. Learn how to trace an agent run, reconstruct its execution graph, run deterministic detectors, and compare releases with evidence-backed findings.",
    readTime: "12 min",
    difficulty: "Intermediate",
    route: "/articles/debugging-ai-agents-with-execution-forensics",
    published: true,
  },
];

export const getArticleById = (id) => ARTICLES.find((a) => a.id === id);

export const getArticleBySlug = (slug) =>
  ARTICLES.find((a) => a.route === `/articles/${slug}`);