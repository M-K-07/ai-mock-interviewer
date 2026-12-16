# Interview Intelligence — Implementation Plan

A short, practical blueprint for building the **AI Mock Interview Platform** using **Next.js (JSX)**, **Clerk**, **Neon PostgreSQL**, and a **free real-time voice agent** with interruption (barge-in) and live transcript support.

> **UI Reference:** All screen layouts and visual tokens are already in [`Interview Intelligence — UI Screens.html`](./Interview%20Intelligence%20%E2%80%94%20UI%20Screens.html).

---

## 1. Tech Stack

| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router, **JSX**) | Full-stack React + API routes without a separate backend |
| **Styling & UI** | Tailwind CSS + shadcn/ui + Recharts | Fast, clean SaaS UI matching the HTML screen mockups |
| **Auth** | Clerk (`/sign-in`, `/sign-up`) | Email, Google OAuth, middleware route protection |
| **Database** | Neon PostgreSQL (`@neondatabase/serverless` or `pg`) | Relational structure for sessions, questions, answers, and reports |a
| **File Storage** | Supabase Storage (Free tier) or local/Vercel Blob | Store optional uploaded resumes (PDF/DOCX) |
| **AI Brain (Text/Eval)** | Groq Free Tier (`llama-3.3-70b-versatile`) or Gemini API Free Tier | Fast, free structured JSON output for context & post-interview scoring |
| **Real-Time Voice Agent** | **Gemini Live API (WebSocket) + `@ricky0123/vad-react` (Silero VAD)** | **100% free tier**, native bidirectional audio, **native barge-in**, and **built-in live transcripts** with no separate Python server required |

---

## 2. Free Voice Agent Architecture (Interruptions + Live Transcripts)

### Recommended: Gemini Live API + Browser Silero VAD (`@ricky0123/vad-react`)
1. **Capture & VAD:** Use `navigator.mediaDevices.getUserMedia` with `echoCancellation: true` + `@ricky0123/vad-react` to detect when the candidate starts/stops speaking.
2. **Bidirectional Streaming:** Stream 16kHz PCM audio chunks over a WebSocket to the **Gemini Live API** (`BidiGenerateContent`).
3. **Barge-In (Interruptions):**
   - When Silero VAD detects `onSpeechStart` while the AI is speaking, **immediately stop/flush the browser `AudioContext` playback queue**.
   - Sending the new user audio chunks causes Gemini Live to automatically cancel its current output turn and listen.
4. **Live Transcripts:** Gemini Live streams back text parts (`serverContent.modelTurn.parts`) alongside audio, updating the optional side-panel transcript and saving turns to PostgreSQL in real time.
5. **Key Protection:** Mint an ephemeral token or proxy via a Next.js route so your API key is never exposed in client code.

> **Modular Alternative (if you want separate STT/LLM/TTS):** **LiveKit Cloud (Free Build Plan)** + **Deepgram** (`$200` free credit for STT/TTS) + **Groq** (free tier LLM) + Silero VAD. Best if you later need custom voices or phone/SIP dialing, though it requires running a LiveKit Agent worker.

---

## 3. Core Routes & Pages

| Section | Route | Purpose |
| :--- | :--- | :--- |
| **Landing** | `/` | Hero + CTA, How it works, Role categories, Pricing, FAQ |
| **Auth** | `/sign-in`, `/sign-up` | Clerk auth; new users go to `/onboarding`, returning to `/dashboard` |
| **Onboarding** | `/onboarding` | One-time profile (status, experience, industry, target role, language) |
| **Dashboard** | `/dashboard` | Welcome, "Start New Interview" CTA, stats, recent & scheduled sessions |
| **Interviews** | `/dashboard/interviews` | Filterable list (completed, upcoming, in-progress), resume/view feedback |
| **History & Analytics** | `/dashboard/history`, `/dashboard/performance` | Chronological log + Recharts score trends & first-vs-latest comparison |
| **Settings** | `/dashboard/settings` | Profile, saved resumes, audio/theme preferences |
| **4-Step Setup Wizard** | `/dashboard/interviews/new` | **1.** Role & domain → **2.** Difficulty, length, personality → **3.** Resume upload (optional) → **4.** Company/JD & Start Now or Schedule |
| **Prepare Room** | `/interview/[sessionId]/prepare` | Mic/speaker test, permissions, consent notice, Start button |
| **Live Voice Room** | `/interview/[sessionId]/live` | Focused screen: timer, AI waveform, mute/repeat/pause/end controls, optional live transcript |
| **Processing** | `/interview/[sessionId]/processing` | Async evaluation loading state while LLM scores all Q&A |
| **Feedback Report** | `/interview/[sessionId]/feedback` | Overall score (/100), skill breakdown, Q&A review, communication analysis, next practice CTA |

---

## 4. Database Schema (Neon PostgreSQL)

Core tables (link everything cleanly via `user_id` and `session_id`):
- `users` — Clerk ID, email, name, plan
- `candidate_profiles` — experience, industry, target career, preferred language
- `resumes` — file URL, extracted text, parsed skills/projects JSON
- `interviews` — role, domain, type, difficulty, duration, personality, company context, scheduled_at
- `interview_sessions` — `id`, `interview_id`, `status` (`pending | in_progress | completed | interrupted`), `state_json` (current topic, topics covered, remaining time)
- `interview_messages` — `session_id`, `role` (`ai | user`), `transcript`, `created_at`
- `answer_evaluations` — `session_id`, `question_text`, `answer_text`, `scores_json`, `strengths`, `improvements`
- `interview_reports` — `session_id`, `overall_score`, `skill_scores_json`, `communication_json`, `roadmap_json`, `next_recommendation`

---

## 5. Build Phases (Step-by-Step)

### Phase 1: Skeleton, Auth & UI
- Initialize Next.js (App Router, JSX) with Tailwind CSS and shadcn/ui.
- Port the visual design from `Interview Intelligence — UI Screens.html`.
- Set up Clerk auth (`/sign-in`, `/sign-up`, `middleware.js`) and `/onboarding`.
- Build `/dashboard`, `/dashboard/interviews`, `/dashboard/performance`, and `/dashboard/settings` with mock data first.

### Phase 2: Database & 4-Step Setup Wizard
- Create Neon PostgreSQL database and run `sql/schema.sql`.
- Wire `/onboarding` and `/dashboard` stats/lists to real Postgres queries.
- Build the 4-step wizard (`/dashboard/interviews/new`) with optional resume upload + text extraction and "Start Now" / "Schedule for Later".

### Phase 3: Prepare Room & Live Voice Agent
- Build `/interview/[sessionId]/prepare` with `getUserMedia` mic level meter and speaker test.
- Build `/interview/[sessionId]/live` connecting **Gemini Live API** + `@ricky0123/vad-react`:
  - Implement audio playback queue + instant flush on user speech (barge-in).
  - Stream live transcripts to the side panel and persist turns to `interview_messages`.
  - Add timer, mute, repeat question, pause, and session recovery.

### Phase 4: Async Evaluation & Feedback Dashboard
- On interview end, redirect to `/interview/[sessionId]/processing`.
- Run server-side evaluation (Groq / Gemini structured JSON output) using role-specific rubrics.
- Save to `answer_evaluations` and `interview_reports`, then redirect to `/interview/[sessionId]/feedback`.
- Add "Practice Weak Areas Again" button that pre-fills a new interview from the recommendation.

### Phase 5: Polish & Production Readiness
- Enforce per-user session duration limits and rate limiting.
- Add privacy controls (explicit recording/transcript consent + delete session/resume data).
- Test interruption edge cases (headphones vs. speakers, reconnect recovery) and deploy to Vercel.
