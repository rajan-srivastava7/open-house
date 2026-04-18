import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { leads } from "./leads";
import { users } from "./users";
import { relations } from "drizzle-orm";

export const agentNotes = pgTable('agent_notes', {
  id: serial('id').primaryKey(),
  leadId: integer('lead_id').notNull().references(() => leads.id, { onDelete: 'cascade' }),
  agentId: integer('agent_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  noteText: text('note_text').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});


export const agentNotesRelations = relations(agentNotes, ({ one }) => ({
  lead: one(leads, {
    fields: [agentNotes.leadId],
    references: [leads.id],
  }),

  agent: one(users, {
    fields: [agentNotes.agentId],
    references: [users.id],
  }),
}));