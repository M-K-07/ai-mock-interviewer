/**
 * AI Brain abstraction: supports OpenRouter (free or paid models) and Gemini Text API,
 * with a deterministic structured fallback when API keys are not yet configured.
 */

export async function generateJSON(
  prompt,
  systemPrompt = "You are an expert technical and behavioral interviewer.",
  options = {}
) {
  const openRouterKey = options.apiKey || process.env.OPENROUTER_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (openRouterKey) {
    try {
      const model =
        options.model ||
        process.env.OPENROUTER_MODEL ||
        "nvidia/nemotron-3.5-super-vl:free";
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "Mock Mate",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: `${systemPrompt} Always respond with valid JSON only.` },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
          temperature: 0.4,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) return JSON.parse(extractJson(text));
      }
    } catch (err) {
      console.warn("OpenRouter fallback triggered:", err.message);
    }
  }

  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4,
            },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return JSON.parse(extractJson(text));
      }
    } catch (err) {
      console.warn("Gemini Text fallback triggered:", err.message);
    }
  }

  return null;
}

function extractJson(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return trimmed;
  const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  return match ? match[1].trim() : trimmed;
}

export async function buildTopicPlan(interview) {
  const prompt = `Create a concise 5-topic interview plan for:
Role: ${interview.target_role}
Industry: ${interview.industry}
Type: ${interview.interview_type}
Difficulty: ${interview.difficulty}
Experience: ${interview.experience_level}
Company: ${interview.company_name || "General"}
Resume context: ${interview.resume_summary || "None"}

Return JSON: { "topics": ["Topic 1", "Topic 2", "Topic 3", "Topic 4", "Topic 5"] }`;

  const result = await generateJSON(prompt);
  if (result?.topics?.length) return result.topics;

  if (interview.interview_type === "Behavioral" || interview.interview_type === "HR") {
    return [
      "Background & Motivation",
      "Ownership & Conflict Resolution",
      "Cross-Team Collaboration",
      "Handling Ambiguity & Deadlines",
      "Career Growth & Role Alignment",
    ];
  }

  return [
    `${interview.target_role} Fundamentals`,
    "Real-World Architecture & Tradeoffs",
    "Debugging & Edge Cases",
    "Performance & Scalability",
    "Collaboration & Behavioral Reflection",
  ];
}

export async function evaluateInterviewTranscript({ interview, messages, session }) {
  const transcriptText = messages
    .map((m) => `${m.role === "ai" ? "Interviewer" : "Candidate"}: ${m.transcript}`)
    .join("\n");

  const isTopicMode = interview.mode === "topic";
  const subtopics = session?.topic_plan?.length
    ? session.topic_plan
    : ["Core Concepts", "Practical Application", "Edge Cases & Debugging", "Tradeoffs"];

  const prompt = `Evaluate this ${isTopicMode ? `${interview.topic_name} topic drill` : "mock interview"} transcript for a ${interview.difficulty} ${interview.target_role} (${interview.interview_type}) session.

Evaluation rules:
- Be completely honest, direct, and straightforward. Do NOT sugarcoat weak, vague, or incomplete answers.
- If the candidate gave short, generic, inaccurate, or off-topic answers (or ended early with minimal responses), give a genuinely low score (e.g. 20-55/100) and state plainly what was wrong or missing.
- Only award 80+ when the candidate provided concrete specifics, accurate reasoning, and clear tradeoffs.
- Base every observation strictly on evidence in the transcript.
${isTopicMode ? `- Score each subtopic in [${subtopics.join(", ")}] under "subtopicScores".` : ""}

Transcript:
${transcriptText || "No candidate responses were recorded."}

Return valid JSON with this exact structure:
{
  "overallScore": 58,
  "summary": "2-3 sentence blunt, honest, evidence-based assessment of what worked and what fell short",
  "skillScores": {
    "domainKnowledge": 60,
    "communication": 55,
    "problemSolving": 58,
    "answerRelevance": 65,
    "confidenceAndDelivery": 55
  },
  "subtopicScores": ${
    isTopicMode
      ? `[{ "name": "${subtopics[0]}", "score": 60, "note": "Specific gap or strength" }]`
      : "[]"
  },
  "communicationAnalysis": {
    "clarity": "Direct assessment of clarity",
    "structure": "Direct assessment of answer structure",
    "conciseness": "Direct assessment of pacing and conciseness",
    "observations": ["Specific evidence-based observation 1", "Specific observation 2"]
  },
  "questionEvaluations": [
    {
      "question": "Question asked by interviewer",
      "answer": "What the candidate actually said",
      "score": 58,
      "strengths": ["Concrete strength, or 'None demonstrated' if weak"],
      "missing": ["Specific gap or inaccuracy"],
      "improvedExample": "A concrete, stronger way to answer this exact question..."
    }
  ],
  "improvementRoadmap": [
    { "area": "Communication", "status": "Needs practice", "action": "State your core answer first, then back it up with one concrete example." },
    { "area": "Domain Knowledge", "status": "Developing", "action": "Explain exact mechanisms and tradeoffs instead of high-level buzzwords." }
  ],
  "nextRecommendation": "Direct, specific next practice recommendation based on the biggest weakness observed.",
  "recommendedRole": "${interview.target_role}",
  "recommendedDifficulty": "${interview.difficulty}"
}`;

  const aiResult = await generateJSON(
    prompt,
    "You are a blunt, honest, evidence-based hiring bar evaluator. Never inflate scores or give empty praise."
  );
  if (aiResult && typeof aiResult.overallScore === "number") {
    return aiResult;
  }

  // Honest deterministic fallback when no LLM key is configured
  const pairs = [];
  for (let i = 0; i < messages.length; i++) {
    if (messages[i].role === "ai") {
      const nextUser = messages[i + 1]?.role === "user" ? messages[i + 1].transcript : null;
      if (nextUser) {
        pairs.push({ question: messages[i].transcript, answer: nextUser });
      }
    }
  }

  const questionEvaluations =
    pairs.length > 0
      ? pairs.map((p) => {
          const wordCount = p.answer.trim().split(/\s+/).length;
          const score =
            wordCount < 10
              ? 35
              : wordCount < 25
              ? 52
              : Math.min(86, Math.round(50 + Math.min(wordCount, 70) * 0.5));
          return {
            question: p.question,
            answer: p.answer,
            score,
            strengths:
              wordCount >= 20
                ? ["Addressed the question directly", "Provided some supporting context"]
                : ["Attempted a response"],
            missing:
              wordCount < 20
                ? [
                    "Answer was far too brief to demonstrate competence",
                    "Missing concrete examples, mechanisms, and tradeoffs",
                  ]
                : [
                    "Include specific metrics or measurable outcomes",
                    "Explicitly explain one tradeoff or edge case",
                  ],
            improvedExample: `For "${p.question.slice(0, 60)}...", open with a clear 1-sentence thesis, explain the exact mechanism or decision you made, and close with the measurable result or edge case.`,
          };
        })
      : [
          {
            question: `Opening ${interview.target_role} prompt`,
            answer: "No substantive candidate answer was recorded.",
            score: 25,
            strengths: ["Started the interview session"],
            missing: [
              "No spoken or typed answers were captured",
              "Complete at least 3–4 full Q&A turns for an accurate evaluation",
            ],
            improvedExample:
              "Give a 60–90 second structured introduction covering your role, key projects, and measurable impact.",
          },
        ];

  const avg = Math.round(
    questionEvaluations.reduce((acc, q) => acc + q.score, 0) / questionEvaluations.length
  );

  return {
    overallScore: avg,
    summary:
      avg < 50
        ? `Your ${interview.target_role} session lacked sufficient depth or recorded answers to pass a ${interview.difficulty.toLowerCase()} bar. Focus on giving complete, structured responses with real examples.`
        : `Straightforward ${interview.difficulty.toLowerCase()} ${interview.target_role} session. You covered the basics, but several answers stayed high-level—concrete metrics and explicit tradeoffs are needed to clear a real hiring bar.`,
    skillScores: {
      domainKnowledge: avg,
      communication: Math.max(20, avg - 4),
      problemSolving: Math.max(20, avg - 2),
      answerRelevance: Math.min(92, avg + 4),
      confidenceAndDelivery: Math.max(20, avg - 5),
    },
    subtopicScores: isTopicMode
      ? subtopics.map((st, idx) => ({
          name: st,
          score: Math.max(20, Math.min(95, avg + (idx % 2 === 0 ? 4 : -6))),
          note: avg < 55 ? "Needs deeper practical examples and edge-case reasoning." : "Solid baseline; drill harder edge cases.",
        }))
      : [],
    communicationAnalysis: {
      clarity: avg < 50 ? "Too brief to assess fully" : "Generally clear",
      structure: avg < 50 ? "Needs structured STAR/thesis framing" : "Direct, but lacks consistent structure",
      conciseness: avg < 50 ? "Under-explained" : "Reasonable pacing",
      observations:
        avg < 50
          ? ["Answers were too short or missing", "Speak in full, structured explanations"]
          : [
              "Stayed on topic for most prompts",
              "Lead with your main point before explaining details",
            ],
    },
    questionEvaluations,
    improvementRoadmap: [
      {
        area: "Domain Knowledge",
        status: avg >= 75 ? "Strong" : avg >= 55 ? "Developing" : "Needs practice",
        action: `Back up ${interview.target_role} claims with concrete architecture, code, or execution details.`,
      },
      {
        area: "Communication",
        status: avg >= 75 ? "Strong" : "Needs practice",
        action: "Lead with a 1-sentence thesis, then give 2–3 supporting points and an outcome.",
      },
      {
        area: "Problem Solving",
        status: avg >= 75 ? "Strong" : "Developing",
        action: "Always state the tradeoff you chose and why you rejected alternatives.",
      },
    ],
    nextRecommendation:
      avg < 55
        ? `Re-run a ${interview.difficulty} ${interview.target_role} session and aim for 60–90 second structured answers on each question.`
        : `You covered core ${interview.target_role} topics, but need sharper tradeoff reasoning. Practice an ${
            interview.difficulty === "Beginner" ? "Intermediate" : "Advanced"
          } session next.`,
    recommendedRole: interview.target_role,
    recommendedDifficulty: avg < 55 ? interview.difficulty : interview.difficulty === "Beginner" ? "Intermediate" : "Advanced",
  };
}
