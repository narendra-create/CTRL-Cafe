CREATE POLICY "allow_read_seat_updates_realtime"
ON "realtime"."messages"
FOR SELECT
TO authenticated -- ("TO anon, authenticated" if i ever allow logged-out listeners)
USING (
  (SELECT realtime.topic()) = 'ctrl-cafe-seats-live'
  AND realtime.messages.extension = 'broadcast'
);