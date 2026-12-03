/**
 * FOLHA-TELAS-03 (1) — a aba FOLHA DO MÊS (mock MDj3uBiVv1ez5SFtBP7hEn; contrato do PR C §B): o mês, o tipo (Mensal · 13º 1ª · 13º 2ª), a
 * faixa dos 4 documentos, uma linha por funcionário (Previsto · Recibo · Diferença · Pago em · Situação · O que falta) e o rodapé preso.
 * ⚠ TUDO VEM DE `fn_folha_mes`: a tela não soma nem decide a situação (`folhaMes.ts` só escreve o rótulo).
 * ⚠ "Arrastar recibos do contador" = a MESMA porta da Caixa (FOLHA-FONTE-UNICA-01, Gabriel 28/11): abre a Caixa de entrada com os arquivos
 *   (`CaixaDeBoletosDialog arquivosIniciais` — entrada arrastada, o mesmo leitor, o mesmo pacote/rateio, a mesma gravação); a Folha só LÊ
 *   o que ficou anexado aos lançamentos do mês (`fn_folha_mes`, lote 118990). Antes: leitor e prévia próprios (`lerReciboDoArquivo`).
 * ⚠ "Confirmar folha" só libera quando tudo bate; apagado, diz por quê ao lado (`motivoParaNaoConfirmar`, fonte única). Confirmar e Reabrir
 *   passam pela prévia do banco (`fn_folha_mes_confirmar` / `fn_folha_reabrir`, lote 118740) e só o 2º clique grava; o reabrir pede o motivo.
 * ⚠ RÉGUA DE FONTES NOVA (UI-FONTES-REGUA-01): controles 11px/26px, cabeçalho e datas 10px, linha 11px/24px; tabela de régua fixa
 *   (`colgroup` em px; Funcionário é a elástica), cabeçalho e rodapé presos, um scrollport, altura até o fim da janela.
 * ⚠ FOLHA-REGUA-01 (Gabriel 26/11 08:13): a régua da Folha (`reguaFolha.ts`: tabela 10,5 · linha 20 · controles 11/24, os 4 documentos,
 *   Arrastar e Confirmar inclusive; o Confirmar no navy); "Pago em" CENTRADO (o "—" dele não encosta no da Diferença, à direita); "O que
 *   falta" em palavra curta (`faltaCurta`, a frase inteira no `title`); UMA coluna Recibo (o valor) — ver o recibo e abrir o lançamento
 *   viraram dois ícones de ação na última coluna, cada um no seu lugar reservado; o rodapé usa o mesmo `colgroup`, total sob total.
 */
import { useMemo, useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Segmentado } from '@/components/ui/segmentado';
import { AreaDeArquivo } from '@/components/ui/area-de-arquivo';
import { QUADRO_REGUA, RODAPE_REGUA, TextoReservado } from '@/components/ui/regua-tabela';
import { CONTROLE_F, ROTULO_F, TH_F, LINHA_F, TD_F, TD_F_TEXTO, TD_F_NUM, TD_F_DATA, LINHA_RODAPE_F, ALTURA_F, FONTE_F, BOTAO_PRINCIPAL_F, BOTAO_CONTORNO_F } from './reguaFolha';
import type { RegraDeAceite } from '@/lib/arquivo/aceitarArquivo';
import { SeletorPeriodo } from '@/v2/components/SeletorPeriodo';
import { mesUnico, type Periodo } from '@/v2/lib/periodo';
import { useFazenda } from '@/contexts/FazendaContext';
import { useFolhaApi, useFuncionarios, useRelerFolha } from '@/hooks/useFolha';
import { useFolhaDoMes, useFolhaMesApi } from '@/hooks/useFolhaMes';
import { useQuery } from '@tanstack/react-query';
import { reciboAnexadoDoMes } from '@/lib/folha/reciboAnexado';
import { lerReciboDoArquivo } from '@/lib/folha/reciboDoArquivo';
import { baixarArquivo } from '@/lib/financeiro/itensDaNotaBanco';
import { BUCKET_LANCAMENTO_DOCUMENTOS } from '@/hooks/useLancamentoDocumentos';
import { FolhaDaCaixaDialog } from '@/components/financeiro-v2/FolhaDaCaixaDialog';
import type { EntradaDaFolha } from '@/hooks/useFolhaDaCaixa';
import { cn } from '@/lib/utils';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { competenciaBR, dataBR, n2 } from '@/lib/folha/folhaTela';
import {
  TIPOS_DA_FOLHA, competenciaDe, estaConfirmada, faltaCurta, fraseDoTipo, lugaresDosDocumentos, motivoParaNaoConfirmar, pagoEm, situacaoDaLinha,
  type LinhaDoMes, type TipoDaFolha, type TomDaSituacao,
} from '@/lib/folha/folhaMes';
import { codigosDasFazendas, rotuloDaFazenda, tituloDaFazenda } from '@/lib/folha/fazendaDaAtuacao';
import { CaixaDeBoletosDialog } from '@/components/financeiro-v2/CaixaDeBoletosDialog';
import { LancamentoDaFolha } from './LancamentoDaFolha';
import { useVerDocumento } from './useVerDocumento';
import { ExportarFolhaMes } from './ExportarFolhaMes';
import { useCliente } from '@/contexts/ClienteContext';

type Coluna = 'nome' | 'fazenda' | 'previsto' | 'recibo' | 'diferenca' | 'pago_em' | 'situacao' | 'falta' | 'acoes';
/** px medidos para a janela de 1126 (≈ 950 de tabela): Funcionário é a elástica (o inteiro no `title`) */
const COLUNAS: ReadonlyArray<{ coluna: Coluna; rotulo: string; largura: number | null; direita?: boolean; centro?: boolean }> = [
  { coluna: 'nome', rotulo: 'Funcionário', largura: null },
  { coluna: 'fazenda', rotulo: 'Fazenda', largura: 72 },
  { coluna: 'previsto', rotulo: 'Previsto', largura: 92, direita: true },
  { coluna: 'recibo', rotulo: 'Recibo', largura: 92, direita: true },
  { coluna: 'diferenca', rotulo: 'Diferença', largura: 84, direita: true },
  { coluna: 'pago_em', rotulo: 'Pago em', largura: 80, centro: true },
  { coluna: 'situacao', rotulo: 'Situação', largura: 128 },
  { coluna: 'falta', rotulo: 'O que falta', largura: 160 },
  /* ver o recibo · abrir o lançamento: dois ícones de 16px, cada um no seu lugar (o que não existe deixa o lugar vazio) */
  { coluna: 'acoes', rotulo: '', largura: 48 },
];
function Colunas() {
  return <colgroup>{COLUNAS.map(c => <col key={c.coluna} style={c.largura ? { width: c.largura } : undefined} />)}</colgroup>;
}
const PONTO: Record<TomDaSituacao, string> = { verde: 'bg-emerald-600', ambar: 'bg-amber-500', cinza: 'bg-slate-400', azul: 'bg-blue-600' };
/* FOLHA-FONTE-UNICA-01: o pacote do contador inteiro (folhas, 13º, guias, o resumo) vai junto para a Caixa */
const REGRA_RECIBO: RegraDeAceite = { tipos: ['pdf'], tamanhoMaxBytes: 30 * 1024 * 1024, varios: true };
const valorOuTraco = (v: number | null) => (v == null ? '—' : n2(v));
const MOTIVO_LIGAR = 'Folha do mês: o lançamento entrou pelo favorecido';

export function AbaFolhaMes({ clienteId, onFicha }: { clienteId: string; onFicha: (id: string) => void }) {
  const hoje = hojeLocal();
  const [periodo, setPeriodo] = useState<Periodo>(() => mesUnico(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7))));
  const [tipo, setTipo] = useState<TipoDaFolha>('mensal');
  const competencia = competenciaDe(periodo.de.ano, periodo.de.mes);
  const { data: folha, isLoading, error } = useFolhaDoMes(clienteId, competencia, tipo);
  const { data: lista } = useFuncionarios(clienteId);
  const { fazendas } = useFazenda();
  const { clienteAtual } = useCliente();
  const codigo = useMemo(() => codigosDasFazendas(fazendas), [fazendas]);
  const atuacaoDe = useMemo(() => new Map((lista?.funcionarios ?? []).map(f => [f.id, f.atuacao])), [lista]);
  const api = useFolhaApi();
  const reler = useRelerFolha();
  const [erro, setErro] = useState<string | null>(null);
  /* FOLHA-FONTE-UNICA-01: os arquivos arrastados aqui vão para a Caixa (o mesmo caminho); fechada a Caixa, a Folha relê */
  const [naCaixa, setNaCaixa] = useState<File[] | null>(null);
  const [ligando, setLigando] = useState<{ linha: LinhaDoMes; ids: string[] } | null>(null);
  const [abrindo, setAbrindo] = useState<string | null>(null);
  /* a prévia do Confirmar / Reabrir na 3ª linha da faixa (o banco já disse que pode; o 2º clique grava) */
  const [previa, setPrevia] = useState<{ acao: 'confirmar'; frase: string } | { acao: 'reabrir'; motivo: string } | null>(null);
  const apiMes = useFolhaMesApi();
  const { ver, visualizador } = useVerDocumento(setErro);

  const linhas = folha?.linhas ?? [];
  /* FOLHA peça 4 (lote 119600) — o recibo do contador JÁ ANEXADO nos salários sem recibo da folha (nunca lido): a oferta "Aplicar" abre a MESMA
     prévia da Caixa; ao gravar, o PDF inteiro sai desses lançamentos (fica a página de cada um) e vira o documento do mês */
  const semRecibo = useMemo(() => new Set(linhas.filter(l => l.recibos.length === 0).flatMap(l => l.lancamentos.map(x => x.id))), [linhas]);
  const { data: anexos } = useQuery({ queryKey: ['folha', 'anexos', clienteId, competencia, tipo, [...semRecibo].sort().join(',')],
    enabled: !!apiMes.anexos && semRecibo.size > 0, queryFn: async () => { const r = await apiMes.anexos?.([...semRecibo]); return r?.ok ? r.dados ?? [] : []; } });
  const anexado = useMemo(() => (anexos ? reciboAnexadoDoMes(anexos, semRecibo) : null), [anexos, semRecibo]);
  const [doAnexo, setDoAnexo] = useState<EntradaDaFolha | null>(null);
  const abrirAnexado = async () => {
    if (!anexado) return;
    setErro(null);
    const bytes = await baixarArquivo(BUCKET_LANCAMENTO_DOCUMENTOS, anexado.url);
    if (!bytes) { setErro('Não consegui baixar o recibo anexado.'); return; }
    const lido = await lerReciboDoArquivo(new File([bytes], anexado.nome.toLowerCase().endsWith('.pdf') ? anexado.nome : `${anexado.nome}.pdf`, { type: 'application/pdf' }));
    if (lido.ok === false) { setErro(lido.frase); return; }
    setDoAnexo({ clienteId, entradaId: null, bytes: lido.bytes, nomeDoArquivo: lido.nome, folha: lido.folha, anexadoUrl: anexado.url });
  };
  const motivo = motivoParaNaoConfirmar(isLoading ? null : folha ?? null);
  const confirmada = estaConfirmada(folha);
  const docs = folha ? lugaresDosDocumentos(folha) : null;
  const t = folha?.totais;

  const receber = (arquivos: File[]) => { if (arquivos.length > 0) { setErro(null); setNaCaixa(arquivos); } };
  /* B3 "ligar": o lançamento que entrou pelo favorecido passa a ser DESTE funcionário — a prévia primeiro */
  const pedirLigar = async (l: LinhaDoMes) => {
    setErro(null);
    const ids = l.lancamentos.filter(x => !x.ligado).map(x => x.id);
    const r = await api.ligar(ids, l.funcionario_id, MOTIVO_LIGAR, true);
    if (!r.ok) { setErro(r.erro ?? 'Não consegui preparar a ligação.'); return; }
    setLigando({ linha: l, ids });
  };
  const preverConfirmar = async () => {
    setErro(null);
    const r = await apiMes.confirmar(clienteId, competencia, tipo, true);
    if (!r.ok) { setErro(r.erro ?? 'Não consegui preparar a confirmação.'); return; }
    const n = typeof r.dados?.pessoas === 'number' ? r.dados.pessoas : linhas.length;
    setPrevia({ acao: 'confirmar', frase: `Confirmar a folha de ${competenciaBR(competencia)} (${n} ${n === 1 ? 'pessoa' : 'pessoas'}, ${valorOuTraco(t?.recibo ?? null)})?` });
  };
  const gravarPrevia = async () => {
    if (!previa) return;
    setErro(null);
    if (previa.acao === 'confirmar') {
      const r = await apiMes.confirmar(clienteId, competencia, tipo, false);
      setPrevia(null);
      if (!r.ok) { setErro(r.erro ?? 'Não consegui confirmar. Nada foi gravado.'); return; }
    } else {
      const id = folha?.folha?.id;
      const m = previa.motivo.trim();
      if (!id || !m) return;
      const p = await apiMes.reabrir(id, m, true);
      if (!p.ok) { setErro(p.erro ?? 'Não consegui reabrir.'); return; }
      const r = await apiMes.reabrir(id, m, false);
      setPrevia(null);
      if (!r.ok) { setErro(r.erro ?? 'Não consegui reabrir. Nada foi gravado.'); return; }
    }
    void reler();
  };
  const ligar = async () => {
    if (!ligando) return;
    const r = await api.ligar(ligando.ids, ligando.linha.funcionario_id, MOTIVO_LIGAR, false);
    setLigando(null);
    if (!r.ok) { setErro(r.erro ?? 'Não consegui ligar. Nada foi gravado.'); return; }
    void reler();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2" data-testid="folha-aba-mes">
      <div className="flex shrink-0 flex-col gap-1.5 rounded-lg border bg-card px-2 py-1.5" data-testid="folha-mes-faixa">
        <div className="flex min-h-[30px] items-center gap-2">
          <div className="min-w-0 flex-1"><SeletorPeriodo modo="ano-mes" modoUnico periodo={periodo} onPeriodoChange={setPeriodo} /></div>
          <Segmentado altura={ALTURA_F} fonte={FONTE_F} valor={tipo} onEscolher={setTipo}
            opcoes={TIPOS_DA_FOLHA.map(o => ({ valor: o.valor, rotulo: <span className="inline-block w-[96px] text-center">{o.rotulo}</span> }))} />
          {/* FOLHA-EXPORTAR-01 — PDF e Excel do mês (só lê; lugar fixo de 96px) */}
          <ExportarFolhaMes clienteId={clienteId} clienteNome={clienteAtual?.nome ?? ''} folha={folha} funcionarios={lista?.funcionarios ?? []} codigo={codigo} onErro={setErro} />
        </div>
        {/* a 2ª linha cabe numa só de 1126px para cima; mais estreita, Arrastar e Confirmar descem para uma linha própria (antes passavam
            da borda e a página rolava de lado ao abrir a prévia — gate de deslocamento a 750/814/1000) */}
        <div className="flex min-h-[24px] flex-wrap items-center gap-1.5">
          {(docs ?? lugaresVazios).map(d => (
            <span key={d.chave} data-testid={`folha-mes-doc-${d.chave}`} title={`${d.rotulo}: ${d.detalhe}`}
              className={cn('inline-flex h-[24px] w-[132px] shrink-0 items-center gap-1.5 rounded-md border px-2', ROTULO_F,
                d.chegou ? 'border-border text-foreground' : 'border-dashed border-amber-300 bg-amber-50 text-amber-800')}>
              <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', d.chegou ? 'bg-emerald-600' : 'bg-amber-500')} />
              <span className="truncate">{d.rotulo}</span>
              <span className="ml-auto shrink-0 tabular-nums">{d.chegou ? (d.chave === 'recibos' ? d.detalhe : '✓') : '—'}</span>
            </span>
          ))}
          {/* Arrastar e Confirmar andam JUNTOS (descem juntos quando a linha não cabe) */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <AreaDeArquivo regra={REGRA_RECIBO} onArquivos={a => receber(a)} convite="Arrastar recibos do contador" detalhe=""
              className={cn(CONTROLE_F, 'w-[220px] shrink-0')} testId="folha-mes-arrastar" />
            {confirmada ? (
              <button type="button" className={cn(BOTAO_CONTORNO_F, 'w-[120px] shrink-0')} title={motivo ?? undefined}
                onClick={() => setPrevia({ acao: 'reabrir', motivo: '' })} data-testid="folha-mes-reabrir">Reabrir folha</button>
            ) : (
              <button type="button" disabled={!!motivo} title={motivo ?? 'tudo confere: confirmar a folha do mês'} className={cn(BOTAO_PRINCIPAL_F, 'w-[120px] shrink-0 disabled:pointer-events-none disabled:opacity-50')}
                onClick={() => void preverConfirmar()} data-testid="folha-mes-confirmar">Confirmar folha</button>
            )}
          </div>
        </div>
        {/* a 3ª linha tem 24px SEMPRE (a frase, a prévia com os botões, o motivo do reabrir): nada se desloca ao abrir a prévia */}
        <div className={cn('flex h-[24px] items-center gap-2', ROTULO_F)}>
          {previa ? (
            <span className="flex min-w-0 flex-1 items-center gap-2" data-testid="folha-mes-previa">
              {previa.acao === 'confirmar' ? <span className="truncate">{previa.frase}</span> : (
                <>
                  <span className="shrink-0">Reabrir: o motivo</span>
                  <Input value={previa.motivo} onChange={e => setPrevia({ acao: 'reabrir', motivo: e.target.value })} className={cn(CONTROLE_F, 'w-[260px]')}
                    placeholder="ex.: o contador corrigiu um recibo" data-testid="folha-mes-reabrir-motivo" />
                </>
              )}
              <button type="button" className={cn(BOTAO_PRINCIPAL_F, 'w-[90px] shrink-0 disabled:pointer-events-none disabled:opacity-50')} onClick={() => void gravarPrevia()}
                disabled={previa.acao === 'reabrir' && !previa.motivo.trim()} title={previa.acao === 'reabrir' && !previa.motivo.trim() ? 'escreva o motivo' : undefined}
                data-testid="folha-mes-previa-ok">{previa.acao === 'confirmar' ? 'Confirmar' : 'Reabrir'}</button>
              <button type="button" className={cn(BOTAO_CONTORNO_F, 'w-[80px] shrink-0')} onClick={() => setPrevia(null)}>Cancelar</button>
            </span>
          ) : ligando ? (
            <span className="flex min-w-0 flex-1 items-center gap-2" data-testid="folha-mes-ligar-previa">
              <span className="truncate">Ligar {ligando.ids.length} {ligando.ids.length === 1 ? 'lançamento' : 'lançamentos'} a {ligando.linha.nome}?</span>
              <button type="button" className={cn(BOTAO_PRINCIPAL_F, 'w-[90px] shrink-0')} onClick={() => void ligar()} data-testid="folha-mes-ligar-ok">Ligar</button>
              <button type="button" className={cn(BOTAO_CONTORNO_F, 'w-[80px] shrink-0')} onClick={() => setLigando(null)}>Cancelar</button>
            </span>
          ) : erro ? (
            <span className="min-w-0 flex-1 truncate text-red-700" title={erro} data-testid="folha-mes-erro">{erro}</span>
          ) : anexado && !confirmada ? (
            <span className="flex min-w-0 flex-1 items-center gap-2 text-amber-800" data-testid="folha-mes-anexado">
              <span className="truncate" title={`${anexado.nome} anexado em ${anexado.lancamentos.length} lançamentos, sem leitura: aplicar troca o previsto pelo líquido de cada um e deixa só a página dele`}>
                Recibo do contador anexado em {anexado.lancamentos.length} {anexado.lancamentos.length === 1 ? 'salário' : 'salários'} e não lido
              </span>
              <button type="button" className={cn(BOTAO_PRINCIPAL_F, 'w-[120px] shrink-0')} onClick={() => void abrirAnexado()} data-testid="folha-mes-anexado-aplicar">
                Ver e aplicar
              </button>
            </span>
          ) : (
            <span className="min-w-0 flex-1 truncate text-muted-foreground" title={folha ? fraseDoTipo(folha) : undefined} data-testid="folha-mes-frase">
              {folha ? fraseDoTipo(folha) : ''}
            </span>
          )}
          <span className={cn('max-w-[50%] shrink-0 truncate text-right', confirmada ? 'font-semibold text-emerald-700' : 'text-muted-foreground')}
            title={motivo ?? undefined} data-testid="folha-mes-motivo">{motivo ?? 'Tudo confere.'}</span>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <div className={QUADRO_REGUA}>
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-scroll" data-testid="folha-mes-rolagem">
            <table className="w-full table-fixed border-collapse" data-testid="folha-mes-tabela">
              <Colunas />
              <thead className="text-primary-foreground">
                <tr className="h-[22px]">
                  {COLUNAS.map(c => <th key={c.coluna} className={cn(TH_F, 'sticky top-0 z-10 bg-primary', c.direita ? 'text-right' : c.centro ? 'text-center' : 'text-left')}>{c.rotulo}</th>)}
                </tr>
              </thead>
              <tbody>
                {linhas.map(l => {
                  const s = situacaoDaLinha(l);
                  const at = atuacaoDe.get(l.funcionario_id) ?? [];
                  const pago = pagoEm(l);
                  const lanc = l.lancamentos[0]?.id ?? null;
                  return (
                    <tr key={l.funcionario_id} className={cn(LINHA_F, 'border-b border-border/40 hover:bg-muted/40')} data-testid="folha-mes-linha">
                      <td className={TD_F_TEXTO} title={l.vinculo_a_confirmar ? `${l.nome} · vínculo a confirmar` : l.nome}>
                        <button type="button" className="max-w-full truncate text-left hover:underline" onClick={() => onFicha(l.funcionario_id)}>{l.nome}</button>
                      </td>
                      <td className={cn(TD_F_TEXTO, at.length === 0 && 'text-muted-foreground')} title={tituloDaFazenda(at, codigo) || undefined} data-testid="folha-mes-fazenda">{rotuloDaFazenda(at, codigo)}</td>
                      <td className={cn(TD_F_NUM, l.previsto == null && 'text-muted-foreground')}>{valorOuTraco(l.previsto)}</td>
                      <td className={cn(TD_F_NUM, l.recibo == null && 'text-muted-foreground')}>{valorOuTraco(l.recibo)}</td>
                      <td className={cn(TD_F_NUM, l.diferenca ? 'text-amber-700' : 'text-muted-foreground')}>
                        {l.diferenca == null || l.diferenca === 0 ? '—' : `${l.diferenca > 0 ? '+' : ''}${n2(l.diferenca)}`}
                      </td>
                      <td className={cn(TD_F_DATA, 'text-center', !pago && 'text-muted-foreground')} data-testid="folha-mes-pago-em">{pago ? dataBR(pago) : '—'}</td>
                      <td className={TD_F} title={s.texto}>
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><span className={cn('h-1.5 w-1.5 rounded-full', PONTO[s.tom])} />{s.texto}</span>
                      </td>
                      {/* o "ligar" fica no lugar dele; o resto em palavra curta que cabe (`faltaCurta`), a frase inteira no `title` */}
                      <td className={cn(TD_F, !l.falta_frase && 'text-muted-foreground')} title={l.falta_frase ?? undefined} data-testid="folha-mes-falta">
                        <div className="flex min-w-0 items-center whitespace-nowrap">
                          {l.falta.includes('ligar') && (
                            <button type="button" className="mr-1 flex-none font-semibold text-primary hover:underline" onClick={() => void pedirLigar(l)} data-testid="folha-mes-ligar">ligar</button>
                          )}
                          <span className="min-w-0 truncate">{l.falta_frase ? faltaCurta(l.falta) : '—'}</span>
                        </div>
                      </td>
                      <td className={cn(TD_F, 'px-0')}>
                        <span className="flex items-center justify-center gap-1">
                          <span className="inline-flex w-[16px] justify-center">
                            {l.recibos.length > 0 && (
                              <button type="button" className="inline-flex items-center text-primary" aria-label="ver o recibo"
                                title={`ver o recibo${l.recibos.length > 1 ? ` (${l.recibos.length})` : ''}: ${l.recibos.map(r => r.nome).join(' · ')}`}
                                onClick={() => void ver(l.recibos[0].bucket, l.recibos[0].storage_path, l.recibos[0].nome)} data-testid="folha-mes-ver-recibo">
                                <FileText className="h-3 w-3" />
                              </button>
                            )}
                          </span>
                          <span className="inline-flex w-[16px] justify-center">
                            {lanc && (
                              <button type="button" className="inline-flex items-center text-primary" onClick={() => setAbrindo(lanc)} aria-label="abrir o lançamento"
                                title={l.lancamentos.length > 1 ? `${l.lancamentos.length} lançamentos — abre o 1º` : 'abrir o lançamento'} data-testid="folha-mes-abrir">
                                <ExternalLink className="h-3 w-3" />
                              </button>
                            )}
                          </span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {linhas.length === 0 && (
                  <tr className={LINHA_F}>
                    <td colSpan={COLUNAS.length} className={cn(TD_F, 'py-6 text-center text-muted-foreground')}>
                      {isLoading ? 'Carregando…' : error ? 'Não consegui ler a folha do mês. Tente de novo.' : 'Ninguém nesta folha.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className={cn(RODAPE_REGUA, 'overflow-x-hidden overflow-y-scroll')} data-testid="folha-mes-rodape">
            <table className="w-full table-fixed border-collapse">
              <Colunas />
              <tbody>
                <tr className={LINHA_RODAPE_F}>
                  <td colSpan={2} className="truncate px-1" title={t ? `${t.pessoas} funcionários · ${t.confere} conferem` : undefined}>
                    {t ? `${t.pessoas.toLocaleString('pt-BR')} ${t.pessoas === 1 ? 'funcionário' : 'funcionários'}` : ''}
                  </td>
                  <td className="whitespace-nowrap px-1 text-right tabular-nums">{t ? valorOuTraco(t.previsto) : ''}</td>
                  <td className="whitespace-nowrap px-1 text-right tabular-nums">{t ? valorOuTraco(t.recibo) : ''}</td>
                  <td className="whitespace-nowrap px-1 text-right tabular-nums">{t && t.diferenca ? n2(t.diferenca) : '—'}</td>
                  <td />
                  <td colSpan={3} className="truncate px-1 text-[10px] font-normal" data-testid="folha-mes-contagem"
                    title={t ? `${t.confere} conferem · ${t.diferencas} com diferença · ${t.sem_recibo} sem recibo · ${t.a_conferir} a conferir · ${t.sem_previsto} sem previsto` : undefined}>
                    {t && <>
                      <TextoReservado texto={`${t.confere}`} reserva="99" /> conferem · <TextoReservado texto={`${t.diferencas}`} reserva="99" /> com diferença ·{' '}
                      <TextoReservado texto={`${t.sem_recibo}`} reserva="99" /> sem recibo
                    </>}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {visualizador}
      {abrindo && <LancamentoDaFolha lancamentoId={abrindo} aoFechar={() => setAbrindo(null)} onAbrirFuncionario={id => { setAbrindo(null); onFicha(id); }} />}
      {doAnexo && (
        <FolhaDaCaixaDialog entrada={doAnexo} clienteNome={clienteAtual?.nome ?? null} aoFechar={() => { setDoAnexo(null); void reler(); }} />
      )}
      {naCaixa && (
        <CaixaDeBoletosDialog clienteId={clienteId} arquivosIniciais={naCaixa} aoFechar={() => { setNaCaixa(null); void reler(); }} />
      )}
    </div>
  );
}

/* enquanto lê: os 4 lugares já no lugar (nada se desloca quando a resposta chega) */
const lugaresVazios = [
  { chave: 'espelho', rotulo: 'Espelho da folha', chegou: false, detalhe: '…' },
  { chave: 'recibos', rotulo: 'Recibos', chegou: false, detalhe: '…' },
  { chave: 'guia_fgts', rotulo: 'Guia FGTS', chegou: false, detalhe: '…' },
  { chave: 'guia_inss', rotulo: 'Guia INSS', chegou: false, detalhe: '…' },
];
