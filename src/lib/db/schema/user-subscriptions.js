import { pgTable, serial, integer, timestamp, boolean, decimal, pgEnum, varchar } from "drizzle-orm/pg-core"
import { users } from "./users.js"
import { plans } from "./plans.js"
import { relations } from "drizzle-orm"

export const subscriptionStatusEnum = pgEnum("subscription_status", ["active", "inactive", "cancelled", "past_due", "lifetime"]); // Added 'lifetime' for Lite plan

export const userSubscriptions = pgTable("user_subscriptions", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id").notNull().references(() => plans.id),

  status: subscriptionStatusEnum("status").notNull().default("active"),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  openHouseCredits: integer("open_house_credits").notNull().default(0),
  maxAgentsAllowed: integer("max_agents_allowed").notNull().default(0),
  isVideoAddonEnabled: boolean("is_video_addon_enabled").notNull().default(false),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"), 
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})


export const userSubscriptionsRelations = relations(userSubscriptions, ({ one, many }) => ({
  plan: one(plans, {
    fields: [userSubscriptions.planId],
    references: [plans.id],
  }),
}));
