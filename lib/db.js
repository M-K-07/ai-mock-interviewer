import { neon } from "@neondatabase/serverless";

let sqlClient = null;
let schemaInitialized = false;

// In-memory fallback when DATABASE_URL is not configured yet
const memoryStore = {
  users: new Map(),
  profiles: new Map(),
  resumes: new Map(),
  interviews: new Map(),
  sessions: new Map(),
  messages: new Map(),
  evaluations: new Map(),
  reports: new Map(),
  customTopics: new Map(),
};

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

export function getSql() {
  if (!process.env.DATABASE_URL) return null;
  if (!sqlClient) {
    sqlClient = neon(process.env.DATABASE_URL);
  }
  return sqlClient;
}

export async function ensureSchema() {
  const migrationUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!migrationUrl || schemaInitialized) return;
  const sql = neon(migrationUrl);

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      full_name TEXT,
      plan TEXT NOT NULL DEFAULT 'free',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS candidate_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT,
      current_status TEXT,
      experience_level TEXT,
      industry TEXT,
      target_career TEXT,
      preferred_language TEXT DEFAULT 'English',
      career_goal TEXT,
      audio_settings JSONB DEFAULT '{"autoVad": true, "bargeIn": true}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS resumes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      raw_text TEXT NOT NULL,
      parsed_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS interviews (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_role TEXT NOT NULL,
      industry TEXT NOT NULL,
      interview_type TEXT NOT NULL,
      experience_level TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 30,
      personality TEXT NOT NULL DEFAULT 'Professional',
      language TEXT NOT NULL DEFAULT 'English',
      feedback_depth TEXT NOT NULL DEFAULT 'Detailed',
      resume_id TEXT REFERENCES resumes(id) ON DELETE SET NULL,
      resume_summary TEXT,
      company_name TEXT,
      company_website TEXT,
      job_description TEXT,
      mode TEXT NOT NULL DEFAULT 'role',
      topic_name TEXT,
      project_setting TEXT DEFAULT 'When relevant',
      selected_projects JSONB NOT NULL DEFAULT '[]'::jsonb,
      scheduled_at TIMESTAMPTZ,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE interviews ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'role'`;
  await sql`ALTER TABLE interviews ADD COLUMN IF NOT EXISTS topic_name TEXT`;
  await sql`ALTER TABLE interviews ADD COLUMN IF NOT EXISTS project_setting TEXT DEFAULT 'When relevant'`;
  await sql`ALTER TABLE interviews ADD COLUMN IF NOT EXISTS selected_projects JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await sql`
    CREATE TABLE IF NOT EXISTS custom_topics (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Custom',
      subtopics JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS interview_sessions (
      id TEXT PRIMARY KEY,
      interview_id TEXT NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending',
      current_topic TEXT,
      questions_asked INTEGER NOT NULL DEFAULT 0,
      topics_covered JSONB NOT NULL DEFAULT '[]'::jsonb,
      topic_plan JSONB NOT NULL DEFAULT '[]'::jsonb,
      started_at TIMESTAMPTZ,
      ended_at TIMESTAMPTZ,
      elapsed_seconds INTEGER NOT NULL DEFAULT 0,
      consent_given BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS interview_messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      transcript TEXT NOT NULL,
      topic TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS answer_evaluations (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
      question_index INTEGER NOT NULL,
      question_text TEXT NOT NULL,
      answer_text TEXT NOT NULL,
      score INTEGER NOT NULL,
      strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
      missing_points JSONB NOT NULL DEFAULT '[]'::jsonb,
      improved_example TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS interview_reports (
      session_id TEXT PRIMARY KEY REFERENCES interview_sessions(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      overall_score INTEGER NOT NULL,
      summary TEXT NOT NULL,
      skill_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
      subtopic_scores JSONB NOT NULL DEFAULT '[]'::jsonb,
      communication_analysis JSONB NOT NULL DEFAULT '{}'::jsonb,
      improvement_roadmap JSONB NOT NULL DEFAULT '[]'::jsonb,
      next_recommendation TEXT NOT NULL,
      recommended_role TEXT,
      recommended_difficulty TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE interview_reports ADD COLUMN IF NOT EXISTS subtopic_scores JSONB NOT NULL DEFAULT '[]'::jsonb`;

  schemaInitialized = true;
}

export async function upsertUser({ id, email, fullName }) {
  const sql = getSql();
  if (!sql) {
    const existing = memoryStore.users.get(id) || { id, plan: "free", created_at: new Date().toISOString() };
    const updated = { ...existing, email, full_name: fullName || existing.full_name };
    memoryStore.users.set(id, updated);
    return updated;
  }
  await ensureSchema();
  const rows = await sql`
    INSERT INTO users (id, email, full_name)
    VALUES (${id}, ${email}, ${fullName || null})
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, users.full_name),
      updated_at = NOW()
    RETURNING *
  `;
  return rows[0];
}

export async function getCandidateProfile(userId) {
  const sql = getSql();
  if (!sql) {
    return memoryStore.profiles.get(userId) || null;
  }
  await ensureSchema();
  const rows = await sql`SELECT * FROM candidate_profiles WHERE user_id = ${userId} LIMIT 1`;
  return rows[0] || null;
}

export async function saveCandidateProfile(userId, profile) {
  const sql = getSql();
  if (!sql) {
    const saved = { user_id: userId, ...profile, updated_at: new Date().toISOString() };
    memoryStore.profiles.set(userId, saved);
    return saved;
  }
  await ensureSchema();
  const rows = await sql`
    INSERT INTO candidate_profiles (
      user_id, full_name, current_status, experience_level,
      industry, target_career, preferred_language, career_goal, audio_settings
    )
    VALUES (
      ${userId}, ${profile.full_name || null}, ${profile.current_status || null},
      ${profile.experience_level || null}, ${profile.industry || null},
      ${profile.target_career || null}, ${profile.preferred_language || "English"},
      ${profile.career_goal || null}, ${JSON.stringify(profile.audio_settings || { autoVad: true, bargeIn: true })}::jsonb
    )
    ON CONFLICT (user_id) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      current_status = EXCLUDED.current_status,
      experience_level = EXCLUDED.experience_level,
      industry = EXCLUDED.industry,
      target_career = EXCLUDED.target_career,
      preferred_language = EXCLUDED.preferred_language,
      career_goal = EXCLUDED.career_goal,
      audio_settings = EXCLUDED.audio_settings,
      updated_at = NOW()
    RETURNING *
  `;
  return rows[0];
}

export async function saveResume(userId, { id, fileName, rawText, parsedProfile }) {
  const sql = getSql();
  if (!sql) {
    const row = {
      id,
      user_id: userId,
      file_name: fileName,
      raw_text: rawText,
      parsed_profile: parsedProfile,
      created_at: new Date().toISOString(),
    };
    memoryStore.resumes.set(id, row);
    return row;
  }
  await ensureSchema();
  const rows = await sql`
    INSERT INTO resumes (id, user_id, file_name, raw_text, parsed_profile)
    VALUES (${id}, ${userId}, ${fileName}, ${rawText}, ${JSON.stringify(parsedProfile)}::jsonb)
    RETURNING *
  `;
  return rows[0];
}

export async function createInterviewWithSession(userId, payload) {
  const interviewId = `int_${crypto.randomUUID().slice(0, 12)}`;
  const sessionId = `ses_${crypto.randomUUID().slice(0, 12)}`;
  const status = payload.scheduled_at ? "scheduled" : "pending";

  const sql = getSql();
  if (!sql) {
    const interview = {
      id: interviewId,
      user_id: userId,
      ...payload,
      status,
      created_at: new Date().toISOString(),
    };
    const session = {
      id: sessionId,
      interview_id: interviewId,
      user_id: userId,
      status,
      current_topic: payload.topic_plan?.[0] || payload.target_role,
      questions_asked: 0,
      topics_covered: [],
      topic_plan: payload.topic_plan || [],
      elapsed_seconds: 0,
      consent_given: false,
      created_at: new Date().toISOString(),
    };
    memoryStore.interviews.set(interviewId, interview);
    memoryStore.sessions.set(sessionId, session);
    return { interview, session };
  }

  await ensureSchema();
  const [interview] = await sql`
    INSERT INTO interviews (
      id, user_id, target_role, industry, interview_type,
      experience_level, difficulty, duration_minutes, personality,
      language, feedback_depth, resume_id, resume_summary,
      company_name, company_website, job_description,
      mode, topic_name, project_setting, selected_projects,
      scheduled_at, status
    )
    VALUES (
      ${interviewId}, ${userId}, ${payload.target_role}, ${payload.industry}, ${payload.interview_type},
      ${payload.experience_level}, ${payload.difficulty}, ${Number(payload.duration_minutes) || 30},
      ${payload.personality || "Professional"}, ${payload.language || "English"},
      ${payload.feedback_depth || "Detailed"}, ${payload.resume_id || null},
      ${payload.resume_summary || null}, ${payload.company_name || null},
      ${payload.company_website || null}, ${payload.job_description || null},
      ${payload.mode || "role"}, ${payload.topic_name || null},
      ${payload.project_setting || "When relevant"},
      ${JSON.stringify(payload.selected_projects || [])}::jsonb,
      ${payload.scheduled_at || null}, ${status}
    )
    RETURNING *
  `;

  const [session] = await sql`
    INSERT INTO interview_sessions (
      id, interview_id, user_id, status, current_topic, topic_plan
    )
    VALUES (
      ${sessionId}, ${interviewId}, ${userId}, ${status},
      ${payload.topic_plan?.[0] || payload.target_role},
      ${JSON.stringify(payload.topic_plan || [])}::jsonb
    )
    RETURNING *
  `;

  return { interview, session };
}

export async function getSessionWithInterview(sessionId, userId) {
  const sql = getSql();
  if (!sql) {
    const session = memoryStore.sessions.get(sessionId);
    if (!session || session.user_id !== userId) return null;
    const interview = memoryStore.interviews.get(session.interview_id);
    const messages = memoryStore.messages.get(sessionId) || [];
    const report = memoryStore.reports.get(sessionId) || null;
    const evaluations = memoryStore.evaluations.get(sessionId) || [];
    return { session, interview, messages, report, evaluations };
  }

  await ensureSchema();
  const rows = await sql`
    SELECT s.*, row_to_json(i.*) AS interview_data
    FROM interview_sessions s
    JOIN interviews i ON i.id = s.interview_id
    WHERE s.id = ${sessionId} AND s.user_id = ${userId}
    LIMIT 1
  `;
  if (!rows[0]) return null;
  const { interview_data, ...session } = rows[0];
  const messages = await sql`
    SELECT * FROM interview_messages WHERE session_id = ${sessionId} ORDER BY created_at ASC
  `;
  const reports = await sql`
    SELECT * FROM interview_reports WHERE session_id = ${sessionId} LIMIT 1
  `;
  const evaluations = await sql`
    SELECT * FROM answer_evaluations WHERE session_id = ${sessionId} ORDER BY question_index ASC
  `;
  return {
    session,
    interview: interview_data,
    messages,
    report: reports[0] || null,
    evaluations,
  };
}

export async function updateSessionState(sessionId, userId, patch) {
  const sql = getSql();
  if (!sql) {
    const s = memoryStore.sessions.get(sessionId);
    if (!s || s.user_id !== userId) return null;
    const updated = { ...s, ...patch };
    memoryStore.sessions.set(sessionId, updated);
    if (patch.status && memoryStore.interviews.has(s.interview_id)) {
      const iv = memoryStore.interviews.get(s.interview_id);
      memoryStore.interviews.set(s.interview_id, { ...iv, status: patch.status });
    }
    return updated;
  }

  await ensureSchema();
  const rows = await sql`
    UPDATE interview_sessions
    SET
      status = COALESCE(${patch.status || null}, status),
      consent_given = COALESCE(${patch.consent_given ?? null}, consent_given),
      elapsed_seconds = COALESCE(${patch.elapsed_seconds ?? null}, elapsed_seconds),
      questions_asked = COALESCE(${patch.questions_asked ?? null}, questions_asked),
      current_topic = COALESCE(${patch.current_topic || null}, current_topic),
      started_at = COALESCE(${patch.started_at || null}, started_at),
      ended_at = COALESCE(${patch.ended_at || null}, ended_at)
    WHERE id = ${sessionId} AND user_id = ${userId}
    RETURNING *
  `;
  if (patch.status && rows[0]) {
    await sql`
      UPDATE interviews SET status = ${patch.status}
      WHERE id = ${rows[0].interview_id} AND user_id = ${userId}
    `;
  }
  return rows[0] || null;
}

export async function appendMessage(sessionId, { role, transcript, topic }) {
  const id = `msg_${crypto.randomUUID().slice(0, 12)}`;
  const sql = getSql();
  if (!sql) {
    const list = memoryStore.messages.get(sessionId) || [];
    const msg = { id, session_id: sessionId, role, transcript, topic: topic || null, created_at: new Date().toISOString() };
    list.push(msg);
    memoryStore.messages.set(sessionId, list);
    return msg;
  }
  await ensureSchema();
  const rows = await sql`
    INSERT INTO interview_messages (id, session_id, role, transcript, topic)
    VALUES (${id}, ${sessionId}, ${role}, ${transcript}, ${topic || null})
    RETURNING *
  `;
  return rows[0];
}

export async function saveEvaluationAndReport(sessionId, userId, evaluationResult) {
  const sql = getSql();
  if (!sql) {
    const evalRows = (evaluationResult.questionEvaluations || []).map((q, idx) => ({
      id: `eval_${idx}_${sessionId}`,
      session_id: sessionId,
      question_index: idx + 1,
      question_text: q.question,
      answer_text: q.answer,
      score: q.score,
      strengths: q.strengths,
      missing_points: q.missing,
      improved_example: q.improvedExample,
    }));
    memoryStore.evaluations.set(sessionId, evalRows);
    const reportRow = {
      session_id: sessionId,
      user_id: userId,
      overall_score: evaluationResult.overallScore,
      summary: evaluationResult.summary,
      skill_scores: evaluationResult.skillScores,
      subtopic_scores: evaluationResult.subtopicScores || [],
      communication_analysis: evaluationResult.communicationAnalysis,
      improvement_roadmap: evaluationResult.improvementRoadmap,
      next_recommendation: evaluationResult.nextRecommendation,
      recommended_role: evaluationResult.recommendedRole,
      recommended_difficulty: evaluationResult.recommendedDifficulty,
      created_at: new Date().toISOString(),
    };
    memoryStore.reports.set(sessionId, reportRow);
    return { report: reportRow, evaluations: evalRows };
  }

  await ensureSchema();
  await sql`DELETE FROM answer_evaluations WHERE session_id = ${sessionId}`;
  const evalRows = [];
  for (let i = 0; i < (evaluationResult.questionEvaluations || []).length; i++) {
    const q = evaluationResult.questionEvaluations[i];
    const id = `eval_${crypto.randomUUID().slice(0, 10)}`;
    const [row] = await sql`
      INSERT INTO answer_evaluations (
        id, session_id, question_index, question_text, answer_text,
        score, strengths, missing_points, improved_example
      )
      VALUES (
        ${id}, ${sessionId}, ${i + 1}, ${q.question}, ${q.answer},
        ${q.score}, ${JSON.stringify(q.strengths || [])}::jsonb,
        ${JSON.stringify(q.missing || [])}::jsonb, ${q.improvedExample || ""}
      )
      RETURNING *
    `;
    evalRows.push(row);
  }

  const [reportRow] = await sql`
    INSERT INTO interview_reports (
      session_id, user_id, overall_score, summary, skill_scores, subtopic_scores,
      communication_analysis, improvement_roadmap, next_recommendation,
      recommended_role, recommended_difficulty
    )
    VALUES (
      ${sessionId}, ${userId}, ${evaluationResult.overallScore},
      ${evaluationResult.summary}, ${JSON.stringify(evaluationResult.skillScores)}::jsonb,
      ${JSON.stringify(evaluationResult.subtopicScores || [])}::jsonb,
      ${JSON.stringify(evaluationResult.communicationAnalysis)}::jsonb,
      ${JSON.stringify(evaluationResult.improvementRoadmap)}::jsonb,
      ${evaluationResult.nextRecommendation},
      ${evaluationResult.recommendedRole || null},
      ${evaluationResult.recommendedDifficulty || null}
    )
    ON CONFLICT (session_id) DO UPDATE SET
      overall_score = EXCLUDED.overall_score,
      summary = EXCLUDED.summary,
      skill_scores = EXCLUDED.skill_scores,
      subtopic_scores = EXCLUDED.subtopic_scores,
      communication_analysis = EXCLUDED.communication_analysis,
      improvement_roadmap = EXCLUDED.improvement_roadmap,
      next_recommendation = EXCLUDED.next_recommendation
    RETURNING *
  `;

  return { report: reportRow, evaluations: evalRows };
}

export async function listUserInterviews(userId) {
  const sql = getSql();
  if (!sql) {
    const items = [];
    for (const iv of memoryStore.interviews.values()) {
      if (iv.user_id !== userId) continue;
      let session = null;
      for (const s of memoryStore.sessions.values()) {
        if (s.interview_id === iv.id) {
          session = s;
          break;
        }
      }
      const report = session ? memoryStore.reports.get(session.id) : null;
      items.push({
        ...iv,
        session_id: session?.id || null,
        session_status: session?.status || iv.status,
        overall_score: report?.overall_score ?? null,
        skill_scores: report?.skill_scores ?? null,
      });
    }
    return items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  await ensureSchema();
  const rows = await sql`
    SELECT
      i.*,
      s.id AS session_id,
      s.status AS session_status,
      s.elapsed_seconds,
      r.overall_score,
      r.skill_scores
    FROM interviews i
    LEFT JOIN interview_sessions s ON s.interview_id = i.id
    LEFT JOIN interview_reports r ON r.session_id = s.id
    WHERE i.user_id = ${userId}
    ORDER BY i.created_at DESC
  `;
  return rows;
}

export async function listCustomTopics(userId) {
  const sql = getSql();
  if (!sql) {
    return Array.from(memoryStore.customTopics.values()).filter((t) => t.user_id === userId);
  }
  await ensureSchema();
  return sql`
    SELECT * FROM custom_topics WHERE user_id = ${userId} ORDER BY created_at DESC
  `;
}

export async function saveCustomTopic(userId, { name, category = "Custom", subtopics = [] }) {
  const id = `top_${crypto.randomUUID().slice(0, 12)}`;
  const sql = getSql();
  if (!sql) {
    const existing = Array.from(memoryStore.customTopics.values()).find(
      (t) => t.user_id === userId && t.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) return existing;
    const row = { id, user_id: userId, name, category, subtopics, created_at: new Date().toISOString() };
    memoryStore.customTopics.set(id, row);
    return row;
  }
  await ensureSchema();
  const existing = await sql`
    SELECT * FROM custom_topics WHERE user_id = ${userId} AND LOWER(name) = LOWER(${name}) LIMIT 1
  `;
  if (existing[0]) return existing[0];
  const rows = await sql`
    INSERT INTO custom_topics (id, user_id, name, category, subtopics)
    VALUES (${id}, ${userId}, ${name}, ${category}, ${JSON.stringify(subtopics)}::jsonb)
    RETURNING *
  `;
  return rows[0];
}

export async function deleteCustomTopic(userId, topicId) {
  const sql = getSql();
  if (!sql) {
    const t = memoryStore.customTopics.get(topicId);
    if (t && t.user_id === userId) memoryStore.customTopics.delete(topicId);
    return;
  }
  await ensureSchema();
  await sql`DELETE FROM custom_topics WHERE id = ${topicId} AND user_id = ${userId}`;
}
