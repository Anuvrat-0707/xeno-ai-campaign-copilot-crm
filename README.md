# AI Campaign Copilot CRM

> An AI-native Mini CRM that helps consumer brands intelligently reach their shoppers.

Built for the **Xeno Engineering Internship Assignment 2026**.

---

## What it does

A marketer types a plain-English goal:
> *"Bring back customers who haven't purchased in 60 days"*

The AI automatically:
1. **Identifies the audience** — evaluates customer data against generated segment rules
2. **Writes the message** — personalized copy with each customer's name
3. **Picks the channel** — WhatsApp, SMS, Email, or RCS with reasoning
4. **Launches the campaign** — sends to the channel simulator
5. **Tracks performance** — delivery → opened → read → clicked, live

---

## Architecture

```
┌─────────────────┐     Natural language     ┌──────────────┐
│   Next.js       │ ───────────────────────► │  Groq LLaMA  │
│   Frontend      │                          │  3.3-70b     │
│   :3000         │                          └──────────────┘
└────────┬────────┘
         │ REST API
         ▼
┌─────────────────┐   POST /send            ┌──────────────┐
│   CRM Backend   │ ──────────────────────► │   Channel    │
│   Node/Express  │                         │   Simulator  │
│   :3001         │ ◄────────────────────── │   :3002      │
└────────┬────────┘   POST /webhook/receipt └──────────────┘
         │
         ▼
┌─────────────────┐
│   PostgreSQL    │
│   (Neon DB)     │
└─────────────────┘
```

## Key Design Decisions

| Decision | Reason |
|----------|--------|
| Groq LLaMA 3.3-70b | Free, fast (200 tokens/s), excellent JSON output |
| Neon HTTP driver | Bypasses TCP port 5432 restrictions, works everywhere |
| Raw SQL over ORM | Direct Neon serverless driver — no connection pooling issues |
| `setImmediate` dispatch | Non-blocking campaign launch — responds instantly, sends async |
| Status funnel ordering | Webhooks only advance status forward (queued→sent→delivered→opened→read→clicked) |

## Scale Tradeoffs

**Current (assignment scope):** 200 customers, direct HTTP calls per message, single-node

**At production scale I'd add:**
- BullMQ/Kafka message queue between CRM and channel service
- Idempotency keys on webhook receipts (prevent duplicate status updates)
- Horizontal scaling of channel simulator workers
- Read replicas for analytics queries
- Redis for campaign status caching

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 15, Tailwind CSS, Recharts |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL (Neon serverless) |
| AI | Groq LLaMA 3.3-70b-versatile |
| Channel Simulator | Node.js/Express (separate service) |
| Deployment | Vercel (frontend), Render (backend + simulator) |

---

## Local Setup

### 1. Clone and install
```bash
git clone <repo>
cd crm

# Install all dependencies
cd backend && npm install
cd ../channel-service && npm install  
cd ../frontend && npm install
```

### 2. Environment variables

**backend/.env**
```
DATABASE_URL="postgresql://..."
GROQ_API_KEY="gsk_..."
CHANNEL_SERVICE_URL="http://localhost:3002"
BACKEND_URL="http://localhost:3001"
FRONTEND_URL="http://localhost:3000"
PORT=3001
```

**frontend/.env.local**
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3. Set up database
```bash
cd backend
npx tsx src/setupDb.ts   # creates tables
npm run db:seed          # seeds 200 customers + 653 orders
```

### 4. Start all services
```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2  
cd channel-service && npm run dev

# Terminal 3
cd frontend && npm run dev
```

Visit **http://localhost:3000**

---

## The Channel Simulator

The simulator models realistic delivery behavior per channel:

| Channel | Delivery | Open | Read | Click | Fail |
|---------|----------|------|------|-------|------|
| WhatsApp | 95% | 75% | 60% | 25% | 5% |
| SMS | 90% | 65% | 45% | 10% | 10% |
| Email | 85% | 35% | 20% | 8% | 15% |
| RCS | 88% | 55% | 40% | 15% | 12% |

Events fire asynchronously with realistic delays (1-45 seconds) and include a retry mechanism for failed callbacks.
