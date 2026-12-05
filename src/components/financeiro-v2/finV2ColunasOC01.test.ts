/**
 * FIN-V2-COLUNAS-OC-01 — a lista de Lançamentos Financeiros: o ícone da OC em coluna própria antes do Produto, e as larguras
 * remedidas. A tabela não se monta em teste (o hook da lista é a tela inteira): o contrato é lido da FONTE; as medidas
 * renderizadas (larguras, fontes, altura da linha) vão no relatório.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');
const css = readFileSync(resolve(__dirname, '../../index.css'), 'utf8');
/* CONC-SUGESTOES-TABELA-01 — as peças da tabela (casca, linha, células) moram em `TabelaDaLista.tsx`; a tela as usa */
const peca = readFileSync(resolve(__dirname, 'TabelaDaLista.tsx'), 'utf8');

/* CONC-SUGESTOES-TABELA-01 — as larguras são o array `larguras={[…]}` da tela (o `colgroup` é da casca) */
const colgroup = tela.slice(tela.indexOf('<TabelaDaLista larguras={['), tela.indexOf(']} cabecalho={<>'));
/** FIN-V2-COLUNAS-02 — as larguras do colgroup num modo: 'normal', 'amp' (Ampliado com as contas) e 'ampSem' (Ampliado com o chip
    das contas desligado). `modoIntensivo ? (contasAmpliado ? A : B) : C,`, `modoIntensivo ? A : C,` e `...(modoIntensivo && contasAmpliado ? [92] : []),`. */
type Modo = 'normal' | 'amp' | 'ampSem';
/* LIVRO CAIXA F1 — `comLivro`: o cliente com produtor rural (a coluna LC, `...(comLivro ? [22] : [])`, e o desconto das três que cortam,
   `(…) - (comLivro ? N : 0)`); sem ele, a grade de sempre */
function larguras(modo: Modo, comLivro = false): number[] {
  const out: number[] = [];
  const semComentarios = colgroup.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const bruta of semComentarios.split('\n')) {
    const l = bruta.trim();
    let m: RegExpMatchArray | null;
    if ((m = l.match(/^\.\.\.\(modoIntensivo && contasAmpliado \? \[(\d+)\] : \[\]\),$/))) { if (modo === 'amp') out.push(Number(m[1])); continue; }
    if ((m = l.match(/^\.\.\.\(comLivro \? \[(\d+)\] : \[\]\),$/))) { if (comLivro) out.push(Number(m[1])); continue; }
    /* FIN-LISTA-CONTA-01 — a coluna Conta (fora só no Ampliado com as contas) e o desconto dela em Produto/Fornecedor/Classificação */
    const comConta = modo !== 'amp';
    if ((m = l.match(/^\.\.\.\(comConta \? \[(\d+)\] : \[\]\),$/))) { if (comConta) out.push(Number(m[1])); continue; }
    const menosConta = l.match(/ - \(comConta \? (\d+) : 0\),$/);
    const descontoConta = menosConta && comConta ? Number(menosConta[1]) : 0;
    const semConta = menosConta ? l.replace(/ - \(comConta \? \d+ : 0\),$/, ',') : l;
    const menos = semConta.match(/ - \(comLivro \? (\d+) : 0\),$/);
    const desconto = (menos && comLivro ? Number(menos[1]) : 0) + descontoConta;
    const corpo = menos ? semConta.replace(/ - \(comLivro \? \d+ : 0\),$/, ',').replace(/^\((.*)\),$/, '$1,') : semConta;
    if ((m = corpo.match(/^modoIntensivo \? \(contasAmpliado \? (\d+) : (\d+)\) : (\d+),$/))) out.push(Number(modo === 'normal' ? m[3] : modo === 'amp' ? m[1] : m[2]) - desconto);
    else if ((m = corpo.match(/^modoIntensivo \? (\d+) : (\d+),$/))) out.push(Number(modo === 'normal' ? m[2] : m[1]) - desconto);
    else if ((m = corpo.match(/^(\d+),$/))) out.push(Number(m[1]) - desconto);
  }
  return out;
}
const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);

describe('a coluna Vínc. (FIN-V2-COLUNAS-02; era "OC")', () => {
  const linha = tela.slice(tela.indexOf('<LinhaDaLista key={l.id}'), tela.indexOf('<MenuDaLinhaSobDemanda', tela.indexOf('<LinhaDaLista key={l.id}')));
  const celulaProduto = linha.slice(linha.indexOf('title={isParcelaFinanciamento ? `Parcela de financiamento'), linha.indexOf('title={fornNome || \'\'}'));
  const celulaVinc = linha.slice(linha.indexOf('data-testid="celula-oc"'), linha.indexOf('title={isParcelaFinanciamento ? `Parcela de financiamento'));
  it('a busca sabe achar: a célula do Produto e a dos vínculos foram recortadas da linha', () => {
    expect(celulaProduto).toContain('{descExibida || \'-\'}');
    expect(celulaProduto).toContain('Gerado a partir de lançamento zootécnico');   // o ícone do zootécnico (não é vínculo) fica
    expect(celulaVinc.length).toBeGreaterThan(200);
  });
  it('os vínculos NÃO estão no Produto: moram na coluna própria, pelo dono, uma vez só; o 🏦 saiu (o selo F diz)', () => {
    for (const x of ['icone-oc', 'marca-oc', 'lancamentosComOC', 'CelulaVinculos', '🏦']) expect(celulaProduto, x).not.toContain(x);
    expect(celulaVinc).toContain('<CelulaVinculos vinculos={vinculos} abrir={{');
    expect(celulaVinc).toContain('const vinculos = vinculosDaLinha({');
    expect(celulaVinc).toContain('O: oc && podeAbrirOC ? () => abrirOCFinanceiro(oc.operacaoId, oc.tipo) : undefined,');
    expect(tela.match(/<CelulaVinculos /g)?.length).toBe(1);
    expect(linha).not.toContain('🏦');
  });
  /* ⚠ CONTRATO MUDOU NO FIN-V2-DESEMPENHO-01b: as datas em dd/mm/aaaa (40→46 cada); a cadeia congelada passou a 0/28/74/120 */
  it('vem depois das congeladas e NÃO é sticky; a cadeia é 0/28/74/120', () => {
    expect(linha.indexOf('data-testid="celula-oc"')).toBeGreaterThan(linha.indexOf('<CelulaData iso={l.data_pagamento} coluna="pgto" />'));  /* FIN-V2-DESEMPENHO-01b: datas dd/mm/aaaa, 40→46 */
    expect(/<td className="[^"]*sticky[^"]*" data-testid="celula-oc"/.test(linha)).toBe(false);
    /* CONC-SUGESTOES-TABELA-01 — a caixinha e as datas congeladas são as peças (`CelulaCaixinha`, `CelulaData` com a cadeia em `ESQUERDA_DA_DATA`) */
    expect(linha).toContain('<CelulaCaixinha ');
    for (const c of ['comp', 'venc', 'pgto']) expect(linha, c).toContain(`coluna="${c}"`);
    expect(peca).toContain('sticky left-0 z-10 bg-background');
    expect(peca).toContain("{ comp: 'left-[28px]', venc: 'left-[74px]', pgto: 'left-[120px]' }");
    for (const velho of ['left-[42px]', 'left-[82px]', 'left-[122px]']) expect(tela + peca, velho).not.toContain(velho);
    expect(tela.match(/sticky left-\[(28|74|120)px\]/g)?.length).toBe(3);   // os três `th` congelados
    expect((tela + peca).match(/left-\[(68|108)px\]/g)).toBeNull();
    expect(larguras('normal').slice(0, 4)).toEqual([28, 46, 46, 46]);
    expect(tela).toContain('>Vínc.<SortIndicator field="vinc" /></ThDaLista>');   // FIN-ORDENAR-TODAS-01: ordena
  });
});

describe('as larguras (FIN-V2-COLUNAS-02)', () => {
  /* ⚠ CONTRATO MUDOU NO FIN-V2-DESEMPENHO-01b (FIN-V2-SEM-CORTE-01): datas dd/mm/aaaa 46, Valor 94 (o maior valor pede 93); Produto,
     Fornecedor e Classificação devolveram 14px — a soma fica em 916, dentro dos 919 medidos */
  /* ⚠ CONTRATO MUDOU NO DOC-ANEXO-E-IMPORT-01 F2 (mock D1, Gabriel 05/11): a coluna "Anexo" 14→36; os 22px saem de Produto (−8), Fornecedor
     (−7) e Classificação (−7) — as três que cortam com o `title`; a soma segue 916 (e 1.088 no Ampliado) */
  /* ⚠ CONTRATO MUDOU NO FIN-PRONTO-PAGAR-01 PR B (Gabriel 24/11 09:01): a coluna FORMA (52px, ponto + sigla) entre Doc. e Status; os 52px
     saem de Produto (−18), Fornecedor (−17) e Classificação (−17) — as três que cortam com o `title`; a soma segue 916 (e 1.088 no Ampliado) */
  /* FIN-PRONTO-PAGAR-02 (Gabriel 08:27): Forma 52→40; os 12px vão para Produto +6 e Fornecedor +6 (a soma não muda) */
  /* ⚠ CONTRATO MUDOU NO FIN-LISTA-CONTA-01 (opção A, Gabriel 02/12 10:06): a coluna CONTA (56) entre Doc. e Forma; os 56px saem de Produto
     (−19), Fornecedor (−19) e Classificação (−18) — as três que cortam com o `title`; a soma segue 916 (e 1.088 no Ampliado sem as contas;
     com as contas ligadas a Conta não aparece, a mesma informação já está em C. Origem / C. Destino) */
  /* ⚠ CONTRATO MUDOU NO LANC-CONTA-COLUNA-01 (mock aprovado 05/12, D1): a Conta 56→100 ("A → B" na transferência); os 44px saem de Produto
     (−15), Fornecedor (−15) e Classificação (−14) — a soma segue 916 e 1.088 */
  it('normal: datas 46 · Vínc 36 · Produto 69 · Fornecedor 65 · Classificação 64 · Faz 30 · Safra 50 · Valor 94 · Anexo 36 · Doc 78 · Conta 100 · Forma 40 · Status 60 = 916', () => {
    const n = larguras('normal');
    expect(n).toEqual([28, 46, 46, 46, 36, 69, 65, 64, 30, 50, 94, 36, 78, 100, 40, 60, 28]);
    expect(soma(n)).toBe(916);
  });
  it('Ampliado com e sem as contas: a mesma soma (1.088); desligadas, os 184px vão para Produto, Fornecedor e Classificação', () => {
    const a = larguras('amp'); const s = larguras('ampSem');
    expect(a).toEqual([28, 46, 46, 46, 36, 108, 86, 92, 30, 50, 92, 92, 94, 36, 78, 40, 60, 28]);
    expect(s).toEqual([28, 46, 46, 46, 36, 136, 113, 121, 30, 50, 94, 36, 78, 100, 40, 60, 28]);
    expect(soma(a)).toBe(1088); expect(soma(s)).toBe(1088);
    expect((s[5] - a[5]) + (s[6] - a[6]) + (s[7] - a[7])).toBe(92 + 92 - 100);
    expect(tela).toContain('<td colSpan={(modoIntensivo && contasAmpliado ? 18 : 17) + (comLivro ? 1 : 0)}');
  });
  /* LIVRO CAIXA F1 (L1 = (a), Gabriel 25/11; mock livro-caixa-selo-lista-v2) — com produtor rural, a coluna LC (22px) logo depois do Valor;
     Produto −8, Fornecedor −7, Classificação −7: as somas NÃO mudam (916 e 1.088), nos três modos */
  it('com produtor rural: a LC (22) depois do Valor e as mesmas somas', () => {
    expect(larguras('normal', true)).toEqual([28, 46, 46, 46, 36, 61, 58, 57, 30, 50, 94, 22, 36, 78, 100, 40, 60, 28]);
    expect(larguras('amp', true)).toEqual([28, 46, 46, 46, 36, 100, 79, 85, 30, 50, 92, 92, 94, 22, 36, 78, 40, 60, 28]);
    expect(larguras('ampSem', true)).toEqual([28, 46, 46, 46, 36, 128, 106, 114, 30, 50, 94, 22, 36, 78, 100, 40, 60, 28]);
    expect(soma(larguras('normal', true))).toBe(916);
    expect(soma(larguras('amp', true))).toBe(1088); expect(soma(larguras('ampSem', true))).toBe(1088);
  });
  it('as contas do Ampliado obedecem ao chip, no colgroup, no cabeçalho e na linha', () => {
    expect(colgroup.match(/\.\.\.\(modoIntensivo && contasAmpliado \? \[92\] : \[\]\),/g)?.length).toBe(2);
    expect(tela.match(/\{modoIntensivo && contasAmpliado && \(/g)?.length).toBe(4);
    expect(tela).not.toMatch(/\{modoIntensivo && \(\s*<t[hd]/);
  });
});

describe('as fontes — exceção ao piso só nesta lista, por classe da tabela (o dono do status não muda)', () => {
  it('Status a 8px e a Classificação a 8,5px no index.css; as células levam a classe', () => {
    expect(css).toMatch(/\.table-financeiro td\.celula-status,\s*\.table-financeiro td\.celula-status \* \{\s*font-size: 8px !important;/);
    expect(css).toMatch(/\.table-financeiro td\.celula-classe,\s*\.table-financeiro td\.celula-classe \* \{\s*font-size: 8\.5px !important;/);
    /* LANC-CONTA-COLUNA-01: a célula leva a classe sempre; o `truncate` só sem o selo da divisão (com ele, corta só o texto de dentro) */
    expect(tela.match(/<td className=\{cn\('celula-classe px-1 /g)?.length).toBe(1);   // FIN-V2-COLUNAS-02: uma coluna, a Classificação
    expect(tela).toContain("dividida ? 'overflow-hidden whitespace-nowrap' : 'truncate')} data-testid=\"celula-classificacao\"");
    expect(peca).toContain("<td className={`celula-status px-0.5 py-1 text-center align-middle leading-tight${separador ? ' border-l border-[#c9d1dc]' : ''}`}");
    expect(tela).toContain('<CelulaStatus ');
    /* forma e cor continuam do dono */
    expect(peca).toContain('<span className={cn(STATUS_PILULA_BASE, st.stPilula)} data-status={st.stKey}>{st.stLabel}</span>');
  });
  it('o status legado que não cabe corta numa linha, com o rótulo no `title`', () => {
    expect(peca).toContain("<span className={cn('block truncate pr-0.5', st.stColor, st.stEstagio && 'font-semibold')} data-status={st.stKey}>{st.stLabel}</span>");
    /* PARC-LIVRES-01 passo 3 — o `title` do Status passou a levar também a ORIGEM (que saiu da coluna): o rótulo do legado continua nele */
    expect(tela).toContain("title={[stTitle ?? (stPilula || stEstagio ? null : stLabel), icone ? `origem: ${icone.significado}` : null].filter(Boolean).join(' · ') || undefined}");
  });
});

/* ── PARC-LIVRES-01 passo 3 — o clipe no lugar do marcador de origem, e a coluna Doc. pela função única ───────────────────── */
describe('passo 3 — clipe, Doc. e origem (lidos da fonte da lista)', () => {
  it('a coluna do CLIPE ("Anexo", 36px desde o DOC-ANEXO-E-IMPORT-01 F2), ENTRE VALOR E DOC. (item 6), no cabeçalho, na linha e no colgroup — também no Ampliado', () => {
    const linha = tela.slice(tela.indexOf('<LinhaDaLista key={l.id}'), tela.indexOf('<MenuDaLinhaSobDemanda', tela.indexOf('<LinhaDaLista key={l.id}')));
    const ordem = (trecho: string, ...marcas: string[]) => marcas.map(m => trecho.indexOf(m));
    /* CONC-SUGESTOES-TABELA-01 — Valor e Doc. são as peças `CelulaValor` / `CelulaDoc` */
    const [valor, clipe, docu] = ordem(linha, '<CelulaValor ', 'data-testid="celula-clipe"', '<CelulaDoc ');
    expect(valor).toBeGreaterThan(-1);
    expect(clipe).toBeGreaterThan(valor);
    expect(docu).toBeGreaterThan(clipe);
    expect(linha.slice(clipe, docu).match(/<td|<Celula/g)).toBeNull();          // nada entre o clipe e o Doc.
    /* LIVRO CAIXA F1: entre o Valor e o clipe, só a LC (a `CelulaDoLivro`, só com produtor rural) */
    expect(linha.slice(valor, clipe).match(/<td|<Celula/g)).toEqual(['<Celula', '<Celula', '<td']);    // o Valor, a LC e o `<td` do clipe
    expect(linha.slice(valor, clipe)).toContain('{comLivro && <CelulaDoLivro ');
    expect(/<td className="[^"]*sticky[^"]*" data-testid="celula-clipe"/.test(linha)).toBe(false);
    const [thValor, thClipe, thDoc] = ordem(tela, "toggleSort('valor')}", '>Anexo<SortIndicator field="anexo" /></ThDaLista>', "toggleSort('doc')}");
    expect(thClipe).toBeGreaterThan(thValor);
    expect(thDoc).toBeGreaterThan(thClipe);
    for (const modo of ['normal', 'amp', 'ampSem'] as const) {
      const n = larguras(modo);
      /* FIN-LISTA-CONTA-01: a Conta (56) entre Doc. e Forma, fora do Ampliado com as contas */
      expect(n.slice(-6)).toEqual(modo === 'amp' ? [94, 36, 78, 40, 60, 28] : [36, 78, 100, 40, 60, 28]);  /* FIN-PRONTO-PAGAR-02: Forma 52→40 · LANC-CONTA-COLUNA-01: Conta 100 */               // Valor 94, Anexo 36 (DOC-ANEXO F2), Doc 78, Status 60
      expect(n[1]).toBe(46);
    }
  });
  /* DOC-ANEXO-E-IMPORT-01 F2 — o clipe ABRE (o `ClipeDaLinha`); o número sai das linhas da aba (`quantasLinhasDoClipe`) e o `title`, do resumo */
  it('o clipe acende por `doc.clipe`, com o que tem no `title`, e é o `ClipeDaLinha` (abre sem o modal)', () => {
    expect(tela).toContain('separador ordenar={() => toggleSort(\'anexo\')} title="Documentos anexados: clique no clipe para abrir">Anexo<SortIndicator field="anexo" /></ThDaLista>');
    expect(tela).not.toContain('aria-label="Origem"');
    /* FIN-PRONTO-PAGAR-02: + o documento que falta (clipe âmbar) e o "Anexar" que abre a aba Documentos */
    expect(tela).toContain('qtd={doc.clipe ? Math.max(1, quantasLinhasDoClipe(documentosPorLancamento?.get(l.id))) : 0} resumo={doc.resumo}');
    expect(tela).toContain("falta={faltaDoDocumentoDaLinha(l)} onAnexar={() => { setAbaDoLancamento('documentos'); openEdit(l); }}");
    /* PAGAR-O-QUE-FALTA-01 D3: + a linha "Para pagar" pelo MESMO código da bolinha */
    expect(tela).toContain("codigoPronto={codigoProntoDaLinha(l)} semNfMotivo={semNfDaLinha(l)} onResolver={(aba) => { setAbaDoLancamento(aba); openEdit(l); }} />");
    expect(tela).toContain('<CelulaStatus separador title=');
  });
  it('a coluna Doc. escreve o texto do DONO (`docDaLinha`), nunca o número cru; a legenda dos ícones saiu', () => {
    expect(tela).toContain('const doc = docDaLinha(lancamentoParaDoc(l), documentosPorLancamento?.get(l.id));');
    expect(tela).toContain('<CelulaDoc rotulo={doc.rotulo} titulo={doc.titulo} />');
    expect(peca).toContain("{rotulo || '-'}</td>");
    expect(tela).not.toContain('{formatNF(l)}</td>');
    expect(tela).not.toContain('LEGENDA_ICONES');
  });
  it('PARC-CONTRATO-01 item 4 — o `title` da célula Doc. é o do DONO (`doc.titulo`: no genérico, "Documento N"), nunca montado na tela', () => {
    expect(tela).toContain('<CelulaDoc rotulo={doc.rotulo} titulo={doc.titulo} />');
    expect(peca).toContain('title={titulo || undefined}>{rotulo ||');
    expect(tela).not.toContain('· nota da compra`');
  });
  it('item 4 — a CPR (e por ela o PDF e o Excel) escreve o Doc pelo MESMO dono, não pelo `documento_formatado` da view', () => {
    const cpr = readFileSync(resolve(__dirname, 'ContasPagarReceberTab.tsx'), 'utf8');
    expect(cpr).toContain('doc: (l) => docDaLinha({ tipo_documento: l.tipo_documento, numero_documento: l.numero_documento }, null).rotulo,');
    /* P152: a linha passa também os documentos dela (o "NF nnnn" da coluna NF) — o MESMO dono */
    expect(cpr).toContain('const docDaLinhaCpr = docDaLinha({ tipo_documento: l.tipo_documento, numero_documento: l.numero_documento }, documentosPorLancamento?.get(l.id));');
    expect(cpr).toContain('const doc = docDaLinhaCpr.rotulo;');
    expect(cpr).not.toContain('l.documento_formatado');
  });
  it('a origem não sumiu: está no `title` do Status, e o clique no Status abre o minimodal do vínculo', () => {
    expect(tela).toContain('icone ? `origem: ${icone.significado}` : null');
    expect(tela).toContain('<button type="button" className="block w-full cursor-pointer" aria-label={`${stLabel} · origem: ${icone.significado}`}>{rotulo}</button>');
    expect(tela).toContain('if (!icone) return rotulo;');
  });
  it('passo 5 — parcela de parcelamento: o nome corta e o "i/N" do CONTRATO fica numa parte que não corta; a tela não monta o texto', () => {
    expect(tela).toContain('const np = nomeEParcela(descExibida, parcelasDosLancamentos?.get(l.id));');
    expect(tela).toContain('<span className="shrink-0 whitespace-nowrap tabular-nums" data-testid="parcela-i-n">{np.parcela}</span>');
    expect(tela).toContain('<span className="min-w-0 truncate pr-0.5">');
    /* nenhuma descrição de parcela montada na tela: nem "Parcela ${", nem "/${" colado a um total */
    expect(tela).not.toMatch(/Parcela \$\{/);
    /* a busca sabe achar: o padrão proibido existe no painel legado de compra */
    expect(readFileSync(resolve(__dirname, '../CompraFinanceiroPanel.tsx'), 'utf8')).toMatch(/Parcela \$\{/);
  });
});
