import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Resultado } from "@/lib/beachpark/model";
import {
  capacidade,
  CENARIOS_APRESENTACAO,
  PARAMS_INVESTIDOR_PADRAO,
  resultadoArena,
  resumoEquipe,
  simularEstrutura,
  type Capacidade,
  type CenarioApresentacao,
  type Estrutura,
  type ParamsInvestidor,
  type ResultadoEstrutura,
  type ResumoEquipe,
} from "@/lib/beachpark/apresentacao/financas";
import type { Proposta, Snapshot, VersaoApresentacao } from "@/lib/beachpark/apresentacao/types";

export interface Simulacao {
  /** ocupação das locações (0 a 1); undefined = a do cenário */
  ocupacao?: number;
  fatorEquipe: number;
}

export interface ApContexto {
  versao: VersaoApresentacao;
  snap: Snapshot;
  resumo: ResumoEquipe & { alunosAtivos: number };
  proposta: Proposta;
  setProposta: (fn: (p: Proposta) => Proposta) => void;
  restaurar: () => void;
  alterado: boolean;
  cenario: CenarioApresentacao;
  setCenario: (c: CenarioApresentacao) => void;
  sim: Simulacao;
  setSim: (fn: (s: Simulacao) => Simulacao) => void;
  /** aluguel que a Equipe paga hoje à Arena e deixa de pagar após a compra */
  aluguel: number;
  arena: Record<CenarioApresentacao, Resultado>;
  cap: Record<CenarioApresentacao, Capacidade>;
  /** capacidade do cenário escolhido com os ajustes do simulador */
  capSim: Record<CenarioApresentacao, Capacidade>;
  inv: ParamsInvestidor;
  setInv: (fn: (p: ParamsInvestidor) => ParamsInvestidor) => void;
  estrutura: Estrutura;
  setEstrutura: (e: Estrutura) => void;
  estruturas: Record<Estrutura, ResultadoEstrutura>;
  irPara: (id: string) => void;
  destinatario?: string;
}

const Ctx = createContext<ApContexto | null>(null);

export function useAp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAp fora da apresentação");
  return c;
}

const porCenario = <T,>(f: (id: CenarioApresentacao) => T) =>
  Object.fromEntries(CENARIOS_APRESENTACAO.map((id) => [id, f(id)])) as Record<CenarioApresentacao, T>;

export function ProvedorAp({
  snap: original,
  versao,
  destinatario,
  onProposta,
  propostaInicial,
  irPara,
  children,
}: {
  snap: Snapshot;
  versao: VersaoApresentacao;
  destinatario?: string;
  /** só no modo do membro: guarda as condições alteradas para publicar */
  onProposta?: (p: Proposta) => void;
  /** condições já alteradas antes (ao trocar de versão e voltar) */
  propostaInicial?: Proposta;
  irPara: (id: string) => void;
  children: ReactNode;
}) {
  const [proposta, setPropostaEstado] = useState<Proposta>(propostaInicial ?? original.proposta);
  const [cenario, setCenario] = useState<CenarioApresentacao>("realista");
  const [sim, setSim] = useState<Simulacao>({ fatorEquipe: 1 });
  const [inv, setInv] = useState<ParamsInvestidor>(PARAMS_INVESTIDOR_PADRAO);
  const [estrutura, setEstrutura] = useState<Estrutura>("mutuo");

  const setProposta = (fn: (p: Proposta) => Proposta) =>
    setPropostaEstado((p) => {
      const n = fn(p);
      onProposta?.(n);
      return n;
    });

  const valor = useMemo<ApContexto>(() => {
    const snap: Snapshot = { ...original, proposta };
    const resumo = resumoEquipe(snap.equipe.meses, snap.geradoEm, snap.equipe.alunosAtivos);
    return {
      versao,
      snap,
      resumo,
      proposta,
      setProposta,
      restaurar: () => {
        setPropostaEstado(original.proposta);
        onProposta?.(original.proposta);
        setSim({ fatorEquipe: 1 });
      },
      alterado: JSON.stringify(proposta) !== JSON.stringify(original.proposta) || sim.ocupacao !== undefined || sim.fatorEquipe !== 1,
      cenario,
      setCenario,
      sim,
      setSim,
      aluguel: snap.arena.negociacao.aluguelMarcoHoje,
      arena: porCenario((id) => resultadoArena(snap.arena, id)),
      cap: porCenario((id) => capacidade(snap, id)),
      capSim: porCenario((id) => capacidade(snap, id, { ocupacao: id === cenario ? sim.ocupacao : undefined, fatorEquipe: sim.fatorEquipe })),
      inv,
      setInv,
      estrutura,
      setEstrutura,
      estruturas: {
        mutuo: simularEstrutura(snap, cenario, inv, "mutuo", sim.ocupacao),
        resultado: simularEstrutura(snap, cenario, inv, "resultado", sim.ocupacao),
        minoritario: simularEstrutura(snap, cenario, inv, "minoritario", sim.ocupacao),
      },
      irPara,
      destinatario,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [original, proposta, cenario, sim, inv, estrutura, versao, destinatario, irPara]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
