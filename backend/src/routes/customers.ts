import { Router, Request, Response } from "express";
import { sql, newId } from "../lib/db";
import { z } from "zod";

export const customerRoutes = Router();

const CreateCustomerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  city: z.string().optional(),
  gender: z.string().optional(),
});

// GET /api/customers
customerRoutes.get("/", async (req: Request, res: Response) => {
  try {
    const { search, city, gender, page = "1", limit = "50" } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let customers, total;

    if (search) {
      const q = `%${search}%`;
      customers = await sql`
        SELECT c.*, 
          (SELECT COUNT(*) FROM "Order" o WHERE o."customerId" = c.id) as "orderCount",
          (SELECT COUNT(*) FROM "Communication" cm WHERE cm."customerId" = c.id) as "commCount"
        FROM "Customer" c
        WHERE c.name ILIKE ${q} OR c.email ILIKE ${q}
        ORDER BY c."createdAt" DESC
        LIMIT ${Number(limit)} OFFSET ${offset}
      `;
      const t = await sql`SELECT COUNT(*) as count FROM "Customer" WHERE name ILIKE ${q} OR email ILIKE ${q}`;
      total = Number(t[0].count);
    } else {
      customers = await sql`
        SELECT c.*,
          (SELECT COUNT(*) FROM "Order" o WHERE o."customerId" = c.id) as "orderCount",
          (SELECT COUNT(*) FROM "Communication" cm WHERE cm."customerId" = c.id) as "commCount"
        FROM "Customer" c
        ORDER BY c."createdAt" DESC
        LIMIT ${Number(limit)} OFFSET ${offset}
      `;
      const t = await sql`SELECT COUNT(*) as count FROM "Customer"`;
      total = Number(t[0].count);
    }

    const formatted = customers.map((c) => ({
      ...c,
      _count: { orders: Number(c.orderCount), communications: Number(c.commCount) },
    }));

    res.json({ customers: formatted, total, page: Number(page), limit: Number(limit) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch customers" });
  }
});

// GET /api/customers/:id
customerRoutes.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const rows = await sql`SELECT * FROM "Customer" WHERE id = ${id}`;
    if (!rows.length) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }
    const orders = await sql`SELECT * FROM "Order" WHERE "customerId" = ${id} ORDER BY "orderDate" DESC`;
    res.json({ ...rows[0], orders });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch customer" });
  }
});

// POST /api/customers
customerRoutes.post("/", async (req: Request, res: Response) => {
  try {
    const data = CreateCustomerSchema.parse(req.body);
    const id = newId();
    const now = new Date().toISOString();
    await sql`
      INSERT INTO "Customer" (id, name, email, phone, city, gender, "totalSpend", "createdAt", "updatedAt")
      VALUES (${id}, ${data.name}, ${data.email}, ${data.phone ?? null}, ${data.city ?? null}, ${data.gender ?? null}, 0, ${now}, ${now})
    `;
    const rows = await sql`SELECT * FROM "Customer" WHERE id = ${id}`;
    res.status(201).json(rows[0]);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
      return;
    }
    res.status(500).json({ error: "Failed to create customer" });
  }
});

// POST /api/customers/bulk
customerRoutes.post("/bulk", async (req: Request, res: Response) => {
  try {
    const { customers } = req.body as { customers: z.infer<typeof CreateCustomerSchema>[] };
    let created = 0;
    for (const c of customers) {
      const id = newId();
      const now = new Date().toISOString();
      await sql`
        INSERT INTO "Customer" (id, name, email, phone, city, gender, "totalSpend", "createdAt", "updatedAt")
        VALUES (${id}, ${c.name}, ${c.email}, ${c.phone ?? null}, ${c.city ?? null}, ${c.gender ?? null}, 0, ${now}, ${now})
        ON CONFLICT (email) DO NOTHING
      `;
      created++;
    }
    res.status(201).json({ created });
  } catch (error) {
    res.status(500).json({ error: "Failed to bulk import customers" });
  }
});
