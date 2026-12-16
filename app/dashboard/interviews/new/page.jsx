"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Loader2, Check } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import {
  DIFFICULTIES,
  DURATIONS,
  INTERVIEW_TYPES,
  PERSONALITIES,
  ROLE_TAXONOMY,
} from "@/lib/roles";

const LEVELS = ["Fresher", "Junior", "Mid", "Senior"];

const STEP_META = {
  1: {
    title: "Choose your role",
    subtitle: "Pick a field and a role. You can type your own.",
  },
  2: {
    title: "Configure the interview",
    subtitle: "Level and difficulty are separate, so you can practice basics at any seniority.",
  },
  3: {
    title: "Add your background",
    subtitle: "Optional. The interviewer uses this to ask about your real experience.",
  },
  4: {
    title: "Review and confirm",
    subtitle: "Check everything, then choose when to start.",
  },
};

function SegmentedControl({ options, value, onChange, getLabel = (o) => o, getValue = (o) => o }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-1 sm:grid-cols-4">
      {options.map((opt) => {
        const val = getValue(opt);
        const label = getLabel(opt);
        const active = value === val;
        return (
          <button
            key={val}
            type="button"
            onClick={() => onChange(val)}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
              active
                ? "bg-[#151822] text-white border border-[#2c2b44] shadow-sm"
                : "text-[#8f94a6] hover:text-white border border-transparent"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function WizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [editingResume, setEditingResume] = useState(false);
  const [scheduleMode, setScheduleMode] = useState("now");
  const [consent, setConsent] = useState(true);

  const [form, setForm] = useState({
    target_role: searchParams.get("role") || "Frontend Developer",
    industry: searchParams.get("industry") || "Technology",
    interview_type: "Technical",
    experience_level: "Mid",
    difficulty: searchParams.get("difficulty") || "Intermediate",
    duration_minutes: 30,
    personality: "Professional",
    language: "English",
    feedback_depth: "Detailed",
    resume_id: null,
    resume_file_name: "",
    resume_summary: "",
    extracted_skills: [],
    job_description: "",
    scheduled_at: "",
  });

  const industries = Object.keys(ROLE_TAXONOMY);
  const suggestedRoles = ROLE_TAXONOMY[form.industry] || [];

  async function handleResumeUpload(file) {
    if (!file) return;
    setUploadError("");
    setUploadingResume(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resumes", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Failed to parse resume.");
        return;
      }
      const { resume } = data;
      setForm((prev) => ({
        ...prev,
        resume_id: resume.id,
        resume_file_name: resume.file_name,
        resume_summary:
          resume.parsed_profile?.experienceSummary || resume.raw_text.slice(0, 500),
        extracted_skills: resume.parsed_profile?.skills || [],
      }));
    } catch {
      setUploadError("Upload failed. Please try again.");
    } finally {
      setUploadingResume(false);
    }
  }

  async function handleConfirm() {
    if (!consent) return;
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        scheduled_at: scheduleMode === "later" && form.scheduled_at ? form.scheduled_at : null,
      };
      const res = await fetch("/api/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const { session } = await res.json();
        if (scheduleMode === "later") {
          router.push("/dashboard/interviews");
        } else {
          router.push(`/interview/${session.id}/prepare`);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  const meta = STEP_META[step];

  return (
    <div className="relative min-h-screen bg-[#050608] text-white overflow-hidden">
      <div
        className="ambient-glow"
        style={{ width: 640, height: 240, left: "50%", marginLeft: -320, top: -120, opacity: 0.28 }}
      />

      {/* Top Header matching PDF */}
      <header className="relative z-10 mx-auto flex max-w-[1040px] items-center justify-between px-6 py-6">
        <Link href="/dashboard">
          <BrandLogo />
        </Link>
        <Link
          href="/dashboard"
          className="text-xs font-medium text-[#8f94a6] hover:text-white transition-colors"
        >
          Save and exit
        </Link>
      </header>

      {/* Centered Single-Column Wizard */}
      <main className="relative z-10 mx-auto max-w-[660px] px-6 pt-4 pb-16">
        {/* Progress Bar + Step Title */}
        <div className="mb-7 space-y-3">
          <div className="grid max-w-[220px] grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="h-[3px] rounded-full bg-[#1f1e2a] overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ scaleX: s <= step ? 1 : 0 }}
                  transition={{ duration: 0.3 }}
                  style={{ transformOrigin: "left" }}
                  className="h-full w-full bg-[#7064f2]"
                />
              </div>
            ))}
          </div>
          <div className="text-xs font-medium text-[#8f94a6]">Step {step} of 4</div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-[#f8f9fc]">
            {meta.title}
          </h1>
          <p className="text-sm text-[#8f94a6]">{meta.subtitle}</p>
        </div>

        {/* Step Card */}
        <div className="surface-card p-6 sm:p-7">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <label htmlFor="target-role" className="block text-xs font-medium text-[#8f94a6]">
                    Target role
                  </label>
                  <input
                    id="target-role"
                    type="text"
                    value={form.target_role}
                    onChange={(e) => setForm({ ...form, target_role: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#7064f2]/70 bg-[#0a0b0f] px-4 text-sm text-white outline-none focus:border-[#7064f2] focus:shadow-[0_0_0_3px_rgba(112,100,242,0.18)]"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {suggestedRoles.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setForm({ ...form, target_role: r })}
                        className={`rounded-lg px-2.5 py-1 text-[11px] transition-colors ${
                          form.target_role === r
                            ? "bg-[#7064f2]/20 text-[#9182f8] border border-[#7064f2]/40"
                            : "bg-[#0a0b0f] text-[#8f94a6] border border-[#1f1e2a] hover:text-white"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#8f94a6]">Industry</div>
                  <SegmentedControl
                    options={industries}
                    value={form.industry}
                    onChange={(ind) =>
                      setForm({
                        ...form,
                        industry: ind,
                        target_role: ROLE_TAXONOMY[ind]?.[0] || form.target_role,
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#8f94a6]">Interview type</div>
                  <SegmentedControl
                    options={INTERVIEW_TYPES}
                    value={form.interview_type}
                    onChange={(t) => setForm({ ...form, interview_type: t })}
                  />
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#8f94a6]">Experience level</div>
                  <SegmentedControl
                    options={LEVELS}
                    value={form.experience_level}
                    onChange={(lvl) => setForm({ ...form, experience_level: lvl })}
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#8f94a6]">Difficulty</div>
                  <SegmentedControl
                    options={DIFFICULTIES}
                    value={form.difficulty}
                    onChange={(d) => setForm({ ...form, difficulty: d })}
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#8f94a6]">Duration</div>
                  <SegmentedControl
                    options={DURATIONS}
                    value={form.duration_minutes}
                    onChange={(mins) => setForm({ ...form, duration_minutes: mins })}
                    getLabel={(m) => `${m} min`}
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#8f94a6]">Interviewer style</div>
                  <SegmentedControl
                    options={PERSONALITIES}
                    value={form.personality}
                    onChange={(p) => setForm({ ...form, personality: p })}
                    getValue={(p) => p.id}
                    getLabel={(p) => p.id}
                  />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <label
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleResumeUpload(e.dataTransfer.files?.[0]);
                  }}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#2b2942] bg-[#0a0b0f] py-8 px-4 text-center hover:border-[#7064f2] transition-colors"
                >
                  {uploadingResume ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#9182f8]" />
                  ) : (
                    <Upload className="h-5 w-5 text-[#8f94a6]" />
                  )}
                  <span className="mt-2.5 text-sm font-medium text-white">
                    {uploadingResume ? "Extracting skills & projects..." : "Drop your resume here"}
                  </span>
                  <span className="mt-1 text-xs text-[#8f94a6]">
                    PDF or DOCX, up to 5 MB. Optional.
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={(e) => handleResumeUpload(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>

                {uploadError && (
                  <p className="text-xs text-red-400">{uploadError}</p>
                )}

                {form.resume_file_name && (
                  <div className="rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#7064f2]" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-white">
                            {form.resume_file_name}
                          </div>
                          <div className="text-xs text-[#8f94a6]">
                            Skills and projects extracted. Review before continuing.
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingResume(!editingResume)}
                        className="text-xs font-medium text-[#b2b8cd] hover:text-white shrink-0"
                      >
                        {editingResume ? "Done" : "Edit"}
                      </button>
                    </div>

                    {form.extracted_skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {form.extracted_skills.map((s) => (
                          <span key={s} className="pill-badge py-0.5 px-2.5 text-[11px]">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {editingResume && (
                      <textarea
                        rows={4}
                        value={form.resume_summary}
                        onChange={(e) => setForm({ ...form, resume_summary: e.target.value })}
                        className="w-full rounded-lg border border-[#1f1e2a] bg-[#050608] p-3 text-xs text-white outline-none focus:border-[#7064f2]"
                      />
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#8f94a6]">
                    Job description (optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Paste the job description here"
                    value={form.job_description}
                    onChange={(e) => setForm({ ...form, job_description: e.target.value })}
                    className="w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-3.5 text-sm text-white placeholder:text-[#5c6073] outline-none focus:border-[#7064f2]"
                  />
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="divide-y divide-[#1f1e2a] text-xs">
                  {[
                    ["Role", form.target_role],
                    ["Type", form.interview_type],
                    ["Level", form.experience_level],
                    ["Difficulty", form.difficulty],
                    ["Length", `${form.duration_minutes} min`],
                    ["Style", form.personality],
                    ["Resume", form.resume_file_name || "None attached"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-2.5">
                      <span className="text-[#8f94a6]">{k}</span>
                      <span className="font-medium text-white">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setScheduleMode("now")}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      scheduleMode === "now"
                        ? "border-[#7064f2] bg-[#151822]"
                        : "border-[#1f1e2a] bg-[#0a0b0f] hover:border-[#3a3860]"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          scheduleMode === "now" ? "bg-[#7064f2]" : "border border-[#8f94a6]"
                        }`}
                      />
                      Start now
                    </div>
                    <div className="mt-1 pl-4 text-xs text-[#8f94a6]">Go to mic check</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScheduleMode("later")}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      scheduleMode === "later"
                        ? "border-[#7064f2] bg-[#151822]"
                        : "border-[#1f1e2a] bg-[#0a0b0f] hover:border-[#3a3860]"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          scheduleMode === "later" ? "bg-[#7064f2]" : "border border-[#8f94a6]"
                        }`}
                      />
                      Schedule for later
                    </div>
                    <div className="mt-1 pl-4 text-xs text-[#8f94a6]">Date, time, reminder</div>
                  </button>
                </div>

                {scheduleMode === "later" && (
                  <input
                    type="datetime-local"
                    value={form.scheduled_at}
                    onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white outline-none focus:border-[#7064f2]"
                  />
                )}

                <label className="flex items-center gap-2.5 text-xs text-[#b2b8cd] cursor-pointer">
                  <button
                    type="button"
                    onClick={() => setConsent(!consent)}
                    className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                      consent
                        ? "border-[#7064f2] bg-[#7064f2] text-white"
                        : "border-[#3a3860] bg-[#0a0b0f]"
                    }`}
                  >
                    {consent && <Check className="h-3 w-3" />}
                  </button>
                  <span>I agree to my answers being transcribed to generate feedback.</span>
                </label>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Bar inside Card matching PDF */}
          <div className="mt-7 flex items-center justify-between border-t border-[#1f1e2a] pt-5">
            {step === 1 ? (
              <span className="text-xs text-[#8f94a6]">Takes about two minutes</span>
            ) : (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="btn-outline h-9 px-4 text-xs"
              >
                Back
              </button>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="btn-white h-9 px-5 text-xs"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={!consent || submitting}
                onClick={handleConfirm}
                className="btn-white h-9 px-5 text-xs"
              >
                {submitting
                  ? "Starting..."
                  : scheduleMode === "later"
                  ? "Schedule interview"
                  : "Start interview"}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function NewInterviewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050608]" />}>
      <WizardContent />
    </Suspense>
  );
}
