/** CARTAO-FATURA-03 — o que a prévia compara: SEM teto (paginado), os cartões + o mesmo valor nas outras contas. Dados FICTÍCIOS. */
import { describe, expect, it } from 'vitest';
import { PAGINA, lerJanelaDaFatura, valoresDaFatura, type Banco, type ConsultaDaJanela } from './janelaDaFatura';

type Linha = { id: string; conta_bancaria_id: string; valor: string };
function bancoFalso(contas: { id: string; tipo: string }[], lancs: Linha[]) {
  const pedidos: string[] = [];
  const db: Banco = {
    from(t: string) {
      const f: { in: Record<string, readonly unknown[]>; eq: Record<string, unknown> } = { in: {}, eq: {} };
      const q: ConsultaDaJanela = {
        select: () => q, gte: () => q, lte: () => q, order: () => q,
        eq: (c, v) => { f.eq[c] = v; return q; },
        in: (c, v) => { f.in[c] = v; return q; },
        range: (de, ate) => {
          pedidos.push(`${t}:${Object.keys(f.in).join(',')}:${de}`);
          const base: unknown[] = t === 'financeiro_contas_bancarias'
            ? contas.filter((c) => c.tipo === f.eq.tipo_conta).map((c) => ({ id: c.id }))
            : lancs.filter((l) => (!f.in.conta_bancaria_id || f.in.conta_bancaria_id.includes(l.conta_bancaria_id)) && (!f.in.valor || f.in.valor.includes(l.valor)));
          return Promise.resolve({ data: base.slice(de, ate + 1), error: null });
        },
      };
      return q;
    },
  };
  return { db, pedidos };
}
const O = { clienteId: 'cli', colunas: 'id', de: '2026-08-17', ate: '2026-11-25' };

describe('a janela que a prévia da fatura compara', () => {
  it('SEM teto: 2.500 lançamentos no cartão = 3 páginas, todos lidos (antes cortava em 1000 sem ordem)', async () => {
    const muitos = Array.from({ length: 2500 }, (_, i) => ({ id: `l${String(i).padStart(5, '0')}`, conta_bancaria_id: 'k1', valor: '10.00' }));
    const { db, pedidos } = bancoFalso([{ id: 'k1', tipo: 'cartao' }], muitos);
    const r = await lerJanelaDaFatura(db, { ...O, valores: [] });
    expect(r).toHaveLength(2500);
    expect(pedidos.filter((p) => p.startsWith('financeiro_lancamentos_v2:conta_bancaria_id')).map((p) => p.split(':')[2])).toEqual(['0', String(PAGINA), String(2 * PAGINA)]);
  });
  it('as outras contas entram SÓ com o mesmo valor de uma linha da fatura (o "mover"); sem repetir; ordem do id', async () => {
    const { db } = bancoFalso([{ id: 'k1', tipo: 'cartao' }, { id: 'cc', tipo: 'conta_corrente' }], [
      { id: 'b', conta_bancaria_id: 'k1', valor: '592.00' }, { id: 'a', conta_bancaria_id: 'cc', valor: '89.00' },
      { id: 'c', conta_bancaria_id: 'cc', valor: '1234.56' }, { id: 'd', conta_bancaria_id: 'k1', valor: '89.00' },
    ]);
    const r = await lerJanelaDaFatura(db, { ...O, valores: ['89.00', '592.00'] });
    expect(r.map((x) => (x as Linha).id)).toEqual(['a', 'b', 'd']);   // 'c' (outra conta, outro valor) fica fora; 'd' não repete
  });
  it('os valores da fatura: em reais, 2 casas, sem sinal, sem repetir; zero fora', () => {
    expect(valoresDaFatura([8900, 59200, -1678285, 8900, 0])).toEqual(['16782.85', '592.00', '89.00']);
  });
});
