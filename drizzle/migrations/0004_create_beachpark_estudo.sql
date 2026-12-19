-- Estudo de Aquisição da Arena Beach Park (rota /beachpark)
-- Acesso restrito aos e-mails cadastrados em beachpark_membros (Anderson e Marco).
-- Os e-mails NÃO ficam neste arquivo: são inseridos direto no banco (ver prompt do Lovable).

CREATE TABLE IF NOT EXISTS public.beachpark_membros (
    email TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.beachpark_estado (
    id TEXT PRIMARY KEY DEFAULT 'principal',
    dados JSONB NOT NULL,
    atualizado_por TEXT,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.beachpark_registros (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo TEXT NOT NULL DEFAULT 'nota' CHECK (tipo IN ('nota', 'reuniao', 'decisao', 'pendencia', 'alteracao')),
    texto TEXT NOT NULL,
    autor_nome TEXT,
    autor_email TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_beachpark_registros_data ON public.beachpark_registros(created_at DESC);

-- Verifica se o usuário logado é membro do estudo
CREATE OR REPLACE FUNCTION public.beachpark_is_member()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.beachpark_membros
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

REVOKE ALL ON FUNCTION public.beachpark_is_member() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.beachpark_is_member() TO authenticated;

ALTER TABLE public.beachpark_membros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beachpark_estado ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beachpark_registros ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Membros leem membros" ON public.beachpark_membros;
CREATE POLICY "Membros leem membros" ON public.beachpark_membros
    FOR SELECT TO authenticated USING (public.beachpark_is_member());

DROP POLICY IF EXISTS "Membros leem estado" ON public.beachpark_estado;
CREATE POLICY "Membros leem estado" ON public.beachpark_estado
    FOR SELECT TO authenticated USING (public.beachpark_is_member());

DROP POLICY IF EXISTS "Membros criam estado" ON public.beachpark_estado;
CREATE POLICY "Membros criam estado" ON public.beachpark_estado
    FOR INSERT TO authenticated WITH CHECK (public.beachpark_is_member());

DROP POLICY IF EXISTS "Membros alteram estado" ON public.beachpark_estado;
CREATE POLICY "Membros alteram estado" ON public.beachpark_estado
    FOR UPDATE TO authenticated USING (public.beachpark_is_member()) WITH CHECK (public.beachpark_is_member());

DROP POLICY IF EXISTS "Membros leem registros" ON public.beachpark_registros;
CREATE POLICY "Membros leem registros" ON public.beachpark_registros
    FOR SELECT TO authenticated USING (public.beachpark_is_member());

DROP POLICY IF EXISTS "Membros criam registros" ON public.beachpark_registros;
CREATE POLICY "Membros criam registros" ON public.beachpark_registros
    FOR INSERT TO authenticated WITH CHECK (public.beachpark_is_member());

DROP POLICY IF EXISTS "Autor apaga registro" ON public.beachpark_registros;
CREATE POLICY "Autor apaga registro" ON public.beachpark_registros
    FOR DELETE TO authenticated USING (
        public.beachpark_is_member() AND lower(autor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );

-- Tempo real: o que um altera aparece na tela do outro
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'beachpark_estado'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.beachpark_estado;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'beachpark_registros'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.beachpark_registros;
    END IF;
END $$;
