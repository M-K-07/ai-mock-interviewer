import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { saveResume, upsertUser } from "@/lib/db";

export async function POST(req) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await currentUser();
  await upsertUser({
    id: userId,
    email: user?.emailAddresses?.[0]?.emailAddress || `${userId}@example.com`,
    fullName: user?.fullName || null,
  });

  const formData = await req.formData();
  const file = formData.get("file");
  if (!file) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "File exceeds 5MB limit" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const lowerName = file.name.toLowerCase();
  let rawText = "";

  try {
    if (lowerName.endsWith(".pdf")) {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      const parsed = await parser.getText();
      rawText = parsed.text || "";
      if (typeof parser.destroy === "function") {
        await parser.destroy();
      }
    } else if (lowerName.endsWith(".docx")) {
      rawText = extractDocxText(buffer);
    } else {
      rawText = buffer.toString("utf8");
    }
  } catch (err) {
    console.warn("Resume parse error:", err.message);
    rawText = buffer
      .toString("utf8")
      .replace(/[^\x20-\x7E\n]/g, " ")
      .replace(/\s+/g, " ");
  }

  rawText = rawText.replace(/\r\n/g, "\n").trim().slice(0, 14000);

  if (!rawText || rawText.length < 20) {
    return NextResponse.json(
      { error: "Could not extract readable text from this file. Try a text-based PDF, DOCX, or TXT." },
      { status: 422 }
    );
  }

  // Pure library-based extraction (zero LLM calls)
  const skills = extractKeywords(rawText);
  const projects = extractProjects(rawText);
  const experienceSummary = extractSummary(rawText);

  const parsedProfile = {
    skills,
    projects,
    experienceSummary,
    highlights: projects.length ? projects : ["Parsed directly from resume"],
  };

  const id = `res_${crypto.randomUUID().slice(0, 12)}`;
  const saved = await saveResume(userId, {
    id,
    fileName: file.name,
    rawText,
    parsedProfile,
  });

  return NextResponse.json({ resume: saved });
}

function extractDocxText(buffer) {
  const zlib = require("zlib");
  let pos = 0;
  while (pos < buffer.length - 30) {
    if (buffer.readUInt32LE(pos) !== 0x04034b50) {
      pos++;
      continue;
    }
    const compression = buffer.readUInt16LE(pos + 8);
    const compSize = buffer.readUInt32LE(pos + 18);
    const nameLen = buffer.readUInt16LE(pos + 26);
    const extraLen = buffer.readUInt16LE(pos + 28);
    const name = buffer.toString("utf8", pos + 30, pos + 30 + nameLen);
    const dataStart = pos + 30 + nameLen + extraLen;
    if (name === "word/document.xml" && compSize > 0) {
      const slice = buffer.subarray(dataStart, dataStart + compSize);
      const xml =
        compression === 8
          ? zlib.inflateRawSync(slice).toString("utf8")
          : slice.toString("utf8");
      return xml
        .replace(/<\/w:p>/g, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }
    pos = dataStart + Math.max(1, compSize);
  }
  return "";
}

function extractSummary(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 480 ? `${clean.slice(0, 480)}...` : clean;
}

function extractProjects(text) {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 18 && l.length < 140);
  const projectLines = lines.filter((l) =>
    /(built|developed|designed|created|implemented|led|architected|project)/i.test(l)
  );
  return projectLines.slice(0, 4);
}

function extractKeywords(text) {
  const known = [
    "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python",
    "PyTorch", "TensorFlow", "PostgreSQL", "SQL", "MongoDB", "Redis",
    "AWS", "GCP", "Azure", "Docker", "Kubernetes", "GraphQL",
    "FastAPI", "LangChain", "RAG", "LLM", "Machine Learning", "Deep Learning",
    "Product Management", "Financial Modeling", "Excel", "CRM", "SEO",
    "System Design", "CI/CD", "Tailwind", "Git", "REST API",
  ];
  const lower = text.toLowerCase();
  const found = known.filter((k) => lower.includes(k.toLowerCase()));
  return found.length ? found.slice(0, 12) : ["Communication", "Problem Solving", "Execution"];
}
