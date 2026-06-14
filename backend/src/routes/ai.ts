import { Router, Request, Response } from "express";
import { sql } from "../lib/db";
import { generateCampaignPlan, analyticsChatResponse } from "../lib/openai";
import { evaluateSegment } from "../lib/segmentEngine";

export const aiRoutes = Router();

// POST /api/ai/campaign
aiRoutes.post("/campaign", async (req: Request, res: Response) => {
  try {
    const { prompt } = req.body as { prompt: string };
    if (!prompt?.trim()) {
      res.status(400).json({ error: "Prompt is required" });
      return;
    }

    const [totalRows, avgRows, inactiveRows, topCatRows] = await Promise.all([
      sql`SELECT COUNT(*) as count FROM "Customer"`,
      sql`SELECT COALESCE(AVG(amount), 0) as avg FROM "Order"`,
      sql`SELECT COUNT(*) as count FROM "Customer" WHERE "lastOrderDate" < ${new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()}`,
      sql`SELECT category, COUNT(*) as count FROM "Order" GROUP BY category ORDER BY count DESC LIMIT 3`,
    ]);

    const plan = await generateCampaignPlan(prompt.trim(), {
      totalCustomers: Number(totalRows[0].count),
      avgSpend: Math.round(Number(avgRows[0].avg)),
      inactiveCount: Number(inactiveRows[0].count),
      topCategories: topCatRows.map((r) => String(r.category)),
    });

    const customerIds = await evaluateSegment(
      plan.rules.map((r) => ({
        field: r.field,
        operator: r.operator as "eq" | "neq" | "gt" | "lt" | "gte" | "lte" | "contains",
        value: r.value,
      }))
    );

    res.json({ ...plan, audienceSize: customerIds.length });
  } catch (error) {
    console.error("AI campaign error:", error);
    res.status(500).json({ error: "Failed to generate campaign plan" });
  }
});

// POST /api/ai/chat
aiRoutes.post("/chat", async (req: Request, res: Response) => {
  try {
    const { question, campaignId } = req.body as { question: string; campaignId?: string };
    if (!question?.trim()) {
      res.status(400).json({ error: "Question is required" });
      return;
    }

    let analyticsData: Record<string, unknown> = {};

    if (campaignId) {
      const rows = await sql`
        SELECT c.name, c.channel, c.status,
          s.name as "segmentName", s."audienceCount",
          COUNT(cm.id) as total,
          COUNT(CASE WHEN cm.status IN ('delivered','opened','read','clicked') THEN 1 END) as delivered,
          COUNT(CASE WHEN cm.status IN ('opened','read','clicked') THEN 1 END) as opened,
          COUNT(CASE WHEN cm.status = 'clicked' THEN 1 END) as clicked,
          COUNT(CASE WHEN cm.status = 'failed' THEN 1 END) as failed
        FROM "Campaign" c
        LEFT JOIN "Segment" s ON s.id = c."segmentId"
        LEFT JOIN "Communication" cm ON cm."campaignId" = c.id
        WHERE c.id = ${campaignId}
        GROUP BY c.name, c.channel, c.status, s.name, s."audienceCount"
      `;

      if (rows.length) {
        const r = rows[0];
        analyticsData = {
          campaignName: r.name,
          channel: r.channel,
          status: r.status,
          segmentName: r.segmentName,
          audienceSize: Number(r.audienceCount),
          total: Number(r.total),
          delivered: Number(r.delivered),
          opened: Number(r.opened),
          clicked: Number(r.clicked),
          failed: Number(r.failed),
        };
      }
    } else {
      const [custRows, campRows, commRows] = await Promise.all([
        sql`SELECT COUNT(*) as count FROM "Customer"`,
        sql`SELECT COUNT(*) as count FROM "Campaign"`,
        sql`SELECT status, COUNT(*) as count FROM "Communication" GROUP BY status`,
      ]);

      const statusMap: Record<string, number> = {};
      for (const r of commRows) statusMap[String(r.status)] = Number(r.count);

      analyticsData = {
        totalCustomers: Number(custRows[0].count),
        totalCampaigns: Number(campRows[0].count),
        communicationsByStatus: statusMap,
      };
    }

    const answer = await analyticsChatResponse(question.trim(), analyticsData);
    res.json({ answer });
  } catch (error) {
    console.error("AI chat error:", error);
    res.status(500).json({ error: "Failed to get AI response" });
  }
});
