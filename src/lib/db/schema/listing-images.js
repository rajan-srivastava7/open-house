import { pgTable, serial, text, integer, timestamp } from 'drizzle-orm/pg-core';
import { listings } from './listings';
import { relations } from 'drizzle-orm';

export const listingImages = pgTable('listing_images', {
  id: serial('id').primaryKey(),
  listingId: integer('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
  s3Key: text('s3_key').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const listingImagesRelations = relations(listingImages, ({ one }) => ({
  listing: one(listings, {
    fields: [listingImages.listingId],
    references: [listings.id],
  }),
}));