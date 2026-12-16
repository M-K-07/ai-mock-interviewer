"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2 } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const STEPS = [
  "Analyzing responses & transcript turns",
  "Evaluating communication & clarity",
  "Reviewing role-specific knowledge",
  "Preparing improvement recommendations",
];

function ProcessingContent() {
  const { sessionId } = useParams();
  const router = useRouter();
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
    }, 800);

    fetch("/api/evaluations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    })
      .then(() => {
        setTimeout(() => {
          router.replace(`/interview/${sessionId}/feedback`);
        }, 1200);
      })
      .catch(() => {
        router.replace(`/interview/${sessionId}/feedback`);
      });

    return () => clearInterval(timer);
  }, [sessionId, router]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#050608] px-6 text-white overflow-hidden">
      <div
        className="ambient-glow"
        style={{ width: 640, height: 280, opacity: 0.3 }}
      />
      <div className="relative z-10 mb-8">
        <BrandLogo />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface-card relative z-10 w-full max-w-[480px] p-8 space-y-6"
      >
        <div>
          <h1 className="text-2xl font-medium text-white">Evaluating your interview</h1>
          <p className="mt-1.5 text-sm text-[#8f94a6]">
            Generating evidence-based scores and actionable feedback...
          </p>
        </div>

        <div className="space-y-3.5">
          {STEPS.map((label, idx) => {
            const done = idx < activeStep;
            const current = idx === activeStep;
            return (
              <div key={label} className="flex items-center gap-3 text-sm">
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#9182f8]" />
                ) : current ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#7064f2]" />
                ) : (
                  <span className="h-4 w-4 shrink-0 rounded-full border border-[#1f1e2a]" />
                )}
                <span className={done || current ? "text-white" : "text-[#8f94a6]"}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

export default function ProcessingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050608]" />}>
      <ProcessingContent />
    </Suspense>
  );
}
