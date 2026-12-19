"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

function FeedbackContent() {
  const { sessionId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/sessions/${sessionId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(async (d) => {
        if (d && !d.report) {
          const evalRes = await fetch("/api/evaluations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
          });
          if (evalRes.ok) {
            const updated = await evalRes.json();
            setData({ ...d, report: updated.report, evaluations: updated.evaluations });
            return;
          }
        }
        setData(d);
      })
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050608] px-6 py-8">
        <div className="mx-auto max-w-[1040px] space-y-6">
          <div className="flex items-center justify-between">
            <div className="skeleton h-5 w-28" />
            <div className="flex gap-3">
              <div className="skeleton h-9 w-24" />
              <div className="skeleton h-9 w-32" />
            </div>
          </div>
          <div className="surface-card p-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-3 flex-1">
              <div className="skeleton h-3.5 w-48" />
              <div className="skeleton h-8 w-72" />
              <div className="skeleton h-4 w-full max-w-[540px]" />
            </div>
            <div className="skeleton h-28 w-40" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="surface-card p-6 space-y-4">
              <div className="skeleton h-5 w-36" />
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="skeleton h-4 w-full" />
              ))}
            </div>
            <div className="surface-card p-6 space-y-4">
              <div className="skeleton h-5 w-44" />
              <div className="skeleton h-20 w-full" />
              <div className="skeleton h-12 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const report = data?.report;
  const interview = data?.interview;
  const evaluations = data?.evaluations || [];
  const skills = report?.skill_scores || {};
  const subtopics = Array.isArray(report?.subtopic_scores) ? report.subtopic_scores : [];
  const isTopicMode = interview?.mode === "topic";
  const comm = report?.communication_analysis || {};
  const roadmap = report?.improvement_roadmap || [];
  const retryHref = isTopicMode
    ? `/dashboard/quick-practice?topic=${encodeURIComponent(
        interview?.topic_name || ""
      )}&difficulty=${encodeURIComponent(report?.recommended_difficulty || interview?.difficulty || "Intermediate")}`
    : `/dashboard/interviews/new?role=${encodeURIComponent(
        report?.recommended_role || interview?.target_role || ""
      )}&difficulty=${encodeURIComponent(report?.recommended_difficulty || "Intermediate")}`;

  const skillEntries = [
    { label: "Domain knowledge", value: skills.domainKnowledge ?? 78 },
    { label: "Communication", value: skills.communication ?? 75 },
    { label: "Problem solving", value: skills.problemSolving ?? 77 },
    { label: "Answer relevance", value: skills.answerRelevance ?? 82 },
    { label: "Confidence & delivery", value: skills.confidenceAndDelivery ?? 74 },
  ];

  return (
    <div className="relative min-h-screen bg-[#050608] px-6 py-8 text-white overflow-hidden">
      <div
        className="ambient-glow"
        style={{ width: 640, height: 260, left: "50%", marginLeft: -320, top: -120, opacity: 0.28 }}
      />

      <header className="relative z-10 mx-auto flex max-w-[1040px] items-center justify-between">
        <Link href="/dashboard">
          <BrandLogo />
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="btn-outline h-9 text-xs">
            Dashboard
          </Link>
          <Link href={retryHref} className="btn-white h-9 text-xs">
            {isTopicMode ? "Practice next drill" : "Practice again"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto mt-10 max-w-[1040px] space-y-6">
        {/* Top Overall Score Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-card p-8 flex flex-col justify-between gap-6 md:flex-row md:items-center"
        >
          <div className="max-w-[640px]">
            <div className="text-xs font-medium text-[#9182f8]">
              {interview?.target_role} · {interview?.difficulty} · {interview?.interview_type}
            </div>
            <h1 className="mt-2 text-3xl font-medium tracking-[-0.02em] text-white">
              Interview Evaluation Report
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#b2b8cd]">
              {report?.summary}
            </p>
          </div>
          <div className="shrink-0 rounded-2xl border border-[#7064f2]/50 bg-[#0a0b0f] px-8 py-6 text-center">
            <div className="text-xs text-[#8f94a6]">Overall score</div>
            <div className="mt-1 text-5xl font-semibold text-[#9182f8]">
              {report?.overall_score ?? "--"}
              <span className="text-xl text-[#8f94a6]">/100</span>
            </div>
          </div>
        </motion.section>

        {/* Subtopic Breakdown (Topic Quick Practice Mode) */}
        {isTopicMode && subtopics.length > 0 && (
          <section className="surface-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {interview?.topic_name} subtopic breakdown
              </h2>
              <span className="pill-badge text-xs">Granular drill score</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {subtopics.map((st) => (
                <div
                  key={st.name}
                  className="rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-white">{st.name}</span>
                    <span className="font-semibold text-[#9182f8]">{st.score}/100</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1f1e2a] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7064f2] animate-fill-bar"
                      style={{ width: `${st.score}%` }}
                    />
                  </div>
                  {st.note && <p className="text-xs text-[#8f94a6]">{st.note}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Skill Breakdown + Communication Analysis */}
        <div className="grid gap-5 md:grid-cols-2">
          <section className="surface-card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Skill breakdown</h2>
            {skillEntries.map((s) => (
              <div key={s.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#b2b8cd]">{s.label}</span>
                  <span className="font-medium text-white">{s.value}/100</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#1f1e2a] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#7064f2] animate-fill-bar"
                    style={{ width: `${s.value}%` }}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="surface-card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Communication analysis</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-3">
                <span className="text-[#8f94a6]">Clarity</span>
                <div className="mt-1 font-medium text-white">{comm.clarity || "Clear"}</div>
              </div>
              <div className="rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-3">
                <span className="text-[#8f94a6]">Structure</span>
                <div className="mt-1 font-medium text-white">{comm.structure || "Structured"}</div>
              </div>
            </div>
            <ul className="space-y-2 text-xs text-[#b2b8cd]">
              {(comm.observations || []).map((obs) => (
                <li key={obs} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9182f8]" />
                  <span>{obs}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Question-by-Question Evaluation */}
        <section className="surface-card p-6 space-y-5">
          <h2 className="text-lg font-semibold text-white">Question-by-question evaluation</h2>
          <div className="space-y-4">
            {evaluations.map((q, idx) => (
              <div
                key={q.id || idx}
                className="rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="text-sm font-medium text-white">
                    Q{idx + 1}. {q.question_text}
                  </div>
                  <span className="pill-badge shrink-0 text-xs">{q.score}/100</span>
                </div>
                <p className="text-xs leading-relaxed text-[#8f94a6]">
                  <strong className="text-[#b2b8cd]">Your answer:</strong> {q.answer_text}
                </p>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <div className="font-medium text-[#9182f8] mb-1">What was good</div>
                    <ul className="space-y-1 text-[#b2b8cd]">
                      {(q.strengths || []).map((s) => (
                        <li key={s} className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3 w-3 text-[#7064f2]" /> {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-medium text-[#dee1ea] mb-1">What was missing</div>
                    <ul className="space-y-1 text-[#8f94a6]">
                      {(q.missing_points || []).map((m) => (
                        <li key={m} className="flex items-center gap-1.5">
                          <AlertCircle className="h-3 w-3 text-[#8f94a6]" /> {m}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {q.improved_example && (
                  <div className="rounded-lg border border-[#1f1e2a] bg-[#0f1219] p-3 text-xs text-[#dee1ea]">
                    <span className="font-medium text-[#9182f8]">Stronger example: </span>
                    {q.improved_example}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Improvement Roadmap & Next Recommendation */}
        <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
          <section className="surface-card p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">Your improvement roadmap</h2>
            {roadmap.map((item) => (
              <div
                key={item.area}
                className="flex items-start justify-between gap-4 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-4"
              >
                <div>
                  <div className="text-sm font-medium text-white">{item.area}</div>
                  <div className="mt-1 text-xs text-[#8f94a6]">{item.action}</div>
                </div>
                <span className="pill-badge shrink-0 text-xs">{item.status}</span>
              </div>
            ))}
          </section>

          <section className="surface-card border-[#7064f2]/40 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-[#9182f8]">
                <Sparkles className="h-4 w-4" />
                Next practice recommendation
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#dee1ea]">
                {report?.next_recommendation}
              </p>
            </div>
            <Link href={retryHref} className="btn-white mt-6 w-full">
              {isTopicMode ? "Start next topic drill" : "Practice weak areas again"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </div>
      </main>
    </div>
  );
}

export default function FeedbackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050608]" />}>
      <FeedbackContent />
    </Suspense>
  );
}
