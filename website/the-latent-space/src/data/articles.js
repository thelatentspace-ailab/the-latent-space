export const ARTICLES = [
  {
    id: "tls-001",
    identifier: "ARTICLE 001",
    category: "LLM Fundamentals",
    title: "Why Do LLMs Hallucinate?",
    description:
      "Language models can generate confident, plausible-sounding answers that are entirely wrong. We look at why hallucinations happen and how to spot them.",
    readTime: "6 min",
    route: "/articles/why-llms-hallucinate",
  },
  {
    id: "tls-002",
    identifier: "ARTICLE 002",
    category: "AI Security",
    title: "Can a PDF Manipulate Your AI Assistant?",
    description:
      "Indirect prompt injection shows how a malicious document can influence an LLM's behaviour without the user ever typing a dangerous prompt.",
    readTime: "8 min",
    route: "/articles/can-a-pdf-manipulate-your-ai-assistant",
  },
  {
    id: "tls-003",
    identifier: "ARTICLE 003",
    category: "AI Agents",
    title: "What Actually Makes an AI Agent Autonomous?",
    description:
      "Tool calling, memory and planning loops turn a chat model into an agent. Here is what autonomy really means in practice.",
    readTime: "7 min",
    route: "/articles/what-makes-an-ai-agent-autonomous",
  },
  {
    id: "tls-004",
    identifier: "ARTICLE 004",
    category: "LLM Fundamentals",
    title: "Understanding Embeddings",
    description:
      "Embeddings turn text into vectors that encode meaning. We explore how similarity search works beneath the surface.",
    readTime: "6 min",
    route: "/articles/understanding-embeddings",
  },
  {
    id: "tls-005",
    identifier: "ARTICLE 005",
    category: "LLM Fundamentals",
    title: "How Does Attention Work?",
    description:
      "The attention mechanism is the heart of the transformer. A visual explanation of how models weigh every token against every other token.",
    readTime: "9 min",
    route: "/articles/how-does-attention-work",
  },
];

export const getArticleById = (id) => ARTICLES.find((a) => a.id === id);
