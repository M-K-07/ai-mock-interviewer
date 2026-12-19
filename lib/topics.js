export const TOPIC_CATEGORIES = [
  "All",
  "Languages",
  "Databases",
  "Frontend",
  "Backend",
  "Data",
  "DevOps",
];

export const TOPIC_LIBRARY = [
  {
    id: "sql",
    code: "SQL",
    name: "SQL",
    category: "Databases",
    tagline: "Joins, indexing, query design",
    subtopics: ["Joins & Relationships", "Indexing & Query Plans", "Window Functions", "Aggregation & CTEs", "Schema Design"],
    keywords: ["sql", "postgresql", "mysql", "sqlite", "database"],
  },
  {
    id: "python",
    code: "Py",
    name: "Python",
    category: "Languages",
    tagline: "Core language, data structures",
    subtopics: ["Data Structures", "Generators & Decorators", "Asyncio & Concurrency", "Memory & GIL", "Error Handling"],
    keywords: ["python", "django", "flask", "fastapi"],
  },
  {
    id: "react",
    code: "Re",
    name: "React",
    category: "Frontend",
    tagline: "Hooks, state, rendering",
    subtopics: ["Hooks & Effects", "State Management", "Rendering & Reconciliation", "Performance Optimization", "Server Components"],
    keywords: ["react", "react.js", "next.js", "nextjs"],
  },
  {
    id: "javascript",
    code: "JS",
    name: "JavaScript",
    category: "Languages",
    tagline: "Closures, async, the event loop",
    subtopics: ["Closures & Scope", "Event Loop & Promises", "Prototypes & `this`", "Memory & Performance", "ES6+ Patterns"],
    keywords: ["javascript", "typescript", "js"],
  },
  {
    id: "nodejs",
    code: "No",
    name: "Node.js",
    category: "Backend",
    tagline: "APIs, streams, performance",
    subtopics: ["Event Loop & Non-blocking I/O", "REST & API Design", "Streams & Buffers", "Auth & Security", "Error Handling"],
    keywords: ["node.js", "node", "express.js", "express"],
  },
  {
    id: "java",
    code: "Ja",
    name: "Java",
    category: "Languages",
    tagline: "OOP, collections, concurrency",
    subtopics: ["OOP & Design Patterns", "Collections Framework", "Multithreading & Concurrency", "JVM & Garbage Collection", "Streams API"],
    keywords: ["java", "spring"],
  },
  {
    id: "data-structures",
    code: "DS",
    name: "Data structures",
    category: "Data",
    tagline: "Arrays, trees, graphs",
    subtopics: ["Arrays & Hash Maps", "Trees & BST", "Graphs & Traversal", "Dynamic Programming", "Time & Space Complexity"],
    keywords: ["data structures", "algorithms", "dsa"],
  },
  {
    id: "system-design",
    code: "SD",
    name: "System design",
    category: "Backend",
    tagline: "Scaling, caching, trade-offs",
    subtopics: ["Load Balancing & Caching", "Database Sharding & Replication", "Queues & Async Processing", "Rate Limiting", "Observability"],
    keywords: ["system design", "microservices", "redis", "kafka"],
  },
  {
    id: "git",
    code: "Gi",
    name: "Git",
    category: "DevOps",
    tagline: "Branching, rebasing, workflows",
    subtopics: ["Branching & Merging", "Rebasing vs Merging", "Conflict Resolution", "Bisect & Recovery", "CI Workflows"],
    keywords: ["git", "github"],
  },
  {
    id: "docker",
    code: "Do",
    name: "Docker",
    category: "DevOps",
    tagline: "Images, containers, networking",
    subtopics: ["Dockerfile & Layers", "Multi-stage Builds", "Networking & Volumes", "Security & Rootless", "Compose & Debugging"],
    keywords: ["docker", "kubernetes", "containers"],
  },
  {
    id: "statistics",
    code: "St",
    name: "Statistics",
    category: "Data",
    tagline: "Probability, testing, inference",
    subtopics: ["Probability & Distributions", "Hypothesis & A/B Testing", "Regression & Correlation", "Bias & Variance", "Bayesian Reasoning"],
    keywords: ["statistics", "machine learning", "data analyst"],
  },
];

export const QUICK_DURATIONS = [10, 15, 20];

export const PROJECT_SETTINGS = [
  { id: "Off", desc: "Topic questions only" },
  { id: "When relevant", desc: "1–3 natural checks" },
  { id: "Often", desc: "Ground most questions" },
];

export function suggestTopicsFromSkills(skills = []) {
  if (!skills.length) return TOPIC_LIBRARY.slice(0, 3);
  const lowerSkills = skills.map((s) => s.toLowerCase());
  const matched = TOPIC_LIBRARY.filter((t) =>
    t.keywords.some((kw) => lowerSkills.some((sk) => sk.includes(kw) || kw.includes(sk)))
  );
  return (matched.length ? matched : TOPIC_LIBRARY).slice(0, 3);
}

export function findTopicMeta(name) {
  if (!name) return null;
  const lower = name.toLowerCase();
  return (
    TOPIC_LIBRARY.find((t) => t.name.toLowerCase() === lower || t.id === lower) || {
      id: lower.replace(/\s+/g, "-"),
      code: name.slice(0, 2).toUpperCase(),
      name,
      category: "Custom",
      tagline: "Custom topic drill",
      subtopics: [
        `${name} Core Fundamentals`,
        `${name} Practical Patterns`,
        `${name} Debugging & Edge Cases`,
        `${name} Performance & Tradeoffs`,
      ],
    }
  );
}
