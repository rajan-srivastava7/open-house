import { pgTable, integer, serial, unique } from "drizzle-orm/pg-core";
import { listings } from "./listings";
import { questions } from "./questions";
import { leadAnswers } from "./leads-answers";
import { relations } from "drizzle-orm";

export const openHouseQuestions = pgTable('open_house_questions', {
  id: serial('id').primaryKey(),
  listingId: integer('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  
}, (table) => {
  return {
    listingQuestionUnique: unique('listing_question_unique_idx').on(table.listingId, table.questionId),
  };
});

export const openHouseQuestionsRelations = relations(openHouseQuestions,({ one, many }) => ({
    listing: one(listings, {
      fields: [openHouseQuestions.listingId],
      references: [listings.id],
    }),

    question: one(questions, {
      fields: [openHouseQuestions.questionId],
      references: [questions.id],
    }),

    answers: many(leadAnswers),
  })
);
