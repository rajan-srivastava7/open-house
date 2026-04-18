import { boolean, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { listings } from "./listings";
import { relations } from "drizzle-orm";
import { leadAnswers } from "./leads-answers";
import { agentNotes } from "./agent-notes";

export const leads = pgTable('open_house_leads', {
    id: serial('id').primaryKey(),
    listingId: integer('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
    guestName: text('guest_name').notNull(),
    guestEmail: text('guest_email').notNull(),
    guestPhone: text('guest_phone').notNull(),
    hasAgent: boolean('has_agent').default(false).notNull(),
    emailSequenceIndex: integer('email_sequence_index').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const leadsRelations = relations(leads, ({ one, many }) => ({
  listing: one(listings, {
    fields: [leads.listingId],
    references: [listings.id],
  }),

  answers: many(leadAnswers),
  notes: many(agentNotes),
}));
