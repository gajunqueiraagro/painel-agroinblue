/**
 * PARCELAMENTOS-01 · aba Seguros — dados SINTÉTICOS (as formas da `fn_seguros_lista`).
 *   S1 a linha: uma informação por coluna (apólice com o endosso, ramo curto, bem "+N" com os outros no title, datas dd/mm/aaaa, prêmio de
 *      saída em vermelho, "pagas/total" só na compra parcelada) · S2 o cabeçalho soma só o que o banco deu (prêmio, a pagar, pendências) e
 *      as parcelas em 12 meses ficam "—" com o porquê · S3 falha de leitura = a frase, nunca lista vazia · S4 régua: 24 px e o th alinhado
 */
import { describe, it, expect } from 'vitest';
import { render as renderCru, screen, within, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SegurosTela } from './SegurosTela';
import { apoliceComEndosso, bemSegurado, cabecalhoDosSeguros, contagemDosSeguros, pagasDoTotal, pendenciaCurta, type SeguroDaLista } from '@/lib/seguros/listaDeSeguros';

/* a coluna Anexo lê pelo react-query (sem cliente de verdade: a leitura não dispara sem documentos a contar — fica "—") */
const render = (ui: ReactElement) => renderCru(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

const seg = (o: Partial<SeguroDaLista>): SeguroDaLista => ({
  id: 's', seguradora: 'Seguradora Exemplo S.A.', apolice: '000111', endosso: null, ramo: 'maquinas_equipamentos', pessoal: false, segurado: 'Produtor Exemplo',
  vigencia_inicio: '2026-10-02', vigencia_fim: '2027-10-02', premio: 958.41, importancia_segurada: 150000, forma_pagamento: 'compra_parcelada', financiamento_id: 'fin-1', situacao: 'vigente',
  parcelas: 2, pagas: 1, pago: 479.2, a_pagar: 479.21, vencido: 479.21, proximo_vencimento: null, pendencias: ['parcela_vencida_prevista'],
  bens: [{ bem_id: 'b1', codigo: 'IMP-041', descricao: 'Vagão misturador' }], ...o,
});
const LISTA = [
  seg({ id: 'a' }),
  seg({ id: 'b', apolice: '0500000127030', endosso: '1', ramo: 'rural_benfeitorias', forma_pagamento: 'fora_do_sistema', parcelas: 0, pagas: 0, pago: null, a_pagar: null,
    vencido: null, pendencias: [], premio: 11811.24, bens: [] }),
  seg({ id: 'c', bens: [{ bem_id: 'x', codigo: 'MAQ-010', descricao: 'Trator A' }, { bem_id: 'y', codigo: 'MAQ-004', descricao: 'Trator B' }], pendencias: ['sem_apolice', 'vence_em_30_dias'], premio: 100 }),
];

describe('a regra da aba Seguros (pura)', () => {
  it('apólice com endosso, bem +N, pagas/total e pendência em frase', () => {
    expect(apoliceComEndosso(LISTA[1])).toBe('0500000127030 · end. 1');
    expect(bemSegurado(LISTA[2])).toEqual({ texto: 'MAQ-010', mais: 1, title: 'MAQ-010 Trator A\nMAQ-004 Trator B' });
    expect(bemSegurado(LISTA[1])).toEqual({ texto: '—', mais: 0, title: '' });
    expect([pagasDoTotal(LISTA[0]), pagasDoTotal(LISTA[1])]).toEqual(['1/2', '—']);
    expect(pendenciaCurta(LISTA[2].pendencias)).toBe('apólice não anexada · vence em 30 dias');
  });
  it('P4 "Bem / pessoas": sem bem, as pessoas do vida (a 1ª + "+N", todas com o parentesco no title); bem manda sobre pessoa', () => {
    const vida = seg({ bens: [], pessoas: [{ id: 'p1', origem: 'titular', nome: 'Produtor Exemplo', parentesco: null }, { id: 'p2', origem: 'familia', nome: 'Esposa Exemplo', parentesco: 'esposa' }] });
    expect(bemSegurado(vida)).toEqual({ texto: 'Produtor Exemplo', mais: 1, title: 'Produtor Exemplo\nEsposa Exemplo (esposa)' });
    expect(bemSegurado({ ...vida, pessoas: vida.pessoas?.slice(0, 1) })).toEqual({ texto: 'Produtor Exemplo', mais: 0, title: 'Produtor Exemplo' });
    expect(bemSegurado({ ...LISTA[0], pessoas: vida.pessoas }).texto).toBe('IMP-041 Vagão misturador');
  });
  it('a contagem da aba: vigentes e encerrados', () => {
    expect(contagemDosSeguros([...LISTA, seg({ id: 'z', situacao: 'encerrado' }), seg({ id: 'w', situacao: 'encerrado' })])).toBe('3 vigentes · 2 encerrados');
    expect(contagemDosSeguros([LISTA[0]])).toBe('1 vigente');
  });
  it('S2 o cabeçalho soma só o que o banco deu', () => {
    expect(cabecalhoDosSeguros(LISTA)).toEqual({ premio: 958.41 + 11811.24 + 100, aPagar: 479.21 * 2, comParcelas: 2, foraDoSistema: 1, pendencias: 2 });
  });
});

describe('SegurosTela', () => {
  it('S1/S4 a tabela: uma informação por coluna, prêmio vermelho, datas pequenas, linha 24, th alinhado como o td', async () => {
    render(<SegurosTela clienteId="cli" ler={async () => LISTA} />);
    const linhas = await screen.findAllByTestId('seguro-linha');
    expect(linhas).toHaveLength(3);
    const tds = [...linhas[1].querySelectorAll('td')].map((td) => td.textContent);
    expect(tds).toEqual(['Seguradora Exemplo S.A.', '0500000127030 · end. 1', 'Rural', '—', '02/10/2026', '02/10/2027', '11.811,24', '—', '—', '—', '']);
    const c = linhas[0].querySelectorAll('td');
    expect(c[6].className).toContain('text-[#b91c1c]');
    expect(c[4].className).toContain('celula-data');
    expect(screen.getByTestId('seguros-tabela').className).toContain('table-financeiro');
    expect(c[0].className).toContain('h-[19.5px]');
    const ths = [...screen.getByTestId('seguros-tabela').querySelectorAll('th')];
    const alinha = (e: Element) => (e.className.match(/text-(left|center|right)\b/) ?? [])[1] ?? 'left';
    expect(ths.map(alinha)).toEqual([...c].map(alinha));
  });
  it('S2 os cards: prêmio, a pagar, "—" nas parcelas em 12 meses (com o porquê) e as pendências', async () => {
    render(<SegurosTela clienteId="cli" ler={async () => LISTA} />);
    await screen.findAllByTestId('seguro-linha');
    const cards = screen.getByTestId('cards-seguros');
    expect(within(cards).getByTestId('card-Prêmio vigente').textContent).toBe('Prêmio vigente12.869,65');
    expect(within(cards).getByTestId('card-A pagar').textContent).toBe('A pagar958,42');
    expect(within(cards).getByTestId('card-Parcelas em 12 meses').getAttribute('title')).toContain('1 seguros têm as parcelas em recorrências');
    expect(within(cards).getByTestId('card-Pendências').textContent).toBe('Pendências2');
  });
  it('S3 a leitura falhou: a frase, nunca a lista vazia', async () => {
    render(<SegurosTela clienteId="cli" ler={async () => null} />);
    await waitFor(() => expect(screen.getByText('Não consegui ler os seguros agora.')).toBeTruthy());
    expect(screen.queryByText('Nenhum seguro cadastrado.')).toBeNull();
  });
});
