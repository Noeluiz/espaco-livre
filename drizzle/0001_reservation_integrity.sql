CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE public.occupancies
  ADD CONSTRAINT occupancies_no_overlap
  EXCLUDE USING gist (
    space_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
  WHERE (released_at IS NULL);
--> statement-breakpoint
CREATE FUNCTION public.set_db_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := statement_timestamp();
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_db_updated_at();
--> statement-breakpoint
CREATE TRIGGER spaces_updated_at BEFORE UPDATE ON public.spaces
  FOR EACH ROW EXECUTE FUNCTION public.set_db_updated_at();
--> statement-breakpoint
CREATE TRIGGER space_images_updated_at BEFORE UPDATE ON public.space_images
  FOR EACH ROW EXECUTE FUNCTION public.set_db_updated_at();
--> statement-breakpoint
CREATE TRIGGER amenities_updated_at BEFORE UPDATE ON public.amenities
  FOR EACH ROW EXECUTE FUNCTION public.set_db_updated_at();
--> statement-breakpoint
CREATE TRIGGER reservations_updated_at BEFORE UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.set_db_updated_at();
--> statement-breakpoint
CREATE TRIGGER occupancies_updated_at BEFORE UPDATE ON public.occupancies
  FOR EACH ROW EXECUTE FUNCTION public.set_db_updated_at();
--> statement-breakpoint
CREATE TRIGGER payments_updated_at BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_db_updated_at();
--> statement-breakpoint
CREATE FUNCTION public.guard_reservation_period() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status <> 'pending' AND
    ROW(OLD.space_id, OLD.starts_at, OLD.ends_at) IS DISTINCT FROM
    ROW(NEW.space_id, NEW.starts_at, NEW.ends_at)
  THEN
    RAISE check_violation USING
      CONSTRAINT = 'reservations_period_immutable',
      MESSAGE = 'O espaço e o período só podem ser editados com a reserva pendente.';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER reservations_guard_period
  BEFORE UPDATE OF space_id, starts_at, ends_at ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.guard_reservation_period();
--> statement-breakpoint
CREATE FUNCTION public.guard_occupancy() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  reservation public.reservations%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.reservation_id IS NULL OR EXISTS (
      SELECT 1 FROM public.reservations
      WHERE id = OLD.reservation_id AND status IN ('confirmed', 'completed')
    ) THEN
      RAISE check_violation USING
        CONSTRAINT = 'occupancies_preserve_source',
        MESSAGE = 'Libere o bloqueio ou cancele a reserva para remover a ocupação ativa.';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.reservation_id IS DISTINCT FROM NEW.reservation_id THEN
    RAISE check_violation USING
      CONSTRAINT = 'occupancies_preserve_source',
      MESSAGE = 'A origem da ocupação não pode ser alterada.';
  END IF;

  IF NEW.reservation_id IS NOT NULL THEN
    SELECT * INTO reservation FROM public.reservations WHERE id = NEW.reservation_id;
    IF FOUND AND (
      reservation.status NOT IN ('confirmed', 'completed') OR
      ROW(reservation.space_id, reservation.starts_at, reservation.ends_at) IS DISTINCT FROM
      ROW(NEW.space_id, NEW.starts_at, NEW.ends_at)
    ) THEN
      RAISE check_violation USING
        CONSTRAINT = 'occupancies_match_reservation',
        MESSAGE = 'A ocupação deve corresponder à reserva confirmada ou concluída.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER occupancies_guard_source
  BEFORE INSERT OR UPDATE OR DELETE ON public.occupancies
  FOR EACH ROW EXECUTE FUNCTION public.guard_occupancy();
--> statement-breakpoint
CREATE FUNCTION public.sync_reservation_status() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending' THEN
      RAISE check_violation USING
        CONSTRAINT = 'reservations_status_transition',
        MESSAGE = 'Toda reserva começa pendente.';
    END IF;
    INSERT INTO public.reservation_status_history (reservation_id, status)
    VALUES (NEW.id, NEW.status);
    RETURN NEW;
  END IF;

  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  IF NOT (
    (OLD.status = 'pending' AND NEW.status IN ('confirmed', 'rejected', 'cancelled'))
    OR (OLD.status = 'confirmed' AND NEW.status IN ('cancelled', 'completed'))
  ) THEN
    RAISE check_violation USING
      CONSTRAINT = 'reservations_status_transition',
      MESSAGE = 'Transição de status inválida.';
  END IF;

  IF NEW.status = 'confirmed' THEN
    INSERT INTO public.occupancies (space_id, reservation_id, starts_at, ends_at)
    VALUES (NEW.space_id, NEW.id, NEW.starts_at, NEW.ends_at);
  ELSIF OLD.status = 'confirmed' AND NEW.status = 'cancelled' THEN
    DELETE FROM public.occupancies WHERE reservation_id = NEW.id;
  END IF;

  INSERT INTO public.reservation_status_history (reservation_id, previous_status, status)
  VALUES (NEW.id, OLD.status, NEW.status);
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER reservations_sync_status
  AFTER INSERT OR UPDATE OF status ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.sync_reservation_status();
--> statement-breakpoint
CREATE FUNCTION public.guard_reservation_history() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE check_violation USING
    CONSTRAINT = 'reservation_status_history_append_only',
    MESSAGE = 'O histórico de status só aceita novos registros.';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER reservation_status_history_append_only
  BEFORE UPDATE OR DELETE ON public.reservation_status_history
  FOR EACH ROW EXECUTE FUNCTION public.guard_reservation_history();
