import { Router, Request, Response } from "express";
import { sql } from "../lib/db";
import { z } from "zod";

export const webhookRoutes = Router();

const ReceiptSchema = z.object({
  communicationId: z.string(),
  event: z.enum(["delivered", "failed", "opened", "read", "clicked"]),
  timestamp: z.string().optional(),
});

const STATUS_ORDER = ["queued", "sent", "delivered", "opened", "read", "clicked", "failed"];

webhookRoutes.post("/receipt", async (req: Request, res: Response) => {
  try {
    const { communicationId, event, timestamp } = ReceiptSchema.parse(req.body);
    const eventTime = timestamp ? new Date(timestamp).toISOString() : new Date().toISOString();

    const rows = await sql`SELECT status FROM "Communication" WHERE id = ${communicationId}`;
    if (!rows.length) {
      res.status(404).json({ error: "Communication not found" });
      return;
    }

    const currentStatus = rows[0].status as string;
    const currentIndex = STATUS_ORDER.indexOf(currentStatus);
    const newIndex = STATUS_ORDER.indexOf(event);

    // Only advance forward in the funnel (except failed which can happen anytime)
    if (event === "failed") {
      await sql`
        UPDATE "Communication"
        SET status = 'failed', "failedAt" = ${eventTime}, "updatedAt" = ${eventTime}
        WHERE id = ${communicationId}
      `;
    } else if (newIndex > currentIndex) {
      if (event === "delivered") {
        await sql`UPDATE "Communication" SET status = 'delivered', "deliveredAt" = ${eventTime}, "updatedAt" = ${eventTime} WHERE id = ${communicationId}`;
      } else if (event === "opened") {
        await sql`UPDATE "Communication" SET status = 'opened', "openedAt" = ${eventTime}, "updatedAt" = ${eventTime} WHERE id = ${communicationId}`;
      } else if (event === "read") {
        await sql`UPDATE "Communication" SET status = 'read', "readAt" = ${eventTime}, "updatedAt" = ${eventTime} WHERE id = ${communicationId}`;
      } else if (event === "clicked") {
        await sql`UPDATE "Communication" SET status = 'clicked', "clickedAt" = ${eventTime}, "updatedAt" = ${eventTime} WHERE id = ${communicationId}`;
      }
    }

    res.json({ received: true, communicationId, event });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
      return;
    }
    res.status(500).json({ error: "Failed to process receipt" });
  }
});
