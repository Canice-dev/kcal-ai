CREATE TABLE "users" (
	"clerk_user_id" text PRIMARY KEY,
	"email" text,
	"name" text,
	"image_url" text,
	"clerk_created_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
