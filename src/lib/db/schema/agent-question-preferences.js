import { pgTable, serial, text, integer, timestamp, pgEnum, boolean, unique } from 'drizzle-orm/pg-core';
import { questions } from './questions.js';
import { users } from './users.js';
import { relations } from 'drizzle-orm';

export const agentQuestionPreferences = pgTable('agent_question_preferences', {
  id: serial('id').primaryKey(),
  agentId: integer('agent_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  isActive: boolean('is_active').default(true).notNull(),
}, (table) => {
  return {
    agentQuestionUnique: unique('agent_question_unique_idx').on(table.agentId, table.questionId),
  };
});

export const agentQuestionPreferencesRelations = relations(agentQuestionPreferences, ({ one }) => ({
    agent: one(users, {
      fields: [agentQuestionPreferences.agentId],
      references: [users.id],
    }),

    question: one(questions, {
      fields: [agentQuestionPreferences.questionId],
      references: [questions.id],
    }),
  })
);