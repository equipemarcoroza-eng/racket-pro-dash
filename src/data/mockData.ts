// Tipos e constantes compartilhadas. Os dados reais vivem no Supabase
// e são gerenciados via AppContext. Os arrays "mock*" abaixo são vazios
// e mantidos apenas por compatibilidade com imports antigos.

export interface Plan {
  id: string;
  nome: string;
  valor: number;
  turno: string;
  frequencia: string;
  periodicidade: string;
}

export const mockPlans: Plan[] = [];

export const getFrequenciaCount = (frequencia: string): number => {
  if (frequencia.startsWith("1")) return 1;
  if (frequencia.startsWith("2")) return 2;
  if (frequencia.startsWith("3")) return 3;
  return 1;
};

export const CLASS_LIMIT = 7;

export interface Student {
  id: string;
  nome: string;
  whatsappAluno: string;
  responsavel: string;
  cpfResponsavel?: string;
  whatsappResponsavel: string;
  dataNascimento: string;
  sexo: "M" | "F";
  dataEntrada: string;
  categoria: "Infantil" | "Juvenil" | "Adulto";
  planoId: string;
  vencimento: string;
  status: "Ativo" | "Inativo" | "Em análise" | "Passado" | "Extras";
  camiseta?: "12" | "14" | "16" | "PP" | "P" | "M" | "G" | "GG";
  kit?: "Sim" | "Não";
  indicacao?: string;
  observacoes?: string;
}

export const mockStudents: Student[] = [];

export interface ClassSlot {
  id: string;
  quadra: string;
  dia: string;
  horario: string;
  turmaId: string;
}

export const mockSchedule: ClassSlot[] = [];

export interface Enrollment {
  id: string;
  alunoId: string;
  turmaId: string;
}

export const mockEnrollments: Enrollment[] = [];

export interface AttendanceLog {
  id: string;
  alunoId: string;
  turmaId: string;
  data: string;
  presente: "Presente" | "Falta" | "Cancelado" | "Miniliga" | "Reposição" | "Kids Beach Camp";
  dataRealizacao?: string;
  motivoCancelamento?: string;
  /** Miniliga que gerou este registro (presente === "Miniliga") */
  miniligaSessionId?: string;
  /** Pontos de classificação ganhos na Miniliga (1º lugar recebe mais) */
  miniligaPontos?: number;
}

export const mockAttendanceLogs: AttendanceLog[] = [];

// Legacy
export interface AttendanceRecord {
  alunoId: string;
  alunoNome: string;
  presente: boolean | null;
  horarioRegistro: string;
}

export const mockAttendance: AttendanceRecord[] = [];

export interface Revenue {
  id: string;
  alunoId?: string;
  aluno: string;
  plano: string;
  vencimento: string; // DD/MM/YYYY
  valor: number;
  status: "Pago" | "Em atraso" | "Gerada" | "Isento";
}

export const mockRevenue: Revenue[] = [];

export interface ExpenseLog {
  id: string;
  categoria: string;
  valor: number;
  data: string;
}

export const mockExpenseLogs: ExpenseLog[] = [];

export interface Expense {
  id: string;
  categoria: string;
  valor: number;
}

export const mockExpenseCategories: Expense[] = [];

export interface ScheduledPayment {
  id: string;
  fornecedor: string;
  valor: number;
  categoria: string;
  vencimento: string; // YYYY-MM-DD
  status: "Em Aberto" | "Pago";
}

export const mockScheduledPayments: ScheduledPayment[] = [];

export interface LessonType {
  id: string;
  nome: string;
}

export const mockLessonTypes: LessonType[] = [];

export interface LessonPlan {
  id: string;
  data: string; // YYYY-MM-DD
  turmaId: string;
  quadra: string;
  lessonTypeId: string;
  observacoes?: string;
}

export const mockLessonPlans: LessonPlan[] = [];

export interface Activity {
  id: string;
  nome: string;
  quantidadeLancamentos: number;
}

export interface Test {
  id: string;
  data: string; // YYYY-MM-DD
  slotId: string;
  atividadesIds: string[];
}

export interface TestResult {
  id: string;
  testId: string;
  alunoId: string;
  atividadeId: string;
  acertos: number;
}

export const mockActivities: Activity[] = [];
export const mockTests: Test[] = [];
export const mockTestResults: TestResult[] = [];
