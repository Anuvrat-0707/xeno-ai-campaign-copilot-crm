import { sql } from "./db";

export interface SegmentRule {
  field: string;
  operator: "eq" | "neq" | "gt" | "lt" | "gte" | "lte" | "contains";
  value: string | number;
}

/**
 * Evaluates segment rules against the Customer table and returns matching customer IDs.
 * Rules are ANDed together. Uses Neon HTTP driver (works without TCP port 5432).
 */
export async function evaluateSegment(rules: SegmentRule[]): Promise<string[]> {
  if (!rules || rules.length === 0) {
    const rows = await sql`SELECT id FROM "Customer"`;
    return rows.map((r) => String(r.id));
  }

  // Build WHERE clauses from rules
  const conditions: string[] = [];

  for (const rule of rules) {
    switch (rule.field) {
      case "daysSinceLastOrder": {
        const days = Number(rule.value);
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);
        const cutoffStr = cutoff.toISOString();

        if (rule.operator === "gt" || rule.operator === "gte") {
          conditions.push(`"lastOrderDate" < '${cutoffStr}'`);
        } else if (rule.operator === "lt" || rule.operator === "lte") {
          conditions.push(`"lastOrderDate" >= '${cutoffStr}'`);
        }
        break;
      }
      case "totalSpend": {
        const amount = Number(rule.value);
        const opMap: Record<string, string> = {
          gt: ">", lt: "<", gte: ">=", lte: "<=", eq: "=", neq: "!=",
        };
        const op = opMap[rule.operator] || "=";
        conditions.push(`"totalSpend" ${op} ${amount}`);
        break;
      }
      case "city": {
        const val = String(rule.value).replace(/'/g, "''");
        if (rule.operator === "eq") conditions.push(`LOWER(city) = LOWER('${val}')`);
        else if (rule.operator === "neq") conditions.push(`LOWER(city) != LOWER('${val}')`);
        else if (rule.operator === "contains") conditions.push(`LOWER(city) LIKE LOWER('%${val}%')`);
        break;
      }
      case "gender": {
        const val = String(rule.value).replace(/'/g, "''");
        if (rule.operator === "eq") conditions.push(`LOWER(gender) = LOWER('${val}')`);
        break;
      }
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await sql.query(`SELECT id FROM "Customer" ${whereClause}`);
  // neon sql.query returns { rows: [...] } shape
  const rows = (result as unknown as { rows?: { id: string }[] }).rows ?? (result as unknown as { id: string }[]);
  return rows.map((r) => String(r.id));
}
