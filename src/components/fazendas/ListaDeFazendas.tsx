/**
 * FAZENDA-CADASTRO-01 · F1a — a LISTA DE FAZENDAS (mock tela 1, P1): os números do topo e a tabela das fazendas, uma linha por fazenda,
 * com a situação, a área (matrícula × pastos e a diferença à mostra), os pastos, o rebanho e a lotação do último fechamento e as
 * pendências do cadastro (P5: avisa, nunca bloqueia). A composição da área por fazenda (o pivô de hoje) continua embaixo, no V2Fazendas.
 * A unidade administrativa (sem pasto, só nome e código) fica numa linha à parte, abaixo da tabela.
 */
import { useMemo, type ReactNode } from 'react';
import * as XLSX from 'xlsx';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThOrdenavel } from '@/components/ui/th-ordenavel';
import { QUADRO_REGUA, RODAPE_REGUA, TD_REGUA, TD_REGUA_NUM, TD_REGUA_TEXTO, TH_REGUA } from '@/components/ui/regua-tabela';
import { useOrdenacaoTabela, type ColunaOrdenavel } from '@/hooks/useOrdenacaoTabela';
import { useAlturaAteOFim } from '@/hooks/useAlturaAteOFim';
import { formatNum } from '@/lib/calculos/formatters';
import { type LinhaDaFazenda, type TotaisDaLista } from '@/lib/fazendas/listaDeFazendas';
import { cn } from '@/lib/utils';

type Coluna = 'nome' | 'codigo' | 'local' | 'situacao' | 'atividades' | 'matricula' | 'pastosHa' | 'diferenca' | 'car' | 'ie' | 'kmz' | 'pendencias';

/* CAD-FAZENDAS-02 (Gabriel 03/12 07:13) — tela de CADASTRO: saem Pastos, No mapa, Rebanho, No ano e UA/ha (vão para Pastos/Fechamento);
   entram CAR, IE e KMZ. A Fazenda é a única flexível; Município/UF largo e sem corte; Pendências larga, em chips com o title completo. */
const COLUNAS: readonly (ColunaOrdenavel<LinhaDaFazenda, Coluna> & { rotulo: string; largura?: number; direita?: boolean; centro?: boolean })[] = [
  { coluna: 'nome', rotulo: 'Fazenda', tipo: 'texto', valor: l => l.nome },
  { coluna: 'codigo', rotulo: 'Cód.', largura: 36, tipo: 'texto', valor: l => l.codigo },
  { coluna: 'local', rotulo: 'Município/UF', largura: 130, tipo: 'texto', valor: l => l.local },
  { coluna: 'situacao', rotulo: 'Situação', largura: 56, tipo: 'texto', valor: l => l.situacao },
  { coluna: 'atividades', rotulo: 'Atividades atuais', largura: 88, tipo: 'texto', valor: l => l.atividades.join(' · ') || null },
  { coluna: 'matricula', rotulo: 'Matrícula ha', largura: 74, direita: true, tipo: 'numero', valor: l => l.matriculaHa },
  { coluna: 'pastosHa', rotulo: 'Mapeado ha', largura: 72, direita: true, tipo: 'numero', valor: l => l.pastosHa },
  { coluna: 'diferenca', rotulo: 'Dif. ha', largura: 50, direita: true, tipo: 'numero', valor: l => l.diferencaHa },
  { coluna: 'car', rotulo: 'CAR', largura: 90, tipo: 'texto', valor: l => l.car },
  { coluna: 'ie', rotulo: 'IE', largura: 72, tipo: 'texto', valor: l => l.ie },
  { coluna: 'kmz', rotulo: 'KMZ', largura: 38, centro: true, tipo: 'numero', valor: l => (l.kmz ? 1 : 0) },
  { coluna: 'pendencias', rotulo: 'Pendências', largura: 96, tipo: 'texto', valor: l => (l.ativa ? l.pendencias.length : -1) },
];

const area = (v: number | null) => (v == null ? '—' : formatNum(v, 2));
const dif = (v: number | null) => (v == null ? '—' : `${v > 0 ? '+' : ''}${formatNum(v, 2)}`);
const pct = (v: number, de: number) => (de > 0 ? `${formatNum((v / de) * 100, 1)}%` : '—');
const textoDaPendencia = (l: LinhaDaFazenda) => (!l.ativa ? l.situacao.toLowerCase() : l.pendencias.length === 0 ? 'completo' : `falta: ${l.pendencias.join(' · ')}`);
/** o CAR curto (Gabriel 07:44 b): o recibo do SICAR é UF-IBGE-hash (~43 caracteres) → "MS-5007695…" (UF e município); o inteiro no title.
 *  Largura fixa medida para esse tamanho: a célula nunca quebra nem corta o número. */
export const carCurto = (car: string): string => {
  const t = car.replace(/\s/g, '').toUpperCase();
  const m = /^([A-Z]{2}-\d{7})-./.exec(t);
  return m ? `${m[1]}…` : t.length <= 11 ? t : `${t.slice(0, 10)}…`;
};
/** os chips da pendência: o 1º e "+N" (a 1126 a coluna tem 96 px) (o resto no title da célula) */
const ROTULO_CURTO: Record<string, string> = { 'inscrição estadual': 'IE', 'rebanho inicial': 'reb. inicial', município: 'município' };

function Card({ rotulo, valor, nota, cor, testid, children }: { rotulo: string; valor: string; nota?: string; cor?: string; testid: string; children?: ReactNode }) {
  return (
    <div className="flex h-[76px] flex-col rounded-md border border-border bg-card px-2 py-1" data-testid={testid}>
      <p className="text-[10px] leading-[13px] text-muted-foreground">{rotulo}</p>
      <p className={cn('text-[16px] font-semibold tabular-nums leading-[22px] whitespace-nowrap', cor)} data-testid={`${testid}-valor`}>{valor}</p>
      {children}
      {nota !== undefined && <p className="mt-auto h-[26px] overflow-hidden text-[9.5px] leading-[13px] text-muted-foreground">{nota}</p>}
    </div>
  );
}

const CORES_ATIV = { pecuaria: 'bg-emerald-600', agricultura: 'bg-amber-500', silvicultura: 'bg-lime-800' } as const;

export interface ListaDeFazendasProps {
  linhas: readonly LinhaDaFazenda[];
  totais: TotaisDaLista;
  administrativa: { id: string; nome: string; codigo: string | null } | null;
  erro: string | null;
  carregando: boolean;
  onAbrir: (fazendaId: string) => void;
  /** VALOR-TERRA-01 (D5) — o card "Valor da terra" */
  terra?: { fazendas: number; avaliadas: number; valorTotal: number | null; valorHaMedio: number | null } | null;
}

export function ListaDeFazendas({ linhas, totais, administrativa, erro, carregando, onAbrir, terra = null }: ListaDeFazendasProps) {
  const { ordem, alternar, ordenadas } = useOrdenacaoTabela(linhas, COLUNAS, { coluna: 'codigo', direcao: 'asc' });
  const quadro = useAlturaAteOFim({ folga: 16, minimo: 160 });

  const colgroup = useMemo(() => (
    <colgroup>{COLUNAS.map(c => <col key={c.coluna} style={c.largura ? { width: c.largura } : undefined} />)}</colgroup>
  ), []);
  const th = cn(TH_REGUA, 'sticky top-0 z-10 bg-primary font-semibold');

  const exportar = () => {
    const cab = ['Fazenda', 'Código', 'Município/UF', 'Situação', 'Atividades atuais', 'Matrícula (ha)', 'Área mapeada (ha)', 'Diferença (ha)', 'CAR', 'IE', 'KMZ',
      'Pendências do cadastro'];
    const linhasXls = ordenadas.map(l => [l.nome, l.codigo ?? '', l.local ?? '', l.situacao, l.atividades.join(' · '), l.matriculaHa, l.pastosHa, l.diferencaHa,
      l.car ?? '', l.ie ?? '', l.kmz ? 'sim' : 'não', textoDaPendencia(l)]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cab, ...linhasXls]), 'Fazendas');
    XLSX.writeFile(wb, 'fazendas.xlsx');
  };

  const a = totais.areas;
  const produtiva = a.pecuaria + a.agricultura + a.silvicultura;
  const naoProdutiva = a.app + a.reserva + a.benfeitorias;
  const fatias = ([['pecuaria', 'Pecuária', a.pecuaria], ['agricultura', 'Lavoura', a.agricultura], ['silvicultura', 'Silvicultura', a.silvicultura]] as const)
    .filter(([, , v]) => v > 0);

  return (
    <div className="space-y-2" data-testid="lista-de-fazendas">
      <div className="grid gap-2" style={{ gridTemplateColumns: '0.9fr 1.6fr 1fr 1fr 1fr 0.6fr' }}>
        <Card testid="kpi-matricula" rotulo="Área total (matrícula)" valor={totais.matriculaHa == null ? '—' : `${area(totais.matriculaHa)} ha`}
          nota={`${totais.fazendas} fazenda${totais.fazendas === 1 ? '' : 's'}${totais.fazendasComDiferenca > 0 ? ` · mapeado ${dif(totais.diferencaHa)} ha em ${totais.fazendasComDiferenca}` : ' · bate com o mapeado'}`} />
        <Card testid="kpi-produtiva" rotulo="Área produtiva · atividade atual" valor={produtiva > 0 ? `${area(produtiva)} ha` : '—'}>
          <div className="mt-0.5 flex h-[6px] w-full overflow-hidden rounded-sm bg-muted" data-testid="kpi-produtiva-barra"
            title={fatias.map(([, r, v]) => `${r} ${area(v)} ha (${pct(v, produtiva)})`).join(' · ')}>
            {fatias.map(([k, r, v]) => <div key={k} className={CORES_ATIV[k]} style={{ width: `${(v / produtiva) * 100}%` }} title={`${r} ${area(v)} ha`} />)}
          </div>
          {/* Gabriel 07:44 (c): as 3 atividades SEMPRE à vista — uma coluna cada (nome · ha · %), nada escondido numa 3ª linha */}
          <div className="mt-auto grid h-[26px] gap-x-2 text-[9.5px] leading-[13px] text-muted-foreground tabular-nums" data-testid="kpi-produtiva-legenda"
            style={{ gridTemplateColumns: `repeat(${Math.max(fatias.length, 1)}, minmax(0, max-content))` }}>
            {fatias.length === 0 ? <span>sem pasto ou talhão vigente</span> : fatias.map(([k, r, v]) => (
              <span key={k} className="whitespace-nowrap" data-testid={`kpi-produtiva-${k}`}>
                <span className="block"><span className={cn('mr-0.5 inline-block h-[6px] w-[6px] rounded-full', CORES_ATIV[k])} />{r} {pct(v, produtiva)}</span>
                <span className="block">{area(v)} ha</span>
              </span>
            ))}
          </div>
        </Card>
        <Card testid="kpi-nao-produtiva" rotulo="Área não produtiva" valor={naoProdutiva > 0 ? `${area(naoProdutiva)} ha` : '—'}
          nota={`APP ${area(a.app)} · Reserva legal ${area(a.reserva)} · Benfeitorias/sede ${area(a.benfeitorias)} ha`} />
        <Card testid="kpi-documentacao" rotulo="Documentação em dia" valor={`${totais.docEmDia} de ${totais.ativas}`}
          cor={totais.docEmDia < totais.ativas ? 'text-amber-700' : undefined}
          nota={totais.docQueMaisFalta ? `CAR · CCIR · ITR/NIRF · IE · matrícula · KMZ — mais falta: ${totais.docQueMaisFalta.item} (${totais.docQueMaisFalta.faltam})` : 'os 6 documentos em todas'} />
        <Card testid="kpi-terra" rotulo="Valor da terra"
          valor={terra?.valorTotal == null ? '—' : terra.valorTotal >= 1e6 ? `R$ ${formatNum(terra.valorTotal / 1e6, 2)} mi` : `R$ ${formatNum(terra.valorTotal, 2)}`}
          nota={terra ? `${terra.avaliadas} de ${terra.fazendas} fazendas avaliadas${terra.valorHaMedio != null ? ` · R$ ${formatNum(terra.valorHaMedio, 0)}/ha médio` : ''}` : 'não consegui ler'} />
        <Card testid="kpi-pendencias" rotulo="Pendências" valor={String(totais.itensPendentes)} cor={totais.itensPendentes > 0 ? 'text-amber-700' : undefined}
          nota={`em ${totais.comPendencia} de ${totais.ativas} ativas`} />
      </div>

      <div className="flex h-5 items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-[10px] text-red-700" title={erro ?? undefined} data-testid="lista-de-fazendas-erro">{erro ?? ''}</span>
        <span className="flex-none text-[10px] text-muted-foreground">{carregando ? 'Lendo os fechamentos…' : 'clique no cabeçalho para ordenar · na fazenda para abrir'}</span>
        <Button variant="outline" size="sm" className="h-[22px] flex-none px-2 text-[10px]" onClick={exportar} disabled={linhas.length === 0} data-testid="fazendas-exportar">
          <Download className="mr-1 h-3 w-3" /> Exportar
        </Button>
      </div>

      <div ref={quadro.ref} className={QUADRO_REGUA} style={{ height: quadro.altura }} data-testid="quadro-fazendas">
        <div className="min-h-0 flex-1 overflow-auto" style={{ scrollbarGutter: 'stable' }} data-tabela-que-rola="">
          <table className="w-full table-fixed border-collapse" data-testid="tabela-fazendas">
            {colgroup}
            <thead>
              <tr>
                {COLUNAS.map(c => (
                  <ThOrdenavel key={c.coluna} coluna={c.coluna} rotulo={c.rotulo} ordem={ordem} onOrdenar={alternar} className={th}
                    alinhaDireita={c.direita} />
                ))}
              </tr>
            </thead>
            <tbody>
              {ordenadas.map((l, i) => (
                <tr key={l.id} data-testid="fazenda-linha" onClick={() => onAbrir(l.id)} title={`Abrir ${l.nome}`}
                  className={cn('h-[22px] cursor-pointer border-b last:border-b-0 hover:bg-muted/50', i % 2 ? 'bg-muted/30' : '', !l.ativa && 'text-muted-foreground')}>
                  <td className={cn(TD_REGUA_TEXTO, 'font-medium')} title={l.nome}>{l.nome}</td>
                  <td className={TD_REGUA_TEXTO} title={l.codigo ?? undefined}>{l.codigo ?? '—'}</td>
                  <td className={TD_REGUA_TEXTO} title={l.local ?? undefined}>{l.local ?? '—'}</td>
                  <td className={cn(TD_REGUA_TEXTO, l.ativa ? '' : 'text-amber-700')} title={l.situacao}>{l.situacao}</td>
                  <td className={TD_REGUA_TEXTO} title={l.atividades.join(' · ') || undefined}>{l.atividades.join(' · ') || '—'}</td>
                  <td className={TD_REGUA_NUM}>{area(l.matriculaHa)}</td>
                  <td className={TD_REGUA_NUM}>{area(l.pastosHa)}</td>
                  <td className={cn(TD_REGUA_NUM, l.diferencaHa != null && Math.abs(l.diferencaHa) >= 0.01 && 'text-amber-700')}>{dif(l.diferencaHa)}</td>
                  <td className={cn(TD_REGUA, 'whitespace-nowrap tabular-nums')} title={l.car ?? 'sem CAR'} data-testid="fazenda-car">
                    {l.car ? carCurto(l.car) : <span className="text-red-700">✕</span>}
                  </td>
                  <td className={cn(TD_REGUA, 'whitespace-nowrap tabular-nums')} title={l.ie ?? 'sem inscrição estadual'} data-testid="fazenda-ie">
                    {l.ie ?? <span className="text-red-700">✕</span>}
                  </td>
                  <td className={cn(TD_REGUA, 'text-center')} title={l.kmz ? 'contorno da fazenda no mapa' : 'sem o contorno da fazenda (KMZ)'}>
                    {l.kmz ? <span className="text-emerald-700">✓</span> : <span className="text-red-700">✕</span>}
                  </td>
                  <td className={cn(TD_REGUA, 'overflow-hidden')} title={textoDaPendencia(l)} data-testid="fazenda-pendencias">
                    {!l.ativa || l.pendencias.length === 0
                      ? <span className="text-muted-foreground">{textoDaPendencia(l)}</span>
                      : <span className="flex flex-nowrap items-center gap-0.5 overflow-hidden">
                        {l.pendencias.slice(0, 1).map(x => (
                          <span key={x} className="flex-none rounded-sm bg-amber-100 px-[3px] text-[9.5px] leading-[14px] text-amber-800">{ROTULO_CURTO[x] ?? x}</span>
                        ))}
                        {l.pendencias.length > 1 && <span className="flex-none text-[9.5px] leading-[14px] text-amber-800">+{l.pendencias.length - 1}</span>}
                      </span>}
                  </td>
                </tr>
              ))}
              {ordenadas.length === 0 && (
                <tr><td colSpan={COLUNAS.length} className={cn(TD_REGUA, 'h-8 text-center text-muted-foreground')}>Nenhuma fazenda cadastrada.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className={RODAPE_REGUA} style={{ scrollbarGutter: 'stable' }}>
          <table className="w-full table-fixed border-collapse">
            {colgroup}
            <tbody>
              <tr data-testid="fazendas-rodape" className="h-[24px] text-[11px] [&>td]:text-[11px] [&>td]:font-bold">
                <td className={cn(TD_REGUA_TEXTO, 'font-semibold')} colSpan={5}>Total · {totais.fazendas} fazenda{totais.fazendas === 1 ? '' : 's'}</td>
                <td className={cn(TD_REGUA_NUM, 'font-semibold')}>{area(totais.matriculaHa)}</td>
                <td className={cn(TD_REGUA_NUM, 'font-semibold')}>{area(totais.pastosHa)}</td>
                <td className={cn(TD_REGUA_NUM, 'font-semibold')}>{dif(totais.diferencaHa)}</td>
                <td className={cn(TD_REGUA, 'font-semibold tabular-nums')} title="fazendas com CAR">{totais.comCar} de {totais.fazendas}</td>
                <td className={cn(TD_REGUA, 'font-semibold tabular-nums')} title="fazendas com IE">{totais.comIe} de {totais.fazendas}</td>
                <td className={cn(TD_REGUA, 'text-center font-semibold tabular-nums')} title="fazendas com o contorno (KMZ)">{totais.comKmz}</td>
                <td className={cn(TD_REGUA, 'font-semibold tabular-nums')}>{totais.itensPendentes} pendência{totais.itensPendentes === 1 ? '' : 's'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {administrativa && (
        <p className="text-[10px] text-muted-foreground" data-testid="fazenda-administrativa">
          Unidade sem pasto:{' '}
          <button type="button" onClick={() => onAbrir(administrativa.id)} title={`Abrir ${administrativa.nome}`}
            className="underline underline-offset-2 hover:text-foreground">
            {administrativa.nome}{administrativa.codigo ? ` (${administrativa.codigo})` : ''}
          </button>
          {' '}· só nome e código
        </p>
      )}
    </div>
  );
}
