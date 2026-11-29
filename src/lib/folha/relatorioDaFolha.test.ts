/**
 * FOLHA-EXPORTAR-01 (opção A) — o relatório da Folha do mês (o que o PDF e o Excel mostram) e o PDF de verdade relido pelo pdfjs: nada
 * cortado, nenhum número inventado, os totais = os do banco. Dados SINTÉTICOS (nomes e valores inventados).
 */
import { describe, it, expect } from 'vitest';
import { folhaDoMesDoBanco } from './folhaMes';
import { feriasDoBanco } from './folhaFerias';
import { funcionarioDaLinha } from './folhaTela';
import { codigosDasFazendas } from './fazendaDaAtuacao';
import { competenciasDoAno, montarRelatorioDaFolha, NOTA_DO_QUE_FALTA, planilhaDoRelatorio } from './relatorioDaFolha';
import { desenharPdfDaFolha } from './pdfDaFolha';
import type { PdfjsMinimo } from '@/lib/financeiro/nfe/lerNotaPdf';

const NOME_LONGO = 'Maria Aparecida dos Santos Oliveira de Exemplo Sintético';
const linha = (id: string, nome: string, previsto: number | null, recibo: number | null, situacao: string) =>
  ({ funcionario_id: id, nome, previsto, recibo, diferenca: previsto != null && recibo != null ? Math.round((recibo - previsto) * 100) / 100 : null,
    situacao_folha: situacao, falta: [], recibos: [], lancamentos: situacao === 'confere' ? [{ id: `l-${id}`, valor: recibo, status: 'realizado', pagamento: '2026-11-05', ligado: true }] : [] });
const FOLHA = folhaDoMesDoBanco({
  competencia: '2026-11', tipo: 'mensal',
  linhas: [linha('a', 'Zeca Exemplo', 1234.56, 1234.56, 'confere'), linha('b', NOME_LONGO, 98765.43, null, 'sem_recibo'), linha('c', 'Ana Exemplo', 2000, 2100.5, 'diferenca'),
    linha('d', 'Bruno Sem Previsto', null, 500, 'sem_previsto')],
  totais: { pessoas: 4, previsto: 101999.99, recibo: 3835.06, diferenca: 100.5, confere: 1, diferencas: 1, sem_recibo: 1, a_conferir: 0, sem_previsto: 1 },
  documentos: { recibos: { chegou: true, n: 3, de: 4 }, espelho: { chegou: false }, guia_inss: { chegou: true, vencimento: '2026-12-20', valor: 1635.54 }, guia_fgts: { chegou: false, vencimento: '2026-12-20' } },
  calendario: [],
});
const atuacao = (faz: string) => [{ fazenda_id: faz, fazenda: faz === 'f1' ? 'Fazenda Um' : 'Fazenda Dois', atividade: 'pecuaria', pct: 100 }];
const FUNC = [
  funcionarioDaLinha({ id: 'a', nome: 'Zeca Exemplo', cargo: 'Capataz', atuacao: atuacao('f1') }),
  funcionarioDaLinha({ id: 'b', nome: NOME_LONGO, cargo: 'Operador de Máquinas Agrícolas Pesadas', atuacao: atuacao('f2') }),
  funcionarioDaLinha({ id: 'c', nome: 'Ana Exemplo', cargo: null, atuacao: atuacao('f1') }),
  funcionarioDaLinha({ id: 'd', nome: 'Bruno Sem Previsto', cargo: 'Tratorista', atuacao: atuacao('f2') }),
];
const CODIGO = codigosDasFazendas([{ id: 'f1', codigo: 'F1' }, { id: 'f2', codigo: 'F2' }]);
const FERIAS = feriasDoBanco({ linhas: [{ funcionario_id: 'a', nome: 'Zeca Exemplo', aquisitivo_inicio: '2025-12-01', aquisitivo_fim: '2026-11-30', tirar_ate: '2027-11-30',
  direito: 30, tirou: 0, saldo: 30, situacao_ferias: 'a_tirar' }], totais: { pessoas: 1 } });
const MESES = competenciasDoAno('2026-11').map((c, i) => ({ competencia: c, pessoas: i === 2 ? null : 4, previsto: i === 2 ? null : 15000 + i * 777.77, recibo: null }));

function relatorio() {
  if (!FOLHA) throw new Error('a folha sintética não leu');
  return montarRelatorioDaFolha({ cliente: 'Cliente Exemplo', folha: FOLHA, funcionarios: FUNC, codigo: CODIGO, meses: MESES, ferias: FERIAS, emitidoEm: '28/11/2026 09:50' });
}
/* "—" (o grupo sem o valor) conta zero na soma: é o mesmo que o banco faz no total */
const centavos = (s: string) => (s === '—' ? 0 : Math.round(Number(s.replace(/\./g, '').replace(',', '.')) * 100));

describe('FOLHA-EXPORTAR-01 — o relatório (opção A: só o que o banco tem)', () => {
  it('por funcionário: ordenado por fazenda e nome, com cargo, previsto/recibo/diferença do banco e "—" no ausente (nunca zero)', () => {
    const r = relatorio();
    expect(r.funcionarios.linhas.map(l => [l[0], l[1], l[2]])).toEqual([
      ['Ana Exemplo', 'F1', '—'], ['Zeca Exemplo', 'F1', 'Capataz'], ['Bruno Sem Previsto', 'F2', 'Tratorista'], [NOME_LONGO, 'F2', 'Operador de Máquinas Agrícolas Pesadas']]);
    expect(r.funcionarios.linhas[2].slice(3, 6)).toEqual(['—', '500,00', '—']);
    expect(r.funcionarios.linhas[3].slice(3, 6)).toEqual(['98.765,43', '—', '—']);
    expect(r.funcionarios.linhas[1].slice(6)).toEqual(['05/11/2026', 'Pago e conferido']);
    expect(r.funcionarios.total).toEqual(['Total · 4 funcionários', '', '', '101.999,99', '3.835,06', '100,50', '', '']);
  });
  it('por fazenda: o mesmo rótulo da coluna Fazenda; a soma dos grupos = o total do BANCO (centavos)', () => {
    const r = relatorio();
    expect(r.fazendas.linhas.map(l => [l[0], l[1]])).toEqual([['F1', '2'], ['F2', '2']]);
    for (const col of [2, 3, 4]) expect(r.fazendas.linhas.reduce((s, l) => s + centavos(l[col]), 0)).toBe(centavos(r.fazendas.total[col]));
  });
  it('o ano mês a mês até o mês da folha; o mês sem leitura de previsto é "—" e sem barra', () => {
    const r = relatorio();
    expect(r.ano.linhas).toHaveLength(11);
    expect(r.ano.linhas[2]).toEqual(['mar/2026', '—', '—', '—']);
    expect(r.ano.barras[2]).toEqual({ mes: 'mar', valor: null, recibo: null });
  });
  it('documentos e férias como o banco diz; a nota do que falta (divisão por tipo e rateio) sempre escrita', () => {
    const r = relatorio();
    expect(r.documentos.linhas).toEqual([['Espelho da folha', 'Falta', '—', '—'], ['Guia FGTS', 'Falta', '20/12/2026', '—'], ['Guia INSS', 'Chegou', '20/12/2026', '1.635,54'], ['Recibos', '3 de 4', '—', '—']]);
    expect(r.ferias?.linhas).toEqual([['Zeca Exemplo', '01/12/2025 a 30/11/2026', '30/11/2027', '30', '0', '30', 'A tirar']]);
    expect(r.nota).toBe(NOTA_DO_QUE_FALTA);
    expect(r.kpis.map(k => k.valor)).toEqual(['4', '101.999,99', '3.835,06', '100,50', '3 de 4', '1 de 4']);
  });
  it('o Excel tem as MESMAS linhas do PDF, uma aba por bloco', () => {
    const p = planilhaDoRelatorio(relatorio());
    expect(p.filename).toBe('folha_cliente_exemplo_2026-11.xlsx');
    expect(p.sheets.map(s => s.name)).toEqual(['Funcionários', 'Por fazenda', 'Por mês', 'Documentos', 'Férias']);
    expect(p.sheets[0].rows[1][0]).toBe('Ana Exemplo');
  });
});

describe('FOLHA-EXPORTAR-01 — o PDF de verdade, relido pelo pdfjs (o gate de corte do PDF)', () => {
  it('2+ páginas; todo valor e toda palavra dos nomes aparecem INTEIROS (nada cortado nem "…"); o número nunca quebra', async () => {
    const { jsPDF } = await import('jspdf');
    const pdfjs: PdfjsMinimo = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const r = relatorio();
    const doc = desenharPdfDaFolha(new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }), r);
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(doc.output('arraybuffer')) }).promise;
    expect(pdf.numPages).toBeGreaterThanOrEqual(2);
    const textos: string[] = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const c = await (await pdf.getPage(p)).getTextContent();
      for (const it of c.items) { const t: unknown = typeof it === 'object' && it !== null ? Reflect.get(it, 'str') : null; if (typeof t === 'string') textos.push(t); }
    }
    const tudo = textos.join(' ');
    expect(tudo).not.toContain('…');
    expect(tudo).not.toContain('...');
    /* número inteiro numa peça só (nunca quebrado em duas linhas da célula) */
    for (const n of ['98.765,43', '101.999,99', '3.835,06', '1.635,54', '2.100,50', '1.234,56']) expect(textos.some(s => s.includes(n))).toBe(true);
    for (const w of [...NOME_LONGO.split(' '), 'Operador', 'Pesadas', 'Pago e conferido', 'Falta recibo', '20/12/2026', '01/12/2025 a 30/11/2026']) expect(tudo).toContain(w);
    expect(tudo).toContain('Folha do mês · 11/2026');
  });
});
