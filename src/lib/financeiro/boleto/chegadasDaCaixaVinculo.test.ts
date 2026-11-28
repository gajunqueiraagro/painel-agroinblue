/** CAIXA-VINCULAR-01 (Chat 08:12) — "última chegada: —" com a caixa cheia de arrastados (Vera) estava errado. */
import { describe, expect, it } from 'vitest';
import { textoDaChegada, ultimoArrastado } from './chegadasDaCaixa';
import { entradaDaLinha } from './entradaEmailApi';

const arrastado = entradaDaLinha({ id: 'a1', mensagem_id: 'arr', recebido_em: '2026-11-27T19:40:00Z', tipo: 'pdf', tamanho_bytes: 1, storage_path: 'c/entrada/a1',
  arquivo_nome: 'guia.pdf', estado: 'a_ler', origem: 'arrastado' });
describe('a chegada da Caixa', () => {
  it('C1 sem e-mail e com arrastado: diz o último arrastado (mutação: voltar a "—")', () => {
    const t = textoDaChegada(null, 0, null, ultimoArrastado([arrastado]));
    expect(t.startsWith('último arrastado: ')).toBe(true);
    expect(t).not.toContain('—');
  });
  it('C2 sem nada: "nenhum e-mail recebido ainda"; com e-mail: a de sempre', () => {
    expect(textoDaChegada(null, 0, null, null)).toBe('nenhum e-mail recebido ainda');
    expect(textoDaChegada(null, 0, '2026-11-27T19:40:00Z', '2026-11-28T09:00:00Z').startsWith('última chegada: ')).toBe(true);
  });
});
