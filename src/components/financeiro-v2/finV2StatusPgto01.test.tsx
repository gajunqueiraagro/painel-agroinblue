/**
 * PR-FIN-V2-STATUS-PGTO-01 — só realizado tem data de pagamento; a ordem e a cor do status têm um dono.
 *
 * ⚠ O CASO DO NJ: sete lançamentos voltaram de realizado para previsto pelo `LancamentoV2Dialog` e ficaram com o pagamento de
 *   04/09 gravado. A regra que decide o pagamento mora em duas funções puras de `statusFinanceiro.ts`, testadas aqui de
 *   verdade; o dialog (2.700 linhas, nenhum teste o monta) é conferido na FONTE, como o `finV2HomologFix01`.
 * ⚠ A PÍLULA DA OC NÃO PODE MUDAR NENHUM BYTE: a paleta saiu de `TabelaDespesasOC.tsx` para o domínio, e a classe renderizada
 *   é conferida contra a string literal de antes do PR.
 */
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  pagamentoAoTrocarStatus, pagamentoParaGravar, statusTemPagamento,
  STATUS_FINANCEIRO_OPCOES_FILTRO, STATUS_FINANCEIRO_OPCOES_MODAL, STATUS_FILTRO_COR, STATUS_FILTRO_PILULA, STATUS_PALETA,
} from '@/lib/financeiro/statusFinanceiro';
import { PilulaStatusDespesa } from '@/components/compra/TabelaDespesasOC';

const dialogo = readFileSync(resolve(__dirname, './LancamentoV2Dialog.tsx'), 'utf8');
const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');
/* CONC-SUGESTOES-TABELA-01 — as peças da tabela (casca, linha, células) moram em `TabelaDaLista.tsx` */
const peca = readFileSync(resolve(__dirname, 'TabelaDaLista.tsx'), 'utf8');

describe('pagamento x status — a regra', () => {
  it('realizado -> previsto/programado/agendado ZERA o pagamento', () => {
    for (const s of ['previsto', 'programado', 'agendado']) expect(pagamentoAoTrocarStatus(s, '2026-09-04', false)).toBe('');
  });
  it('CARTAO-REGRA-01 (Gabriel 02/12 08:14): entrar em realizado traz o VENCIMENTO para confirmar; nunca troca a data já digitada', () => {
    expect(pagamentoAoTrocarStatus('realizado', '', false, '2026-10-10')).toBe('2026-10-10');
    expect(pagamentoAoTrocarStatus('conciliado', '', false, '2026-10-10')).toBe('2026-10-10');
    expect(pagamentoAoTrocarStatus('realizado', '2026-09-04', false, '2026-10-10')).toBe('2026-09-04');
    /* sem vencimento não inventa data */
    expect(pagamentoAoTrocarStatus('realizado', '', false)).toBe('');
    /* sair do realizado segue zerando, mesmo com a sugestão */
    expect(pagamentoAoTrocarStatus('previsto', '2026-10-10', false, '2026-10-10')).toBe('');
  });
  it('pagamento TRAVADO pelo extrato não zera ao trocar o status', () => {
    expect(pagamentoAoTrocarStatus('previsto', '2026-09-04', true)).toBe('2026-09-04');
  });
  it('o payload sai com data_pagamento NULL fora de realizado/conciliado, mesmo com o estado preenchido', () => {
    expect(pagamentoParaGravar('previsto', '2026-09-04', false)).toBeNull();
    expect(pagamentoParaGravar('agendado', '2026-09-04', false)).toBeNull();
    expect(pagamentoParaGravar('meta', '2026-09-04', false)).toBeNull();
    expect(pagamentoParaGravar('realizado', '2026-09-04', false)).toBe('2026-09-04');
    expect(pagamentoParaGravar('realizado', '', false)).toBeNull();
    expect(pagamentoParaGravar('previsto', '2026-09-04', true)).toBe('2026-09-04');
  });
  it('só realizado e conciliado têm pagamento', () => {
    expect(['previsto', 'programado', 'agendado', 'realizado', 'conciliado', 'meta'].filter(statusTemPagamento))
      .toEqual(['realizado', 'conciliado']);
  });
});

describe('LancamentoV2Dialog — a regra está ligada (fonte)', () => {
  it('o select de status passa pela troca que zera, e o payload pela defesa', () => {
    /* FIN-CONCILIADO-NAO-REBAIXA-01: casado com o extrato e realizado, o status fica em leitura */
    /* OC-CC-MODAL-FINANCEIRO-01: e pela trava de `lockedFields` ('status_transacao'), que so' o modo OC passa */
    expect(dialogo).toContain("<Select value={statusTransacao} onValueChange={handleStatusChange} disabled={travaCasado.status || travado('status_transacao') || undefined}>");
    expect(dialogo).toContain('setDataPagamento(atual => pagamentoAoTrocarStatus(v, atual, pagamentoTravado, dataVencimento));');
    expect(dialogo).toContain('data_pagamento: pagamentoParaGravar(statusPersistido, dataPagamento, pagamentoTravado),');
    expect(dialogo).toContain("const pagamentoTravado = lockedFields?.includes('data_pagamento') ?? false;");
  });
  it('o campo de pagamento fica desabilitado fora do realizado, e diz por quê', () => {
    expect(dialogo).toContain('disabled={pagamentoTravado || !pagamentoPermitido || travaCasado.pagamento}');
    expect(dialogo).toContain("'Só realizado tem data de pagamento'");
  });
  it('a data de pagamento não escolhe mais o status', () => {
    expect(dialogo).not.toContain('deriveStatusFinanceiro');
    expect(dialogo).not.toMatch(/setStatusTransacao\(deriveStatus/);
    expect(dialogo).toContain('const handleDataPagamentoChange = (val: string) => {\n    setDataPagamento(val);\n  };');
  });
});

describe('a ordem do status — Previsto > Programado > Agendado > Realizado > Conciliado', () => {
  it('no filtro', () => {
    expect(STATUS_FINANCEIRO_OPCOES_FILTRO.map(o => o.label)).toEqual(['Previsto', 'Programado', 'Agendado', 'Realizado', 'Conciliado']);
  });
  it('no select do modal', () => {
    expect(STATUS_FINANCEIRO_OPCOES_MODAL.map(o => o.value)).toEqual(['previsto', 'programado', 'agendado', 'realizado']);
  });
});

describe('a cor do status tem um dono', () => {
  /* ⚠ fix1 (Gabriel, 30/09): caixa SÓ em realizado e conciliado. A OC herda: previsto e programado viram texto (borda
     transparente, como o agendado já era); realizado e conciliado ficam byte a byte como antes. */
  it('previsto, programado e agendado SEM fundo nem borda visível; realizado e conciliado COM', () => {
    for (const s of ['previsto', 'programado', 'agendado'] as const) {
      expect(STATUS_PALETA[s].comCaixa).toBe(false);
      expect(STATUS_PALETA[s].pilula).not.toMatch(/\bbg-/);
      expect(STATUS_PALETA[s].pilula).toContain('border-transparent');
      expect(STATUS_FILTRO_PILULA[s]).toBeUndefined();
    }
    for (const s of ['realizado', 'conciliado'] as const) {
      expect(STATUS_PALETA[s].comCaixa).toBe(true);
      expect(STATUS_PALETA[s].pilula).toMatch(/\bbg-\[#/);
      expect(STATUS_PALETA[s].pilula).not.toContain('border-transparent');
    }
  });
  it('a pílula da OC: realizado igual à de antes do PR, previsto sem caixa', () => {
    const base = 'inline-block h-[15px] whitespace-nowrap rounded-[7px] border px-[6px] text-[9.5px] font-semibold leading-[13px]';
    const r = render(<PilulaStatusDespesa status="realizado" />);
    expect(r.container.querySelector('[data-status="realizado"]')?.className).toBe(`${base} text-[#15803d] bg-[#f0fdf4] border-[#bbf7d0]`);
    const p = render(<PilulaStatusDespesa status="previsto" />);
    expect(p.container.querySelector('[data-status="previsto"]')?.className).toBe(`${base} text-[#c2410c] border-transparent`);
  });
  it('a lista e o filtro leem a mesma paleta (nenhuma segunda cor)', () => {
    expect(STATUS_FILTRO_COR.previsto).toBe(STATUS_PALETA.previsto.texto);
    expect(STATUS_FILTRO_COR.conciliado_real).toBe(STATUS_PALETA.conciliado.texto);
    expect(STATUS_FILTRO_PILULA.realizado).toBe(STATUS_PALETA.realizado.pilula);
    expect(STATUS_FILTRO_PILULA.conciliado_real).toBe(STATUS_PALETA.conciliado.pilula);
    expect(STATUS_FILTRO_PILULA.meta).toBeUndefined();
  });
});

describe('FinanceiroV2Tab — a coluna ST', () => {
  /* ⚠ CONTRATO MUDOU NO FIN-V2-COLUNAS-OC-01 (Gabriel, 05/10): o status renderiza a 8px (`.celula-status`) e a coluna foi
     remedida — 77 → 64. A pílula e a cor continuam vindo do dono. */
  /* ⚠ CONTRATO MUDOU NO FIN-V2-COLUNAS-02 (Gabriel, 16/10, mock v4): Status 64→60, Valor 90→88, Doc 90→78. */
  /* ⚠ CONTRATO MUDOU NO FIN-V2-DESEMPENHO-01b: Valor 88→94 (o maior valor da casa pede 93px) */
  it('ST com 60px (a 8px), Valor 94, Doc 78, e o status em pílula', () => {
    /* CONC-SUGESTOES-TABELA-01 — as larguras são o array `larguras={[…]}` da tela; a pílula, a peça `RotuloDoStatus` */
    const larg = tela.slice(tela.indexOf('<TabelaDaLista larguras={['), tela.indexOf(']} cabecalho={<>')).replace(/\/\*[\s\S]*?\*\//g, '');
    const fixas = [...larg.matchAll(/^\s*(\d+),\s*$/gm)].map((m) => Number(m[1]));
    for (const w of [60, 94, 78]) expect(fixas, String(w)).toContain(w);
    for (const velho of [64, 77, 70, 90, 88]) expect(fixas, String(velho)).not.toContain(velho);
    expect(tela).toContain('const rotulo = <RotuloDoStatus st={st} />;');
    /* FIN-PRONTO-PAGAR-01 PR B (24/11 09:01): o ponto saiu do Status e vai com a sigla na coluna Forma (52px), antes do Status */
    /* FIN-PRONTO-PAGAR-02 (Gabriel 08:27): a Forma encolheu para 40 (o aviso foi para a dica e o minimodal) */
    expect(fixas).toContain(40);
    expect(fixas).not.toContain(52);
    expect(tela).toContain('<td className="px-1 py-1 align-middle text-[10px] leading-tight whitespace-nowrap" data-testid="celula-forma">');
    expect(peca).toContain('<span className={cn(STATUS_PILULA_BASE, st.stPilula)} data-status={st.stKey}>{st.stLabel}</span>');
    expect(tela).not.toContain('text-[10px] leading-tight ${stColor}`}');
  });
  it('o "..." NÃO é fixo (fix1, decisão do Gabriel de 30/09): nenhum sticky à direita na tela', () => {
    expect(tela).not.toContain('sticky right-0');
    /* a busca sabe achar: os sticky da ESQUERDA (checkbox, origem, datas) continuam */
    expect(peca).toContain('sticky left-0 z-10 bg-background');   /* CONC-SUGESTOES-TABELA-01: a caixinha é a peça */
  });

  /* ⚠ A CONTA DE LARGURA, MEDIDA NA TELA (fix1): na janela do Gabriel o scroller tem 909px de `clientWidth` (innerWidth 1.135) e
     o `respiro-lista` tira 20 — 889 úteis. Com 15 de barra clássica (Windows, ou macOS "mostrar sempre"), 874. A soma do colgroup
     no modo NORMAL (sem as duas contas do Ampliado, e o lado `: N` do ternário) tem de caber nesse piso. */
  /* FIN-V2-COLUNAS-02: a barra lateral tem 176px desde o UI-BOTOES-LUGAR-FIXO-01 — o Chat mediu a tabela normal em 919px na
     janela de 1.133. A soma nova (906) cabe nesse piso. */
  it('a soma do colgroup no modo normal cabe nos 919px medidos', () => {
    /* CONC-SUGESTOES-TABELA-01 — o array `larguras={[…]}` da tela, sem os comentários (o `colgroup` é da peça `TabelaDaLista`) */
    const grupo = tela.slice(tela.indexOf('<TabelaDaLista larguras={['), tela.indexOf(']} cabecalho={<>')).replace(/\/\*[\s\S]*?\*\//g, '');
    /* LIVRO CAIXA F1: `(modoIntensivo ? … : N) - (comLivro ? d : 0)` — a soma SEM produtor rural (a coluna LC e os descontos ficam fora;
       com ele a soma é a mesma, provado em finV2ColunasOC01.test.ts) */
    /* FIN-LISTA-CONTA-01: a coluna Conta (`...(comConta ? [56] : [])`) e o desconto dela (`- (comConta ? n : 0)`) nas três que cortam */
    const cols = grupo.split('\n').filter(l => (/^\s*(\d+|\(?modoIntensivo .+),\s*$/.test(l) && !l.includes('modoIntensivo &&'))
      || /^\s*\.\.\.\(comConta \? \[\d+\] : \[\]\),\s*$/.test(l));
    const larguras = cols.map(l => {
      const conta = l.match(/^\s*\.\.\.\(comConta \? \[(\d+)\] : \[\]\),/);
      if (conta) return Number(conta[1]);
      const tern = l.match(/modoIntensivo \? \(contasAmpliado \? \d+ : \d+\) : (\d+)\)/);
      const menosConta = l.match(/ - \(comConta \? (\d+) : 0\),/);
      return Number(tern ? tern[1] : l.match(/(\d+),/)![1]) - (menosConta ? Number(menosConta[1]) : 0);
    });
    expect(larguras.length).toBe(17);   // FIN-V2-COLUNAS-02: Macro e Centro viraram UMA coluna; FIN-PRONTO-PAGAR-01 PR B: + Forma; FIN-LISTA-CONTA-01: + Conta
    expect(larguras.reduce((a, b) => a + b, 0)).toBe(916);   // FIN-V2-DESEMPENHO-01b: datas dd/mm/aaaa e Valor 94
    expect(larguras.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(919);
  });
});
