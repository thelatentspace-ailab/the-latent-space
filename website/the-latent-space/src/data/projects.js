export const PROJECTS = [
  {
    id: "rag-application",
    identifier: "PROJECT 001",
    title: "Build Your Own RAG Application",
    description:
      "Build a document-based AI assistant that retrieves relevant information from uploaded PDFs and generates contextual responses.",
    technologies: ["Python", "LangChain", "FAISS", "LLMs"],
    status: "placeholder",
    route: "/projects/rag-application",
    githubUrl: "#",
    colabUrl: "#",
  },
  {
    id: "ai-agent",
    identifier: "PROJECT 002",
    title: "Build Your First AI Agent",
    description:
      "Explore how an LLM selects tools, executes actions and uses tool outputs to complete multi-step tasks.",
    technologies: ["Python", "LLMs", "Tool Calling"],
    status: "placeholder",
    route: "/projects/ai-agent",
    githubUrl: "#",
    colabUrl: "#",
  },
];

export const getProjectById = (id) => PROJECTS.find((p) => p.id === id);
