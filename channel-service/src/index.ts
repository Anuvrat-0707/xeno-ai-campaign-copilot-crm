import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
import { z } from "zod";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

// Channel-specific engagement probability profiles
const CHANNEL_PROFILES: Record<
  string,
  { deliveryRate: number; openRate: number; readRate: number; clickRate: number; failRate: number }
> = {
  whatsapp: { deliveryRate: 0.95, openRate: 0.75, readRate: 0.60, clickRate: 0.25, failRate: 0.05 },
  sms:       { deliveryRate: 0.90, openRate: 0.65, readRate: 0.45, clickRate: 0.10, failRate: 0.10 },
  email:     { deliveryRate: 0.85, openRate: 0.35, readRate: 0.20, clickRate: 0.08, failRate: 0.15 },
  rcs:       { deliveryRate: 0.88, openRate: 0.55, readRate: 0.40, clickRate: 0.15, failRate: 0.12 },
};

const SendRequestSchema = z.object({
  communicationId: z.string(),
  campaignId: z.string(),
  customerId: z.string(),
  channel: z.enum(["whatsapp", "sms", "email", "rcs"]),
  message: z.string(),
  recipient: z.string(),
  callbackUrl: z.string().url(),
});

type SendRequest = z.infer<typeof SendRequestSchema>;

/**
 * Simulates the full message lifecycle asynchronously.
 * Fires callbacks to the CRM with realistic timing and probability.
 */
async function simulateMessageLifecycle(req: SendRequest): Promise<void> {
  const profile = CHANNEL_PROFILES[req.channel] || CHANNEL_PROFILES.email;

  const fireCallback = async (event: string, delayMs: number) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    try {
      await axios.post(
        req.callbackUrl,
        {
          communicationId: req.communicationId,
          event,
          timestamp: new Date().toISOString(),
        },
        { timeout: 10000 }
      );
    } catch (err) {
      // Retry once after 2 seconds if callback fails
      await new Promise((resolve) => setTimeout(resolve, 2000));
      try {
        await axios.post(req.callbackUrl, {
          communicationId: req.communicationId,
          event,
          timestamp: new Date().toISOString(),
        });
      } catch {
        console.error(`Failed to deliver callback for ${req.communicationId} event: ${event}`);
      }
    }
  };

  const roll = () => Math.random();

  // Step 1: Delivery or failure (1-3 seconds)
  const deliveryDelay = 1000 + roll() * 2000;

  if (roll() < profile.failRate) {
    await fireCallback("failed", deliveryDelay);
    return;
  }

  await fireCallback("delivered", deliveryDelay);

  // Step 2: Opened (5-30 seconds after delivery)
  if (roll() > profile.openRate) return;
  const openDelay = 5000 + roll() * 25000;
  await fireCallback("opened", openDelay);

  // Step 3: Read (3-15 seconds after opened)
  if (roll() > profile.readRate) return;
  const readDelay = 3000 + roll() * 12000;
  await fireCallback("read", readDelay);

  // Step 4: Clicked (5-20 seconds after read)
  if (roll() > profile.clickRate) return;
  const clickDelay = 5000 + roll() * 15000;
  await fireCallback("clicked", clickDelay);
}

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "channel-simulator" });
});

// POST /send
app.post("/send", async (req, res) => {
  try {
    const data = SendRequestSchema.parse(req.body);

    // Acknowledge immediately — simulation runs async
    res.json({
      accepted: true,
      communicationId: data.communicationId,
      channel: data.channel,
    });

    // Fire and forget the simulation
    simulateMessageLifecycle(data).catch((err) => {
      console.error(`Simulation error for ${data.communicationId}:`, err);
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
      return;
    }
    res.status(500).json({ error: "Failed to accept send request" });
  }
});

// GET /stats - for debugging
app.get("/stats", (_req, res) => {
  res.json({ profiles: CHANNEL_PROFILES });
});

app.listen(PORT, () => {
  console.log(`Channel Simulator running on http://localhost:${PORT}`);
  console.log("Delivery profiles:", Object.keys(CHANNEL_PROFILES));
});
