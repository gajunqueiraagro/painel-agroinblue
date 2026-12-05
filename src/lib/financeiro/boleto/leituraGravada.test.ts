/**
 * ENTRADA-CENTRAL-01 F1 — a leitura guardada: o que se guarda (só o resultado; folha/resumo só o tipo; erro nada), a volta do banco
 * (só a versão de hoje, campo a campo) e a VERSÃO PRESA AO CÓDIGO DO LEITOR (mudou um arquivo do leitor sem subir `LEITOR_VERSAO` = falha).
 * Dados SINTÉTICOS (CNPJ/CPF de exemplo).
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { LEITOR_VERSAO, daGravada, paraGravar } from './leituraGravada';
import type { LeituraDaCaixa } from './lerDaCaixa';

const COD = '34198161100003006501090004881820041964610000';
const BOLETOS: LeituraDaCaixa = {
  k: 'boletos',
  boletos: [{ ok: true, codigo_barras: COD, linha: '34191090080488182004919646100008816110000300650', tipo: 'bancario', banco: '341', valor: 3006.5, vencimento: '2026-10-26' }],
  beneficiario: { documento: '11222333000181', nome: 'AGRO INSUMOS SINTETICO LTDA', confira: false },
  pagador: { documento: '11144477735', nome: 'FAZENDA TESTE', confira: false }, paginaDeCada: [1], totalDePaginas: 1,
};
const NOTA: LeituraDaCaixa = { k: 'nota', nota: { chave: '5'.repeat(44), numero: '12345', emitente: 'AGRO SINTETICO', valor: 148, vencimento: '2026-12-10' } };

describe('o que se guarda', () => {
  it('nota e boletos: o resultado inteiro que a caixa mostra, com a versão; volta igual do banco', () => {
    for (const l of [NOTA, BOLETOS]) {
      const g = paraGravar(l);
      expect(g?.v).toBe(LEITOR_VERSAO);
      expect(daGravada(JSON.parse(JSON.stringify(g)))).toEqual(l);
    }
  });
  it('folha e resumo: SÓ o tipo (nada de pessoa ou salário); senha: só o "pede senha"; erro: nada (tenta de novo)', () => {
    const folha: LeituraDaCaixa = { k: 'folha', folha: { layout: 'sci', tipo: 'mensal', competencia: '2026-10', empregadores: ['11222333000181'],
      pessoas: [{ codigo: '1', nome: 'PESSOA SINTETICA', cei: '11222333000181', paginas: [1], valor: 1000 }], total: 1000 } };
    expect(paraGravar(folha)).toEqual({ v: LEITOR_VERSAO, k: 'folha' });
    expect(paraGravar({ k: 'senha', errada: true })).toEqual({ v: LEITOR_VERSAO, k: 'senha' });
    expect(paraGravar({ k: 'erro', frase: 'x' })).toBeNull();
    /* FOLHA-VERA-PACOTE-01: o analítico da folha (pessoa e salário) não se guarda nem como tipo: o banco não o conhece */
    const totais = { funcionarios: 1, proventos: 1000, descontos: 0, liquido: 1000, fgts: 80 };
    expect(paraGravar({ k: 'analitica', analitica: { empresa: 'FAZENDA SINTETICA', competencia: '2026-10', tipo: 'mensal', emissao: null, pessoas: [],
      soma: { ...totais, inss: 0, irrf: 0 }, resumo: totais, confere: true, naoConfere: [] } })).toBeNull();
    expect(paraGravar({ k: 'nada', frase: 'Sem linha digitável.' })).toEqual({ v: LEITOR_VERSAO, k: 'nada', frase: 'Sem linha digitável.' });
  });
  it('o que se guarda não leva chave fora da lista do banco (_fn_entrada_leitura_valida)', () => {
    const LISTA = ['v', 'k', 'nota', 'boletos', 'beneficiario', 'pagador', 'paginaDeCada', 'totalDePaginas', 'frase'];
    for (const l of [NOTA, BOLETOS, { k: 'nada', frase: 'x' } as const]) expect(Object.keys(paraGravar(l) ?? {}).every((c) => LISTA.includes(c))).toBe(true);
  });
});

describe('a volta do banco', () => {
  it('outra versão do leitor, folha/resumo, campo estranho ou faltando = null (a caixa lê o arquivo)', () => {
    const g = JSON.parse(JSON.stringify(paraGravar(NOTA)));
    expect(daGravada({ ...g, v: 'caixa-0' })).toBeNull();
    expect(daGravada({ v: LEITOR_VERSAO, k: 'folha' })).toBeNull();
    expect(daGravada({ v: LEITOR_VERSAO, k: 'resumo' })).toBeNull();
    expect(daGravada({ ...g, nota: { ...g.nota, chave: '123' } })).toBeNull();
    const b = JSON.parse(JSON.stringify(paraGravar(BOLETOS)));
    expect(daGravada({ ...b, pagador: { nome: 'X' } })).toBeNull();
    expect(daGravada({ ...b, boletos: [] })).toBeNull();
    expect(daGravada(null)).toBeNull();
    expect(daGravada('{}')).toBeNull();
  });
  it('senha volta como "pede senha" (a caixa pergunta e lê no navegador)', () => {
    expect(daGravada({ v: LEITOR_VERSAO, k: 'senha' })).toEqual({ k: 'senha', errada: false });
  });
});

/* ═══ a versão presa ao código do leitor ═══ */
const RAIZ = path.resolve(__dirname, '../../../..');
/** Os arquivos que o `lerDaCaixa.ts` alcança pelos imports de VALOR (`@/…` e relativos; `import type` não conta). */
function fechoDoLeitor(): string[] {
  const vistos = new Set<string>();
  const fila = [path.join(RAIZ, 'src/lib/financeiro/boleto/lerDaCaixa.ts')];
  while (fila.length) {
    const f = fila.pop();
    if (!f || vistos.has(f)) continue;
    vistos.add(f);
    const texto = fs.readFileSync(f, 'utf8');
    for (const m of texto.matchAll(/^import\s+(?!type\b)[^'"]*?from\s+['"]([^'"]+)['"]/gm)) {
      const alvo = m[1];
      const base = alvo.startsWith('@/') ? path.join(RAIZ, 'src', alvo.slice(2)) : alvo.startsWith('.') ? path.resolve(path.dirname(f), alvo) : null;
      if (!base) continue;
      const achado = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((c) => fs.existsSync(c));
      if (achado) fila.push(achado);
    }
  }
  return [...vistos].map((f) => path.relative(RAIZ, f)).sort();
}
/** A assinatura do leitor de hoje: md5 de "arquivo:md5" de cada arquivo, em ordem. MUDOU O LEITOR? Suba `LEITOR_VERSAO` e troque aqui. */
/* caixa-1 trocou de md5 ANTES de existir leitura guardada (27/11: o analítico da folha do Code 6 e o vencimento do DARF entraram no leitor
   antes do push da F1; a coluna estava vazia). Depois do 1º push, leitor mudado = versão nova, nunca troca do md5 de uma versão. */
/* caixa-2 (Code 6, 27/11): a fatura de energia (NF3e), a posição do banco, a GFD e o DARF com o beneficiário "Receita Federal" entraram no
   leitor; o título do 13º e o "I.R.R.F." do analítico; o CNPJ impresso com 15 dígitos. As leituras caixa-1 guardadas se releem. */
/* caixa-3 (Code 6, 27/11, CAIXA-FOLHA-RATEIO-01): o DARF sai com o pagador (o contribuinte impresso), a GFD e a relação do FGTS com o
   empregador, e a relação de trabalhadores do FGTS passa a ser lida na Caixa (antes "Não sei"). As leituras caixa-2 guardadas se releem. */
const ASSINATURA: Record<string, string> = { 'caixa-1': '8591035d6c3d97bd2416cca1cab31c89', 'caixa-2': '2a52029f6bef4efdb2d5603281974aca',
  'caixa-3': '5bc9417f740e11bb8f85dfdb14150dbf',
  /* CAIXA-LEITURA-GUIA-01: o boleto do DARF leva o período de apuração (a competência da guia guardada) */
  'caixa-4': '8ef46af8529213c33a3807326649f644',
  /* caixa-5 (Code 1, 01/12, CAIXA-DANFSE-01 + energia Elektro): a NFS-e do padrão nacional (DANFSe) passa a ser lida (antes "Sem linha
     digitável nem chave de nota"); a fatura de energia lê o layout da Elektro (R$ antes da data, a UC do "Seu Código", a instalação). As
     leituras caixa-4 guardadas se releem. */
  'caixa-5': 'f340eae5a012d22c839a9cec2ff2d4d4',
  /* caixa-6 (COMPLETO COMBINADO 01/12): o caixa-5 + o NF-CARTAO-SUGERE-01 (D2, Code 5, 30/11: o lerNFe guarda o grupo `card` do
     pagamento — bandeira, credenciadora, cAut). As leituras caixa-5 se releem. */
  'caixa-6': 'aa54a220ed09f1fbd34668ae7be402b0',
  /* caixa-7 (Code 6, 01/12, FOLHA leitor NJ + Santa Rita): o lerFolha reconhece o recibo MENSAL do NJ e a variante CAEPF (Santa Rita),
     a competência numa célula só ("Mês de AAAA") e os itens do holerite (rubricas pelos totais). As leituras caixa-6 se releem. */
  'caixa-7': '17e8c4a3cb76a0561c668904a7e1b74f',
  /* caixa-8 (Code 1, 02/12, NOTA-PDF-IBS-CBS-01): o DANFE do layout da reforma (IBS/CBS) acha o quadro dos totais pelo título
     "TOTAL DOS PRODUTOS E TOTAL DA NOTA" (antes: "Nota sem valor total"). As leituras caixa-7 se releem. */
  'caixa-8': '46ea67337912d6c034bdd9eba8242053',
  /* caixa-9 (Code 1, 02/12, NOTA-PDF-IBS-CBS-02): os ITENS do DANFE da reforma — a coluna "VLR TOTAL" (sem ponto) passa a ser a do total
     do item (antes: 0 itens). As leituras caixa-8 se releem. */
  'caixa-9': '82922bb5e93c640176505d30ccdcc3e4',
  /* caixa-10 (Code 1, 02/12, XML-PRIMEIRO-LOCAL + NOTA-PDF-LAYOUT-02, fdbe5d46): o DANFE View ('TOTAL DA NOTA' sem 'VALOR') dá o total e o
     lerNota aceita a busca do XML pela chave (danfe.ts/lerNota.ts são do leitor). As leituras caixa-9 se releem. */
  'caixa-10': '47cc623e8d02f7b91eae69537102004c',
  /* caixa-11 (Code 1, 02/12, XML-PRIMEIRO na CAIXA, Chat 19:32): a DANFE com chave de nota que já temos no cliente vira a nota PELO XML
     guardado (no lerNota do PDF e na chave do texto/nome do arquivo); a Lambda segue sem a busca. As leituras caixa-10 se releem. */
  'caixa-11': '48f9b197b644c7982e2eb6ba9ad92713',
  /* caixa-12 (Code 1, 03/12, LEITOR-DANFE-VIEW-ITENS-01, NF 53.463 Jere/Vera): o cabeçalho dos itens em duas linhas a 7,1pt (DANFE View) agora
     entra inteiro — a nota vinha com 0 itens. As leituras caixa-11 se releem. */
  'caixa-12': '4d5a05218fffa7699dcd7f81b6f1fa8b',
  /* caixa-13 (Code 6, 03/12, FOLHA peça 4): o pedido do recibo do contador leva o anexo a tirar e o documento do mês (folhaNaCaixa, na cadeia do
     lerDaCaixa); a LEITURA não muda — sobe a versão pela regra (mudou um arquivo da cadeia) */
  'caixa-13': '84aca82bbf0faae6708e10bb333320fb',
  /* caixa-14 (Code 5, 04/12, CAIXA-BOLETO-CRIA-01): o candidato 'longe' (caixaApi), o "Criar lançamento" e o prefill do boleto (caixaPorEmail),
     na cadeia do lerDaCaixa; a LEITURA não muda — sobe a versão pela regra (mudou um arquivo da cadeia) */
  'caixa-14': '58004c7a39e2c9dc23f0a7cb85eb27fc' };

describe('a versão do leitor', () => {
  it('o leitor de hoje tem a assinatura desta versão (mudou um arquivo do leitor = suba LEITOR_VERSAO)', () => {
    const arquivos = fechoDoLeitor();
    expect(arquivos.length).toBeGreaterThan(10);   // auto-teste: o fecho acha o leitor inteiro (boleto, nota, folha…)
    expect(arquivos).toContain('src/lib/financeiro/boleto/lerBoleto.ts');
    expect(arquivos).toContain('src/lib/financeiro/nfe/lerNFe.ts');
    const assinatura = createHash('md5').update(arquivos.map((f) => `${f}:${createHash('md5').update(fs.readFileSync(path.join(RAIZ, f))).digest('hex')}`).join('\n')).digest('hex');
    expect({ versao: LEITOR_VERSAO, assinatura }).toEqual({ versao: LEITOR_VERSAO, assinatura: ASSINATURA[LEITOR_VERSAO] });
  });
});
