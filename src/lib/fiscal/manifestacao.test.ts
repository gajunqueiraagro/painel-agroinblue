/** NOTAS-MANIFESTACAO-90D-01 — o chip do card, a situação e a leitura da linha da RPC (números do NJ real: 1º prazo 31/12/2026). */
import { describe, expect, it } from 'vitest';
import { chipDaManifestacao, foraDoPrazo, fraseDaSituacao, notaDaLinha, pedeManifestacao, type NotaAManifestar } from './manifestacao';

const n = (o: Partial<NotaAManifestar>): NotaAManifestar => ({ chave: '1'.repeat(44), titularId: 't', numero: '763360', emitente: 'Alta Genetics', valor: 2808,
  emissao: '2026-10-02', prazo: '2026-12-31', faltam: 31, decisao: null, decisaoEm: null, observacao: null, situacao: 'sem_decisao', ...o });

describe('manifestação 90 dias', () => {
  it('M1 o chip: âmbar "N a manifestar"; vermelho "N vencem em 15 dias" quando há; feita na Receita e vencida não contam; nada = sem chip', () => {
    expect(chipDaManifestacao([n({}), n({ faltam: 80 })])).toEqual({ texto: '2 a manifestar', urgente: false, n: 2 });
    expect(chipDaManifestacao([n({ faltam: 13 }), n({ faltam: 80 }), n({ situacao: 'feita_na_receita', faltam: 2 })])).toEqual({ texto: '1 vence em 15 dias', urgente: true, n: 2 });
    expect(chipDaManifestacao([n({ faltam: -1 }), n({ situacao: 'feita_na_receita' })])).toBeNull();
  });
  it('M2 decidida no sistema segue pedindo (falta na Receita); fora do prazo = venceu sem a Receita', () => {
    expect(pedeManifestacao(n({ situacao: 'decidida_no_sistema', decisao: 'confirmada' }))).toBe(true);
    expect(fraseDaSituacao(n({ situacao: 'decidida_no_sistema', decisao: 'confirmada' }))).toBe('confirmada no sistema · falta na Receita');
    expect(foraDoPrazo(n({ faltam: -3 }))).toBe(true);
    expect(foraDoPrazo(n({ faltam: -3, situacao: 'feita_na_receita' }))).toBe(false);
  });
  it('M3 a linha da RPC: valor em centavos → reais; decisão/situação desconhecidas não passam', () => {
    expect(notaDaLinha({ chave: '1'.repeat(44), numero: '763360', valor_cent: 280800, faltam: 31, prazo: '2026-12-31', decisao: 'talvez', situacao: 'x' }))
      .toMatchObject({ valor: 2808, faltam: 31, decisao: null, situacao: 'sem_decisao' });
    expect(notaDaLinha({ numero: '1' })).toBeNull();
  });
});
