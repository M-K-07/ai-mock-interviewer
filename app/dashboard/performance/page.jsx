"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import DashboardShell from "@/components/DashboardShell";

export default function PerformancePage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/interviews")
      .then((r) => (r.ok ? r.json() : { interviews: [] }))
      .then((d) => setInterviews(d.interviews || []))
      .finally(() => setLoading(false));
  }, []);

  const completed = interviews.filter(
    (i) => i.session_status === "completed" && typeof i.overall_score === "number"
  );

  const avgSkill = (key, fallback) => {
    const vals = completed
      .map((c) => c.skill_scores?.[key])
      .filter((v) => typeof v === "number");
    if (!vals.length) return fallback;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  };

  const skills = [
    { name: "Domain knowledge", score: avgSkill("domainKnowledge", 0) },
    { name: "Communication", score: avgSkill("communication", 0) },
    { name: "Problem solving", score: avgSkill("problemSolving", 0) },
    { name: "Answer relevance", score: avgSkill("answerRelevance", 0) },
    { name: "Confidence & delivery", score: avgSkill("confidenceAndDelivery", 0) },
  ];

  const first = completed[completed.length - 1];
  const latest = completed[0];

  return (
    <DashboardShell>
      <div className="mx-auto max-w-[1000px] space-y-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-white">
            Performance analytics
          </h1>
          <p className="mt-1 text-sm text-[#8f94a6]">
            Track how your communication, domain depth, and structure improve over time.
          </p>
        </motion.div>

        <div className="grid gap-4 md:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="surface-card p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-white">Skill averages</h2>
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="skeleton h-3 w-32" />
                    <div className="skeleton h-1.5 w-full" />
                  </div>
                ))}
              </div>
            ) : completed.length === 0 ? (
              <p className="text-sm text-[#8f94a6]">
                Complete at least one interview to populate your skill averages.
              </p>
            ) : (
              skills.map((s) => (
                <div key={s.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#b2b8cd]">{s.name}</span>
                    <span className="font-medium text-white">{s.score}/100</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1f1e2a] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7064f2] animate-fill-bar"
                      style={{ width: `${s.score}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="surface-card p-6 flex flex-col justify-between"
          >
            <div>
              <h2 className="text-lg font-semibold text-white">First vs. Most Recent</h2>
              <p className="mt-1 text-xs text-[#8f94a6]">
                Direct comparison from your earliest completed session to your latest.
              </p>
            </div>

            {loading ? (
              <div className="my-6 grid grid-cols-2 gap-4">
                <div className="skeleton h-28 w-full" />
                <div className="skeleton h-28 w-full" />
              </div>
            ) : completed.length < 1 ? (
              <p className="my-8 text-sm text-[#8f94a6]">No completed sessions yet.</p>
            ) : (
              <div className="my-6 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-4">
                  <div className="text-xs text-[#8f94a6]">First session</div>
                  <div className="mt-2 text-3xl font-semibold text-white">
                    {first.overall_score}/100
                  </div>
                  <div className="mt-1 text-xs text-[#8f94a6] truncate">
                    {first.target_role}
                  </div>
                </div>
                <div className="rounded-xl border border-[#7064f2]/50 bg-[#151822] p-4">
                  <div className="text-xs text-[#9182f8]">Most recent</div>
                  <div className="mt-2 text-3xl font-semibold text-white">
                    {latest.overall_score}/100
                  </div>
                  <div className="mt-1 text-xs text-[#b2b8cd] truncate">
                    {latest.target_role}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </DashboardShell>
  );
}
