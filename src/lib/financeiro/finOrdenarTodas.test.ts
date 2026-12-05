/* FIN-ORDENAR-TODAS-01 (Gabriel 03/12 08:31, Chat 09:12; lote 115710 aplicado) — TODA coluna de Lançamentos ordena, no BANCO */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contasNaOrdemDoApelido, ordemDaPaginaV2 } from '@/lib/financeiro/listaPaginaV2';

describe('FIN-ORDENAR-TODAS-01 — o p_ordem', () => {
  const telas = { contasEmOrdem: ['c2', 'c1'], formasEmOrdem: ['PIX', 'Boleto'] };
  it('as ordens de antes mandam o MESMO p_ordem (a chave do recorte não muda)', () => {
    for (const campo of ['default', 'data', 'valor', 'status', 'faz', 'anexo', 'lc', 'vinc'] as const) {
      expect(ordemDaPaginaV2(campo, 'asc', 'centro', telas)).toEqual({ campo, dir: 'asc', nivel: 'centro' });
    }
  });
  it('Conta, C. Origem e C. Destino levam a ordem das contas que a tela mostra; Forma, a do catálogo', () => {
    for (const campo of ['conta', 'corig', 'cdest'] as const) {
      expect(ordemDaPaginaV2(campo, 'desc', 'centro', telas)).toEqual({ campo, dir: 'desc', nivel: 'centro', contas_em_ordem: ['c2', 'c1'] });
    }
    expect(ordemDaPaginaV2('forma', 'asc', 'macro', telas)).toEqual({ campo: 'forma', dir: 'asc', nivel: 'macro', formas_em_ordem: ['PIX', 'Boleto'] });
  });
  it('as contas na ordem do APELIDO que a coluna mostra (empate pelo nome)', () => {
    const m = new Map([['a', { nome: 'Sicredi Lavoura', apelido: 'Sicredi Lav' }], ['b', { nome: 'Banco do Brasil', apelido: 'BB CC' }],
      ['c', { nome: 'Itaú BBA', apelido: 'Itaú BBA' }], ['d', { nome: 'BB Poupança', apelido: 'BB CC' }]]);
    expect(contasNaOrdemDoApelido(m)).toEqual(['b', 'd', 'c', 'a']);
  });
});

describe('FIN-ORDENAR-TODAS-01 — a tela (lida da fonte)', () => {
  const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');
  it('todo título da tabela ordena (menos a caixa de seleção e as ações), com a seta', () => {
    const ths = tela.match(/<ThDaLista [^\n]*/g) ?? [];
    const semOrdem = ths.filter((t) => !t.includes('ordenar={() => toggleSort('));
    expect(ths.length).toBeGreaterThan(18);
    expect(semOrdem).toHaveLength(2);
    expect(semOrdem.some((t) => t.includes('semTexto'))).toBe(true);
    expect(semOrdem.some((t) => t.includes('aria-label="Ações"'))).toBe(true);
    for (const f of ['vinc', 'faz', 'corig', 'cdest', 'lc', 'anexo', 'conta', 'forma']) {
      expect(tela).toContain(`ordenar={() => toggleSort('${f}')}`);
      expect(tela).toContain(`<SortIndicator field="${f}" />`);
    }
  });
  it('a Conta e a Forma mandam a ordem da tela', () => {
    expect(tela).toContain('const contasEmOrdem = useMemo(() => contasNaOrdemDoApelido(contaDaColuna), [contaDaColuna]);');
    expect(tela).toContain('ordemDaPaginaV2(sortField, sortDir, nivelClassif, { contasEmOrdem, formasEmOrdem: FORMAS_PAGAMENTO_V2 })');
  });
});
