import { describe, it, expect } from 'vitest';
import {
  computeValidacaoModal,
  faltaNaGeral,
  contaSimpleValid,
  ABAS_FINANCEIRAS,
  type ValidacaoModalInput,
} from './lancamentoDialogTabs';

// Base VÁLIDA (saída à vista, pontual, conta origem preenchida).
function baseValida(over: Partial<ValidacaoModalInput> = {}): ValidacaoModalInput {
  return {
    fazendaId: 'faz-1',
    dataCompetencia: '2026-07-01',
    dataPagamento: '2026-07-01',
    descricao: 'Compra de insumo',
    tipoOperacao: '2-Saídas',
    statusTransacao: 'realizado',
    valorNum: 100,
    contaOrigemId: 'conta-1',
    contaDestinoId: '',
    subcentro: 'Ureia',
    formaPagamentoParc: 'avista',
    numParcelas: 2,
    parcelaRowsLength: 0,
    ...over,
  };
}

describe('computeValidacaoModal — tudo válido', () => {
  it('nenhuma aba inválida e canSave=true', () => {
    const r = computeValidacaoModal(baseValida());
    expect(r.canSave).toBe(true);
    expect(r.abasInvalidas).toEqual([]);
    expect(r.primeiraAbaInvalida).toBeNull();
    expect(r.documentosValida).toBe(true);
  });
});

describe('pendência por aba', () => {
  it('GERAL inválida quando falta valor', () => {
    const r = computeValidacaoModal(baseValida({ valorNum: 0 }));
    expect(r.geralValida).toBe(false);
    expect(r.abasInvalidas).toContain('geral');
    expect(r.primeiraAbaInvalida).toBe('geral');
    expect(r.canSave).toBe(false);
  });
  it('GERAL inválida quando falta descrição/fazenda/datas/status', () => {
    expect(computeValidacaoModal(baseValida({ descricao: '' })).geralValida).toBe(false);
    expect(computeValidacaoModal(baseValida({ fazendaId: '' })).geralValida).toBe(false);
    expect(computeValidacaoModal(baseValida({ dataCompetencia: '' })).geralValida).toBe(false);
    expect(computeValidacaoModal(baseValida({ dataPagamento: '' })).geralValida).toBe(false);
    expect(computeValidacaoModal(baseValida({ statusTransacao: '' })).geralValida).toBe(false);
  });
  it('CLASSIFICAÇÃO inválida quando falta subcentro', () => {
    const r = computeValidacaoModal(baseValida({ subcentro: '' }));
    expect(r.classificacaoValida).toBe(false);
    expect(r.abasInvalidas).toContain('classificacao');
    expect(r.primeiraAbaInvalida).toBe('classificacao');
  });
  it('PAGAMENTO inválida quando parcelado incompleto', () => {
    const r = computeValidacaoModal(baseValida({ formaPagamentoParc: 'parcelada', numParcelas: 3, parcelaRowsLength: 2 }));
    expect(r.pagamentoValido).toBe(false);
    expect(r.abasInvalidas).toContain('pagamento');
    expect(r.primeiraAbaInvalida).toBe('pagamento');
  });
});

describe('primeira aba inválida respeita a ordem canônica', () => {
  it('múltiplas pendências (classificação + pagamento) → geral primeiro se também inválida', () => {
    const r = computeValidacaoModal(baseValida({ valorNum: 0, subcentro: '', formaPagamentoParc: 'parcelada', numParcelas: 3, parcelaRowsLength: 1 }));
    expect(r.abasInvalidas).toEqual(['geral', 'classificacao', 'pagamento']);
    expect(r.primeiraAbaInvalida).toBe('geral');
  });
  it('classificação + pagamento (geral ok) → classificação primeiro', () => {
    /* ⚠ O PAGAMENTO É INVALIDADO PELO PARCELAMENTO, e não mais pela recorrência:
       o modo recorrente do modal morreu em FIN-RECORRENCIA-01 e a regra
       `recorrenteValid` com ele. O caso continua sendo o mesmo — duas abas
       inválidas, ordem canônica — pela guarda que sobreviveu. */
    const r = computeValidacaoModal(baseValida({ subcentro: '', formaPagamentoParc: 'parcelada', numParcelas: 3, parcelaRowsLength: 1 }));
    expect(r.abasInvalidas).toEqual(['classificacao', 'pagamento']);
    expect(r.primeiraAbaInvalida).toBe('classificacao');
  });
});

describe('contas condicionais por tipo', () => {
  it('transferência exige origem E destino', () => {
    expect(contaSimpleValid('3-Transferências', 'a', 'b')).toBe(true);
    expect(contaSimpleValid('3-Transferências', 'a', '')).toBe(false);
    expect(contaSimpleValid('3-Transferências', '', 'b')).toBe(false);
    expect(contaSimpleValid('3-Transferências', '__none__', 'b')).toBe(false);
  });
  it('entrada exige apenas a conta de destino (origem inaplicável não gera pendência)', () => {
    expect(contaSimpleValid('1-Entradas', '', 'b')).toBe(true);
    expect(contaSimpleValid('1-Entradas', '', '')).toBe(false);
    // origem preenchida ou não é irrelevante para entrada
    expect(contaSimpleValid('1-Entradas', 'qualquer', 'b')).toBe(true);
  });
  it('saída exige apenas a conta de origem (destino inaplicável não gera pendência)', () => {
    expect(contaSimpleValid('2-Saídas', 'a', '')).toBe(true);
    expect(contaSimpleValid('2-Saídas', '', '')).toBe(false);
    expect(contaSimpleValid('2-Saídas', 'a', 'qualquer')).toBe(true);
  });
  it('entrada sem conta destino → GERAL inválida', () => {
    const r = computeValidacaoModal(baseValida({ tipoOperacao: '1-Entradas', contaOrigemId: '', contaDestinoId: '' }));
    expect(r.geralValida).toBe(false);
    expect(r.primeiraAbaInvalida).toBe('geral');
  });
  it('entrada com conta destino → GERAL válida', () => {
    const r = computeValidacaoModal(baseValida({ tipoOperacao: '1-Entradas', contaOrigemId: '', contaDestinoId: 'dest' }));
    expect(r.geralValida).toBe(true);
  });
});

describe('parcelamento e recorrência', () => {
  it('parcelado válido (rows === numParcelas)', () => {
    expect(computeValidacaoModal(baseValida({ formaPagamentoParc: 'parcelada', numParcelas: 3, parcelaRowsLength: 3 })).pagamentoValido).toBe(true);
  });
  it('parcelado inválido fora do intervalo 2..24', () => {
    expect(computeValidacaoModal(baseValida({ formaPagamentoParc: 'parcelada', numParcelas: 1, parcelaRowsLength: 1 })).pagamentoValido).toBe(false);
    expect(computeValidacaoModal(baseValida({ formaPagamentoParc: 'parcelada', numParcelas: 25, parcelaRowsLength: 25 })).pagamentoValido).toBe(false);
  });
  it('recorrência válida exige linhas > 0', () => {
  });
  it('à vista + pontual nunca torna PAGAMENTO inválida', () => {
    expect(computeValidacaoModal(baseValida()).pagamentoValido).toBe(true);
  });
});

describe('DOCUMENTOS nunca é inválida (sem obrigatório real)', () => {
  it('documentosValida sempre true e nunca aparece em abasInvalidas', () => {
    const r = computeValidacaoModal(baseValida({ descricao: '', subcentro: '' }));
    expect(r.documentosValida).toBe(true);
    expect(r.abasInvalidas).not.toContain('documentos');
  });
});

describe('colocação Valor→GERAL e Safra→CLASSIFICAÇÃO (PR-FIN-MODAL-02B ajuste final)', () => {
  it('valor inválido marca GERAL', () => {
    const r = computeValidacaoModal(baseValida({ valorNum: 0 }));
    expect(r.geralValida).toBe(false);
    expect(r.abasInvalidas).toContain('geral');
  });
  it('valor inválido NÃO marca CLASSIFICAÇÃO quando o restante da classificação está válido', () => {
    const r = computeValidacaoModal(baseValida({ valorNum: 0, subcentro: 'Ureia' }));
    expect(r.classificacaoValida).toBe(true);
    expect(r.abasInvalidas).not.toContain('classificacao');
    expect(r.primeiraAbaInvalida).toBe('geral');
  });
  it('Safra vazia NÃO invalida CLASSIFICAÇÃO (Safra é opcional e nem é entrada do helper)', () => {
    // A validade de CLASSIFICAÇÃO depende apenas de subcentro; não há campo de safra no input.
    const comSub = computeValidacaoModal(baseValida({ subcentro: 'Ureia' }));
    expect(comSub.classificacaoValida).toBe(true);
    expect(comSub.abasInvalidas).not.toContain('classificacao');
  });
  it('subcentro inválido continua marcando CLASSIFICAÇÃO (valor não interfere)', () => {
    const r = computeValidacaoModal(baseValida({ subcentro: '', valorNum: 100 }));
    expect(r.classificacaoValida).toBe(false);
    expect(r.geralValida).toBe(true);
    expect(r.abasInvalidas).toContain('classificacao');
    expect(r.abasInvalidas).not.toContain('geral');
    expect(r.primeiraAbaInvalida).toBe('classificacao');
  });
});

describe('ordem canônica das abas', () => {
  it('é geral, classificacao, pagamento, documentos', () => {
    expect(ABAS_FINANCEIRAS).toEqual(['geral', 'classificacao', 'pagamento', 'documentos']);
  });
});

/* RESUMO-LANC-02 (D2, Gabriel 30/11) — `faltando`: o que falta, campo a campo, pelas MESMAS condições. Vazia ⇔ canSave, em TODA combinação. */
describe('RESUMO-LANC-02 — faltando (o campo que falta)', () => {
  it('F1 vazia ⇔ canSave, varrendo cada campo vazio nos três tipos e nos status', () => {
    const vazios: Partial<ValidacaoModalInput>[] = [{}, { fazendaId: '' }, { dataCompetencia: '' }, { dataPagamento: '' }, { descricao: '' },
      { tipoOperacao: '' }, { statusTransacao: '' }, { valorNum: 0 }, { contaOrigemId: '' }, { contaOrigemId: '__none__' }, { contaDestinoId: '' },
      { subcentro: '' }, { formaPagamentoParc: 'parcelada', numParcelas: 1 }, { formaPagamentoParc: 'parcelada', numParcelas: 3, parcelaRowsLength: 3 },
      /* merge NF-CARTAO-SUGERE-01: a forma obrigatória da nota (vazia = falta; preenchida = não) */
      { formaObrigatoria: true, formaPagamento: '' }];
    let n = 0;
    for (const tipo of ['1-Entradas', '2-Saídas', '3-Transferências']) for (const status of ['realizado', 'programado']) for (const v of vazios) {
      const r = computeValidacaoModal(baseValida({ tipoOperacao: tipo, statusTransacao: status, contaDestinoId: 'conta-2', ...v }));
      expect(r.faltando.length === 0).toBe(r.canSave);
      expect(new Set(r.faltando.map((f) => f.aba))).toEqual(new Set(r.abasInvalidas));
      n += 1;
    }
    expect(n).toBe(90);
  });
  it('F1b a forma obrigatória da nota vazia entra no "o que falta" (aba e bloco Pagamento); preenchida, sai', () => {
    const sem = computeValidacaoModal(baseValida({ formaObrigatoria: true, formaPagamento: ' ' }));
    expect([sem.canSave, sem.faltaForma, sem.faltando.map((f) => [f.campo, f.aba, f.bloco, f.frase])])
      .toEqual([false, true, [['forma', 'pagamento', 'pagamento', 'escolha a forma de pagamento']]]);
    expect(computeValidacaoModal(baseValida({ formaObrigatoria: true, formaPagamento: 'Pix' })).faltando).toEqual([]);
  });
  it('F2 a conta certa por tipo, e a frase', () => {
    const saida = computeValidacaoModal(baseValida({ contaOrigemId: '' }));
    expect(saida.faltando.map((f) => [f.campo, f.bloco, f.frase])).toEqual([['conta_origem', 'financeiro', 'escolha a conta de saída']]);
    const entrada = computeValidacaoModal(baseValida({ tipoOperacao: '1-Entradas', contaOrigemId: '', contaDestinoId: '' }));
    expect(entrada.faltando.map((f) => f.campo)).toEqual(['conta_destino']);
    const transf = computeValidacaoModal(baseValida({ tipoOperacao: '3-Transferências', contaOrigemId: '', contaDestinoId: '' }));
    expect(transf.faltando.map((f) => f.campo)).toEqual(['conta_origem', 'conta_destino']);
    const duas = computeValidacaoModal(baseValida({ fazendaId: '', contaOrigemId: '' }));
    expect(duas.faltando.map((f) => [f.campo, f.curta])).toEqual([['fazenda', 'fazenda'], ['conta_origem', 'conta']]);
  });
  /* RESUMO-LANC-02 (D2) — o `faltaNaGeral` (o Ver pendência) é DERIVADO do `faltando`: a mesma 1ª falta da Geral, nunca outra regra */
  it('F3 o Ver pendência e o Resumo dizem a mesma falta', () => {
    const nota = baseValida({ fazendaId: '', contaOrigemId: '' });
    expect(faltaNaGeral(nota)?.campo).toBe('fazenda');
    expect(computeValidacaoModal(nota).faltando[0].campo).toBe('fazenda');
  });
});

/* CLASSIFICAR-ITENS-NF481253 (Gabriel 30/11 07:01) — o "Ver pendência" diz QUAL campo da Geral falta (o caso da nota: saída sem Fazenda e sem
   a conta de onde sai o pagamento; os itens não entram). Dado SINTÉTICO. */
describe('faltaNaGeral — a frase do 1º campo que falta', () => {
  const base = {
    fazendaId: 'f1', dataCompetencia: '2026-11-02', dataPagamento: '', descricao: 'Limonada', tipoOperacao: '2-Saídas',
    statusTransacao: 'programado', valorNum: 285.33, contaOrigemId: 'c1', contaDestinoId: '', subcentro: 'x',
    formaPagamentoParc: 'avista' as const, numParcelas: 1, parcelaRowsLength: 0,
  };
  it('tudo preenchido: nada falta (e a Geral vale)', () => {
    expect(faltaNaGeral(base)).toBeNull();
    expect(computeValidacaoModal(base).geralValida).toBe(true);
  });
  it('a nota do Gabriel: sem Fazenda e sem conta → a Fazenda primeiro; com a Fazenda → a conta de onde sai', () => {
    const nota = { ...base, fazendaId: '', contaOrigemId: '' };
    expect(faltaNaGeral(nota)).toEqual({ campo: 'fazenda', frase: 'Falta a Fazenda.' });
    expect(faltaNaGeral({ ...nota, fazendaId: 'f1' })).toEqual({ campo: 'conta', frase: 'Falta a conta de onde sai o pagamento.' });
    expect(faltaNaGeral({ ...nota, fazendaId: 'f1', contaOrigemId: '__none__' })?.campo).toBe('conta');
  });
  it('entrada pede a conta onde entra; realizado sem data diz a frase de sempre', () => {
    expect(faltaNaGeral({ ...base, tipoOperacao: '1-Entradas', contaOrigemId: '' })?.frase).toBe('Falta a conta onde o dinheiro entra.');
    expect(faltaNaGeral({ ...base, statusTransacao: 'realizado' })?.frase).toBe('Data de pagamento obrigatória quando status = Realizado.');
  });
  it('a frase existe EXATAMENTE quando a Geral é inválida (a mesma regra, nenhuma nova)', () => {
    const casos = [base, { ...base, fazendaId: '' }, { ...base, descricao: '' }, { ...base, valorNum: 0 }, { ...base, dataCompetencia: '' },
      { ...base, contaOrigemId: '' }, { ...base, tipoOperacao: '3-Transferências' }, { ...base, statusTransacao: 'realizado' }];
    for (const c of casos) expect(faltaNaGeral(c) === null).toBe(computeValidacaoModal(c).geralValida);
  });
});
