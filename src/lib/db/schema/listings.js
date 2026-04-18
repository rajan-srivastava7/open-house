import { pgTable, serial, text, integer, timestamp, pgEnum, boolean, doublePrecision } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import { users } from './users';
import { lenders } from './lenders';
import { giveaways } from './giveaways';
import { listingImages } from './listing-images';
import { leads } from './leads';
import { openHouseQuestions } from './open-house-questions';

export const listingStatusEnum = pgEnum('listing_status', ['for-sale', 'open-house', 'sold']);
export const openHouseStatusEnum = pgEnum('open_house_status', ['inactive', 'active', 'closed']);

export const listings = pgTable('listings', {
  id: serial('id').primaryKey(),
  address: text('address').notNull(),
  price: integer('price').notNull(),
  squareFt: integer('square_ft').notNull(),
  bedrooms: integer('bedrooms').notNull(),
  baths: integer('baths').notNull(),
  mls: text('mls').notNull().unique(),
  yearBuilt: integer('year_built').notNull(),
  description: text('description').notNull(),
  
  videoUrl: text('video_url'),
  qrCodeUrl: text('qr_code_url'),    

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  agentId: integer('agent_id').references(() => users.id, { onDelete: 'cascade' }),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),

  status: listingStatusEnum('status').default('for-sale').notNull(),
  openHouseStartTime: timestamp('open_house_start_time'),
  openHouseEndTime: timestamp('open_house_end_time'),   
  openHouseStatus: openHouseStatusEnum('open_house_status'),
  preferredLenderId: integer('preferred_lender_id').references(() => lenders.id, { onDelete: 'set null' }),
  views: integer('views').default(0).notNull(), 
  enableEmailFollowUp: boolean('enable_email_follow_up').default(false),
  enableTextFollowUp: boolean('enable_text_follow_up').default(false),

  selectedGiveawayId: integer('selected_giveaway_id').references(() => giveaways.id, { onDelete: 'set null' }),});


  export const listingsRelations = relations(listings, ({ one, many }) => ({
    agent: one(users, {
      fields: [listings.agentId],
      references: [users.id],
    }),
  
    preferredLender: one(lenders, {
      fields: [listings.preferredLenderId],
      references: [lenders.id],
    }),
  
    giveaway: one(giveaways, {
      fields: [listings.selectedGiveawayId],
      references: [giveaways.id],
    }),
  
    images: many(listingImages),
    leads: many(leads),
    openHouseQuestions: many(openHouseQuestions),
  }));