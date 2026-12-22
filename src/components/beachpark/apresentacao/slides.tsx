import type { ReactNode } from "react";
import {
  ArrowDown,
  Building2,
  CalendarClock,
  CloudRain,
  Droplets,
  FileSearch,
  Handshake,
  KeyRound,
  Landmark,
  MapPin,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Umbrella,
  Users,
  Wallet,
} from "lucide-react";
import logoEquipe from "@/assets/logo.png";
import seloBeachPark from "@/assets/beachpark-selo.png";
import { moeda, moedaCurta, pct, type Resultado } from "@/lib/beachpark/model";
import { CENARIOS_APRESENTACAO, capitalNecessario, resultadoArena, parcelaVendedor, saldoVendedor, totalObras, totalReserva, type CenarioApresentacao } from "@/lib/beachpark/apresentacao/financas";
import { cn } from "@/lib/utils";
import { useAp } from "./contexto";
import { Cilindro, Contador, Medidor, Revelar, Slide, TituloAnimado, Vidro } from "./efeitos";
import { BarraUsos, BarrasH, GraficoCapacidade, GraficoHistorico, Legenda } from "./graficos";

/* ------------------------------------------------------------------ peças comuns */

export const NOME_CENARIO: Record<CenarioApresentacao, string> = { otimista: "Otimista", realista: "Realista", conservador: "Conservador" };
const DESC_CENARIO: Record<CenarioApresentacao, string> = {
  otimista: "Arena quase cheia o ano todo, com todos os custos.",
  realista: "Ocupação de uma arena bem gerida, com inverno e férias mais fracos.",
  conservador: "Primeiro ano de transição: reforma, clientes migrando, bar se ajustando.",
};
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const mesLongo = (m: string) => `${MESES_LONGOS[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`;
export const vezes = (v: number) => (Number.isFinite(v) ? `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}×` : "∞");
const fmtMoeda = (v: number) => moeda(Math.round(v));
const fmtCurta = (v: number) => moedaCurta(v);
const fmtPct = (v: number) => pct(v);
const fmtInt = (v: number) => Math.round(v).toLocaleString("pt-BR");

function Cabecalho({ eyebrow, titulo, sub, className }: { eyebrow: string; titulo: string; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("max-w-4xl", className)}>
      <Revelar>
        <p className="ap-eyebrow">{eyebrow}</p>
      </Revelar>
      <TituloAnimado texto={titulo} className="mt-3 text-[clamp(2rem,4.4vw,3.6rem)]" atraso={120} />
      {sub && (
        <Revelar d={420}>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-[color:var(--ap-ink-2)] md:text-lg">{sub}</p>
        </Revelar>
      )}
    </div>
  );
}

function Kpi({ rotulo, valor, formato, nota, d = 0, tom, icone, compacto }: { rotulo: string; valor: number; formato: (v: number) => string; nota?: string; d?: number; tom?: "safira" | "ouro"; icone?: ReactNode; compacto?: boolean }) {
  return (
    <Revelar d={d}>
      <Vidro tom={tom} className="h-full p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--ap-ink-3)]">{rotulo}</p>
          {icone && <span className="text-[color:var(--ap-ink-3)]">{icone}</span>}
        </div>
        <p className={cn("ap-display mt-3 whitespace-nowrap font-extrabold", compacto ? "text-[1.7rem] 2xl:text-[2rem]" : "text-3xl md:text-[2.15rem]")}>
          <Contador valor={valor} formato={formato} />
        </p>
        {nota && <p className="mt-1.5 text-sm text-[color:var(--ap-ink-2)]">{nota}</p>}
      </Vidro>
    </Revelar>
  );
}

function SeletorCenario({ className }: { className?: string }) {
  const { cenario, setCenario } = useAp();
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role="radiogroup" aria-label="Cenário">
      {CENARIOS_APRESENTACAO.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={cenario === c} data-ativo={cenario === c} className="ap-pilula" onClick={() => setCenario(c)}>
          {NOME_CENARIO[c]}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Capa */

export function SlideCapa() {
  const { versao, resumo, cap, proposta, estruturas, irPara } = useAp();
  const sicoob = versao === "sicoob";
  const mutuo = estruturas.mutuo;
  return (
    <Slide id="capa" rotulo="Capa">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div>
          <Revelar>
            <span className="ap-pilula">
              <Sparkles className="size-3.5" />
              {sicoob ? "Proposta de crédito · Sicoob · Confidencial" : "Oportunidade de investimento · Confidencial"}
            </span>
          </Revelar>
          <TituloAnimado
            texto={sicoob ? "A Arena Beach Park, nas mãos de quem **já enche as quadras.**" : "Uma arena com movimento, à espera de **quem já provou que sabe operar.**"}
            className="mt-6 text-[clamp(2.6rem,6.4vw,5.6rem)]"
            atraso={150}
          />
          <Revelar d={700}>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[color:var(--ap-ink-2)] md:text-xl">
              {sicoob
                ? `Marco Roza propõe comprar a Arena Beach Park, em Maringá, com um crédito de ${moedaCurta(proposta.sicoob.valor)}. A conta se apoia em três anos de resultados reais da Equipe Marco Roza.`
                : "A Arena Beach Park, em Maringá, está à venda. Marco Roza, que já dá aulas lá, quer comprar e operar. Aqui estão os números e as formas de participar."}
            </p>
          </Revelar>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <Kpi rotulo="Equipe em 3 anos" valor={resumo.receitaTotal} formato={fmtCurta} nota="recebidos de alunos" d={900} />
            {sicoob ? (
              <>
                <Kpi rotulo="Crédito pedido" valor={proposta.sicoob.valor} formato={fmtCurta} nota="entrada, obras e reserva" d={1000} />
                <Kpi rotulo="Cobertura" valor={cap.realista.dscr} formato={vezes} nota="geração ÷ parcelas, realista" d={1100} tom="safira" />
              </>
            ) : (
              <>
                <Kpi rotulo="A partir de" valor={capitalNecessario(proposta, "complemento")} formato={fmtCurta} nota="de capital necessário" d={1000} />
                <Kpi rotulo="Retorno ao ano" valor={mutuo.tirAnual ?? 0} formato={(v) => pct(v, 1)} nota="no empréstimo privado" d={1100} tom="safira" />
              </>
            )}
          </div>
        </div>
        <Revelar d={500} className="ap-noprint relative mx-auto aspect-square w-full max-w-[420px]">
          <div className="absolute inset-0 rounded-full ap-orbe-copiloto opacity-60 blur-2xl" />
          <Vidro className="absolute inset-4 flex flex-col items-center justify-center gap-5 p-10" style={{ borderRadius: "9999px" }}>
            <img src={logoEquipe} alt="Equipe Marco Roza" className="size-28 drop-shadow-2xl md:size-36" />
            <span className="ap-display text-2xl font-black text-[color:var(--ap-ink-3)]">+</span>
            <img src={seloBeachPark} alt="Beach Park Maringá" className="h-20 rounded-2xl object-cover shadow-2xl md:h-24" />
          </Vidro>
        </Revelar>
      </div>
      <Revelar d={1400} className="ap-noprint mt-14 flex justify-center">
        <button type="button" onClick={() => irPara("quem")} className="ap-pilula animate-bounce">
          <ArrowDown className="size-3.5" /> Começar
        </button>
      </Revelar>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Quem */

export function SlideQuem() {
  const { versao, resumo } = useAp();
  const anos = resumo.porAno;
  return (
    <Slide id="quem" rotulo="Quem é o Marco Roza">
      <Cabecalho
        eyebrow={versao === "sicoob" ? "01 · Quem pede o crédito" : "01 · Quem vai operar"}
        titulo="Três anos de **resultado comprovado.**"
        sub={`A Equipe Marco Roza começou em ${mesLongo(resumo.inicio)}. Os números abaixo saem direto do sistema de gestão da Equipe, ${versao === "sicoob" ? "mês a mês" : "por trimestre"}.`}
      />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi compacto rotulo="Recebido" valor={resumo.receitaTotal} formato={fmtCurta} nota={`em ${resumo.mesesOperando} meses`} icone={<Wallet className="size-4" />} d={0} />
        <Kpi compacto rotulo="Sobra" valor={resumo.saldoTotal} formato={fmtCurta} nota="depois das despesas" icone={<PiggyBank className="size-4" />} d={80} />
        <Kpi compacto rotulo="Margem" valor={resumo.margem} formato={fmtPct} nota="sobra ÷ receita" icone={<TrendingUp className="size-4" />} d={160} />
        <Kpi compacto rotulo="Recebimento" valor={resumo.recebimento} formato={(v) => pct(v, 1)} nota="do que foi faturado" icone={<ShieldCheck className="size-4" />} d={240} />
        <Kpi compacto rotulo="Meses no vermelho" valor={resumo.mesesNegativos} formato={fmtInt} nota="desde o primeiro mês" icone={<Trophy className="size-4" />} d={320} tom="safira" />
        <Kpi compacto rotulo="Alunos ativos" valor={resumo.alunosAtivos} formato={fmtInt} nota="hoje, no sistema" icone={<Users className="size-4" />} d={400} />
      </div>
      <Revelar d={300} className="mt-6">
        <Vidro className="p-5 md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">Receita e despesa da Equipe</h3>
              <p className="text-sm text-[color:var(--ap-ink-2)]">Passe o mouse para ver cada {versao === "sicoob" ? "mês" : "trimestre"}. O último pode estar em andamento.</p>
            </div>
            <Legenda itens={[{ cor: "var(--ap-s-equipe)", rotulo: "Receita recebida" }, { cor: "var(--ap-s-divida)", rotulo: "Despesa paga" }]} />
          </div>
          <div className="mt-4">
            <GraficoHistorico meses={resumo.meses} trimestral={versao === "investidores"} />
          </div>
        </Vidro>
      </Revelar>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {anos.map((a, i) => (
          <Revelar key={a.ano} d={200 + i * 120}>
            <Vidro className="flex items-center justify-between gap-4 p-5">
              <div>
                <p className="ap-display text-2xl font-extrabold">{a.ano}</p>
                <p className="text-xs text-[color:var(--ap-ink-3)]">{a.parcial ? `${a.meses} meses${a.ano === anos[anos.length - 1].ano ? ", em andamento" : ""}` : "ano completo"}</p>
              </div>
              <div className="text-right">
                <p className="ap-num text-lg font-bold">{moedaCurta(a.saldoMedio)}<span className="text-sm font-medium text-[color:var(--ap-ink-3)]">/mês</span></p>
                <p className="text-xs text-[color:var(--ap-ink-2)]">sobra média · {moedaCurta(a.receita)} recebidos</p>
              </div>
            </Vidro>
          </Revelar>
        ))}
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Arena */

export function SlideArena() {
  const { versao, aluguel } = useAp();
  return (
    <Slide id="arena" rotulo="A oportunidade">
      <Cabecalho
        eyebrow="02 · A oportunidade"
        titulo="Uma arena com movimento e **sem resultado.**"
        sub="A Arena Beach Park tem público, marca e localização. Falta quem transforme esse movimento em resultado."
      />
      <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Revelar d={200}>
          <Vidro className="h-full p-6 md:p-8">
            <img src={seloBeachPark} alt="Beach Park Maringá" className="h-32 w-full rounded-2xl bg-[#172118] object-contain" />
            <ul className="mt-6 space-y-4">
              {[
                { i: <MapPin className="size-5" />, t: "6 quadras de areia em Maringá - PR", s: "\"Sua praia no coração da cidade\"" },
                { i: <Users className="size-5" />, t: "5,1 mil seguidores no Instagram", s: "@beachparkmaringa, em dezembro de 2026" },
                { i: <Trophy className="size-5" />, t: "Ligas, torneios e day use", s: "além de happy hour, aniversários e eventos" },
              ].map((x, k) => (
                <li key={k} className="flex gap-3">
                  <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[color:var(--ap-gold)]">{x.i}</span>
                  <span>
                    <span className="block font-semibold">{x.t}</span>
                    <span className="block text-sm text-[color:var(--ap-ink-2)]">{x.s}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Vidro>
        </Revelar>
        <div className="grid gap-5">
          <Revelar d={320}>
            <Vidro className="p-6 md:p-8">
              <p className="ap-eyebrow">Por que está à venda</p>
              <p className="mt-3 text-lg leading-relaxed">
                O investidor que montou a Arena quer sair. O espaço tem movimento, mas a gestão atual não transforma esse movimento em resultado. <strong>Foi ele quem procurou o Marco.</strong>
              </p>
            </Vidro>
          </Revelar>
          <Revelar d={440}>
            <Vidro tom="safira" className="p-6 md:p-8">
              <p className="ap-eyebrow text-white/70">O Marco já é de casa</p>
              <ul className="mt-4 space-y-3 text-base">
                <li className="flex gap-3"><KeyRound className="mt-0.5 size-5 shrink-0" />A Equipe Marco Roza dá aulas dentro da Arena de segunda a sexta.</li>
                <li className="flex gap-3"><Users className="mt-0.5 size-5 shrink-0" />Ele conhece alunos, ligas, professores e a rotina da operação por dentro.</li>
                <li className="flex gap-3"><PiggyBank className="mt-0.5 size-5 shrink-0" />O aluguel de {moeda(aluguel)} por mês que a Equipe paga hoje vira economia depois da compra.</li>
              </ul>
            </Vidro>
          </Revelar>
          {versao === "investidores" && (
            <Revelar d={560}>
              <Vidro tom="ouro" className="p-5">
                <p className="text-sm text-[color:var(--ap-ink-2)]">Quem compra não é um investidor de fora aprendendo o negócio. É o operador que já ocupa a Arena todos os dias úteis.</p>
              </Vidro>
            </Revelar>
          )}
        </div>
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ O plano (Sicoob) */

export function SlidePlano() {
  const { proposta } = useAp();
  return (
    <Slide id="plano" rotulo="O plano">
      <Cabecalho eyebrow="03 · O plano" titulo={`O que os **${moedaCurta(proposta.sicoob.valor)}** compram.`} sub="Cada real do crédito tem destino. O restante do preço é a proposta de parcelamento direto com o vendedor." />
      <Revelar d={300} className="mt-10">
        <Vidro className="p-6 md:p-8">
          <BarraUsos usos={proposta.usos} />
        </Vidro>
      </Revelar>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <Revelar d={400}>
          <Vidro className="h-full p-6">
            <Handshake className="size-6 text-[color:var(--ap-gold)]" />
            <h3 className="mt-3 text-lg font-bold">A compra</h3>
            <p className="mt-2 text-sm leading-relaxed text-[color:var(--ap-ink-2)]">
              Preço de <strong className="text-[color:var(--ap-ink)]">{moeda(proposta.preco)}</strong>: entrada de {moeda(proposta.entrada)} com o crédito e {moeda(saldoVendedor(proposta))} em {proposta.parcelasVendedor} parcelas de{" "}
              <strong className="text-[color:var(--ap-ink)]">{moeda(parcelaVendedor(proposta))}</strong> direto com o vendedor{proposta.jurosVendedorPct === 0 ? ", sem juros" : `, com juros de ${proposta.jurosVendedorPct.toLocaleString("pt-BR")}% ao mês`}.
            </p>
            <p className="mt-3 text-xs text-[color:var(--ap-ink-3)]">Condições com o vendedor em negociação.</p>
          </Vidro>
        </Revelar>
        <Revelar d={500}>
          <Vidro className="h-full p-6">
            <Droplets className="size-6 text-sky-300" />
            <h3 className="mt-3 text-lg font-bold">Drenagem</h3>
            <p className="mt-2 text-sm leading-relaxed text-[color:var(--ap-ink-2)]">Hoje a areia segura água e as quadras param depois de cada chuva. A drenagem é a primeira obra e acontece durante a carência.</p>
          </Vidro>
        </Revelar>
        <Revelar d={600}>
          <Vidro className="h-full p-6">
            <Umbrella className="size-6 text-[color:var(--ap-s-arena)]" />
            <h3 className="mt-3 text-lg font-bold">Cobertura e reserva</h3>
            <p className="mt-2 text-sm leading-relaxed text-[color:var(--ap-ink-2)]">
              Uma quadra coberta mantém aulas e locações mesmo com chuva. Esse ganho <strong className="text-[color:var(--ap-ink)]">não entrou nas contas</strong>. A reserva de {moeda(totalReserva(proposta))} dá fôlego aos primeiros meses.
            </p>
          </Vidro>
        </Revelar>
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Quanto é preciso (investidores) */

export function SlideQuanto() {
  const { proposta, inv, setInv } = useAp();
  const opcoes = [
    {
      id: "complemento" as const,
      titulo: "Com parcelamento do vendedor",
      valor: capitalNecessario(proposta, "complemento"),
      itens: [...proposta.usos.map((u) => ({ n: u.nome, v: u.valor }))],
      nota: `O restante, ${moeda(saldoVendedor(proposta))}, em ${proposta.parcelasVendedor}× de ${moeda(parcelaVendedor(proposta))} direto com o vendedor.`,
    },
    {
      id: "avista" as const,
      titulo: "Compra à vista",
      valor: capitalNecessario(proposta, "avista"),
      itens: [
        { n: "Preço da Arena", v: proposta.preco },
        { n: "Obras (drenagem e cobertura)", v: totalObras(proposta) },
        { n: "Reserva de capital de giro", v: totalReserva(proposta) },
      ],
      nota: "Sem parcelas ao vendedor: mais capital no começo e nenhuma dívida com ele.",
    },
  ];
  return (
    <Slide id="quanto" rotulo="Quanto é preciso">
      <Cabecalho eyebrow="03 · Quanto é preciso" titulo="Duas formas de **fechar a compra.**" sub="Escolha uma. As formas de participar, mais adiante, usam o valor escolhido aqui." />
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {opcoes.map((o, i) => {
          const ativo = inv.modo === o.id;
          return (
            <Revelar key={o.id} d={200 + i * 150}>
              <button type="button" aria-pressed={ativo} onClick={() => setInv((p) => ({ ...p, modo: o.id }))} className="block h-full w-full text-left">
                <Vidro tom={ativo ? "safira" : undefined} className={cn("h-full p-6 md:p-8", ativo && "ring-2 ring-white/60")}>
                  <p className="ap-eyebrow">{o.titulo}</p>
                  <p className="ap-display mt-3 text-5xl font-black">
                    <Contador valor={o.valor} formato={fmtCurta} />
                  </p>
                  <ul className="mt-5 space-y-2 text-sm">
                    {o.itens.map((it) => (
                      <li key={it.n} className="flex justify-between gap-3 border-b border-white/10 pb-2">
                        <span className="text-[color:var(--ap-ink-2)]">{it.n}</span>
                        <span className="ap-num font-semibold">{moeda(it.v)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-sm text-[color:var(--ap-ink-2)]">{o.nota}</p>
                </Vidro>
              </button>
            </Revelar>
          );
        })}
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Números da Arena */

export function SlideArenaNumeros() {
  const { arena, cenario, setCenario, aluguel, snap, versao } = useAp();
  const r = arena[cenario];
  const p = resultadoArena(snap.arena, "planilha");
  const sem = snap.arena.premissas.semanasMes;
  const linhas = (x: Resultado) => [
    x.gradeSemanal.locacao * sem + x.gradeSemanal.confirmar18h * sem,
    x.gradeSemanal.ligas * sem,
    x.fdsMensal,
    x.clubeMensal,
    x.placasMensal,
    x.barMensal,
    x.gradeSemanal.dayuse * sem,
    x.gradeSemanal.eventos * sem,
  ];
  const rotulos = ["Locações", "Ligas", "Fim de semana", "Clube", "Placas", "Bar (lucro)", "Day use", "Eventos"];
  const vr = linhas(r);
  const vp = linhas(p);
  const fontes = rotulos
    .map((rotulo, i) => ({ rotulo, valor: vr[i], ref: vp[i] }))
    .filter((f) => f.valor > 0 || f.ref > 0);
  const totalProjecao = vp.reduce((a, b) => a + b, 0);
  const totalCenario = vr.reduce((a, b) => a + b, 0);
  return (
    <Slide id="arena-numeros" rotulo="Quanto a Arena gera">
      <Cabecalho
        eyebrow={versao === "sicoob" ? "04 · A Arena em números" : "04 · A Arena em números"}
        titulo="Quanto a Arena gera, **sem otimismo.**"
        sub="O dono atual não abriu os números. O Marco projetou a Arena com o que conhece da operação, e o estudo aplicou os descontos que a projeção não tinha: ocupação real, meses fracos, impostos, taxas e equipe."
      />
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {CENARIOS_APRESENTACAO.map((id, i) => {
          const x = arena[id];
          const lucro = x.lucroMensal - aluguel;
          const ativo = id === cenario;
          return (
            <Revelar key={id} d={200 + i * 120}>
              <button type="button" aria-pressed={ativo} onClick={() => setCenario(id)} className="block h-full w-full text-left">
                <Vidro tom={ativo ? "safira" : undefined} className={cn("h-full p-6 transition", ativo ? "ring-2 ring-white/50" : "opacity-80 hover:opacity-100")}>
                  <div className="flex items-center justify-between">
                    <p className="ap-display text-xl font-bold">{NOME_CENARIO[id]}</p>
                    <span className="ap-pilula !py-0.5 text-[11px]">{pct(x.cenario.ocupacaoLocacao)} das locações</span>
                  </div>
                  <p className="mt-1 text-sm text-[color:var(--ap-ink-2)]">{DESC_CENARIO[id]}</p>
                  <p className="mt-5 text-xs uppercase tracking-wider text-[color:var(--ap-ink-3)]">Lucro da Arena por mês</p>
                  <p className="ap-display text-4xl font-black">
                    <Contador valor={lucro} formato={fmtMoeda} />
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-[color:var(--ap-ink-3)]">Receita média</dt>
                      <dd className="ap-num font-semibold">{moeda(x.receitaMedia)}</dd>
                    </div>
                    <div>
                      <dt className="text-[color:var(--ap-ink-3)]">Custos e impostos</dt>
                      <dd className="ap-num font-semibold">{moeda(x.custosTotais + x.impostos + x.taxasCartao)}</dd>
                    </div>
                  </dl>
                </Vidro>
              </button>
            </Revelar>
          );
        })}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Revelar d={300}>
          <Vidro className="h-full p-6">
            <h3 className="text-lg font-bold">De onde vem a receita</h3>
            <p className="mb-4 text-sm text-[color:var(--ap-ink-2)]">Projeção do Marco para um mês cheio e quanto dela entra na conta do cenário {NOME_CENARIO[cenario].toLowerCase()}.</p>
            <BarrasH itens={fontes} cor="var(--ap-s-arena)" rotuloRef="Projeção" rotuloValor={NOME_CENARIO[cenario]} />
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-t border-white/10 pt-3 text-sm font-semibold sm:grid-cols-[minmax(110px,160px)_1fr_auto_auto]">
              <span>Total do mês</span>
              <span className="hidden sm:block" />
              <span className="ap-num w-[4.5rem] sm:w-24 whitespace-nowrap text-right text-[color:var(--ap-ink-3)]">{moedaCurta(totalProjecao)}</span>
              <span className="ap-num w-[4.5rem] sm:w-24 whitespace-nowrap text-right">{moedaCurta(totalCenario)}</span>
            </div>
          </Vidro>
        </Revelar>
        <Revelar d={420}>
          <Vidro className="h-full p-6">
            <h3 className="text-lg font-bold">O que já está descontado</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[color:var(--ap-ink-2)]">
              <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-[color:var(--ap-pos)]" />Ocupação de {pct(r.cenario.ocupacaoLocacao)} nas locações, não 100%</li>
              <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-[color:var(--ap-pos)]" />{r.cenario.mesesFracos} meses fracos com {pct(r.cenario.quedaMesesFracos)} de queda</li>
              <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-[color:var(--ap-pos)]" />Impostos de {r.cenario.impostoPct}% e taxas de cartão e Pix de {r.cenario.taxaCartaoPct}%</li>
              <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-[color:var(--ap-pos)]" />Aluguel do terreno, equipe, manutenção, seguro e reserva</li>
            </ul>
            <p className="mt-4 text-xs text-[color:var(--ap-ink-3)]">O lucro da Arena não inclui a economia de {moeda(aluguel)} de aluguel da Equipe: ela entra na conta da Equipe.</p>
          </Vidro>
        </Revelar>
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Capacidade de pagamento (Sicoob) */

export function SlideCapacidade() {
  const { cap, cenario, setCenario, aluguel, resumo } = useAp();
  const c = cap[cenario];
  const equipeSem = c.equipe + aluguel;
  const cobre = Math.min(1, equipeSem / c.servicoPico);
  return (
    <Slide id="capacidade" rotulo="Capacidade de pagamento">
      <Cabecalho
        eyebrow="05 · A conta que importa"
        titulo={`Quem paga as parcelas: **a Equipe sozinha cobre ${pct(cobre)}.**`}
        sub={`A Equipe fatura em média ${moeda(Math.round(resumo.media12.receita / 100) * 100)} por mês. Pagos a locação das quadras e o contador, sobram ${moeda(c.equipe)}. Depois da compra, ela ainda deixa de pagar ${moeda(aluguel)} de aluguel. A Arena só precisa completar o resto.`}
      />
      <div className="mt-10 grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <Revelar d={200}>
          <Vidro className="h-full p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold">Geração por mês contra as parcelas</h3>
              <Legenda
                itens={[
                  { cor: "var(--ap-s-equipe)", rotulo: "Equipe Marco Roza" },
                  { cor: "var(--ap-s-arena)", rotulo: "Arena Beach Park" },
                  { cor: "var(--ap-s-divida)", rotulo: "Parcelas Sicoob + vendedor", tracejado: true },
                ]}
              />
            </div>
            <div className="mt-4">
              <GraficoCapacidade
                onEscolher={(id) => setCenario(id as CenarioApresentacao)}
                itens={CENARIOS_APRESENTACAO.map((id) => ({
                  id,
                  rotulo: NOME_CENARIO[id],
                  equipe: cap[id].equipe + aluguel,
                  arena: cap[id].arena - aluguel,
                  servico: cap[id].servicoPico,
                  destaque: id === cenario,
                }))}
              />
            </div>
            <p className="mt-2 text-xs text-[color:var(--ap-ink-3)]">Parcelas no mês de maior peso, quando Sicoob e vendedor correm juntos. Clique num cenário para destacar.</p>
          </Vidro>
        </Revelar>
        <div className="flex flex-col gap-5 sm:flex-row xl:flex-col [&>*]:flex-1">
          <Revelar d={320}>
            <Vidro className="flex h-full items-center gap-5 p-6">
              <Cilindro nivel={cobre} cor="#6b74ff" className="!h-44 !w-16 shrink-0" rotulo={`A Equipe cobre ${pct(cobre)} das parcelas`} />
              <div>
                <p className="ap-display text-4xl font-black">
                  <Contador valor={cobre} formato={fmtPct} />
                </p>
                <p className="mt-1 text-sm text-[color:var(--ap-ink-2)]">das parcelas cobertas só pela Equipe, sem contar a Arena.</p>
              </div>
            </Vidro>
          </Revelar>
          <Revelar d={440}>
            <Vidro tom="safira" className="h-full p-6 text-center">
              <p className="ap-eyebrow text-white/70">Índice de cobertura · {NOME_CENARIO[cenario]}</p>
              <Medidor
                valor={c.dscr}
                className="mx-auto mt-2 w-full max-w-[240px]"
                faixas={[
                  { ate: 1, cor: "#fb7185" },
                  { ate: 1.25, cor: "#fbbf24" },
                  { ate: 99, cor: "#34d399" },
                ]}
              />
              <p className="ap-display -mt-4 text-4xl font-black">
                <Contador valor={c.dscr} formato={vezes} />
              </p>
              <p className="mt-1 text-sm text-white/80">Geração ÷ parcelas. Acima de 1,0× a conta fecha.</p>
            </Vidro>
          </Revelar>
        </div>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <Kpi rotulo="Sobra depois das parcelas" valor={c.sobra} formato={fmtMoeda} nota={`por mês, cenário ${NOME_CENARIO[cenario].toLowerCase()}`} d={200} />
        <Kpi rotulo="A Arena precisa gerar" valor={Math.max(0, c.arenaNecessaria - aluguel)} formato={fmtMoeda} nota={`por mês, ${pct(c.ocupacaoNecessaria)} de ocupação média`} d={300} />
        <Kpi rotulo="Caixa mais baixo" valor={c.caixaMinimo} formato={fmtMoeda} nota={c.caixaMinimo >= 0 ? `nunca fica negativo · mês ${c.mesCaixaMinimo}` : `no mês ${c.mesCaixaMinimo}`} d={400} tom={c.caixaMinimo >= 0 ? undefined : "ouro"} />
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Riscos */

export function SlideRiscos() {
  const { versao, cap, aluguel } = useAp();
  const cons = cap.conservador;
  const sicoob = versao === "sicoob";
  const itens = [
    {
      i: <FileSearch className="size-5" />,
      r: "Os números da Arena são estimados",
      p: `O dono atual não abriu os números. Por isso a decisão usa o cenário realista, com descontos. E a Equipe sozinha cobre ${pct(Math.min(1, (cap.realista.equipe + aluguel) / cap.realista.servicoPico))} das parcelas.`,
    },
    {
      i: <Building2 className="size-5" />,
      r: "O terreno é alugado",
      p: "A compra é da operação e das benfeitorias. O contrato do terreno foi renovado por mais 3 anos em agosto de 2026. A compra só fecha com o proprietário de acordo com a transferência.",
    },
    {
      i: <Landmark className="size-5" />,
      r: "Dívidas da gestão atual",
      p: "A proposta é comprar só os ativos, não a empresa. Dívidas e processos da gestão atual ficam com o vendedor.",
    },
    {
      i: <CloudRain className="size-5" />,
      r: "Chuva e drenagem",
      p: `A drenagem é a primeira obra, paga com ${sicoob ? "o crédito" : "o capital"}, durante a carência. A quadra coberta mantém aulas mesmo com chuva.`,
    },
    {
      i: <Users className="size-5" />,
      r: "Perda de clientes na troca de dono",
      p: "O Marco já opera dentro da Arena e conhece alunos, ligas e professores. Não é um comprador de fora.",
    },
    {
      i: <CalendarClock className="size-5" />,
      r: "Primeiro ano mais fraco",
      p:
        cons.sobra >= 0
          ? `Reserva de ${moedaCurta(cons.caixaInicial)} e carência no começo. No cenário conservador, ainda sobram ${moeda(cons.sobra)} por mês.`
          : `Reserva de ${moedaCurta(cons.caixaInicial)} e carência no começo. No cenário conservador faltam ${moeda(-cons.sobra)} por mês, cobertos pela reserva por ${Math.max(1, Math.floor(cons.caixaInicial / -cons.sobra))} meses.`,
    },
  ];
  return (
    <Slide id="riscos" rotulo="Riscos">
      <Cabecalho eyebrow={sicoob ? "07 · Riscos" : "06 · Riscos"} titulo="O que pode dar errado e **como está coberto.**" />
      <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {itens.map((x, k) => (
          <Revelar key={x.r} d={150 + k * 90}>
            <Vidro className="h-full p-6">
              <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-[#2a35c8] to-[#de392a] text-white shadow-lg">{x.i}</span>
              <h3 className="mt-4 text-lg font-bold">{x.r}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--ap-ink-2)]">{x.p}</p>
            </Vidro>
          </Revelar>
        ))}
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Pedido (Sicoob) */

export function SlidePedido() {
  const { proposta, cap } = useAp();
  const s = proposta.sicoob;
  return (
    <Slide id="pedido" rotulo="O pedido">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <Revelar>
            <p className="ap-eyebrow">08 · O pedido</p>
          </Revelar>
          <Revelar d={150}>
            <p className="ap-display ap-titulo-grad mt-4 whitespace-nowrap text-[clamp(3.4rem,8.5vw,7.5rem)] font-black leading-none">
              <Contador valor={s.valor} formato={fmtCurta} duracao={2000} />
            </p>
          </Revelar>
          <TituloAnimado texto="de crédito para a Arena Beach Park **ganhar o dono que ela precisa.**" className="mt-4 text-[clamp(1.6rem,3vw,2.6rem)]" atraso={300} />
          <Revelar d={700} className="mt-8 flex flex-wrap gap-2">
            <span className="ap-pilula">Prazo sugerido: {s.prazoMeses} meses</span>
            <span className="ap-pilula">Carência: {s.carenciaMeses} meses, durante a obra</span>
            <span className="ap-pilula">Taxa: a definir com o Sicoob</span>
            <span className="ap-pilula">Parcela estimada: {moeda(cap.realista.parcelaSicoob)}</span>
          </Revelar>
        </div>
        <div className="grid gap-4">
          <Revelar d={400}>
            <Vidro className="p-6">
              <h3 className="text-lg font-bold">Garantias para conversar</h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[color:var(--ap-ink-2)]">
                <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-[color:var(--ap-pos)]" />Recebimentos da Equipe e da Arena centralizados no Sicoob (maquininhas e Pix)</li>
                <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-[color:var(--ap-pos)]" />Aval de Marco Roza</li>
                <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-[color:var(--ap-pos)]" />Benfeitorias e equipamentos da Arena</li>
              </ul>
            </Vidro>
          </Revelar>
          <Revelar d={520}>
            <Vidro tom="safira" className="ap-brilho p-6">
              <p className="ap-eyebrow text-white/70">Em uma frase</p>
              <p className="mt-2 text-lg font-semibold leading-snug">
                Mesmo que a Arena só empate, a Equipe sozinha paga a maior parte das parcelas. No cenário realista, sobram {moeda(cap.realista.sobra)} por mês.
              </p>
            </Vidro>
          </Revelar>
          <Revelar d={640}>
            <div className="flex items-center gap-4 px-1">
              <img src={logoEquipe} alt="" className="size-14" />
              <div>
                <p className="font-bold">Marco Roza</p>
                <p className="text-sm text-[color:var(--ap-ink-2)]">Equipe Marco Roza · Maringá - PR</p>
              </div>
            </div>
          </Revelar>
        </div>
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Próximos passos (investidores) */

export function SlideProximos() {
  const passos = [
    { t: "Confidencialidade", s: "Acordo assinado antes de qualquer número. Você já está nesta etapa." },
    { t: "Conhecer a Arena", s: "Visita ao espaço com o Marco e conversa sobre a operação." },
    { t: "Escolher a forma", s: "Valor, prazo e estrutura combinados em uma proposta por escrito." },
    { t: "Checagem", s: "Contrato do terreno, certidões, faturamento real e laudo da drenagem." },
    { t: "Assinatura", s: "Contrato de investimento e compra dos ativos da Arena." },
  ];
  return (
    <Slide id="proximos" rotulo="Próximos passos">
      <Cabecalho eyebrow="07 · Próximos passos" titulo="Do primeiro café **à assinatura.**" />
      <ol className="relative mt-12 grid gap-4 md:grid-cols-5">
        <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-[#6b74ff] via-white/30 to-[#de392a] md:block" />
        {passos.map((p, k) => (
          <Revelar as="li" key={p.t} d={150 + k * 120} className="relative">
            <span className="relative z-10 grid size-12 place-items-center rounded-full border border-white/30 bg-[#0b0f33] font-bold shadow-xl">{k + 1}</span>
            <Vidro className="mt-4 p-5">
              <h3 className="font-bold">{p.t}</h3>
              <p className="mt-1.5 text-sm text-[color:var(--ap-ink-2)]">{p.s}</p>
            </Vidro>
          </Revelar>
        ))}
      </ol>
      <Revelar d={900} className="mt-12">
        <div className="flex items-center gap-4">
          <img src={logoEquipe} alt="" className="size-14" />
          <div>
            <p className="font-bold">Marco Roza</p>
            <p className="text-sm text-[color:var(--ap-ink-2)]">Equipe Marco Roza · Maringá - PR</p>
          </div>
        </div>
      </Revelar>
    </Slide>
  );
}

export { SeletorCenario };
