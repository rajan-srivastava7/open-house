import { pgTable, serial, text, integer, timestamp, pgEnum, boolean } from 'drizzle-orm/pg-core';
import { users } from './users';
import { relations } from 'drizzle-orm';

export const videoStatusEnum = pgEnum('video_status', ['active', 'hero']);

export const agentVideos = pgTable('agent_videos', {
  id: serial('id').primaryKey(),
  agentId: integer('agent_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  s3Key: text('s3_key').notNull(), 
  status: videoStatusEnum('status').default('active').notNull(), 
  title: text('title').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const agentVideosRelations = relations(agentVideos, ({ one }) => ({
  agent: one(users, {
    fields: [agentVideos.agentId],
    references: [users.id],
  }),
}));