import { Router, Request, Response } from "express";
import { sql } from "../lib/db";

export const analyticsRoutes = Router();

// GET /api/analytics/overview
analyticsRoutes.get("/overview", async (_req: Request, res: Response) => {
  try {
    const [customers, orders, campaigns, revenue, commStats] = await Promise.all([
      sql`SELECT COUNT(*) as count FROM "Customer"`,
      sql`SELECT COUNT(*) as count FROM "Order"`,
      sql`SELECT COUNT(*) as count FROM "Campaign"`,
      sql`SELECT COALESCE(SUM(amount), 0) as total FROM "Order"`,
      sql`SELECT status, COUNT(*) as count FROM "Communication" GROUP BY status`,
    ]);

    const statusMap: Record<string, number> = {};
    for (const row of commStats) {
      statusMap[row.status] = Number(row.count);
    }

    const totalSent = Object.values(statusMap).reduce((a, b) => a + b, 0);
    const delivered =
      (statusMap.delivered || 0) +
      (statusMap.opened || 0) +
      (statusMap.read || 0) +
      (statusMap.clicked || 0);
    const opened =
      (statusMap.opened || 0) + (statusMap.read || 0) + (statusMap.clicked || 0);
    const clicked = statusMap.clicked || 0;
    const failed = statusMap.failed || 0;

    res.json({
      totalCustomers: Number(customers[0].count),
      totalOrders: Number(orders[0].count),
      totalCampaigns: Number(campaigns[0].count),
      totalRevenue: Number(revenue[0].total),
      communications: {
        total: totalSent,
        delivered,
        failed,
        opened,
        clicked,
        deliveryRate: totalSent > 0 ? ((delivered / totalSent) * 100).toFixed(1) : "0",
        openRate: delivered > 0 ? ((opened / delivered) * 100).toFixed(1) : "0",
        clickRate: opened > 0 ? ((clicked / opened) * 100).toFixed(1) : "0",
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch analytics overview" });
  }
});

// GET /api/analytics/campaigns
analyticsRoutes.get("/campaigns", async (_req: Request, res: Response) => {
  try {
    const campaigns = await sql`
      SELECT 
        c.id, c.name, c.channel, c.status, c."createdAt",
        s.name as "segmentName",
        COUNT(cm.id) as total,
        COUNT(CASE WHEN cm.status IN ('delivered','opened','read','clicked') THEN 1 END) as delivered,
        COUNT(CASE WHEN cm.status IN ('opened','read','clicked') THEN 1 END) as opened,
        COUNT(CASE WHEN cm.status = 'clicked' THEN 1 END) as clicked,
        COUNT(CASE WHEN cm.status = 'failed' THEN 1 END) as failed
      FROM "Campaign" c
      LEFT JOIN "Segment" s ON s.id = c."segmentId"
      LEFT JOIN "Communication" cm ON cm."campaignId" = c.id
      GROUP BY c.id, c.name, c.channel, c.status, c."createdAt", s.name
      ORDER BY c."createdAt" DESC
    `;

    const result = campaigns.map((c) => {
      const total = Number(c.total);
      const delivered = Number(c.delivered);
      const opened = Number(c.opened);
      const clicked = Number(c.clicked);
      const failed = Number(c.failed);
      return {
        id: c.id,
        name: c.name,
        channel: c.channel,
        status: c.status,
        segmentName: c.segmentName,
        createdAt: c.createdAt,
        stats: {
          total,
          delivered,
          failed,
          opened,
          clicked,
          deliveryRate: total > 0 ? +((delivered / total) * 100).toFixed(1) : 0,
          openRate: delivered > 0 ? +((opened / delivered) * 100).toFixed(1) : 0,
          clickRate: opened > 0 ? +((clicked / opened) * 100).toFixed(1) : 0,
        },
      };
    });

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch campaign analytics" });
  }
});

// GET /api/analytics/campaigns/:id
analyticsRoutes.get("/campaigns/:id", async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const rows = await sql`
      SELECT 
        c.id, c.name, c.channel, c.status, c."createdAt", c.message, c."aiPrompt",
        s.id as "segmentId", s.name as "segmentName", s."audienceCount", s.rules,
        COUNT(cm.id) as total,
        COUNT(CASE WHEN cm.status IN ('delivered','opened','read','clicked') THEN 1 END) as delivered,
        COUNT(CASE WHEN cm.status IN ('opened','read','clicked') THEN 1 END) as opened,
        COUNT(CASE WHEN cm.status = 'clicked' THEN 1 END) as clicked,
        COUNT(CASE WHEN cm.status = 'failed' THEN 1 END) as failed
      FROM "Campaign" c
      LEFT JOIN "Segment" s ON s.id = c."segmentId"
      LEFT JOIN "Communication" cm ON cm."campaignId" = c.id
      WHERE c.id = ${id}
      GROUP BY c.id, c.name, c.channel, c.status, c."createdAt", c.message, c."aiPrompt",
               s.id, s.name, s."audienceCount", s.rules
    `;

    if (!rows.length) {
      res.status(404).json({ error: "Campaign not found" });
      return;
    }

    const c = rows[0];
    const total = Number(c.total);
    const delivered = Number(c.delivered);
    const opened = Number(c.opened);
    const clicked = Number(c.clicked);
    const failed = Number(c.failed);

    res.json({
      campaign: {
        id: c.id,
        name: c.name,
        channel: c.channel,
        status: c.status,
        createdAt: c.createdAt,
        message: c.message,
        aiPrompt: c.aiPrompt,
        segment: {
          id: c.segmentId,
          name: c.segmentName,
          audienceCount: c.audienceCount,
          rules: c.rules,
        },
      },
      stats: {
        total,
        delivered,
        failed,
        opened,
        clicked,
        deliveryRate: total > 0 ? +((delivered / total) * 100).toFixed(1) : 0,
        openRate: delivered > 0 ? +((opened / delivered) * 100).toFixed(1) : 0,
        clickRate: opened > 0 ? +((clicked / opened) * 100).toFixed(1) : 0,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch campaign analytics" });
  }
});
