"use client";

import { useEffect, useState } from "react";
import { campaignsApi, Campaign } from "@/lib/api";
import { formatDate, getChannelIcon } from "@/lib/utils";
import { Plus, Megaphone, Rocket, BarChart3, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState<string | null>(null);

  const fetchCampaigns = async () => {
    try {
      const res = await campaignsApi.list();
      setCampaigns(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCampaigns(); }, []);

  const handleLaunch = async (id: string) => {
    setLaunching(id);
    try {
      await campaignsApi.launch(id);
      await fetchCampaigns();
    } catch {
      alert("Failed to launch");
    } finally {
      setLaunching(null);
    }
  };

  const statusConfig: Record<string, { label: string; class: string }> = {
    draft: { label: "Draft", class: "badge-draft" },
    sending: { label: "Sending", class: "badge-sending" },
    sent: { label: "Sent", class: "badge-sent" },
    completed: { label: "Completed", class: "badge-active" },
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Campaigns</h1>
          <p className="text-gray-500 text-sm mt-1">{campaigns.length} campaigns total</p>
        </div>
        <Link href="/copilot">
          <button className="btn-primary flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white">
            <Plus className="w-4 h-4" />
            New Campaign
          </button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 glass rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="glass rounded-2xl p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4 float">
            <Megaphone className="w-7 h-7 text-purple-400" />
          </div>
          <p className="text-xl font-semibold text-white mb-2">No campaigns yet</p>
          <p className="text-gray-500 text-sm mb-6">Use the AI Copilot to create your first campaign</p>
          <Link href="/copilot">
            <button className="btn-primary px-6 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center gap-2 mx-auto">
              <span>🤖</span> Launch AI Copilot
            </button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((campaign) => {
            const sc = statusConfig[campaign.status] || { label: campaign.status, class: "badge-draft" };
            return (
              <div key={campaign.id} className="glass glass-hover rounded-2xl p-5 group">
                <div className="flex items-center gap-4">
                  {/* Channel icon */}
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                    style={{ background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.2)" }}>
                    {getChannelIcon(campaign.channel)}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-white">{campaign.name}</p>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${sc.class}`}>{sc.label}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full capitalize"
                        style={{ background: "rgba(255,255,255,0.05)", color: "#9ca3af", border: "1px solid rgba(255,255,255,0.08)" }}>
                        {campaign.channel}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      Segment: <span className="text-gray-300">{campaign.segment?.name}</span>
                      <span className="mx-2 text-gray-700">·</span>
                      <span className="text-gray-400">{campaign.segment?.audienceCount} recipients</span>
                      <span className="mx-2 text-gray-700">·</span>
                      <span className="text-gray-500">{formatDate(campaign.createdAt)}</span>
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Link href={`/analytics?campaign=${campaign.id}`}>
                      <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm text-gray-400 hover:text-white transition-colors"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                        <BarChart3 className="w-3.5 h-3.5" />
                        Stats
                      </button>
                    </Link>
                    {campaign.status === "draft" && (
                      <button
                        onClick={() => handleLaunch(campaign.id)}
                        disabled={launching === campaign.id}
                        className="btn-primary flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                      >
                        <Rocket className="w-3.5 h-3.5" />
                        {launching === campaign.id ? "Launching..." : "Launch"}
                      </button>
                    )}
                    {campaign.status !== "draft" && (
                      <Link href={`/analytics?campaign=${campaign.id}`}>
                        <button className="flex items-center gap-1 text-sm text-purple-400 hover:text-purple-300 transition-colors">
                          View <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
