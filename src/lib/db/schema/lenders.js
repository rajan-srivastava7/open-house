import { pgTable, serial, text, integer, timestamp, boolean } from 'drizzle-orm/pg-core';
import { users } from './users';
import { relations } from 'drizzle-orm';
import { listings } from './listings';

export const lenders = pgTable('lenders', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  imageS3Key: text('image_s3_key'),
  agentId: integer('agent_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  preApprovalLink: text('pre_approval_link').notNull(),
  preferred: boolean('preferred').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const lendersRelations = relations(lenders, ({ many, one }) => ({
  listings: many(listings),
  agent: one(users, {
    fields: [lenders.agentId],
    references: [users.id],
  }),
}));