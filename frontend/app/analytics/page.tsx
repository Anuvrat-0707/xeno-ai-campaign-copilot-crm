"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { analyticsApi, aiApi, Campaign, CampaignStats } from "@/lib/api";
import { formatDate, getChannelIcon } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Bot, Send, TrendingUp } from "lucide-react";

type CampaignWithStats = Campaign & { stats: CampaignStats };

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; fill: string }[]; label?: string }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass rounded-xl p-3 text-xs border border-white/10">
        <p className="text-gray-400 mb-2">{label}</p>
        {payload.map((p) => (
          <p key={p.name} style={{ color: p.fill }}>{p.name}: {p.value}</p>
        ))}
      </div>
    );
  }
  return null;
};

function AnalyticsContent() {
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("campaign");
  const [campaigns, setCampaigns] = useState<CampaignWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "ai"; content: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    analyticsApi.campaigns().then((r) => { setCampaigns(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const displayCampaigns = selectedId ? campaigns.filter((c) => c.id === selectedId) : campaigns;

  const chartData = displayCampaigns.slice(0, 6).map((c) => ({
    name: c.name.length > 12 ? c.name.slice(0, 12) + "…" : c.name,
    Delivered: c.stats.delivered,
    Opened: c.stats.opened,
    Clicked: c.stats.clicked,
    Failed: c.stats.failed,
  }));

  const handleChat = useCallback(async () => {
    if (!chatInput.trim() || chatLoading) return;
    const question = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: question }]);
    setChatLoading(true);
    try {
      const res = await aiApi.chat(question, selectedId || undefined);
      setChatMessages((prev) => [...prev, { role: "ai", content: res.data.answer }]);
    } catch {
      setChatMessages((prev) => [...prev, { role: "ai", content: "Sorry, couldn't process that. Try again." }]);
    } finally {
      setChatLoading(false);
    }
  }, [chatInput, chatLoading, selectedId]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-white">Analytics</h1>
        <p className="text-gray-500 text-sm mt-1">Campaign performance across all channels</p>
      </div>

      {/* Chart */}
      {!loading && chartData.length > 0 && (
        <div className="glass rounded-2xl p-6">
          <h2 className="font-semibold text-white mb-6 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-purple-400" />
            Campaign Performance
          </h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, bottom: 40, left: -10 }}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b7280" }} angle={-15} textAnchor="end" axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
              <Bar dataKey="Delivered" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Opened" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Clicked" fill="#a855f7" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Failed" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-5 mt-2 justify-center">
            {[["Delivered","#22c55e"],["Opened","#3b82f6"],["Clicked","#a855f7"],["Failed","#ef4444"]].map(([label, color]) => (
              <div key={label} className="flex items-center gap-1.5 text-xs text-gray-500">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                {label}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Campaign stats */}
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            [...Array(2)].map((_, i) => <div key={i} className="h-36 glass rounded-2xl animate-pulse" />)
          ) : displayCampaigns.length === 0 ? (
            <div className="glass rounded-2xl p-12 text-center">
              <p className="text-gray-500">No campaign data yet. Launch a campaign first.</p>
            </div>
          ) : displayCampaigns.map((c) => (
            <div key={c.id} className="glass rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{getChannelIcon(c.channel)}</span>
                  <div>
                    <p className="font-semibold text-white">{c.name}</p>
                    <p className="text-xs text-gray-500">{formatDate(c.createdAt)}</p>
                  </div>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full badge-${c.status}`}>
                  {c.status}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-3 mb-4">
                {[
                  { label: "Sent", value: c.stats.total, color: "#9ca3af" },
                  { label: `Delivered ${c.stats.deliveryRate}%`, value: c.stats.delivered, color: "#22c55e" },
                  { label: `Opened ${c.stats.openRate}%`, value: c.stats.opened, color: "#3b82f6" },
                  { label: `Clicked ${c.stats.clickRate}%`, value: c.stats.clicked, color: "#a855f7" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="p-3 rounded-xl text-center"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                    <p className="text-lg font-bold" style={{ color }}>{value}</p>
                    <p className="text-xs text-gray-600 mt-0.5">{label}</p>
                  </div>
                ))}
              </div>

              {c.stats.total > 0 && (
                <div className="flex h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
                  <div className="bg-green-500 transition-all" style={{ width: `${(c.stats.delivered / c.stats.total) * 100}%` }} />
                  <div className="bg-blue-500 transition-all" style={{ width: `${(c.stats.opened / c.stats.total) * 100}%` }} />
                  <div className="bg-purple-500 transition-all" style={{ width: `${(c.stats.clicked / c.stats.total) * 100}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* AI Chat */}
        <div className="glass rounded-2xl flex flex-col" style={{ minHeight: "500px" }}>
          <div className="p-5 border-b border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl btn-primary flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="font-semibold text-white text-sm">AI Analytics Assistant</p>
                <p className="text-xs text-gray-500">Powered by Groq LLaMA</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0" style={{ maxHeight: "380px" }}>
            {chatMessages.length === 0 && (
              <div className="space-y-2">
                <p className="text-xs text-gray-600 mb-3">Ask me anything:</p>
                {["How did my last campaign perform?", "Which channel has the best open rate?", "What should I do next?"].map((q) => (
                  <button key={q} onClick={() => setChatInput(q)}
                    className="w-full text-left text-xs px-3 py-2.5 rounded-xl transition-colors text-gray-400 hover:text-white"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    {q}
                  </button>
                ))}
              </div>
            )}
            {chatMessages.map((msg, i) => (
              <div key={i} className={`rounded-xl px-3 py-2.5 text-sm ${
                msg.role === "user"
                  ? "ml-4 text-white" : "mr-4 text-gray-300"
              }`} style={{
                background: msg.role === "user"
                  ? "linear-gradient(135deg, rgba(139,92,246,0.4), rgba(96,165,250,0.2))"
                  : "rgba(255,255,255,0.05)",
                border: `1px solid ${msg.role === "user" ? "rgba(139,92,246,0.3)" : "rgba(255,255,255,0.06)"}`,
              }}>
                {msg.content}
              </div>
            ))}
            {chatLoading && (
              <div className="mr-4 rounded-xl px-3 py-2.5 text-sm text-gray-500"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <span className="animate-pulse">Thinking...</span>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-white/5">
            <div className="flex gap-2">
              <input
                placeholder="Ask about your campaigns..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleChat()}
                className="flex-1 px-3 py-2 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
              />
              <button onClick={handleChat} disabled={chatLoading}
                className="btn-primary p-2 rounded-xl disabled:opacity-50">
                <Send className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading...</div>}>
      <AnalyticsContent />
    </Suspense>
  );
}
