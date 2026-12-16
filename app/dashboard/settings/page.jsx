"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { EXPERIENCE_LEVELS, LANGUAGES, ROLE_TAXONOMY } from "@/lib/roles";

export default function SettingsPage() {
  const [savedMsg, setSavedMsg] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    current_status: "Job seeker",
    experience_level: "Junior (1–3 yrs)",
    industry: "Technology",
    target_career: "Software Engineer",
    preferred_language: "English",
    career_goal: "",
    audio_settings: { autoVad: true, bargeIn: true },
  });

  useEffect(() => {
    fetch("/api/profiles")
      .then((r) => (r.ok ? r.json() : { profile: null }))
      .then((d) => {
        if (d.profile) setForm((prev) => ({ ...prev, ...d.profile }));
      });
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSavedMsg("");
    await fetch("/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSavedMsg("Preferences saved.");
  }

  return (
    <DashboardShell>
      <div className="mx-auto max-w-[780px] space-y-6">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-white">
            Profile & settings
          </h1>
          <p className="mt-1 text-sm text-[#8f94a6]">
            Manage your career profile, preferred interview language, and voice barge-in controls.
          </p>
        </div>

        <form onSubmit={handleSave} className="surface-card p-6 md:p-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-medium text-[#b2b8cd]">
                Full name
              </label>
              <input
                type="text"
                value={form.full_name || ""}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white outline-none focus:border-[#7064f2]"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-[#b2b8cd]">
                Preferred language
              </label>
              <select
                value={form.preferred_language || "English"}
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

            <div>
              <label className="mb-2 block text-xs font-medium text-[#b2b8cd]">
                Industry
              </label>
              <select
                value={form.industry || "Technology"}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white outline-none focus:border-[#7064f2]"
              >
                {Object.keys(ROLE_TAXONOMY).map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-[#b2b8cd]">
                Experience level
              </label>
              <select
                value={form.experience_level || "Junior (1–3 yrs)"}
                onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white outline-none focus:border-[#7064f2]"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-[#1f1e2a] pt-5 space-y-3">
            <div className="text-sm font-medium text-white">Voice & Audio Settings</div>
            <label className="flex items-center justify-between rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-4 py-3 text-sm">
              <span className="text-[#dee1ea]">
                Allow barge-in interruptions (stop AI when you speak)
              </span>
              <input
                type="checkbox"
                checked={form.audio_settings?.bargeIn ?? true}
                onChange={(e) =>
                  setForm({
                    ...form,
                    audio_settings: { ...form.audio_settings, bargeIn: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#7064f2]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#9182f8]">{savedMsg}</span>
            <button type="submit" className="btn-white h-10 px-5">
              Save changes
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}
