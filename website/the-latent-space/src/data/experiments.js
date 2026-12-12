export const EXPERIMENTS = [
  {
    id: "TLS-ML-001",
    title: "Building Your First End-to-End Machine Learning Pipeline",
    category: "Machine Learning Foundations",
    description:
      "Explore the complete machine learning workflow through a hands-on regression experiment, from understanding raw data to evaluating model predictions.",
    difficulty: "Beginner",
    readTime: "45–60 min",
    colabUrl: "https://colab.research.google.com/github/thelatentspace-ailab/the-latent-space/blob/main/experiments/001-first-machine-learning-pipeline/notebook.ipynb",
    githubUrl: "https://github.com/thelatentspace-ailab/the-latent-space/tree/main/experiments/001-first-machine-learning-pipeline",
    route: "/experiments/ml-pipeline-001",
    tags: ["BEGINNER", "MACHINE LEARNING", "REGRESSION", "45-60 MIN"],
  },
  {
    id: "TLS-001",
    title: "How Does an LLM Actually Read Your Text?",
    category: "LLM Fundamentals",
    description:
      "Explore how sentences are broken into tokens and transformed into numerical representations before language models process them.",
    difficulty: "Beginner",
    readTime: "10 min",
    colabUrl: "#",
    githubUrl: "#",
    route: "/experiments/tls-001",
    tags: ["BEGINNER", "LLM FUNDAMENTALS", "10 MIN"],
  },
  {
    id: "TLS-002",
    title: "Exploring Embeddings",
    category: "LLM Fundamentals",
    description:
      "See how words and sentences are turned into vectors that capture meaning, and how semantic similarity is measured.",
    difficulty: "Beginner",
    readTime: "12 min",
    colabUrl: "#",
    githubUrl: "#",
    route: "/experiments/tls-002",
    tags: ["BEGINNER", "EMBEDDINGS", "12 MIN"],
  },
  {
    id: "TLS-003",
    title: "Why Do LLMs Hallucinate?",
    category: "AI Security",
    description:
      "Investigate why language models generate confident but incorrect information and how to detect it.",
    difficulty: "Intermediate",
    readTime: "15 min",
    colabUrl: "#",
    githubUrl: "#",
    route: "/experiments/tls-003",
    tags: ["INTERMEDIATE", "HALLUCINATION", "15 MIN"],
  },
  {
    id: "TLS-004",
    title: "Understanding Attention Mechanisms",
    category: "LLM Fundamentals",
    description:
      "Visualise how the transformer attention mechanism decides which parts of your input matter most.",
    difficulty: "Intermediate",
    readTime: "18 min",
    colabUrl: "#",
    githubUrl: "#",
    route: "/experiments/tls-004",
    tags: ["INTERMEDIATE", "ATTENTION", "18 MIN"],
  },
  {
    id: "TLS-005",
    title: "Building Your Own RAG Application",
    category: "Generative AI",
    description:
      "Build a document-based AI assistant that retrieves relevant information from uploaded PDFs.",
    difficulty: "Advanced",
    readTime: "25 min",
    colabUrl: "#",
    githubUrl: "#",
    route: "/projects/rag-application",
    tags: ["ADVANCED", "RAG", "25 MIN"],
  },
  {
    id: "TLS-006",
    title: "Can a PDF Manipulate Your AI Assistant?",
    category: "AI Security",
    description:
      "Explore indirect prompt injection and how malicious documents can influence LLM behaviour.",
    difficulty: "Intermediate",
    readTime: "14 min",
    colabUrl: "#",
    githubUrl: "#",
    route: "/experiments/tls-006",
    tags: ["INTERMEDIATE", "PROMPT INJECTION", "14 MIN"],
  },
  {
    id: "TLS-007",
    title: "Free AI Tools Worth Exploring",
    category: "Generative AI",
    description:
      "A curated list of open and free tools for AI experimentation, from inference to evaluation.",
    difficulty: "Beginner",
    readTime: "8 min",
    colabUrl: "#",
    githubUrl: "#",
    route: "/experiments/tls-007",
    tags: ["BEGINNER", "TOOLS", "8 MIN"],
  },
  {
    id: "TLS-008",
    title: "Understanding AI Agents",
    category: "AI Agents",
    description:
      "Discover how LLMs interact with tools, maintain memory and execute complex multi-step tasks.",
    difficulty: "Advanced",
    readTime: "20 min",
    colabUrl: "#",
    githubUrl: "#",
    route: "/projects/ai-agent",
    tags: ["ADVANCED", "AI AGENTS", "20 MIN"],
  },
];

export const getExperimentById = (id) =>
  EXPERIMENTS.find((exp) => exp.id === id);

export const getExperimentBySlug = (slug) =>
  EXPERIMENTS.find((exp) => exp.route === `/experiments/${slug}`);
