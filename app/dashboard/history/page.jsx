"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { RotateCcw, ArrowRight } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";

export default function HistoryPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/interviews")
      .then((r) => (r.ok ? r.json() : { interviews: [] }))
      .then((d) => setInterviews(d.interviews || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell>
      <div className="mx-auto max-w-[1000px] space-y-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-white">
            Interview history
          </h1>
          <p className="mt-1 text-sm text-[#8f94a6]">
            Chronological record of your practice sessions and scores.
          </p>
        </motion.div>

        <div className="surface-card overflow-hidden">
          {loading ? (
            <div className="divide-y divide-[#1f1e2a]">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center justify-between p-5">
                  <div className="space-y-2">
                    <div className="skeleton h-4 w-44" />
                    <div className="skeleton h-3 w-64" />
                  </div>
                  <div className="flex gap-2">
                    <div className="skeleton h-8 w-20" />
                    <div className="skeleton h-8 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : interviews.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8f94a6]">
              Your completed practice sessions will appear here.
            </div>
          ) : (
            <div className="divide-y divide-[#1f1e2a]">
              {interviews.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.04 }}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="text-base font-medium text-white">{item.target_role}</div>
                    <div className="mt-1 text-xs text-[#8f94a6]">
                      {item.interview_type} · {item.difficulty} · {item.duration_minutes} min ·{" "}
                      {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.overall_score ? (
                      <span className="text-sm font-semibold text-[#9182f8]">
                        {item.overall_score}/100
                      </span>
                    ) : (
                      <span className="text-xs text-[#8f94a6] capitalize">
                        {item.session_status}
                      </span>
                    )}
                    <Link
                      href={`/dashboard/interviews/new?role=${encodeURIComponent(
                        item.target_role
                      )}&industry=${encodeURIComponent(item.industry)}`}
                      className="btn-outline h-8 px-3 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Repeat
                    </Link>
                    {item.session_status === "completed" && (
                      <Link
                        href={`/interview/${item.session_id}/feedback`}
                        className="btn-white h-8 px-3 text-xs"
                      >
                        Feedback
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
