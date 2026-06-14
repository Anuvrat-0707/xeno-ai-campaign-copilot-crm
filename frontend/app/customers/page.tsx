"use client";

import { useEffect, useState, useCallback } from "react";
import { customersApi, Customer } from "@/lib/api";
import { formatCurrency, timeAgo } from "@/lib/utils";
import { Search, Users, UserCheck, UserX, TrendingUp, ArrowRight } from "lucide-react";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import Link from "next/link";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { limit: "100" };
      if (search) params.search = search;
      const res = await customersApi.list(params);
      setCustomers(res.data.customers);
      setTotal(res.data.total);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetchCustomers, 300);
    return () => clearTimeout(t);
  }, [fetchCustomers]);

  const activeCount = customers.filter((c) => {
    const days = c.lastOrderDate
      ? Math.floor((Date.now() - new Date(c.lastOrderDate).getTime()) / 86400000)
      : 999;
    return days <= 60;
  }).length;

  const inactiveCount = customers.length - activeCount;
  const avgSpend = customers.length > 0
    ? customers.reduce((s, c) => s + c.totalSpend, 0) / customers.length
    : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">Customers</h1>
          <p className="text-gray-500 text-sm mt-1">Manage and explore your shopper base</p>
        </div>
        <Link href="/copilot">
          <button className="btn-primary flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white">
            Target Segment <ArrowRight className="w-4 h-4" />
          </button>
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Shoppers", value: total, icon: Users, color: "text-blue-400", bg: "stat-blue" },
          { label: "Active (60d)", value: activeCount, icon: UserCheck, color: "text-green-400", bg: "stat-green" },
          { label: "Inactive (60d+)", value: inactiveCount, icon: UserX, color: "text-red-400", bg: "stat-orange" },
          { label: "Avg Spend", value: Math.round(avgSpend), icon: TrendingUp, color: "text-purple-400", bg: "stat-purple", prefix: "₹" },
        ].map(({ label, value, icon: Icon, color, bg, prefix }) => (
          <div key={label} className={`glass rounded-2xl p-5 ${bg}`}>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/5">
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">
                  <AnimatedCounter value={value} prefix={prefix || ""} />
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Activity bar */}
      {customers.length > 0 && (
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-white">Customer Activity Split</p>
            <div className="flex gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-gray-400">
                <div className="w-2 h-2 rounded-full bg-green-500" /> Active
              </span>
              <span className="flex items-center gap-1.5 text-gray-400">
                <div className="w-2 h-2 rounded-full bg-red-500" /> Inactive
              </span>
            </div>
          </div>
          <div className="flex h-3 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
            <div
              className="bg-green-500 transition-all duration-1000 rounded-full"
              style={{ width: `${customers.length > 0 ? (activeCount / customers.length) * 100 : 0}%` }}
            />
            <div
              className="bg-red-500 transition-all duration-1000"
              style={{ width: `${customers.length > 0 ? (inactiveCount / customers.length) * 100 : 0}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            <span>{customers.length > 0 ? ((activeCount / customers.length) * 100).toFixed(0) : 0}% active</span>
            <span>{customers.length > 0 ? ((inactiveCount / customers.length) * 100).toFixed(0) : 0}% need re-engagement</span>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-4 w-4 text-gray-500" />
        <input
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-11 pr-4 py-3 rounded-xl text-sm text-white placeholder-gray-600 outline-none focus:ring-1 focus:ring-purple-500/50 transition-all"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
        />
      </div>

      {/* Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            <p className="font-medium text-white text-sm">All Customers</p>
          </div>
          <span className="text-xs text-gray-500">{customers.length} shown</span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-14 rounded-xl animate-pulse shimmer" style={{ background: "rgba(255,255,255,0.03)" }} />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {["Customer", "Location", "Total Spend", "Orders", "Last Purchase", "Status"].map((h) => (
                    <th key={h} className="text-left px-6 py-3 text-xs font-medium text-gray-600 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => {
                  const daysSince = c.lastOrderDate
                    ? Math.floor((Date.now() - new Date(c.lastOrderDate).getTime()) / 86400000)
                    : 999;
                  const isActive = daysSince <= 60;
                  const initials = c.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
                  const hue = (c.name.charCodeAt(0) * 137) % 360;

                  return (
                    <tr key={c.id} className="border-b border-white/3 table-row-hover transition-colors cursor-pointer">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 text-white"
                            style={{ background: `linear-gradient(135deg, hsl(${hue},60%,35%), hsl(${hue + 40},60%,25%))` }}>
                            {initials}
                          </div>
                          <div>
                            <p className="font-medium text-white">{c.name}</p>
                            <p className="text-xs text-gray-600">{c.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-gray-400">{c.city || "—"}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-white">{formatCurrency(c.totalSpend)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-gray-400">{c._count?.orders ?? "—"}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-gray-400">{c.lastOrderDate ? timeAgo(c.lastOrderDate) : "Never"}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${isActive ? "badge-active" : "badge-inactive"}`}>
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {customers.length === 0 && (
              <div className="p-12 text-center text-gray-500">No customers found</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
