import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";
dotenv.config();

const sql = neon(process.env.DATABASE_URL!);

async function main() {
  const r = await sql`SELECT COUNT(*) as c FROM "Customer"`;
  const o = await sql`SELECT COUNT(*) as c FROM "Order"`;
  const s = await sql`SELECT COUNT(*) as c FROM "Segment"`;
  console.log("Customers:", r[0].c, "| Orders:", o[0].c, "| Segments:", s[0].c);
}

main().catch(console.error);
