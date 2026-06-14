import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function timeAgo(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    sending: "bg-blue-100 text-blue-700",
    sent: "bg-green-100 text-green-700",
    completed: "bg-purple-100 text-purple-700",
    queued: "bg-yellow-100 text-yellow-700",
    delivered: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
    opened: "bg-blue-100 text-blue-700",
    read: "bg-indigo-100 text-indigo-700",
    clicked: "bg-purple-100 text-purple-700",
  };
  return colors[status] || "bg-gray-100 text-gray-700";
}

export function getChannelIcon(channel: string): string {
  const icons: Record<string, string> = {
    whatsapp: "💬",
    sms: "📱",
    email: "📧",
    rcs: "✨",
  };
  return icons[channel] || "📨";
}
