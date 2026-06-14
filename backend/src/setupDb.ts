/**
 * Creates all tables directly via SQL using the Neon HTTP driver.
 * Use this when prisma db push can't reach the server (port 5432 blocked).
 */
import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";
dotenv.config();

const sql = neon(process.env.DATABASE_URL!);

async function setupDb() {
  console.log("Creating tables via Neon HTTP driver...");

  await sql`
    CREATE TABLE IF NOT EXISTS "Customer" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "phone" TEXT,
      "city" TEXT,
      "gender" TEXT,
      "totalSpend" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "lastOrderDate" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
    )
  `;

  await sql`CREATE UNIQUE INDEX IF NOT EXISTS "Customer_email_key" ON "Customer"("email")`;

  await sql`
    CREATE TABLE IF NOT EXISTS "Order" (
      "id" TEXT NOT NULL,
      "customerId" TEXT NOT NULL,
      "amount" DOUBLE PRECISION NOT NULL,
      "category" TEXT NOT NULL,
      "orderDate" TIMESTAMP(3) NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS "Segment" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "description" TEXT,
      "rules" JSONB NOT NULL,
      "audienceCount" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Segment_pkey" PRIMARY KEY ("id")
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS "Campaign" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "segmentId" TEXT NOT NULL,
      "channel" TEXT NOT NULL,
      "message" TEXT NOT NULL,
      "aiPrompt" TEXT,
      "status" TEXT NOT NULL DEFAULT 'draft',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS "Communication" (
      "id" TEXT NOT NULL,
      "campaignId" TEXT NOT NULL,
      "customerId" TEXT NOT NULL,
      "channel" TEXT NOT NULL,
      "message" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'queued',
      "sentAt" TIMESTAMP(3),
      "deliveredAt" TIMESTAMP(3),
      "openedAt" TIMESTAMP(3),
      "readAt" TIMESTAMP(3),
      "clickedAt" TIMESTAMP(3),
      "failedAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Communication_pkey" PRIMARY KEY ("id")
    )
  `;

  // Foreign keys
  await sql`
    DO $$ BEGIN
      ALTER TABLE "Order" ADD CONSTRAINT "Order_customerId_fkey"
        FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_segmentId_fkey"
        FOREIGN KEY ("segmentId") REFERENCES "Segment"("id");
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "Communication" ADD CONSTRAINT "Communication_campaignId_fkey"
        FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "Communication" ADD CONSTRAINT "Communication_customerId_fkey"
        FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `;

  // Prisma migrations table
  await sql`
    CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
      "id" VARCHAR(36) NOT NULL,
      "checksum" VARCHAR(64) NOT NULL,
      "finished_at" TIMESTAMPTZ,
      "migration_name" VARCHAR(255) NOT NULL,
      "logs" TEXT,
      "rolled_back_at" TIMESTAMPTZ,
      "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
      "applied_steps_count" INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY ("id")
    )
  `;

  console.log("✅ All tables created successfully!");
}

setupDb().catch((e) => {
  console.error("❌ Setup failed:", e.message);
  process.exit(1);
});
