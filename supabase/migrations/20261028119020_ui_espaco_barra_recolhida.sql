-- UI-ESPACO-01 (mock aprovado 28/11 09:37; E2 = no banco, vale em qualquer computador) — a barra lateral recolhida é escolha DO USUÁRIO.
-- Uma coluna em `profiles` (uma linha por usuário: 13 de 13 conferidos, `user_id` único). Quem grava é o próprio usuário pela política que
-- já existe (`profiles_update_tenant`: a própria linha); nenhuma função nova. Coluna nova com padrão constante = só metadado (sem reescrever).
SET LOCAL lock_timeout = '2s';
ALTER TABLE public.profiles ADD COLUMN barra_lateral_recolhida boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.profiles.barra_lateral_recolhida IS
  'UI-ESPACO-01: a barra lateral do app aberta (false) ou só com os ícones (true); o próprio usuário grava (profiles_update_tenant).';