import { Router, Request, Response } from "express";
import { sql } from "../lib/db";

export const communicationRoutes = Router();

// GET /api/communications
communicationRoutes.get("/", async (req: Request, res: Response) => {
  try {
    const { campaignId, customerId, status, page = "1", limit = "50" } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let communications, total;

    const conditions: string[] = [];
    if (campaignId) conditions.push(`cm."campaignId" = '${String(campaignId).replace(/'/g, "''")}'`);
    if (customerId) conditions.push(`cm."customerId" = '${String(customerId).replace(/'/g, "''")}'`);
    if (status) conditions.push(`cm.status = '${String(status).replace(/'/g, "''")}'`);

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const rows = await sql.query(`
      SELECT cm.*, 
        cu.id as "custId", cu.name as "custName", cu.email as "custEmail",
        ca.id as "campId", ca.name as "campName", ca.channel as "campChannel"
      FROM "Communication" cm
      LEFT JOIN "Customer" cu ON cu.id = cm."customerId"
      LEFT JOIN "Campaign" ca ON ca.id = cm."campaignId"
      ${where}
      ORDER BY cm."createdAt" DESC
      LIMIT ${Number(limit)} OFFSET ${offset}
    `);

    const countRows = await sql.query(`SELECT COUNT(*) as count FROM "Communication" cm ${where}`);

    const typedRows = rows as unknown as { rows: Record<string, unknown>[] };
    const typedCount = countRows as unknown as { rows: { count: string }[] };

    communications = typedRows.rows.map((cm) => ({
      ...cm,
      customer: { id: cm.custId, name: cm.custName, email: cm.custEmail },
      campaign: { id: cm.campId, name: cm.campName, channel: cm.campChannel },
    }));
    total = Number(typedCount.rows[0].count);

    res.json({ communications, total });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch communications" });
  }
});
