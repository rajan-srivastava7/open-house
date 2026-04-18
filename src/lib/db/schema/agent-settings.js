import { pgTable, serial, integer, boolean, text } from 'drizzle-orm/pg-core';
import { users } from './users';
import { relations } from 'drizzle-orm';

export const agentSettings = pgTable('agent_settings', {
  id: serial('id').primaryKey(),
  agentId: integer('agent_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  enableQuestions: boolean('enable_questions').default(true),
  enableGiveaway: boolean('enable_giveaway').default(true),
  enableEmailFollowUp: boolean('enable_email_follow_up').default(false),
  enableEmailPending: boolean('enable_email_pending').default(false),
  enableEmailPriceDrop: boolean('enable_email_price_drop').default(false),
  enableEmailSold: boolean('enable_email_sold').default(false),
  enableEmailCustom: boolean('enable_email_custom').default(false),

  signatureS3Key: text('signature_s3_key'),
  lenderSignatureS3Key: text('lender_signature_s3_key'),
});

export const agentSettingsRelations = relations(agentSettings, ({ one }) => ({
  agent: one(users, {
    fields: [agentSettings.agentId],
    references: [users.id],
  }),
}));