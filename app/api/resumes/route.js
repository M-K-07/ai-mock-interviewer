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

  const arrayBuf = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  const uint8 = new Uint8Array(arrayBuf);
  const lowerName = file.name.toLowerCase();
  let rawText = "";
  let parseError = "";

  if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
    try {
      const { extractText } = await import("unpdf");
      const result = await extractText(uint8, { mergePages: true });
      rawText = (Array.isArray(result.text) ? result.text.join("\n") : result.text || "").trim();
    } catch (err) {
      parseError = err.message;
      console.warn("unpdf error:", err.message);
    }
  } else if (lowerName.endsWith(".docx")) {
    try {
      rawText = extractDocxText(buffer);
    } catch (err) {
      parseError = err.message;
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
          parseError
            ? `Could not parse PDF (${parseError}).`
            : "This PDF appears to be an image-only scan with no selectable text layer. Please export as a text-based PDF, DOCX, or TXT.",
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
