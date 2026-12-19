"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic,
  MicOff,
  RotateCcw,
  Pause,
  Play,
  MessageSquareText,
  X,
  Send,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const WAVE_BARS = [
  17, 26, 35, 44, 9, 18, 27, 36, 45, 10, 19, 28, 37, 46, 11, 20, 29, 38, 47, 12,
  21, 30, 39, 48, 13, 22, 31, 40, 49, 14, 23, 32, 41, 50, 15, 24, 33, 42, 51, 16,
  25, 34, 43, 28,
];

function LiveInterviewContent() {
  const { sessionId } = useParams();
  const router = useRouter();

  const [interview, setInterview] = useState(null);
  const [engineMode, setEngineMode] = useState("initializing");
  const [status, setStatus] = useState("processing"); // speaking | listening | processing | paused
  const [currentQuestion, setCurrentQuestion] = useState("Preparing your first question...");
  const [questionNumber, setQuestionNumber] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [transcripts, setTranscripts] = useState([]);
  const [manualInput, setManualInput] = useState("");
  const [ending, setEnding] = useState(false);
  const [barHeights, setBarHeights] = useState(() => WAVE_BARS.map(() => 8));

  const wsRef = useRef(null);
  const audioCtxRef = useRef(null);
  const playbackTimeRef = useRef(0);
  const activeSourcesRef = useRef([]);
  const recognitionRef = useRef(null);
  const micStreamRef = useRef(null);
  const processorRef = useRef(null);
  const micAnalyserRef = useRef(null);
  const aiAnalyserRef = useRef(null);
  const micAudioCtxRef = useRef(null);
  const mutedRef = useRef(false);
  const pausedRef = useRef(false);
  const statusRef = useRef("processing");
  const languageRef = useRef("English");
  const qCountRef = useRef(1);
  const aiTranscriptRef = useRef("");
  const userTranscriptRef = useRef("");

  mutedRef.current = muted;
  pausedRef.current = paused;
  statusRef.current = status;
  if (interview?.language) languageRef.current = interview.language;

  const persistMessage = useCallback(
    async (role, transcript) => {
      if (!transcript?.trim()) return;
      setTranscripts((prev) => [
        ...prev,
        { id: `${Date.now()}_${Math.random()}`, role, transcript },
      ]);
      fetch(`/api/sessions/${sessionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, transcript }),
      }).catch(() => {});
    },
    [sessionId]
  );

  // Flush queued AI audio immediately on user interruption (barge-in)
  const flushAiAudio = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {}
    }
    activeSourcesRef.current = [];
    if (audioCtxRef.current) {
      playbackTimeRef.current = audioCtxRef.current.currentTime;
    }
  }, []);

  const speakWithBrowser = useCallback(
    (text) => {
      if (typeof window === "undefined" || !window.speechSynthesis) {
        setStatus("listening");
        return;
      }
      flushAiAudio();
      setStatus("speaking");
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.0;
      utter.onend = () => {
        if (!pausedRef.current) setStatus("listening");
      };
      utter.onerror = () => {
        if (!pausedRef.current) setStatus("listening");
      };
      window.speechSynthesis.speak(utter);
    },
    [flushAiAudio]
  );

  const askNextFallbackTurn = useCallback(
    async (userText) => {
      setStatus("processing");
      const res = await fetch("/api/voice/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userTranscript: userText,
          questionCount: qCountRef.current,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        qCountRef.current += 1;
        setQuestionNumber(qCountRef.current);
        setCurrentQuestion(data.question);
        await persistMessage("ai", data.question);
        speakWithBrowser(data.question);
      } else {
        setStatus("listening");
      }
    },
    [persistMessage, sessionId, speakWithBrowser]
  );

  // Play 24kHz PCM chunk from Gemini Live
  const playPcm24k = useCallback((base64Data) => {
    if (!audioCtxRef.current) {
      const ctx = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: 24000,
      });
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      aiAnalyserRef.current = analyser;
    }
    const ctx = audioCtxRef.current;
    const binary = atob(base64Data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const pcm16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(pcm16.length);
    for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768;

    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(float32, 0);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(aiAnalyserRef.current || ctx.destination);

    const startAt = Math.max(ctx.currentTime, playbackTimeRef.current);
    source.start(startAt);
    playbackTimeRef.current = startAt + audioBuffer.duration;
    activeSourcesRef.current.push(source);
    setStatus("speaking");
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
      if (activeSourcesRef.current.length === 0 && !pausedRef.current) {
        setStatus("listening");
      }
    };
  }, []);

  // Initialize session + voice engine
  useEffect(() => {
    let active = true;

    async function init() {
      const sesRes = await fetch(`/api/sessions/${sessionId}`);
      if (!sesRes.ok || !active) return;
      const sesData = await sesRes.json();
      setInterview(sesData.interview);
      if (sesData.messages?.length) {
        setTranscripts(sesData.messages);
      }

      const tokenRes = await fetch("/api/voice/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      if (!tokenRes.ok || !active) return;
      const config = await tokenRes.json();
      setEngineMode(config.mode);

      if (config.mode === "gemini-live" && config.geminiApiKey) {
        startGeminiLive(config, sesData.interview);
      } else {
        startBrowserFallback(sesData.interview);
      }
    }

    async function startGeminiLive(config, iv) {
      const uri = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${config.geminiApiKey}`;
      const ws = new WebSocket(uri);
      wsRef.current = ws;
      let lastSpeechAt = Date.now();
      let fellBack = false;
      let receivedServerMsg = false;

      const triggerFallback = () => {
        if (!active || fellBack) return;
        fellBack = true;
        try {
          processorRef.current?.disconnect();
          micAudioCtxRef.current?.close().catch(() => {});
          ws.close();
        } catch {}
        setEngineMode("browser-vad-fallback");
        startBrowserFallback(iv);
      };

      // If Gemini Live doesn't respond within 8s (e.g. blocked or stalled), fall back cleanly
      const connectTimeout = setTimeout(() => {
        if (!receivedServerMsg) triggerFallback();
      }, 8000);

      ws.onerror = () => {
        clearTimeout(connectTimeout);
        triggerFallback();
      };

      ws.onclose = (ev) => {
        clearTimeout(connectTimeout);
        if (ev.code !== 1000) {
          triggerFallback();
        }
      };

      ws.onopen = async () => {
        ws.send(
          JSON.stringify({
            setup: {
              model: config.model,
              generationConfig: { responseModalities: ["AUDIO"] },
              outputAudioTranscription: {},
              inputAudioTranscription: {},
              systemInstruction: { parts: [{ text: config.systemInstruction }] },
            },
          })
        );

        // Kick off opening question
        ws.send(
          JSON.stringify({
            clientContent: {
              turns: [
                {
                  role: "user",
                  parts: [{ text: "Start the interview naturally like a human hiring manager: greet me warmly, mention the role, and ask me to introduce myself and what I've been working on recently." }],
                },
              ],
              turnComplete: true,
            },
          })
        );

        // Stream 16kHz PCM mic input
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000 },
          });
          micStreamRef.current = stream;
          const ctx = new AudioContext({ sampleRate: 16000 });
          micAudioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.72;
          source.connect(analyser);
          micAnalyserRef.current = analyser;

          const proc = ctx.createScriptProcessor(4096, 1, 1);
          processorRef.current = proc;

          proc.onaudioprocess = (e) => {
            if (mutedRef.current || pausedRef.current || ws.readyState !== WebSocket.OPEN) return;
            const input = e.inputBuffer.getChannelData(0);

            // Local RMS speech detection for instant barge-in + silence gating (saves ~50-60% TPM)
            let sum = 0;
            for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
            const rms = Math.sqrt(sum / input.length);
            if (rms > 0.012) {
              lastSpeechAt = Date.now();
            }
            if (rms > 0.035 && activeSourcesRef.current.length > 0) {
              flushAiAudio();
              setStatus("listening");
            }
            if (Date.now() - lastSpeechAt > 900) return;

            const pcm16 = new Int16Array(input.length);
            for (let i = 0; i < input.length; i++) {
              pcm16[i] = Math.max(-1, Math.min(1, input[i])) * 32767;
            }
            const bytes = new Uint8Array(pcm16.buffer);
            let bin = "";
            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
            ws.send(
              JSON.stringify({
                realtimeInput: {
                  mediaChunks: [{ mimeType: "audio/pcm;rate=16000", data: btoa(bin) }],
                },
              })
            );
          };

          source.connect(proc);
          proc.connect(ctx.destination);
        } catch {}
      };

      ws.onmessage = async (evt) => {
        receivedServerMsg = true;
        clearTimeout(connectTimeout);
        const raw = evt.data instanceof Blob ? await evt.data.text() : evt.data;
        const msg = JSON.parse(raw);

        if (msg.serverContent?.interrupted) {
          flushAiAudio();
          aiTranscriptRef.current = "";
          setStatus("listening");
          return;
        }

        // Capture user's spoken audio transcription (ignore stray non-Latin scripts if English)
        const inText = msg.serverContent?.inputTranscription?.text;
        if (inText) {
          const isEnglish = languageRef.current === "English";
          const cleaned = isEnglish ? inText.replace(/[^\x00-\x7F\u2018-\u201F\u2013-\u2014]/g, "") : inText;
          if (cleaned) userTranscriptRef.current += cleaned;
        }

        // Capture AI's actual spoken audio transcription
        const outText = msg.serverContent?.outputTranscription?.text;
        if (outText) {
          if (userTranscriptRef.current.trim()) {
            const spokenUser = userTranscriptRef.current.trim();
            userTranscriptRef.current = "";
            await persistMessage("user", spokenUser);
          }
          aiTranscriptRef.current += outText;
          setCurrentQuestion(aiTranscriptRef.current.trim());
        }

        const parts = msg.serverContent?.modelTurn?.parts || [];
        for (const p of parts) {
          if (p.inlineData?.data) {
            playPcm24k(p.inlineData.data);
          }
          // Fallback: if outputTranscription wasn't emitted and part is NOT an internal thought
          if (p.text && !p.thought && !outText) {
            const cleaned = p.text.replace(/^\*\*[^*]+\*\*\s*/g, "").trim();
            if (cleaned) {
              aiTranscriptRef.current = cleaned;
              setCurrentQuestion(cleaned);
            }
          }
        }

        if (msg.serverContent?.turnComplete) {
          if (userTranscriptRef.current.trim()) {
            const spokenUser = userTranscriptRef.current.trim();
            userTranscriptRef.current = "";
            await persistMessage("user", spokenUser);
          }
          if (aiTranscriptRef.current.trim()) {
            const spokenAi = aiTranscriptRef.current.trim();
            aiTranscriptRef.current = "";
            await persistMessage("ai", spokenAi);
            qCountRef.current += 1;
            setQuestionNumber(qCountRef.current);
          }
        }
      };
    }

    async function startBrowserFallback(iv) {
      const opening = `Hey, thanks for joining today! I'm glad to chat with you about the ${
        iv?.target_role || "open"
      } role. To kick things off, could you tell me a bit about yourself and what you've been working on recently?`;
      setCurrentQuestion(opening);
      persistMessage("ai", opening);
      speakWithBrowser(opening);

      // Attach mic analyser so waveform syncs with user's voice in fallback mode too
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        micStreamRef.current = stream;
        const ctx = new AudioContext();
        micAudioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        src.connect(analyser);
        micAnalyserRef.current = analyser;
      } catch {}

      const SpeechRecognition =
        typeof window !== "undefined" &&
        (window.SpeechRecognition || window.webkitSpeechRecognition);
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-US";
        recognitionRef.current = rec;

        rec.onresult = (event) => {
          if (mutedRef.current || pausedRef.current) return;
          // Barge-in: if user starts speaking, immediately stop AI speech
          flushAiAudio();
          const latest = event.results[event.results.length - 1];
          const text = latest[0]?.transcript?.trim();
          if (latest.isFinal && text) {
            persistMessage("user", text);
            askNextFallbackTurn(text);
          }
        };

        rec.onend = () => {
          if (active && !pausedRef.current) {
            try {
              rec.start();
            } catch {}
          }
        };

        try {
          rec.start();
        } catch {}
      }
    }

    init();

    return () => {
      active = false;
      flushAiAudio();
      wsRef.current?.close();
      recognitionRef.current?.stop();
      processorRef.current?.disconnect();
      micAudioCtxRef.current?.close().catch(() => {});
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [askNextFallbackTurn, flushAiAudio, persistMessage, playPcm24k, sessionId, speakWithBrowser]);

  // Real-time audio-synced waveform loop (syncs with user mic & AI audio)
  useEffect(() => {
    let rafId;
    const micBins = new Uint8Array(64);
    const aiBins = new Uint8Array(64);
    const half = Math.floor(WAVE_BARS.length / 2);

    const renderWave = (time) => {
      if (pausedRef.current) {
        setBarHeights(WAVE_BARS.map(() => 6));
        rafId = requestAnimationFrame(renderWave);
        return;
      }

      const hasMic = micAnalyserRef.current && !mutedRef.current;
      const hasAi = aiAnalyserRef.current && activeSourcesRef.current.length > 0;

      if (hasMic) micAnalyserRef.current.getByteFrequencyData(micBins);
      if (hasAi) aiAnalyserRef.current.getByteFrequencyData(aiBins);

      const next = WAVE_BARS.map((_, i) => {
        // Mirror frequency bins symmetrically from center outward
        const dist = Math.abs(i - half);
        const binIdx = Math.min(31, Math.floor((dist / half) * 28));

        const micVal = hasMic ? micBins[binIdx] / 255 : 0;
        const aiVal = hasAi ? aiBins[binIdx] / 255 : 0;
        let level = Math.max(micVal, aiVal);

        // Subtle fallback pulse when browser speechSynthesis is speaking without AnalyserNode
        if (!hasAi && statusRef.current === "speaking" && level < 0.08) {
          level = 0.25 + 0.3 * Math.abs(Math.sin(time * 0.008 + i * 0.45));
        }

        return Math.round(7 + level * 56);
      });

      setBarHeights(next);
      rafId = requestAnimationFrame(renderWave);
    };

    rafId = requestAnimationFrame(renderWave);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Timer
  useEffect(() => {
    const interval = setInterval(() => {
      if (!pausedRef.current) {
        setElapsed((s) => s + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  function formatTime(secs) {
    const m = String(Math.floor(secs / 60)).padStart(2, "0");
    const s = String(secs % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function togglePause() {
    const next = !paused;
    setPaused(next);
    if (next) {
      flushAiAudio();
      setStatus("paused");
    } else {
      setStatus("listening");
    }
  }

  function handleRepeat() {
    if (currentQuestion) {
      speakWithBrowser(currentQuestion);
    }
  }

  async function handleManualSend(e) {
    e.preventDefault();
    if (!manualInput.trim()) return;
    const text = manualInput.trim();
    setManualInput("");
    flushAiAudio();
    await persistMessage("user", text);
    await askNextFallbackTurn(text);
  }

  async function handleEndInterview() {
    setEnding(true);
    flushAiAudio();
    wsRef.current?.close();
    recognitionRef.current?.stop();
    await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        elapsed_seconds: elapsed,
        questions_asked: qCountRef.current,
      }),
    });
    router.push(`/interview/${sessionId}/processing`);
  }

  const stateLabel =
    status === "speaking"
      ? "AI is speaking"
      : status === "listening"
      ? "Listening · Speak anytime"
      : status === "paused"
      ? "Paused"
      : "Processing response...";

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-[#050608] px-6 py-7 text-white md:px-12 overflow-hidden">
      {/* Bottom signature glow matching Live_interview.html */}
      <div
        className="ambient-glow"
        style={{ width: 760, height: 300, left: "50%", marginLeft: -380, bottom: -190, opacity: 0.45 }}
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between text-sm font-medium text-[#8f94a6]">
        <BrandLogo />
        <span className="pill-badge">
          <span className="h-2 w-2 rounded-full bg-[#7064f2] animate-live-pulse" />
          {interview?.mode === "topic"
            ? `Live · ${interview.topic_name} · ${interview.duration_minutes} min`
            : `Live · ${interview?.target_role || "Interview"}`}
        </span>
        <span className="font-mono text-lg text-white">{formatTime(elapsed)}</span>
      </header>

      {/* Center Stage (No chat bubbles — focused voice experience) */}
      <main className="relative z-10 mx-auto my-auto flex max-w-[920px] flex-col items-center gap-10 py-10 text-center">
        <span className="pill-badge">
          Question {questionNumber} · {stateLabel}
        </span>

        <motion.h1
          key={questionNumber}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-[740px] text-xl font-medium leading-[1.35] tracking-[-0.015em] text-white sm:text-2xl md:text-[26px]"
        >
          {currentQuestion}
        </motion.h1>

        {/* 44-bar Audio-Synced Waveform */}
        <div className="flex h-[72px] items-center gap-[5px]" aria-hidden="true">
          {barHeights.map((h, i) => (
            <div
              key={i}
              className="w-[3px] rounded-[2px] bg-[#9182f8] transition-[height] duration-75 ease-out"
              style={{
                height: h,
                opacity: status === "paused" ? 0.25 : h > 12 ? 1 : 0.5,
              }}
            />
          ))}
        </div>
      </main>

      {/* Bottom Controls */}
      <footer className="relative z-10 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setMuted(!muted)}
          className={`btn-outline h-11 px-4 ${muted ? "border-[#7064f2] text-[#9182f8]" : ""}`}
        >
          {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          {muted ? "Unmute" : "Mute"}
        </button>

        <button type="button" onClick={handleRepeat} className="btn-outline h-11 px-4">
          <RotateCcw className="h-4 w-4" />
          Repeat
        </button>

        <button type="button" onClick={togglePause} className="btn-outline h-11 px-4">
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          {paused ? "Resume" : "Pause"}
        </button>

        <button
          type="button"
          onClick={() => setShowTranscript(!showTranscript)}
          className="btn-outline h-11 px-4"
        >
          <MessageSquareText className="h-4 w-4" />
          Transcript
        </button>

        <button
          type="button"
          disabled={ending}
          onClick={handleEndInterview}
          className="btn-white h-11 px-5"
        >
          {ending ? "Ending..." : "End interview"}
        </button>
      </footer>

      {/* Optional Slide-over Live Transcript Drawer */}
      <AnimatePresence>
        {showTranscript && (
          <motion.aside
            initial={{ x: 360, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 360, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed right-0 top-0 bottom-0 z-30 flex w-full max-w-[360px] flex-col border-l border-[#1f1e2a] bg-[#0a0b0f]/95 backdrop-blur-md p-5"
          >
            <div className="flex items-center justify-between border-b border-[#1f1e2a] pb-3">
              <div>
                <div className="text-sm font-medium text-white">Live transcript</div>
                <div className="text-[11px] text-[#8f94a6]">
                  Engine: {engineMode === "gemini-live" ? "Gemini Live" : "Browser VAD"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTranscript(false)}
                className="rounded-lg p-1.5 text-[#8f94a6] hover:bg-[#151822] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {transcripts.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-xl p-3 text-xs leading-relaxed ${
                    t.role === "ai"
                      ? "border border-[#1f1e2a] bg-[#0f1219] text-[#dee1ea]"
                      : "border border-[#7064f2]/30 bg-[#151822] text-white"
                  }`}
                >
                  <span className="mb-1 block font-medium text-[#9182f8]">
                    {t.role === "ai" ? "AI Interviewer" : "You"}
                  </span>
                  {t.transcript}
                </div>
              ))}
            </div>

            <form onSubmit={handleManualSend} className="flex gap-2 border-t border-[#1f1e2a] pt-3">
              <input
                type="text"
                placeholder="Type answer (if no mic)..."
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                className="h-10 flex-1 rounded-xl border border-[#1f1e2a] bg-[#050608] px-3 text-xs text-white outline-none focus:border-[#7064f2]"
              />
              <button type="submit" className="btn-white h-10 px-3">
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function LiveInterviewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050608]" />}>
      <LiveInterviewContent />
    </Suspense>
  );
}
