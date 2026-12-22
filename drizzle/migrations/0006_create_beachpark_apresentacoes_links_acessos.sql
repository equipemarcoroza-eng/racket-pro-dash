CREATE TABLE IF NOT EXISTS public.beachpark_apresentacoes (
    versao TEXT PRIMARY KEY CHECK (versao IN ('sicoob', 'investidores')),
    dados JSONB NOT NULL,
    publicado_por TEXT,
    publicado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.beachpark_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token TEXT NOT NULL UNIQUE DEFAULT (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
    versao TEXT NOT NULL CHECK (versao IN ('sicoob', 'investidores')),
    destinatario TEXT NOT NULL,
    observacao TEXT,
    expira_em TIMESTAMPTZ NOT NULL,
    revogado BOOLEAN NOT NULL DEFAULT false,
    criado_por TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.beachpark_acessos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    link_id UUID NOT NULL REFERENCES public.beachpark_links(id) ON DELETE CASCADE,
    aberto_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    agente TEXT
);

CREATE INDEX IF NOT EXISTS idx_beachpark_acessos_link ON public.beachpark_acessos(link_id, aberto_em DESC);

ALTER TABLE public.beachpark_apresentacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beachpark_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beachpark_acessos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Membros leem apresentacoes" ON public.beachpark_apresentacoes;
CREATE POLICY "Membros leem apresentacoes" ON public.beachpark_apresentacoes
    FOR SELECT TO authenticated USING (public.beachpark_is_member());
DROP POLICY IF EXISTS "Membros publicam apresentacoes" ON public.beachpark_apresentacoes;
CREATE POLICY "Membros publicam apresentacoes" ON public.beachpark_apresentacoes
    FOR INSERT TO authenticated WITH CHECK (public.beachpark_is_member());
DROP POLICY IF EXISTS "Membros atualizam apresentacoes" ON public.beachpark_apresentacoes;
CREATE POLICY "Membros atualizam apresentacoes" ON public.beachpark_apresentacoes
    FOR UPDATE TO authenticated USING (public.beachpark_is_member()) WITH CHECK (public.beachpark_is_member());

DROP POLICY IF EXISTS "Membros leem links" ON public.beachpark_links;
CREATE POLICY "Membros leem links" ON public.beachpark_links
    FOR SELECT TO authenticated USING (public.beachpark_is_member());
DROP POLICY IF EXISTS "Membros criam links" ON public.beachpark_links;
CREATE POLICY "Membros criam links" ON public.beachpark_links
    FOR INSERT TO authenticated WITH CHECK (public.beachpark_is_member());
DROP POLICY IF EXISTS "Membros alteram links" ON public.beachpark_links;
CREATE POLICY "Membros alteram links" ON public.beachpark_links
    FOR UPDATE TO authenticated USING (public.beachpark_is_member()) WITH CHECK (public.beachpark_is_member());

DROP POLICY IF EXISTS "Membros leem acessos" ON public.beachpark_acessos;
CREATE POLICY "Membros leem acessos" ON public.beachpark_acessos
    FOR SELECT TO authenticated USING (public.beachpark_is_member());

CREATE OR REPLACE FUNCTION public.beachpark_abrir_apresentacao(p_token TEXT, p_agente TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_link public.beachpark_links%ROWTYPE;
    v_ap public.beachpark_apresentacoes%ROWTYPE;
BEGIN
    IF p_token IS NULL OR length(p_token) <> 64 THEN
        RETURN NULL;
    END IF;

    SELECT * INTO v_link FROM public.beachpark_links
    WHERE token = p_token AND NOT revogado AND expira_em > now();
    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    SELECT * INTO v_ap FROM public.beachpark_apresentacoes WHERE versao = v_link.versao;
    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    INSERT INTO public.beachpark_acessos (link_id, agente) VALUES (v_link.id, left(p_agente, 300));

    RETURN jsonb_build_object(
        'versao', v_link.versao,
        'destinatario', v_link.destinatario,
        'expira_em', v_link.expira_em,
        'publicado_em', v_ap.publicado_em,
        'dados', v_ap.dados
    );
END;
$$;

REVOKE ALL ON FUNCTION public.beachpark_abrir_apresentacao(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.beachpark_abrir_apresentacao(TEXT, TEXT) TO anon, authenticated;