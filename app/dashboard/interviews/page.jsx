"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, Plus } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";

const FILTERS = ["All", "completed", "scheduled", "in_progress", "pending"];

export default function MyInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/interviews")
      .then((r) => (r.ok ? r.json() : { interviews: [] }))
      .then((d) => setInterviews(d.interviews || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = interviews.filter((item) => {
    const matchesStatus = filter === "All" || item.session_status === filter;
    const matchesQuery =
      !query ||
      item.target_role.toLowerCase().includes(query.toLowerCase()) ||
      item.industry.toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  return (
    <DashboardShell>
      <div className="mx-auto max-w-[1100px] space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-medium tracking-[-0.02em] text-white">
              My interviews
            </h1>
            <p className="mt-1 text-sm text-[#8f94a6]">
              Manage completed, upcoming, and in-progress interview sessions.
            </p>
          </div>
          <Link href="/dashboard/interviews/new" className="btn-white h-10">
            <Plus className="h-4 w-4" />
            New interview
          </Link>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`chip-btn py-1.5 px-3.5 text-xs capitalize ${
                  filter === f ? "active" : ""
                }`}
              >
                {f.replace("_", " ")}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8f94a6]" />
            <input
              type="text"
              placeholder="Search role or industry..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] pl-9 pr-3 text-sm text-white outline-none focus:border-[#7064f2]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="surface-card p-6 space-y-4">
                <div className="flex justify-between">
                  <div className="space-y-2">
                    <div className="skeleton h-3 w-28" />
                    <div className="skeleton h-5 w-44" />
                    <div className="skeleton h-3 w-36" />
                  </div>
                  <div className="skeleton h-6 w-16 rounded-full" />
                </div>
                <div className="flex justify-end border-t border-[#1f1e2a] pt-4">
                  <div className="skeleton h-9 w-28" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="surface-card p-10 text-center text-sm text-[#8f94a6]">
            No matching interviews found.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((item, idx) => {
              const isDone = item.session_status === "completed";
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="surface-card-hover p-6 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-[#9182f8]">
                        {item.industry} · {item.interview_type}
                      </div>
                      <h3 className="mt-1 text-lg font-medium text-white">
                        {item.target_role}
                      </h3>
                      <p className="mt-1 text-xs text-[#8f94a6]">
                        {item.difficulty} · {item.duration_minutes} min ·{" "}
                        {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="pill-badge text-xs capitalize">
                      {isDone && item.overall_score
                        ? `${item.overall_score}/100`
                        : item.session_status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-[#1f1e2a] pt-4">
                    {isDone ? (
                      <Link
                        href={`/interview/${item.session_id}/feedback`}
                        className="btn-white h-9 px-4 text-xs"
                      >
                        View feedback
                      </Link>
                    ) : (
                      <Link
                        href={`/interview/${item.session_id}/prepare`}
                        className="btn-white h-9 px-4 text-xs"
                      >
                        {item.session_status === "in_progress" ? "Resume session" : "Prepare & start"}
                      </Link>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
