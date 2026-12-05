/**
 * OF-TERMO-01 — o TERMO DE AUTORIZAÇÃO do Open Finance (TecnoSpeed): a regra ÚNICA do texto, usada pela borda pública (`of-termo`: página e PDF)
 * e pela tela (o passo "Termo" e a página do celular). Puro (sem Deno, sem React): provado no vitest.
 *   · preencherTermo — o texto da versão vigente (`openfinance_termo_tecnospeed_versoes`, com {{campos}}) preenchido com o cadastro
 *   · blocosDoTermo — o markdown simples do doc em blocos (título, parágrafo, item, tabela; **negrito**), para a página e o PDF desenharem igual
 *   · ipParcial — o endereço de rede SEM o último pedaço (evidência sem identificar a máquina inteira)
 *   · linhasDasEvidencias — a página de evidências do PDF
 * ⚠ O CPF/CNPJ do titular vai MASCARADO no texto (a página abre por link); a evidência guarda só o final 4 do CPF digitado.
 */

export interface ContaDoTermo { nome?: string | null; banco?: string | null; agencia?: string | null; conta?: string | null; tipo?: string | null }
export interface DadosDoTermo {
  titular_nome: string;
  titular_documento_mascarado: string;
  titular_endereco: string;
  /** PJ: { nome, cnpj, representante, cargo } */
  representado?: { nome?: string | null; cnpj?: string | null; representante?: string | null; cargo?: string | null } | null;
  assinante_nome: string;
  contas: readonly ContaDoTermo[];
}

const TIPO_DA_CONTA: Readonly<Record<string, string>> = { cc: 'Conta corrente', poupanca: 'Poupança', inv: 'Investimento', cartao: 'Cartão', caixa: 'Caixa' };

/** a tabela do item 6 (as contas marcadas no termo), em markdown */
export function contasTabela(contas: readonly ContaDoTermo[], titular: string): string {
  const cel = (v: string | null | undefined) => (v ?? '').replace(/\|/g, '/').trim() || '—';
  const linhas = contas.map(c => `| ${cel(c.banco)} | ${cel(c.agencia)} | ${cel(c.conta)} | ${cel(TIPO_DA_CONTA[c.tipo ?? ''] ?? c.tipo)} | ${cel(titular)} |`);
  return ['| Banco | Agência | Conta / final do cartão | Tipo | Titular (CPF/CNPJ) |', '|---|---|---|---|---|', ...linhas].join('\n');
}

/** o texto da versão vigente com os {{campos}} preenchidos pelo cadastro (campo que o texto não tem = ignorado; campo sem valor = "—") */
export function preencherTermo(texto: string, d: DadosDoTermo): string {
  const pj = !!d.representado;
  const titular = `${d.titular_nome} (${d.titular_documento_mascarado})`;
  const valores: Readonly<Record<string, string>> = {
    cliente_nome: d.titular_nome,
    cliente_documento: d.titular_documento_mascarado,
    cliente_endereco: d.titular_endereco || '—',
    representante: pj ? [d.representado?.representante, d.representado?.cargo].filter(Boolean).join(', ') || '—' : 'não se aplica (pessoa física)',
    contas_tabela: contasTabela(d.contas, titular),
    assinante_nome: d.assinante_nome,
    assinante_documento: pj ? 'CPF do representante, conferido no aceite' : d.titular_documento_mascarado,
  };
  /* o valor do cadastro nunca vira marcação: o "*" do CPF mascarado (***.982.247-**) sai escapado ("\\*") e os blocos o devolvem literal */
  const literal = (v: string) => v.replace(/\*/g, '\\*');
  return texto.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (_m, k: string) => {
    if (!Object.prototype.hasOwnProperty.call(valores, k)) return '—';
    return k === 'contas_tabela' ? valores[k].split('\n').map((l, i) => (i < 2 ? l : literal(l))).join('\n') : literal(valores[k]);
  });
}

export type Trecho = { texto: string; negrito: boolean };
export type Bloco =
  | { tipo: 'titulo'; nivel: 1 | 2; trechos: Trecho[] }
  | { tipo: 'paragrafo'; trechos: Trecho[]; italico: boolean }
  | { tipo: 'item'; trechos: Trecho[] }
  | { tipo: 'tabela'; cabecalho: string[]; linhas: string[][] };

/** **negrito** em trechos (o resto do markdown do doc não aparece no texto do termo) */
const semEscape = (t: string) => t.replace(/\\\*/g, '*');
export function trechosDe(linha: string): Trecho[] {
  /* o "**" escapado (\\*) não abre negrito */
  const partes = linha.split(/((?<!\\)\*\*(?:[^*\\]|\\\*)+?(?<!\\)\*\*)/g).filter(p => p !== '');
  return partes.map(p => (/^\*\*[\s\S]+\*\*$/.test(p) && !p.startsWith('\\') ? { texto: semEscape(p.slice(2, -2)), negrito: true } : { texto: semEscape(p), negrito: false }));
}

/** o markdown simples do doc em blocos: "# " / "## " título, "- " item, "| … |" tabela (a 2ª linha "|---|" separa), "*…*" parágrafo em itálico */
export function blocosDoTermo(md: string): Bloco[] {
  const blocos: Bloco[] = [];
  const linhas = md.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i].trim();
    if (!l) continue;
    if (l.startsWith('|')) {
      const celulas = (x: string) => x.trim().replace(/^\||\|$/g, '').split('|').map(c => semEscape(c.trim()));
      const cabecalho = celulas(l);
      const corpo: string[][] = [];
      let j = i + 1;
      if (j < linhas.length && /^\|?\s*-{2,}/.test(linhas[j].trim())) j++;
      while (j < linhas.length && linhas[j].trim().startsWith('|')) { corpo.push(celulas(linhas[j])); j++; }
      blocos.push({ tipo: 'tabela', cabecalho, linhas: corpo });
      i = j - 1;
      continue;
    }
    const h = /^(#{1,2})\s+(.*)$/.exec(l);
    if (h) { blocos.push({ tipo: 'titulo', nivel: h[1].length === 1 ? 1 : 2, trechos: trechosDe(h[2]) }); continue; }
    if (l.startsWith('- ')) { blocos.push({ tipo: 'item', trechos: trechosDe(l.slice(2)) }); continue; }
    const it = /^\*([^*].*[^*\\])\*$/.exec(l);
    if (it) { blocos.push({ tipo: 'paragrafo', trechos: [{ texto: semEscape(it[1]), negrito: false }], italico: true }); continue; }
    blocos.push({ tipo: 'paragrafo', trechos: trechosDe(l), italico: false });
  }
  return blocos;
}

/** o endereço de rede sem o último pedaço: IPv4 "187.10.20.33" → "187.10.20.0"; IPv6 → os 4 primeiros grupos + "::"; vazio/estranho = nulo */
export function ipParcial(cabecalho: string | null | undefined): string | null {
  const ip = (cabecalho ?? '').split(',')[0].trim();
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0`;
  if (/^[0-9a-f:]+$/i.test(ip) && ip.includes(':')) return `${ip.split(':').slice(0, 4).join(':')}::`;
  return null;
}

export interface Evidencias {
  protocolo: string; versao: number; texto_md5: string; canal: string; email_destino?: string | null;
  criado_em: string; enviado_em?: string | null; aberto_em?: string | null; aberturas: number; assinado_em: string;
  nome_digitado: string; nome_confere: boolean | null; cpf_final4: string; ip_parcial?: string | null; user_agent?: string | null; assinante_nome: string;
}

/** data e hora de Brasília, dd/mm/aaaa hh:mm:ss (a evidência nunca usa o fuso do servidor) */
export function dataHoraBrasilia(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const f = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return `${f.format(d).replace(',', '')} (Brasília)`;
}

const CANAL: Readonly<Record<string, string>> = { presencial: 'presencial, no sistema (logado)', link: 'link enviado ao titular', email: 'link enviado por e-mail' };

/** a página de evidências do PDF: rótulo → valor (a ordem é a do item 7 do termo) */
export function linhasDasEvidencias(e: Evidencias): Array<[string, string]> {
  return [
    ['Protocolo', e.protocolo],
    ['Versão do termo', `${e.versao} · impressão digital do texto (MD5) ${e.texto_md5}`],
    ['Canal', CANAL[e.canal] ?? e.canal],
    ['E-mail para onde o link foi enviado', e.email_destino || '— (não enviado por e-mail)'],
    ['Termo preparado em', dataHoraBrasilia(e.criado_em)],
    ['Enviado em', dataHoraBrasilia(e.enviado_em)],
    ['Aberto em', e.aberto_em ? `${dataHoraBrasilia(e.aberto_em)} · ${e.aberturas} abertura(s)` : '—'],
    ['Aceito em', dataHoraBrasilia(e.assinado_em)],
    ['Quem assina (cadastro)', e.assinante_nome],
    ['Nome informado no aceite', `${e.nome_digitado}${e.nome_confere === false ? ' (diferente do cadastro)' : e.nome_confere ? ' (confere com o cadastro)' : ''}`],
    ['CPF informado no aceite', `final ${e.cpf_final4} (conferido com o cadastro)`],
    ['Endereço de rede (parcial)', e.ip_parcial || '—'],
    ['Aparelho / navegador', e.user_agent || '—'],
  ];
}

/** o nome do arquivo do PDF no armazenamento (sem dado pessoal) */
export const caminhoDoPdf = (clienteId: string, assinaturaId: string): string => `openfinance/termos/${clienteId}/${assinaturaId}.pdf`;
