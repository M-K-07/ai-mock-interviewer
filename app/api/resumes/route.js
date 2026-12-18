import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { saveResume, upsertUser } from "@/lib/db";
import { parseResumeText } from "@/lib/resume-parser";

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

  if (lowerName.endsWith(".pdf")) {
    try {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      const parsed = await parser.getText();
      rawText = (parsed.text || "").trim();
      if (typeof parser.destroy === "function") {
        await parser.destroy();
      }
    } catch (err) {
      console.warn("pdf-parse error:", err.message);
    }

    // Fallback for image-only / canvas-exported PDFs (e.g. Skia/Chrome XObject Image PDFs)
    if (rawText.length < 30 && process.env.GEMINI_API_KEY) {
      rawText = await extractImagePdfText(buffer, process.env.GEMINI_API_KEY);
    }
  } else if (lowerName.endsWith(".docx")) {
    try {
      rawText = extractDocxText(buffer);
    } catch (err) {
      console.warn("DOCX parse error:", err.message);
    }
  } else {
    rawText = buffer.toString("utf8");
  }

  rawText = rawText.replace(/\r\n/g, "\n").trim().slice(0, 14000);

  if (!rawText || rawText.length < 20 || rawText.startsWith("%PDF-")) {
    return NextResponse.json(
      {
        error:
          "Could not extract readable text from this file. If it is a scanned/image PDF, ensure it is clear or upload a text-based PDF, DOCX, or TXT.",
      },
      { status: 422 }
    );
  }

  const parsedProfile = parseResumeText(rawText);

  const id = `res_${crypto.randomUUID().slice(0, 12)}`;
  const saved = await saveResume(userId, {
    id,
    fileName: file.name,
    rawText,
    parsedProfile,
  });

  return NextResponse.json({ resume: saved });
}

async function extractImagePdfText(buffer, geminiKey) {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType: "application/pdf",
                    data: buffer.toString("base64"),
                  },
                },
                {
                  text: "Extract all text from this resume verbatim, preserving section headers (SUMMARY, EXPERIENCE, EDUCATION, PROJECTS, SKILLS) on their own lines. Return plain text only, no markdown.",
                },
              ],
            },
          ],
          generationConfig: { temperature: 0 },
        }),
      }
    );
    if (!res.ok) return "";
    const data = await res.json();
    return (data.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
  } catch (err) {
    console.warn("Image PDF OCR fallback failed:", err.message);
    return "";
  }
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
