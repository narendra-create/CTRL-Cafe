-- 1. Partial composite index for finding expired bookings
create index IF not exists bookings_status_hold_expires_idx on public.bookings (booking_status, hold_expires_at)
where
  booking_status in ('hold', 'pending');

-- 2. Cleanup function (handles holds, pending grace window, nulls and row locking)
create or replace function public.cleanup_expired_bookings () RETURNS void LANGUAGE plpgsql SECURITY DEFINER
set
  search_path = '' as $$
DECLARE
  v_hold_ids uuid[];
  v_pending_ids uuid[];
BEGIN
  -- Expired HOLD bookings: safe to delete completely
  -- Lock selected bookings and skip rows being processed by other transactions
  SELECT array_agg(locked.id) INTO v_hold_ids
  FROM (
    SELECT b.id
    FROM public.bookings AS b
    WHERE b.booking_status = 'hold'
      AND (
        b.hold_expires_at < now()
        OR (b.hold_expires_at IS NULL AND b.created_at < now() - interval '10 minutes')
      )
    FOR UPDATE OF b SKIP LOCKED
  ) AS locked;

  IF v_hold_ids IS NOT NULL THEN
    DELETE FROM public.booking_stations WHERE booking_id = ANY(v_hold_ids);
    DELETE FROM public.booking_items WHERE booking_id = ANY(v_hold_ids);
    DELETE FROM public.bookings WHERE id = ANY(v_hold_ids);
  END IF;

  -- Expired PENDING bookings: 10-min grace buffer after hold_expires_at,
  -- free the stations and mark cancelled (preserves razorpay_order_id & items)
  -- Lock selected bookings and skip rows being processed by other transactions
  SELECT array_agg(locked.id) INTO v_pending_ids
  FROM (
    SELECT b.id
    FROM public.bookings AS b
    WHERE b.booking_status = 'pending'
      AND (
        b.hold_expires_at < now() - interval '10 minutes'
        OR (b.hold_expires_at IS NULL AND b.created_at < now() - interval '15 minutes')
      )
    FOR UPDATE OF b SKIP LOCKED
  ) AS locked;

  IF v_pending_ids IS NOT NULL THEN
    DELETE FROM public.booking_stations WHERE booking_id = ANY(v_pending_ids);
    UPDATE public.bookings
    SET booking_status = 'cancelled',
        cancelled_at = now(),
        updated_at = now()
    WHERE id = ANY(v_pending_ids)
      AND booking_status = 'pending';
  END IF;
END;
$$;

-- 3. Schedule every 10 minutes
select
  cron.schedule (
    'cleanup-expired-bookings',
    '*/10 * * * *',
    $$SELECT public.cleanup_expired_bookings();$$
  );