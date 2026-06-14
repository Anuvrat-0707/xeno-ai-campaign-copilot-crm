"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { aiApi, segmentsApi, campaignsApi, AICampaignPlan } from "@/lib/api";
import { getChannelIcon } from "@/lib/utils";
import { Sparkles, Users, MessageSquare, Zap, ChevronRight, Rocket, RotateCcw, CheckCircle, Bot } from "lucide-react";

type Step = "prompt" | "reviewing" | "launching" | "done";

const EXAMPLES = [
  "Bring back customers who haven't purchased in 60 days",
  "Promote new collection to high-value shoppers in Mumbai",
  "Re-engage women shoppers who bought clothing last season",
  "Run a flash sale for customers with spend above ₹5000",
];

export default function CopilotPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("prompt");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<AICampaignPlan | null>(null);
  const [error, setError] = useState("");
  const [launchedId, setLaunchedId] = useState("");

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await aiApi.generateCampaign(prompt.trim());
      setPlan(res.data);
      setStep("reviewing");
    } catch {
      setError("Failed to generate. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLaunch = async () => {
    if (!plan) return;
    setStep("launching");
    try {
      const seg = await segmentsApi.create({ name: plan.segmentName, description: plan.segmentDescription, rules: plan.rules });
      const camp = await campaignsApi.create({
        name: plan.campaignName, segmentId: seg.data.id,
        channel: plan.channel as "whatsapp" | "sms" | "email" | "rcs",
        message: plan.message, aiPrompt: prompt,
      });
      await campaignsApi.launch(camp.data.id);
      setLaunchedId(camp.data.id);
      setStep("done");
    } catch {
      setError("Failed to launch. Please try again.");
      setStep("reviewing");
    }
  };

  const reset = () => { setStep("prompt"); setPrompt(""); setPlan(null); setError(""); };

  const steps = [
    { key: "prompt", label: "Describe goal" },
    { key: "reviewing", label: "Review plan" },
    { key: "done", label: "Campaign live" },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl btn-primary flex items-center justify-center float">
          <Bot className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white">AI Campaign Copilot</h1>
          <p className="text-gray-500 text-sm mt-0.5">Describe your goal — AI handles everything else</p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2 text-sm">
        {steps.map((s, i) => {
          const isActive = step === s.key || (step === "launching" && s.key === "reviewing");
          const isDone = (s.key === "prompt" && step !== "prompt") || (s.key === "reviewing" && step === "done");
          return (
            <div key={s.key} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                isDone ? "bg-green-500 text-white" : isActive ? "bg-purple-500 text-white glow-purple" : "bg-white/10 text-gray-500"
              }`}>
                {isDone ? "✓" : i + 1}
              </div>
              <span className={isActive ? "text-white font-medium" : "text-gray-600"}>{s.label}</span>
              {i < 2 && <ChevronRight className="w-3 h-3 text-gray-700" />}
            </div>
          );
        })}
      </div>

      {/* Step: Prompt */}
      {step === "prompt" && (
        <div className="glass rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <p className="font-semibold text-white">What&apos;s your campaign goal?</p>
          </div>

          <textarea
            placeholder="e.g. Bring back inactive customers who haven't purchased in 60 days..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-gray-600 outline-none resize-none focus:ring-1 focus:ring-purple-500/50 transition-all"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleGenerate(); }}
          />

          {error && (
            <p className="text-sm text-red-400 px-3 py-2 rounded-xl"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}>
              {error}
            </p>
          )}

          <button onClick={handleGenerate} disabled={!prompt.trim() || loading}
            className="btn-primary w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-40">
            {loading ? (
              <><span className="animate-spin">⚙️</span> AI is analyzing your data...</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Generate Campaign Plan</>
            )}
          </button>

          <div className="space-y-2">
            <p className="text-xs text-gray-600 font-medium">Try an example:</p>
            {EXAMPLES.map((p) => (
              <button key={p} onClick={() => setPrompt(p)}
                className="w-full text-left text-sm px-4 py-3 rounded-xl transition-all text-gray-400 hover:text-white"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                &ldquo;{p}&rdquo;
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step: Review */}
      {(step === "reviewing" || step === "launching") && plan && (
        <div className="space-y-4">
          {/* AI prompt badge */}
          <div className="gradient-border rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <p className="text-xs font-semibold text-purple-400 uppercase tracking-wider">AI Generated Plan</p>
            </div>
            <p className="text-gray-400 text-sm italic">&ldquo;{prompt}&rdquo;</p>
          </div>

          {/* Audience */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" />
                <p className="font-semibold text-white text-sm">Target Audience</p>
              </div>
              <span className="text-sm font-bold px-3 py-1 rounded-full"
                style={{ background: "rgba(59,130,246,0.15)", color: "#60a5fa", border: "1px solid rgba(59,130,246,0.3)" }}>
                {plan.audienceSize} customers
              </span>
            </div>
            <p className="font-medium text-white">{plan.segmentName}</p>
            <p className="text-sm text-gray-500 mt-1">{plan.segmentDescription}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {plan.rules.map((r, i) => (
                <span key={i} className="text-xs font-mono px-2.5 py-1 rounded-lg"
                  style={{ background: "rgba(255,255,255,0.05)", color: "#a78bfa", border: "1px solid rgba(255,255,255,0.08)" }}>
                  {r.field} {r.operator} {r.value}
                </span>
              ))}
            </div>
          </div>

          {/* Channel */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-yellow-400" />
                <p className="font-semibold text-white text-sm">Recommended Channel</p>
              </div>
              <span className="text-2xl">{getChannelIcon(plan.channel)}</span>
            </div>
            <span className="text-sm font-bold px-3 py-1 rounded-full capitalize"
              style={{ background: "rgba(139,92,246,0.15)", color: "#a78bfa", border: "1px solid rgba(139,92,246,0.3)" }}>
              {plan.channel}
            </span>
            <p className="text-sm text-gray-500 mt-2">{plan.channelReason}</p>
          </div>

          {/* Message */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <MessageSquare className="w-4 h-4 text-green-400" />
              <p className="font-semibold text-white text-sm">Generated Message</p>
            </div>
            <div className="px-4 py-3 rounded-xl text-sm leading-relaxed whitespace-pre-wrap font-mono text-gray-300"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              {plan.message}
            </div>
            <p className="text-xs text-gray-600 mt-2">
              <code className="px-1.5 py-0.5 rounded text-purple-400"
                style={{ background: "rgba(139,92,246,0.1)" }}>{"{name}"}</code>
              {" "}will be replaced with each customer&apos;s actual name
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-400 px-3 py-2 rounded-xl"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}>
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button onClick={reset}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-400 hover:text-white transition-colors"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <RotateCcw className="w-4 h-4" /> Start Over
            </button>
            <button onClick={handleLaunch} disabled={step === "launching"}
              className="btn-primary flex-1 py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-40">
              {step === "launching" ? (
                <><span className="animate-spin">⚙️</span> Creating &amp; launching...</>
              ) : (
                <><Rocket className="w-4 h-4" /> Approve &amp; Launch Campaign</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Step: Done */}
      {step === "done" && (
        <div className="glass rounded-2xl p-10 text-center space-y-5">
          <div className="w-20 h-20 rounded-2xl bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto float">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">Campaign Launched! 🎉</p>
            <p className="text-gray-500 text-sm mt-2 max-w-sm mx-auto">
              Messages are being sent. The channel simulator is processing delivery events asynchronously.
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <button onClick={() => router.push(`/analytics?campaign=${launchedId}`)}
              className="px-5 py-2.5 rounded-xl text-sm text-gray-300 hover:text-white transition-colors"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
              View Analytics
            </button>
            <button onClick={reset}
              className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white">
              <Bot className="w-4 h-4" /> Create Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
