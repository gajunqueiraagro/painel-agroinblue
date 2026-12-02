/**
 * SAFRA-NAO-PASSA-01 (C) (Gabriel 01/12 10:34: "a sugestão passa despercebida e não salva") — banco FALSO, dado SINTÉTICO:
 *   S1 EDIÇÃO com o campo vazio: a safra da competência ENTRA no estado (o Salvar a grava), com o selo "sugerida" e "grava ao salvar"
 *   S2 o operador troca → o selo sai (vale a escolha)
 *   S3 classificação presa (`travado`: OC/transferência) → nada é escrito
 *   S4 NOVO: o estado segue vazio (P138: na criação quem grava é o gatilho do banco; o campo só mostra)
 *   S5 o hook diz se JÁ respondeu (o aviso "sem safra — escolha" não pisca) e o rodapé do modal liga o aviso (fonte)
 */
import React, { useState } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act, renderHook } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const B = vi.hoisted(() => ({ safra: 's2627' as string | null, chamadas: 0 }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: async (nome: string) => {
      if (nome === '_fn_safra_da_competencia') { B.chamadas += 1; return { data: B.safra, error: null }; }
      return { data: null, error: null };
    },
  },
}));

import { ClassificacaoLancamento, type ClassificacaoValor } from './ClassificacaoLancamento';
import { useSafraDaCompetenciaRespondida } from '@/hooks/useSafraDaCompetencia';

const SAFRAS = [{ id: 's2627', nome: 'Safra 26/27 Pecuária', ativa: true, codigo: '26/27-Pec', escopo_negocio: 'pecuaria' },
  { id: 's2526', nome: 'Safra 25/26 Pecuária', ativa: true, codigo: '25/26-Pec', escopo_negocio: 'pecuaria' }];
const VAZIO: ClassificacaoValor = { atividade: 'pecuaria', safra_id: '', cultura: '', fase: '', subcentro: 'Taxas e Impostos', macro_custo: '',
  grupo_custo: '', centro_custo: '', escopo_negocio: 'pecuaria', plano_conta_id: 'pl-tx' };

let trocar: (id: string) => void = () => {};
let dataN = 0;
function Pai({ novo = false, travado = false }: { novo?: boolean; travado?: boolean }) {
  const [v, setV] = useState(VAZIO);
  trocar = (id) => setV((c) => ({ ...c, safra_id: id }));
  /* cada montagem pergunta por uma data própria (o mapa da sessão do hook não responde de cabeça) */
  const [data] = useState(() => `2026-10-${String(10 + (dataN++ % 18)).padStart(2, '0')}`);
  return (<>
    <span data-testid="safra-do-estado">{v.safra_id || '(vazia)'}</span>
    <ClassificacaoLancamento value={v} onChange={setV} classificacoes={[]} safras={SAFRAS} dataCompetencia={data} tipoOperacao="2-Saídas"
      novo={novo} travado={travado} clienteId="cli" />
  </>);
}

beforeEach(() => { B.safra = 's2627'; B.chamadas = 0; });

describe('SAFRA-NAO-PASSA-01 (C)', () => {
  it('S1 edição: a sugerida entra no estado, com selo e "grava ao salvar"', async () => {
    render(<Pai />);
    await waitFor(() => expect(screen.getByTestId('safra-do-estado')).toHaveTextContent('s2627'));
    expect(screen.getByTestId('safra-selo-sugerida')).toBeInTheDocument();
    expect(screen.getByTestId('safra-da-competencia')).toHaveTextContent('pela competência · grava ao salvar');
    expect(screen.queryByTestId('safra-usar-sugestao')).toBeNull();
  });
  it('S2 o operador troca: o selo sai', async () => {
    render(<Pai />);
    await waitFor(() => expect(screen.getByTestId('safra-selo-sugerida')).toBeInTheDocument());
    act(() => trocar('s2526'));
    expect(screen.getByTestId('safra-do-estado')).toHaveTextContent('s2526');
    expect(screen.queryByTestId('safra-selo-sugerida')).toBeNull();
  });
  it('S3 classificação presa: nada é escrito', async () => {
    render(<Pai travado />);
    await waitFor(() => expect(B.chamadas).toBeGreaterThan(0));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByTestId('safra-do-estado')).toHaveTextContent('(vazia)');
  });
  it('S4 novo: o estado segue vazio (o banco grava na criação)', async () => {
    render(<Pai novo />);
    await waitFor(() => expect(screen.getByTestId('safra-selo-sugerida')).toBeInTheDocument());
    expect(screen.getByTestId('safra-do-estado')).toHaveTextContent('(vazia)');
  });
  it('S5 o hook diz se respondeu; o rodapé liga o aviso', async () => {
    B.safra = null;
    const { result } = renderHook(() => useSafraDaCompetenciaRespondida('cli', 'pecuaria', '2026-11-29', true));
    expect(result.current).toEqual({ id: null, respondido: false });
    await waitFor(() => expect(result.current).toEqual({ id: null, respondido: true }));
    expect(renderHook(() => useSafraDaCompetenciaRespondida('cli', 'silvicultura', '2026-11-29', true)).result.current).toEqual({ id: null, respondido: true });
    const modal = readFileSync(resolve(__dirname, '../financeiro-v2/LancamentoV2Dialog.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(modal).toContain("&& (atividade === 'pecuaria' || atividade === 'agricultura' || atividade === 'silvicultura') && respostaDaSafra.respondido && !respostaDaSafra.id;");
    expect(modal).toContain('{semSafraOperacional && (');
  });
});
