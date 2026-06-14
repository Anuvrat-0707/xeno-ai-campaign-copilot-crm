import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { customerRoutes } from "./routes/customers";
import { orderRoutes } from "./routes/orders";
import { segmentRoutes } from "./routes/segments";
import { campaignRoutes } from "./routes/campaigns";
import { communicationRoutes } from "./routes/communications";
import { webhookRoutes } from "./routes/webhooks";
import { aiRoutes } from "./routes/ai";
import { analyticsRoutes } from "./routes/analytics";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/api/customers", customerRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/segments", segmentRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/communications", communicationRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/ai", aiRoutes);
app.use("/webhook", webhookRoutes);

app.listen(PORT, () => {
  console.log(`CRM Backend running on http://localhost:${PORT}`);
});

export default app;
