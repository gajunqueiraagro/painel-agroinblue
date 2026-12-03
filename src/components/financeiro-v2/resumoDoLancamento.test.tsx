/**
 * P121 (FIN-MODAL-RESUMO-01, mock `mock-resumo-lancamento-v1_1.html` aprovado 27/10) — o Resumo do lançamento com os 3 casos do mock
 * (Elos · Alvorada · Nomes bem longos). O jsdom não mede: as alturas iguais com nome curto e longo são do `check:ui-cortes`
 * (`alturasComo`) e do `check:ui-desloca` (`lancamento-resumo-longo`); aqui fica o contrato — o que cada linha mostra, o `title` com o
 * texto inteiro, o "—" e o MESMO esqueleto (mesmas classes) com nomes curtos e longos. Dados SINTÉTICOS nos nomes do mock.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ResumoDoLancamento, mesDaCompetencia, semPrefixoDeSafra, type ResumoDoLancamentoProps } from './ResumoDoLancamento';
import { computeValidacaoModal } from './lancamentoDialogTabs';
import { documentoDoResumo } from '@/lib/financeiro/documentoHelper';

const BASE: ResumoDoLancamentoProps = {
  tipo: { rotulo: 'Saídas', cor: 'text-red-500' }, competencia: '16/10/2026', favorecido: 'Elos Comercio de Materiais de Construcao Ltda',
  favorecidoDocumento: '33.759.218/0002-64', descricao: 'Joelho c/rosca 90x1.1/2 20101946 Tigre, Registro Esfera VS Compacto', fazenda: 'Faz. Pureza',
  valor: 'R$ 804,40', sentido: 'saida', conta: [{ rotulo: 'Conta', nome: 'Banco do Brasil' }], atividade: 'Pecuária', safra: 'Safra 26/27 Pecuária',
  fase: 'Todas (rateia)', centro: 'Manutenção Fazenda', subcentro: 'Ferramentas e Equipamentos Pecuária', status: { rotulo: 'Programado', cor: 'text-x font-semibold' },
  forma: null, vencimento: '10/11/2026', pagamento: null, modalidade: null, parcelas: null, documento: { numero: 'NF 000.544.330', selo: null, titulo: 'Nota Fiscal · NF 000.544.330' },
};
const ALVORADA: ResumoDoLancamentoProps = {
  ...BASE, competencia: '10/08/2026', favorecido: 'Alvorada Com. de Produtos Agropecuários Ltda - CG', favorecidoDocumento: '11.222.333/0001-81 · Campo Grande/MS',
  descricao: 'Produce FR 1 L, Lontal Pour On FR 1 L · 10 itens 1/4', fazenda: 'Faz. Sta. Tereza', valor: 'R$ 821,22', conta: [{ rotulo: 'Conta', nome: 'Cartão Elo' }],
  fase: null, centro: 'Sanidade', subcentro: 'Vacinas e Vermífugos', status: { rotulo: 'Realizado', cor: 'inline-block rounded-[7px] pilula' }, forma: 'Cartão',
  vencimento: '10/09/2026', pagamento: '10/09/2026', modalidade: 'Compra parcelada', parcelas: '1/4', documento: { numero: 'NF 000.778.618', selo: 'da compra', titulo: 'NF 000.778.618 · nota da compra' },
};
const LONGO: ResumoDoLancamentoProps = {
  ...BASE, favorecido: 'Cooperativa Agroindustrial dos Produtores Rurais do Vale do Rio Paraná e Região Ltda',
  favorecidoDocumento: '00.000.000/0001-00 · Presidente Prudente/SP',
  descricao: 'Peças de reposição para trator e implementos, conforme pedido de compra 4521 e orçamento aprovado',
  fazenda: 'Faz. Santa Maria da Boa Esperança', valor: 'R$ 1.234.567,89', conta: [{ rotulo: 'Conta', nome: 'Itaú Personalite Investimentos' }],
  centro: 'Manutenção de Máquinas e Implementos Agrícolas', subcentro: 'Peças, Pneus e Manutenção de Tratores e Implementos Pecuária',
};

const montar = (p: ResumoDoLancamentoProps) => render(<ResumoDoLancamento {...p} />);
/** as células de valor (2ª coluna) de um bloco, na ordem: [texto, title] */
const celulas = (bloco: string) => [...screen.getByTestId(`resumo-${bloco}`).querySelectorAll('tr')]
  .map((tr) => { const td = tr.querySelectorAll('td')[1]; return [td.textContent ?? '', td.getAttribute('title')]; });
/** o esqueleto: as classes de todo elemento, na ordem do documento (o texto fora) */
const esqueleto = (c: HTMLElement) => [...c.querySelectorAll('*')].map((e) => `${e.tagName}.${e.getAttribute('class') ?? ''}`).join('\n');

describe('P121 — o Resumo do lançamento, os 3 casos do mock', () => {
  it('Elos: cada linha da Identificação com o texto e o title; CNPJ colado sob o nome; a nota numa linha', () => {
    montar(BASE);
    expect(celulas('identificacao')).toEqual([
      ['Saídas', 'Saídas'], ['16/10/2026', '16/10/2026'],
      ['Elos Comercio de Materiais de Construcao Ltda33.759.218/0002-64', 'Elos Comercio de Materiais de Construcao Ltda'],
      [BASE.descricao, BASE.descricao], ['Faz. Pureza', 'Faz. Pureza']]);
    expect(screen.getByTestId('resumo-favorecido').className).toContain('line-clamp-2');
    expect(screen.getByTestId('resumo-favorecido-documento').textContent).toBe('33.759.218/0002-64');
    expect(screen.getByTestId('resumo-descricao').className).toContain('truncate');
    expect(screen.getByTestId('resumo-nota').textContent).toBe('NF 000.544.330');
    expect(screen.getByTestId('resumo-valor').textContent).toBe('R$ 804,40');
    expect(screen.getByTestId('resumo-valor').className).toContain('text-destructive');
    /* Gabriel 02/12 14:33 (trem 1): o Subcentro em UMA linha — só o subcentro; "Centro › Subcentro" inteiro no title da célula */
    expect(celulas('classificacao').map((c) => c[0])).toEqual(['Pecuária', '26/27 Pecuária' /* Chat 19:25: sem o prefixo */, 'Todas (rateia)',
      'Ferramentas e Equipamentos Pecuária']);
    expect(screen.getByTestId('resumo-subcentro').parentElement?.getAttribute('title')).toBe('Manutenção Fazenda › Ferramentas e Equipamentos Pecuária');
    expect(screen.getByTestId('resumo-subcentro').parentElement?.className).toContain('truncate');
    expect(screen.getByTestId('resumo-subcentro').className).toContain('font-semibold');
  });
  it('Alvorada: o pagamento em pares (Status/Forma, Venc./Pgto., Modalid./Parcelas) e o status com a cor recebida', () => {
    montar(ALVORADA);
    const pares = [...screen.getByTestId('resumo-pagamento').querySelectorAll('tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent));
    expect(pares).toEqual([['Status', 'Realizado', 'Forma', 'Cartão'], ['Venc.', '10/09/2026', 'Pgto.', '10/09/2026'],
      ['Modalid.', 'Parcelada', 'Parcelas', '1/4']]); // Gabriel 18/11 14:40: o valor curto
    expect(screen.getByTestId('resumo-status').className).toContain('pilula');
    expect(screen.getByTestId('resumo-favorecido-documento').textContent).toBe('11.222.333/0001-81 · Campo Grande/MS');
    /* sem Fase: "—" em cinza, sem title */
    expect(celulas('classificacao')[2]).toEqual(['—', null]);
  });
  it('Nomes bem longos: o texto inteiro no title, o MESMO esqueleto do caso curto (nenhuma classe a mais ou a menos)', () => {
    const curto = montar(BASE);
    const antes = esqueleto(curto.container);
    curto.unmount();
    const longo = montar(LONGO);
    expect(esqueleto(longo.container)).toBe(antes);
    expect(screen.getByTestId('resumo-favorecido').parentElement?.getAttribute('title')).toBe(LONGO.favorecido);
    expect(screen.getByTestId('resumo-descricao').getAttribute('title')).toBe(LONGO.descricao);
    expect(screen.getByTestId('resumo-subcentro').getAttribute('title')).toBe(LONGO.subcentro);
    expect(screen.getByTestId('resumo-valor').textContent).toBe('R$ 1.234.567,89');
  });
  it('o favorecido sem cadastro: "—" e a linha do documento vazia (o lugar fica: altura fixa do bloco)', () => {
    montar({ ...BASE, favorecido: null, favorecidoDocumento: '' });
    expect(screen.getByTestId('resumo-favorecido').textContent).toBe('—');
    expect(screen.getByTestId('resumo-favorecido-documento').textContent).toBe('');
  });
  it('"sem CNPJ/CPF" vem pronto do cadastro (`linhaDoDocumento`) e aparece como está', () => {
    montar({ ...BASE, favorecidoDocumento: 'sem CNPJ/CPF' });
    expect(screen.getByTestId('resumo-favorecido-documento').textContent).toBe('sem CNPJ/CPF');
  });
  it('transferência: Origem e Destino no Financeiro; entrada em azul', () => {
    montar({ ...BASE, sentido: 'transferencia', conta: [{ rotulo: 'Origem', nome: 'Banco do Brasil' }, { rotulo: 'Destino', nome: 'Sicredi' }] });
    expect([...screen.getByTestId('resumo-financeiro').querySelectorAll('tr')].map((tr) => tr.textContent)).toEqual(['OrigemBanco do Brasil', 'DestinoSicredi']);
    montar({ ...BASE, sentido: 'entrada' });
    expect(screen.getAllByTestId('resumo-valor')[1].className).toContain('text-blue-600');
  });
  it('cada bloco tem ALTURA FIXA e esconde o que passa; nada no resumo rola', () => {
    const { container } = montar(LONGO);
    for (const b of ['identificacao', 'financeiro', 'classificacao', 'pagamento', 'documento']) {
      const c = screen.getByTestId(`resumo-${b}`).className;
      expect(c).toMatch(/(^| )h-\[\d+px\]/);
      expect(c).toContain('overflow-hidden');
    }
    expect(container.querySelectorAll('[class*="overflow-auto"], [class*="overflow-y-auto"], [class*="overflow-scroll"]')).toHaveLength(0);
  });
});

/* RESUMO-LATERAL-FORMA-01 (Gabriel 27/11 17:00, NF 469.017: "Forma: Cartão de c…" cortado) — toda forma, inclusive as grafias antigas
   gravadas, sai CURTA (os nomes curtos do sistema, ≤ 8 letras: cabe nos 69px do Par) e inteira no title; o lugar é o mesmo (o esqueleto
   não muda de uma forma para outra). A medida em px é do `check:ui-cortes` (cena `lancamento-resumo-formas`). */
describe('RESUMO-LATERAL-FORMA-01 — a Forma curta, inteira no title', () => {
  const CASOS: [string, string][] = [
    ['PIX', 'Pix'], ['Cartão de crédito', 'Cartão'], ['Boleto', 'Boleto'], ['Débito Automático', 'DA'], ['Débito', 'Débito'],
    ['Transferência', 'TED'], ['Dinheiro', 'Dinheiro'], ['Outro', 'Outro'],
    ['Cartão de Credito', 'Cartão'], ['PIX/Transferência Bancária', 'Pix'], ['Débito em Conta', 'Débito'], ['Cartão de Débito', 'Cartão'],
  ];
  it.each(CASOS)('"%s" → "%s" (o inteiro no title)', (forma, curta) => {
    montar({ ...ALVORADA, forma });
    const el = screen.getByTestId('resumo-forma');
    expect(el.textContent).toBe(curta);
    expect(curta.length).toBeLessThanOrEqual(8);
    expect(el.closest('td')?.getAttribute('title')).toBe(forma);
  });
  it('sem forma: "—"; e o esqueleto é o MESMO com a forma mais longa (lugar fixo)', () => {
    const r0 = montar({ ...ALVORADA, forma: null });
    expect(screen.getByTestId('resumo-forma').textContent).toBe('—');
    r0.unmount();
    const { container, unmount } = montar({ ...ALVORADA, forma: 'PIX' });
    const curta = esqueleto(container); unmount();
    const r2 = montar({ ...ALVORADA, forma: 'PIX/Transferência Bancária' });
    expect(esqueleto(r2.container)).toBe(curta);
  });
});

/* RESUMO-LANC-02 (mock aprovado 30/11 07:37) — bater o olho: o selo soma, o bloco diz ✓ / "! falta X", a falta em âmbar NA linha; a safra
   sugerida (D1) e a fase "não se aplica" (D3). A lista é a do Salvar (`computeValidacaoModal().faltando`). */
describe('RESUMO-LANC-02 — o Resumo de bater o olho', () => {
  const VALIDO = { fazendaId: 'f', dataCompetencia: '2026-11-01', dataPagamento: '', descricao: 'x', tipoOperacao: '2-Saídas',
    statusTransacao: 'programado', valorNum: 145.82, contaOrigemId: 'c', contaDestinoId: '', subcentro: 's', formaPagamentoParc: 'avista' as const,
    numParcelas: 2, parcelaRowsLength: 0 };
  it('R1 tudo certo: "✓ completo" (G1: o formulário; o "pronto para pagar" é o ponto do banco) e ✓ em cada bloco', () => {
    montar({ ...BASE, faltando: computeValidacaoModal(VALIDO).faltando });
    expect(screen.getByTestId('resumo-selo').textContent).toBe('✓ completo');
    for (const b of ['identificacao', 'financeiro', 'classificacao', 'pagamento', 'documento'])
      expect(screen.getByTestId(`resumo-${b}-estado`).textContent).toBe('✓');
  });
  it('R-G1 FIN-PRONTO-PAGAR-03: o ponto do banco ao lado do selo do formulário (completo ≠ pronto para pagar — o caso do Rodrigo)', () => {
    const { unmount } = montar({ ...BASE, faltando: computeValidacaoModal(VALIDO).faltando, pronto: { cor: 'ambar', dica: 'falta nota ou recibo' } });
    const ponto = screen.getByTestId('resumo-pronto-pagar');
    expect(ponto.getAttribute('data-cor')).toBe('ambar');
    expect(ponto.getAttribute('title')).toBe('Pagamento: falta nota ou recibo');
    expect(screen.getByTestId('resumo-selo').textContent).toBe('✓ completo');
    unmount();
    montar({ ...BASE, faltando: computeValidacaoModal(VALIDO).faltando, pronto: null });
    expect(screen.getByTestId('resumo-pronto-pagar').getAttribute('data-cor')).toBe('');
    expect(readFileSync(resolve(__dirname, './LancamentoV2Dialog.tsx'), 'utf8')).toContain('pronto={prontoDoBanco}');
  });
  it('R-1925 (Chat 19:25): a safra sem o prefixo "Safra", o selo "sugerida" inteiro (largura fixa) e a Comp. só o mês', () => {
    expect(semPrefixoDeSafra('Safra 26/27 Pecuária')).toBe('26/27 Pecuária');
    expect(semPrefixoDeSafra('SAFRA 25/26')).toBe('25/26');
    expect(semPrefixoDeSafra('26/27 Pecuária')).toBe('26/27 Pecuária');
    expect(semPrefixoDeSafra('Safra')).toBe('Safra');
    expect(mesDaCompetencia('2026-11-11')).toBe('11/2026');
    expect(mesDaCompetencia('')).toBeNull();
    montar({ ...BASE, safra: null, safraSugerida: 'Safra 26/27 Pecuária' });
    const linha = screen.getByTestId('resumo-safra');
    expect(linha.textContent).toBe('26/27 Pecuáriasugerida');
    expect(screen.getByTestId('resumo-safra-selo').className).toContain('flex-none');
    expect(readFileSync(resolve(__dirname, './LancamentoV2Dialog.tsx'), 'utf8')).toContain('competencia={mesDaCompetencia(dataCompetencia)}');
  });
  it('R-0740 (Chat 02/12 07:40): a regra fazenda × conta entra na MESMA lista — Resumo "! 1 pendência", bloco "! falta fazenda", Salvar travado', () => {
    const frase = 'Custo fixo da atividade (Manutenção Máquinas Pecuária) não vai para o Administrativo: escolha a fazenda da atividade.';
    const r = computeValidacaoModal({ ...VALIDO, regraFazenda: frase });
    expect(r.canSave).toBe(false);
    expect(r.faltando).toEqual([expect.objectContaining({ campo: 'fazenda', frase })]);
    montar({ ...BASE, faltando: r.faltando });
    expect(screen.getByTestId('resumo-selo').textContent).toBe('! 1 pendência');
    expect(screen.getByTestId('resumo-identificacao-estado').textContent).toBe('! falta fazenda');
    expect(computeValidacaoModal({ ...VALIDO, regraFazenda: null }).canSave).toBe(true);
    expect(readFileSync(resolve(__dirname, './LancamentoV2Dialog.tsx'), 'utf8')).toMatch(/formaPagamento: formaParaGravar,[\s\S]{0,160}regraFazenda,\n  \}\);/);
  });
  it('R-0755 (Chat 02/12 07:55): "Nota" só com NF; o nº do extrato/boleto da transferência vai como "Doc."', () => {
    const { unmount } = montar({ ...BASE, documento: { numero: '20260916116782850', selo: null, titulo: '20260916116782850', nota: false } });
    expect(screen.getByTestId('resumo-nota-rotulo').textContent).toBe('Doc.');
    unmount();
    montar({ ...BASE, documento: { numero: 'NF 000.544.330', selo: null, titulo: 'NF 000.544.330', nota: true } });
    expect(screen.getByTestId('resumo-nota-rotulo').textContent).toBe('Nota');
    expect(documentoDoResumo({ rotulo: '20260916116782850', titulo: '', origem: 'lancamento', clipe: false, resumo: '' }, null)?.nota).toBe(false);
    expect(documentoDoResumo({ rotulo: 'NF 000.544.330', titulo: '', origem: 'lancamento', clipe: false, resumo: '' }, 'Nota Fiscal')?.nota).toBe(true);
  });
  it('R2 faltando conta e fazenda: "! 2 pendências", o bloco diz o que falta e a linha a frase em âmbar', () => {
    montar({ ...BASE, fazenda: null, conta: [{ rotulo: 'Conta', nome: null }],
      faltando: computeValidacaoModal({ ...VALIDO, fazendaId: '', contaOrigemId: '' }).faltando });
    expect(screen.getByTestId('resumo-selo').textContent).toBe('! 2 pendências');
    expect(screen.getByTestId('resumo-identificacao-estado').textContent).toBe('! falta fazenda');
    expect(screen.getByTestId('resumo-financeiro-estado').textContent).toBe('! falta conta');
    expect(screen.getByTestId('resumo-classificacao-estado').textContent).toBe('✓');
    expect(celulas('identificacao')[4][0]).toBe('escolha a fazenda');
    expect(celulas('financeiro')[0][0]).toBe('escolha a conta de saída');
  });
  it('R3 safra vazia com a da competência: "sugerida"; fora da lavoura a fase "não se aplica"', () => {
    montar({ ...BASE, safra: null, safraSugerida: 'Safra 26/27 Pecuária', fase: null, faseNaoSeAplica: true });
    expect(screen.getByTestId('resumo-safra').textContent).toBe('26/27 Pecuáriasugerida');
    expect(screen.getByTestId('resumo-fase').textContent).toBe('não se aplica');
  });
  it('R4 sem a lista (outro chamador): nada de selo nem de estado — o Resumo de antes', () => {
    montar(BASE);
    expect(screen.queryByTestId('resumo-selo')).toBeNull();
    expect(screen.getByTestId('resumo-financeiro-estado').textContent).toBe('');
  });
  it('D3 a fase "não se aplica" FORA da pecuária (a fase só existe nela) — o modal liga pela atividade', () => {
    const modal = readFileSync(resolve(__dirname, './LancamentoV2Dialog.tsx'), 'utf8');
    expect(modal).toContain("faseNaoSeAplica={atividade !== 'pecuaria'}");
    expect(modal).not.toContain("faseNaoSeAplica={atividade !== 'agricultura'}");
  });
});
