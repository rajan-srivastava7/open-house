import { pgTable, serial, integer, timestamp, boolean, text, varchar, decimal } from "drizzle-orm/pg-core"
import { users } from "./users.js"
import { addOns } from "./add-ons.js"
import { relations } from "drizzle-orm";

export const userAddOns = pgTable("user_add_ons", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  addOnId: integer("add_on_id").notNull().references(() => addOns.id),

// Stripe reference
  stripeId: varchar("stripe_id", { length: 255 }), // Subscription ID or Payment Intent ID

  isActive: boolean("is_active").notNull().default(true),
  
  // Important for the Video Add-on (Yearly)
  currentPeriodEnd: timestamp("current_period_end"), 
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),

  createdAt: timestamp("created_at").notNull().defaultNow(),
})

  export const addonsRelations = relations(userAddOns, ({ one }) => ({
    agent: one(users, {
      fields: [userAddOns.userId],
      references: [users.id],
    }),
  
  }));