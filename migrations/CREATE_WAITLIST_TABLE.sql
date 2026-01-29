-- CREATE_WAITLIST_TABLE.sql
-- Create table for storing waitlist subscribers for email onboarding flows

CREATE TABLE IF NOT EXISTS public.waitlist_subscribers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    name text,
    source text,
    status text NOT NULL DEFAULT 'PENDING', -- PENDING, CONFIRMED, INVITED, CONVERTED
    metadata jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Updated-at trigger
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_proc
        WHERE proname = 'set_current_timestamp_updated_at_waitlist_subscribers'
    ) THEN
        CREATE OR REPLACE FUNCTION public.set_current_timestamp_updated_at_waitlist_subscribers()
        RETURNS trigger AS $$
        BEGIN
            NEW."updated_at" = now();
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    END IF;
END;
$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'set_public_waitlist_subscribers_updated_at'
    ) THEN
        CREATE TRIGGER set_public_waitlist_subscribers_updated_at
        BEFORE UPDATE ON public.waitlist_subscribers
        FOR EACH ROW
        EXECUTE FUNCTION public.set_current_timestamp_updated_at_waitlist_subscribers();
    END IF;
END;
$$;

