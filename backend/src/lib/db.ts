/**
 * Database client using Neon's HTTP driver.
 * This works even when TCP port 5432 is blocked (e.g. on college/office networks).
 * We use raw SQL queries via the neon() tagged template function.
 */
import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";
dotenv.config();

export const sql = neon(process.env.DATABASE_URL!);

// Helper to generate cuid-like IDs
export function newId(): string {
  return (
    "c" +
    Math.random().toString(36).slice(2, 11) +
    Date.now().toString(36)
  );
}
