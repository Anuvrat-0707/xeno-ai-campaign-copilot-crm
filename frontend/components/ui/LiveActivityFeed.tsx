"use client";

import { useEffect, useState } from "react";

interface Activity {
  id: string;
  type: "delivered" | "opened" | "clicked" | "failed" | "campaign";
  message: string;
  time: string;
}

const EVENT_TYPES = [
  { type: "delivered" as const, color: "#22c55e", bg: "rgba(34,197,94,0.1)", icon: "✓", messages: ["Message delivered to Aarav S.", "Delivered to Priya M.", "Message reached Rohan K.", "Delivered to Ananya V."] },
  { type: "opened" as const, color: "#3b82f6", bg: "rgba(59,130,246,0.1)", icon: "👁", messages: ["Meera P. opened your message", "Kavya R. read the campaign", "Siddharth V. opened email"] },
  { type: "clicked" as const, color: "#a78bfa", bg: "rgba(139,92,246,0.1)", icon: "↗", messages: ["Divya K. clicked the offer!", "Rahul S. tapped the link", "Neha M. clicked CTA"] },
  { type: "campaign" as const, color: "#f59e0b", bg: "rgba(245,158,11,0.1)", icon: "🚀", messages: ["Campaign launched successfully", "New segment created by AI", "AI generated campaign plan"] },
];

function randomActivity(): Activity {
  const eventType = EVENT_TYPES[Math.floor(Math.random() * EVENT_TYPES.length)];
  const messages = eventType.messages;
  return {
    id: Math.random().toString(36).slice(2),
    type: eventType.type,
    message: messages[Math.floor(Math.random() * messages.length)],
    time: "just now",
  };
}

export function LiveActivityFeed() {
  const [activities, setActivities] = useState<Activity[]>([
    { id: "1", type: "delivered", message: "Campaign delivered to 68 customers", time: "2m ago" },
    { id: "2", type: "opened", message: "Ananya V. opened your message", time: "5m ago" },
    { id: "3", type: "clicked", message: "Rohan K. clicked the offer!", time: "8m ago" },
    { id: "4", type: "campaign", message: "AI generated a new campaign plan", time: "12m ago" },
    { id: "5", type: "delivered", message: "Message delivered to Priya M.", time: "15m ago" },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      const newActivity = randomActivity();
      setActivities((prev) => [newActivity, ...prev.slice(0, 7)]);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const getConfig = (type: Activity["type"]) =>
    EVENT_TYPES.find((e) => e.type === type) || EVENT_TYPES[0];

  return (
    <div className="space-y-2">
      {activities.map((a, i) => {
        const config = getConfig(a.type);
        return (
          <div
            key={a.id}
            className="flex items-center gap-3 p-3 rounded-xl transition-all duration-500"
            style={{
              background: i === 0 ? config.bg : "rgba(255,255,255,0.02)",
              border: `1px solid ${i === 0 ? config.color + "30" : "rgba(255,255,255,0.04)"}`,
              opacity: 1 - i * 0.1,
              transform: `scale(${1 - i * 0.005})`,
            }}
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 font-bold"
              style={{ background: config.bg, color: config.color }}
            >
              {config.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-300 truncate">{a.message}</p>
            </div>
            <span className="text-xs text-gray-600 shrink-0">{a.time}</span>
          </div>
        );
      })}
    </div>
  );
}
