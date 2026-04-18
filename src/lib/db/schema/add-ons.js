import { pgTable, serial, varchar, text, decimal, boolean, pgEnum, integer } from "drizzle-orm/pg-core"

export const addonTypeEnum = pgEnum("addon_type", ["custom_video_followup", "additional_agent"])

export const addOns = pgTable("add_ons", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  type: addonTypeEnum("type").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),

  // If true (Agent Seat, OH Credit), we charge once and update Subscription limits.
  // If false (Video), it might be a recurring subscription.
  isOneTime: boolean("is_one_time").notNull().default(false), 

  stripeProductId: varchar("stripe_product_id", { length: 255 }),
  stripePriceId: varchar("stripe_price_id", { length: 255 }),

  isActive: boolean("is_active").notNull().default(true),
})
