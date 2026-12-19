import { useState } from "react";
import { AlertTriangle, CheckCircle2, CircleDashed, Clock, Gavel, Handshake, ListTodo, MessageSquareText, PencilLine, ShieldAlert, Trash2 } from "lucide-react";
import { gerarOrientacoes, parecerViabilidade, type Nivel } from "@/lib/beachpark/orientacoes";
import { moeda } from "@/lib/beachpark/model";
import type { Registro, StatusChecklist } from "@/lib/beachpark/types";
import { Capitulo, Card, useBP } from "./ui";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- 8. Checklist */

const STATUS: Record<StatusChecklist, { rotulo: string; classe: string; icone: typeof CheckCircle2 }> = {
  pendente: { rotulo: "Pendente", classe: "border-border text-muted-foreground", icone: CircleDashed },
  andamento: { rotulo: "Em andamento", classe: "border-sky-400/60 bg-sky-400/10 text-sky-700 dark:text-sky-300", icone: Clock },
  ok: { rotulo: "Verificado", classe: "border-emerald-400/60 bg-emerald-400/10 text-emerald-700 dark:text-emerald-300", icone: CheckCircle2 },
  risco: { rotulo: "Risco", classe: "border-rose-400/60 bg-rose-400/10 text-rose-700 dark:text-rose-300", icone: ShieldAlert },
};

export function CapChecklist() {
  const { estado, setEstado } = useBP();
  const grupos = [...new Set(estado.checklist.map((c) => c.grupo))];
  const set = (id: string, p: Partial<(typeof estado.checklist)[number]>) =>
    setEstado((s) => ({ ...s, checklist: s.checklist.map((c) => (c.id === id ? { ...c, ...p } : c)) }));
  const ok = estado.checklist.filter((c) => c.status === "ok").length;

  return (
    <Capitulo
      id="checklist"
      numero={8}
      titulo="O que checar antes de assinar"
      subtitulo={`${ok} de ${estado.checklist.length} itens verificados. Os itens com alerta são críticos: sem eles, nenhum valor de compra é seguro.`}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        {grupos.map((g) => (
          <Card key={g} titulo={g}>
            <div className="space-y-2">
              {estado.checklist
                .filter((c) => c.grupo === g)
                .map((c) => {
                  const st = STATUS[c.status];
                  const Icone = st.icone;
                  return (
                    <div key={c.id} className="rounded-xl border p-3">
                      <div className="flex items-start gap-2">
                        <Icone className={cn("mt-0.5 size-4 shrink-0", c.status === "ok" ? "text-emerald-500" : c.status === "risco" ? "text-rose-500" : "text-muted-foreground")} />
                        <p className="flex-1 text-sm leading-snug">
                          {c.critico && <AlertTriangle className="mr-1 inline size-3.5 -translate-y-px text-amber-500" aria-label="Crítico" />}
                          {c.texto}
                        </p>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                        {(Object.keys(STATUS) as StatusChecklist[]).map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => set(c.id, { status: k })}
                            className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold transition", c.status === k ? STATUS[k].classe : "border-transparent text-muted-foreground hover:border-border")}
                          >
                            {STATUS[k].rotulo}
                          </button>
                        ))}
                      </div>
                      <input className="bp-input mt-2 ml-6 w-[calc(100%-1.5rem)] text-xs" placeholder="Anotação (quem vai buscar, o que foi visto...)" value={c.nota} onChange={(e) => set(c.id, { nota: e.target.value })} />
                    </div>
                  );
                })}
            </div>
          </Card>
        ))}
      </div>
    </Capitulo>
  );
}

/* ---------------------------------------------------------------- 9. Mural */

const TIPOS: { id: Registro["tipo"]; rotulo: string; icone: typeof MessageSquareText }[] = [
  { id: "nota", rotulo: "Nota", icone: MessageSquareText },
  { id: "reuniao", rotulo: "Conversa com o Antônio", icone: Handshake },
  { id: "decisao", rotulo: "Decisão", icone: Gavel },
  { id: "pendencia", rotulo: "Pendência", icone: ListTodo },
];

export function CapMural({
  registros,
  adicionar,
  remover,
  meuEmail,
}: {
  registros: Registro[];
  adicionar: (tipo: Registro["tipo"], texto: string) => Promise<boolean>;
  remover: (id: string) => Promise<boolean>;
  meuEmail: string;
}) {
  const [tipo, setTipo] = useState<Registro["tipo"]>("nota");
  const [texto, setTexto] = useState("");
  const [mostrarAlteracoes, setMostrarAlteracoes] = useState(false);
  const visiveis = registros.filter((r) => mostrarAlteracoes || r.tipo !== "alteracao");

  return (
    <Capitulo
      id="mural"
      numero={9}
      titulo="Mural da negociação"
      subtitulo="O lugar para registrar conversas com o Antônio, decisões e pendências. O que um escreve, o outro vê na hora."
    >
      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Card titulo="Novo registro" className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {TIPOS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTipo(t.id)}
                className={cn("flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-semibold", tipo === t.id ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground")}
              >
                <t.icone className="size-3.5" /> {t.rotulo}
              </button>
            ))}
          </div>
          <textarea rows={5} className="bp-input" placeholder="O que foi conversado, decidido ou precisa ser feito..." value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button
            type="button"
            disabled={!texto.trim()}
            onClick={async () => {
              if (await adicionar(tipo, texto)) setTexto("");
            }}
            className="w-full rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            Publicar no mural
          </button>
        </Card>
        <Card
          titulo="Linha do tempo"
          acao={
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={mostrarAlteracoes} onChange={(e) => setMostrarAlteracoes(e.target.checked)} /> mostrar histórico de alterações
            </label>
          }
        >
          {visiveis.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum registro ainda. Comece pela última conversa com o Antônio.</p>
          ) : (
            <ol className="relative space-y-3 border-l pl-5">
              {visiveis.map((r) => {
                const t = TIPOS.find((x) => x.id === r.tipo);
                const Icone = t?.icone ?? PencilLine;
                return (
                  <li key={r.id} className="relative">
                    <span className="absolute -left-[29px] top-1 flex size-6 items-center justify-center rounded-full border bg-card">
                      <Icone className="size-3.5 text-primary" />
                    </span>
                    <div className={cn("rounded-xl border p-3", r.tipo === "alteracao" && "bg-muted/40 py-2")}>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">{r.autor_nome ?? "?"}</span>
                        <span>{t?.rotulo ?? "Alteração"}</span>
                        <span>· {new Date(r.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
                        {r.autor_email?.toLowerCase() === meuEmail.toLowerCase() && r.tipo !== "alteracao" && (
                          <button type="button" title="Apagar" className="ml-auto text-muted-foreground hover:text-rose-500" onClick={() => remover(r.id)}>
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                      <p className={cn("mt-1 whitespace-pre-wrap text-sm", r.tipo === "alteracao" && "text-xs text-muted-foreground")}>{r.texto}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>
    </Capitulo>
  );
}

/* ---------------------------------------------------------------- 10. Orientações Executivas */

const NIVEL: Record<Nivel, { rotulo: string; classe: string; barra: string }> = {
  critico: { rotulo: "Crítico", classe: "border-rose-400/60 bg-rose-400/10 text-rose-700 dark:text-rose-300", barra: "bg-rose-500" },
  atencao: { rotulo: "Atenção", classe: "border-amber-400/60 bg-amber-400/10 text-amber-700 dark:text-amber-300", barra: "bg-amber-500" },
  ok: { rotulo: "Favorável", classe: "border-emerald-400/60 bg-emerald-400/10 text-emerald-700 dark:text-emerald-300", barra: "bg-emerald-500" },
};

export function CapOrientacoes() {
  const { estado, setEstado } = useBP();
  const parecer = parecerViabilidade(estado);
  const orientacoes = gerarOrientacoes(estado);
  const cor =
    parecer.veredito === "viavel" ? "from-emerald-500/15" : parecer.veredito === "condicional" ? "from-amber-500/15" : "from-rose-500/15";

  return (
    <Capitulo
      id="orientacoes"
      numero={10}
      titulo="Orientações Executivas"
      subtitulo="O parecer e as orientações se recalculam sempre que um número muda no BI. Cada orientação tem um espaço para a anotação de vocês."
    >
      <div className={cn("bp-card overflow-hidden bg-gradient-to-br to-transparent p-5 md:p-6", cor)} data-tour="parecer">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Parecer de viabilidade</p>
        <h3 className="mt-1 text-xl font-bold md:text-2xl">{parecer.titulo}</h3>
        <p className="mt-2 max-w-4xl leading-relaxed text-muted-foreground">{parecer.resumo}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border bg-card/70 p-3">
            <p className="text-xs text-muted-foreground">Pedido do Antônio</p>
            <p className="bp-num font-display text-lg font-bold">{moeda(estado.negociacao.precoPedido)}</p>
          </div>
          <div className="rounded-xl border bg-card/70 p-3">
            <p className="text-xs text-muted-foreground">Preço recomendado pelos números</p>
            <p className="bp-num font-display text-lg font-bold text-primary">{moeda(parecer.precoRecomendado)}</p>
          </div>
          <div className="rounded-xl border bg-card/70 p-3">
            <p className="text-xs text-muted-foreground">Teto para retorno em {estado.negociacao.paybackAlvoMeses} meses</p>
            <p className="bp-num font-display text-lg font-bold">{moeda(parecer.precoTeto)}</p>
          </div>
        </div>
        <div className="mt-5 space-y-3">
          {parecer.passos.map((p) => (
            <div key={p.titulo}>
              <p className="font-semibold">{p.titulo}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">{p.texto}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {orientacoes.map((o) => {
          const nv = NIVEL[o.nivel];
          return (
            <article key={o.id} className="bp-card relative overflow-hidden p-5">
              <span className={cn("absolute inset-y-0 left-0 w-1.5", nv.barra)} />
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold">{o.titulo}</h3>
                <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold", nv.classe)}>{nv.rotulo}</span>
              </div>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-primary">Diretriz estratégica</dt>
                  <dd className="mt-0.5 font-medium">{o.diretriz}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-primary">Diagnóstico</dt>
                  <dd className="mt-0.5 leading-relaxed text-muted-foreground">{o.diagnostico}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-primary">Ação recomendada</dt>
                  <dd className="mt-0.5 leading-relaxed">{o.acao}</dd>
                </div>
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                {o.metricas.map((m) => (
                  <div key={m.rotulo} className="rounded-lg border bg-muted/50 px-2.5 py-1.5">
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{m.rotulo}</p>
                    <p className="bp-num text-sm font-bold">{m.valor}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">Impacto: </span>
                {o.impacto}
              </p>
              <textarea
                rows={2}
                className="bp-input mt-3 text-xs"
                placeholder="Anotação de vocês sobre esta orientação..."
                value={estado.notasOrientacoes[o.id] ?? ""}
                onChange={(e) => setEstado((s) => ({ ...s, notasOrientacoes: { ...s.notasOrientacoes, [o.id]: e.target.value } }))}
              />
            </article>
          );
        })}
      </div>
    </Capitulo>
  );
}
