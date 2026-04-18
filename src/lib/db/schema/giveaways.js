import { integer, pgTable, serial, text } from "drizzle-orm/pg-core";
import { users } from "./users";
import { relations } from "drizzle-orm";
import { listings } from "./listings";

export const giveaways = pgTable('giveaways', {
  id: serial('id').primaryKey(),
  agentId: integer('agent_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  giveawayText: text('giveaway_text').notNull().default(''),
});

export const giveawaysRelations = relations(giveaways, ({ one, many }) => ({
  agent: one(users, {
    fields: [giveaways.agentId],
    references: [users.id],
  }),
  listings: many(listings),
}));