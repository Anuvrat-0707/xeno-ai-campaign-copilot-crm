"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Megaphone,
  BarChart3,
  Bot,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/copilot", label: "AI Copilot", icon: Bot },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex flex-col h-screen shrink-0 relative z-10"
      style={{ background: "rgba(8, 8, 20, 0.95)", borderRight: "1px solid rgba(139, 92, 246, 0.1)" }}>

      {/* Logo */}
      <div className="p-6 mb-2">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center btn-primary">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-400 rounded-full pulse-dot border-2 border-[#080810]" />
          </div>
          <div>
            <p className="font-bold text-sm text-white leading-none">Campaign</p>
            <p className="text-xs mt-0.5" style={{ color: "rgba(139,92,246,0.8)" }}>Copilot CRM</p>
          </div>
        </div>
      </div>

      {/* Nav label */}
      <div className="px-6 mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.2)" }}>Navigation</p>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group",
                active
                  ? "nav-active text-white"
                  : "text-gray-500 hover:text-gray-200 hover:bg-white/5"
              )}
            >
              <Icon className={cn("w-4 h-4 shrink-0 transition-all duration-200",
                active ? "text-purple-400" : "group-hover:text-purple-400"
              )} />
              <span>{label}</span>
              {active && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-400" />
              )}
              {label === "AI Copilot" && !active && (
                <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{ background: "rgba(139,92,246,0.2)", color: "#a78bfa", border: "1px solid rgba(139,92,246,0.3)" }}>
                  AI
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom card */}
      <div className="p-4 m-3 rounded-xl" style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.15), rgba(96,165,250,0.08))", border: "1px solid rgba(139,92,246,0.2)" }}>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <Bot className="w-3 h-3 text-purple-400" />
          </div>
          <p className="text-xs font-semibold text-white">AI Powered</p>
        </div>
        <p className="text-[10px] text-gray-500 leading-relaxed">Groq LLaMA 3.3 · Neon DB · Real-time analytics</p>
      </div>
    </aside>
  );
}
