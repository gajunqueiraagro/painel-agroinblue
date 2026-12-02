/**
 * FASE-SUGERIDA-01 (Gabriel 01/12 08:30; mini-mock v1 + D1–D4) — a fase sugerida no NOVO lançamento de pecuária, com o banco FALSO e dado
 * SINTÉTICO:
 *   F1 a regra do campo (`proximaFase`): o sugerido entra no vazio e no que a sugestão pôs; o do operador/da nota nunca é trocado
 *   F2 a resposta do banco é conferida (fase fora de cria/recria/engorda = nada) e a frase sai em dd/mm/aaaa
 *   F3 NOVO de pecuária: o banco responde → o campo recebe a fase (grava ao Salvar, D3), o selo "sugerida" e a linha "pelo histórico (data)"
 *      com a frase inteira no title (lugar reservado: nada se desloca); a pergunta leva fornecedor, subcentro e os itens da nota
 *   F4 o operador troca → o selo e a linha somem (o lugar fica: vale a escolha)
 *   F5 a fase que já veio (da nota/prefill) NÃO é trocada pela sugestão
 *   F6 na EDIÇÃO nada é perguntado nem mudado; com a linha da Fase escondida (`ocultarLinhaDaSafra`) também não
 *   F7 o modal (fonte): passa o fornecedor e os itens da nota SÓ no novo; a faixa do aviso segue a de sempre
 */
import React, { useState } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const B = vi.hoisted(() => ({ chamadas: [] as { nome: string; a: Record<string, unknown> }[], resposta: null as unknown }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: async (nome: string, a: Record<string, unknown>) => {
      B.chamadas.push({ nome, a });
      return { data: nome === 'fn_fase_sugerida' ? B.resposta : null, error: null };
    },
  },
}));

import { ClassificacaoLancamento, type ClassificacaoValor } from './ClassificacaoLancamento';
import { fraseDaFaseSugerida, lerFaseSugerida, proximaFase } from '@/lib/financeiro/faseSugerida';

const VAZIO: ClassificacaoValor = { atividade: 'pecuaria', safra_id: '', cultura: '', fase: '', subcentro: 'Nutrição Engorda', macro_custo: '',
  grupo_custo: '', centro_custo: '', escopo_negocio: 'pecuaria', plano_conta_id: 'pl-nutri' };
const ITENS = [{ ncm: '23023000', descricao: 'CASCA DE SOJA PELETIZADA' }];
const SUGESTAO = { fase: 'engorda', base: 'produto', nome: 'Casca de soja peletizada', data: '2026-10-14', lancamento_id: 'x' };

let mudarDeFora: (f: string) => void = () => {};
function Pai({ inicial = VAZIO, novo = true, ocultar = false }: { inicial?: ClassificacaoValor; novo?: boolean; ocultar?: boolean }) {
  const [v, setV] = useState(inicial);
  mudarDeFora = (f) => setV((c) => ({ ...c, fase: f }));
  return (<>
    <span data-testid="fase-do-estado">{v.fase || '(vazia)'}</span>
    <ClassificacaoLancamento value={v} onChange={setV} classificacoes={[]} dataCompetencia="2026-11-30" tipoOperacao="2-Saídas" novo={novo}
      clienteId="cli" favorecidoId="forn-1" itensDaNota={ITENS} ocultarLinhaDaSafra={ocultar} />
  </>);
}

beforeEach(() => { B.chamadas = []; B.resposta = SUGESTAO; });

describe('FASE-SUGERIDA-01', () => {
  it('F1 a regra do campo', () => {
    const s = lerFaseSugerida(SUGESTAO);
    expect(proximaFase('', null, s)).toEqual({ fase: 'engorda', aplicada: 'engorda' });
    expect(proximaFase('engorda', 'engorda', lerFaseSugerida({ ...SUGESTAO, fase: 'cria' }))).toEqual({ fase: 'cria', aplicada: 'cria' });
    expect(proximaFase('engorda', 'engorda', null)).toEqual({ fase: '', aplicada: null });
    expect(proximaFase('recria', null, s)).toEqual({ fase: 'recria', aplicada: null });
    expect(proximaFase('recria', 'engorda', s)).toEqual({ fase: 'recria', aplicada: null });
    expect(proximaFase('', null, null)).toEqual({ fase: '', aplicada: null });
  });
  it('F2 a resposta conferida e a frase', () => {
    expect(lerFaseSugerida({ ...SUGESTAO, fase: 'reproducao' })).toBeNull();
    expect(lerFaseSugerida({ ...SUGESTAO, base: 'outra' })).toBeNull();
    expect(lerFaseSugerida(null)).toBeNull();
    expect(fraseDaFaseSugerida(lerFaseSugerida(SUGESTAO)!)).toBe('igual ao último lançamento de Casca de soja peletizada (14/10/2026)');
    expect(fraseDaFaseSugerida(lerFaseSugerida({ fase: 'cria', base: 'fornecedor_subcentro', nome: 'Coamo', subcentro: 'Nutrição Cria',
      data: '2026-09-02' })!)).toBe('igual ao último lançamento de Coamo em Nutrição Cria (02/09/2026)');
  });
  it('F3 NOVO de pecuária: o campo recebe a fase, o selo e a frase; a pergunta leva fornecedor, subcentro e itens', async () => {
    render(<Pai />);
    await waitFor(() => expect(screen.getByTestId('fase-do-estado')).toHaveTextContent('engorda'));
    expect(screen.getByTestId('fase-selo-sugerida')).toBeInTheDocument();
    expect(screen.getByTestId('fase-de-onde')).toHaveTextContent('pelo histórico (14/10/2026) · troque se quiser');
    expect(screen.getByTestId('fase-de-onde')).toHaveAttribute('title', 'igual ao último lançamento de Casca de soja peletizada (14/10/2026)');
    expect(B.chamadas.find((c) => c.nome === 'fn_fase_sugerida')?.a).toEqual({ p_cliente_id: 'cli', p_favorecido_id: 'forn-1',
      p_plano_conta_id: 'pl-nutri', p_itens: ITENS });
  });
  it('F4 o operador troca: o selo some, a frase vira null', async () => {
    render(<Pai />);
    await waitFor(() => expect(screen.getByTestId('fase-selo-sugerida')).toBeInTheDocument());
    act(() => mudarDeFora('recria'));
    expect(screen.getByTestId('fase-do-estado')).toHaveTextContent('recria');
    expect(screen.queryByTestId('fase-selo-sugerida')).toBeNull();
    expect(screen.getByTestId('fase-de-onde').textContent?.trim()).toBe('');
    expect(screen.getByTestId('fase-de-onde')).not.toHaveAttribute('title');
  });
  it('F5 a fase que já veio não é trocada', async () => {
    render(<Pai inicial={{ ...VAZIO, fase: 'cria' }} />);
    await waitFor(() => expect(B.chamadas.some((c) => c.nome === 'fn_fase_sugerida')).toBe(true));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByTestId('fase-do-estado')).toHaveTextContent('cria');
    expect(screen.queryByTestId('fase-selo-sugerida')).toBeNull();
  });
  it('F6 na edição (e com a linha escondida) nada é perguntado nem mudado', async () => {
    render(<Pai novo={false} />);
    await new Promise((r) => setTimeout(r, 20));
    expect(B.chamadas.some((c) => c.nome === 'fn_fase_sugerida')).toBe(false);
    expect(screen.getByTestId('fase-do-estado')).toHaveTextContent('(vazia)');
    render(<Pai ocultar />);
    await new Promise((r) => setTimeout(r, 20));
    expect(B.chamadas.some((c) => c.nome === 'fn_fase_sugerida')).toBe(false);
  });
  it('F7 o modal liga a fase sugerida', () => {
    const modal = readFileSync(resolve(__dirname, '../financeiro-v2/LancamentoV2Dialog.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(modal).toContain('favorecidoId={favorecidoId || null} itensDaNota={!isEdit ? itensParaAFase : null}');
  });
});
