"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { motion } from "framer-motion";
import { Plus, Calendar, ArrowUpRight, Sparkles, Zap } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";

export default function DashboardPage() {
  const { user } = useUser();
  const [interviews, setInterviews] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/interviews").then((r) => (r.ok ? r.json() : { interviews: [] })),
      fetch("/api/profiles").then((r) => (r.ok ? r.json() : { profile: null })),
    ])
      .then(([ivData, profData]) => {
        setInterviews(ivData.interviews || []);
        setProfile(profData.profile || null);
      })
      .finally(() => setLoading(false));
  }, []);

  const completed = interviews.filter((i) => i.session_status === "completed");
  const scheduled = interviews.filter((i) => i.session_status === "scheduled");
  const scored = completed.filter((i) => typeof i.overall_score === "number");
  const trend = [...scored].reverse().slice(-7);
  const trendPoints = trend.map((item, index) => ({
    ...item,
    x: trend.length === 1 ? 200 : 12 + (index * 376) / (trend.length - 1),
    y: 140 - (Math.max(0, Math.min(100, item.overall_score)) / 100) * 120,
  }));
  const trendPath = trendPoints
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`)
    .join(" ");
  const avgScore = scored.length
    ? Math.round(scored.reduce((a, b) => a + b.overall_score, 0) / scored.length)
    : null;

  const firstName =
    profile?.full_name?.split(" ")[0] || user?.firstName || "Candidate";

  const stats = [
    { label: "Completed", value: completed.length },
    { label: "Average score", value: avgScore !== null ? `${avgScore}/100` : "--" },
    { label: "Skills evaluated", value: completed.length * 5 },
    { label: "Areas to improve", value: completed.length > 0 ? 2 : 0 },
  ];

  return (
    <DashboardShell>
      <div className="mx-auto max-w-[1100px] space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div>
            <div className="text-sm font-medium text-[#8f94a6]">Dashboard</div>
            <h1 className="mt-1.5 text-3xl font-medium tracking-[-0.02em] text-[#f8f9fc] sm:text-[36px]">
              Good evening, {firstName}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/dashboard/quick-practice" className="btn-outline h-11 px-4">
              <Zap className="h-4 w-4 text-[#9182f8]" />
              Quick practice
            </Link>
            <Link href="/dashboard/interviews/new" className="btn-white h-11 px-5">
              <Plus className="h-4 w-4" />
              Start new interview
            </Link>
          </div>
        </motion.div>

        {/* 4 Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.07 }}
              className="surface-card-hover p-5"
            >
              <div className="text-[13px] font-medium text-[#8f94a6]">{stat.label}</div>
              <div className="mt-2 text-[34px] font-medium tracking-[-0.02em] text-white">
                {loading ? "—" : stat.value}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Main 2-column grid matching Dashboard.html */}
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          {/* Recent sessions */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="surface-card p-6"
          >
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-lg font-semibold text-white">Recent sessions</h2>
              <Link
                href="/dashboard/interviews"
                className="text-xs font-medium text-[#9182f8] hover:underline"
              >
                View all
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 border-t border-[#1f1e2a] pt-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-12 w-full" />
                ))}
              </div>
            ) : interviews.length === 0 ? (
              <div className="border-t border-[#1f1e2a] py-10 text-center">
                <p className="text-sm text-[#8f94a6]">
                  No interviews yet. Start your first AI voice session to see your scores here.
                </p>
                <Link href="/dashboard/interviews/new" className="btn-outline mt-4 h-9 text-xs">
                  Create your first interview
                </Link>
              </div>
            ) : (
              <div>
                {interviews.slice(0, 4).map((item) => {
                  const score = Number(item.overall_score);
                  const hasScore =
                    item.session_status === "completed" &&
                    item.overall_score !== null &&
                    item.overall_score !== undefined &&
                    Number.isFinite(score);
                  const statusLabel = (item.session_status || "pending").replaceAll("_", " ");
                  const href =
                    item.session_status === "completed"
                      ? `/interview/${item.session_id}/feedback`
                      : `/interview/${item.session_id}/prepare`;

                  return (
                    <Link
                      key={item.id}
                      href={href}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-t border-[#1f1e2a] py-3.5 px-2 -mx-2 rounded-lg transition-colors hover:bg-[#151822]/40"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[15px] font-medium text-white">
                          {item.target_role}
                        </div>
                        <div className="text-[13px] text-[#8f94a6]">
                          {item.difficulty} · {item.duration_minutes} min ·{" "}
                          {new Date(item.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      {hasScore ? (
                        <div className="flex min-w-[132px] flex-col items-end gap-1.5" title={`Interview score: ${score} out of 100`}>
                          <span className="text-sm font-medium text-white">{score}<span className="text-[#8f94a6]">/100</span></span>
                          <div
                            className="h-1 w-20 overflow-hidden rounded-full bg-[#1f1e2a]"
                            role="meter"
                            aria-label="Interview score"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.max(0, Math.min(100, score))}
                          >
                            <div className="h-full rounded-full bg-[#9182f8]" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
                          </div>
                        </div>
                      ) : (
                        <span className="rounded-full border border-[#292838] bg-[#151822] px-3 py-1 text-xs capitalize text-[#b2b8cd]">
                          {statusLabel}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* Performance Trend SVG */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="surface-card p-6 flex flex-col justify-between"
          >
            <div>
              <h2 className="text-lg font-semibold text-white">Performance trend</h2>
              <p className="mt-1 text-[13px] text-[#8f94a6]">{scored.length > 0 ? "Recent completed interview scores" : "Your scores will appear here after an interview"}</p>
            </div>
            {loading ? (
              <div className="skeleton mt-4 h-[180px] w-full" />
            ) : trendPoints.length === 0 ? (
              <div className="mt-4 flex h-[180px] items-center justify-center rounded-xl border border-dashed border-[#292838] text-center text-sm text-[#8f94a6]">
                Complete an interview to start your performance trend.
              </div>
            ) : (
              <div className="mt-4">
                <svg viewBox="0 0 400 160" className="h-[160px] w-full overflow-visible" role="img" aria-label={`Scores from ${trendPoints.length} recent completed interviews`}>
                  {[20, 60, 100, 140].map((y) => <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#1f1e2a" />)}
                  <path d={trendPath} stroke="#9182f8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  {trendPoints.map((point) => <circle key={point.id} cx={point.x} cy={point.y} r="4" fill="#9182f8" stroke="#0a0b0f" strokeWidth="2" />)}
                </svg>
                <div className="mt-2 flex justify-between gap-2 text-[10px] text-[#8f94a6]">
                  {trendPoints.map((point) => <span key={point.id} className="min-w-0 truncate">{new Date(point.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>)}
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Upcoming Scheduled & Recommended Practice */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="surface-card p-6">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <Calendar className="h-4 w-4 text-[#9182f8]" />
              Upcoming scheduled interviews
            </div>
            {scheduled.length === 0 ? (
              <p className="mt-3 text-sm text-[#8f94a6]">
                No upcoming scheduled interviews. You can schedule one in step 4 of the setup wizard.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {scheduled.slice(0, 3).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{s.target_role}</div>
                      <div className="text-xs text-[#8f94a6]">
                        {new Date(s.scheduled_at).toLocaleString()}
                      </div>
                    </div>
                    <Link
                      href={`/interview/${s.session_id}/prepare`}
                      className="btn-outline h-8 px-3 text-xs"
                    >
                      Join
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Sparkles className="h-4 w-4 text-[#9182f8]" />
                Recommended next practice
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#8f94a6]">
                {profile?.target_career
                  ? `Focus on ${profile.target_career} tradeoff and behavioral STAR scenarios to sharpen structure under time pressure.`
                  : "Complete your onboarding profile or run a 15-minute warm-up session to unlock tailored practice targets."}
              </p>
            </div>
            <Link
              href="/dashboard/interviews/new"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#9182f8] hover:text-white transition-colors"
            >
              Launch recommended session
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
