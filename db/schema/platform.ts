import {
  pgTable,
  text,
  timestamp,
  boolean,
  numeric,
  integer,
  pgEnum,
  varchar,
  index,
} from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";
import { users } from "./users";
import { farmers } from "./farmers";
import { orders } from "./orders";

export const disputeTypeEnum = pgEnum("dispute_type", [
  "QUALITY_ISSUE",
  "DELIVERY_DELAY",
  "INCORRECT_QUANTITY",
  "OTHER",
]);

export const disputeStatusEnum = pgEnum("dispute_status", [
  "OPEN",
  "UNDER_REVIEW",
  "RESOLVED",
]);

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    message: text("message").notNull(),
    status: varchar("status", { length: 32 }).notNull().default("NEW"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    createdAtIdx: index("contact_messages_created_at_idx").on(table.createdAt),
  })
);

export const disputeReports = pgTable(
  "dispute_reports",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    farmerId: text("farmer_id")
      .notNull()
      .references(() => farmers.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    type: disputeTypeEnum("type").notNull().default("OTHER"),
    details: text("details").notNull(),
    status: disputeStatusEnum("status").notNull().default("OPEN"),
    resolutionNote: text("resolution_note"),
    resolvedAt: timestamp("resolved_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    reporterIdIdx: index("dispute_reports_reporter_id_idx").on(table.reporterId),
    farmerIdIdx: index("dispute_reports_farmer_id_idx").on(table.farmerId),
    statusIdx: index("dispute_reports_status_idx").on(table.status),
  })
);

export const platformSettings = pgTable("platform_settings", {
  id: text("id").primaryKey().default("default"),
  platformFeePercent: numeric("platform_fee_percent", { precision: 5, scale: 2 })
    .notNull()
    .default("0"),
  maxDiscoveryRadiusKm: integer("max_discovery_radius_km").notNull().default(50),
  autoVerifyMinRating: numeric("auto_verify_min_rating", { precision: 3, scale: 2 })
    .notNull()
    .default("4.5"),
  maintenanceMode: boolean("maintenance_mode").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type ContactMessageSelect = typeof contactMessages.$inferSelect;
export type DisputeReportSelect = typeof disputeReports.$inferSelect;
export type PlatformSettingsSelect = typeof platformSettings.$inferSelect;
