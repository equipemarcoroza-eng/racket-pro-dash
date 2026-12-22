// Apresentações da Arena Beach Park para membros do estudo (/beachpark/apresentacao):
// apresentar ao vivo com os números atuais, publicar o retrato e gerenciar os links individuais.

import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Check, Copy, Link2, Loader2, LockKeyhole, RefreshCw, Send, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import logoEquipe from "@/assets/logo.png";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBeachParkAcesso, type Membro } from "@/lib/beachpark/store";
import { publicarSnapshot, urlDoLink, useDadosAoVivo, useLinks } from "@/lib/beachpark/apresentacao/store";
import { arenaDaApresentacao, PROJECAO_MARCO } from "@/lib/beachpark/apresentacao/snapshot";
import type { LinkApresentacao, ProjecaoReceita, Proposta, VersaoApresentacao } from "@/lib/beachpark/apresentacao/types";
import { Deck } from "@/components/beachpark/apresentacao/Deck";
import { Fundo } from "@/components/beachpark/apresentacao/efeitos";
import { cn } from "@/lib/utils";
import "@/components/beachpark/apresentacao/apresentacao.css";

const NOME_VERSAO: Record<VersaoApresentacao, string> = { sicoob: "Sicoob", investidores: "Investidores" };
const CAMPOS_PROJECAO: { id: keyof ProjecaoReceita; rotulo: string }[] = [
  { id: "locacoes", rotulo: "Locações" },
  { id: "ligas", rotulo: "Ligas" },
  { id: "fimDeSemana", rotulo: "Fim de semana (day use e torneio)" },
  { id: "clube", rotulo: "Clube" },
  { id: "placas", rotulo: "Placas publicitárias" },
  { id: "bar", rotulo: "Lucro do bar" },
];

const dataHora = (s: string) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

function Tela({ children }: { children: React.ReactNode }) {
  return (
    <div className="ap-scope relative grid min-h-screen place-items-center p-6">
      <Fundo />
      <div className="relative z-[1] w-full max-w-sm">{children}</div>
    </div>
  );
}

function Entrar() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  return (
    <Tela>
      <form
        className="ap-vidro space-y-4 p-7"
        onSubmit={async (e) => {
          e.preventDefault();
          setEnviando(true);
          setErro("");
          const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
          setEnviando(false);
          if (error) setErro("E-mail ou senha incorretos.");
        }}
      >
        <img src={logoEquipe} alt="" className="size-14" />
        <div>
          <h1 className="ap-display text-2xl font-extrabold">Apresentações Beach Park</h1>
          <p className="mt-1 text-sm text-[color:var(--ap-ink-2)]">Acesso restrito. Entre com o login do sistema da Equipe Marco Roza.</p>
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[color:var(--ap-ink-3)]">E-mail</span>
          <input type="email" required autoComplete="email" className="ap-input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[color:var(--ap-ink-3)]">Senha</span>
          <input type="password" required autoComplete="current-password" className="ap-input" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </label>
        {erro && <p className="text-xs text-rose-300">{erro}</p>}
        <button type="submit" disabled={enviando} className="ap-botao w-full">
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </Tela>
  );
}

export default function BeachParkApresentacao() {
  const { user, membro, verificando } = useBeachParkAcesso();
  const { signOut } = useAuth();
  if (verificando)
    return (
      <Tela>
        <p className="flex items-center justify-center gap-2 text-sm text-[color:var(--ap-ink-2)]">
          <Loader2 className="size-4 animate-spin" /> Verificando o acesso...
        </p>
      </Tela>
    );
  if (!user) return <Entrar />;
  if (!membro)
    return (
      <Tela>
        <div className="ap-vidro p-7 text-center">
          <LockKeyhole className="mx-auto size-7 text-[#a5abff]" />
          <h1 className="ap-display mt-3 text-xl font-bold">Acesso não liberado</h1>
          <p className="mt-1 text-sm text-[color:var(--ap-ink-2)]">O usuário {user.email} não está na lista do estudo Beach Park.</p>
          <button type="button" className="ap-pilula mt-4" onClick={() => signOut()}>
            Entrar com outro usuário
          </button>
        </div>
      </Tela>
    );
  return <Painel membro={membro} />;
}

function Painel({ membro }: { membro: Membro }) {
  const { dados, erro, carregando, recarregar } = useDadosAoVivo(true);
  const { links, acessos, criar, revogar, prorrogar, recarregar: recarregarLinks } = useLinks(true);
  const [versao, setVersao] = useState<VersaoApresentacao>("sicoob");
  const [editadas, setEditadas] = useState<Partial<Record<VersaoApresentacao, Proposta>>>({});
  const [painel, setPainel] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [projecaoEditada, setProjecao] = useState<ProjecaoReceita | null>(null);

  const base = dados?.snapshots[versao] ?? null;
  const projecao = projecaoEditada ?? base?.proposta.projecao ?? PROJECAO_MARCO;
  // A apresentação do painel já mostra a projeção como está nos campos, antes de publicar.
  const snap = useMemo(
    () => (base && dados ? { ...base, arena: arenaDaApresentacao(dados.estado, projecao), proposta: { ...base.proposta, projecao } } : null),
    [base, dados, projecao],
  );

  if (carregando && !dados)
    return (
      <Tela>
        <p className="flex items-center justify-center gap-2 text-sm text-[color:var(--ap-ink-2)]">
          <Loader2 className="size-4 animate-spin" /> Montando a apresentação com os números atuais...
        </p>
      </Tela>
    );
  if (erro || !dados || !snap)
    return (
      <Tela>
        <div className="ap-vidro p-7 text-center">
          <h1 className="ap-display text-xl font-bold">Não foi possível carregar</h1>
          <p className="mt-2 text-sm text-[color:var(--ap-ink-2)]">{erro}</p>
          <button type="button" className="ap-pilula mt-4" onClick={recarregar}>
            <RefreshCw className="size-3.5" /> Tentar de novo
          </button>
        </div>
      </Tela>
    );

  const publicado = dados.publicados[versao];
  const estudoMudou = (v: VersaoApresentacao) => {
    const p = dados.publicados[v];
    return !!p && !!dados.estudo.atualizado_em && new Date(dados.estudo.atualizado_em) > new Date(p.publicado_em);
  };

  const publicar = async (): Promise<boolean> => {
    setPublicando(true);
    try {
      // Lê o estudo de novo na hora de publicar: o painel pode estar aberto há horas.
      const atual = await recarregar();
      const s = atual?.snapshots[versao];
      if (!atual || !s) throw new Error("sem dados");
      const proposta = { ...(editadas[versao] ?? s.proposta), projecao };
      await publicarSnapshot({ ...s, proposta, arena: arenaDaApresentacao(atual.estado, projecao), geradoEm: new Date().toISOString() }, membro);
      toast.success(`Apresentação ${NOME_VERSAO[versao]} publicada. Os links passam a mostrar estes números.`);
      await recarregar();
      return true;
    } catch {
      toast.error("Não foi possível publicar. Verifique se a atualização do banco já foi aplicada.");
      return false;
    } finally {
      setPublicando(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Apresentações Beach Park</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <Deck
        key={versao}
        snap={snap}
        versao={versao}
        propostaInicial={editadas[versao]}
        onProposta={(p) => setEditadas((e) => ({ ...e, [versao]: p }))}
        rodape={publicado ? `Última publicação: ${dataHora(publicado.publicado_em)}.` : "Esta versão ainda não foi publicada."}
        barra={
          <>
            <div className="hidden items-center rounded-full border border-white/15 bg-white/5 p-0.5 sm:flex" role="tablist" aria-label="Versão">
              {(["sicoob", "investidores"] as VersaoApresentacao[]).map((v) => (
                <button key={v} type="button" role="tab" aria-selected={versao === v} onClick={() => setVersao(v)} className={cn("rounded-full px-3 py-1 text-xs font-bold transition", versao === v ? "bg-white text-[#0b0f33]" : "text-[color:var(--ap-ink-2)] hover:text-white")}>
                  {NOME_VERSAO[v]}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ap-pilula"
              aria-label="Links e acessos"
              onClick={() => {
                setPainel(true);
                recarregarLinks();
              }}
            >
              <Link2 className="size-3.5" />
              <span className="hidden sm:inline">Links</span>
              {estudoMudou(versao) && <span className="size-2 rounded-full bg-amber-300" aria-label="O estudo mudou depois da última publicação" />}
            </button>
          </>
        }
      />
      {painel && (
        <PainelLinks
          versao={versao}
          setVersao={setVersao}
          membro={membro}
          publicado={publicado}
          publicando={publicando}
          publicar={publicar}
          editado={!!editadas[versao]}
          estudo={dados.estudo}
          projecao={projecao}
          setProjecao={setProjecao}
          estudoMudou={estudoMudou(versao)}
          links={links}
          acessos={acessos}
          criar={criar}
          revogar={revogar}
          prorrogar={prorrogar}
          fechar={() => setPainel(false)}
        />
      )}
    </>
  );
}

function PainelLinks(props: {
  versao: VersaoApresentacao;
  setVersao: (v: VersaoApresentacao) => void;
  membro: Membro;
  publicado?: { publicado_em: string; publicado_por: string | null };
  publicando: boolean;
  publicar: () => Promise<boolean>;
  editado: boolean;
  estudo: { atualizado_em: string | null; atualizado_por: string | null };
  estudoMudou: boolean;
  projecao: ProjecaoReceita;
  setProjecao: (p: ProjecaoReceita) => void;
  links: LinkApresentacao[];
  acessos: { link_id: string; aberto_em: string }[];
  criar: ReturnType<typeof useLinks>["criar"];
  revogar: (id: string) => Promise<void>;
  prorrogar: (id: string, dias: number) => Promise<void>;
  fechar: () => void;
}) {
  const { versao, setVersao, membro, publicado, links, acessos } = props;
  const [destinatario, setDestinatario] = useState("");
  const [observacao, setObservacao] = useState("");
  const [dias, setDias] = useState(30);
  const [criando, setCriando] = useState(false);
  const [copiado, setCopiado] = useState<string | null>(null);

  const copiar = async (l: LinkApresentacao) => {
    try {
      await navigator.clipboard.writeText(urlDoLink(l.token));
    } catch {
      // O Safari do iPhone e do iPad só copia logo depois de um toque: o link já existe na lista.
      toast.success(`Link de ${l.destinatario} criado. Toque em "Copiar" na lista abaixo para copiar.`);
      return;
    }
    setCopiado(l.id);
    toast.success(`Link de ${l.destinatario} copiado.`);
    setTimeout(() => setCopiado(null), 2000);
  };

  const status = (l: LinkApresentacao) => (l.revogado ? { t: "Desativado", c: "text-rose-300 border-rose-300/40" } : new Date(l.expira_em) < new Date() ? { t: "Vencido", c: "text-amber-200 border-amber-300/40" } : { t: "Ativo", c: "text-emerald-300 border-emerald-300/40" });

  return (
    <div className="ap-scope fixed inset-0 z-[90] flex justify-end bg-black/60" onClick={props.fechar}>
      <aside className="ap-scroll h-full w-full max-w-xl overflow-y-auto rounded-l-3xl border-l border-white/10 bg-[#0b0f33] p-6 [-webkit-overflow-scrolling:touch]" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Links e acessos">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="ap-display text-2xl font-extrabold">Links e acessos</h2>
            <p className="mt-1 text-sm text-[color:var(--ap-ink-2)]">Cada pessoa recebe um link só dela, com prazo. Quem abre vê o seu nome em marca d'água.</p>
          </div>
          <button type="button" className="ap-pilula" onClick={props.fechar} aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-5 flex rounded-full border border-white/15 bg-white/5 p-0.5">
          {(["sicoob", "investidores"] as VersaoApresentacao[]).map((v) => (
            <button key={v} type="button" onClick={() => setVersao(v)} className={cn("flex-1 rounded-full px-3 py-1.5 text-sm font-bold", versao === v ? "bg-white text-[#0b0f33]" : "text-[color:var(--ap-ink-2)]")}>
              {NOME_VERSAO[v]}
            </button>
          ))}
        </div>

        <section className="ap-cartao mt-5 p-5">
          <p className="ap-eyebrow">1 · Publicar os números</p>
          <p className="mt-2 text-sm text-[color:var(--ap-ink-2)]">
            Os links mostram o último retrato publicado, não os dados ao vivo.{" "}
            {publicado ? `Última publicação: ${dataHora(publicado.publicado_em)}${publicado.publicado_por ? `, por ${publicado.publicado_por}` : ""}.` : "Esta versão ainda não foi publicada."}
            {props.editado && " Há condições alteradas no simulador que entram nesta publicação."}
          </p>
          {props.estudo.atualizado_em && (
            <p className={cn("mt-2 text-sm", props.estudoMudou ? "font-semibold text-amber-200" : "text-[color:var(--ap-ink-3)]")}>
              {props.estudoMudou
                ? `O estudo foi alterado em ${dataHora(props.estudo.atualizado_em)}${props.estudo.atualizado_por ? `, por ${props.estudo.atualizado_por}` : ""}, depois desta publicação. Publique de novo para os links mostrarem os números novos.`
                : `Estudo salvo em ${dataHora(props.estudo.atualizado_em)}${props.estudo.atualizado_por ? `, por ${props.estudo.atualizado_por}` : ""}.`}
            </p>
          )}
          <details className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <summary className="cursor-pointer text-sm font-bold">
              Projeção do Marco · mês cheio{" "}
              <span className="font-normal text-[color:var(--ap-ink-3)]">
                ({Object.values(props.projecao).reduce((a, b) => a + b, 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}/mês · tocar para editar)
              </span>
            </summary>
            <p className="mt-1 text-xs text-[color:var(--ap-ink-3)]">
              Receita com tudo cheio, por fonte. A tela "A Arena em números" mostra estes valores, e cada cenário aplica os descontos do estudo sobre eles. Vale para as duas versões.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {CAMPOS_PROJECAO.map((c) => (
                <label key={c.id} className="block text-xs text-[color:var(--ap-ink-2)]">
                  {c.rotulo}
                  <input
                    type="number"
                    min={0}
                    step={100}
                    inputMode="numeric"
                    className="ap-input mt-1"
                    value={props.projecao[c.id]}
                    onChange={(e) => props.setProjecao({ ...props.projecao, [c.id]: Math.max(0, Number(e.target.value) || 0) })}
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 text-sm font-semibold">
              Total: {props.projecao && Object.values(props.projecao).reduce((a, b) => a + b, 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })} por mês
            </p>
          </details>
          <button type="button" className="ap-botao mt-3" onClick={props.publicar} disabled={props.publicando}>
            {props.publicando ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Publicar versão {NOME_VERSAO[versao]}
          </button>
        </section>

        <section className="ap-cartao mt-4 p-5">
          <p className="ap-eyebrow">2 · Novo link</p>
          <form
            className="mt-3 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setCriando(true);
              try {
                // Sem publicação ainda, publica antes: o link precisa de números para mostrar.
                if (!publicado && !(await props.publicar())) return;
                const l = await props.criar({ versao, destinatario, observacao, dias, membro });
                await copiar(l);
                setDestinatario("");
                setObservacao("");
              } catch {
                toast.error("Não foi possível criar o link.");
              } finally {
                setCriando(false);
              }
            }}
          >
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[color:var(--ap-ink-3)]">Para quem (aparece na marca d'água)</span>
              <input required minLength={3} className="ap-input" placeholder={versao === "sicoob" ? "Ex.: Gerente Sicoob, agência Centro" : "Ex.: Nome do investidor"} value={destinatario} onChange={(e) => setDestinatario(e.target.value)} />
            </label>
            <div className="grid grid-cols-[1fr_1.4fr] gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[color:var(--ap-ink-3)]">Válido por</span>
                <select className="ap-input" value={dias} onChange={(e) => setDias(Number(e.target.value))}>
                  {[7, 15, 30, 60].map((d) => (
                    <option key={d} value={d} className="bg-[#0b0f33]">
                      {d} dias
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[color:var(--ap-ink-3)]">Anotação interna</span>
                <input className="ap-input" placeholder={versao === "investidores" ? "Ex.: NDA assinado em..." : "Opcional"} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
              </label>
            </div>
            {versao === "investidores" && <p className="text-xs text-amber-200/90">Só envie depois do acordo de confidencialidade assinado.</p>}
            <button type="submit" className="ap-botao w-full" disabled={criando || !destinatario.trim()}>
              {criando ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
              Criar e copiar o link
            </button>
          </form>
        </section>

        <section className="mt-5">
          <p className="ap-eyebrow">3 · Links criados</p>
          <ul className="mt-3 space-y-3">
            {links.length === 0 && <li className="text-sm text-[color:var(--ap-ink-3)]">Nenhum link ainda.</li>}
            {links.map((l) => {
              const s = status(l);
              const meus = acessos.filter((a) => a.link_id === l.id);
              return (
                <li key={l.id} className="ap-cartao p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{l.destinatario}</p>
                      <p className="text-xs text-[color:var(--ap-ink-3)]">
                        {NOME_VERSAO[l.versao]} · até {new Date(l.expira_em).toLocaleDateString("pt-BR")}
                        {l.observacao ? ` · ${l.observacao}` : ""}
                      </p>
                    </div>
                    <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold", s.c)}>{s.t}</span>
                  </div>
                  <p className="mt-2 text-xs text-[color:var(--ap-ink-2)]">
                    {meus.length === 0 ? "Ainda não foi aberto." : `Aberto ${meus.length} ${meus.length === 1 ? "vez" : "vezes"}. Último acesso: ${dataHora(meus[0].aberto_em)}.`}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="ap-pilula" onClick={() => copiar(l)}>
                      {copiado === l.id ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} Copiar
                    </button>
                    {s.t === "Ativo" ? (
                      <button type="button" className="ap-pilula" onClick={() => props.revogar(l.id).then(() => toast.success("Link desativado."))}>
                        <X className="size-3.5" /> Desativar
                      </button>
                    ) : (
                      <button type="button" className="ap-pilula" onClick={() => props.prorrogar(l.id, 30).then(() => toast.success("Link reativado por 30 dias."))}>
                        <Undo2 className="size-3.5" /> Reativar por 30 dias
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>
    </div>
  );
}
