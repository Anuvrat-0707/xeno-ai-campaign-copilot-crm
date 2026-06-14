"use client";

import { useEffect, useState } from "react";
import { analyticsApi, OverviewStats } from "@/lib/api";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { RingChart } from "@/components/ui/RingChart";
import { LiveActivityFeed } from "@/components/ui/LiveActivityFeed";
import {
  Users, ShoppingBag, TrendingUp, Megaphone,
  Send, CheckCircle, MousePointerClick, XCircle,
  ArrowRight, Sparkles, Zap, Bot
} from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.overview()
      .then((r) => { setStats(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const deliveryRate = parseFloat(stats?.communications.deliveryRate || "0");
  const openRate = parseFloat(stats?.communications.openRate || "0");
  const clickRate = parseFloat(stats?.communications.clickRate || "0");

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-green-400 pulse-dot" />
            <span className="text-xs text-green-400 font-medium">All systems live</span>
          </div>
          <h1 className="text-4xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Your shopper engagement command centre</p>
        </div>
        <Link href="/copilot">
          <button className="btn-primary flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white">
            <Sparkles className="w-4 h-4" />
            New Campaign
          </button>
        </Link>
      </div>

      {/* Top metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: "Total Customers", value: stats?.totalCustomers ?? 0, icon: Users, color: "text-blue-400", bg: "stat-blue", href: "/customers", prefix: "" },
          { title: "Total Orders", value: stats?.totalOrders ?? 0, icon: ShoppingBag, color: "text-green-400", bg: "stat-green", href: "/customers", prefix: "" },
          { title: "Revenue Generated", value: stats?.totalRevenue ?? 0, icon: TrendingUp, color: "text-purple-400", bg: "stat-purple", href: "/analytics", prefix: "₹" },
          { title: "Campaigns Run", value: stats?.totalCampaigns ?? 0, icon: Megaphone, color: "text-orange-400", bg: "stat-orange", href: "/campaigns", prefix: "" },
        ].map(({ title, value, icon: Icon, color, bg, href, prefix }, i) => (
          <Link key={i} href={href}>
            <div className={`glass glass-hover rounded-2xl p-5 ${bg} cursor-pointer h-full`}>
              <div className="flex items-start justify-between mb-5">
                <div className={`p-2.5 rounded-xl bg-white/5`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <ArrowRight className="w-4 h-4 text-gray-700 group-hover:text-gray-400 transition-colors" />
              </div>
              {loading ? (
                <div className="h-9 bg-white/5 rounded-lg animate-pulse mb-1" />
              ) : (
                <p className="text-3xl font-bold text-white mb-1">
                  <AnimatedCounter value={value} prefix={prefix === "₹" ? "₹" : ""} />
                </p>
              )}
              <p className="text-xs text-gray-500">{title}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Middle row — funnel + rings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Communication Funnel */}
        <div className="lg:col-span-2 glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-semibold text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-purple-400" />
                Communication Funnel
              </h2>
              <p className="text-xs text-gray-600 mt-0.5">Across all campaigns</p>
            </div>
            <Link href="/analytics">
              <span className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors">
                Full report <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {[
              { label: "Sent", value: stats?.communications.total ?? 0, icon: Send, color: "text-gray-400", iconBg: "rgba(156,163,175,0.1)" },
              { label: "Delivered", value: stats?.communications.delivered ?? 0, icon: CheckCircle, color: "text-green-400", iconBg: "rgba(34,197,94,0.1)" },
              { label: "Opened", value: stats?.communications.opened ?? 0, icon: TrendingUp, color: "text-blue-400", iconBg: "rgba(59,130,246,0.1)" },
              { label: "Clicked", value: stats?.communications.clicked ?? 0, icon: MousePointerClick, color: "text-purple-400", iconBg: "rgba(139,92,246,0.1)" },
              { label: "Failed", value: stats?.communications.failed ?? 0, icon: XCircle, color: "text-red-400", iconBg: "rgba(239,68,68,0.1)" },
            ].map(({ label, value, icon: Icon, color, iconBg }, i) => (
              <div key={i} className="text-center p-4 rounded-xl transition-colors hover:bg-white/5"
                style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                <div className="w-9 h-9 rounded-xl mx-auto mb-3 flex items-center justify-center"
                  style={{ background: iconBg }}>
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
                <p className="text-xl font-bold text-white">
                  {loading ? "—" : <AnimatedCounter value={value} />}
                </p>
                <p className="text-xs text-gray-600 mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Funnel progress bar */}
          {(stats?.communications.total ?? 0) > 0 && (
            <div className="mt-5 space-y-2">
              <div className="flex h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.04)" }}>
                <div className="bg-green-500 transition-all duration-1000 rounded-full"
                  style={{ width: `${deliveryRate}%` }} />
                <div className="bg-blue-500 transition-all duration-1000"
                  style={{ width: `${openRate * deliveryRate / 100}%` }} />
                <div className="bg-purple-500 transition-all duration-1000"
                  style={{ width: `${clickRate * openRate * deliveryRate / 10000}%` }} />
              </div>
              <div className="flex gap-4">
                {[
                  { color: "bg-green-500", label: `${stats?.communications.deliveryRate}% delivery` },
                  { color: "bg-blue-500", label: `${stats?.communications.openRate}% open` },
                  { color: "bg-purple-500", label: `${stats?.communications.clickRate}% click` },
                ].map(({ color, label }) => (
                  <div key={label} className="flex items-center gap-1.5 text-xs text-gray-500">
                    <div className={`w-2 h-2 rounded-full ${color}`} />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Engagement Rings */}
        <div className="glass rounded-2xl p-6">
          <h2 className="font-semibold text-white mb-1 flex items-center gap-2">
            <Zap className="w-4 h-4 text-yellow-400" />
            Engagement Rates
          </h2>
          <p className="text-xs text-gray-600 mb-6">Campaign performance at a glance</p>
          <div className="flex flex-col gap-5 items-center justify-center">
            <RingChart percentage={deliveryRate} color="#22c55e" label="Delivery Rate" sublabel={`${stats?.communications.delivered ?? 0} delivered`} size={90} />
            <RingChart percentage={openRate} color="#3b82f6" label="Open Rate" sublabel={`${stats?.communications.opened ?? 0} opened`} size={90} />
            <RingChart percentage={clickRate} color="#a78bfa" label="Click Rate" sublabel={`${stats?.communications.clicked ?? 0} clicked`} size={90} />
          </div>
        </div>
      </div>

      {/* Bottom row — quick actions + live feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Quick actions */}
        <div className="space-y-3">
          <Link href="/copilot">
            <div className="gradient-border rounded-2xl p-5 glass-hover cursor-pointer group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl btn-primary shrink-0 float">
                  🤖
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-white group-hover:text-purple-300 transition-colors">Launch AI Copilot</p>
                  <p className="text-sm text-gray-500 mt-0.5">Describe a goal — AI builds the full campaign</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-purple-400 group-hover:translate-x-1 transition-all shrink-0" />
              </div>
            </div>
          </Link>

          <div className="grid grid-cols-2 gap-3">
            {[
              { href: "/customers", icon: "👥", label: "View Customers", sub: `${stats?.totalCustomers ?? 0} shoppers`, color: "rgba(59,130,246,0.1)", border: "rgba(59,130,246,0.15)" },
              { href: "/analytics", icon: "📊", label: "Analytics", sub: "AI-powered insights", color: "rgba(34,197,94,0.1)", border: "rgba(34,197,94,0.15)" },
              { href: "/campaigns", icon: "📣", label: "Campaigns", sub: `${stats?.totalCampaigns ?? 0} created`, color: "rgba(249,115,22,0.1)", border: "rgba(249,115,22,0.15)" },
              { href: "/copilot", icon: "✨", label: "AI Chat", sub: "Ask anything", color: "rgba(139,92,246,0.1)", border: "rgba(139,92,246,0.15)" },
            ].map(({ href, icon, label, sub, color, border }) => (
              <Link key={href} href={href}>
                <div className="p-4 rounded-xl glass-hover cursor-pointer"
                  style={{ background: color, border: `1px solid ${border}` }}>
                  <span className="text-xl mb-2 block">{icon}</span>
                  <p className="text-sm font-medium text-white">{label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Live Activity Feed */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400 pulse-dot" />
              Live Activity
            </h2>
            <span className="text-xs px-2 py-1 rounded-full"
              style={{ background: "rgba(34,197,94,0.1)", color: "#4ade80", border: "1px solid rgba(34,197,94,0.2)" }}>
              Real-time
            </span>
          </div>
          <LiveActivityFeed />
        </div>
      </div>

      {/* AI Copilot CTA banner */}
      <div className="relative rounded-2xl overflow-hidden p-6"
        style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.2), rgba(96,165,250,0.1), rgba(244,114,182,0.1))", border: "1px solid rgba(139,92,246,0.2)" }}>
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center float">
              <Bot className="w-6 h-6 text-purple-300" />
            </div>
            <div>
              <p className="font-bold text-white">Ready to reach your shoppers?</p>
              <p className="text-sm text-gray-400 mt-0.5">Let AI identify the right audience, craft the message, and launch your campaign</p>
            </div>
          </div>
          <Link href="/copilot">
            <button className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shrink-0 ml-4">
              <Sparkles className="w-4 h-4" />
              Get Started
            </button>
          </Link>
        </div>
      </div>

    </div>
  );
}
