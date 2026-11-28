/**
 * REBANHO-ORGAO-01 F3 — o leitor das fazendas da Declaração ao órgão (bug de 28/11, NJ + Global: "Não consegui falar com o banco").
 * NÃO há chave estrangeira entre `fazenda_cadastros` e `fazendas`: o embutido `fazenda_cadastros(...)` falha no PostgREST para todo
 * cliente. O falso do banco abaixo recusa o embutido como o PostgREST (PGRST200). Dados SINTÉTICOS.
 */
import { describe, expect, it, vi } from 'vitest';

const pedidos: { tabela: string; colunas: string; cliente: unknown }[] = [];
const TABELAS: Record<string, unknown[]> = {
  fazendas: [
    { id: 'f1', nome: 'Fazenda B', tem_pecuaria: true, eh_administrativa: false },
    { id: 'f2', nome: 'Fazenda A', tem_pecuaria: true, eh_administrativa: false },
    { id: 'f3', nome: 'Administrativo', tem_pecuaria: false, eh_administrativa: true },
  ],
  fazenda_cadastros: [{ fazenda_id: 'f1', estado: ' ms ' }, { fazenda_id: 'f2', estado: null }],
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => ({
      select: (colunas: string) => ({
        eq: async (_c: string, cliente: unknown) => {
          pedidos.push({ tabela, colunas, cliente });
          if (/\w+\(/.test(colunas)) return { data: null, error: { code: 'PGRST200', message: 'Could not find a relationship' } };
          return { data: TABELAS[tabela] ?? [], error: null };
        },
      }),
    }),
  },
}));

describe('as fazendas da declaração (sem embutido: duas leituras juntas pelo fazenda_id)', () => {
  it('lê fazendas e cadastros do cliente e junta a UF; administrativa fica fora; sem UF = null', async () => {
    const { declaracaoApiDoBanco } = await import('./declaracaoApi');
    const r = await declaracaoApiDoBanco.fazendas('c1');
    expect(r).toEqual({ ok: true, dados: [
      { id: 'f2', nome: 'Fazenda A', uf: null, temPecuaria: true },
      { id: 'f1', nome: 'Fazenda B', uf: 'MS', temPecuaria: true },
    ] });
    expect(pedidos.map((p) => p.tabela).sort()).toEqual(['fazenda_cadastros', 'fazendas']);
    expect(pedidos.every((p) => p.cliente === 'c1')).toBe(true);
  });
});
