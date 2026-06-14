import Groq from "groq-sdk";
import dotenv from "dotenv";
dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function generateCampaignPlan(
  prompt: string,
  stats: {
    totalCustomers: number;
    avgSpend: number;
    inactiveCount: number;
    topCategories: string[];
  }
): Promise<{
  segmentName: string;
  segmentDescription: string;
  rules: { field: string; operator: string; value: string | number }[];
  channel: string;
  channelReason: string;
  message: string;
  campaignName: string;
}> {
  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: `You are an AI Campaign Copilot for a consumer brand CRM. 
Generate targeted campaign plans based on customer data.

Available segment rule fields:
- daysSinceLastOrder (number): days since customer's last purchase
- totalSpend (number): total amount spent in rupees
- city (string): customer's city
- gender (string): male/female/other

Available operators: eq, neq, gt, lt, gte, lte, contains
Available channels: whatsapp, sms, email, rcs

You MUST respond with ONLY valid JSON, no explanation, no markdown.`,
      },
      {
        role: "user",
        content: `Business goal: "${prompt}"

Data snapshot:
- Total customers: ${stats.totalCustomers}
- Average spend: ₹${stats.avgSpend}
- Inactive customers (60+ days): ${stats.inactiveCount}
- Top categories: ${stats.topCategories.join(", ")}

Respond with ONLY this JSON:
{
  "campaignName": "string",
  "segmentName": "string",
  "segmentDescription": "string",
  "rules": [{"field": "string", "operator": "string", "value": "string or number"}],
  "channel": "whatsapp|sms|email|rcs",
  "channelReason": "string",
  "message": "personalized message with {name} placeholder"
}`,
      },
    ],
    temperature: 0.7,
    max_tokens: 1024,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from Groq");
  return JSON.parse(content);
}

export async function analyticsChatResponse(
  question: string,
  analyticsData: Record<string, unknown>
): Promise<string> {
  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: `You are an AI Analytics Assistant for a marketing CRM. 
Analyze campaign performance and give clear, actionable insights.
Be concise — max 150 words. Always include specific numbers and 1-2 next steps.`,
      },
      {
        role: "user",
        content: `Question: "${question}"

Analytics data:
${JSON.stringify(analyticsData, null, 2)}`,
      },
    ],
    temperature: 0.5,
    max_tokens: 300,
  });

  return response.choices[0].message.content || "Unable to generate response.";
}
