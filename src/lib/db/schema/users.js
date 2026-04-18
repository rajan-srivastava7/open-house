import { relations } from "drizzle-orm";
import { pgTable, serial, varchar, text, timestamp, boolean, pgEnum, integer } from "drizzle-orm/pg-core"
import { listings } from "./listings";
import { questions } from "./questions";
import { giveaways } from "./giveaways";
import { agentSettings } from "./agent-settings";
import { agentQuestionPreferences } from "./agent-question-preferences";
import { agentNotes } from "./agent-notes";
import { userSubscriptions } from "./user-subscriptions";
import { agentVideos } from "./agent-videos";
import { lenders } from "./lenders";
import { userAddOns } from "./user-add-ons";

export const userRoleEnum = pgEnum("user_role", ["admin", "agent"])

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: text("password"),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }),
  phone: varchar("phone", { length: 20 }),
  role: userRoleEnum("role").notNull().default("agent"),
  isActive: boolean("is_active").notNull().default(true),
  emailVerified: boolean("email_verified").notNull().default(false),
  emailVerifiedAt: timestamp("email_verified_at"),

  parentUserId: integer("parent_user_id"),
  isTeamOwner: boolean("is_team_owner").notNull().default(false),

  subscriptionId: integer("subscription_id").references(() => userSubscriptions.id, { onDelete: "set null" }),

  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),

  brokerage: text('brokerage'),
  headshotS3Key: text('headshot_s3_key'),
  logoS3Key: text('logo_s3_key'),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

export const usersRelations = relations(users, ({ one, many }) => ({
  listings: many(listings),
  questions: many(questions),
  giveaways: one(giveaways),
  agentSettings: one(agentSettings),
  agentQuestionPreferences: many(agentQuestionPreferences),
  agentNotes: many(agentNotes),
  videos: many(agentVideos),
  lenders: many(lenders),
  addons: many(userAddOns),

  subscription: one(userSubscriptions, {
    fields: [users.subscriptionId],
    references: [userSubscriptions.id],
  }),

  parentUser: one(users, {
    fields: [users.parentUserId],
    references: [users.id],
  }),
}));