/**
 * LIVRO CAIXA F2 — o leitor do Livro, do Demonstrativo e da trava. A SOMA é do banco (fn_fiscal_livro_caixa_resumo: só o `entra` do selo LC);
 * aqui se prova que a tela lê o que veio, mantém o `fora` separado, nunca inventa número e põe "—" no ausente.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  caminhoDaEntrega, chipDoProdutor, demonstrativo, dividasDoTomador, lerResumo, lerSituacao, linhasDoTxt, oQueFalta, podeEntregar, saldoDoContrato,
  dataBR, mesCurto, type ContratoComTomador,
} from './livroCaixa';

const RESUMO = {
  ano: 2025, produtor: { id: 'p1', nome: 'Antônio Exemplo' },
  totais: { receita: 1000, custeio: 300, investimento: 200, outras_saidas: 0, resultado: 500, linhas: 12 },
  meses: [{ ano_mes: '2025-01', receita: 1000, saidas: 500, custeio: 300, investimento: 200 }],
  fora: { linhas: 4, entradas: 50000, saidas: 30000 },
  pendencias: {
    sem_imovel: { linhas: 0, entradas: 0, saidas: 0 }, confirmar: { linhas: 3, valor: 90 },
    participante_sem_documento: { linhas: 0, participantes: 0, valor: 0 }, sem_participante: 0, vencidos_em_aberto: 2,
    produtor_sem_endereco: true, imoveis_sem_nirf: [{ fazenda_id: 'f1', nome: 'Imóvel Alfa' }], imoveis_sem_ie: [],
  },
  obrigacao: { ano: 2025, receita: 1000, limite: 4800000, pct: 0, obrigado: false, perto: false },
};

describe('lerResumo — o número é o do banco', () => {
  it('as somas do livro são as do banco (só o "entra"); o "fora" (financiamento, amortização, aplicação) fica separado e não entra no resultado', () => {
    const r = lerResumo(RESUMO);
    expect(r?.totais).toEqual({ receita: 1000, custeio: 300, investimento: 200, outrasSaidas: 0, resultado: 500, linhas: 12 });
    expect(r?.fora).toEqual({ linhas: 4, entradas: 50000, saidas: 30000 });
    expect(r && r.totais.resultado).toBe(1000 - 300 - 200);
  });
  it('lixo não vira livro (nunca número inventado)', () => {
    expect(lerResumo(null)).toBeNull();
    expect(lerResumo({ totais: {} })).toBeNull();
  });
  it('sem limite cadastrado: % e obrigado ficam AUSENTES ("—"), nunca zero/false', () => {
    const r = lerResumo({ ...RESUMO, obrigacao: { ano: 2025, receita: 1000, limite: null, pct: null, obrigado: null, perto: null, frase: 'Sem limite…' } });
    expect(r?.obrigacao.pct.tem).toBe(false);
    expect(r?.obrigacao.obrigado).toBeNull();
    expect(chipDoProdutor(r!.obrigacao).texto).toBe('—');
  });
});

describe('o que falta para entregar', () => {
  it('lista só o que tem pendência, na ordem do mock; zero pendência some (não vira "0")', () => {
    const f = oQueFalta(lerResumo(RESUMO)!);
    expect(f.map((x) => x.chave)).toEqual(['endereco', 'nirf', 'confirmar', 'vencidos']);
    expect(f.find((x) => x.chave === 'nirf')?.frase).toContain('Imóvel Alfa');
  });
  it('produtor sem pendência nenhuma: a lista vem VAZIA (a tela diz "Nada pendente")', () => {
    const limpo = { ...RESUMO, pendencias: { sem_imovel: { linhas: 0 }, confirmar: { linhas: 0, valor: 0 }, participante_sem_documento: { linhas: 0, participantes: 0 },
      sem_participante: 0, vencidos_em_aberto: 0, produtor_sem_endereco: false, imoveis_sem_nirf: [], imoveis_sem_ie: [] } };
    expect(oQueFalta(lerResumo(limpo)!)).toEqual([]);
  });
});

describe('o chip do produtor (D6)', () => {
  it('"perto" é o do BANCO (aviso_perto_pct), não um número da tela', () => {
    const base = lerResumo(RESUMO)!.obrigacao;
    expect(chipDoProdutor({ ...base, pct: { tem: true, valor: 85 }, perto: false }).tom).toBe('abaixo');
    expect(chipDoProdutor({ ...base, pct: { tem: true, valor: 70 }, perto: true }).tom).toBe('perto');
    expect(chipDoProdutor({ ...base, pct: { tem: true, valor: 324 }, obrigado: true }).tom).toBe('obrigado');
  });
});

describe('Demonstrativo', () => {
  it('a mesma soma do livro; presumido 20% mostrado ao lado do real (a escolha é do contador)', () => {
    expect(demonstrativo(lerResumo(RESUMO)!)).toEqual({ receita: 1000, custeio: 300, investimento: 200, resultado: 500, presumido20: 200 });
  });
  it('dívida em 31/12 pela fn_financiamento_saldo: o saldo do banco; sem saldo aplicável ou sem leitura → "—" com o porquê', () => {
    expect(saldoDoContrato({ aplica_saldo: true, saldo: 1740396.72 })).toEqual({ tem: true, valor: 1740396.72 });
    expect(saldoDoContrato({ aplica_saldo: false, saldo: 0 }).tem).toBe(false);
    expect(saldoDoContrato({ aplica_saldo: true, saldo: null }).tem).toBe(false);
    expect(saldoDoContrato('x').tem).toBe(false);
  });
});

describe('P2 — a dívida em 31/12 é do TOMADOR do contrato (o titular da conta do contrato)', () => {
  const C: ContratoComTomador[] = [
    { id: 'a', nome: 'Custeio A', tomador: '529.982.247-25', saldo: { tem: true, valor: 1000.1 } },
    { id: 'b', nome: 'Investimento B', tomador: '52998224725', saldo: { tem: true, valor: 500.2 } },
    { id: 'c', nome: 'De outro produtor', tomador: '11144477735', saldo: { tem: true, valor: 9999 } },
    { id: 'd', nome: 'Sem tomador', tomador: null, saldo: { tem: true, valor: 7777 } },
  ];
  it('só os contratos em que o produtor é o tomador (CPF com ou sem máscara) e o total deles', () => {
    const r = dividasDoTomador(C, '52998224725');
    expect(r.meus.map((c) => c.id)).toEqual(['a', 'b']);
    expect(r.total).toEqual({ tem: true, valor: 1500.3 });
  });
  it('contrato sem tomador: conta à parte e NUNCA entra no total de ninguém', () => {
    const r = dividasDoTomador(C, '52998224725');
    expect(r.semTomador).toBe(1);
    expect(r.meus.some((c) => c.id === 'd')).toBe(false);
  });
  it('produtor sem contrato → "—" (não zero); contrato dele sem saldo lido → o total não fecha ("—")', () => {
    expect(dividasDoTomador(C, '00000000191').total.tem).toBe(false);
    const sem = dividasDoTomador([{ ...C[0], saldo: { tem: false, porque: 'x' } }, C[1]], '52998224725');
    expect(sem.total.tem).toBe(false);
  });
});

describe('P5 — a entrega manual (até o F3)', () => {
  const f = (n: string) => new File(['x'], n);
  it('sem o .txt, sem o recibo ou sem a data: não pode, e diz por quê', () => {
    expect(podeEntregar({ txt: null, recibo: f('r.pdf'), data: '2026-05-30' })).toEqual({ ok: false, porque: 'Suba o .txt do LCDPR que o contador entregou.' });
    expect(podeEntregar({ txt: f('l.txt'), recibo: null, data: '2026-05-30' }).ok).toBe(false);
    expect(podeEntregar({ txt: f('l.txt'), recibo: f('r.pdf'), data: '' }).ok).toBe(false);
    expect(podeEntregar({ txt: f('l.txt'), recibo: f('r.pdf'), data: '2026-05-30' }).ok).toBe(true);
  });
  it('as linhas do .txt (a vazia do fim não conta) e o caminho SEMPRE na pasta do cliente', () => {
    expect(linhasDoTxt('|0000|LCDPR|\r\n|0010|x|\n\n')).toBe(2);
    const p = caminhoDaEntrega('cli-1', 'tit-1', 2025, 'recibo', 'Recibo da Receita (1).pdf', '123');
    expect(p.startsWith('cli-1/')).toBe(true);
    expect(p).toBe('cli-1/lcdpr/tit-1/2025/123-recibo-Recibo_da_Receita_1_.pdf');
  });
  it('trava na fonte: a entrega usa o armazenamento que já existe (fin-documentos) e a área de arquivo da casa (arrastar)', () => {
    const api = readFileSync('src/lib/fiscal/livroCaixaApi.ts', 'utf8');
    const tela = readFileSync('src/components/fiscal/LivroCaixaTela.tsx', 'utf8');
    expect(api).toContain("storage.from('fin-documentos')");
    expect(api).toContain("'fn_lcdpr_entrega_manual'");
    expect(tela).toContain('<AreaDeArquivo');
    expect(tela).not.toMatch(/<input|<textarea|<select/);
  });
});

describe('a trava do exercício (115640)', () => {
  it('lê travado/pode_reabrir/entregue_em; formato estranho = não lida (nunca "aberto")', () => {
    expect(lerSituacao({ travado: true, pode_reabrir: false, entrega: { entregue_em: '2026-05-30', recibo: 'R1' }, reaberturas: [] }))
      .toEqual({ lida: true, travado: true, podeReabrir: false, entregueEm: '2026-05-30', recibo: 'R1', reaberturas: 0 });
    expect(lerSituacao({}).lida).toBe(false);
  });
});

describe('datas e meses', () => {
  it('dd/mm/aaaa e mmm/aaaa; ausente = "—"', () => {
    expect(dataBR('2026-05-30')).toBe('30/05/2026');
    expect(dataBR(null)).toBe('—');
    expect(mesCurto('2025-11')).toBe('nov/2025');
  });
});

describe('trava na fonte', () => {
  it('a tela e a API NÃO somam lançamento (não leem financeiro_lancamentos_v2) e o Gerar LCDPR é do Code 2 (F3)', () => {
    const tela = readFileSync('src/components/fiscal/LivroCaixaTela.tsx', 'utf8');
    const api = readFileSync('src/lib/fiscal/livroCaixaApi.ts', 'utf8');
    expect(tela + api).not.toContain('financeiro_lancamentos_v2');
    expect(api).toContain("'fn_fiscal_livro_caixa_resumo'");
    expect(tela).toMatch(/data-testid="livro-caixa-gerar"[\s\S]{0,10}|disabled title=\{FRASE_GERAR\}/);
    expect(tela).toContain('F3, Code 2');
  });
  it('a trava ausente no banco (função inexistente) vira "fora do banco", nunca "aberto"', () => {
    const api = readFileSync('src/lib/fiscal/livroCaixaApi.ts', 'utf8');
    expect(api).toMatch(/PGRST202[\s\S]*FRASE_TRAVA_FORA_DO_BANCO/);
  });
});
