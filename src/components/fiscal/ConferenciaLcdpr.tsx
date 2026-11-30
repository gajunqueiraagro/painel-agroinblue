/**
 * LIVRO-CAIXA-ONDA2 · I3 — "Conferência com outro sistema" (aba LCDPR do mock fiscal-modulo.html): o operador solta o .txt do LCDPR
 * feito por outro sistema (ex.: Farm Plus) e vê o que bate com o NOSSO livro, o que bate com diferença (e em qual campo), a
 * coincidência (só valor e data perto: nunca casa sozinha), o que só está no arquivo e o que só está aqui. NADA É GRAVADO.
 * Peça pura: o nosso livro chega pronto em `sistema` (quem lê o banco é a F-C/L1 — a tela não calcula o livro).
 * Cores (Gabriel 12/11 20:39): entrada verde, saída vermelha. Toda coluna ordena. Datas dd/mm/aaaa.
 */
import { useMemo, useState } from 'react';
import { AreaDeArquivo } from '@/components/ui/area-de-arquivo';
import { Segmentado } from '@/components/ui/segmentado';
import { TH_REGUA, TD_REGUA, TD_REGUA_NUM, TD_REGUA_TEXTO } from '@/components/ui/regua-tabela';
import { cn } from '@/lib/utils';
import { documentoNaTabela } from '@/lib/fiscal/documentoNaTabela';
import { lerLcdpr, lerLcdprDosBytes, type LcdprLido, type LinhaQ100 } from '@/lib/fiscal/lcdpr/lerLcdpr';
import { casarLcdpr, type CampoDivergente, type LinhaDoSistema } from '@/lib/fiscal/lcdpr/casarLcdpr';

const VERDE = 'text-[#15803d]';
const VERMELHO = 'text-[#b91c1c]';
const brl = (cent: number) => (cent / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dataBR = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
const mesBR = (m: string) => `${m.slice(5, 7)}/${m.slice(0, 4)}`;
const NOME_CAMPO: Record<CampoDivergente, string> = { data: 'data', conta: 'conta', documento: 'documento', participante: 'participante' };

type Grupo = 'divergente' | 'coincidencia' | 'arquivo' | 'sistema' | 'bate';
type Coluna = 'lado' | 'data' | 'doc' | 'participante' | 'texto' | 'entrada' | 'saida' | 'difere';
type ColunaMes = 'mes' | 'ae' | 'se' | 'as' | 'ss' | 'de' | 'ds';

/** Uma linha da tabela, nas MESMAS colunas para os dois lados (alinhamento soberano). */
interface Linha {
  chave: string; lado: 'arquivo' | 'sistema'; data: string; doc: string; participante: string; texto: string;
  entrada: number; saida: number; difere: string; par: number | null;
}

const doArquivo = (q: LinhaQ100, difere = '', par: number | null = null): Linha => ({
  chave: `a${q.linha}`, lado: 'arquivo', data: q.data, doc: q.numDoc, participante: q.idPartic, texto: q.hist,
  entrada: q.entradaCent, saida: q.saidaCent, difere, par,
});
const doSistema = (s: LinhaDoSistema, difere = '', par: number | null = null): Linha => ({
  chave: `s${s.id}`, lado: 'sistema', data: s.data, doc: s.numDoc ?? '', participante: (s.participante ?? '').replace(/\D/g, ''),
  texto: s.fornecedor ? `${s.descricao} · ${s.fornecedor}` : s.descricao,
  entrada: s.sentido === 'entrada' ? s.valorCent : 0, saida: s.sentido === 'saida' ? s.valorCent : 0, difere, par,
});

export function ConferenciaLcdpr({ sistema, cpfDoProdutor, ano, textoInicial, nomeInicial }: {
  /** o NOSSO livro do produtor no ano (as partes que entram, realizadas); null = ainda carregando */
  sistema: readonly LinhaDoSistema[] | null;
  /** CPF do produtor escolhido (só dígitos): arquivo de outro CPF = PARAR */
  cpfDoProdutor: string | null;
  ano: number;
  /** a bancada e os testes entram com o texto do arquivo já lido */
  textoInicial?: string;
  nomeInicial?: string;
}) {
  const [lido, setLido] = useState<LcdprLido | null>(() => (textoInicial ? lerLcdpr(textoInicial) : null));
  const [nome, setNome] = useState<string | null>(nomeInicial ?? null);
  const [grupo, setGrupo] = useState<Grupo>('divergente');
  const [ordem, setOrdem] = useState<{ col: Coluna; desc: boolean }>({ col: 'data', desc: false });
  const [ordemMes, setOrdemMes] = useState<{ col: ColunaMes; desc: boolean }>({ col: 'mes', desc: false });

  const outroProdutor = lido?.cabecalho != null && cpfDoProdutor != null && lido.cabecalho.cpf !== cpfDoProdutor;
  const outroAno = lido?.cabecalho?.dtIni != null && Number(lido.cabecalho.dtIni.slice(0, 4)) !== ano;
  const r = useMemo(() => (lido && sistema && !outroProdutor ? casarLcdpr(lido.q100, lido.contas, sistema) : null), [lido, sistema, outroProdutor]);

  const linhas = useMemo<Linha[]>(() => {
    if (!r) return [];
    const pares = (ps: typeof r.bate) => ps.flatMap((p, i) => {
      const d = p.divergencias.map(c => NOME_CAMPO[c]).join(', ');
      return [doArquivo(p.arquivo, d, i), doSistema(p.sistema, d, i)];
    });
    const base = grupo === 'bate' ? pares(r.bate) : grupo === 'divergente' ? pares(r.divergente)
      : grupo === 'coincidencia' ? r.coincidencia.flatMap((c, i) => [doArquivo(c.arquivo, 'só valor e data perto', i), doSistema(c.sistema, 'só valor e data perto', i)])
      : grupo === 'arquivo' ? r.soNoArquivo.map(q => doArquivo(q)) : r.soNoSistema.map(s => doSistema(s));
    /* os pares andam juntos: ordena pelo lado do arquivo (ou pela linha sozinha) e mantém o par embaixo */
    const chaveDe = (l: Linha): string | number => l[ordem.col];
    const grupos = new Map<string, Linha[]>();
    base.forEach(l => { const k = l.par == null ? l.chave : `p${l.par}`; grupos.set(k, [...(grupos.get(k) ?? []), l]); });
    return [...grupos.values()].sort((a, b) => {
      const x = chaveDe(a[0]); const y = chaveDe(b[0]);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR');
      return ordem.desc ? -c : c;
    }).flat();
  }, [r, grupo, ordem]);

  const ordenar = (col: Coluna) => setOrdem(o => ({ col, desc: o.col === col ? !o.desc : false }));
  const seta = (col: Coluna) => (ordem.col === col ? (ordem.desc ? ' ▴' : ' ▾') : '');
  const th = (col: Coluna, rot: string, num = false, cor = '') => (
    <th className={cn(TH_REGUA, 'cursor-pointer select-none bg-primary', num ? 'text-right' : 'text-left', cor)}
      aria-sort={ordem.col === col ? (ordem.desc ? 'descending' : 'ascending') : 'none'} onClick={() => ordenar(col)}>{rot}{seta(col)}</th>
  );
  const thMes = (col: ColunaMes, rot: string) => (
    <th className={cn(TH_REGUA, 'cursor-pointer select-none bg-primary', col === 'mes' ? 'text-left' : 'text-right')}
      aria-sort={ordemMes.col === col ? (ordemMes.desc ? 'descending' : 'ascending') : 'none'}
      onClick={() => setOrdemMes(o => ({ col, desc: o.col === col ? !o.desc : false }))}>{rot}{ordemMes.col === col ? (ordemMes.desc ? ' ▴' : ' ▾') : ''}</th>
  );
  const meses = useMemo(() => {
    if (!r) return [];
    const v = (m: (typeof r.porMes)[number]): string | number => ({ mes: m.mes, ae: m.arquivoEntrada, se: m.sistemaEntrada, as: m.arquivoSaida,
      ss: m.sistemaSaida, de: m.arquivoEntrada - m.sistemaEntrada, ds: m.arquivoSaida - m.sistemaSaida })[ordemMes.col];
    return [...r.porMes].sort((a, b) => { const x = v(a); const y = v(b); const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return ordemMes.desc ? -c : c; });
  }, [r, ordemMes]);

  const contagem: Record<Grupo, number> = r
    ? { divergente: r.divergente.length, coincidencia: r.coincidencia.length, arquivo: r.soNoArquivo.length, sistema: r.soNoSistema.length, bate: r.bate.length }
    : { divergente: 0, coincidencia: 0, arquivo: 0, sistema: 0, bate: 0 };

  return (
    <div className="flex flex-col gap-2" data-testid="lcdpr-conferencia">
      <AreaDeArquivo regra={{ tipos: ['txt'] }} convite="Clique ou arraste o LCDPR (.txt) feito pelo outro sistema"
        detalhe="leiaute da Receita · nada é gravado" rotuloDoBotao="Escolher arquivo"
        conteudo={nome ?? undefined} tituloDoConteudo={nome ?? undefined} fixo={lido ? `${lido.qtdLinhas} linhas` : undefined}
        onRemover={lido ? () => { setLido(null); setNome(null); } : undefined}
        onArquivos={async ([f]) => { if (!f) return; setNome(f.name); setLido(lerLcdprDosBytes(await f.arrayBuffer())); }} />

      {lido && (
        <div className="flex flex-wrap items-baseline gap-x-4 text-[10px] text-muted-foreground" data-testid="lcdpr-cabecalho">
          <span>Produtor no arquivo: <b className="text-foreground">{lido.cabecalho?.nome ?? '—'}</b></span>
          <span>Período: <b className="text-foreground tabular-nums">{dataBR(lido.cabecalho?.dtIni)} a {dataBR(lido.cabecalho?.dtFin)}</b></span>
          <span>Leiaute: <b className="text-foreground">{lido.cabecalho?.versao ?? '—'}</b></span>
          <span>Lançamentos no arquivo: <b className="text-foreground tabular-nums">{lido.q100.length}</b></span>
        </div>
      )}
      {outroProdutor && (
        <div className="rounded border border-[#fca5a5] bg-[#fef2f2] px-2 py-1 text-[11px] text-[#b91c1c]" data-testid="lcdpr-outro-produtor">
          Este arquivo é de outro CPF: não é o livro do produtor escolhido. Nada foi comparado.
        </div>
      )}
      {outroAno && !outroProdutor && (
        <div className="rounded border border-[#fcd34d] bg-[#fffbeb] px-2 py-1 text-[11px] text-[#92400e]">O arquivo é de {lido?.cabecalho?.dtIni?.slice(0, 4)}; a tela está em {ano}.</div>
      )}
      {lido && lido.avisos.length > 0 && (
        <details className="rounded border border-[#fcd34d] bg-[#fffbeb] px-2 py-1 text-[10px] text-[#92400e]" data-testid="lcdpr-avisos">
          <summary className="cursor-pointer">{lido.avisos.length} {lido.avisos.length === 1 ? 'aviso' : 'avisos'} na leitura do arquivo (nenhuma linha some: as fora do formato estão aqui)</summary>
          <ul className="mt-1 list-disc pl-4">{lido.avisos.map((a, i) => <li key={i}>{a.linha != null ? `linha ${a.linha}: ` : ''}{a.texto}</li>)}</ul>
        </details>
      )}

      {r && (
        <>
          <div className="grid grid-cols-5 rounded-[7px] border border-[#d9dee6] bg-card" data-testid="lcdpr-cards">
            {([['bate', 'Batem', 'data, valor e documento ou participante', VERDE], ['divergente', 'Batem com diferença', 'o campo que difere está na linha', 'text-[#b45309]'],
              ['coincidencia', 'Coincidência', 'só valor e data perto: confirme', 'text-muted-foreground'], ['arquivo', 'Só no arquivo', 'falta aqui ou está fora do livro', VERMELHO],
              ['sistema', 'Só aqui', 'o outro sistema não tem', VERMELHO]] as const).map(([g, rot, sub, cor]) => (
              <div key={g} data-card={g} className="min-w-0 border-r border-[#eef0f3] px-2.5 py-1.5 last:border-r-0">
                <div className="whitespace-nowrap text-[10px] text-muted-foreground">{rot}</div>
                <div className={cn('text-[16px] font-semibold tabular-nums leading-[20px]', cor)}>{contagem[g]}</div>
                <div className="text-[10px] leading-[12px] text-muted-foreground">{sub}</div>
              </div>
            ))}
          </div>

          <table className="w-full table-fixed border-collapse" data-testid="lcdpr-meses">
            <colgroup><col style={{ width: 70 }} /><col /><col /><col /><col /><col /><col /></colgroup>
            <thead><tr>
              {thMes('mes', 'Mês')}{thMes('ae', 'Entradas · arquivo')}{thMes('se', 'Entradas · aqui')}{thMes('as', 'Saídas · arquivo')}
              {thMes('ss', 'Saídas · aqui')}{thMes('de', 'Diferença entradas')}{thMes('ds', 'Diferença saídas')}
            </tr></thead>
            <tbody>{meses.map(m => {
              const de = m.arquivoEntrada - m.sistemaEntrada; const ds = m.arquivoSaida - m.sistemaSaida;
              return (
                <tr key={m.mes} data-mes={m.mes}>
                  <td className={cn(TD_REGUA_NUM, 'text-left')}>{mesBR(m.mes)}</td>
                  <td className={cn(TD_REGUA_NUM, VERDE)}>{brl(m.arquivoEntrada)}</td><td className={cn(TD_REGUA_NUM, VERDE)}>{brl(m.sistemaEntrada)}</td>
                  <td className={cn(TD_REGUA_NUM, VERMELHO)}>{brl(m.arquivoSaida)}</td><td className={cn(TD_REGUA_NUM, VERMELHO)}>{brl(m.sistemaSaida)}</td>
                  <td className={cn(TD_REGUA_NUM, de !== 0 && 'font-semibold text-[#b45309]')}>{de === 0 ? 'confere' : brl(de)}</td>
                  <td className={cn(TD_REGUA_NUM, ds !== 0 && 'font-semibold text-[#b45309]')}>{ds === 0 ? 'confere' : brl(ds)}</td>
                </tr>
              );
            })}</tbody>
          </table>

          <Segmentado valor={grupo} onEscolher={v => setGrupo(v)} opcoes={[
            { valor: 'divergente', rotulo: `Com diferença (${contagem.divergente})` }, { valor: 'coincidencia', rotulo: `Coincidência (${contagem.coincidencia})` },
            { valor: 'arquivo', rotulo: `Só no arquivo (${contagem.arquivo})` }, { valor: 'sistema', rotulo: `Só aqui (${contagem.sistema})` },
            { valor: 'bate', rotulo: `Batem (${contagem.bate})` }]} />

          <table className="w-full table-fixed border-collapse" data-testid="lcdpr-linhas">
            <colgroup><col style={{ width: 64 }} /><col style={{ width: 78 }} /><col style={{ width: 70 }} /><col style={{ width: 110 }} /><col />
              <col style={{ width: 92 }} /><col style={{ width: 92 }} /><col style={{ width: 120 }} /></colgroup>
            <thead><tr>
              {th('lado', 'Origem')}{th('data', 'Data')}{th('doc', 'Documento')}{th('participante', 'CPF/CNPJ')}{th('texto', 'Histórico / descrição')}
              {th('entrada', 'Entrada', true)}{th('saida', 'Saída', true)}{th('difere', 'Diferença em')}
            </tr></thead>
            <tbody>
              {linhas.length === 0 && <tr><td colSpan={8} className={cn(TD_REGUA, 'py-3 text-center text-muted-foreground')}>Nada neste grupo.</td></tr>}
              {linhas.map(l => (
                <tr key={l.chave} data-lado={l.lado} className={cn(l.lado === 'sistema' && l.par != null && 'border-b border-[#d9dee6]', l.par != null && (l.par % 2 === 1) && 'bg-[#f8fafc]')}>
                  <td className={cn(TD_REGUA, 'whitespace-nowrap text-muted-foreground')}>{l.lado === 'arquivo' ? 'arquivo' : 'aqui'}</td>
                  <td className={cn(TD_REGUA_NUM, 'text-left')}>{dataBR(l.data)}</td>
                  <td className={TD_REGUA_TEXTO} title={l.doc || undefined}>{l.doc || '—'}</td>
                  <td className={cn(TD_REGUA_NUM, 'text-left')}>{documentoNaTabela(l.participante) || '—'}</td>
                  <td className={TD_REGUA_TEXTO} title={l.texto}>{l.texto}</td>
                  <td className={cn(TD_REGUA_NUM, VERDE)}>{l.entrada ? brl(l.entrada) : ''}</td>
                  <td className={cn(TD_REGUA_NUM, VERMELHO)}>{l.saida ? brl(l.saida) : ''}</td>
                  <td className={cn(TD_REGUA_TEXTO, 'text-[#b45309]')} title={l.difere || undefined}>{l.lado === 'arquivo' ? l.difere : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[10px] text-muted-foreground">Nada é gravado. A diferença fica à mostra para decidir; corrigir é lançamento a lançamento, pelas portas de sempre.</p>
        </>
      )}
      {lido && !sistema && !outroProdutor && <div className="text-[11px] text-muted-foreground">Lendo o livro do sistema…</div>}
    </div>
  );
}
