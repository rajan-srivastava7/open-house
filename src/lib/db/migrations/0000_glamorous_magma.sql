CREATE TYPE "public"."user_role" AS ENUM('admin', 'agent');--> statement-breakpoint
CREATE TYPE "public"."billing_cycle" AS ENUM('one_time', 'monthly', 'yearly');--> statement-breakpoint
CREATE TYPE "public"."plan_type" AS ENUM('lite', 'pro_monthly', 'pro_yearly', 'team');--> statement-breakpoint
CREATE TYPE "public"."subscription_status" AS ENUM('active', 'inactive', 'cancelled', 'past_due', 'lifetime');--> statement-breakpoint
CREATE TYPE "public"."addon_type" AS ENUM('custom_video_followup', 'additional_agent');--> statement-breakpoint
CREATE TYPE "public"."listing_status" AS ENUM('for-sale', 'open-house', 'sold');--> statement-breakpoint
CREATE TYPE "public"."open_house_status" AS ENUM('inactive', 'active', 'closed');--> statement-breakpoint
CREATE TYPE "public"."question_type" AS ENUM('default', 'custom');--> statement-breakpoint
CREATE TYPE "public"."video_status" AS ENUM('active', 'hero');--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"password" text,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100),
	"phone" varchar(20),
	"role" "user_role" DEFAULT 'agent' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"email_verified_at" timestamp,
	"parent_user_id" integer,
	"is_team_owner" boolean DEFAULT false NOT NULL,
	"subscription_id" integer,
	"stripe_customer_id" varchar(255),
	"brokerage" text,
	"headshot_s3_key" text,
	"logo_s3_key" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"type" "plan_type" NOT NULL,
	"description" text,
	"price" numeric(10, 2) NOT NULL,
	"billing_cycle" "billing_cycle" NOT NULL,
	"has_unlimited_open_houses" boolean DEFAULT false NOT NULL,
	"has_follow_up_emails" boolean DEFAULT false NOT NULL,
	"has_follow_up_texts" boolean DEFAULT false NOT NULL,
	"has_team_access" boolean DEFAULT false NOT NULL,
	"credits_included" integer DEFAULT 0 NOT NULL,
	"max_agents_included" integer DEFAULT 0 NOT NULL,
	"stripe_product_id" varchar(255),
	"stripe_price_id" varchar(255),
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"plan_id" integer NOT NULL,
	"status" "subscription_status" DEFAULT 'active' NOT NULL,
	"stripe_subscription_id" varchar(255),
	"open_house_credits" integer DEFAULT 0 NOT NULL,
	"max_agents_allowed" integer DEFAULT 0 NOT NULL,
	"is_video_addon_enabled" boolean DEFAULT false NOT NULL,
	"current_period_start" timestamp,
	"current_period_end" timestamp,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "add_ons" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"type" "addon_type" NOT NULL,
	"description" text,
	"price" numeric(10, 2) NOT NULL,
	"is_one_time" boolean DEFAULT false NOT NULL,
	"stripe_product_id" varchar(255),
	"stripe_price_id" varchar(255),
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_add_ons" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"add_on_id" integer NOT NULL,
	"stripe_id" varchar(255),
	"is_active" boolean DEFAULT true NOT NULL,
	"current_period_end" timestamp,
	"cancel_at_period_end" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" serial PRIMARY KEY NOT NULL,
	"address" text NOT NULL,
	"price" integer NOT NULL,
	"square_ft" integer NOT NULL,
	"bedrooms" integer NOT NULL,
	"baths" integer NOT NULL,
	"mls" text NOT NULL,
	"year_built" integer NOT NULL,
	"description" text NOT NULL,
	"video_url" text,
	"qr_code_url" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"agent_id" integer,
	"latitude" double precision,
	"longitude" double precision,
	"status" "listing_status" DEFAULT 'for-sale' NOT NULL,
	"open_house_start_time" timestamp,
	"open_house_end_time" timestamp,
	"open_house_status" "open_house_status",
	"preferred_lender_id" integer,
	"views" integer DEFAULT 0 NOT NULL,
	"enable_email_follow_up" boolean DEFAULT false,
	"enable_text_follow_up" boolean DEFAULT false,
	"selected_giveaway_id" integer,
	CONSTRAINT "listings_mls_unique" UNIQUE("mls")
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"question_text" text NOT NULL,
	"type" "question_type" DEFAULT 'custom' NOT NULL,
	"agent_id" integer
);
--> statement-breakpoint
CREATE TABLE "giveaways" (
	"id" serial PRIMARY KEY NOT NULL,
	"agent_id" integer NOT NULL,
	"giveaway_text" text DEFAULT '' NOT NULL,
	CONSTRAINT "giveaways_agent_id_unique" UNIQUE("agent_id")
);
--> statement-breakpoint
CREATE TABLE "lenders" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"image_s3_key" text,
	"agent_id" integer NOT NULL,
	"pre_approval_link" text NOT NULL,
	"preferred" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "agent_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"agent_id" integer NOT NULL,
	"enable_questions" boolean DEFAULT true,
	"enable_giveaway" boolean DEFAULT true,
	"enable_email_follow_up" boolean DEFAULT false,
	"enable_email_pending" boolean DEFAULT false,
	"enable_email_price_drop" boolean DEFAULT false,
	"enable_email_sold" boolean DEFAULT false,
	"enable_email_custom" boolean DEFAULT false,
	"signature_s3_key" text,
	"lender_signature_s3_key" text,
	CONSTRAINT "agent_settings_agent_id_unique" UNIQUE("agent_id")
);
--> statement-breakpoint
CREATE TABLE "agent_question_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"agent_id" integer NOT NULL,
	"question_id" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "agent_question_unique_idx" UNIQUE("agent_id","question_id")
);
--> statement-breakpoint
CREATE TABLE "open_house_leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"listing_id" integer NOT NULL,
	"guest_name" text NOT NULL,
	"guest_email" text NOT NULL,
	"guest_phone" text NOT NULL,
	"has_agent" boolean DEFAULT false NOT NULL,
	"email_sequence_index" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "open_house_questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"listing_id" integer NOT NULL,
	"question_id" integer NOT NULL,
	CONSTRAINT "listing_question_unique_idx" UNIQUE("listing_id","question_id")
);
--> statement-breakpoint
CREATE TABLE "agent_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"agent_id" integer NOT NULL,
	"note_text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "lead_answers" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"open_house_question_id" integer NOT NULL,
	"answer" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listing_images" (
	"id" serial PRIMARY KEY NOT NULL,
	"listing_id" integer NOT NULL,
	"s3_key" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "agent_videos" (
	"id" serial PRIMARY KEY NOT NULL,
	"agent_id" integer NOT NULL,
	"s3_key" text NOT NULL,
	"status" "video_status" DEFAULT 'active' NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_subscription_id_user_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."user_subscriptions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_add_ons" ADD CONSTRAINT "user_add_ons_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_add_ons" ADD CONSTRAINT "user_add_ons_add_on_id_add_ons_id_fk" FOREIGN KEY ("add_on_id") REFERENCES "public"."add_ons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_preferred_lender_id_lenders_id_fk" FOREIGN KEY ("preferred_lender_id") REFERENCES "public"."lenders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_selected_giveaway_id_giveaways_id_fk" FOREIGN KEY ("selected_giveaway_id") REFERENCES "public"."giveaways"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "giveaways" ADD CONSTRAINT "giveaways_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lenders" ADD CONSTRAINT "lenders_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_settings" ADD CONSTRAINT "agent_settings_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_question_preferences" ADD CONSTRAINT "agent_question_preferences_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_question_preferences" ADD CONSTRAINT "agent_question_preferences_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_house_leads" ADD CONSTRAINT "open_house_leads_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_house_questions" ADD CONSTRAINT "open_house_questions_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_house_questions" ADD CONSTRAINT "open_house_questions_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_notes" ADD CONSTRAINT "agent_notes_lead_id_open_house_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."open_house_leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_notes" ADD CONSTRAINT "agent_notes_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_answers" ADD CONSTRAINT "lead_answers_lead_id_open_house_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."open_house_leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_answers" ADD CONSTRAINT "lead_answers_open_house_question_id_open_house_questions_id_fk" FOREIGN KEY ("open_house_question_id") REFERENCES "public"."open_house_questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_images" ADD CONSTRAINT "listing_images_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_videos" ADD CONSTRAINT "agent_videos_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;