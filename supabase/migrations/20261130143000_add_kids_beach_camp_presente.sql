-- Adiciona 'Kids Beach Camp' aos valores permitidos em attendance_logs.presente
ALTER TABLE public.attendance_logs DROP CONSTRAINT IF EXISTS attendance_logs_presente_check;
ALTER TABLE public.attendance_logs ADD CONSTRAINT attendance_logs_presente_check
  CHECK (presente IN ('Presente', 'Falta', 'Cancelado', 'Miniliga', 'Reposição', 'Kids Beach Camp'));
