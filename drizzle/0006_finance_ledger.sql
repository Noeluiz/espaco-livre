ALTER TABLE "payments" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "recorded_by" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "reversed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "reversed_by" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "reversal_reason" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "reversal_key" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_recorded_by_users_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_reversed_by_users_id_fk" FOREIGN KEY ("reversed_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_reversal_key_unique" UNIQUE("reversal_key");--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_reversal_complete" CHECK (
      ("payments"."reversed_at" is null and "payments"."reversed_by" is null and "payments"."reversal_reason" is null and "payments"."reversal_key" is null)
      or ("payments"."reversed_at" is not null and "payments"."reversed_by" is not null and "payments"."reversal_reason" is not null and
          nullif(btrim("payments"."reversal_reason"), '') is not null and "payments"."reversal_key" is not null)
    );--> statement-breakpoint
CREATE FUNCTION public.check_payment_balance() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  agreed integer;
  received bigint;
BEGIN
  IF NEW.reversed_at IS NOT NULL THEN
    RAISE EXCEPTION USING ERRCODE = '23514',
      CONSTRAINT = 'payments_audit_transition',
      MESSAGE = 'Um recebimento deve ser lançado antes de ser estornado.';
  END IF;
  SELECT price_cents INTO agreed FROM public.reservations
    WHERE id = NEW.reservation_id FOR NO KEY UPDATE;
  IF FOUND THEN
    SELECT coalesce(sum(amount_cents), 0) INTO received FROM public.payments
      WHERE reservation_id = NEW.reservation_id AND reversed_at IS NULL;
    IF received > agreed THEN
      RAISE EXCEPTION USING ERRCODE = '23514',
        CONSTRAINT = 'payments_balance_limit',
        MESSAGE = 'O recebimento excede o saldo da reserva.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER payments_limit_balance
  AFTER INSERT ON public.payments FOR EACH ROW
  EXECUTE FUNCTION public.check_payment_balance();
--> statement-breakpoint
CREATE FUNCTION public.guard_payment_audit() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION USING ERRCODE = '23514',
      CONSTRAINT = 'payments_audit_transition',
      MESSAGE = 'Os lançamentos financeiros precisam permanecer no histórico.';
  END IF;
  IF ROW(OLD.id, OLD.reservation_id, OLD.amount_cents, OLD.method, OLD.paid_at, OLD.reference,
         OLD.notes, OLD.recorded_by, OLD.created_at)
     IS DISTINCT FROM ROW(NEW.id, NEW.reservation_id, NEW.amount_cents, NEW.method, NEW.paid_at, NEW.reference,
         NEW.notes, NEW.recorded_by, NEW.created_at)
     OR OLD.reversed_at IS NOT NULL OR NEW.reversed_at IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '23514',
      CONSTRAINT = 'payments_audit_transition',
      MESSAGE = 'Os dados originais e o estorno são preservados.';
  END IF;
  PERFORM 1 FROM public.reservations
    WHERE id = OLD.reservation_id FOR NO KEY UPDATE;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER payments_guard_audit BEFORE UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.guard_payment_audit();
