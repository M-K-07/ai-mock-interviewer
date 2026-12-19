"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Loader2, Check, X, Plus } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { DIFFICULTIES } from "@/lib/roles";
import {
  PROJECT_SETTINGS,
  QUICK_DURATIONS,
  TOPIC_CATEGORIES,
  TOPIC_LIBRARY,
  suggestTopicsFromSkills,
} from "@/lib/topics";

function QuickPracticeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get("topic") || "";
  const initialDifficulty = searchParams.get("difficulty") || "Intermediate";

  const [step, setStep] = useState(initialTopic ? 3 : 1);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Resume state (session-scoped)
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeId, setResumeId] = useState(null);
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);
  const [resumeSummary, setResumeSummary] = useState("");

  // Topic selection state
  const [selectedTopic, setSelectedTopic] = useState(initialTopic || "SQL");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [customTopicInput, setCustomTopicInput] = useState("");
  const [savedCustomTopics, setSavedCustomTopics] = useState([]);

  // Step 3 setup state
  const [difficulty, setDifficulty] = useState(initialDifficulty);
  const [duration, setDuration] = useState(15);
  const [projectSetting, setProjectSetting] = useState("When relevant");
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [addingProject, setAddingProject] = useState(false);
  const [newProjectText, setNewProjectText] = useState("");

  useEffect(() => {
    fetch("/api/topics")
      .then((r) => (r.ok ? r.json() : { customTopics: [] }))
      .then((d) => setSavedCustomTopics(d.customTopics || []))
      .catch(() => {});
  }, []);

  async function handleResumeUpload(file) {
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resumes", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Could not parse resume.");
        return;
      }
      const { resume } = data;
      const parsed = resume.parsed_profile || {};
      const extractedSkills = parsed.skills || [];
      const extractedProjects = (parsed.projects || []).map((p, idx) => {
        const [title, detail] = p.split(" — ");
        return {
          id: `proj_${idx}`,
          name: title?.trim() || p,
          description: detail?.trim() || "Extracted from your resume",
        };
      });

      setResumeId(resume.id);
      setResumeFileName(resume.file_name);
      setSkills(extractedSkills);
      setProjects(extractedProjects);
      setSelectedProjects(extractedProjects.slice(0, 2).map((p) => `${p.name}: ${p.description}`));
      setResumeSummary(parsed.experienceSummary || "");

      // Auto-pick best suggested topic from resume
      const suggested = suggestTopicsFromSkills(extractedSkills);
      if (suggested[0]) setSelectedTopic(suggested[0].name);
    } catch {
      setUploadError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function handleAddCustomTopic() {
    const clean = customTopicInput.trim();
    if (!clean) return;
    setCustomTopicInput("");
    setSelectedTopic(clean);

    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: clean }),
      });
      if (res.ok) {
        const { topic } = await res.json();
        setSavedCustomTopics((prev) =>
          prev.some((t) => t.name.toLowerCase() === topic.name.toLowerCase())
            ? prev
            : [topic, ...prev]
        );
      }
    } catch {}
  }

  async function handleRemoveCustomTopic(id, name) {
    setSavedCustomTopics((prev) => prev.filter((t) => t.id !== id));
    if (selectedTopic === name) setSelectedTopic("SQL");
    await fetch(`/api/topics?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
  }

  function toggleProject(proj) {
    const label = `${proj.name}: ${proj.description}`;
    setSelectedProjects((prev) =>
      prev.includes(label) ? prev.filter((p) => p !== label) : [...prev, label]
    );
  }

  function handleSaveManualProject() {
    const clean = newProjectText.trim();
    if (!clean) return;
    const item = { id: `manual_${Date.now()}`, name: clean, description: "Added manually" };
    setProjects((prev) => [...prev, item]);
    setSelectedProjects((prev) => [...prev, `${item.name}: ${item.description}`]);
    setNewProjectText("");
    setAddingProject(false);
  }

  async function handleStartInterview() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "topic",
          topic_name: selectedTopic,
          target_role: `${selectedTopic} Drill`,
          industry: "Technology",
          interview_type: "Technical",
          experience_level: "Mid",
          difficulty,
          duration_minutes: duration,
          personality: "Professional",
          resume_id: resumeId,
          resume_summary: resumeSummary,
          project_setting: projectSetting,
          selected_projects: projectSetting === "Off" ? [] : selectedProjects,
        }),
      });
      if (res.ok) {
        const { session } = await res.json();
        router.push(`/interview/${session.id}/prepare`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const suggestedTopics = suggestTopicsFromSkills(skills);
  const filteredLibrary =
    categoryFilter === "All"
      ? TOPIC_LIBRARY
      : TOPIC_LIBRARY.filter((t) => t.category === categoryFilter);

  return (
    <div className="relative min-h-screen bg-[#050608] text-white overflow-hidden">
      <div
        className="ambient-glow"
        style={{ width: 640, height: 240, left: "50%", marginLeft: -320, top: -120, opacity: 0.28 }}
      />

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

      <main className="relative z-10 mx-auto max-w-[920px] px-6 pt-3 pb-16 transition-all">
        {/* 3-Segment Progress Bar */}
        <div className="mb-7 space-y-2.5">
          <div className="grid max-w-[180px] grid-cols-3 gap-2">
            {[1, 2, 3].map((s) => (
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
          <div className="text-xs font-medium text-[#8f94a6]">
            Quick practice · Step {step} of 3
          </div>

          {step === 1 && (
            <>
              <h1 className="text-3xl font-medium tracking-[-0.02em] text-[#f8f9fc]">
                Add your resume
              </h1>
              <p className="text-sm text-[#8f94a6]">
                We use it to suggest topics and find your projects. You can skip this and pick a topic yourself.
              </p>
            </>
          )}
          {step === 2 && (
            <>
              <h1 className="text-3xl font-medium tracking-[-0.02em] text-[#f8f9fc]">
                Pick a topic
              </h1>
              <p className="text-sm text-[#8f94a6]">
                A focused 10 to 20 minute interview on one topic.
              </p>
            </>
          )}
          {step === 3 && (
            <>
              <h1 className="text-3xl font-medium tracking-[-0.02em] text-[#f8f9fc]">
                Set up your {selectedTopic} interview
              </h1>
              <p className="text-sm text-[#8f94a6]">
                Choose a level and length. Questions stay focused on {selectedTopic}, using projects only when relevant.
              </p>
            </>
          )}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="qp1"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="surface-card p-6 sm:p-7 space-y-5"
            >
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleResumeUpload(e.dataTransfer.files?.[0]);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#2b2942] bg-[#0a0b0f] py-8 px-4 text-center hover:border-[#7064f2] transition-colors"
              >
                {uploading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[#9182f8]" />
                ) : (
                  <Upload className="h-5 w-5 text-[#8f94a6]" />
                )}
                <span className="mt-2.5 text-sm font-medium text-white">
                  {uploading ? "Extracting skills & projects..." : "Drop your resume here"}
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

              {uploadError && <p className="text-xs text-red-400">{uploadError}</p>}

              {resumeFileName && (
                <>
                  <div className="flex items-center justify-between rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-4 py-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#7064f2]" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-white">{resumeFileName}</div>
                        <div className="text-xs text-[#8f94a6]">
                          Skills and projects extracted. Review before continuing.
                        </div>
                      </div>
                    </div>
                    <label className="cursor-pointer text-xs font-medium text-[#b2b8cd] hover:text-white shrink-0">
                      Replace
                      <input
                        type="file"
                        accept=".pdf,.docx,.txt,.md"
                        onChange={(e) => handleResumeUpload(e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {skills.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#8f94a6]">Skills found</div>
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((s) => (
                          <span key={s} className="pill-badge py-1 px-3 text-xs">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {projects.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#8f94a6]">Projects found</div>
                      <div className="space-y-2">
                        {projects.slice(0, 4).map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[#7064f2]/35 bg-[#0a0b0f] px-4 py-3"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded bg-[#7064f2]" />
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-white">{p.name}</div>
                              </div>
                            </div>
                            <span className="pill-badge py-0.5 px-2.5 text-[11px] shrink-0">
                              Detected
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="flex items-center justify-between border-t border-[#1f1e2a] pt-5">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-medium text-[#8f94a6] hover:text-white transition-colors"
                >
                  Skip, choose a topic
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-white h-9 px-5 text-xs"
                >
                  Continue
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="qp2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-7"
            >
              {/* Suggested from resume (or popular when skipped) */}
              <div className="space-y-3">
                <div className="text-xs font-medium text-[#8f94a6]">
                  {skills.length ? "Suggested from your resume" : "Recommended drills"}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {suggestedTopics.map((t) => {
                    const active = selectedTopic === t.name;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTopic(t.name)}
                        className={`rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? "border-[#7064f2] bg-[#151822] shadow-[0_0_0_1px_rgba(112,100,242,0.25)]"
                            : "border-[#1f1e2a] bg-[#0f1219] hover:border-[#3a3860]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          {active ? (
                            <span className="h-3 w-3 rounded-full bg-[#7064f2]" />
                          ) : skills.length > 0 ? (
                            <span className="pill-badge py-0.5 px-2 text-[10px]">From resume</span>
                          ) : null}
                        </div>
                        <div className="mt-3 text-base font-medium text-white">{t.name}</div>
                        <div className="mt-1 text-xs text-[#8f94a6]">{t.tagline}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Your own topic (saved to account) */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[#8f94a6]">Your own topic</div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add your own topic, e.g. GraphQL"
                    value={customTopicInput}
                    onChange={(e) => setCustomTopicInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCustomTopic())}
                    className="h-10 flex-1 min-w-[220px] rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-sm text-white placeholder:text-[#5c6073] outline-none focus:border-[#7064f2]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomTopic}
                    className="btn-outline h-10 px-4 text-xs"
                  >
                    Add topic
                  </button>
                  {savedCustomTopics.map((ct) => (
                    <span
                      key={ct.id}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        selectedTopic === ct.name
                          ? "border-[#7064f2] bg-[#151822] text-white"
                          : "border-[#1f1e2a] bg-[#0a0b0f] text-[#b2b8cd] hover:text-white"
                      }`}
                    >
                      <button type="button" onClick={() => setSelectedTopic(ct.name)}>
                        {ct.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomTopic(ct.id, ct.name)}
                        aria-label={`Remove ${ct.name}`}
                        className="text-[#8f94a6] hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Browse all topics */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#8f94a6]">Browse all topics</div>
                    <div className="mt-1 text-xs text-[#666b7d]">
                      Focus areas are examples; interview questions adapt to your experience and answers.
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TOPIC_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                          categoryFilter === cat
                            ? "bg-[#151822] text-white border border-[#2c2b44]"
                            : "text-[#8f94a6] hover:text-white"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredLibrary.map((t) => {
                    const active = selectedTopic === t.name;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTopic(t.name)}
                        className={`rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? "border-[#7064f2] bg-[#151822]"
                            : "border-[#1f1e2a] bg-[#0f1219] hover:border-[#3a3860]"
                        }`}
                      >
                        <div className="mt-3 text-sm font-medium text-white">{t.name}</div>
                        <div className="mt-1 text-xs text-[#8f94a6]">{t.tagline}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#1f1e2a] pt-5">
                <span className="text-xs text-[#8f94a6]">
                  <strong className="text-white">{selectedTopic}</strong> selected · 10 to 20 min
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="btn-outline h-9 px-4 text-xs"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="btn-white h-9 px-5 text-xs"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="qp3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="surface-card p-6 sm:p-7 space-y-6"
            >
              {/* Difficulty */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#8f94a6]">Difficulty</div>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-1 sm:grid-cols-4">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                        difficulty === d
                          ? "bg-[#151822] text-white border border-[#2c2b44]"
                          : "text-[#8f94a6] hover:text-white border border-transparent"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#8f94a6]">Duration</div>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-1">
                  {QUICK_DURATIONS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDuration(mins)}
                      className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                        duration === mins
                          ? "bg-[#151822] text-white border border-[#2c2b44]"
                          : "text-[#8f94a6] hover:text-white border border-transparent"
                      }`}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>

              {/* Project question frequency control */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#8f94a6]">
                  Project follow-ups (capped so the topic leads)
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-1">
                  {PROJECT_SETTINGS.map((ps) => (
                    <button
                      key={ps.id}
                      type="button"
                      onClick={() => setProjectSetting(ps.id)}
                      className={`rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                        projectSetting === ps.id
                          ? "bg-[#151822] text-white border border-[#2c2b44]"
                          : "text-[#8f94a6] hover:text-white border border-transparent"
                      }`}
                    >
                      <div>{ps.id}</div>
                      <div className="text-[10px] font-normal text-[#8f94a6]">{ps.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional project context */}
              {projectSetting !== "Off" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#8f94a6]">
                      Optional project context for follow-ups
                    </span>
                    <span className="text-[#8f94a6]">{selectedProjects.length} selected</span>
                  </div>

                  {projects.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#1f1e2a] bg-[#0a0b0f] p-4 text-xs text-[#8f94a6]">
                      No resume uploaded—that&apos;s completely fine. The interview will run on {selectedTopic} scenarios, or you can add a project below.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {projects.map((p) => {
                        const label = `${p.name}: ${p.description}`;
                        const checked = selectedProjects.includes(label);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => toggleProject(p)}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                              checked
                                ? "border-[#7064f2] bg-[#151822]"
                                : "border-[#1f1e2a] bg-[#0a0b0f] hover:border-[#3a3860]"
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  checked
                                    ? "border-[#7064f2] bg-[#7064f2] text-white"
                                    : "border-[#3a3860] bg-[#050608]"
                                }`}
                              >
                                {checked && <Check className="h-3 w-3" />}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-white">{p.name}</div>
                              </div>
                            </div>
                            <span className="pill-badge py-0.5 px-2.5 text-[11px] shrink-0">
                              {selectedTopic}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {addingProject ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g., E-commerce order service with PostgreSQL"
                        value={newProjectText}
                        onChange={(e) => setNewProjectText(e.target.value)}
                        className="h-10 flex-1 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] px-3.5 text-xs text-white outline-none focus:border-[#7064f2]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveManualProject}
                        className="btn-white h-10 px-4 text-xs"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingProject(true)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] py-2.5 text-xs font-medium text-[#b2b8cd] hover:border-[#3a3860] hover:text-white transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add a project
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#1f1e2a] pt-5">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-outline h-9 px-4 text-xs"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleStartInterview}
                  className="btn-white h-9 px-5 text-xs"
                >
                  {submitting ? "Starting..." : "Start interview"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function QuickPracticePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050608]" />}>
      <QuickPracticeContent />
    </Suspense>
  );
}
