// Apresentação aberta por link individual (/ap/:token). Sem login: o token é validado
// no banco pela função beachpark_abrir_apresentacao, que também registra o acesso.

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { LockKeyhole } from "lucide-react";
import logoEquipe from "@/assets/logo.png";
import { abrirLink } from "@/lib/beachpark/apresentacao/store";
import type { AberturaLink } from "@/lib/beachpark/apresentacao/types";
import { Deck } from "@/components/beachpark/apresentacao/Deck";
import { Fundo } from "@/components/beachpark/apresentacao/efeitos";
import "@/components/beachpark/apresentacao/apresentacao.css";

function Tela({ children }: { children: React.ReactNode }) {
  return (
    <div className="ap-scope relative grid min-h-screen place-items-center p-6">
      <Fundo />
      <div className="relative z-[1]">{children}</div>
    </div>
  );
}

export default function ApresentacaoPublica() {
  const { token = "" } = useParams();
  const [estado, setEstado] = useState<"carregando" | "invalido" | "erro" | "ok">("carregando");
  const [dados, setDados] = useState<AberturaLink | null>(null);

  useEffect(() => {
    let ativo = true;
    abrirLink(token)
      .then((d) => {
        if (!ativo) return;
        setDados(d);
        setEstado(d ? "ok" : "invalido");
      })
      .catch(() => ativo && setEstado("erro"));
    return () => {
      ativo = false;
    };
  }, [token]);

  return (
    <>
      <Helmet>
        <title>Arena Beach Park · Confidencial</title>
        <meta name="robots" content="noindex, nofollow, noarchive" />
        <meta name="referrer" content="no-referrer" />
      </Helmet>
      {estado === "carregando" && (
        <Tela>
          <div className="flex flex-col items-center gap-5 text-center">
            <div className="relative grid size-28 place-items-center">
              <span className="ap-orbe-copiloto absolute inset-0 rounded-full blur-md" />
              <span className="absolute inset-1 rounded-full bg-[#0b0f33]" />
              <img src={logoEquipe} alt="" className="relative size-20" />
            </div>
            <p className="ap-eyebrow">Abrindo a apresentação</p>
          </div>
        </Tela>
      )}
      {(estado === "invalido" || estado === "erro") && (
        <Tela>
          <div className="ap-vidro max-w-md p-8 text-center">
            <LockKeyhole className="mx-auto size-8 text-[#a5abff]" />
            <h1 className="ap-display mt-4 text-2xl font-extrabold">{estado === "invalido" ? "Este link não está mais ativo" : "Não foi possível abrir"}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[color:var(--ap-ink-2)]">
              {estado === "invalido"
                ? "O link pode ter vencido ou sido desativado. Peça um novo ao Marco Roza."
                : "Verifique sua conexão e tente de novo em alguns instantes."}
            </p>
          </div>
        </Tela>
      )}
      {estado === "ok" && dados && (
        <Deck
          snap={dados.dados}
          versao={dados.versao}
          destinatario={dados.destinatario}
          rodape={`Números publicados em ${new Date(dados.publicado_em).toLocaleDateString("pt-BR")}. Link válido até ${new Date(dados.expira_em).toLocaleDateString("pt-BR")}.`}
        />
      )}
    </>
  );
}
