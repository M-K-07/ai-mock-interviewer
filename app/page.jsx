"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Mic,
  Sparkles,
  BarChart3,
  Briefcase,
  Code2,
  TrendingUp,
  Landmark,
  Check,
  ChevronDown,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import AuthNavActions from "@/components/AuthNavActions";

const WAVE_HEIGHTS = [
  17, 26, 35, 44, 9, 18, 27, 36, 45, 10, 19, 28, 37, 46, 11, 20, 29, 38, 47, 12,
  21, 30, 39, 48, 13, 22, 31, 40, 49, 14, 23, 32, 41, 50, 15, 24, 33, 42, 51, 16,
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Configure your role",
    desc: "Pick any technical or non-technical role, difficulty, length, and optionally attach your resume.",
  },
  {
    step: "02",
    title: "Speak naturally",
    desc: "Real-time AI voice interviewer listens, adapts follow-ups from your answers, and supports natural interruptions.",
  },
  {
    step: "03",
    title: "Review evidence-based feedback",
    desc: "Get a structured /100 score, skill breakdown, stronger answer examples, and your next practice target.",
  },
];

const ROLE_CATEGORIES = [
  {
    icon: Code2,
    name: "Technology",
    roles: ["Software Engineer", "Frontend Developer", "Backend Developer", "Data Analyst", "DevOps"],
  },
  {
    icon: Briefcase,
    name: "Business",
    roles: ["Product Manager", "Business Analyst", "HR Executive", "Operations Manager"],
  },
  {
    icon: TrendingUp,
    name: "Sales & Marketing",
    roles: ["Sales Executive", "Marketing Manager", "Digital Marketing", "Account Executive"],
  },
  {
    icon: Landmark,
    name: "Finance",
    roles: ["Financial Analyst", "Accountant", "Finance Executive", "Investment Analyst"],
  },
];

const FAQS = [
  {
    q: "Can I interrupt the AI interviewer mid-sentence?",
    a: "Yes. Browser voice activity detection (VAD) detects when you start speaking, immediately stops AI audio playback, and processes your response.",
  },
  {
    q: "Is it only for software engineering?",
    a: "No. Mock Mate supports Technology, Business, Sales & Marketing, Finance, and custom roles with tailored evaluation rubrics.",
  },
  {
    q: "Do I have to upload a resume?",
    a: "No, resume upload is optional. When you do upload one, we extract key skills and projects to personalize your questions.",
  },
  {
    q: "How is my score calculated?",
    a: "Scores are grounded in transcript evidence across domain knowledge, communication, problem solving, answer relevance, and delivery.",
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="relative min-h-screen bg-[#050608] text-white overflow-hidden">
      {/* Ambient indigo glow */}
      <div
        className="ambient-glow"
        style={{ width: 720, height: 360, left: "50%", marginLeft: -360, top: 680, opacity: 0.35 }}
      />

      {/* Navbar */}
      <header className="relative z-10 mx-auto flex max-w-[1200px] items-center justify-between px-6 py-4 md:px-8">
        <Link href="/">
          <BrandLogo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#dee1ea] md:flex">
          <a href="#how-it-works" className="hover:text-white transition-colors">
            How it works
          </a>
          <a href="#roles" className="hover:text-white transition-colors">
            Roles
          </a>
          <a href="#pricing" className="hover:text-white transition-colors">
            Pricing
          </a>
          <a href="#faq" className="hover:text-white transition-colors">
            FAQ
          </a>
        </nav>
        <Suspense fallback={<div className="h-10 w-36 rounded-xl bg-[#0f1219]" />}>
          <AuthNavActions />
        </Suspense>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 mx-auto flex max-w-[780px] flex-col items-center px-6 pt-16 pb-14 text-center md:pt-20">
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="pill-badge mb-6"
        >
          <span className="h-2 w-2 rounded-full bg-[#7064f2]" />
          Voice interviews for any role
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="text-4xl font-medium tracking-[-0.025em] leading-[1.15] text-white sm:text-5xl md:text-[54px]"
        >
          Practice the interview before it happens.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.16 }}
          className="mt-5 max-w-[620px] text-lg leading-relaxed text-[#dee1ea] sm:text-[21px]"
        >
          An AI interviewer that listens, asks follow-ups from your answers, and shows you what to fix.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.24 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <Link href="/dashboard/interviews/new" className="btn-white h-12 px-6 text-[15px]">
            Start your interview
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="#sample-report" className="btn-outline h-12 px-6 text-[15px]">
            View sample report
          </a>
        </motion.div>
      </section>

      {/* Hero Live Preview Mockup (Matching UI Screens) */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, delay: 0.3 }}
        className="relative z-10 mx-auto max-w-[1080px] px-6 pb-24"
      >
        <div className="grid overflow-hidden rounded-2xl border border-[#1f1e2a] bg-[#0f1219] shadow-[0_0_0_1px_rgba(112,100,242,0.25),0_0_90px_rgba(112,100,242,0.22)] md:h-[460px] md:grid-cols-[200px_1fr_270px]">
          {/* Left mini nav */}
          <div className="hidden flex-col gap-1 border-r border-[#1f1e2a] bg-[#0a0b0f] p-4 md:flex">
            <BrandLogo size="sm" />
            <div className="h-4" />
            <div className="rounded-xl bg-[#151822] px-3 py-2.5 text-sm font-medium text-white">
              Interview
            </div>
            <div className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#8f94a6]">
              Transcript
            </div>
            <div className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#8f94a6]">
              Feedback
            </div>
            <div className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#8f94a6]">
              History
            </div>
          </div>

          {/* Center live stage */}
          <div className="flex flex-col justify-between p-7 md:p-9">
            <div className="flex items-center justify-between text-xs font-medium text-[#8f94a6]">
              <span className="flex items-center gap-2 text-white">
                <span className="h-2 w-2 rounded-full bg-[#7064f2] animate-live-pulse" />
                Live
              </span>
              <span className="font-mono text-sm">12:40</span>
            </div>

            <div className="my-6 text-2xl font-medium leading-[1.25] tracking-[-0.02em] text-white md:text-[30px]">
              How would you handle a refresh token that gets reused after rotation?
            </div>

            <div className="flex h-14 items-center gap-1 overflow-hidden">
              {WAVE_HEIGHTS.map((h, i) => (
                <div
                  key={i}
                  className="wave-bar"
                  style={{
                    height: h,
                    animationDelay: `${-((i % 12) * 110)}ms`,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Right live transcript / context panel */}
          <div className="hidden flex-col justify-between border-l border-[#1f1e2a] bg-[#0a0b0f] p-5 md:flex">
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-[#8f94a6]">
                Adaptive follow-up
              </div>
              <div className="mt-4 space-y-3 text-xs leading-relaxed">
                <div className="rounded-xl border border-[#1f1e2a] bg-[#0f1219] p-3 text-[#b2b8cd]">
                  <span className="block font-medium text-white mb-1">You</span>
                  &ldquo;I implemented JWT rotation with short-lived access tokens...&rdquo;
                </div>
                <div className="rounded-xl border border-[#7064f2]/40 bg-[#151822] p-3 text-[#dee1ea]">
                  <span className="block font-medium text-[#9182f8] mb-1">AI Interviewer</span>
                  Probing token reuse detection based on your previous answer.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#8f94a6]">
              <Mic className="h-3.5 w-3.5 text-[#7064f2]" />
              Barge-in ready · Speak anytime
            </div>
          </div>
        </div>
      </motion.section>

      {/* How it works */}
      <section id="how-it-works" className="relative z-10 mx-auto max-w-[1120px] px-6 py-20">
        <div className="mb-12">
          <div className="text-sm font-medium text-[#9182f8]">How it works</div>
          <h2 className="mt-2 text-3xl font-medium tracking-[-0.02em] text-[#f8f9fc]">
            From setup to actionable feedback in minutes.
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {HOW_IT_WORKS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: idx * 0.1 }}
              className="surface-card-hover p-7"
            >
              <div className="font-mono text-xs font-medium text-[#9182f8]">{item.step}</div>
              <h3 className="mt-3 text-lg font-medium text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8f94a6]">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Supported Role Categories */}
      <section id="roles" className="relative z-10 mx-auto max-w-[1120px] px-6 py-16">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="text-sm font-medium text-[#9182f8]">Supported roles</div>
            <h2 className="mt-2 text-3xl font-medium tracking-[-0.02em] text-[#f8f9fc]">
              Built for technical and non-technical careers.
            </h2>
          </div>
          <Link href="/dashboard/interviews/new" className="btn-outline">
            Explore role setup
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROLE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <div key={cat.name} className="surface-card-hover p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] text-[#9182f8]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-medium text-white">{cat.name}</h3>
                <ul className="mt-3 space-y-1.5 text-sm text-[#8f94a6]">
                  {cat.roles.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sample Report Preview */}
      <section id="sample-report" className="relative z-10 mx-auto max-w-[1120px] px-6 py-16">
        <div className="surface-card p-8 md:p-10">
          <div className="grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-center">
            <div>
              <span className="pill-badge">
                <Sparkles className="h-3.5 w-3.5 text-[#9182f8]" />
                Sample Evaluation Report
              </span>
              <h2 className="mt-4 text-3xl font-medium tracking-[-0.02em] text-white">
                Know what went right, what was missing, and what to practice next.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#8f94a6]">
                Every session produces rubric-backed skill scores, question-by-question feedback, and a personalized next-practice recommendation.
              </p>
              <Link href="/dashboard/interviews/new" className="btn-white mt-6">
                Run your first session
              </Link>
            </div>
            <div className="rounded-2xl border border-[#1f1e2a] bg-[#0a0b0f] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#1f1e2a] pb-4">
                <div>
                  <div className="text-xs text-[#8f94a6]">Frontend Developer · Intermediate</div>
                  <div className="mt-1 text-lg font-medium text-white">Overall Score</div>
                </div>
                <div className="text-3xl font-semibold text-[#9182f8]">82/100</div>
              </div>
              {[
                { label: "Domain knowledge", score: 85 },
                { label: "Problem solving", score: 82 },
                { label: "Communication", score: 78 },
                { label: "Answer relevance", score: 90 },
              ].map((m) => (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#b2b8cd]">{m.label}</span>
                    <span className="font-medium text-white">{m.score}/100</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1f1e2a] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7064f2] animate-fill-bar"
                      style={{ width: `${m.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="relative z-10 mx-auto max-w-[1120px] px-6 py-16">
        <div className="mb-10 text-center">
          <div className="text-sm font-medium text-[#9182f8]">Pricing</div>
          <h2 className="mt-2 text-3xl font-medium tracking-[-0.02em] text-white">
            Start free. Upgrade when you need unlimited prep.
          </h2>
        </div>
        <div className="mx-auto grid max-w-[820px] gap-6 md:grid-cols-2">
          <div className="surface-card p-8 flex flex-col justify-between">
            <div>
              <div className="text-sm font-medium text-[#b2b8cd]">Starter</div>
              <div className="mt-2 text-4xl font-semibold text-white">
                \$0 <span className="text-sm font-normal text-[#8f94a6]">/ month</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-[#b2b8cd]">
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#7064f2]" /> 3 live voice interviews / month</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#7064f2]" /> Resume parsing & custom roles</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#7064f2]" /> Full Q&A evaluation report</li>
              </ul>
            </div>
            <Link href="/sign-up" className="btn-outline mt-8 w-full">
              Get started free
            </Link>
          </div>

          <div className="surface-card border-[#7064f2]/60 p-8 flex flex-col justify-between shadow-[0_0_40px_rgba(112,100,242,0.12)]">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#9182f8]">Pro</span>
                <span className="pill-badge text-xs py-1 px-2.5">Popular</span>
              </div>
              <div className="mt-2 text-4xl font-semibold text-white">
                \$19 <span className="text-sm font-normal text-[#8f94a6]">/ month</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-[#dee1ea]">
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#9182f8]" /> Unlimited voice interviews</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#9182f8]" /> Company & JD deep tailoring</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#9182f8]" /> Performance trend analytics</li>
              </ul>
            </div>
            <Link href="/sign-up" className="btn-white mt-8 w-full">
              Start Pro trial
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative z-10 mx-auto max-w-[780px] px-6 py-16">
        <h2 className="mb-8 text-center text-3xl font-medium tracking-[-0.02em] text-white">
          Frequently asked questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="surface-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-white hover:bg-[#151822]/50 transition-colors"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#8f94a6] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#1f1e2a] px-6 py-4 text-sm leading-relaxed text-[#8f94a6]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#1f1e2a] py-10 text-center text-xs text-[#8f94a6]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <BrandLogo size="sm" />
          <p>© 2026 Mock Mate. Practice smarter.</p>
        </div>
      </footer>
    </div>
  );
}
