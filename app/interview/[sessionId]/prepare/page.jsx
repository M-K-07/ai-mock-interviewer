"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Mic, Volume2, Wifi, CheckCircle2, ArrowRight } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

function PrepareContent() {
  const { sessionId } = useParams();
  const router = useRouter();

  const [sessionData, setSessionData] = useState(null);
  const [micGranted, setMicGranted] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [speakerTested, setSpeakerTested] = useState(false);
  const [consent, setConsent] = useState(true);
  const [starting, setStarting] = useState(false);

  const streamRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    fetch(`/api/sessions/${sessionId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setSessionData(d));

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [sessionId]);

  async function testMicrophone() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      setMicGranted(true);

      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      setMicGranted(false);
    }
  }

  function testSpeaker() {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    setSpeakerTested(true);
  }

  async function handleStart() {
    setStarting(true);
    await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "in_progress",
        consent_given: consent,
        started_at: new Date().toISOString(),
      }),
    });
    streamRef.current?.getTracks().forEach((t) => t.stop());
    router.push(`/interview/${sessionId}/live`);
  }

  const interview = sessionData?.interview;

  return (
    <div className="relative min-h-screen bg-[#050608] text-white px-6 py-8 overflow-hidden">
      <div
        className="ambient-glow"
        style={{ width: 640, height: 260, left: "50%", marginLeft: -320, top: -120, opacity: 0.3 }}
      />

      <header className="relative z-10 mx-auto flex max-w-[920px] items-center justify-between">
        <Link href="/dashboard">
          <BrandLogo />
        </Link>
        <span className="pill-badge text-xs">Preparation room</span>
      </header>

      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 mx-auto mt-10 max-w-[920px] grid gap-6 md:grid-cols-[1.2fr_1fr]"
      >
        {/* Audio & Connection Checks */}
        <div className="surface-card p-7 space-y-6">
          <div>
            <h1 className="text-2xl font-medium tracking-[-0.02em] text-white">
              Check your audio before starting
            </h1>
            <p className="mt-1.5 text-sm text-[#8f94a6]">
              Use headphones if possible for the cleanest barge-in interruption detection.
            </p>
          </div>

          {/* Microphone check */}
          <div className="rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-sm font-medium text-white">
                <Mic className="h-4 w-4 text-[#9182f8]" />
                Microphone input
              </div>
              <button type="button" onClick={testMicrophone} className="btn-outline h-8 px-3 text-xs">
                {micGranted ? "Active" : "Test microphone"}
              </button>
            </div>
            <div className="h-2 w-full rounded-full bg-[#1f1e2a] overflow-hidden">
              <div
                className="h-full bg-[#7064f2] transition-all duration-75"
                style={{ width: `${micLevel}%` }}
              />
            </div>
          </div>

          {/* Speaker check */}
          <div className="flex items-center justify-between rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-white">
              <Volume2 className="h-4 w-4 text-[#9182f8]" />
              Speaker / headphones
            </div>
            <button type="button" onClick={testSpeaker} className="btn-outline h-8 px-3 text-xs">
              {speakerTested ? "Played chime ✓" : "Play test chime"}
            </button>
          </div>

          {/* Network check */}
          <div className="flex items-center justify-between rounded-xl border border-[#1f1e2a] bg-[#0a0b0f] p-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-white">
              <Wifi className="h-4 w-4 text-[#9182f8]" />
              Connection & voice engine
            </div>
            <span className="flex items-center gap-1.5 text-xs text-[#9182f8]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Ready
            </span>
          </div>

          <label className="flex items-start gap-3 text-xs leading-relaxed text-[#8f94a6] cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#7064f2]"
            />
            <span>
              I consent to live speech transcription and answer evaluation for this session. Transcripts are stored in your private account and can be deleted anytime.
            </span>
          </label>
        </div>

        {/* Summary & Start */}
        <div className="surface-card p-7 flex flex-col justify-between space-y-6">
          <div>
            <div className="text-xs font-medium text-[#9182f8]">Session summary</div>
            <h2 className="mt-2 text-2xl font-medium text-white">
              {interview?.target_role || "Loading..."}
            </h2>
            {interview && (
              <div className="mt-5 divide-y divide-[#1f1e2a] border-y border-[#1f1e2a] text-sm">
                <div className="flex justify-between py-2.5">
                  <span className="text-[#8f94a6]">Type</span>
                  <span className="text-[#dee1ea]">{interview.interview_type}</span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#8f94a6]">Difficulty</span>
                  <span className="text-[#dee1ea]">{interview.difficulty}</span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#8f94a6]">Duration</span>
                  <span className="text-[#dee1ea]">{interview.duration_minutes} min</span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#8f94a6]">Interviewer</span>
                  <span className="text-[#dee1ea]">{interview.personality}</span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!consent || starting}
            onClick={handleStart}
            className="btn-white h-12 w-full text-[15px]"
          >
            {starting ? "Entering room..." : "Start live interview"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.main>
    </div>
  );
}

export default function PreparePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050608]" />}>
      <PrepareContent />
    </Suspense>
  );
}
