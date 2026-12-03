/** FOLHA-01-BASE · peça 4 — o recibo do contador já anexado nos salários (nomes, urls e valores INVENTADOS). */
import { describe, expect, it } from 'vitest';
import { reciboAnexadoDoMes } from './reciboAnexado';
import { pedidoDaFolha, respostaDaFolha } from './folhaNaCaixa';
import type { FolhaLida } from './lerFolha';

const A = (lancamento_id: string, url: string, mais: Record<string, string | null> = {}) =>
  ({ lancamento_id, url, nome: 'Recibo de Pagamento.pdf', tipo: 'application/pdf', especie: 'recibo', ...mais });

describe('FOLHA peça 4 · o recibo anexado do mês', () => {
  it('escolhe o PDF de recibo que mais salários SEM recibo compartilham; extrato, não-PDF e lançamento com recibo ficam de fora', () => {
    const sem = new Set(['l1', 'l2', 'l3']);
    const r = reciboAnexadoDoMes([A('l1', 'x/inteiro.pdf'), A('l2', 'x/inteiro.pdf'), A('l3', 'x/outro.pdf'), A('l9', 'x/inteiro.pdf'),
      A('l1', 'x/extrato.pdf', { especie: 'outro', nome: 'Extrato Mensal.pdf' }), A('l2', 'x/foto.png', { tipo: 'image/png', nome: 'foto.png' })], sem);
    expect(r).toEqual({ url: 'x/inteiro.pdf', nome: 'Recibo de Pagamento.pdf', lancamentos: ['l1', 'l2'] });
    expect(reciboAnexadoDoMes([A('l9', 'x/inteiro.pdf')], sem)).toBeNull();
    /* só o extrato do contador compartilhado (espécie outro) não é o recibo: nada a oferecer */
    expect(reciboAnexadoDoMes([A('l1', 'x/e.pdf', { especie: 'outro' }), A('l2', 'x/e.pdf', { especie: 'outro' })], sem)).toBeNull();
  });

  it('o pedido leva o anexo a tirar e o documento do mês; sem anexo, nada disso; a resposta marca o documento do mês', () => {
    const folha: FolhaLida = { layout: 'nj', tipo: 'mensal', competencia: '2026-11', total: 100, empregadores: ['Empregador Teste'],
      pessoas: [{ codigo: '1', nome: 'FULANO TESTE', cei: '1', paginas: [1], valor: 100 }] };
    const com = pedidoDaFolha(folha, 'Recibo.pdf', 'a'.repeat(32), [{ tamanho: 10, md5: 'b'.repeat(32) }], new Set(), { url: 'x/inteiro.pdf', tamanho: 570530 });
    expect(com.documento.substitui_url).toBe('x/inteiro.pdf');
    expect(com.documento.arquivo_mes).toEqual({ nome: 'Recibo.pdf', tamanho: 570530 });
    const sem = pedidoDaFolha(folha, 'Recibo.pdf', 'a'.repeat(32), [{ tamanho: 10, md5: 'b'.repeat(32) }], new Set());
    expect('substitui_url' in sem.documento).toBe(false);
    const r = respostaDaFolha({ ok: true, automaticos: [], criar: [], pendencias: [], sem_recibo: [], documentos_sem_funcionario: [], documentos: [
      { documento_id: 'd1', storage_path: 'c/a-p1.pdf', paginas: [1], lancamento_id: 'l1' },
      { documento_id: 'd2', storage_path: 'c/a.pdf', documento_mes: true }] });
    expect(r?.documentos.map(d => d.documentoMes ?? false)).toEqual([false, true]);
  });
});
