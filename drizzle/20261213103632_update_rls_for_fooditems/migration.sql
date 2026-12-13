CREATE POLICY "only_admins_can_update_fooditems" ON "food_items" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (
            EXISTS (
                SELECT 1 FROM profiles
                WHERE id = (select auth.uid())
                AND account_type = 'admin'
            )) WITH CHECK (
            EXISTS (
               SELECT 1 FROM profiles
               WHERE id = (select auth.uid())
               AND account_type = 'admin'
            ));