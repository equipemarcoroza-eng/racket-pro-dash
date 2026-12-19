GRANT SELECT ON public.beachpark_membros TO authenticated;
GRANT ALL ON public.beachpark_membros TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.beachpark_estado TO authenticated;
GRANT ALL ON public.beachpark_estado TO service_role;

GRANT SELECT, INSERT, DELETE ON public.beachpark_registros TO authenticated;
GRANT ALL ON public.beachpark_registros TO service_role;