/**
 * LIVRO-CAIXA-ONDA2 · I1b — o RELATÓRIO do livro caixa do Farm Plus no formato do gerador de relatórios (XML "PreviewSerializer",
 * .prnx). NÃO é o .txt oficial do LCDPR: não traz CPF/CNPJ do participante, conta, NIRF/CAEPF nem código do imóvel — o participante
 * vem pelo NOME inteiro. Função pura sobre o TEXTO do XML: nada grava, nada executa do arquivo (é dado de terceiro).
 * A REGRA DA LEITURA (Chat 13/11 08:50):
 *  - só as páginas (<PageN>); a cópia de "exportação contínua" do fim do arquivo fica de fora;
 *  - cada célula é um Label com valor TIPADO (TextValue: data ISO, decimal com ponto) e retângulo "x,y,largura,altura";
 *  - as colunas saem do CABEÇALHO de cada página (Fazenda · Data · Participante · Doc. · Nro. doc. · R$ entrada · R$ saída ·
 *    Histórico · Saldo R$): a célula vai para a coluna cujo começo OU fim (os números são alinhados à direita) está mais perto;
 *  - linha = mesmo y; a linha com a DATA abre um lançamento; a célula que só aponta para o repositório (Container → SharedBricks:
 *    o nº do documento que atravessa a quebra de página) é lida pela referência; o resto dela no topo da página seguinte é ignorado;
 *  - o SALDO corrido (um só, do arquivo inteiro) confere cada linha: saldo anterior + entrada − saída; o que não fecha vira aviso.
 */
import type { TipoDocLcdpr } from './lerLcdpr';

export interface LinhaDoRelatorio {
  /** posição no arquivo (1, 2, 3…), na ordem das páginas */
  linha: number; pagina: number;
  fazenda: string; data: string; participanteNome: string; tipoDoc: TipoDocLcdpr | null; numDoc: string;
  entradaCent: number; saidaCent: number; saldoCent: number | null; hist: string;
}
export interface AvisoDoRelatorio { pagina: number | null; linha: number | null; texto: string }
export interface FazendaDoRelatorio { nome: string; participacao: number | null }
export interface RelatorioLido {
  produtor: string | null; dtIni: string | null; dtFin: string | null; fazendas: FazendaDoRelatorio[];
  linhas: LinhaDoRelatorio[]; paginas: number; avisos: AvisoDoRelatorio[];
}

type Coluna = 'fazenda' | 'data' | 'participante' | 'tipo' | 'numDoc' | 'entrada' | 'saida' | 'hist' | 'saldo';
const ROTULOS: Record<string, Coluna> = {
  Fazenda: 'fazenda', Data: 'data', Participante: 'participante', 'Doc.': 'tipo', 'Nro. doc.': 'numDoc',
  'R$ entrada': 'entrada', 'R$ saída': 'saida', 'Histórico': 'hist', 'Saldo R$': 'saldo',
};
const TOLERANCIA_Y = 1;
const TIPO_DOC: Record<string, TipoDocLcdpr> = { '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6 };

interface Celula { x: number; y: number; w: number; tipo: string | null; valor: string | null; texto: string; ref: string | null }

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
/** Atributo XML → texto (entidades nomeadas e numéricas). */
export function textoDoAtributo(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-z]+);/g, (m, e: string) => {
    if (e.startsWith('#x')) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(parseInt(e.slice(1), 10));
    return ENTIDADES[e] ?? m;
  });
}
function atributos(tag: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of tag.matchAll(/([A-Za-z_][\w.-]*)="([^"]*)"/g)) out.set(m[1], textoDoAtributo(m[2]));
  return out;
}

/** "156.0800" / "-1326211.5700" (decimal do XML, ponto) → centavos inteiros, sem passar por número de ponto flutuante. */
export function centavosDoDecimal(s: string): number | null {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s.trim());
  if (!m) return null;
  const dec = (m[3] ?? '').padEnd(2, '0');
  if (/[1-9]/.test(dec.slice(2))) return null; /* mais de 2 casas com valor = fora do esperado */
  const v = Number(m[2]) * 100 + Number(dec.slice(0, 2));
  return m[1] === '-' ? -v : v;
}

function celulasDaPagina(corpo: string, repositorio: ReadonlyMap<string, Map<string, string>>): Celula[] {
  const out: Celula[] = [];
  for (const m of corpo.matchAll(/<Item\d+\s[^>]*BrickType="(Label|Container)"[^>]*\/?>/g)) {
    const a = atributos(m[0]);
    const r = (a.get('Rect') ?? '').split(',').map(Number);
    if (r.length < 4 || r.some(n => !Number.isFinite(n))) continue;
    const ref = m[1] === 'Container' ? a.get('Brick') ?? null : null;
    const fonte = ref != null ? repositorio.get(ref) : a;
    if (fonte == null) continue;
    out.push({ x: r[0], y: r[1], w: r[2], tipo: fonte.get('TextValue_type') ?? null, valor: fonte.get('TextValue') ?? null,
      texto: fonte.get('Text') ?? fonte.get('TextValue') ?? '', ref });
  }
  return out;
}

interface Cabecalho { coluna: Coluna; x: number; fim: number; y: number }

function colunaDa(c: Celula, cab: readonly Cabecalho[]): Coluna {
  let melhor = cab[0]; let dist = Infinity;
  for (const h of cab) {
    const d = Math.min(Math.abs(c.x - h.x), Math.abs(c.x + c.w - h.fim));
    if (d < dist) { dist = d; melhor = h; }
  }
  return melhor.coluna;
}

function cabecalhoDoRelatorio(celulas: readonly Celula[], out: RelatorioLido) {
  for (const c of celulas) {
    const t = (c.valor ?? c.texto).trim();
    let m = /^Produtor\s*:\s*(.+)$/.exec(t);
    if (m && out.produtor == null) out.produtor = m[1].trim();
    m = /^Período\s*:\s*(\d{2})\/(\d{2})\/(\d{4})\s*a\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(t);
    if (m && out.dtIni == null) { out.dtIni = `${m[3]}-${m[2]}-${m[1]}`; out.dtFin = `${m[6]}-${m[5]}-${m[4]}`; }
    if (/^Fazendas\s*:/.test(t) && out.fazendas.length === 0) {
      out.fazendas = t.replace(/^Fazendas\s*:\s*/, '').split('/').map(p => p.trim()).filter(p => p !== '').map(p => {
        const pm = /^(.*?)\s*\[[^\]]*\]\s*\[([\d.,]+)\]\s*%$/.exec(p);
        return pm ? { nome: pm[1].trim(), participacao: Number(pm[2].replace(',', '.')) } : { nome: p, participacao: null };
      });
    }
  }
}

export function lerRelatorioFarmPlus(xml: string): RelatorioLido {
  const out: RelatorioLido = { produtor: null, dtIni: null, dtFin: null, fazendas: [], linhas: [], paginas: 0, avisos: [] };
  const repositorio = new Map<string, Map<string, string>>();
  const shared = /<SharedBricks>([\s\S]*?)<\/SharedBricks>/.exec(xml);
  if (shared) for (const m of shared[1].matchAll(/<Item\d+\s[^>]*\/?>/g)) { const a = atributos(m[0]); const i = a.get('Index'); if (i) repositorio.set(i, a); }

  const paginas = [...xml.matchAll(/<Page(\d+)\b[^>]*>([\s\S]*?)<\/Page\1>/g)];
  out.paginas = paginas.length;
  if (paginas.length === 0) out.avisos.push({ pagina: null, linha: null, texto: 'Nenhuma página do relatório no arquivo (não é um .prnx do Farm Plus?).' });

  for (const pg of paginas) {
    const pagina = Number(pg[1]);
    const celulas = celulasDaPagina(pg[2], repositorio);
    cabecalhoDoRelatorio(celulas, out);
    const cab: Cabecalho[] = celulas.filter(c => c.valor == null && ROTULOS[c.texto.trim()] != null)
      .map(c => ({ coluna: ROTULOS[c.texto.trim()], x: c.x, fim: c.x + c.w, y: c.y }));
    if (new Set(cab.map(h => h.coluna)).size < Object.keys(ROTULOS).length) {
      out.avisos.push({ pagina, linha: null, texto: 'Página sem o cabeçalho das colunas: nada dela entrou.' }); continue;
    }
    const yCab = Math.max(...cab.map(h => h.y));
    const linhas = new Map<number, Celula[]>();
    for (const c of celulas) {
      if (c.y <= yCab + TOLERANCIA_Y) continue;
      const chave = [...linhas.keys()].find(y => Math.abs(y - c.y) <= TOLERANCIA_Y) ?? c.y;
      linhas.set(chave, [...(linhas.get(chave) ?? []), c]);
    }
    for (const [, cels] of [...linhas.entries()].sort((a, b) => a[0] - b[0])) {
      const campo = new Map<Coluna, Celula>();
      for (const c of cels) campo.set(colunaDa(c, cab), c);
      const data = campo.get('data');
      if (data == null || data.tipo !== 'System.DateTime') {
        /* o resto de uma célula partida na quebra de página: só referência, sem lançamento */
        if (cels.every(c => c.ref != null)) continue;
        out.avisos.push({ pagina, linha: null, texto: `Linha sem data: "${cels.map(c => c.texto).join(' · ')}"` });
        continue;
      }
      const dataIso = /^\d{4}-\d{2}-\d{2}/.exec(data.valor ?? '')?.[0] ?? null;
      const txt = (k: Coluna) => (campo.get(k)?.valor ?? campo.get(k)?.texto ?? '').trim();
      const cent = (k: Coluna) => { const c = campo.get(k); return c?.tipo === 'System.Decimal' && c.valor != null ? centavosDoDecimal(c.valor) : null; };
      const ent = cent('entrada'); const sai = cent('saida');
      const tipo = /^([1-6]) - /.exec(txt('tipo'));
      const l: LinhaDoRelatorio = { linha: out.linhas.length + 1, pagina, fazenda: txt('fazenda'), data: dataIso ?? '',
        participanteNome: txt('participante'), tipoDoc: tipo ? TIPO_DOC[tipo[1]] ?? null : null, numDoc: txt('numDoc'),
        entradaCent: ent ?? 0, saidaCent: sai ?? 0, saldoCent: cent('saldo'), hist: txt('hist') };
      if (dataIso == null) out.avisos.push({ pagina, linha: l.linha, texto: 'Data ilegível.' });
      if (ent == null || sai == null) out.avisos.push({ pagina, linha: l.linha, texto: 'Linha sem entrada ou sem saída legível.' });
      if (l.fazenda === '') out.avisos.push({ pagina, linha: l.linha, texto: 'Linha sem fazenda.' });
      out.linhas.push(l);
    }
  }

  /* o saldo corrido é UM para o arquivo inteiro, na ordem das páginas (passa de uma fazenda para a outra) */
  let saldo = 0;
  for (const l of out.linhas) {
    const esperado = saldo + l.entradaCent - l.saidaCent;
    if (l.saldoCent == null) out.avisos.push({ pagina: l.pagina, linha: l.linha, texto: 'Linha sem saldo legível.' });
    else if (l.saldoCent !== esperado) out.avisos.push({ pagina: l.pagina, linha: l.linha, texto: `O saldo não fecha: esperado ${esperado}, impresso ${l.saldoCent} (centavos).` });
    saldo = l.saldoCent ?? esperado;
  }
  return out;
}

/** Totais por fazenda (a prova do leitor): linhas, entradas, saídas e o saldo impresso da última linha. */
export function totaisPorFazenda(r: RelatorioLido): { fazenda: string; linhas: number; entradaCent: number; saidaCent: number; ultimoSaldoCent: number | null }[] {
  const m = new Map<string, { fazenda: string; linhas: number; entradaCent: number; saidaCent: number; ultimoSaldoCent: number | null }>();
  for (const l of r.linhas) {
    const t = m.get(l.fazenda) ?? { fazenda: l.fazenda, linhas: 0, entradaCent: 0, saidaCent: 0, ultimoSaldoCent: null };
    t.linhas += 1; t.entradaCent += l.entradaCent; t.saidaCent += l.saidaCent; t.ultimoSaldoCent = l.saldoCent; m.set(l.fazenda, t);
  }
  return [...m.values()];
}
