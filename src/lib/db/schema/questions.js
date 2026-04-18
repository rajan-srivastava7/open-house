import { pgTable, serial, text, integer, timestamp, pgEnum, boolean, unique } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import { users } from './users';
import { openHouseQuestions } from './open-house-questions';
import { agentQuestionPreferences } from './agent-question-preferences';

export const questionTypeEnum = pgEnum('question_type', ['default', 'custom']);

export const questions = pgTable('questions', {
  id: serial('id').primaryKey(),
  questionText: text('question_text').notNull(),
  type: questionTypeEnum('type').default('custom').notNull(),
  agentId: integer('agent_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const questionsRelations = relations(questions, ({ one, many }) => ({
  agent: one(users, {
    fields: [questions.agentId],
    references: [users.id],
  }),
  openHouseLinks: many(openHouseQuestions),
  agentPreferences: many(agentQuestionPreferences),
}));