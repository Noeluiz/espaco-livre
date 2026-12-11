ALTER TABLE "reservations" ADD COLUMN "guest_count" integer;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "event_type" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "daily_price_cents" integer;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "booked_days" integer;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "submission_key" uuid;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "submission_digest" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_submission_key_unique" UNIQUE("submission_key");--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_guest_count_positive" CHECK ("reservations"."guest_count" > 0);--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_quote_valid" CHECK (
      ("reservations"."booked_days" is null and "reservations"."daily_price_cents" is null) or
      ("reservations"."booked_days" is not null and "reservations"."daily_price_cents" is not null and
      "reservations"."booked_days" between 1 and 30 and "reservations"."daily_price_cents" >= 0 and
      "reservations"."booked_days"::bigint * "reservations"."daily_price_cents" = "reservations"."price_cents")
    );--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_submission_pair" CHECK (("reservations"."submission_key" is null) = ("reservations"."submission_digest" is null));