/**
 * Pure library-based resume parser (zero LLM calls).
 * Extracts sections (Summary, Experience, Projects, Education, Skills)
 * and builds a compact structured summary for the AI interviewer.
 */

const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React.js", "React", "Next.js", "Node.js", "Express.js",
  "Python", "Flask", "FastAPI", "Java", "C++", "SQL", "PostgreSQL", "MongoDB", "Redis",
  "AWS", "GCP", "Azure", "Docker", "Kubernetes", "GraphQL", "REST API",
  "LangChain", "CrewAI", "RAG", "FAISS", "Vector Databases", "LLM", "Gemini API",
  "OpenRouter", "Streamlit", "PyTorch", "TensorFlow", "Machine Learning", "Deep Learning",
  "Tailwind CSS", "HTML", "CSS", "Git", "CI/CD", "System Design",
  "Product Management", "Financial Modeling", "Excel", "CRM", "SEO",
];

const SECTION_HEADERS = {
  summary: /^(summary|profile|about|objective)\b/i,
  experience: /^(experience|work experience|employment|internships?)\b/i,
  projects: /^(projects?|personal projects?|key projects?)\b/i,
  education: /^(education|academic|qualifications?)\b/i,
  skills: /^(skills|technical skills|technical proficiencies|key skills|core skills|technologies|tools|core competencies|competencies)\b/i,
};

export function parseResumeText(rawText) {
  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .trim()
    .slice(0, 14000);
  const sections = splitSections(normalized);

  const skills = extractSkills(normalized, sections.skills);
  const experience = extractLines(sections.experience, 8);
  const projects = extractProjectGroups(sections.projects);
  const education = extractLines(sections.education, 4);

  const summaryParts = [];
  if (sections.summary.length) {
    summaryParts.push(`Summary: ${sections.summary.join(" ").slice(0, 180)}`);
  }
  if (skills.length) {
    summaryParts.push(`Skills: ${skills.join(", ")}`);
  }
  if (experience.length) {
    const roles = experience.filter((l) => l.includes("|")).slice(0, 3);
    summaryParts.push(
      `Experience: ${(roles.length ? roles : experience.slice(0, 2)).join(" | ")}`
    );
  }
  if (projects.length) {
    summaryParts.push(`Projects: ${projects.join(" ; ")}`);
  }
  const experienceSummary = summaryParts.join("\n").slice(0, 950);

  return {
    skills,
    experience,
    projects,
    education,
    experienceSummary,
    highlights: projects.length ? projects : experience.slice(0, 4),
  };
}

function splitSections(text) {
  const buckets = {
    header: [],
    summary: [],
    experience: [],
    projects: [],
    education: [],
    skills: [],
  };

  let current = "header";
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    let matched = false;
    if (line.length <= 40) {
      for (const [key, regex] of Object.entries(SECTION_HEADERS)) {
        if (regex.test(line)) {
          current = key;
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      buckets[current].push(line);
    }
  }
  return buckets;
}

function extractLines(lines, limit) {
  return lines
    .map((l) => l.replace(/^[•\-*]\s*/, "").trim())
    .filter((l) => l.length > 10)
    .slice(0, limit);
}

function extractProjectGroups(lines) {
  const cleaned = lines
    .map((l) => l.replace(/^[•\-*]\s*/, "").trim())
    .filter((l) => l.length > 8);

  const groups = [];
  let current = null;

  for (const line of cleaned) {
    if (line.includes("|")) {
      if (current) groups.push(current);
      current = { title: line.replace(/\s+(Preview|Source Code)$/i, "").trim(), detail: "" };
    } else if (current && !current.detail) {
      current.detail = line;
    } else if (!current) {
      groups.push({ title: line, detail: "" });
    }
  }
  if (current) groups.push(current);

  return groups
    .map((g) => (g.detail ? `${g.title} — ${g.detail}` : g.title))
    .slice(0, 6);
}

function extractSkills(fullText, skillLines) {
  const found = new Set();

  // 1. Parse explicit SKILLS section items (e.g. "Frontend : HTML, CSS, React.js")
  for (const line of skillLines) {
    const afterColon = line.includes(":") ? line.split(":").slice(1).join(":") : line;
    for (const token of afterColon.split(/[,|•/]/)) {
      const clean = token.trim();
      if (clean.length >= 2 && clean.length <= 32) {
        found.add(clean);
      }
    }
  }

  // 2. Match known skills across full text
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const boundaryPattern = new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "i");
    if (boundaryPattern.test(fullText)) {
      found.add(skill);
    }
  }

  return Array.from(found)
    .filter((skill) => !/^--?\s*\d+\s+of\s+\d+\s*--?$/i.test(skill))
    .slice(0, 24);
}
