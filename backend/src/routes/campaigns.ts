import { Router, Request, Response } from "express";
import { sql, newId } from "../lib/db";
import { evaluateSegment, SegmentRule } from "../lib/segmentEngine";
import axios from "axios";
import { z } from "zod";

export const campaignRoutes = Router();

const CreateCampaignSchema = z.object({
  name: z.string().min(1),
  segmentId: z.string(),
  channel: z.enum(["whatsapp", "sms", "email", "rcs"]),
  message: z.string().min(1),
  aiPrompt: z.string().optional(),
});

// GET /api/campaigns
campaignRoutes.get("/", async (_req: Request, res: Response) => {
  try {
    const campaigns = await sql`
      SELECT c.*, s.id as "segId", s.name as "segName", s."audienceCount",
        COUNT(cm.id) as "commCount"
      FROM "Campaign" c
      LEFT JOIN "Segment" s ON s.id = c."segmentId"
      LEFT JOIN "Communication" cm ON cm."campaignId" = c.id
      GROUP BY c.id, s.id, s.name, s."audienceCount"
      ORDER BY c."createdAt" DESC
    `;

    const result = campaigns.map((c) => ({
      id: c.id, name: c.name, segmentId: c.segmentId,
      channel: c.channel, message: c.message, aiPrompt: c.aiPrompt,
      status: c.status, createdAt: c.createdAt,
      segment: { id: c.segId, name: c.segName, audienceCount: Number(c.audienceCount) },
      _count: { communications: Number(c.commCount) },
    }));

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch campaigns" });
  }
});

// GET /api/campaigns/:id
campaignRoutes.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const rows = await sql`
      SELECT c.*, s.id as "segId", s.name as "segName", s."audienceCount", s.rules as "segRules"
      FROM "Campaign" c
      LEFT JOIN "Segment" s ON s.id = c."segmentId"
      WHERE c.id = ${id}
    `;

    if (!rows.length) {
      res.status(404).json({ error: "Campaign not found" });
      return;
    }

    const comms = await sql`
      SELECT cm.*, cu.id as "custId", cu.name as "custName", cu.email as "custEmail"
      FROM "Communication" cm
      LEFT JOIN "Customer" cu ON cu.id = cm."customerId"
      WHERE cm."campaignId" = ${id}
      ORDER BY cm."createdAt" DESC
    `;

    const c = rows[0];
    const total = comms.length;
    const delivered = comms.filter((x) => ["delivered","opened","read","clicked"].includes(x.status)).length;
    const opened = comms.filter((x) => ["opened","read","clicked"].includes(x.status)).length;
    const clicked = comms.filter((x) => x.status === "clicked").length;
    const failed = comms.filter((x) => x.status === "failed").length;

    res.json({
      id: c.id, name: c.name, channel: c.channel, status: c.status,
      message: c.message, aiPrompt: c.aiPrompt, createdAt: c.createdAt,
      segment: { id: c.segId, name: c.segName, audienceCount: c.audienceCount, rules: c.segRules },
      communications: comms.map((cm) => ({
        ...cm,
        customer: { id: cm.custId, name: cm.custName, email: cm.custEmail },
      })),
      stats: {
        total, delivered, failed, opened, clicked,
        deliveryRate: total > 0 ? +((delivered / total) * 100).toFixed(1) : 0,
        openRate: delivered > 0 ? +((opened / delivered) * 100).toFixed(1) : 0,
        clickRate: opened > 0 ? +((clicked / opened) * 100).toFixed(1) : 0,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch campaign" });
  }
});

// POST /api/campaigns
campaignRoutes.post("/", async (req: Request, res: Response) => {
  try {
    const data = CreateCampaignSchema.parse(req.body);
    const segRows = await sql`SELECT id FROM "Segment" WHERE id = ${data.segmentId}`;
    if (!segRows.length) {
      res.status(404).json({ error: "Segment not found" });
      return;
    }

    const id = newId();
    const now = new Date().toISOString();
    await sql`
      INSERT INTO "Campaign" (id, name, "segmentId", channel, message, "aiPrompt", status, "createdAt", "updatedAt")
      VALUES (${id}, ${data.name}, ${data.segmentId}, ${data.channel}, ${data.message}, ${data.aiPrompt ?? null}, 'draft', ${now}, ${now})
    `;

    const rows = await sql`SELECT * FROM "Campaign" WHERE id = ${id}`;
    res.status(201).json(rows[0]);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
      return;
    }
    res.status(500).json({ error: "Failed to create campaign" });
  }
});

// POST /api/campaigns/:id/launch
campaignRoutes.post("/:id/launch", async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const campRows = await sql`
      SELECT c.*, s.rules as "segRules"
      FROM "Campaign" c
      JOIN "Segment" s ON s.id = c."segmentId"
      WHERE c.id = ${id}
    `;

    if (!campRows.length) {
      res.status(404).json({ error: "Campaign not found" });
      return;
    }

    const campaign = campRows[0];

    if (campaign.status !== "draft") {
      res.status(400).json({ error: "Campaign already launched" });
      return;
    }

    const rules = campaign.segRules as SegmentRule[];
    const customerIds = await evaluateSegment(rules);

    if (customerIds.length === 0) {
      res.status(400).json({ error: "Segment has no matching customers" });
      return;
    }

    const now = new Date().toISOString();
    await sql`UPDATE "Campaign" SET status = 'sending', "updatedAt" = ${now} WHERE id = ${id}`;

    const customers = await sql`
      SELECT id, name, email, phone FROM "Customer" WHERE id = ANY(${customerIds})
    `;

    // Create communication records
    const commIds: { id: string; customerId: string; message: string }[] = [];
    for (const customer of customers) {
      const commId = newId();
      const msg = campaign.message.replace(/\{name\}/g, customer.name);
      await sql`
        INSERT INTO "Communication" (id, "campaignId", "customerId", channel, message, status, "createdAt", "updatedAt")
        VALUES (${commId}, ${campaign.id}, ${customer.id}, ${campaign.channel}, ${msg}, 'queued', ${now}, ${now})
      `;
      commIds.push({ id: commId, customerId: customer.id, message: msg });
    }

    const channelServiceUrl = process.env.CHANNEL_SERVICE_URL || "http://localhost:3002";
    const backendUrl = process.env.BACKEND_URL || "http://localhost:3001";

    // Fire and forget
    setImmediate(async () => {
      for (const comm of commIds) {
        const customer = customers.find((c) => c.id === comm.customerId);
        const sentAt = new Date().toISOString();
        try {
          await axios.post(`${channelServiceUrl}/send`, {
            communicationId: comm.id,
            campaignId: campaign.id,
            customerId: comm.customerId,
            channel: campaign.channel,
            message: comm.message,
            recipient: customer?.phone || customer?.email || "",
            callbackUrl: `${backendUrl}/webhook/receipt`,
          }, { timeout: 5000 });

          await sql`UPDATE "Communication" SET status = 'sent', "sentAt" = ${sentAt}, "updatedAt" = ${sentAt} WHERE id = ${comm.id}`;
        } catch {
          const failedAt = new Date().toISOString();
          await sql`UPDATE "Communication" SET status = 'failed', "failedAt" = ${failedAt}, "updatedAt" = ${failedAt} WHERE id = ${comm.id}`;
        }
      }

      const doneAt = new Date().toISOString();
      await sql`UPDATE "Campaign" SET status = 'sent', "updatedAt" = ${doneAt} WHERE id = ${id}`;
    });

    res.json({ message: "Campaign launched", audienceSize: customers.length, campaignId: campaign.id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to launch campaign" });
  }
});
