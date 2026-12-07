import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Revenue as RevenueType } from "@/data/mockData";
import { useAppContext } from "@/contexts/AppContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { maskCpf } from "@/lib/utils";
import logo from "@/assets/logo.png";
import {
  CalendarClock,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
  Clock,
  PhoneOff,
  ArrowDownCircle,
  Trash2,
  FileDown,
} from "lucide-react";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartTooltip, ResponsiveContainer,
  AreaChart, Area, Cell, Legend
} from "recharts";

const monthsShort = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

const Revenue = () => {
  const { students, revenues: receitas, setRevenues: setReceitas, plans: mockPlans } = useAppContext();
  const [filter, setFilter] = useState<string | null>(null);
  const [viewingReceita, setViewingReceita] = useState<RevenueType | null>(null);
  const [editingReceita, setEditingReceita] = useState<RevenueType | null>(null);
  const [showRecebimento, setShowRecebimento] = useState(false);
  const [showAvulso, setShowAvulso] = useState(false);
  const [recebimentoForm, setRecebimentoForm] = useState({ aluno: "", valor: "", plano: "Mensalidade" });
  const [avulsoForm, setAvulsoForm] = useState({ aluno: "", alunoId: "", valor: "", plano: "Uniformes", eventoNome: "", participanteNome: "", vencimento: new Date().toISOString().split("T")[0] });
  const [openStickerFilter, setOpenStickerFilter] = useState<"mes" | "todos" | "atrasadas">("mes");

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const saved = sessionStorage.getItem("revenue_month");
    if (saved) { sessionStorage.removeItem("revenue_month"); return saved; }
    return String(now.getMonth() + 1).padStart(2, "0");
  });
  const [selectedYear, setSelectedYear] = useState(() => {
    const saved = sessionStorage.getItem("revenue_year");
    if (saved) { sessionStorage.removeItem("revenue_year"); return saved; }
    return String(now.getFullYear());
  });

  const normalize = (str?: string | null) =>
    (str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .replace(/\s+/g, " ");

  const parseDate = (dateStr?: string | null): Date => {
    if (!dateStr) return new Date(0);
    const cleanStr = String(dateStr).trim();
    if (cleanStr.includes("-")) {
      const clean = cleanStr.split("T")[0];
      const parts = clean.split("-").map(Number);
      if (parts.length === 3) {
        return new Date(parts[0], parts[1] - 1, parts[2]);
      }
    }
    const parts = cleanStr.split("/").map(Number);
    if (parts.length === 3) {
      return new Date(parts[2], parts[1] - 1, parts[0]);
    }
    const fallback = new Date(cleanStr);
    return isNaN(fallback.getTime()) ? new Date(0) : fallback;
  };

  const handleSendWhatsAppReminder = (r: RevenueType) => {
    const student = students.find((s) => s.id === r.alunoId || s.nome === r.aluno);
    const isMinor = student?.categoria === "Infantil" || student?.categoria === "Juvenil";

    // Quando for Categoria Infantil ou Juvenil, o WhatsApp a ser direcionado é o do Responsável. Adulto segue WhatsApp do Aluno.
    const phone = isMinor
      ? (student?.whatsappResponsavel || student?.whatsappAluno || "")
      : (student?.whatsappAluno || student?.whatsappResponsavel || "");
    const cleanPhone = phone.replace(/\D/g, "");

    if (!cleanPhone) {
      if (isMinor) {
        toast.error(`Nenhum WhatsApp de responsável cadastrado para o aluno ${r.aluno}.`);
      } else {
        toast.error(`Nenhum WhatsApp cadastrado para o aluno ${r.aluno}.`);
      }
      return;
    }

    const valorFmt = r.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    const [dia, mes, ano] = r.vencimento.split("/").map(Number);
    const dueDate = new Date(ano, mes - 1, dia);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);
    const diffDays = Math.round((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    // Determina se a mensagem é endereçada ao responsável (Infantil/Juvenil) ou diretamente ao aluno (Adulto)
    const isSendingToResponsavel = isMinor && !!student?.whatsappResponsavel;
    const responsavelName = student?.responsavel ? student.responsavel.trim().split(" ")[0] : "";
    const firstName = r.aluno.split(" ")[0];
    const isAvulsoOuEvento =
      ["Uniformes", "Residual de Plano", "Taxa de Matrícula"].includes(r.plano) ||
      r.plano.startsWith("Evento:") ||
      r.plano.startsWith("Kids BT Camp") ||
      r.plano.startsWith("Torneio") ||
      r.plano.startsWith("Miniliga");
    const refResponsavel = isAvulsoOuEvento
      ? `a cobrança referente a *${r.plano}*`
      : `a mensalidade de *${r.plano}*`;
    const refAluno = isAvulsoOuEvento
      ? `a cobrança referente a *${r.plano}*`
      : `sua mensalidade de *${r.plano}*`;

    let mensagem = "";
    if (isSendingToResponsavel) {
      const saudacao = responsavelName ? `Olá, ${responsavelName}! Tudo bem? 🎾` : `Olá! Tudo bem? 🎾`;
      if (diffDays < 0 || r.status === "Em atraso") {
        mensagem = `${saudacao}\n\nAqui é da Equipe Marco Roza.\n\nIdentificamos que ${refResponsavel} do(a) atleta *${r.aluno}* no valor de *${valorFmt}*, com vencimento em *${r.vencimento}*, consta em aberto no sistema.\n\nCaso já tenha efetuado o pagamento, por favor desconsidere ou nos envie o comprovante. Se precisar da chave PIX ou dados para pagamento, estamos à disposição!\n\nBons treinos! 🚀`;
      } else if (diffDays === 0) {
        mensagem = `${saudacao}\n\nAqui é da Equipe Marco Roza.\n\nAvisamos que ${refResponsavel} do(a) atleta *${r.aluno}* no valor de *${valorFmt}* está vencendo hoje, em *${r.vencimento}*.\n\nQualquer dúvida estamos à disposição.\n\nBons treinos! 🚀`;
      } else {
        mensagem = `${saudacao}\n\nAqui é da Equipe Marco Roza.\n\nLembramos que ${refResponsavel} do(a) atleta *${r.aluno}* no valor de *${valorFmt}* tem vencimento próximo, em *${r.vencimento}*.\n\nQualquer dúvida estamos à disposição.\n\nBons treinos! 🚀`;
      }
    } else {
      const saudacao = `Olá, ${firstName}! Tudo bem? 🎾`;
      if (diffDays < 0 || r.status === "Em atraso") {
        mensagem = `${saudacao}\n\nAqui é da Equipe Marco Roza.\n\nIdentificamos que ${refAluno} no valor de *${valorFmt}*, com vencimento em *${r.vencimento}*, consta em aberto no sistema.\n\nCaso já tenha efetuado o pagamento, por favor desconsidere ou nos envie o comprovante. Se precisar da chave PIX ou dados para pagamento, estamos à disposição!\n\nBons treinos! 🚀`;
      } else if (diffDays === 0) {
        mensagem = `${saudacao}\n\nAqui é da Equipe Marco Roza.\n\nAvisamos que ${refAluno} no valor de *${valorFmt}* está vencendo hoje, em *${r.vencimento}*.\n\nQualquer dúvida estamos à disposição.\n\nBons treinos! 🚀`;
      } else {
        mensagem = `${saudacao}\n\nAqui é da Equipe Marco Roza.\n\nLembramos que ${refAluno} no valor de *${valorFmt}* tem vencimento próximo, em *${r.vencimento}*.\n\nQualquer dúvida estamos à disposição.\n\nBons treinos! 🚀`;
      }
    }

    const finalPhone = cleanPhone.length <= 11 ? `55${cleanPhone}` : cleanPhone;
    window.open(`https://wa.me/${finalPhone}?text=${encodeURIComponent(mensagem)}`, "_blank");
  };

  // Extrair todos os meses/anos disponíveis que possuem registros
  const availablePeriods = useMemo(() => {
    const periods = new Set<string>();
    receitas.forEach(r => {
      const parts = r.vencimento.split("/");
      if (parts.length === 3) {
        periods.add(`${parts[1]}/${parts[2]}`);
      }
    });

    // Adicionar mês atual se não existir
    periods.add(`${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`);

    return Array.from(periods).sort((a, b) => {
      const [ma, ya] = a.split("/").map(Number);
      const [mb, yb] = b.split("/").map(Number);
      return ya !== yb ? yb - ya : mb - ma; // Decrescente
    });
  }, [receitas]);

  const getRevenuePeriodicity = (r: RevenueType): "Mensalidade" | "Trimestral" | "Semestral" | "Anual" => {
    const pNorm = normalize(r.plano);
    if (pNorm.includes("trimestral")) return "Trimestral";
    if (pNorm.includes("semestral")) return "Semestral";
    if (pNorm.includes("anual")) return "Anual";

    const student = students.find((s) => s.id === r.alunoId || normalize(s.nome) === normalize(r.aluno));
    const plan = mockPlans.find((p) => p.id === student?.planoId || normalize(p.nome) === pNorm);
    if (plan?.periodicidade) {
      const perNorm = normalize(plan.periodicidade);
      if (perNorm.includes("trimestral")) return "Trimestral";
      if (perNorm.includes("semestral")) return "Semestral";
      if (perNorm.includes("anual")) return "Anual";
    }

    return "Mensalidade";
  };

  const countsByPeriodicity = useMemo(() => {
    const counts = { Todos: 0, Mensalidade: 0, Trimestral: 0, Semestral: 0, Anual: 0 };
    receitas.forEach((r) => {
      const d = parseDate(r.vencimento);
      const mStr = String(d.getMonth() + 1).padStart(2, "0");
      const yStr = String(d.getFullYear());
      if (mStr !== selectedMonth || yStr !== selectedYear) return;

      const student = students.find(s => s.id === r.alunoId || normalize(s.nome) === normalize(r.aluno));
      if (student && !["Ativo", "Passado", "Extras", "Inativo"].includes(student.status)) return;

      counts.Todos++;
      const per = getRevenuePeriodicity(r);
      if (counts[per] !== undefined) {
        counts[per]++;
      }
    });
    return counts;
  }, [receitas, students, selectedMonth, selectedYear, mockPlans]);

  const filtered = receitas
    .filter((r) => {
      const d = parseDate(r.vencimento);
      const mStr = String(d.getMonth() + 1).padStart(2, "0");
      const yStr = String(d.getFullYear());
      const matchesPeriod = mStr === selectedMonth && yStr === selectedYear;

      const revPeriodicity = getRevenuePeriodicity(r);
      const matchesPlan =
        !filter ||
        filter === "Todos" ||
        revPeriodicity === filter ||
        normalize(r.plano).includes(normalize(filter));
      
      const student = students.find(s => s.id === r.alunoId || normalize(s.nome) === normalize(r.aluno));
      const isEligible = !student || ["Ativo", "Passado", "Extras", "Inativo"].includes(student.status);
      
      return matchesPeriod && matchesPlan && isEligible;
    })
    .sort((a, b) => {
      const dateA = parseDate(a.vencimento).getTime();
      const dateB = parseDate(b.vencimento).getTime();
      if (dateA !== dateB) {
        return dateA - dateB;
      }
      return a.aluno.localeCompare(b.aluno);
    });

  const isNonPlanCharge = (planoNome?: string | null) => {
    const p = normalize(planoNome);
    return (
      p.startsWith("evento:") ||
      p.includes("uniforme") ||
      p.includes("avulso") ||
      p.includes("torneio") ||
      p.includes("miniliga") ||
      p.includes("kids bt camp") ||
      p.includes("residual") ||
      p.includes("taxa de matricula")
    );
  };

  const gerarParcelas = () => {
    const now = new Date();
    const targetMonth = now.getMonth() + 1;
    const targetYear = now.getFullYear();
    const targetTotalMonths = targetYear * 12 + targetMonth;

    const alunosAtivos = students.filter((s) => normalize(s.status) === "ativo");
    let count = 0;
    const novas: RevenueType[] = [];
    const semPlano: string[] = [];

    for (const aluno of alunosAtivos) {
      const plano = mockPlans.find((p) => p.id === aluno.planoId);
      if (!plano) {
        semPlano.push(aluno.nome);
        continue;
      }

      // 1. Verificação de duplicidade para o mês atual
      // Ignora cobranças avulsas/eventos/uniformes/residuais/matrícula para não bloquear a mensalidade do plano
      const mesFormatado = String(targetMonth).padStart(2, "0");
      const jaExisteEsteMes = receitas.some((r) => {
        const matchesAluno =
          (r.alunoId && r.alunoId === aluno.id) ||
          normalize(r.aluno) === normalize(aluno.nome);
        if (!matchesAluno) return false;

        if (isNonPlanCharge(r.plano)) return false;

        const d = parseDate(r.vencimento);
        return d.getFullYear() === targetYear && d.getMonth() + 1 === targetMonth;
      });

      if (jaExisteEsteMes) continue;

      // 2. Encontrar parcelas anteriores do plano do aluno para calcular periodicidade
      const parcelasAluno = receitas
        .filter((rec) => {
          const matchesAluno =
            (rec.alunoId && rec.alunoId === aluno.id) ||
            normalize(rec.aluno) === normalize(aluno.nome);
          if (!matchesAluno) return false;

          // Ignora avulsos, eventos, uniformes, residuais e taxa de matrícula
          if (isNonPlanCharge(rec.plano)) return false;

          // Deve coincidir com o plano atual ou conter a periodicidade (ex: trimestral)
          const pNorm = normalize(rec.plano);
          const planNorm = normalize(plano.nome);
          const periodicidadeNorm = normalize(plano.periodicidade);
          return (
            pNorm === planNorm ||
            (periodicidadeNorm !== "" && pNorm.includes(periodicidadeNorm)) ||
            rec.valor === plano.valor
          );
        })
        .map((rec) => ({ ...rec, date: parseDate(rec.vencimento) }))
        .filter((rec) => !isNaN(rec.date.getTime()) && rec.date.getTime() > 0)
        .sort((a, b) => b.date.getTime() - a.date.getTime());

      const ultimaParcela = parcelasAluno[0];
      let deveGerar = false;

      const perNorm = normalize(plano.periodicidade);
      if (ultimaParcela) {
        const lastMonth = ultimaParcela.date.getMonth() + 1;
        const lastYear = ultimaParcela.date.getFullYear();
        const lastTotalMonths = lastYear * 12 + lastMonth;
        const diffMonths = targetTotalMonths - lastTotalMonths;

        if (perNorm === "mensal" && diffMonths >= 1) deveGerar = true;
        else if (perNorm === "trimestral" && diffMonths >= 3) deveGerar = true;
        else if (perNorm === "semestral" && diffMonths >= 6) deveGerar = true;
        else if (perNorm === "anual" && diffMonths >= 12) deveGerar = true;
        else if (!perNorm && diffMonths >= 1) deveGerar = true;
      } else {
        // Aluno ativo sem parcelas anteriores registradas:
        // Usa a data de entrada do aluno para alinhar o ciclo da periodicidade
        if (aluno.dataEntrada) {
          const entryDate = parseDate(aluno.dataEntrada);
          if (!isNaN(entryDate.getTime()) && entryDate.getTime() > 0) {
            const entryMonth = entryDate.getMonth() + 1;
            const entryYear = entryDate.getFullYear();
            const entryTotalMonths = entryYear * 12 + entryMonth;
            const diffFromEntry = targetTotalMonths - entryTotalMonths;

            if (diffFromEntry < 0) {
              deveGerar = false;
            } else {
              if (perNorm === "mensal") deveGerar = true;
              else if (perNorm === "trimestral") deveGerar = diffFromEntry % 3 === 0;
              else if (perNorm === "semestral") deveGerar = diffFromEntry % 6 === 0;
              else if (perNorm === "anual") deveGerar = diffFromEntry % 12 === 0;
              else deveGerar = true;
            }
          } else {
            deveGerar = perNorm === "mensal";
          }
        } else {
          deveGerar = perNorm === "mensal";
        }
      }

      if (deveGerar) {
        let dia = aluno.vencimento ? String(aluno.vencimento).trim() : "10";
        if (targetMonth === 2 && (dia === "29" || dia === "30" || dia === "31")) {
          // Ajuste básico para Fevereiro
          dia = "28";
        }
        const vencimento = `${dia.padStart(2, "0")}/${mesFormatado}/${targetYear}`;

        novas.push({
          id: crypto.randomUUID(),
          alunoId: aluno.id,
          aluno: aluno.nome,
          plano: plano.nome,
          vencimento,
          valor: plano.valor,
          status: "Gerada"
        });
        count++;
      }
    }

    if (semPlano.length > 0) {
      toast.warning(`Aluno(s) ativo(s) sem plano vinculado: ${semPlano.join(", ")}`, { duration: 7000 });
    }

    if (count > 0) {
      setReceitas((prev) => [...prev, ...novas]);
      toast.success(`${count} parcela(s) gerada(s) para ${String(targetMonth).padStart(2, "0")}/${targetYear}`);
    } else {
      toast.info("Nenhuma nova parcela pendente para geração baseada na periodicidade.");
    }
  };

  const handleBaixar = (r: RevenueType) => {
    setReceitas((prev) => prev.map((rec) => rec.id === r.id ? { ...rec, status: "Pago" } : rec));
    toast.success(`Pagamento de ${r.aluno} registrado`);
  };

  const handleIsentar = (r: RevenueType) => {
    setReceitas((prev) => prev.map((rec) => rec.id === r.id ? { ...rec, status: "Isento" } : rec));
    toast.success(`Isenção de ${r.aluno} registrada`);
  };

  const handleDeleteReceita = (r: RevenueType) => {
    const confirmMessage = `Deseja realmente excluir esta cobrança?\n\nAluno: ${r.aluno}\nPlano: ${r.plano}\nVencimento: ${r.vencimento}\nValor: R$ ${r.valor.toFixed(2).replace(".", ",")}`;
    if (!window.confirm(confirmMessage)) return;

    setReceitas((prev) => prev.filter((item) => item.id !== r.id));
    if (viewingReceita?.id === r.id) setViewingReceita(null);
    if (editingReceita?.id === r.id) setEditingReceita(null);
    toast.success(`Cobrança de ${r.aluno} excluída com sucesso!`);
  };

  const handleEdit = (r: RevenueType) => {
    setEditingReceita({ ...r });
  };

  const handleSaveEdit = () => {
    if (!editingReceita) return;
    setReceitas((prev) => prev.map((rec) => rec.id === editingReceita.id ? editingReceita : rec));
    toast.success("Receita atualizada com sucesso");
    setEditingReceita(null);
  };

  const handleRecibo = async (r: RevenueType) => {
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();

      // Logo
      try {
        doc.addImage(logo, "PNG", 85, 10, 40, 40);
      } catch (e) {
        console.error("Erro ao carregar o logotipo no PDF", e);
      }

      doc.setFontSize(22);
      doc.setTextColor(20, 40, 100);
      doc.text("Recibo de Pagamento", 105, 60, { align: "center" });

      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.text("Equipe Marco Roza", 105, 70, { align: "center" });

      doc.setDrawColor(200, 200, 200);
      doc.line(20, 80, 190, 80);

      doc.setFontSize(12);
      const student = students.find((s) => s.id === r.alunoId || s.nome === r.aluno);
      let y = 95;
      doc.text(`Aluno: ${r.aluno}`, 25, y); y += 10;
      if (student?.cpfResponsavel) {
        doc.text(`CPF do Responsável: ${maskCpf(student.cpfResponsavel)}`, 25, y); y += 10;
      }
      doc.text(`Plano/Serviço: ${r.plano}`, 25, y); y += 10;
      doc.text(`Data de Vencimento: ${r.vencimento}`, 25, y); y += 10;
      doc.text(`Valor: R$ ${r.valor.toFixed(2).replace(".", ",")}`, 25, y); y += 10;
      doc.text(`Status: ${r.status}`, 25, y); y += 15;

      doc.setFontSize(11);
      doc.setTextColor(100, 100, 100);
      doc.text(`Este documento é um comprovante oficial de transação financeira.`, 105, y, { align: "center" }); y += 10;
      doc.text(`Emitido em: ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')}`, 105, y, { align: "center" });

      doc.setDrawColor(0, 0, 0);
      doc.line(65, 160, 145, 160);
      doc.text("Assinatura do Responsável", 105, 165, { align: "center" });

      doc.save(`recibo-${r.aluno.replace(/\s/g, "_")}-${Date.now()}.pdf`);
      toast.success("Recibo gerado com sucesso");
    } catch (err) {
      console.error("Falha ao gerar PDF", err);
      toast.error("Erro ao gerar o recibo em PDF");
    }
  };

  const handleExportPDF = async () => {
    try {
      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;
      const doc = new jsPDF();

      // Logo
      try {
        doc.addImage(logo, "PNG", 85, 10, 40, 40);
      } catch (e) {
        console.error("Erro ao carregar o logotipo no PDF", e);
      }

      doc.setFontSize(22);
      doc.setTextColor(20, 40, 100);
      doc.text("Relatório de Contas a Receber", 105, 60, { align: "center" });

      doc.setFontSize(13);
      doc.setTextColor(0, 0, 0);
      const filterLabel = filter && filter !== "Todos" ? ` • Filtro: ${filter}` : "";
      doc.text(`Período: ${selectedMonth}/${selectedYear}${filterLabel}`, 105, 70, { align: "center" });

      doc.setDrawColor(200, 200, 200);
      doc.line(20, 75, 190, 75);

      const faturadoFiltrado = filtered
        .filter((r) => r.status !== "Isento")
        .reduce((acc, r) => acc + r.valor, 0);
      const pagoFiltrado = filtered
        .filter((r) => r.status === "Pago")
        .reduce((acc, r) => acc + r.valor, 0);
      const abertoFiltrado = filtered
        .filter((r) => r.status === "Gerada" || r.status === "Em atraso")
        .reduce((acc, r) => acc + r.valor, 0);

      doc.setFontSize(11);
      doc.text(`Lançamentos: ${filtered.length}`, 25, 84);
      doc.text(`Total Faturado: R$ ${faturadoFiltrado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, 25, 91);
      doc.text(`Total Recebido: R$ ${pagoFiltrado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, 25, 98);
      doc.text(`Em Aberto: R$ ${abertoFiltrado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, 115, 98);

      const tableData = filtered.map((r) => {
        const student = students.find((s) => s.id === r.alunoId || s.nome === r.aluno);
        return [
          r.aluno,
          student?.cpfResponsavel ? maskCpf(student.cpfResponsavel) : "—",
          r.plano,
          r.vencimento,
          `R$ ${r.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
          r.status,
        ];
      });

      autoTable(doc, {
        startY: 108,
        head: [["Aluno", "CPF Responsável", "Plano", "Vencimento", "Valor", "Status"]],
        body: tableData,
        theme: "striped",
        headStyles: { fillColor: [20, 40, 100] },
      });

      doc.setFontSize(10);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `Gerado em: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`,
        105,
        285,
        { align: "center" }
      );

      doc.save(`relatorio-contas-a-receber-${selectedMonth}-${selectedYear}-${Date.now()}.pdf`);
      toast.success("Relatório PDF gerado com sucesso");
    } catch (err) {
      console.error("Falha ao gerar PDF", err);
      toast.error("Erro ao gerar o relatório em PDF");
    }
  };

  const handleRecebimento = () => {
    if (!recebimentoForm.aluno || !recebimentoForm.valor) { toast.error("Preencha todos os campos"); return; }
    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = String(now.getFullYear());
    const venc = `${day}/${month}/${year}`;
    const aluno = students.find(s => s.nome === recebimentoForm.aluno);
    setReceitas((prev) => [...prev, { id: crypto.randomUUID(), alunoId: aluno?.id, aluno: recebimentoForm.aluno, plano: recebimentoForm.plano, vencimento: venc, valor: Number(recebimentoForm.valor), status: "Pago" }]);

    // Atualizar filtro para o mês do lançamento
    setSelectedMonth(month);
    setSelectedYear(year);
    toast.success("Recebimento registrado");
    setShowRecebimento(false);
    setRecebimentoForm({ aluno: "", valor: "", plano: "Mensalidade" });
  };

  const handleAvulso = async () => {
    if (!avulsoForm.aluno || !avulsoForm.valor || !avulsoForm.vencimento) { toast.error("Preencha todos os campos"); return; }
    if (avulsoForm.plano === "Eventos" && !avulsoForm.eventoNome.trim()) {
      toast.error("Informe o nome do evento");
      return;
    }

    // Converter YYYY-MM-DD para DD/MM/YYYY com padding garantido
    const [y, m, d] = avulsoForm.vencimento.split("-");
    const day = d.padStart(2, "0");
    const month = m.padStart(2, "0");
    const year = y;
    const vencIso = `${year}-${month}-${day}`;

    let planoFinal = avulsoForm.plano;
    if (avulsoForm.plano === "Eventos") {
      planoFinal = `Evento: ${avulsoForm.eventoNome.trim()}`;
    } else if (
      (avulsoForm.plano === "Kids BT Camp" || avulsoForm.plano === "Torneio" || avulsoForm.plano === "Miniliga") &&
      avulsoForm.participanteNome.trim()
    ) {
      planoFinal = `${avulsoForm.plano}: ${avulsoForm.participanteNome.trim()}`;
    }

    const dbRecord = {
      id: crypto.randomUUID(),
      aluno_id: avulsoForm.alunoId || null,
      aluno_nome: avulsoForm.aluno,
      plano_nome: planoFinal,
      vencimento: vencIso,
      valor: Number(avulsoForm.valor),
      status: "Gerada",
    };

    // INSERT direto no Supabase
    const { data: insertData, error } = await supabase.from("revenues").insert(dbRecord).select();

    if (error) {
      toast.error("Falha ao salvar. Tente novamente.", { duration: 5000 });
      console.error("Supabase insert error completo:", JSON.stringify(error));
      return;
    }

    // VERIFICAÇÃO: ler o registro de volta para confirmar que foi salvo
    const { data: verify } = await supabase.from("revenues").select("*").eq("id", dbRecord.id);

    if (!verify || verify.length === 0) {
      toast.error("Não foi possível salvar o registro. Tente novamente.", { duration: 5000 });
      console.error("Insert verification failed. Insert returned:", insertData, "verify:", verify);
      return;
    }

    toast.success("Registro salvo com sucesso!", { duration: 5000 });

    // Salvar período selecionado para restaurar após reload
    sessionStorage.setItem("revenue_month", month);
    sessionStorage.setItem("revenue_year", year);

    // Recarregar a página para garantir exibição correta
    setTimeout(() => window.location.reload(), 1000);
  };

  // Métricas do Período Selecionado
  const monthTag = `/${selectedMonth}/${selectedYear}`;

  const receitasMes = receitas.filter(r => {
    const [dia, mes, ano] = r.vencimento.split("/");
    const matchesPeriod = mes === selectedMonth && ano === selectedYear;
    if (!matchesPeriod) return false;

    const student = students.find(s => s.id === r.alunoId || normalize(s.nome) === normalize(r.aluno));
    return !student || ["Ativo", "Passado", "Extras", "Inativo"].includes(student.status);
  });

  const totalFaturadoMes = receitasMes
    .filter(r => r.status !== "Isento")
    .reduce((acc, r) => acc + r.valor, 0);

  const totalPagoMes = receitasMes
    .filter(r => r.status === "Pago")
    .reduce((acc, r) => acc + r.valor, 0);

  const totalAReceberMes = receitasMes
    .filter(r => r.status === "Gerada" || r.status === "Em atraso")
    .reduce((acc, r) => acc + r.valor, 0);

  const totalPagoPassadoMes = receitasMes
    .filter(r => r.status === "Pago")
    .filter(r => {
      const student = students.find(s => s.id === r.alunoId || s.nome === r.aluno);
      return student?.status === "Passado";
    })
    .reduce((acc, r) => acc + r.valor, 0);

  const totalPagoExtrasMes = receitasMes
    .filter(r => r.status === "Pago")
    .filter(r => {
      const student = students.find(s => s.id === r.alunoId || s.nome === r.aluno);
      return student?.status === "Extras";
    })
    .reduce((acc, r) => acc + r.valor, 0);

  const chartData = [
    { name: "Faturado", valor: totalFaturadoMes, color: "#3b82f6" },
    { name: "Recebido", valor: totalPagoMes, color: "#22c55e" },
    { name: "A Receber", valor: totalAReceberMes, color: "#f59e0b" }
  ];

  // Histórico de Faturamento dos 6 Meses Anteriores (relativo ao mês selecionado)
  const historicoFaturamento6Meses = useMemo(() => {
    const list = [];
    const curM = Number(selectedMonth);
    const curY = Number(selectedYear);

    for (let i = 5; i >= 0; i--) {
      const d = new Date(curY, curM - 1 - i, 1);
      const mStr = String(d.getMonth() + 1).padStart(2, "0");
      const yStr = String(d.getFullYear());
      
      const rawMonthName = d.toLocaleString("pt-BR", { month: "short" }).replace(".", "");
      const monthLabel = `${rawMonthName.charAt(0).toUpperCase() + rawMonthName.slice(1)}/${String(yStr).slice(-2)}`;

      const faturado = receitas
        .filter(r => {
          const parts = r.vencimento.split("/");
          if (parts.length < 3) return false;
          const [_, mes, ano] = parts;
          if (mes !== mStr || ano !== yStr) return false;
          const student = students.find(s => s.id === r.alunoId || s.nome === r.aluno);
          return student && ["Ativo", "Passado", "Extras", "Inativo"].includes(student.status);
        })
        .filter(r => r.status !== "Isento")
        .reduce((acc, r) => acc + r.valor, 0);

      list.push({
        mes: monthLabel,
        Faturamento: faturado,
        mesAno: `${mStr}/${yStr}`,
      });
    }

    return list;
  }, [receitas, students, selectedMonth, selectedYear]);

  // Processamento de subtotais detalhados por dia do mês corrente
  const subtotaisPorDia = receitasMes.reduce((acc, curr) => {
    const data = curr.vencimento;
    if (!acc[data]) acc[data] = { faturado: 0, pago: 0, aReceber: 0 };

    if (curr.status !== "Isento") acc[data].faturado += curr.valor;
    if (curr.status === "Pago") acc[data].pago += curr.valor;
    if (curr.status === "Gerada" || curr.status === "Em atraso") acc[data].aReceber += curr.valor;

    return acc;
  }, {} as Record<string, { faturado: number, pago: number, aReceber: number }>);

  const datasMesOrdenadas = Object.keys(subtotaisPorDia).sort((a, b) => {
    const [da] = a.split("/").map(Number);
    const [db] = b.split("/").map(Number);
    return da - db;
  });

  const parcelasGeradas = receitas.filter(r => r.status === "Gerada");
  const alunosComGerada = new Set(parcelasGeradas.map(r => r.aluno)).size;
  const valorGerado = parcelasGeradas.reduce((a, b) => a + b.valor, 0);

  const totalTaxaMatricula = receitas.filter(r => r.plano === "Taxa de Matrícula").reduce((a, b) => a + b.valor, 0);
  const totalPlanos = receitas.filter(r => r.plano !== "Taxa de Matrícula").reduce((a, b) => a + b.valor, 0);
  const totalIsentos = receitas.filter(r => r.status === "Isento").reduce((a, b) => a + b.valor, 0);

  // Parcelas em aberto para o Sticker (ordenadas por data de vencimento)
  const openRevenuesList = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return receitas
      .filter((r) => {
        // Apenas parcelas com status em aberto
        if (r.status !== "Gerada" && r.status !== "Em atraso") return false;

        // Alunos elegíveis
        const student = students.find((s) => s.id === r.alunoId || s.nome === r.aluno);
        if (!student || !["Ativo", "Passado", "Extras", "Inativo"].includes(student.status)) {
          return false;
        }

        if (openStickerFilter === "mes") {
          const parts = r.vencimento.split("/");
          if (parts.length === 3) {
            return parts[1] === selectedMonth && parts[2] === selectedYear;
          }
          return false;
        }

        if (openStickerFilter === "atrasadas") {
          const [d, m, y] = r.vencimento.split("/").map(Number);
          const dueDate = new Date(y, m - 1, d);
          dueDate.setHours(0, 0, 0, 0);
          return r.status === "Em atraso" || dueDate.getTime() < today.getTime();
        }

        return true; // "todos"
      })
      .sort((a, b) => {
        const dateA = parseDate(a.vencimento).getTime();
        const dateB = parseDate(b.vencimento).getTime();
        if (dateA !== dateB) return dateA - dateB;
        return a.aluno.localeCompare(b.aluno);
      });
  }, [receitas, students, openStickerFilter, selectedMonth, selectedYear]);

  const totalOpenAmount = useMemo(() => {
    return openRevenuesList.reduce((acc, r) => acc + r.valor, 0);
  }, [openRevenuesList]);

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-[#0f1236] via-[#1c2394] to-[#de392a] text-white border-none shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 h-32 w-32 rounded-full bg-white/10 blur-xl pointer-events-none" />
        <CardHeader className="flex flex-row items-center justify-between relative z-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">Financeiro</p>
            <CardTitle className="text-2xl font-black text-white mt-1">Contas a Receber</CardTitle>
            <p className="text-xs text-white/80 mt-1">Gestão de cobranças, planos e vencimentos de mensalidades, trimestrais e anuais.</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button 
              variant="secondary" 
              onClick={gerarParcelas}
              className="bg-white text-[#1c2394] hover:bg-white/90 font-bold border-none shadow-md"
            >
              Gerar Parcelas do Mês
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setShowAvulso(true)}
              className="bg-white/20 hover:bg-white/30 text-white font-bold border border-white/50 backdrop-blur-md shadow-sm drop-shadow-sm"
            >
              Gerar Recebível Avulso
            </Button>
            <Button 
              onClick={() => setShowRecebimento(true)}
              className="bg-white/20 hover:bg-white/30 text-white font-bold border border-white/50 backdrop-blur-md shadow-sm drop-shadow-sm"
            >
              Registrar Recebimento Mitigado
            </Button>
            <Button
              variant="outline"
              onClick={handleExportPDF}
              className="bg-white/20 hover:bg-white/30 text-white font-bold border border-white/50 backdrop-blur-md shadow-sm drop-shadow-sm gap-2"
            >
              <FileDown className="h-4 w-4" /> Exportar PDF
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Sticker / Ticker de Parcelas em Aberto por Ordem de Vencimento */}
      <Card className="border border-orange-200/80 dark:border-orange-900/50 bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-primary/10 shadow-sm overflow-hidden relative">
        <div className="p-4 sm:p-5">
          {/* Barra Superior do Sticker */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-orange-200/60 dark:border-orange-900/40">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-orange-500/20 text-orange-600 dark:text-orange-400 flex items-center justify-center ring-1 ring-orange-500/30 shadow-inner shrink-0">
                <CalendarClock className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-slate-900 dark:text-white text-base tracking-tight flex items-center gap-1.5">
                    Parcelas em Aberto
                  </h3>
                  <Badge className="bg-orange-500 hover:bg-orange-600 text-white font-black text-[11px] px-2.5 py-0.5 shadow-sm">
                    {openRevenuesList.length} {openRevenuesList.length === 1 ? "parcela" : "parcelas"} • <span className="sensitive-data">{totalOpenAmount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                  </Badge>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">
                  Cobranças organizadas por ordem de vencimento com aviso rápido via WhatsApp.
                </p>
              </div>
            </div>

            {/* Ações / Seletor de visualização e atalho para a tabela */}
            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <Select value={openStickerFilter} onValueChange={(v: "mes" | "todos" | "atrasadas") => setOpenStickerFilter(v)}>
                <SelectTrigger className="h-8 text-xs w-[170px] bg-white dark:bg-slate-900 border-orange-200 dark:border-orange-900/50 font-semibold text-slate-800 dark:text-slate-100">
                  <SelectValue placeholder="Visualização" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mes" className="text-xs">Mês ({selectedMonth}/{selectedYear})</SelectItem>
                  <SelectItem value="todos" className="text-xs">Todas em Aberto</SelectItem>
                  <SelectItem value="atrasadas" className="text-xs">Apenas Em Atraso</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const el = document.getElementById("lista-receitas-card");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="h-8 text-xs font-bold gap-1.5 bg-white dark:bg-slate-900 border-orange-300 dark:border-orange-800 hover:bg-orange-100/50 dark:hover:bg-orange-950/40 text-orange-950 dark:text-orange-200 shadow-sm"
              >
                <span>Ver Tabela</span>
                <ArrowDownCircle className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Lista de Stickers das Parcelas */}
          {openRevenuesList.length === 0 ? (
            <div className="py-5 px-4 text-center flex flex-col items-center justify-center">
              <p className="text-xs text-slate-600 dark:text-slate-400 italic flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Nenhuma parcela em aberto encontrada para o filtro selecionado. Tudo em dia!
              </p>
              {openStickerFilter !== "mes" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setOpenStickerFilter("mes")}
                  className="text-xs text-[#1c2394] font-bold mt-1 h-7"
                >
                  Voltar para o mês ({selectedMonth}/{selectedYear})
                </Button>
              )}
            </div>
          ) : (
            <div className="pt-3.5 flex items-center gap-3 overflow-x-auto pb-1 scrollbar-thin">
              {openRevenuesList.map((r) => {
                const [dia, mes, ano] = r.vencimento.split("/");
                const dueDate = new Date(Number(ano), Number(mes) - 1, Number(dia));
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                dueDate.setHours(0, 0, 0, 0);
                const diffDays = Math.round((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                const isExpired = diffDays < 0 || r.status === "Em atraso";
                const isToday = diffDays === 0;

                const student = students.find((s) => s.id === r.alunoId || s.nome === r.aluno);
                const isMinor = student?.categoria === "Infantil" || student?.categoria === "Juvenil";
                const phone = isMinor
                  ? (student?.whatsappResponsavel || student?.whatsappAluno || "")
                  : (student?.whatsappAluno || student?.whatsappResponsavel || "");
                const hasPhone = !!phone;
                const isSendingToResponsavel = isMinor && !!student?.whatsappResponsavel;

                return (
                  <div
                    key={r.id}
                    className={`shrink-0 flex items-center justify-between gap-3 p-2.5 px-3.5 rounded-xl border transition-all duration-200 min-w-[280px] max-w-[340px] ${
                      isToday
                        ? "bg-amber-50/95 dark:bg-amber-950/40 border-amber-400 shadow-md ring-2 ring-amber-400/50"
                        : isExpired
                        ? "bg-rose-50/95 dark:bg-rose-950/40 hover:bg-rose-100/80 border-rose-300 dark:border-rose-900/60 shadow-sm"
                        : "bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex flex-col items-center justify-center px-2 py-1 rounded-lg font-black text-xs shrink-0 ${
                          isToday
                            ? "bg-amber-500 text-amber-950 shadow-sm animate-pulse"
                            : isExpired
                            ? "bg-rose-500 text-white shadow-sm"
                            : "bg-[#1c2394]/15 text-[#1c2394] dark:bg-blue-500/20 dark:text-blue-300"
                        }`}
                      >
                        <span className="text-[9px] uppercase font-black leading-none">
                          {monthsShort[Number(mes) - 1] || "VENC"}
                        </span>
                        <span className="text-sm font-black leading-tight">{dia}</span>
                      </div>

                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-slate-900 dark:text-white truncate max-w-[130px]" title={r.aluno}>
                            {r.aluno}
                          </span>
                          {isToday && (
                            <Badge className="bg-amber-500 hover:bg-amber-600 text-amber-950 text-[9px] font-black px-1.5 py-0 leading-none h-4">
                              HOJE!
                            </Badge>
                          )}
                          {!isToday && isExpired && (
                            <Badge variant="destructive" className="text-[9px] font-black px-1.5 py-0 leading-none h-4">
                              {diffDays < 0 ? `${Math.abs(diffDays)}d atraso` : "Em atraso"}
                            </Badge>
                          )}
                          {!isToday && !isExpired && (
                            <span className="text-[9px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1 rounded">
                              em {diffDays}d
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] text-slate-700 dark:text-slate-300 font-semibold mt-0.5">
                          <span className="font-extrabold text-slate-900 dark:text-white font-mono sensitive-data">
                            R$ {r.valor.toFixed(2).replace(".", ",")}
                          </span>
                          <span>•</span>
                          <span className="font-medium text-slate-600 dark:text-slate-400 truncate max-w-[75px]" title={r.plano}>{r.plano}</span>
                          {student?.categoria && (
                            <span
                              className={`text-[9px] font-bold px-1 rounded border ${
                                isMinor
                                  ? "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-300/50"
                                  : "bg-blue-500/10 text-blue-800 dark:text-blue-300 border-blue-300/50"
                              }`}
                              title={`Categoria: ${student.categoria}`}
                            >
                              {student.categoria}
                            </span>
                          )}
                          {student?.status && student.status !== "Ativo" && (
                            <span className="text-[9px] text-slate-500">({student.status})</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Botão WhatsApp */}
                    <Button
                      size="icon"
                      variant="ghost"
                      title={
                        hasPhone
                          ? isSendingToResponsavel
                            ? `Enviar WhatsApp para o Responsável (${student?.responsavel ? student.responsavel + " - " : ""}${phone})`
                            : `Enviar WhatsApp para o Aluno (${phone})`
                          : isMinor
                          ? "Responsável sem WhatsApp cadastrado"
                          : "Aluno sem WhatsApp cadastrado"
                      }
                      disabled={!hasPhone}
                      onClick={() => handleSendWhatsAppReminder(r)}
                      className={`h-8 w-8 rounded-lg shrink-0 ${
                        hasPhone
                          ? "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                          : "text-muted-foreground opacity-30 cursor-not-allowed"
                      }`}
                    >
                      {hasPhone ? <MessageCircle className="w-4 h-4" /> : <PhoneOff className="w-4 h-4" />}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* 2. Resumo (Visão Geral) */}
      <Card>
        <CardContent className="pt-6">
          <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-primary font-medium">Resumo</p>
              <p className="text-xl font-bold">Visão Geral do Período</p>
            </div>

            <div className="flex items-center gap-2">
              <Label className="text-xs font-bold uppercase text-muted-foreground whitespace-nowrap">Filtrar Período:</Label>
              <Select
                value={`${selectedMonth}/${selectedYear}`}
                onValueChange={(v) => {
                  const [m, y] = v.split("/");
                  setSelectedMonth(m);
                  setSelectedYear(y);
                }}
              >
                <SelectTrigger className="w-[180px] h-9">
                  <SelectValue placeholder="Selecione o mês" />
                </SelectTrigger>
                <SelectContent>
                  {availablePeriods.map(p => {
                    const [m, y] = p.split("/");
                    const date = new Date(Number(y), Number(m) - 1, 1);
                    const label = date.toLocaleString("pt-BR", { month: "long", year: "numeric" });
                    return (
                      <SelectItem key={p} value={p}>
                        {label.charAt(0).toUpperCase() + label.slice(1)}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Subtotais em Destaque */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
            <div className="bg-primary/5 border-l-4 border-primary p-5 rounded-lg shadow-sm">
              <p className="text-xs text-primary font-bold uppercase tracking-wider mb-1">Total Faturado</p>
              <p className="text-3xl font-black sensitive-data">R$ {totalFaturadoMes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
              <p className="text-[10px] text-muted-foreground mt-2 font-medium">Total gerado (exceto isenções) no mês.</p>
            </div>
            <div className="bg-green-50 border-l-4 border-green-500 p-5 rounded-lg shadow-sm">
              <p className="text-xs text-green-700 font-bold uppercase tracking-wider mb-1">Total Recebido</p>
              <p className="text-3xl font-black text-green-600 sensitive-data">R$ {totalPagoMes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
              <p className="text-[10px] text-muted-foreground mt-2 font-medium">Total baixado e confirmado no mês.</p>
            </div>
            <div className="bg-orange-50 border-l-4 border-orange-500 p-5 rounded-lg shadow-sm">
              <p className="text-xs text-orange-700 font-bold uppercase tracking-wider mb-1">Total a Receber</p>
              <p className="text-3xl font-black text-orange-600 sensitive-data">R$ {totalAReceberMes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
              <p className="text-[10px] text-muted-foreground mt-2 font-medium">Pendentes ou em atraso no mês.</p>
            </div>
            
            {totalPagoPassadoMes > 0 && (
              <div className="bg-slate-50 border-l-4 border-slate-400 p-5 rounded-lg shadow-sm">
                <p className="text-xs text-slate-700 font-bold uppercase tracking-wider mb-1">Recebido (Passado)</p>
                <p className="text-3xl font-black text-slate-600 sensitive-data">R$ {totalPagoPassadoMes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
                <p className="text-[10px] text-muted-foreground mt-2 font-medium">Total de alunos inativados pagos.</p>
              </div>
            )}

            {totalPagoExtrasMes > 0 && (
              <div className="bg-purple-50 border-l-4 border-purple-400 p-5 rounded-lg shadow-sm">
                <p className="text-xs text-purple-700 font-bold uppercase tracking-wider mb-1">Recebido (Extras)</p>
                <p className="text-3xl font-black text-purple-600 sensitive-data">R$ {totalPagoExtrasMes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
                <p className="text-[10px] text-muted-foreground mt-2 font-medium">Total de alunos extras pagos.</p>
              </div>
            )}
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <div className="h-[320px] border rounded-xl p-5 bg-card shadow-sm privacy-blur-chart">
              <p className="text-sm font-bold text-muted-foreground mb-6 flex items-center gap-2">
                <span className="w-2 h-2 bg-primary rounded-full"></span>
                Comparativo Financeiro ({selectedMonth}/{selectedYear})
              </p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#888' }} tickFormatter={(value) => `R$ ${value}`} />
                  <RechartTooltip
                    cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                    formatter={(value: number) => [`R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, "Valor"]}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="valor" radius={[6, 6, 0, 0]} barSize={50}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="h-[320px] border rounded-xl p-5 bg-card shadow-sm flex flex-col justify-between privacy-blur-chart">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                  Faturamento dos 6 Meses Anteriores
                </p>
                <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                  Histórico
                </span>
              </div>
              <div className="flex-1 w-full min-h-0 pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historicoFaturamento6Meses} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradientFaturamento" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity={0.35} />
                        <stop offset="60%" stopColor="#3b82f6" stopOpacity={0.08} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="mes" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 11, fill: '#888' }} 
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: '#888' }} 
                      tickFormatter={(val) => `R$ ${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`} 
                    />
                    <RechartTooltip
                      cursor={{ stroke: 'rgba(37, 99, 235, 0.2)', strokeWidth: 1.5, strokeDasharray: '3 3' }}
                      formatter={(value: number) => [`R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, "Faturamento"]}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                      labelStyle={{ fontWeight: 'bold', marginBottom: '4px' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="Faturamento" 
                      name="Faturamento" 
                      stroke="#2563eb" 
                      strokeWidth={3} 
                      fillOpacity={1}
                      fill="url(#gradientFaturamento)"
                      dot={{ r: 4, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff', fill: '#1d4ed8' }} 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {datasMesOrdenadas.length > 0 && (
            <div className="mt-8 pt-8 border-t border-dashed">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Subtotais por Vencimento ({selectedMonth}/{selectedYear})</p>
                <Badge variant="outline" className="text-[10px] font-medium text-blue-600 bg-blue-50 border-blue-100">Visão Detalhada Diária</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                {datasMesOrdenadas.map(data => {
                  const sub = subtotaisPorDia[data];
                  return (
                    <div key={data} className="flex flex-col gap-2 border rounded-xl px-4 py-3 bg-card shadow-sm hover:border-primary/30 transition-all group">
                      <div className="flex justify-between items-center border-b pb-1 mb-1">
                        <span className="text-[11px] font-black text-primary">{data}</span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-muted-foreground">Faturado:</span>
                          <span className="font-bold text-foreground">R$ {sub.faturado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-muted-foreground">Recebido:</span>
                          <span className="font-bold text-green-600">R$ {sub.pago.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-muted-foreground font-semibold">A Receber:</span>
                          <span className="font-bold text-blue-600">R$ {sub.aReceber.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Lista de Receitas */}
      <Card id="lista-receitas-card">
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
            <div>
              <p className="text-sm text-primary font-medium">Lista de Receitas</p>
              <p className="text-xl font-bold">Mensalidades e planos ({selectedMonth}/{selectedYear})</p>
              <p className="text-xs text-muted-foreground mt-1">Registros ordenados por data de vencimento e depois por ordem alfabética.</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-lg border text-xs flex-wrap">
              {[
                { id: null, label: "Todos", count: countsByPeriodicity.Todos },
                { id: "Mensalidade", label: "Mensal", count: countsByPeriodicity.Mensalidade },
                { id: "Trimestral", label: "Trimestral", count: countsByPeriodicity.Trimestral },
                { id: "Semestral", label: "Semestral", count: countsByPeriodicity.Semestral },
                { id: "Anual", label: "Anual", count: countsByPeriodicity.Anual },
              ].map(({ id, label, count }) => {
                const isActive = (filter === null && id === null) || filter === id;
                return (
                  <button
                    key={label}
                    onClick={() => setFilter(filter === id ? null : id)}
                    className={`px-3 py-1.5 rounded-md font-bold transition-all text-xs flex items-center gap-1.5 ${
                      isActive
                        ? "bg-white dark:bg-slate-900 text-primary shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/40 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
              <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-1.5">
                <FileDown className="h-4 w-4" /> Exportar PDF
              </Button>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Aluno</TableHead><TableHead>CPF Responsável</TableHead><TableHead>Plano</TableHead><TableHead>Vencimento</TableHead><TableHead>Valor</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground italic">
                    Nenhuma cobrança encontrada para este filtro no mês selecionado ({selectedMonth}/{selectedYear}).
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((r) => {
                const student = students.find(s => s.id === r.alunoId || s.nome === r.aluno);
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {r.aluno}
                        {student && (
                          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded uppercase font-bold tracking-tighter">
                            {student.status}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {student?.cpfResponsavel ? maskCpf(student.cpfResponsavel) : "—"}
                    </TableCell>
                    <TableCell>{r.plano}</TableCell>
                    <TableCell>{r.vencimento}</TableCell>
                    <TableCell className="sensitive-data">R$ {r.valor.toFixed(2).replace(".", ",")}</TableCell>
                    <TableCell>{r.status}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 items-center">
                        <Button variant="outline" size="sm" onClick={() => setViewingReceita(r)}>Detalhar</Button>
                        <Button variant="outline" size="sm" className="bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100" onClick={() => handleEdit(r)}>Editar</Button>
                        <Button variant="outline" size="sm" onClick={() => handleBaixar(r)} disabled={r.status === "Pago" || r.status === "Isento"}>Baixar</Button>
                        <Button variant="outline" size="sm" onClick={() => handleIsentar(r)} disabled={r.status === "Pago" || r.status === "Isento"}>Isentar</Button>
                        <Button variant="outline" size="sm" onClick={() => handleRecibo(r)}>Recibo</Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-red-50 text-red-600 border-red-200 hover:bg-red-600 hover:text-white font-medium gap-1"
                          onClick={() => handleDeleteReceita(r)}
                          title="Excluir Cobrança"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Excluir
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              }))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog Detalhar */}
      <Dialog open={!!viewingReceita} onOpenChange={(open) => !open && setViewingReceita(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Detalhes da Receita</DialogTitle></DialogHeader>
          {viewingReceita && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-muted-foreground">Aluno</p><p className="font-medium">{viewingReceita.aluno} {students.find(s => s.id === viewingReceita.alunoId || s.nome === viewingReceita.aluno)?.status && <span className="text-[10px] text-muted-foreground ml-1">({students.find(s => s.id === viewingReceita.alunoId || s.nome === viewingReceita.aluno)?.status})</span>}</p></div>
                <div><p className="text-sm text-muted-foreground">CPF do Responsável</p><p className="font-medium font-mono">{(() => { const st = students.find(s => s.id === viewingReceita.alunoId || s.nome === viewingReceita.aluno); return st?.cpfResponsavel ? maskCpf(st.cpfResponsavel) : "—"; })()}</p></div>
                <div><p className="text-sm text-muted-foreground">Plano</p><p className="font-medium">{viewingReceita.plano}</p></div>
                <div><p className="text-sm text-muted-foreground">Vencimento</p><p className="font-medium">{viewingReceita.vencimento}</p></div>
                <div><p className="text-sm text-muted-foreground">Valor</p><p className="font-medium sensitive-data">R$ {viewingReceita.valor.toFixed(2).replace(".", ",")}</p></div>
                <div><p className="text-sm text-muted-foreground">Status do Pagamento</p><p className="font-medium">{viewingReceita.status}</p></div>
              </div>
              <div className="flex justify-between items-center pt-3 border-t">
                <Button
                  variant="destructive"
                  size="sm"
                  type="button"
                  className="gap-1.5"
                  onClick={() => handleDeleteReceita(viewingReceita)}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir Cobrança
                </Button>
                <Button variant="outline" size="sm" onClick={() => setViewingReceita(null)}>Fechar</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Editar */}
      <Dialog open={!!editingReceita} onOpenChange={(open) => !open && setEditingReceita(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar Receita</DialogTitle></DialogHeader>
          {editingReceita && (
            <div className="space-y-4">
              <div>
                <Label>Aluno</Label>
                <Input value={editingReceita.aluno} disabled className="bg-muted" />
              </div>
              <div>
                <Label>Plano</Label>
                <Input value={editingReceita.plano} disabled className="bg-muted" />
              </div>
              <div>
                <Label>Vencimento (DD/MM/YYYY)</Label>
                <Input
                  value={editingReceita.vencimento}
                  onChange={(e) => setEditingReceita({ ...editingReceita, vencimento: e.target.value })}
                />
              </div>
              <div>
                <Label>Valor (R$)</Label>
                <Input
                  type="number"
                  value={editingReceita.valor}
                  onChange={(e) => setEditingReceita({ ...editingReceita, valor: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Status</Label>
                <Select
                  value={editingReceita.status}
                  onValueChange={(v) => setEditingReceita({ ...editingReceita, status: v as any })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Gerada">Gerada</SelectItem>
                    <SelectItem value="Pago">Pago</SelectItem>
                    <SelectItem value="Isento">Isento</SelectItem>
                    <SelectItem value="Em atraso">Em atraso</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-between items-center pt-2">
                <Button
                  variant="destructive"
                  size="sm"
                  type="button"
                  className="gap-1.5"
                  onClick={() => handleDeleteReceita(editingReceita)}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir Parcela
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setEditingReceita(null)}>Cancelar</Button>
                  <Button onClick={handleSaveEdit}>Salvar Alterações</Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Recebimento Mitigado */}
      <Dialog open={showRecebimento} onOpenChange={setShowRecebimento}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar Recebimento Mitigado</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Aluno</Label>
              <Select value={recebimentoForm.aluno} onValueChange={(v) => setRecebimentoForm({ ...recebimentoForm, aluno: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione o aluno" /></SelectTrigger>
                <SelectContent>
                  {[...students]
                    .filter(s => ["Ativo", "Passado", "Extras"].includes(s.status))
                    .sort((a, b) => a.nome.localeCompare(b.nome))
                    .map((s) => (
                      <SelectItem key={s.id} value={s.nome}>
                        {s.nome} ({s.status})
                      </SelectItem>
                    ))
                  }
                </SelectContent>
              </Select>
            </div>
            <div><Label>Plano</Label>
              <Select value={recebimentoForm.plano} onValueChange={(v) => setRecebimentoForm({ ...recebimentoForm, plano: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mensalidade">Mensalidade</SelectItem>
                  <SelectItem value="Trimestral">Trimestral</SelectItem>
                  <SelectItem value="Semestral">Semestral</SelectItem>
                  <SelectItem value="Anual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Valor (R$)</Label><Input type="number" value={recebimentoForm.valor} onChange={(e) => setRecebimentoForm({ ...recebimentoForm, valor: e.target.value })} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRecebimento(false)}>Cancelar</Button>
              <Button onClick={handleRecebimento}>Registrar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Recebível Avulso */}
      <Dialog open={showAvulso} onOpenChange={setShowAvulso}>
        <DialogContent>
          <DialogHeader><DialogTitle>Gerar Recebível Avulso</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Esta ação criará uma cobrança com status "Gerada", que aparecerá no total a receber.</p>
            <div><Label>Aluno</Label>
              <Select value={avulsoForm.aluno} onValueChange={(v) => {
                const aluno = students.find(s => s.nome === v);
                setAvulsoForm({ ...avulsoForm, aluno: v, alunoId: aluno?.id || "" });
              }}>
                <SelectTrigger><SelectValue placeholder="Selecione o aluno" /></SelectTrigger>
                <SelectContent>
                  {[...students]
                    .filter(s => ["Ativo", "Passado", "Extras"].includes(s.status))
                    .sort((a, b) => a.nome.localeCompare(b.nome))
                    .map((s) => (
                      <SelectItem key={s.id} value={s.nome}>
                        {s.nome} ({s.status})
                      </SelectItem>
                    ))
                  }
                </SelectContent>
              </Select>
            </div>
            <div><Label>Plano</Label>
              <Select value={avulsoForm.plano} onValueChange={(v) => setAvulsoForm({ ...avulsoForm, plano: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Uniformes">Uniformes</SelectItem>
                  <SelectItem value="Kids BT Camp">Kids BT Camp</SelectItem>
                  <SelectItem value="Miniliga">Miniliga</SelectItem>
                  <SelectItem value="Torneio">Torneio</SelectItem>
                  <SelectItem value="Residual de Plano">Residual de Plano</SelectItem>
                  <SelectItem value="Eventos">Eventos</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(avulsoForm.plano === "Kids BT Camp" || avulsoForm.plano === "Torneio" || avulsoForm.plano === "Miniliga") && (
              <div className="space-y-1.5">
                <Label>
                  Nome do Participante <span className="text-xs text-muted-foreground font-normal">(não aluno / opcional)</span>
                </Label>
                <Input
                  placeholder="Ex: Maria Clara (informe se não for aluno)"
                  value={avulsoForm.participanteNome}
                  onChange={(e) => setAvulsoForm({ ...avulsoForm, participanteNome: e.target.value })}
                />
              </div>
            )}
            {avulsoForm.plano === "Eventos" && (() => {
              const pastEventNames = Array.from(
                new Set([
                  "Jantar Liga dos Alunos",
                  ...receitas
                    .filter((r) => r.plano.startsWith("Evento: "))
                    .map((r) => r.plano.replace(/^Evento:\s*/, "").trim())
                    .filter(Boolean),
                ])
              );
              return (
                <div className="space-y-2">
                  <Label>Nome do Evento</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {pastEventNames.map((evName) => (
                      <Button
                        key={evName}
                        type="button"
                        size="sm"
                        variant={avulsoForm.eventoNome === evName ? "default" : "outline"}
                        className="h-7 text-xs"
                        onClick={() => setAvulsoForm({ ...avulsoForm, eventoNome: evName })}
                      >
                        {evName}
                      </Button>
                    ))}
                  </div>
                  <Input
                    placeholder="Ex: Jantar Liga dos Alunos, Confraternização..."
                    value={avulsoForm.eventoNome}
                    onChange={(e) => setAvulsoForm({ ...avulsoForm, eventoNome: e.target.value })}
                  />
                </div>
              );
            })()}
            <div><Label>Data de Vencimento</Label>
              <Input type="date" value={avulsoForm.vencimento} onChange={(e) => setAvulsoForm({ ...avulsoForm, vencimento: e.target.value })} />
            </div>
            <div><Label>Valor (R$)</Label><Input type="number" value={avulsoForm.valor} onChange={(e) => setAvulsoForm({ ...avulsoForm, valor: e.target.value })} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAvulso(false)}>Cancelar</Button>
              <Button onClick={handleAvulso}>Gerar Cobrança</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Revenue;
