import { boolean, integer, pgTable, serial } from "drizzle-orm/pg-core";
import { leads } from "./leads";
import { openHouseQuestions } from "./open-house-questions";
import { relations } from "drizzle-orm";


export const leadAnswers = pgTable('lead_answers', {
    id: serial('id').primaryKey(),
    leadId: integer('lead_id').notNull().references(() => leads.id, { onDelete: 'cascade' }),
    openHouseQuestionId: integer('open_house_question_id').notNull().references(() => openHouseQuestions.id, { onDelete: 'cascade' }),    
    answer: boolean('answer').notNull(),
});


export const leadAnswersRelations = relations(leadAnswers, ({ one }) => ({
  lead: one(leads, {
    fields: [leadAnswers.leadId],
    references: [leads.id],
  }),

  openHouseQuestion: one(openHouseQuestions, {
    fields: [leadAnswers.openHouseQuestionId],
    references: [openHouseQuestions.id],
  }),
}));