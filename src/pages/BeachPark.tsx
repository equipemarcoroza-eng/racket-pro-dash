import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Cloud, CloudOff, Compass, Loader2, LockKeyhole, LogOut, Moon, Printer, Sun } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { calcular } from "@/lib/beachpark/model";
import { useBeachParkAcesso, useBeachParkEstado, type Membro } from "@/lib/beachpark/store";
import { BPContext, corCenario } from "@/components/beachpark/ui";
import { CapConta, CapOportunidade, CapReceitas } from "@/components/beachpark/CapitulosReceita";
import { CapCenarios, CapCustos, CapNegociacao, CapReforma } from "@/components/beachpark/CapitulosFinanceiro";
import { CapChecklist, CapMural, CapOrientacoes } from "@/components/beachpark/CapitulosDecisao";
import { Copiloto, Tour } from "@/components/beachpark/TourCopiloto";
import { cn } from "@/lib/utils";
import "@/components/beachpark/beachpark.css";

const CAPITULOS = [
  { id: "oportunidade", nome: "A oportunidade" },
  { id: "conta", nome: "A conta, passo a passo" },
  { id: "receitas", nome: "Receitas" },
  { id: "custos", nome: "Custos" },
  { id: "cenarios", nome: "Cenários" },
  { id: "negociacao", nome: "Negociação" },
  { id: "reforma", nome: "Reforma" },
  { id: "checklist", nome: "Checklist" },
  { id: "mural", nome: "Mural" },
  { id: "orientacoes", nome: "Orientações Executivas" },
];

function useTema() {
  const [escuro, setEscuro] = useState(() => localStorage.getItem("bp_tema") === "escuro");
  useEffect(() => {
    localStorage.setItem("bp_tema", escuro ? "escuro" : "claro");
  }, [escuro]);
  return [escuro, setEscuro] as const;
}

function Moldura({ escuro, children }: { escuro: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("bp-scope min-h-screen", escuro && "dark")}>
      <Helmet>
        <title>Estudo Arena Beach Park</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      {children}
    </div>
  );
}

function Login({ escuro, aviso }: { escuro: boolean; aviso?: string }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  return (
    <Moldura escuro={escuro}>
      <div className="flex min-h-screen items-center justify-center p-4">
        <form
          className="bp-card w-full max-w-sm overflow-hidden p-0"
          onSubmit={async (e) => {
            e.preventDefault();
            setEnviando(true);
            setErro("");
            const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
            setEnviando(false);
            if (error) setErro("E-mail ou senha incorretos.");
          }}
        >
          <div className="bp-hero px-6 py-6">
            <LockKeyhole className="size-6" />
            <h1 className="mt-3 text-xl font-bold">Estudo Arena Beach Park</h1>
            <p className="mt-1 text-sm opacity-85">Acesso restrito. Entre com o mesmo login do sistema da Equipe Marco Roza.</p>
          </div>
          <div className="space-y-3 p-6">
            {aviso && <p className="rounded-lg border border-amber-400/50 bg-amber-400/10 p-2 text-xs">{aviso}</p>}
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">E-mail</span>
              <input type="email" required autoComplete="email" className="bp-input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Senha</span>
              <input type="password" required autoComplete="current-password" className="bp-input" value={senha} onChange={(e) => setSenha(e.target.value)} />
            </label>
            {erro && <p className="text-xs text-rose-500">{erro}</p>}
            <button type="submit" disabled={enviando} className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              {enviando ? "Entrando..." : "Entrar"}
            </button>
          </div>
        </form>
      </div>
    </Moldura>
  );
}

export default function BeachPark() {
  const [escuro, setEscuro] = useTema();
  const { user, membro, verificando } = useBeachParkAcesso();
  const { signOut } = useAuth();

  if (verificando) {
    return (
      <Moldura escuro={escuro}>
        <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Carregando o estudo...
        </div>
      </Moldura>
    );
  }
  if (!user) return <Login escuro={escuro} />;
  if (!membro) {
    return (
      <Moldura escuro={escuro}>
        <div className="flex min-h-screen items-center justify-center p-4">
          <div className="bp-card max-w-sm p-6 text-center">
            <LockKeyhole className="mx-auto size-6 text-primary" />
            <h1 className="mt-3 text-lg font-bold">Acesso não liberado</h1>
            <p className="mt-1 text-sm text-muted-foreground">Este estudo é restrito. O usuário {user.email} não está na lista de acesso.</p>
            <button type="button" className="mt-4 rounded-xl border px-4 py-2 text-sm font-semibold" onClick={() => signOut()}>
              Sair e entrar com outro usuário
            </button>
          </div>
        </div>
      </Moldura>
    );
  }
  return <Estudo membro={membro} escuro={escuro} setEscuro={setEscuro} sair={signOut} />;
}

function Estudo({ membro, escuro, setEscuro, sair }: { membro: Membro; escuro: boolean; setEscuro: (v: boolean) => void; sair: () => Promise<void> }) {
  const { estado, setEstado, status, ultimaAlteracao, registros, adicionarRegistro, removerRegistro } = useBeachParkEstado(membro);
  const [tour, setTour] = useState(false);
  const [atual, setAtual] = useState("oportunidade");

  const cenario = estado.cenarios.find((c) => c.id === estado.cenarioAtivo) ?? estado.cenarios[0];
  const resultados = useMemo(() => estado.cenarios.map((c) => calcular(estado, c)), [estado]);
  const resultado = resultados.find((r) => r.cenario.id === cenario.id) ?? resultados[0];

  const irPara = (id: string) => document.getElementById(`cap-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  useEffect(() => {
    if (status === "salvo" && !localStorage.getItem("bp_tour_visto")) {
      const t = setTimeout(() => setTour(true), 900);
      return () => clearTimeout(t);
    }
  }, [status]);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entradas) => {
        const vis = entradas.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setAtual(vis.target.id.replace("cap-", ""));
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    CAPITULOS.forEach((c) => {
      const el = document.getElementById(`cap-${c.id}`);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [status]);

  if (status === "carregando") {
    return (
      <Moldura escuro={escuro}>
        <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Carregando os dados compartilhados...
        </div>
      </Moldura>
    );
  }

  const quando = ultimaAlteracao.em ? new Date(ultimaAlteracao.em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : null;

  return (
    <Moldura escuro={escuro}>
      <BPContext.Provider value={{ estado, setEstado, cenario, resultado, resultados, irPara }}>
        <div className="flex">
          <aside className="bp-noprint sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card/60 p-4 backdrop-blur lg:flex">
            <p className="font-display text-sm font-bold">Arena Beach Park</p>
            <p className="text-xs text-muted-foreground">Estudo de aquisição</p>
            <nav className="mt-5 flex-1 space-y-0.5 overflow-y-auto">
              {CAPITULOS.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => irPara(c.id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition",
                    atual === c.id ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span className="bp-num w-5 text-xs opacity-60">{i + 1}</span>
                  {c.nome}
                </button>
              ))}
            </nav>
            <div className="mt-3 space-y-2 border-t pt-3 text-xs text-muted-foreground">
              <p>
                Conectado como <span className="font-semibold text-foreground">{membro.nome}</span>
              </p>
              <button type="button" onClick={() => sair()} className="inline-flex items-center gap-1.5 hover:text-foreground">
                <LogOut className="size-3.5" /> Sair
              </button>
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <header className="bp-hero relative overflow-hidden rounded-b-3xl px-5 pb-7 pt-6 md:px-10" data-tour="topo">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-80">Maringá - PR · Confidencial</p>
                  <h1 className="mt-1 text-2xl font-extrabold md:text-4xl">Estudo de aquisição da Arena Beach Park</h1>
                  <p className="mt-2 text-sm opacity-85 md:text-base">Análise de viabilidade para o Marco Roza, a partir da planilha de projeção de faturamento.</p>
                </div>
                <div className="bp-noprint flex items-center gap-1.5">
                  <span className="mr-1 hidden items-center gap-1.5 text-xs opacity-85 sm:inline-flex" title={quando ? `Última alteração por ${ultimaAlteracao.por} em ${quando}` : undefined}>
                    {status === "salvando" ? <Loader2 className="size-3.5 animate-spin" /> : status === "erro" ? <CloudOff className="size-3.5" /> : <Cloud className="size-3.5" />}
                    {status === "salvando" ? "Salvando..." : status === "erro" ? "Erro ao salvar" : quando ? `Salvo · ${ultimaAlteracao.por} ${quando}` : "Salvo"}
                  </span>
                  <button type="button" title="Tour" onClick={() => setTour(true)} className="rounded-lg border border-white/30 bg-white/10 p-2 backdrop-blur hover:bg-white/20 dark:border-slate-400/50 dark:bg-slate-900/5">
                    <Compass className="size-4" />
                  </button>
                  <button type="button" title="Imprimir ou salvar em PDF" onClick={() => window.print()} className="rounded-lg border border-white/30 bg-white/10 p-2 backdrop-blur hover:bg-white/20 dark:border-slate-400/50 dark:bg-slate-900/5">
                    <Printer className="size-4" />
                  </button>
                  <button type="button" title={escuro ? "Modo claro" : "Modo escuro"} onClick={() => setEscuro(!escuro)} className="rounded-lg border border-white/30 bg-white/10 p-2 backdrop-blur hover:bg-white/20 dark:border-slate-400/50 dark:bg-slate-900/5">
                    {escuro ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  </button>
                </div>
              </div>
              <div className="bp-noprint mt-5 flex flex-wrap items-center gap-2" data-tour="seletor-cenario">
                <span className="text-xs font-semibold opacity-80">Cenário:</span>
                {estado.cenarios.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setEstado((s) => ({ ...s, cenarioAtivo: c.id }))}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                      c.id === cenario.id ? "border-white bg-white text-slate-900 dark:border-slate-900 dark:bg-slate-900 dark:text-white" : "border-white/35 bg-white/10 hover:bg-white/20 dark:border-slate-500/50 dark:bg-transparent",
                    )}
                  >
                    <span className="inline-block size-2 rounded-full" style={{ background: corCenario(c.id, i) }} />
                    {c.nome}
                  </button>
                ))}
              </div>
            </header>

            <nav className="bp-noprint sticky top-0 z-30 flex gap-1.5 overflow-x-auto border-b bg-background/90 px-4 py-2 backdrop-blur lg:hidden">
              {CAPITULOS.map((c) => (
                <button key={c.id} type="button" onClick={() => irPara(c.id)} className={cn("shrink-0 rounded-full border px-3 py-1 text-xs font-semibold", atual === c.id ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground")}>
                  {c.nome}
                </button>
              ))}
            </nav>

            <main className="mx-auto max-w-[1400px] space-y-16 px-4 py-8 md:px-8">
              <CapOportunidade />
              <CapConta />
              <CapReceitas />
              <CapCustos />
              <CapCenarios />
              <CapNegociacao />
              <CapReforma />
              <CapChecklist />
              <CapMural registros={registros} adicionar={adicionarRegistro} remover={removerRegistro} meuEmail={membro.email} />
              <CapOrientacoes />
              <footer className="border-t pt-6 text-xs text-muted-foreground">
                Estudo baseado na planilha "EMR - Projeção de Faturamento" do Marco Roza. Itens marcados como sugeridos não estão na planilha e devem ser confirmados. Não é laudo de avaliação.
              </footer>
            </main>
          </div>
        </div>
        <Copiloto nome={membro.nome} />
        <Tour aberto={tour} onFechar={() => setTour(false)} />
      </BPContext.Provider>
    </Moldura>
  );
}
