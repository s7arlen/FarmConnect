/**
 * Database seed script — for development only (idempotent).
 * Run: npm run db:seed
 *
 * IMPORTANT: These are fictional demo farmers and do NOT represent
 * real registered businesses. For demonstration purposes only.
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq } from "drizzle-orm";
import postgres from "postgres";
import * as bcrypt from "bcryptjs";
import * as schema from "./schema";

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client, { schema });

async function ensureUser(params: {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: "ADMIN" | "BUYER" | "BULK_BUYER" | "FARMER";
}) {
  const [existing] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, params.email));
  if (existing) return existing;

  const [created] = await db
    .insert(schema.users)
    .values({
      name: params.name,
      email: params.email,
      phone: params.phone,
      passwordHash: params.passwordHash,
      role: params.role,
      status: "ACTIVE",
    })
    .returning();
  return created;
}

async function ensureFarmer(params: {
  userId: string;
  farmName: string;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  rating: string;
  reviewCount: number;
  coverImage: string;
  profileImage: string;
  farmingPractices: string;
  establishedYear: number;
}) {
  const [existing] = await db
    .select()
    .from(schema.farmers)
    .where(eq(schema.farmers.userId, params.userId));
  if (existing) return existing;

  const [created] = await db
    .insert(schema.farmers)
    .values({
      ...params,
      verified: true,
      verificationStatus: "VERIFIED",
    })
    .returning();
  return created;
}

async function ensureProduct(params: {
  farmerId: string;
  name: string;
  category: string;
  description: string;
  price: string;
  quantity: number;
  unit: "kg" | "g" | "piece" | "dozen" | "bundle" | "litre" | "packet";
  image: string;
  harvestDate?: string;
  status: "AVAILABLE" | "LIMITED" | "UNAVAILABLE";
}) {
  const [existing] = await db
    .select({ id: schema.products.id })
    .from(schema.products)
    .where(
      and(
        eq(schema.products.farmerId, params.farmerId),
        eq(schema.products.name, params.name)
      )
    );
  if (existing) return false;

  await db.insert(schema.products).values(params);
  return true;
}

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run development seed script in production.");
  }
  console.log("🌱 Seeding FarmConnect database (idempotent)...\n");

  try {
    // ── Platform Settings ───────────────────────────────────────────────────────
    await db
      .insert(schema.platformSettings)
      .values({
        id: "default",
        platformFeePercent: "0",
        maxDiscoveryRadiusKm: 50,
        autoVerifyMinRating: "4.5",
        maintenanceMode: false,
      })
      .onConflictDoNothing();

    // ── Users ──────────────────────────────────────────────────────────────────
    console.log("Ensuring users...");
    const passwordHash = await bcrypt.hash("Demo@1234", 12);

    await ensureUser({
      name: "Admin User",
      email: "admin@demo.com",
      passwordHash,
      role: "ADMIN",
    });

    await ensureUser({
      name: "Demo Buyer",
      email: "buyer@demo.com",
      passwordHash,
      role: "BUYER",
    });

    await ensureUser({
      name: "Grand Hotel Mangalore",
      email: "bulk@demo.com",
      phone: "8012340001",
      passwordHash,
      role: "BULK_BUYER",
    });

    const josephUser = await ensureUser({
      name: "Joseph D'Souza",
      email: "farmer@demo.com",
      phone: "9448200001",
      passwordHash,
      role: "FARMER",
    });

    const mariaUser = await ensureUser({
      name: "Maria Saldanha",
      email: "maria@demo.farmconnect.in",
      phone: "9448200002",
      passwordHash,
      role: "FARMER",
    });

    const antonyUser = await ensureUser({
      name: "Antony Pais",
      email: "antony@demo.farmconnect.in",
      phone: "9448200003",
      passwordHash,
      role: "FARMER",
    });

    const lakshmiUser = await ensureUser({
      name: "Lakshmi Shetty",
      email: "lakshmi@demo.farmconnect.in",
      phone: "9448200004",
      passwordHash,
      role: "FARMER",
    });

    console.log("✓ Users ready");

    // ── Farmer Profiles ────────────────────────────────────────────────────────
    console.log("Ensuring farm profiles...");

    const josephFarm = await ensureFarmer({
      userId: josephUser.id,
      farmName: "Joseph's Farm",
      description:
        "A family-run farm spanning 12 acres in the foothills of Bantwal, specializing in fresh vegetables and tropical fruits using traditional farming methods.",
      address: "Bantwal, Dakshina Kannada, Karnataka",
      latitude: 12.8921,
      longitude: 75.0028,
      rating: "4.8",
      reviewCount: 47,
      coverImage:
        "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&q=80",
      profileImage:
        "https://images.unsplash.com/photo-1595273670150-bd0c3c392e46?w=400&q=80",
      farmingPractices:
        "We use organic-friendly techniques, minimal pesticides, and traditional composting.",
      establishedYear: 2008,
    });

    const mariaFarm = await ensureFarmer({
      userId: mariaUser.id,
      farmName: "Maria's Organic Farm",
      description:
        "Certified organic farm in Moodbidri growing rare leafy greens, heirloom vegetables, and fresh herbs.",
      address: "Moodbidri, Dakshina Kannada, Karnataka",
      latitude: 13.0641,
      longitude: 74.9931,
      rating: "4.9",
      reviewCount: 83,
      coverImage:
        "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1200&q=80",
      profileImage:
        "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=400&q=80",
      farmingPractices:
        "Fully organic. Zero synthetic pesticides. Rainwater harvesting.",
      establishedYear: 2001,
    });

    const antonyFarm = await ensureFarmer({
      userId: antonyUser.id,
      farmName: "Antony's Agro Farm",
      description:
        "A modern mixed-crop farm in Puttur focusing on high-demand vegetables, rice varieties, and seasonal produce.",
      address: "Puttur, Dakshina Kannada, Karnataka",
      latitude: 12.7605,
      longitude: 75.2016,
      rating: "4.6",
      reviewCount: 62,
      coverImage:
        "https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?w=1200&q=80",
      profileImage:
        "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=400&q=80",
      farmingPractices:
        "Integrated pest management, drip irrigation, and seasonal crop rotation.",
      establishedYear: 2009,
    });

    const lakshmiFarm = await ensureFarmer({
      userId: lakshmiUser.id,
      farmName: "Lakshmi Farms",
      description:
        "Specializing in tropical fruits and spices from the fertile lands near Mangalore.",
      address: "Mangalore Rural, Dakshina Kannada, Karnataka",
      latitude: 12.9141,
      longitude: 74.856,
      rating: "4.7",
      reviewCount: 39,
      coverImage:
        "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1200&q=80",
      profileImage:
        "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=400&q=80",
      farmingPractices:
        "Traditional Tulu Nadu farming methods. Natural fertilizers from own cattle.",
      establishedYear: 1995,
    });

    console.log("✓ Farm profiles ready");

    // ── Products ───────────────────────────────────────────────────────────────
    console.log("Ensuring products...");
    const today = new Date().toISOString().split("T")[0];
    const daysAgo = (d: number) =>
      new Date(Date.now() - d * 86400000).toISOString().split("T")[0];

    const catalog = [
      {
        farmerId: josephFarm.id,
        name: "Fresh Tomatoes",
        category: "vegetables",
        description:
          "Vine-ripened tomatoes harvested this morning. Deep red, firm, and full of flavour.",
        price: "35",
        quantity: 120,
        unit: "kg" as const,
        image:
          "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&q=80",
        harvestDate: today,
        status: "AVAILABLE" as const,
      },
      {
        farmerId: josephFarm.id,
        name: "Red Onions",
        category: "vegetables",
        description:
          "Large, pungent red onions grown without artificial inputs. Excellent shelf life.",
        price: "28",
        quantity: 200,
        unit: "kg" as const,
        image:
          "https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=600&q=80",
        harvestDate: daysAgo(2),
        status: "AVAILABLE" as const,
      },
      {
        farmerId: josephFarm.id,
        name: "Country Carrots",
        category: "roots",
        description:
          "Crisp, sweet country carrots freshly pulled from mineral-rich Bantwal soil.",
        price: "28",
        quantity: 75,
        unit: "g" as const,
        image:
          "https://images.unsplash.com/photo-1447175008436-054170c2e979?w=600&q=80",
        harvestDate: today,
        status: "AVAILABLE" as const,
      },
      {
        farmerId: mariaFarm.id,
        name: "Organic Spinach",
        category: "leafy",
        description:
          "Tender, organically grown spinach leaves. Harvested fresh each morning.",
        price: "45",
        quantity: 30,
        unit: "kg" as const,
        image:
          "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=600&q=80",
        harvestDate: today,
        status: "LIMITED" as const,
      },
      {
        farmerId: mariaFarm.id,
        name: "French Beans",
        category: "vegetables",
        description:
          "Fresh, slender French beans. Crisp texture and excellent flavour. Organically grown.",
        price: "60",
        quantity: 25,
        unit: "kg" as const,
        image:
          "https://images.unsplash.com/photo-1567375698348-5d9d5ae99de0?w=600&q=80",
        harvestDate: today,
        status: "AVAILABLE" as const,
      },
      {
        farmerId: mariaFarm.id,
        name: "Green Chillies",
        category: "herbs",
        description:
          "Spicy, aromatic garden-fresh green chillies harvested daily for Coastal Karnataka kitchens.",
        price: "20",
        quantity: 45,
        unit: "g" as const,
        image:
          "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600&q=80",
        harvestDate: today,
        status: "AVAILABLE" as const,
      },
      {
        farmerId: antonyFarm.id,
        name: "Cucumber",
        category: "vegetables",
        description: "Long, crisp cucumbers ideal for salads and cooking.",
        price: "22",
        quantity: 80,
        unit: "kg" as const,
        image:
          "https://images.unsplash.com/photo-1604977042946-1eecc30f269e?w=600&q=80",
        harvestDate: daysAgo(1),
        status: "AVAILABLE" as const,
      },
      {
        farmerId: antonyFarm.id,
        name: "Sona Masoori Rice",
        category: "grains",
        description:
          "Premium quality Sona Masoori rice. Light, aromatic, and perfect for everyday cooking.",
        price: "58",
        quantity: 500,
        unit: "kg" as const,
        image:
          "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80",
        status: "AVAILABLE" as const,
      },
      {
        farmerId: lakshmiFarm.id,
        name: "Alphonso Mangoes",
        category: "fruits",
        description:
          "The king of mangoes! Sweet, pulpy Alphonso mangoes from our 30-year-old trees.",
        price: "180",
        quantity: 60,
        unit: "kg" as const,
        image:
          "https://images.unsplash.com/photo-1553279768-865429fa0078?w=600&q=80",
        harvestDate: today,
        status: "LIMITED" as const,
      },
      {
        farmerId: lakshmiFarm.id,
        name: "Nendran Bananas",
        category: "fruits",
        description:
          "Large, starchy Nendran bananas. Great for cooking or eating ripe.",
        price: "55",
        quantity: 90,
        unit: "dozen" as const,
        image:
          "https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=600&q=80",
        harvestDate: daysAgo(1),
        status: "AVAILABLE" as const,
      },
      {
        farmerId: lakshmiFarm.id,
        name: "Farm Fresh Cow Milk",
        category: "dairy",
        description:
          "Pure A2 cow milk chilled right after morning milking and delivered in glass bottles.",
        price: "60",
        quantity: 40,
        unit: "litre" as const,
        image:
          "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&q=80",
        harvestDate: today,
        status: "AVAILABLE" as const,
      },
      {
        farmerId: mariaFarm.id,
        name: "Raw Wild Forest Honey",
        category: "value-added",
        description:
          "Unfiltered raw forest honey rich in natural enzymes and coastal floral nectar.",
        price: "420",
        quantity: 28,
        unit: "g" as const,
        image: "/images/products/honey.jpg",
        harvestDate: daysAgo(4),
        status: "AVAILABLE" as const,
      },
      {
        farmerId: josephFarm.id,
        name: "Organic Sugarcane Jaggery",
        category: "value-added",
        description:
          "Traditional wood-fired, chemical-free unrefined jaggery blocks made from fresh farm sugarcane.",
        price: "145",
        quantity: 65,
        unit: "kg" as const,
        image: "/images/products/jaggery.jpg",
        harvestDate: daysAgo(5),
        status: "AVAILABLE" as const,
      },
      {
        farmerId: lakshmiFarm.id,
        name: "Pure A2 Bilona Cow Ghee",
        category: "value-added",
        description:
          "Slow-simmered small-batch A2 cow ghee churned from curd using the traditional bilona method.",
        price: "680",
        quantity: 18,
        unit: "litre" as const,
        image: "/images/products/ghee.jpg",
        harvestDate: daysAgo(3),
        status: "LIMITED" as const,
      },
      {
        farmerId: antonyFarm.id,
        name: "Homemade Tender Mango Pickle",
        category: "value-added",
        description:
          "Authentic Coastal Karnataka midi uppinakayi cured in sea salt and roasted spices with no preservatives.",
        price: "195",
        quantity: 35,
        unit: "g" as const,
        image: "/images/products/pickle.jpg",
        harvestDate: daysAgo(7),
        status: "AVAILABLE" as const,
      },
    ];

    let insertedCount = 0;
    for (const item of catalog) {
      const inserted = await ensureProduct(item);
      if (inserted) insertedCount++;
    }

    console.log(`✓ Products ready (${insertedCount} newly added)\n`);
    console.log("✅ Database seeded successfully!");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seed();
