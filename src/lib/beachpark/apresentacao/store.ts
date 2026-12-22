// Acesso a dados das apresentações.
// Membros (logados): leem os dados ao vivo, publicam o retrato e gerenciam links.
// Visitante com link: só chama a função beachpark_abrir_apresentacao.

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { mesclarEstado, type Membro } from "../store";
import type { BeachParkState } from "../types";
import { agregarEquipe, montarSnapshot, PROPOSTA_REVISAO, type LinhaPagamento, type LinhaReceita } from "./snapshot";
import type { AberturaLink, AcessoLink, LinkApresentacao, Proposta, Snapshot, VersaoApresentacao } from "./types";

// As tabelas beachpark_* não estão no types.ts gerado pelo Lovable.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

async function lerTudo<T>(tabela: string, colunas: string): Promise<T[]> {
  const lote = 1000;
  let de = 0;
  let todos: T[] = [];
  for (;;) {
    const { data, error } = await db.from(tabela).select(colunas).range(de, de + lote - 1);
    if (error) throw error;
    todos = todos.concat(data ?? []);
    if (!data || data.length < lote) break;
    de += lote;
  }
  return todos;
}

export interface DadosAoVivo {
  estado: BeachParkState;
  snapshots: Record<VersaoApresentacao, Snapshot>;
  publicados: Partial<Record<VersaoApresentacao, { publicado_em: string; publicado_por: string | null }>>;
  /** quando e por quem o estudo foi salvo pela última vez */
  estudo: { atualizado_em: string | null; atualizado_por: string | null };
}

/** Monta as duas apresentações com os números atuais do sistema (só para membros). */
export function useDadosAoVivo(ativo: boolean) {
  const [dados, setDados] = useState<DadosAoVivo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async (): Promise<DadosAoVivo | null> => {
    setCarregando(true);
    setErro(null);
    try {
      const [estadoRes, receitas, pagamentos, alunosRes, publicadosRes] = await Promise.all([
        db.from("beachpark_estado").select("dados,atualizado_em,atualizado_por").eq("id", "principal").maybeSingle(),
        lerTudo<LinhaReceita>("revenues", "vencimento,status,valor"),
        lerTudo<LinhaPagamento>("scheduled_payments", "vencimento,status,valor"),
        db.from("students").select("id", { count: "exact", head: true }).eq("status", "Ativo"),
        db.from("beachpark_apresentacoes").select("versao,dados,publicado_em,publicado_por"),
      ]);
      if (estadoRes.error) throw estadoRes.error;
      const estado = mesclarEstado(estadoRes.data?.dados ?? null);
      const meses = agregarEquipe(receitas, pagamentos);
      if (!meses.some((m) => m.receita > 0)) {
        throw new Error("Não foi possível ler as receitas da Equipe. Entre com um usuário administrador do sistema.");
      }
      const alunosAtivos = alunosRes.count ?? 0;
      const publicadosLista: { versao: VersaoApresentacao; dados: Snapshot; publicado_em: string; publicado_por: string | null }[] = publicadosRes.data ?? [];
      const propostaSalva = (v: VersaoApresentacao): Proposta | undefined => {
        const p = publicadosLista.find((x) => x.versao === v)?.dados?.proposta;
        // Condições publicadas antes da revisão atual são trocadas pelas novas de partida.
        return p && p.revisao === PROPOSTA_REVISAO ? p : undefined;
      };
      const snap = (v: VersaoApresentacao) => montarSnapshot({ versao: v, estado, meses, alunosAtivos, proposta: propostaSalva(v) });
      const novo: DadosAoVivo = {
        estado,
        snapshots: { sicoob: snap("sicoob"), investidores: snap("investidores") },
        publicados: Object.fromEntries(publicadosLista.map((p) => [p.versao, { publicado_em: p.publicado_em, publicado_por: p.publicado_por }])),
        estudo: { atualizado_em: estadoRes.data?.atualizado_em ?? null, atualizado_por: estadoRes.data?.atualizado_por ?? null },
      };
      setDados(novo);
      return novo;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar os dados.");
      return null;
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (ativo) carregar();
  }, [ativo, carregar]);

  // Quando alguém mexe no estudo, a apresentação do painel se refaz com os números novos.
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!ativo) return;
    const canal = supabase
      .channel("beachpark-apresentacao")
      .on("postgres_changes", { event: "*", schema: "public", table: "beachpark_estado" }, () => {
        if (espera.current) clearTimeout(espera.current);
        espera.current = setTimeout(() => carregar(), 1500);
      })
      .subscribe();
    return () => {
      if (espera.current) clearTimeout(espera.current);
      supabase.removeChannel(canal);
    };
  }, [ativo, carregar]);

  return { dados, setDados, erro, carregando, recarregar: carregar };
}

export async function publicarSnapshot(snap: Snapshot, membro: Membro) {
  const { error } = await db
    .from("beachpark_apresentacoes")
    .upsert({ versao: snap.versao, dados: snap, publicado_por: membro.nome, publicado_em: new Date().toISOString() }, { onConflict: "versao" });
  if (error) throw error;
}

export function useLinks(ativo: boolean) {
  const [links, setLinks] = useState<LinkApresentacao[]>([]);
  const [acessos, setAcessos] = useState<AcessoLink[]>([]);

  const carregar = useCallback(async () => {
    const [l, a] = await Promise.all([
      db.from("beachpark_links").select("*").order("created_at", { ascending: false }),
      db.from("beachpark_acessos").select("*").order("aberto_em", { ascending: false }).limit(1000),
    ]);
    setLinks(l.data ?? []);
    setAcessos(a.data ?? []);
  }, []);

  useEffect(() => {
    if (ativo) carregar();
  }, [ativo, carregar]);

  const criar = async (args: { versao: VersaoApresentacao; destinatario: string; observacao?: string; dias: number; membro: Membro }) => {
    const expira = new Date(Date.now() + args.dias * 86400000).toISOString();
    const { data, error } = await db
      .from("beachpark_links")
      .insert({ versao: args.versao, destinatario: args.destinatario.trim(), observacao: args.observacao?.trim() || null, expira_em: expira, criado_por: args.membro.nome })
      .select()
      .single();
    if (error) throw error;
    await carregar();
    return data as LinkApresentacao;
  };

  const revogar = async (id: string) => {
    const { error } = await db.from("beachpark_links").update({ revogado: true }).eq("id", id);
    if (error) throw error;
    await carregar();
  };

  const prorrogar = async (id: string, dias: number) => {
    const { error } = await db.from("beachpark_links").update({ expira_em: new Date(Date.now() + dias * 86400000).toISOString(), revogado: false }).eq("id", id);
    if (error) throw error;
    await carregar();
  };

  return { links, acessos, criar, revogar, prorrogar, recarregar: carregar };
}

export const urlDoLink = (token: string) => `${window.location.origin}/ap/${token}`;

/** Visitante com link: valida o token e devolve o retrato (ou null). */
export async function abrirLink(token: string): Promise<AberturaLink | null> {
  const { data, error } = await db.rpc("beachpark_abrir_apresentacao", { p_token: token, p_agente: navigator.userAgent });
  if (error) throw error;
  return (data as AberturaLink | null) ?? null;
}
