/**
 * NF-CARTAO-SUGERE-01 (Gabriel 30/11, mock v1 aprovado) — a CONTA SUGERIDA de um lançamento que nasce de uma nota. PURA. O sistema explica,
 * o operador decide: nada é gravado sem o Criar; trocar a conta tira a marca "sugerido".
 * CARTÃO (a nota paga com tPag 03 — crédito): os cartões ativos do cliente, nesta ordem de critérios:
 *   (a) a BANDEIRA da nota (`card/tBand`) × a do cartão (o campo do cadastro; vazio = lida do NOME, D1) — "não confere" vai para o fim;
 *   (b) o MESMO FORNECEDOR nos últimos 12 meses (quantas vezes pago nesse cartão; o mais recente desempata);
 *   (c) o TITULAR da nota (CPF/CNPJ do destinatário = `titular_documento` do cartão) — se ele tem UM cartão só, é esse;
 *   (d) a ATIVIDADE da classificação (quantas compras dessa atividade cada cartão levou em 12 meses).
 *   Empate em tudo = nada pré-preenchido (a lista vem ORDENADA).
 * OUTRAS FORMAS (boleto, PIX, transferência…): só o histórico CLARO do fornecedor (≥ 3 pagamentos e ≥ 80% numa conta).
 */
export type Bandeira = 'visa' | 'mastercard' | 'amex' | 'elo' | 'hipercard' | 'diners' | 'cabal' | 'sorocred' | 'aura';
/** `card/tBand` do leiaute da NF-e → a bandeira (99 "outros" e o vazio = sem bandeira). */
export const BANDEIRA_DO_TBAND: Readonly<Record<string, Bandeira>> = {
  '01': 'visa', '02': 'mastercard', '03': 'amex', '04': 'sorocred', '05': 'diners', '06': 'elo', '07': 'hipercard', '08': 'aura', '09': 'cabal',
};
export const ROTULO_DA_BANDEIRA: Readonly<Record<Bandeira, string>> = {
  visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', elo: 'Elo', hipercard: 'Hipercard', diners: 'Diners', cabal: 'Cabal',
  sorocred: 'Sorocred', aura: 'Aura',
};
const PELO_NOME: [RegExp, Bandeira][] = [[/\bvisa\b/i, 'visa'], [/\bmaster(card)?\b/i, 'mastercard'], [/\bamex\b|american express/i, 'amex'],
  [/\belo\b/i, 'elo'], [/\bhipercard\b/i, 'hipercard'], [/\bdiners\b/i, 'diners'], [/\bcabal\b/i, 'cabal'], [/\bsorocred\b/i, 'sorocred'], [/\baura\b/i, 'aura']];
const ehBandeira = (x: string): x is Bandeira => Object.values(BANDEIRA_DO_TBAND).some((b) => b === x);

export interface ContaParaSugerir {
  id: string; nome_conta: string; nome_exibicao: string | null; tipo_conta: string | null; ativa?: boolean | null;
  bandeira?: string | null; titular_documento?: string | null;
}
/** A bandeira do cartão: a do cadastro; vazia, a do NOME ("Ourocard Visa") com `pelo: 'nome'`; nenhuma = null. */
export function bandeiraDaConta(c: ContaParaSugerir): { bandeira: Bandeira; pelo: 'cadastro' | 'nome' } | null {
  const cad = (c.bandeira ?? '').trim().toLowerCase();
  if (cad && ehBandeira(cad)) return { bandeira: cad, pelo: 'cadastro' };
  const nome = `${c.nome_exibicao ?? ''} ${c.nome_conta}`;
  const achada = PELO_NOME.find(([re]) => re.test(nome));
  return achada ? { bandeira: achada[1], pelo: 'nome' } : null;
}

export interface NotaParaSugerir {
  forma: string;                       // a forma do sistema ('Cartão de crédito', 'Boleto', …; '' = desconhecida)
  bandeiras: string[];                 // os tBand da nota (crus)
  destinatarioDocumento: string | null;
  favorecidoId: string | null;
  escopo: string | null;               // a atividade da classificação proposta (escopo_negocio)
}
/** NF-CARTAO-SUGERE-02 — uma das últimas compras do fornecedor (e dos cadastros irmãos), para o ⓘ dos chips */
export interface UltimaCompra { id: string; data: string; contaId: string | null; valor: number; status: string; nf: string | null; loja: string | null }
export interface HistoricoDeContas {
  fornecedor: { contaId: string; n: number; ultimo: string }[];
  atividade: { contaId: string; escopo: string; n: number }[];
  /** NF-CARTAO-SUGERE-02 (lote 119550) — a janela usada no `fornecedor` (12; vazia → 24) e as 10 últimas compras; o banco antigo não manda */
  meses?: number;
  ultimas?: UltimaCompra[];
  /** SUGESTAO-CNPJ-FAZENDA-01 (Gabriel 04/12: D1–D4 sim; mock aprovado 15:42) — o 1º DEGRAU: as mesmas contagens do `fornecedor` só na FAZENDA da nota (a da IE do
   *  destinatário), na mesma janela. Ausente = o banco ainda não manda (lote a escrever): só o degrau do fornecedor, como hoje. */
  fazenda?: { nome: string; contas: { contaId: string; n: number; ultimo: string }[] };
}
export type Confere = 'sim' | 'nao' | 'sem';
export interface LinhaDaSugestao {
  contaId: string; nome: string;
  bandeira: { confere: Confere; texto: string };
  fornecedor: { n: number; ultimo: string | null };
  titular: Confere;
  atividade: { n: number; total: number };
}
export interface Sugestao {
  /** o vencedor (pré-preenche com "sugerido"); null = empate ou nada claro (a lista vem ordenada) */
  contaId: string | null;
  /** por que (ícones): só os critérios que pesaram a favor do vencedor */
  motivos: ('bandeira' | 'fazenda' | 'fornecedor' | 'titular' | 'unico-do-titular' | 'atividade')[];
  /** SUGESTAO-CNPJ-FAZENDA-01 — o porquê curto do selo ("27× nesta fazenda" / "45× com este fornecedor"); ausente = o selo de sempre */
  porque?: string;
  /** as linhas da tabela do ⓘ, na ordem do ranking */
  linhas: LinhaDaSugestao[];
  /** a ordem para a lista do seletor */
  ordem: string[];
}

const NADA: Sugestao = { contaId: null, motivos: [], linhas: [], ordem: [] };
const nomeDe = (c: ContaParaSugerir) => c.nome_exibicao || c.nome_conta;
const docs = (x: string | null | undefined) => (x ?? '').replace(/\D/g, '');

/** SUGESTAO-CNPJ-FAZENDA-01 — a conta mais usada de um degrau, se for CLARA (≥ `minimoClaro` e ≥ `fatiaClara` do degrau); senão null */
function degrauClaro(fs: { contaId: string; n: number; ultimo: string }[], regra: { minimoClaro: number; fatiaClara: number }) {
  const total = fs.reduce((a, f) => a + f.n, 0);
  const top = [...fs].sort((a, b) => b.n - a.n || b.ultimo.localeCompare(a.ultimo))[0];
  return top && total >= regra.minimoClaro && top.n / total >= regra.fatiaClara ? top : null;
}

export function sugerirContaDaNota(nota: NotaParaSugerir, contas: readonly ContaParaSugerir[], hist: HistoricoDeContas | null,
  regra: { minimoClaro: number; fatiaClara: number } = { minimoClaro: 3, fatiaClara: 0.8 }): Sugestao {
  const ativas = contas.filter((c) => c.ativa !== false);
  const porFornecedor = new Map((hist?.fornecedor ?? []).map((f) => [f.contaId, f]));
  if (nota.forma !== 'Cartão de crédito') {
    /* boleto/PIX/…: só o histórico CLARO, nas contas que não são cartão. SUGESTAO-CNPJ-FAZENDA-01 — os DEGRAUS: 1º o fornecedor NESTA FAZENDA
       (claro = a mesma regra), 2º o fornecedor em todas, 3º nada */
    const naoCartao = new Set(ativas.filter((c) => c.tipo_conta !== 'cartao').map((c) => c.id));
    const daFazenda = degrauClaro((hist?.fazenda?.contas ?? []).filter((f) => naoCartao.has(f.contaId)), regra);
    const cf = daFazenda && nota.forma ? ativas.find((x) => x.id === daFazenda.contaId) : undefined;
    if (cf && daFazenda) return { contaId: cf.id, motivos: ['fazenda'], ordem: [cf.id], porque: `${daFazenda.n}× nesta fazenda`,
      linhas: [{ contaId: cf.id, nome: nomeDe(cf), bandeira: { confere: 'sem', texto: '—' }, fornecedor: { n: daFazenda.n, ultimo: daFazenda.ultimo }, titular: 'sem', atividade: { n: 0, total: 0 } }] };
    const fs = (hist?.fornecedor ?? []).filter((f) => naoCartao.has(f.contaId));
    const total = fs.reduce((a, f) => a + f.n, 0);
    const top = [...fs].sort((a, b) => b.n - a.n || b.ultimo.localeCompare(a.ultimo))[0];
    if (!nota.forma || !top || total < regra.minimoClaro || top.n / total < regra.fatiaClara) return NADA;
    const c = ativas.find((x) => x.id === top.contaId);
    return c ? { contaId: c.id, motivos: ['fornecedor'], ordem: [c.id], porque: `${top.n}× com este fornecedor`,
      linhas: [{ contaId: c.id, nome: nomeDe(c), bandeira: { confere: 'sem', texto: '—' }, fornecedor: { n: top.n, ultimo: top.ultimo }, titular: 'sem', atividade: { n: 0, total: 0 } }] } : NADA;
  }
  const cartoes = ativas.filter((c) => c.tipo_conta === 'cartao');
  if (!cartoes.length) return NADA;
  const bandNota = [...new Set(nota.bandeiras.map((t) => BANDEIRA_DO_TBAND[t]).filter((b): b is Bandeira => !!b))];
  const dest = docs(nota.destinatarioDocumento);
  const doTitular = dest ? cartoes.filter((c) => docs(c.titular_documento) === dest) : [];
  const ativ = (hist?.atividade ?? []).filter((a) => nota.escopo && a.escopo === nota.escopo);
  const totalAtiv = ativ.filter((a) => cartoes.some((c) => c.id === a.contaId)).reduce((s, a) => s + a.n, 0);
  const linhas: (LinhaDaSugestao & { chave: number[] })[] = cartoes.map((c) => {
    const bc = bandeiraDaConta(c);
    const b: Confere = !bandNota.length || !bc ? 'sem' : bandNota.includes(bc.bandeira) ? 'sim' : 'nao';
    const f = porFornecedor.get(c.id);
    const t: Confere = !dest || !c.titular_documento ? 'sem' : docs(c.titular_documento) === dest ? 'sim' : 'nao';
    const a = ativ.find((x) => x.contaId === c.id)?.n ?? 0;
    return { contaId: c.id, nome: nomeDe(c),
      bandeira: { confere: b, texto: bc ? `${ROTULO_DA_BANDEIRA[bc.bandeira]}${bc.pelo === 'nome' ? ' (pelo nome)' : ''}` : '—' },
      fornecedor: { n: f?.n ?? 0, ultimo: f?.ultimo ?? null }, titular: t, atividade: { n: a, total: totalAtiv },
      /* a chave do ranking, na ordem dos critérios: bandeira (sim 2 · sem 1 · não 0), fornecedor, último, titular, atividade */
      chave: [b === 'sim' ? 2 : b === 'sem' ? 1 : 0, f?.n ?? 0, f ? Number(f.ultimo.replace(/\D/g, '')) : 0, t === 'sim' ? 1 : 0, a] };
  });
  const cmp = (x: number[], y: number[]) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };
  linhas.sort((x, y) => cmp(x.chave, y.chave) || x.nome.localeCompare(y.nome, 'pt-BR'));
  const ordem = linhas.map((l) => l.contaId);
  const limpas = linhas.map(({ chave: _c, ...l }) => l);
  /* (c) o titular com UM cartão só: é esse — salvo se a bandeira da nota diz que não */
  if (doTitular.length === 1) {
    const l = limpas.find((x) => x.contaId === doTitular[0].id);
    if (l && l.bandeira.confere !== 'nao') {
      const m: Sugestao['motivos'] = ['unico-do-titular'];
      if (l.bandeira.confere === 'sim') m.push('bandeira');
      return { contaId: l.contaId, motivos: m, linhas: limpas, ordem };
    }
  }
  const [p, s] = linhas;
  if (!p || (s && cmp(p.chave, s.chave) === 0)) return { contaId: null, motivos: [], linhas: limpas, ordem };
  /* um vencedor sem NENHUM sinal a favor (tudo "sem") não é sugestão */
  const motivos: Sugestao['motivos'] = [];
  if (p.bandeira.confere === 'sim') motivos.push('bandeira');
  if (p.fornecedor.n > 0) motivos.push('fornecedor');
  if (p.titular === 'sim') motivos.push('titular');
  if (p.atividade.n > 0) motivos.push('atividade');
  return { contaId: motivos.length ? p.contaId : null, motivos, linhas: limpas, ordem };
}
