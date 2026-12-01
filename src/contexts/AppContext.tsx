import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type {
  Student,
  Enrollment,
  Revenue,
  AttendanceLog,
  ExpenseLog,
  ClassSlot,
  Plan,
  ScheduledPayment,
  Expense,
  LessonType,
  LessonPlan,
  Activity,
  Test,
  TestResult,
} from "@/data/mockData";

type Updater<T> = T[] | ((prev: T[]) => T[]);

interface AppContextType {
  students: Student[];
  setStudents: (u: Updater<Student>) => void;
  enrollments: Enrollment[];
  setEnrollments: (u: Updater<Enrollment>) => void;
  revenues: Revenue[];
  setRevenues: (u: Updater<Revenue>) => void;
  attendanceLogs: AttendanceLog[];
  setAttendanceLogs: (u: Updater<AttendanceLog>) => void;
  expenseLogs: ExpenseLog[];
  setExpenseLogs: (u: Updater<ExpenseLog>) => void;
  schedule: ClassSlot[];
  setSchedule: (u: Updater<ClassSlot>) => void;
  plans: Plan[];
  setPlans: (u: Updater<Plan>) => void;
  scheduledPayments: ScheduledPayment[];
  setScheduledPayments: (u: Updater<ScheduledPayment>) => void;
  expenseCategories: Expense[];
  setExpenseCategories: (u: Updater<Expense>) => void;
  lessonTypes: LessonType[];
  setLessonTypes: (u: Updater<LessonType>) => void;
  lessonPlans: LessonPlan[];
  setLessonPlans: (u: Updater<LessonPlan>) => void;
  activities: Activity[];
  setActivities: (u: Updater<Activity>) => void;
  tests: Test[];
  setTests: (u: Updater<Test>) => void;
  testResults: TestResult[];
  setTestResults: (u: Updater<TestResult>) => void;
  loading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const parseDate = (dStr: string) => {
  if (!dStr) return null;
  const parts = dStr.split("-");
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }
  const partsBr = dStr.split("/");
  if (partsBr.length === 3) {
    return new Date(Number(partsBr[2]), Number(partsBr[1]) - 1, Number(partsBr[0]));
  }
  return null;
};

export const calculateAge = (birthDateStr: string) => {
  if (!birthDateStr) return 0;
  const birthDate = parseDate(birthDateStr);
  if (!birthDate) return 0;
  const now = new Date();
  let age = now.getFullYear() - birthDate.getFullYear();
  const m = now.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

export const getCategoryFromBirthDate = (birthDateStr: string): Student["categoria"] => {
  if (!birthDateStr) return "Infantil";
  const age = calculateAge(birthDateStr);
  if (age >= 13 && age <= 17) return "Juvenil";
  if (age > 17) return "Adulto";
  return "Infantil";
};

export const toIsoDate = (dateStr: string) => {
  if (!dateStr) return "";
  if (dateStr.includes("/")) {
    const [d, m, y] = dateStr.split("/");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return dateStr.split("T")[0];
};

// ========== Mappers DB <-> App ==========
const dbToStudent = (r: any): Student => ({
  id: r.id,
  nome: r.nome,
  whatsappAluno: r.whatsapp_aluno ?? "",
  responsavel: r.responsavel ?? "",
  cpfResponsavel: r.cpf_responsavel ?? "",
  whatsappResponsavel: r.whatsapp_responsavel ?? "",
  dataNascimento: r.data_nascimento ?? "",
  sexo: (r.sexo as "M" | "F") ?? "M",
  dataEntrada: r.data_entrada,
  categoria: r.categoria,
  planoId: r.plano_id ?? "",
  vencimento: r.vencimento,
  status: r.status,
  camiseta: r.camiseta,
  kit: r.kit,
  indicacao: r.indicacao ?? "",
  observacoes: r.observacoes ?? "",
});
const studentToDb = (s: Partial<Student>) => ({
  ...(s.id ? { id: s.id } : {}),
  nome: s.nome,
  whatsapp_aluno: s.whatsappAluno || null,
  responsavel: s.responsavel || null,
  cpf_responsavel: s.cpfResponsavel || null,
  whatsapp_responsavel: s.whatsappResponsavel || null,
  data_nascimento: s.dataNascimento || null,
  sexo: s.sexo || null,
  data_entrada: s.dataEntrada,
  categoria: s.categoria,
  plano_id: s.planoId || null,
  vencimento: s.vencimento,
  status: s.status,
  camiseta: s.camiseta || null,
  kit: s.kit || null,
  indicacao: s.indicacao || null,
  observacoes: s.observacoes || null,
});

const dbToSlot = (r: any): ClassSlot => ({
  id: r.id,
  quadra: r.quadra,
  dia: r.dia,
  horario: r.horario,
  turmaId: r.turma_codigo,
});
const slotToDb = (s: Partial<ClassSlot>) => ({
  ...(s.id ? { id: s.id } : {}),
  quadra: s.quadra,
  dia: s.dia,
  horario: s.horario,
  turma_codigo: s.turmaId,
});

const dbToEnrollment = (r: any): Enrollment => ({
  id: r.id,
  alunoId: r.aluno_id,
  turmaId: r.turma_id,
});
const enrollmentToDb = (e: Partial<Enrollment>) => ({
  ...(e.id ? { id: e.id } : {}),
  aluno_id: e.alunoId,
  turma_id: e.turmaId,
});

const dbToAttendance = (r: any): AttendanceLog => ({
  id: r.id,
  alunoId: r.aluno_id,
  // Presenças de Miniliga não pertencem a uma turma: no banco ficam com turma_id nulo
  turmaId: r.turma_id ?? "miniliga",
  data: r.data,
  presente: r.presente as AttendanceLog["presente"],
  dataRealizacao: r.data_realizacao,
  motivoCancelamento: r.motivo_cancelamento,
  miniligaSessionId: r.miniliga_session_id ?? undefined,
  miniligaPontos: r.miniliga_pontos ?? undefined,
});
const attendanceToDb = (a: Partial<AttendanceLog>) => ({
  ...(a.id ? { id: a.id } : {}),
  aluno_id: a.alunoId,
  turma_id: a.turmaId === "miniliga" ? null : a.turmaId,
  data: a.data,
  presente: a.presente,
  data_realizacao: a.dataRealizacao || null,
  motivo_cancelamento: a.motivoCancelamento || null,
  miniliga_session_id: a.miniligaSessionId ?? null,
  miniliga_pontos: a.miniligaPontos ?? null,
});

const dbToPlan = (r: any): Plan => ({
  id: r.id,
  nome: r.nome,
  valor: Number(r.valor),
  turno: r.turno,
  frequencia: r.frequencia,
  periodicidade: r.periodicidade,
});
const planToDb = (p: Partial<Plan>) => ({
  ...(p.id ? { id: p.id } : {}),
  nome: p.nome,
  valor: p.valor,
  turno: p.turno,
  frequencia: p.frequencia,
  periodicidade: p.periodicidade,
});

// Revenue: DB usa data ISO (YYYY-MM-DD), app usa DD/MM/YYYY no campo `vencimento`
const isoToBr = (iso?: string | null) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};
const brToIso = (br?: string | null) => {
  if (!br) return null;
  if (br.includes("-") && br.split("-")[0].length === 4) return br; // já ISO YYYY-MM-DD
  const parts = br.split("/");
  if (parts.length !== 3) return br;
  const [d, m, y] = parts;
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
};
const dbToRevenue = (r: any): Revenue => ({
  id: r.id,
  alunoId: r.aluno_id,
  aluno: r.aluno_nome,
  plano: r.plano_nome,
  vencimento: isoToBr(r.vencimento),
  valor: Number(r.valor),
  status: r.status,
});
const revenueToDb = (r: Partial<Revenue> & { alunoId?: string | null }) => ({
  ...(r.id ? { id: r.id } : {}),
  aluno_id: r.alunoId || null,
  aluno_nome: r.aluno,
  plano_nome: r.plano,
  vencimento: brToIso(r.vencimento),
  valor: r.valor,
  status: r.status,
});

const dbToScheduled = (r: any): ScheduledPayment => ({
  id: r.id,
  fornecedor: r.fornecedor,
  valor: Number(r.valor),
  categoria: r.categoria,
  vencimento: r.vencimento,
  status: r.status as ScheduledPayment["status"],
});
const scheduledToDb = (p: Partial<ScheduledPayment>) => ({
  ...(p.id ? { id: p.id } : {}),
  fornecedor: p.fornecedor,
  valor: p.valor,
  categoria: p.categoria,
  vencimento: p.vencimento,
  status: p.status,
});

const dbToExpenseCategory = (r: any): Expense => ({
  id: r.id,
  categoria: r.categoria,
  valor: Number(r.valor),
});
const expenseCategoryToDb = (e: Partial<Expense>) => ({
  ...(e.id ? { id: e.id } : {}),
  categoria: e.categoria,
  valor: e.valor,
});

const dbToLessonType = (r: any): LessonType => ({
  id: r.id,
  nome: r.nome,
});
const lessonTypeToDb = (l: Partial<LessonType>) => ({
  ...(l.id ? { id: l.id } : {}),
  nome: l.nome,
});

const dbToLessonPlan = (r: any): LessonPlan => ({
  id: r.id,
  data: r.data,
  turmaId: r.turma_id,
  quadra: r.quadra,
  lessonTypeId: r.lesson_type_id,
  observacoes: r.observacoes ?? "",
});
const lessonPlanToDb = (l: Partial<LessonPlan>) => ({
  ...(l.id ? { id: l.id } : {}),
  data: l.data,
  turma_id: l.turmaId,
  quadra: l.quadra,
  lesson_type_id: l.lessonTypeId,
  observacoes: l.observacoes || null,
});

const dbToActivity = (r: any): Activity => ({
  id: r.id,
  nome: r.nome,
  quantidadeLancamentos: r.quantidade_lancamentos,
});
const activityToDb = (a: Partial<Activity>) => ({
  ...(a.id ? { id: a.id } : {}),
  nome: a.nome,
  quantidade_lancamentos: a.quantidadeLancamentos,
});

const dbToTest = (r: any): Test => ({
  id: r.id,
  data: r.data,
  slotId: r.slot_id,
  atividadesIds: r.atividades_ids ?? [],
});
const testToDb = (t: Partial<Test>) => ({
  ...(t.id ? { id: t.id } : {}),
  data: t.data,
  slot_id: t.slotId,
  atividades_ids: t.atividadesIds,
});

const dbToTestResult = (r: any): TestResult => ({
  id: r.id,
  testId: r.test_id,
  alunoId: r.aluno_id,
  atividadeId: r.atividade_id,
  acertos: r.acertos,
});
const testResultToDb = (r: Partial<TestResult>) => ({
  ...(r.id ? { id: r.id } : {}),
  test_id: r.testId,
  aluno_id: r.alunoId,
  atividade_id: r.atividadeId,
  acertos: r.acertos,
});

// Diff helper: aplica novo array contra antigo, fazendo upsert/delete
async function syncTable<T extends { id: string }>(
  table: string,
  oldArr: T[],
  newArr: T[],
  toDb: (item: any) => any
) {
  const oldIds = new Set(oldArr.map((x) => x.id));
  const newIds = new Set(newArr.map((x) => x.id));

  // 1. Identificar Deções
  const toDelete = [...oldIds].filter((id) => !newIds.has(id));
  if (toDelete.length > 0) {
    const { error } = await supabase.from(table as any).delete().in("id", toDelete);
    if (error) {
      console.error(`Erro ao deletar em ${table}:`, error);
      throw error;
    }
  }

  // 2. Identificar Inserções (novos itens)
  const toInsert = newArr.filter((n) => !oldIds.has(n.id));
  if (toInsert.length > 0) {
    const { error } = await supabase.from(table as any).insert(toInsert.map(toDb));
    if (error) {
      console.error(`Erro ao inserir em ${table}:`, error);
      throw error;
    }
  }

  // 3. Identificar Updates (itens existentes que mudaram)
  const toUpdate = newArr.filter((n) => {
    const old = oldArr.find((o) => o.id === n.id);
    return old && JSON.stringify(old) !== JSON.stringify(n);
  });
  
  if (toUpdate.length > 0) {
    // Para updates, o Supabase upsert com IDs existentes funciona como update
    const { error } = await supabase.from(table as any).upsert(toUpdate.map(toDb));
    if (error) {
      console.error(`Erro ao atualizar em ${table}:`, error);
      throw error;
    }
  }
}

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [students, setStudentsState] = useState<Student[]>([]);
  const [enrollments, setEnrollmentsState] = useState<Enrollment[]>([]);
  const [revenues, setRevenuesState] = useState<Revenue[]>([]);
  const [attendanceLogs, setAttendanceLogsState] = useState<AttendanceLog[]>([]);
  const [expenseLogs, setExpenseLogsState] = useState<ExpenseLog[]>([]);
  const [schedule, setScheduleState] = useState<ClassSlot[]>([]);
  const [plans, setPlansState] = useState<Plan[]>([]);
  const [scheduledPayments, setScheduledPaymentsState] = useState<ScheduledPayment[]>([]);
  const [expenseCategories, setExpenseCategoriesState] = useState<Expense[]>([]);
  const [lessonTypes, setLessonTypesState] = useState<LessonType[]>([]);
  const [lessonPlans, setLessonPlansState] = useState<LessonPlan[]>([]);
  const [activities, setActivitiesState] = useState<Activity[]>([]);
  const [tests, setTestsState] = useState<Test[]>([]);
  const [testResults, setTestResultsState] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);

  // Refs para garantir sincronização com o estado mais atualizado absoluto
  const revenuesRef = useRef<Revenue[]>([]);
  useEffect(() => { revenuesRef.current = revenues; }, [revenues]);

  const studentsRef = useRef<Student[]>([]);
  useEffect(() => { studentsRef.current = students; }, [students]);

  const scheduledPaymentsRef = useRef<ScheduledPayment[]>([]);
  useEffect(() => { scheduledPaymentsRef.current = scheduledPayments; }, [scheduledPayments]);

  // Carrega tudo do banco quando o usuário autentica
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      // Helper: busca paginada para tabelas com mais de 1000 registros
      const fetchAll = async (table: string) => {
        let allData: any[] = [];
        let from = 0;
        const batchSize = 1000;
        while (true) {
          const { data, error } = await supabase.from(table as any).select("*").range(from, from + batchSize - 1);
          if (error || !data || data.length === 0) break;
          allData = allData.concat(data);
          if (data.length < batchSize) break;
          from += batchSize;
        }
        return allData;
      };

      const [
        sRes,
        pRes,
        slRes,
        eRes,
        revenueData,
        aRes,
        spRes,
        ecRes,
        ltRes,
        lpRes,
        actRes,
        tRes,
        trRes,
      ] = await Promise.all([
        supabase.from("students").select("*").limit(10000),
        supabase.from("plans").select("*").limit(10000),
        supabase.from("schedule_slots").select("*").limit(10000),
        supabase.from("enrollments").select("*").limit(10000),
        fetchAll("revenues"),
        fetchAll("attendance_logs"),
        supabase.from("scheduled_payments").select("*").limit(10000),
        supabase.from("expense_categories").select("*").limit(10000),
        supabase.from("lesson_types").select("*").limit(10000),
        supabase.from("lesson_plans").select("*").limit(10000),
        supabase.from("activities").select("*").limit(10000),
        supabase.from("tests").select("*").limit(10000),
        supabase.from("test_results").select("*").limit(10000),
      ]);
      if (cancelled) return;
      
      const loadedRevenues = revenueData.map(dbToRevenue);
      const rawStudents = (sRes.data ?? []).map(dbToStudent);
      const correctedStudents = rawStudents.map((student) => {
        if (student.dataNascimento) {
          const correctCategory = getCategoryFromBirthDate(student.dataNascimento);
          if (student.categoria !== correctCategory) {
            return { ...student, categoria: correctCategory };
          }
        }
        return student;
      });

      const mismatchStudents = correctedStudents.filter(
        (s, idx) => s.categoria !== rawStudents[idx].categoria
      );

      if (mismatchStudents.length > 0) {
        console.log("Detectados alunos com categorias desatualizadas de acordo com a idade. Corrigindo no Supabase...", mismatchStudents);
        Promise.all(mismatchStudents.map((student) =>
          supabase
            .from("students")
            .update({ categoria: student.categoria })
            .eq("id", student.id)
        )).then((results) => {
            const error = results.find((result) => result.error)?.error;
            if (error) {
              console.error("Erro ao sincronizar categorias corrigidas no Supabase:", error);
            } else {
              console.log("Categorias corrigidas sincronizadas com sucesso no Supabase.");
            }
          });
      }

      setStudentsState(correctedStudents);
      setEnrollmentsState((eRes.data ?? []).map(dbToEnrollment));
      setRevenuesState(loadedRevenues);
      setAttendanceLogsState((aRes ?? []).map(dbToAttendance));
      setPlansState((pRes.data ?? []).map(dbToPlan));
      setScheduleState((slRes.data ?? []).map(dbToSlot));
      const sp = (spRes.data ?? []).map(dbToScheduled);
      setScheduledPaymentsState(sp);
      // expenseLogs derivados de pagamentos pagos
      setExpenseLogsState(
        sp
          .filter((p) => p.status === "Pago")
          .map((p) => ({ id: p.id, categoria: p.categoria, valor: p.valor, data: p.vencimento }))
      );
      setExpenseCategoriesState((ecRes.data ?? []).map(dbToExpenseCategory));
      setLessonTypesState((ltRes.data ?? []).map(dbToLessonType));
      setLessonPlansState((lpRes.data ?? []).map(dbToLessonPlan));
      setActivitiesState((actRes.data ?? []).map(dbToActivity));
      setTestsState((tRes.data ?? []).map(dbToTest));
      setTestResultsState((trRes.data ?? []).map(dbToTestResult));
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const setRevenues = (u: Updater<Revenue>) => {
    const prev = revenuesRef.current;
    const next = typeof u === "function" ? (u as (p: Revenue[]) => Revenue[])(prev) : u;
    setRevenuesState(next);
    syncTable("revenues", prev, next, revenueToDb)
      .then(() => toast.success("Registrado no banco de dados!"))
      .catch((err) => {
        console.error("Erro ao sincronizar revenues:", err);
        toast.error("Falha ao salvar no servidor. Verifique sua conexão.");
      });
  };

  const setStudents = (u: Updater<Student>) => {
    const prev = studentsRef.current;
    const next = typeof u === "function" ? (u as (p: Student[]) => Student[])(prev) : u;
    setStudentsState(next);
    syncTable("students", prev, next, studentToDb).catch((e) => {
      console.error("Erro ao sincronizar students:", e);
      toast.error("Falha ao salvar aluno no banco de dados. Verifique a conexão ou os campos.");
    });
  };

  const setEnrollments = (u: Updater<Enrollment>) => {
    setEnrollmentsState((prev) => {
      const next = typeof u === "function" ? (u as (p: Enrollment[]) => Enrollment[])(prev) : u;
      syncTable("enrollments", prev, next, enrollmentToDb).catch((e) => {
        console.error("Erro ao sincronizar enrollments:", e);
        toast.error("Falha ao salvar matrícula na turma no banco de dados.");
      });
      return next;
    });
  };

  const setAttendanceLogs = (u: Updater<AttendanceLog>) => {
    setAttendanceLogsState((prev) => {
      const next = typeof u === "function" ? (u as (p: AttendanceLog[]) => AttendanceLog[])(prev) : u;
      syncTable("attendance_logs", prev, next, attendanceToDb).catch((e) => {
        console.error("Erro ao sincronizar attendance_logs:", e);
        toast.error("Falha ao salvar presença no banco de dados.");
      });
      return next;
    });
  };

  const setSchedule = (u: Updater<ClassSlot>) => {
    setScheduleState((prev) => {
      const next = typeof u === "function" ? (u as (p: ClassSlot[]) => ClassSlot[])(prev) : u;
      syncTable("schedule_slots", prev, next, slotToDb).catch(e => console.error(e));
      return next;
    });
  };

  const setPlans = (u: Updater<Plan>) => {
    setPlansState((prev) => {
      const next = typeof u === "function" ? (u as (p: Plan[]) => Plan[])(prev) : u;
      syncTable("plans", prev, next, planToDb).catch(e => console.error(e));
      return next;
    });
  };

  const setExpenseCategories = (u: Updater<Expense>) => {
    setExpenseCategoriesState((prev) => {
      const next = typeof u === "function" ? (u as (p: Expense[]) => Expense[])(prev) : u;
      syncTable("expense_categories", prev, next, expenseCategoryToDb).catch(e => console.error(e));
      return next;
    });
  };

  const setScheduledPayments = (u: Updater<ScheduledPayment>) => {
    const prev = scheduledPaymentsRef.current;
    const next = typeof u === "function" ? (u as (p: ScheduledPayment[]) => ScheduledPayment[])(prev) : u;
    
    scheduledPaymentsRef.current = next;
    setScheduledPaymentsState(next);
    // refresh expense logs derivados
    setExpenseLogsState(
      next
        .filter((p) => p.status === "Pago")
        .map((p) => ({ id: p.id, categoria: p.categoria, valor: p.valor, data: p.vencimento }))
    );
    syncTable("scheduled_payments", prev, next, scheduledToDb).catch((err) =>
      console.error("Erro ao sincronizar scheduled_payments:", err)
    );
  };

  // ExpenseLogs é derivado, mas mantemos o setter por compat (no-op, calcula via scheduledPayments)
  const setExpenseLogs = (_u: Updater<ExpenseLog>) => {
    // não persistido diretamente — derive via scheduled_payments
  };

  const setLessonTypes = (u: Updater<LessonType>) => {
    setLessonTypesState((prev) => {
      const next = typeof u === "function" ? (u as (p: LessonType[]) => LessonType[])(prev) : u;
      syncTable("lesson_types", prev, next, lessonTypeToDb).catch(e => console.error(e));
      return next;
    });
  };

  const setLessonPlans = (u: Updater<LessonPlan>) => {
    setLessonPlansState((prev) => {
      const next = typeof u === "function" ? (u as (p: LessonPlan[]) => LessonPlan[])(prev) : u;
      syncTable("lesson_plans", prev, next, lessonPlanToDb).catch(e => console.error(e));
      return next;
    });
  };

  const setActivities = (u: Updater<Activity>) => {
    setActivitiesState((prev) => {
      const next = typeof u === "function" ? (u as (p: Activity[]) => Activity[])(prev) : u;
      syncTable("activities", prev, next, activityToDb).catch(e => console.error(e));
      return next;
    });
  };

  const setTests = (u: Updater<Test>) => {
    setTestsState((prev) => {
      const next = typeof u === "function" ? (u as (p: Test[]) => Test[])(prev) : u;
      syncTable("tests", prev, next, testToDb).catch(e => console.error(e));
      return next;
    });
  };

  const setTestResults = (u: Updater<TestResult>) => {
    setTestResultsState((prev) => {
      const next = typeof u === "function" ? (u as (p: TestResult[]) => TestResult[])(prev) : u;
      syncTable("test_results", prev, next, testResultToDb).catch(e => console.error(e));
      return next;
    });
  };

  return (
    <AppContext.Provider
      value={{
        students,
        setStudents,
        enrollments,
        setEnrollments,
        revenues,
        setRevenues,
        attendanceLogs,
        setAttendanceLogs,
        expenseLogs,
        setExpenseLogs,
        schedule,
        setSchedule,
        plans,
        setPlans,
        scheduledPayments,
        setScheduledPayments,
        expenseCategories,
        setExpenseCategories,
        lessonTypes,
        setLessonTypes,
        lessonPlans,
        setLessonPlans,
        activities,
        setActivities,
        tests,
        setTests,
        testResults,
        setTestResults,
        loading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
};
