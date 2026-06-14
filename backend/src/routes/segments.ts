import { Router, Request, Response } from "express";
import { sql, newId } from "../lib/db";
import { evaluateSegment, SegmentRule } from "../lib/segmentEngine";
import { z } from "zod";

export const segmentRoutes = Router();

const SegmentRuleSchema = z.object({
  field: z.string(),
  operator: z.enum(["eq", "neq", "gt", "lt", "gte", "lte", "contains"]),
  value: z.union([z.string(), z.number()]),
});

const CreateSegmentSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  rules: z.array(SegmentRuleSchema),
});

// GET /api/segments
segmentRoutes.get("/", async (_req: Request, res: Response) => {
  try {
    const segments = await sql`
      SELECT s.*, COUNT(c.id) as "campaignCount"
      FROM "Segment" s
      LEFT JOIN "Campaign" c ON c."segmentId" = s.id
      GROUP BY s.id
      ORDER BY s."createdAt" DESC
    `;
    const formatted = segments.map((s) => ({
      ...s,
      _count: { campaigns: Number(s.campaignCount) },
    }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch segments" });
  }
});

// GET /api/segments/:id
segmentRoutes.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const rows = await sql`SELECT * FROM "Segment" WHERE id = ${id}`;
    if (!rows.length) {
      res.status(404).json({ error: "Segment not found" });
      return;
    }
    const campaigns = await sql`SELECT * FROM "Campaign" WHERE "segmentId" = ${id} ORDER BY "createdAt" DESC`;
    res.json({ ...rows[0], campaigns });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch segment" });
  }
});

// POST /api/segments
segmentRoutes.post("/", async (req: Request, res: Response) => {
  try {
    const data = CreateSegmentSchema.parse(req.body);
    const customerIds = await evaluateSegment(data.rules as SegmentRule[]);
    const id = newId();
    const now = new Date().toISOString();

    await sql`
      INSERT INTO "Segment" (id, name, description, rules, "audienceCount", "createdAt", "updatedAt")
      VALUES (${id}, ${data.name}, ${data.description ?? null}, ${JSON.stringify(data.rules)}, ${customerIds.length}, ${now}, ${now})
    `;

    const rows = await sql`SELECT * FROM "Segment" WHERE id = ${id}`;
    res.status(201).json({ ...rows[0], previewCustomerIds: customerIds.slice(0, 10) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
      return;
    }
    res.status(500).json({ error: "Failed to create segment" });
  }
});

// POST /api/segments/preview
segmentRoutes.post("/preview", async (req: Request, res: Response) => {
  try {
    const { rules } = req.body as { rules: SegmentRule[] };
    const customerIds = await evaluateSegment(rules);

    const sample = customerIds.length > 0
      ? await sql`
          SELECT id, name, email, "totalSpend", "lastOrderDate"
          FROM "Customer"
          WHERE id = ANY(${customerIds.slice(0, 5)})
        `
      : [];

    res.json({ count: customerIds.length, sample });
  } catch (error) {
    res.status(500).json({ error: "Failed to preview segment" });
  }
});
