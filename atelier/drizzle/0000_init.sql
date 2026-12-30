CREATE TABLE "activities" (
	"id" text PRIMARY KEY NOT NULL,
	"language" text NOT NULL,
	"skill" text NOT NULL,
	"type" text NOT NULL,
	"minutes" double precision NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"url" text DEFAULT '' NOT NULL,
	"comprehension" integer,
	"notes" text DEFAULT '' NOT NULL,
	"origin" text NOT NULL,
	"day" text NOT NULL,
	"plan_block_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_calls" (
	"id" text PRIMARY KEY NOT NULL,
	"task" text NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"cost_usd" double precision DEFAULT 0 NOT NULL,
	"status" text NOT NULL,
	"error" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessments" (
	"id" text PRIMARY KEY NOT NULL,
	"language" text NOT NULL,
	"skill" text NOT NULL,
	"basis" text NOT NULL,
	"level" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cards" (
	"id" text PRIMARY KEY NOT NULL,
	"item_id" text NOT NULL,
	"mode" text NOT NULL,
	"due" timestamp with time zone DEFAULT now() NOT NULL,
	"stability" double precision DEFAULT 0 NOT NULL,
	"difficulty" double precision DEFAULT 0 NOT NULL,
	"scheduled_days" integer DEFAULT 0 NOT NULL,
	"learning_steps" integer DEFAULT 0 NOT NULL,
	"reps" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"state" integer DEFAULT 0 NOT NULL,
	"last_review" timestamp with time zone,
	"introduced_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "expression_checks" (
	"id" text PRIMARY KEY NOT NULL,
	"language" text NOT NULL,
	"input" text NOT NULL,
	"intent" text DEFAULT '' NOT NULL,
	"result" jsonb NOT NULL,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lexicon_events" (
	"id" text PRIMARY KEY NOT NULL,
	"item_id" text NOT NULL,
	"kind" text NOT NULL,
	"outcome" text,
	"rating" integer,
	"response" text DEFAULT '' NOT NULL,
	"source_type" text DEFAULT 'review' NOT NULL,
	"source_id" text,
	"duration_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lexicon_items" (
	"id" text PRIMARY KEY NOT NULL,
	"language" text NOT NULL,
	"term" text NOT NULL,
	"term_key" text NOT NULL,
	"kind" text DEFAULT 'word' NOT NULL,
	"definition" text DEFAULT '' NOT NULL,
	"translation" text DEFAULT '' NOT NULL,
	"register" text DEFAULT 'neutral' NOT NULL,
	"examples" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"grammar" text DEFAULT '' NOT NULL,
	"related" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cue" text DEFAULT '' NOT NULL,
	"context_text" text DEFAULT '' NOT NULL,
	"context_source" text DEFAULT '' NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"stage" text DEFAULT 'untested' NOT NULL,
	"archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "login_failures" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "milestones" (
	"id" text PRIMARY KEY NOT NULL,
	"language" text NOT NULL,
	"title" text NOT NULL,
	"day" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "observations" (
	"id" text PRIMARY KEY NOT NULL,
	"language" text NOT NULL,
	"skill" text NOT NULL,
	"category" text NOT NULL,
	"pattern" text NOT NULL,
	"excerpt" text DEFAULT '' NOT NULL,
	"correction" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"interference_from" text,
	"origin" text NOT NULL,
	"difficulty" boolean DEFAULT true NOT NULL,
	"source_type" text NOT NULL,
	"source_id" text,
	"dismissed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"day" text PRIMARY KEY NOT NULL,
	"minutes" integer NOT NULL,
	"blocks" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "samples" (
	"id" text PRIMARY KEY NOT NULL,
	"language" text NOT NULL,
	"medium" text DEFAULT 'writing' NOT NULL,
	"task_key" text NOT NULL,
	"prompt" text NOT NULL,
	"body" text NOT NULL,
	"duration_sec" integer NOT NULL,
	"metrics" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"daily_minutes" integer DEFAULT 60 NOT NULL,
	"new_per_day" integer DEFAULT 10 NOT NULL,
	"timezone" text,
	"priorities" jsonb NOT NULL,
	"preferences" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "texts" (
	"id" text PRIMARY KEY NOT NULL,
	"language" text NOT NULL,
	"title" text NOT NULL,
	"author" text DEFAULT '' NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	"body" text NOT NULL,
	"origin" text DEFAULT 'pasted' NOT NULL,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_item_id_lexicon_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."lexicon_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lexicon_events" ADD CONSTRAINT "lexicon_events_item_id_lexicon_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."lexicon_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_day" ON "activities" USING btree ("day");--> statement-breakpoint
CREATE INDEX "ai_calls_created" ON "ai_calls" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "assessments_language" ON "assessments" USING btree ("language","skill","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "cards_item_mode" ON "cards" USING btree ("item_id","mode");--> statement-breakpoint
CREATE INDEX "cards_due" ON "cards" USING btree ("due");--> statement-breakpoint
CREATE INDEX "events_item" ON "lexicon_events" USING btree ("item_id","created_at");--> statement-breakpoint
CREATE INDEX "events_created" ON "lexicon_events" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "lexicon_language_key" ON "lexicon_items" USING btree ("language","term_key");--> statement-breakpoint
CREATE INDEX "lexicon_stage" ON "lexicon_items" USING btree ("language","stage");--> statement-breakpoint
CREATE INDEX "observations_language" ON "observations" USING btree ("language","created_at");--> statement-breakpoint
CREATE INDEX "samples_task" ON "samples" USING btree ("language","task_key","created_at");