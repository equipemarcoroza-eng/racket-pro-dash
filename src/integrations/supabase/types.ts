export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          created_at: string
          id: string
          nome: string
          quantidade_lancamentos: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          quantidade_lancamentos?: number
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          quantidade_lancamentos?: number
        }
        Relationships: []
      }
      attendance_logs: {
        Row: {
          aluno_id: string
          created_at: string
          data: string
          data_realizacao: string | null
          id: string
          miniliga_pontos: number | null
          miniliga_session_id: string | null
          motivo_cancelamento: string | null
          presente: string
          turma_id: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          data: string
          data_realizacao?: string | null
          id?: string
          miniliga_pontos?: number | null
          miniliga_session_id?: string | null
          motivo_cancelamento?: string | null
          presente: string
          turma_id?: string | null
        }
        Update: {
          aluno_id?: string
          created_at?: string
          data?: string
          data_realizacao?: string | null
          id?: string
          miniliga_pontos?: number | null
          miniliga_session_id?: string | null
          motivo_cancelamento?: string | null
          presente?: string
          turma_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_logs_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "schedule_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      beachpark_acessos: {
        Row: {
          aberto_em: string
          agente: string | null
          id: string
          link_id: string
        }
        ComputedFields: never
        Insert: {
          aberto_em?: string
          agente?: string | null
          id?: string
          link_id: string
        }
        Update: {
          aberto_em?: string
          agente?: string | null
          id?: string
          link_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beachpark_acessos_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "beachpark_links"
            referencedColumns: ["id"]
          },
        ]
      }
      beachpark_apresentacoes: {
        Row: {
          dados: NonNullable<Json>
          publicado_em: string
          publicado_por: string | null
          versao: string
        }
        ComputedFields: never
        Insert: {
          dados: NonNullable<Json>
          publicado_em?: string
          publicado_por?: string | null
          versao: string
        }
        Update: {
          dados?: NonNullable<Json>
          publicado_em?: string
          publicado_por?: string | null
          versao?: string
        }
        Relationships: []
      }
      beachpark_estado: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          dados: NonNullable<Json>
          id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          dados: NonNullable<Json>
          id?: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          dados?: NonNullable<Json>
          id?: string
        }
        Relationships: []
      }
      beachpark_links: {
        Row: {
          created_at: string
          criado_por: string | null
          destinatario: string
          expira_em: string
          id: string
          observacao: string | null
          revogado: boolean
          token: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          destinatario: string
          expira_em: string
          id?: string
          observacao?: string | null
          revogado?: boolean
          token?: string
          versao: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          destinatario?: string
          expira_em?: string
          id?: string
          observacao?: string | null
          revogado?: boolean
          token?: string
          versao?: string
        }
        Relationships: []
      }
      beachpark_membros: {
        Row: {
          created_at: string
          email: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          nome: string
        }
        Update: {
          created_at?: string
          email?: string
          nome?: string
        }
        Relationships: []
      }
      beachpark_registros: {
        Row: {
          autor_email: string | null
          autor_nome: string | null
          created_at: string
          id: string
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          autor_email?: string | null
          autor_nome?: string | null
          created_at?: string
          id?: string
          texto: string
          tipo?: string
        }
        Update: {
          autor_email?: string | null
          autor_nome?: string | null
          created_at?: string
          id?: string
          texto?: string
          tipo?: string
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          aluno_id: string
          created_at: string
          id: string
          turma_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          id?: string
          turma_id: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          id?: string
          turma_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "schedule_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          categoria: string
          created_at: string
          id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          id?: string
          valor?: number
        }
        Update: {
          categoria?: string
          created_at?: string
          id?: string
          valor?: number
        }
        Relationships: []
      }
      lesson_plans: {
        Row: {
          created_at: string
          data: string
          id: string
          lesson_type_id: string
          observacoes: string | null
          quadra: string | null
          turma_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          id?: string
          lesson_type_id: string
          observacoes?: string | null
          quadra?: string | null
          turma_id: string
        }
        Update: {
          created_at?: string
          data?: string
          id?: string
          lesson_type_id?: string
          observacoes?: string | null
          quadra?: string | null
          turma_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_plans_lesson_type_id_fkey"
            columns: ["lesson_type_id"]
            isOneToOne: false
            referencedRelation: "lesson_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_plans_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "schedule_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_types: {
        Row: {
          created_at: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      miniliga_sessions: {
        Row: {
          courts_count: number
          created_at: string
          current_round: number
          date: string
          duration_seconds: number
          has_bonus_final: boolean
          has_semifinais: boolean
          has_tiebreak_simples: boolean
          id: string
          is_simulation: boolean
          matches: NonNullable<Json>
          model_type: string
          participant_count: number
          participants: NonNullable<Json>
          status: string
          title: string
          total_rounds: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          courts_count?: number
          created_at?: string
          current_round?: number
          date: string
          duration_seconds?: number
          has_bonus_final?: boolean
          has_semifinais?: boolean
          has_tiebreak_simples?: boolean
          id: string
          is_simulation?: boolean
          matches?: NonNullable<Json>
          model_type: string
          participant_count: number
          participants?: NonNullable<Json>
          status?: string
          title: string
          total_rounds?: number
          updated_at?: string
        }
        Update: {
          courts_count?: number
          created_at?: string
          current_round?: number
          date?: string
          duration_seconds?: number
          has_bonus_final?: boolean
          has_semifinais?: boolean
          has_tiebreak_simples?: boolean
          id?: string
          is_simulation?: boolean
          matches?: NonNullable<Json>
          model_type?: string
          participant_count?: number
          participants?: NonNullable<Json>
          status?: string
          title?: string
          total_rounds?: number
          updated_at?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          created_at: string
          frequencia: string
          id: string
          nome: string
          periodicidade: string
          turno: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          frequencia: string
          id?: string
          nome: string
          periodicidade: string
          turno: string
          updated_at?: string
          valor?: number
        }
        Update: {
          created_at?: string
          frequencia?: string
          id?: string
          nome?: string
          periodicidade?: string
          turno?: string
          updated_at?: string
          valor?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      revenues: {
        Row: {
          aluno_id: string | null
          aluno_nome: string
          created_at: string
          id: string
          pago_em: string | null
          plano_nome: string
          status: string
          updated_at: string
          valor: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          aluno_nome: string
          created_at?: string
          id?: string
          pago_em?: string | null
          plano_nome: string
          status?: string
          updated_at?: string
          valor: number
          vencimento: string
        }
        Update: {
          aluno_id?: string | null
          aluno_nome?: string
          created_at?: string
          id?: string
          pago_em?: string | null
          plano_nome?: string
          status?: string
          updated_at?: string
          valor?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "revenues_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_slots: {
        Row: {
          created_at: string
          dia: string
          horario: string
          id: string
          quadra: string
          turma_codigo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dia: string
          horario: string
          id?: string
          quadra: string
          turma_codigo: string
        }
        Update: {
          created_at?: string
          dia?: string
          horario?: string
          id?: string
          quadra?: string
          turma_codigo?: string
        }
        Relationships: []
      }
      scheduled_payments: {
        Row: {
          categoria: string
          created_at: string
          fornecedor: string
          id: string
          pago_em: string | null
          status: string
          updated_at: string
          valor: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          fornecedor: string
          id?: string
          pago_em?: string | null
          status?: string
          updated_at?: string
          valor: number
          vencimento: string
        }
        Update: {
          categoria?: string
          created_at?: string
          fornecedor?: string
          id?: string
          pago_em?: string | null
          status?: string
          updated_at?: string
          valor?: number
          vencimento?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          camiseta: string | null
          categoria: string
          cpf_responsavel: string | null
          created_at: string
          data_entrada: string
          data_nascimento: string | null
          id: string
          indicacao: string | null
          kit: string | null
          nome: string
          observacoes: string | null
          plano_id: string | null
          responsavel: string | null
          sexo: string | null
          status: string
          updated_at: string
          vencimento: string
          whatsapp_aluno: string | null
          whatsapp_responsavel: string | null
        }
        ComputedFields: never
        Insert: {
          camiseta?: string | null
          categoria: string
          cpf_responsavel?: string | null
          created_at?: string
          data_entrada?: string
          data_nascimento?: string | null
          id?: string
          indicacao?: string | null
          kit?: string | null
          nome: string
          observacoes?: string | null
          plano_id?: string | null
          responsavel?: string | null
          sexo?: string | null
          status?: string
          updated_at?: string
          vencimento: string
          whatsapp_aluno?: string | null
          whatsapp_responsavel?: string | null
        }
        Update: {
          camiseta?: string | null
          categoria?: string
          cpf_responsavel?: string | null
          created_at?: string
          data_entrada?: string
          data_nascimento?: string | null
          id?: string
          indicacao?: string | null
          kit?: string | null
          nome?: string
          observacoes?: string | null
          plano_id?: string | null
          responsavel?: string | null
          sexo?: string | null
          status?: string
          updated_at?: string
          vencimento?: string
          whatsapp_aluno?: string | null
          whatsapp_responsavel?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      test_results: {
        Row: {
          acertos: number
          aluno_id: string
          atividade_id: string
          created_at: string
          id: string
          test_id: string
        }
        ComputedFields: never
        Insert: {
          acertos?: number
          aluno_id: string
          atividade_id: string
          created_at?: string
          id?: string
          test_id: string
        }
        Update: {
          acertos?: number
          aluno_id?: string
          atividade_id?: string
          created_at?: string
          id?: string
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_results_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_results_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_results_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      tests: {
        Row: {
          atividades_ids: string[]
          created_at: string
          data: string
          id: string
          slot_id: string
        }
        ComputedFields: never
        Insert: {
          atividades_ids: string[]
          created_at?: string
          data: string
          id?: string
          slot_id: string
        }
        Update: {
          atividades_ids?: string[]
          created_at?: string
          data?: string
          id?: string
          slot_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tests_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "schedule_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      beachpark_abrir_apresentacao: {
        Args: { p_agente?: string; p_token: string }
        Returns: Json
      }
      beachpark_is_member: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "professor" | "aluno"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "professor", "aluno"],
    },
  },
} as const
