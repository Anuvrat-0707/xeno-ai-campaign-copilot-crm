import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";
dotenv.config();

const sql = neon(process.env.DATABASE_URL!);

const CITIES = ["Mumbai", "Delhi", "Bangalore", "Chennai", "Hyderabad", "Pune", "Kolkata", "Jaipur"];
const GENDERS = ["male", "female", "other"];
const CATEGORIES = ["Clothing", "Footwear", "Accessories", "Beauty", "Electronics", "Home Decor", "Sports"];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function cuid(): string {
  return "c" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function randomDate(daysAgo: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysAgo));
  return d;
}

async function main() {
  console.log("Seeding database...");

  // Clear existing data
  await sql`DELETE FROM "Communication"`;
  await sql`DELETE FROM "Campaign"`;
  await sql`DELETE FROM "Segment"`;
  await sql`DELETE FROM "Order"`;
  await sql`DELETE FROM "Customer"`;

  const firstNames = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Reyansh", "Ayaan", "Krishna",
    "Ishaan", "Shaurya", "Ananya", "Diya", "Priya", "Riya", "Meera", "Kavya",
    "Pooja", "Neha", "Shruti", "Divya", "Siddharth", "Rohan", "Karan", "Rahul",
    "Nikhil", "Sneha", "Tanvi", "Nisha", "Sonal", "Mansi",
  ];
  const lastNames = [
    "Sharma", "Verma", "Patel", "Gupta", "Singh", "Kumar", "Mehta", "Joshi",
    "Kapoor", "Malhotra", "Nair", "Reddy", "Iyer", "Chopra", "Bose", "Das",
  ];

  // Create 200 customers
  const customers: { id: string; name: string; email: string; phone: string; city: string; gender: string; createdAt: Date }[] = [];
  for (let i = 0; i < 200; i++) {
    const firstName = randomFrom(firstNames);
    const lastName = randomFrom(lastNames);
    const name = `${firstName} ${lastName}`;
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`;
    customers.push({
      id: cuid(),
      name,
      email,
      phone: `+91${Math.floor(9000000000 + Math.random() * 999999999)}`,
      city: randomFrom(CITIES),
      gender: randomFrom(GENDERS),
      createdAt: randomDate(365),
    });
  }

  // Insert customers in batches
  for (let i = 0; i < customers.length; i += 20) {
    const batch = customers.slice(i, i + 20);
    for (const c of batch) {
      await sql`
        INSERT INTO "Customer" (id, name, email, phone, city, gender, "totalSpend", "createdAt", "updatedAt")
        VALUES (${c.id}, ${c.name}, ${c.email}, ${c.phone}, ${c.city}, ${c.gender}, 0, ${c.createdAt.toISOString()}, ${new Date().toISOString()})
        ON CONFLICT (email) DO NOTHING
      `;
    }
    process.stdout.write(`\rCustomers: ${Math.min(i + 20, customers.length)}/200`);
  }
  console.log("\n✅ Customers created");

  // Create orders
  const orders: { id: string; customerId: string; amount: number; category: string; orderDate: Date }[] = [];
  for (const customer of customers) {
    const isInactive = Math.random() < 0.35;
    const orderCount = isInactive ? Math.floor(Math.random() * 3) + 1 : Math.floor(Math.random() * 5) + 2;

    for (let j = 0; j < orderCount; j++) {
      const daysAgo = isInactive
        ? Math.floor(Math.random() * 120) + 60
        : Math.floor(Math.random() * 55) + 1;
      const orderDate = new Date();
      orderDate.setDate(orderDate.getDate() - daysAgo);

      orders.push({
        id: cuid(),
        customerId: customer.id,
        amount: Math.floor(Math.random() * 4500) + 500,
        category: randomFrom(CATEGORIES),
        orderDate,
      });
    }
  }

  for (let i = 0; i < orders.length; i += 20) {
    const batch = orders.slice(i, i + 20);
    for (const o of batch) {
      await sql`
        INSERT INTO "Order" (id, "customerId", amount, category, "orderDate", "createdAt")
        VALUES (${o.id}, ${o.customerId}, ${o.amount}, ${o.category}, ${o.orderDate.toISOString()}, ${new Date().toISOString()})
      `;
    }
    process.stdout.write(`\rOrders: ${Math.min(i + 20, orders.length)}/${orders.length}`);
  }
  console.log("\n✅ Orders created");

  // Update customer totalSpend and lastOrderDate
  for (const customer of customers) {
    const customerOrders = orders.filter((o) => o.customerId === customer.id);
    const totalSpend = customerOrders.reduce((sum, o) => sum + o.amount, 0);
    const lastOrder = customerOrders.sort((a, b) => b.orderDate.getTime() - a.orderDate.getTime())[0];

    await sql`
      UPDATE "Customer"
      SET "totalSpend" = ${totalSpend},
          "lastOrderDate" = ${lastOrder ? lastOrder.orderDate.toISOString() : null},
          "updatedAt" = ${new Date().toISOString()}
      WHERE id = ${customer.id}
    `;
  }
  console.log("✅ Customer stats updated");

  // Create sample segments
  const seg1Id = cuid();
  const seg2Id = cuid();

  const inactiveCount = await sql`
    SELECT COUNT(*) as count FROM "Customer"
    WHERE "lastOrderDate" < ${new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()}
    AND "totalSpend" >= 2000
  `;
  const activeCount = await sql`
    SELECT COUNT(*) as count FROM "Customer"
    WHERE "lastOrderDate" >= ${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}
  `;

  await sql`
    INSERT INTO "Segment" (id, name, description, rules, "audienceCount", "createdAt", "updatedAt")
    VALUES (
      ${seg1Id},
      'Inactive High-Value Customers',
      'Customers who haven''t purchased in 60+ days but have spent ₹2000+',
      ${JSON.stringify([{ field: "daysSinceLastOrder", operator: "gt", value: 60 }, { field: "totalSpend", operator: "gte", value: 2000 }])},
      ${Number(inactiveCount[0].count)},
      ${new Date().toISOString()},
      ${new Date().toISOString()}
    )
  `;

  await sql`
    INSERT INTO "Segment" (id, name, description, rules, "audienceCount", "createdAt", "updatedAt")
    VALUES (
      ${seg2Id},
      'Recent Active Buyers',
      'Customers who purchased within the last 30 days',
      ${JSON.stringify([{ field: "daysSinceLastOrder", operator: "lt", value: 30 }])},
      ${Number(activeCount[0].count)},
      ${new Date().toISOString()},
      ${new Date().toISOString()}
    )
  `;

  console.log("✅ Segments created");
  console.log("\n🎉 Seed complete!");
  console.log(`   200 customers`);
  console.log(`   ${orders.length} orders`);
  console.log(`   2 segments`);
}

main().catch((e) => {
  console.error("❌ Seed failed:", e.message);
  process.exit(1);
});
