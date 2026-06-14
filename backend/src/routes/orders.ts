import { Router, Request, Response } from "express";
import { sql, newId } from "../lib/db";
import { z } from "zod";

export const orderRoutes = Router();

const CreateOrderSchema = z.object({
  customerId: z.string(),
  amount: z.number().positive(),
  category: z.string(),
  orderDate: z.string().datetime(),
});

// GET /api/orders
orderRoutes.get("/", async (req: Request, res: Response) => {
  try {
    const { customerId, page = "1", limit = "50" } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let orders, total;

    if (customerId) {
      orders = await sql`
        SELECT o.*, c.id as "custId", c.name as "custName", c.email as "custEmail"
        FROM "Order" o JOIN "Customer" c ON c.id = o."customerId"
        WHERE o."customerId" = ${String(customerId)}
        ORDER BY o."orderDate" DESC LIMIT ${Number(limit)} OFFSET ${offset}
      `;
      const t = await sql`SELECT COUNT(*) as count FROM "Order" WHERE "customerId" = ${String(customerId)}`;
      total = Number(t[0].count);
    } else {
      orders = await sql`
        SELECT o.*, c.id as "custId", c.name as "custName", c.email as "custEmail"
        FROM "Order" o JOIN "Customer" c ON c.id = o."customerId"
        ORDER BY o."orderDate" DESC LIMIT ${Number(limit)} OFFSET ${offset}
      `;
      const t = await sql`SELECT COUNT(*) as count FROM "Order"`;
      total = Number(t[0].count);
    }

    const formatted = orders.map((o) => ({
      id: o.id, customerId: o.customerId, amount: o.amount,
      category: o.category, orderDate: o.orderDate, createdAt: o.createdAt,
      customer: { id: o.custId, name: o.custName, email: o.custEmail },
    }));

    res.json({ orders: formatted, total });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// POST /api/orders
orderRoutes.post("/", async (req: Request, res: Response) => {
  try {
    const data = CreateOrderSchema.parse(req.body);
    const id = newId();
    const now = new Date().toISOString();

    await sql`
      INSERT INTO "Order" (id, "customerId", amount, category, "orderDate", "createdAt")
      VALUES (${id}, ${data.customerId}, ${data.amount}, ${data.category}, ${data.orderDate}, ${now})
    `;

    await sql`
      UPDATE "Customer"
      SET "totalSpend" = "totalSpend" + ${data.amount},
          "lastOrderDate" = GREATEST(COALESCE("lastOrderDate", ${data.orderDate}::timestamp), ${data.orderDate}::timestamp),
          "updatedAt" = ${now}
      WHERE id = ${data.customerId}
    `;

    const rows = await sql`SELECT * FROM "Order" WHERE id = ${id}`;
    res.status(201).json(rows[0]);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
      return;
    }
    res.status(500).json({ error: "Failed to create order" });
  }
});

// POST /api/orders/bulk
orderRoutes.post("/bulk", async (req: Request, res: Response) => {
  try {
    const { orders } = req.body as { orders: z.infer<typeof CreateOrderSchema>[] };
    const now = new Date().toISOString();

    for (const o of orders) {
      const id = newId();
      await sql`
        INSERT INTO "Order" (id, "customerId", amount, category, "orderDate", "createdAt")
        VALUES (${id}, ${o.customerId}, ${o.amount}, ${o.category}, ${o.orderDate}, ${now})
      `;
    }

    // Recalculate customer stats
    const customerIds = [...new Set(orders.map((o) => o.customerId))];
    for (const customerId of customerIds) {
      await sql`
        UPDATE "Customer" SET
          "totalSpend" = (SELECT COALESCE(SUM(amount),0) FROM "Order" WHERE "customerId" = ${customerId}),
          "lastOrderDate" = (SELECT MAX("orderDate") FROM "Order" WHERE "customerId" = ${customerId}),
          "updatedAt" = ${now}
        WHERE id = ${customerId}
      `;
    }

    res.status(201).json({ created: orders.length });
  } catch (error) {
    res.status(500).json({ error: "Failed to bulk import orders" });
  }
});
