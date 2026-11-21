-- Adiciona coluna cpf_responsavel na tabela students
ALTER TABLE public.students
ADD COLUMN IF NOT EXISTS cpf_responsavel TEXT;
