-- Forward migration: allow only authenticated superadmins to read every student announcement.
-- Public readers remain governed by "Public Read Validated Student Announcements".
ALTER TABLE public.student_announcements ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.student_announcements TO authenticated;

DROP POLICY IF EXISTS "SuperAdmin Read Student Announcements" ON public.student_announcements;
CREATE POLICY "SuperAdmin Read Student Announcements"
    ON public.student_announcements
    FOR SELECT
    TO authenticated
    USING (
        auth.uid() IS NOT NULL
        AND public.is_super_admin(auth.uid())
    );

-- Production rollback must be a separate forward migration:
-- DROP POLICY IF EXISTS "SuperAdmin Read Student Announcements" ON public.student_announcements;
-- REVOKE SELECT ON TABLE public.student_announcements FROM authenticated;
