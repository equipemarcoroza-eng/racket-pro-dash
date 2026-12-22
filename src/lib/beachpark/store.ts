// Persistência compartilhada do estudo (Supabase): estado único + mural de registros.
// As tabelas beachpark_* não estão no types.ts gerado pelo Lovable, por isso o cliente
// é usado sem tipagem aqui.

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { estadoInicial } from "./defaults";
import type { BeachParkState, Registro } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const ROTULO_SECAO: Partial<Record<keyof BeachParkState, string>> = {
  premissas: "premissas",
  grade: "grade semanal",
  clube: "Clube",
  fds: "fim de semana",
  placas: "placas",
  professores: "professores parceiros",
  custos: "custos",
  cenarios: "cenários",
  negociacao: "negociação",
  reforma: "reforma",
  checklist: "checklist",
  notasOrientacoes: "notas das orientações",
};

/** Junta o estado salvo com o padrão, para campos novos não quebrarem versões antigas. */
export function mesclarEstado(salvo: Partial<BeachParkState> | null | undefined): BeachParkState {
  const base = estadoInicial();
  if (!salvo || typeof salvo !== "object") return base;
  const porId = <T extends { id: string }>(padrao: T[], vindo?: T[]) => {
    if (!Array.isArray(vindo)) return padrao;
    const ids = new Set(vindo.map((x) => x.id));
    return [...vindo.map((x) => ({ ...(padrao.find((p) => p.id === x.id) ?? {}), ...x })), ...padrao.filter((p) => !ids.has(p.id) && !salvo.versao)];
  };
  return {
    ...base,
    ...salvo,
    versao: 1,
    premissas: { ...base.premissas, ...(salvo.premissas ?? {}) },
    grade: salvo.grade?.celulas?.length ? salvo.grade : base.grade,
    clube: { ...base.clube, ...(salvo.clube ?? {}) },
    professores: { ...base.professores, ...(salvo.professores ?? {}) },
    negociacao: { ...base.negociacao, ...(salvo.negociacao ?? {}) },
    reforma: { ...base.reforma, ...(salvo.reforma ?? {}) },
    cenarios: porId(base.cenarios, salvo.cenarios),
    checklist: porId(base.checklist, salvo.checklist),
    fds: porId(base.fds, salvo.fds),
    placas: porId(base.placas, salvo.placas),
    custos: porId(base.custos, salvo.custos),
    notasOrientacoes: { ...(salvo.notasOrientacoes ?? {}) },
  };
}

/** Horário do banco em milissegundos (o banco devolve o horário num formato diferente do enviado). */
const ms = (s: string | null | undefined) => {
  const t = s ? new Date(s).getTime() : NaN;
  return Number.isFinite(t) ? t : null;
};

/**
 * Junta a edição local com a versão atual do servidor, parte por parte: o que esta aba mudou
 * desde `base` (a última versão que ela conhecia) vem de `local`; o resto vem do servidor.
 */
export function juntarEstado(base: BeachParkState | null, local: BeachParkState, servidor: BeachParkState): BeachParkState {
  if (!base) return local;
  const chaves = new Set([...Object.keys(local), ...Object.keys(servidor)]) as Set<keyof BeachParkState>;
  const r = { ...servidor } as Record<string, unknown>;
  chaves.forEach((k) => {
    if (JSON.stringify(base[k]) !== JSON.stringify(local[k])) r[k] = local[k];
  });
  return r as unknown as BeachParkState;
}

export type StatusSync = "carregando" | "salvo" | "salvando" | "erro" | "offline";

export interface Membro {
  email: string;
  nome: string;
}

export function useBeachParkAcesso() {
  const { user, loading } = useAuth();
  const [membro, setMembro] = useState<Membro | null>(null);
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    let ativo = true;
    if (loading) return;
    if (!user) {
      setMembro(null);
      setVerificando(false);
      return;
    }
    setVerificando(true);
    (async () => {
      const { data, error } = await db
        .from("beachpark_membros")
        .select("email, nome")
        .ilike("email", user.email ?? "")
        .maybeSingle();
      if (!ativo) return;
      setMembro(!error && data ? (data as Membro) : null);
      setVerificando(false);
    })();
    return () => {
      ativo = false;
    };
  }, [user, loading]);

  return { user, membro, verificando: loading || verificando };
}

export function useBeachParkEstado(membro: Membro | null) {
  const [estado, setEstadoLocal] = useState<BeachParkState>(() => estadoInicial());
  const [status, setStatus] = useState<StatusSync>("carregando");
  const [ultimaAlteracao, setUltimaAlteracao] = useState<{ por: string | null; em: string | null }>({ por: null, em: null });
  const [registros, setRegistros] = useState<Registro[]>([]);
  const salvoRef = useRef<BeachParkState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendente = useRef(false);
  /** conta as edições locais: um salvamento só substitui a tela se nada foi editado no meio */
  const edicao = useRef(0);
  /** horários dos salvamentos feitos por esta aba (para ignorar o próprio eco do tempo real) */
  const meusSalvamentos = useRef(new Set<number>());
  /** horário da versão do servidor que esta aba conhece */
  const versaoConhecida = useRef<number | null>(null);
  const secoesAlteradas = useRef(new Set<string>());

  const carregarRegistros = useCallback(async () => {
    const { data } = await db.from("beachpark_registros").select("*").order("created_at", { ascending: false }).limit(300);
    if (Array.isArray(data)) setRegistros(data as Registro[]);
  }, []);

  // Carga inicial + tempo real
  useEffect(() => {
    if (!membro) return;
    let ativo = true;
    (async () => {
      const { data, error } = await db.from("beachpark_estado").select("*").eq("id", "principal").maybeSingle();
      if (!ativo) return;
      if (error) {
        setStatus("erro");
        return;
      }
      if (data?.dados) {
        const e = mesclarEstado(data.dados);
        salvoRef.current = e;
        versaoConhecida.current = ms(data.atualizado_em);
        setEstadoLocal(e);
        setUltimaAlteracao({ por: data.atualizado_por, em: data.atualizado_em });
      } else {
        const e = estadoInicial();
        await db.from("beachpark_estado").insert({ id: "principal", dados: e, atualizado_por: membro.nome });
        salvoRef.current = e;
      }
      setStatus("salvo");
      carregarRegistros();
    })();

    const aplicarRemoto = (novo: { dados?: BeachParkState; atualizado_por?: string | null; atualizado_em?: string | null }) => {
      if (!novo?.dados) return;
      // O eco do próprio salvamento desta aba não muda nada. O mesmo membro em outro aparelho, sim.
      const t = ms(novo.atualizado_em);
      if (t !== null && (meusSalvamentos.current.has(t) || t === versaoConhecida.current)) return;
      // Edição local em andamento: o salvamento junta as duas (ver salvar).
      if (pendente.current) return;
      const e = mesclarEstado(novo.dados);
      salvoRef.current = e;
      versaoConhecida.current = t;
      setEstadoLocal(e);
      setUltimaAlteracao({ por: novo.atualizado_por ?? null, em: novo.atualizado_em ?? null });
    };

    // Ao voltar para a aba, ao reconectar ou ao voltar a internet, confere a versão do servidor:
    // o tempo real pode ter perdido mudanças com o aparelho dormindo ou a aba em segundo plano.
    const sincronizar = async () => {
      if (!ativo || pendente.current) return;
      const { data } = await db.from("beachpark_estado").select("*").eq("id", "principal").maybeSingle();
      if (ativo && data) aplicarRemoto(data);
    };
    const aoVoltar = () => document.visibilityState === "visible" && sincronizar();
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("focus", sincronizar);
    window.addEventListener("online", sincronizar);

    let conectouAntes = false;
    const canal = supabase
      .channel("beachpark")
      .on("postgres_changes", { event: "*", schema: "public", table: "beachpark_estado" }, (payload: { new?: { dados?: BeachParkState; atualizado_por?: string; atualizado_em?: string } }) => {
        if (payload.new) aplicarRemoto(payload.new);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "beachpark_registros" }, () => carregarRegistros())
      .subscribe((st: string) => {
        if (st !== "SUBSCRIBED") return;
        if (conectouAntes) sincronizar();
        conectouAntes = true;
      });

    return () => {
      ativo = false;
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("focus", sincronizar);
      window.removeEventListener("online", sincronizar);
      supabase.removeChannel(canal);
    };
  }, [membro, carregarRegistros]);

  const registrarAlteracoes = useCallback(async () => {
    if (!membro || secoesAlteradas.current.size === 0) return;
    const lista = [...secoesAlteradas.current];
    secoesAlteradas.current.clear();
    await db.from("beachpark_registros").insert({
      tipo: "alteracao",
      texto: `Alterou ${lista.join(", ")}.`,
      autor_nome: membro.nome,
      autor_email: membro.email,
    });
  }, [membro]);

  // Agrupa o histórico: um registro a cada 5 minutos de edição, ou ao sair da página
  useEffect(() => {
    const id = setInterval(registrarAlteracoes, 5 * 60 * 1000);
    const sair = () => document.visibilityState === "hidden" && registrarAlteracoes();
    document.addEventListener("visibilitychange", sair);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", sair);
      registrarAlteracoes();
    };
  }, [registrarAlteracoes]);

  const salvar = useCallback(
    async (e: BeachParkState, minhaEdicao: number) => {
      if (!membro) return;
      setStatus("salvando");
      const antes = salvoRef.current;
      // Grava só as partes que esta aba mudou, por cima da versão atual do servidor.
      // Assim uma aba aberta há horas não apaga o que outra pessoa salvou nesse meio-tempo.
      const { data: atual, error: erroLeitura } = await db.from("beachpark_estado").select("dados").eq("id", "principal").maybeSingle();
      if (erroLeitura) {
        pendente.current = false;
        setStatus("erro");
        return;
      }
      const servidor = atual?.dados ? mesclarEstado(atual.dados) : null;
      const final = servidor ? juntarEstado(antes, e, servidor) : e;
      const agora = new Date().toISOString();
      meusSalvamentos.current.add(ms(agora)!);
      const { error } = await db
        .from("beachpark_estado")
        .upsert({ id: "principal", dados: final, atualizado_por: membro.nome, atualizado_em: agora });
      if (error) {
        pendente.current = false;
        setStatus("erro");
        return;
      }
      if (antes) {
        (Object.keys(ROTULO_SECAO) as (keyof BeachParkState)[]).forEach((k) => {
          if (JSON.stringify(antes[k]) !== JSON.stringify(e[k])) secoesAlteradas.current.add(ROTULO_SECAO[k]!);
        });
      }
      salvoRef.current = final;
      versaoConhecida.current = ms(agora);
      // Sem edição nova no meio do salvamento: a tela passa a mostrar o resultado junto
      // (inclui o que outra pessoa salvou). Com edição nova, o próximo salvamento cuida disso.
      if (edicao.current === minhaEdicao) {
        pendente.current = false;
        if (servidor) setEstadoLocal(final);
      }
      setUltimaAlteracao({ por: membro.nome, em: agora });
      setStatus("salvo");
    },
    [membro],
  );

  const setEstado = useCallback(
    (fn: (s: BeachParkState) => BeachParkState) => {
      setEstadoLocal((atual) => {
        const novo = fn(atual);
        pendente.current = true;
        const minha = ++edicao.current;
        setStatus("salvando");
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => salvar(novo, minha), 900);
        return novo;
      });
    },
    [salvar],
  );

  const adicionarRegistro = useCallback(
    async (tipo: Registro["tipo"], texto: string) => {
      if (!membro || !texto.trim()) return false;
      const { error } = await db
        .from("beachpark_registros")
        .insert({ tipo, texto: texto.trim(), autor_nome: membro.nome, autor_email: membro.email });
      if (!error) carregarRegistros();
      return !error;
    },
    [membro, carregarRegistros],
  );

  const removerRegistro = useCallback(
    async (id: string) => {
      const { error } = await db.from("beachpark_registros").delete().eq("id", id);
      if (!error) carregarRegistros();
      return !error;
    },
    [carregarRegistros],
  );

  return { estado, setEstado, status, ultimaAlteracao, registros, adicionarRegistro, removerRegistro };
}
