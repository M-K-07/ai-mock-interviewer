"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import BrandLogo from "@/components/BrandLogo";
import { LANGUAGES, ROLE_TAXONOMY } from "@/lib/roles";

const STATUSES = ["Student", "Employed", "Job seeker"];
const LEVELS = ["Fresher", "Junior", "Mid", "Senior"];

function Segmented({ options, value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-1 sm:grid-cols-4">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
            value === opt
              ? "bg-[#151822] text-white border border-[#2c2b44] shadow-sm"
              : "text-[#8f94a6] hover:text-white border border-transparent"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    current_status: "Job seeker",
    experience_level: "Mid",
    industry: "Technology",
    target_career: "Software Engineer",
    preferred_language: "English",
    career_goal: "",
  });

  const industries = Object.keys(ROLE_TAXONOMY);
  const roles = ROLE_TAXONOMY[form.industry] || [];

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      router.push("/dashboard");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-[#050608] text-white overflow-hidden">
      <div
        className="ambient-glow"
        style={{ width: 640, height: 240, left: "50%", marginLeft: -320, top: -120, opacity: 0.28 }}
      />

      <header className="relative z-10 mx-auto flex max-w-[1040px] items-center justify-between px-6 py-6">
        <Link href="/">
          <BrandLogo />
        </Link>
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="text-xs font-medium text-[#8f94a6] hover:text-white transition-colors"
        >
          Skip for now
        </button>
      </header>

      <main className="relative z-10 mx-auto max-w-[660px] px-6 pt-4 pb-16">
        <div className="mb-7 space-y-2">
          <div className="text-xs font-medium text-[#9182f8]">Candidate profile</div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-[#f8f9fc]">
            Tell us about your career goals
          </h1>
          <p className="text-sm text-[#8f94a6]">
            Saved once so you don&apos;t have to repeat it before every interview.
          </p>
        </div>

        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          onSubmit={handleSubmit}
          className="surface-card p-6 sm:p-7 space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#8f94a6]">Full name</label>
              <input
                type="text"
                placeholder="Alex Rivera"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white outline-none focus:border-[#7064f2]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#8f94a6]">
                Preferred language
              </label>
              <select
                value={form.preferred_language}
                onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white outline-none focus:border-[#7064f2]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#8f94a6]">Current status</div>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-1">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm({ ...form, current_status: s })}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                    form.current_status === s
                      ? "bg-[#151822] text-white border border-[#2c2b44]"
                      : "text-[#8f94a6] hover:text-white border border-transparent"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#8f94a6]">Experience level</div>
            <Segmented
              options={LEVELS}
              value={form.experience_level}
              onChange={(lvl) => setForm({ ...form, experience_level: lvl })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#8f94a6]">Industry</label>
              <select
                value={form.industry}
                onChange={(e) => {
                  const nextInd = e.target.value;
                  setForm({
                    ...form,
                    industry: nextInd,
                    target_career: ROLE_TAXONOMY[nextInd]?.[0] || "",
                  });
                }}
                className="h-11 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white outline-none focus:border-[#7064f2]"
              >
                {industries.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#8f94a6]">Target career</label>
              <select
                value={form.target_career}
                onChange={(e) => setForm({ ...form, target_career: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white outline-none focus:border-[#7064f2]"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#8f94a6]">
              Career goal (optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g., Prepare for senior AI Engineer interviews"
              value={form.career_goal}
              onChange={(e) => setForm({ ...form, career_goal: e.target.value })}
              className="w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-3.5 text-sm text-white placeholder:text-[#5c6073] outline-none focus:border-[#7064f2]"
            />
          </div>

          <div className="flex items-center justify-end border-t border-[#1f1e2a] pt-5">
            <button type="submit" disabled={saving} className="btn-white h-9 px-5 text-xs">
              {saving ? "Saving..." : "Continue to dashboard"}
            </button>
          </div>
        </motion.form>
      </main>
    </div>
  );
}
