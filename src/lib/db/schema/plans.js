import { relations } from "drizzle-orm";
import { pgTable, serial, varchar, text, decimal, integer, boolean, pgEnum } from "drizzle-orm/pg-core"
import { userSubscriptions } from "./user-subscriptions";

export const planTypeEnum = pgEnum("plan_type", ["lite", "pro_monthly", "pro_yearly", "team"])

export const billingCycleEnum = pgEnum("billing_cycle", ["one_time", "monthly", "yearly"])

export const plans = pgTable("plans", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  type: planTypeEnum("type").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  billingCycle: billingCycleEnum("billing_cycle").notNull(),

  hasUnlimitedOpenHouses: boolean("has_unlimited_open_houses").notNull().default(false),
  hasFollowUpEmails: boolean("has_follow_up_emails").notNull().default(false),
  hasFollowUpTexts: boolean("has_follow_up_texts").notNull().default(false),
  hasTeamAccess: boolean("has_team_access").notNull().default(false),
  creditsIncluded: integer("credits_included").notNull().default(0), 
  maxAgentsIncluded: integer("max_agents_included").notNull().default(0), 
  stripeProductId: varchar("stripe_product_id", { length: 255 }),
  stripePriceId: varchar("stripe_price_id", { length: 255 }), 

  isActive: boolean("is_active").notNull().default(true), 
})

export const plansRelations = relations(plans, ({ many }) => ({
  subscriptions: many(userSubscriptions),
}));
