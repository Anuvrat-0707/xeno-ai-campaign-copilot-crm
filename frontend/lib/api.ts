import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
});

// Types
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  gender?: string;
  totalSpend: number;
  lastOrderDate?: string;
  createdAt: string;
  _count?: { orders: number; communications: number };
}

export interface Order {
  id: string;
  customerId: string;
  amount: number;
  category: string;
  orderDate: string;
  customer?: { id: string; name: string; email: string };
}

export interface SegmentRule {
  field: string;
  operator: string;
  value: string | number;
}

export interface Segment {
  id: string;
  name: string;
  description?: string;
  rules: SegmentRule[];
  audienceCount: number;
  createdAt: string;
  _count?: { campaigns: number };
}

export interface Campaign {
  id: string;
  name: string;
  segmentId: string;
  channel: string;
  message: string;
  aiPrompt?: string;
  status: string;
  createdAt: string;
  segment?: { id: string; name: string; audienceCount: number };
  _count?: { communications: number };
}

export interface Communication {
  id: string;
  campaignId: string;
  customerId: string;
  channel: string;
  message: string;
  status: string;
  sentAt?: string;
  deliveredAt?: string;
  openedAt?: string;
  clickedAt?: string;
  failedAt?: string;
  customer?: { id: string; name: string; email: string };
  campaign?: { id: string; name: string; channel: string };
}

export interface OverviewStats {
  totalCustomers: number;
  totalOrders: number;
  totalCampaigns: number;
  totalRevenue: number;
  communications: {
    total: number;
    delivered: number;
    failed: number;
    opened: number;
    clicked: number;
    deliveryRate: string;
    openRate: string;
    clickRate: string;
  };
}

export interface CampaignStats {
  total: number;
  delivered: number;
  failed: number;
  opened: number;
  clicked: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
}

export interface AICampaignPlan {
  campaignName: string;
  segmentName: string;
  segmentDescription: string;
  rules: SegmentRule[];
  channel: string;
  channelReason: string;
  message: string;
  audienceSize: number;
}

// API functions
export const customersApi = {
  list: (params?: Record<string, string>) => api.get<{ customers: Customer[]; total: number }>("/customers", { params }),
  get: (id: string) => api.get<Customer>(`/customers/${id}`),
  create: (data: Partial<Customer>) => api.post<Customer>("/customers", data),
};

export const ordersApi = {
  list: (params?: Record<string, string>) => api.get<{ orders: Order[]; total: number }>("/orders", { params }),
};

export const segmentsApi = {
  list: () => api.get<Segment[]>("/segments"),
  get: (id: string) => api.get<Segment>(`/segments/${id}`),
  create: (data: { name: string; description?: string; rules: SegmentRule[] }) =>
    api.post<Segment>("/segments", data),
  preview: (rules: SegmentRule[]) =>
    api.post<{ count: number; sample: Customer[] }>("/segments/preview", { rules }),
};

export const campaignsApi = {
  list: () => api.get<Campaign[]>("/campaigns"),
  get: (id: string) => api.get<Campaign & { stats: CampaignStats }>(`/campaigns/${id}`),
  create: (data: Partial<Campaign>) => api.post<Campaign>("/campaigns", data),
  launch: (id: string) => api.post(`/campaigns/${id}/launch`),
};

export const analyticsApi = {
  overview: () => api.get<OverviewStats>("/analytics/overview"),
  campaigns: () => api.get<(Campaign & { stats: CampaignStats })[]>("/analytics/campaigns"),
  campaign: (id: string) => api.get<{ campaign: Campaign; stats: CampaignStats }>(`/analytics/campaigns/${id}`),
};

export const aiApi = {
  generateCampaign: (prompt: string) =>
    api.post<AICampaignPlan>("/ai/campaign", { prompt }),
  chat: (question: string, campaignId?: string) =>
    api.post<{ answer: string }>("/ai/chat", { question, campaignId }),
};

export const communicationsApi = {
  list: (params?: Record<string, string>) =>
    api.get<{ communications: Communication[]; total: number }>("/communications", { params }),
};
