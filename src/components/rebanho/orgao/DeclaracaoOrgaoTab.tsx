/**
 * REBANHO-ORGAO-01 (F3 v3) — Produção › Rebanho › Declaração ao órgão. Mock v3 APROVADO (Gabriel 27/11): `ui-validar/rebanho-orgao-01-ref/
 * mock-v3-sugestao.html`. O estado e os gestos: `useDeclaracaoOrgao`; a conta: `propostaDaDeclaracao` (F2, uma só para a tela e o relatório).
 *   · Etapa = Ano + mês (maio/novembro), INDEPENDENTE da fazenda; a encerrada (ou a fazenda declarada) abre SÓ LEITURA, com os números
 *     congelados e o comprovante.
 *   · Fazenda = o seletor da casa com busca, com o status de cada uma (a declarar · declarada · sem rebanho); a sem rebanho mostra o
 *     estado vazio DENTRO do quadro (nada some, nada trava).
 *   · Órgão × sistema NA MESMA DATA (a do comprovante). O que não fecha fica em vermelho com ⓘ → o modal das causas (nunca sugere morte;
 *     a quantidade da GTA/nota diferente do embarque manda retificar a GTA e acertar a nota).
 *   · Exportar ▾ Excel/PDF = o relatório de sugestão para o declarante. NADA É DECLARADO PELO SISTEMA; "Marcar como declarado" é discreto,
 *     depois do relatório (congela + comprovante; desfazer pede motivo).
 * ⚠ Sem número = "—" (nunca 0). Editado = amarelo + ↺. Layout fixo: `colgroup` em px; lado direito 300px; cabeçalho e total presos.
 */
import { Fragment, useState, type ReactNode } from 'react';
import { useCliente } from '@/contexts/ClienteContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Paperclip } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { VisualizadorDeDocumento } from '@/components/financeiro-v2/VisualizadorDeDocumento';
import { documentosDaDeclaracao, type DocumentoDaDeclaracao } from '@/lib/rebanho/orgao/documentosDaDeclaracao';
import { Segmentado } from '@/components/ui/segmentado';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { AreaDeArquivo } from '@/components/ui/area-de-arquivo';
import { DatePicker } from '@/components/ui/date-picker';
import { useSoltarArquivo } from '@/lib/arquivo/useSoltarArquivo';
import { CampoNumeroComConta } from '@/components/ui/campo-numero-com-conta';
import { ConfirmarComMotivo } from '@/components/ui/confirmar-com-motivo';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { TD_REGUA, TD_REGUA_NUM, TH_REGUA } from '@/components/ui/regua-tabela';
import { cn } from '@/lib/utils';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { extrairLinhasPdf } from '@/lib/oc/leitura/linhasDoPdf';
import type { RegraDeAceite } from '@/lib/arquivo/aceitarArquivo';
import { useDeclaracaoOrgao, type DaFazenda, type LerLinhasDoPdf } from '@/hooks/useDeclaracaoOrgao';
import type { DeclaracaoApi } from '@/lib/rebanho/orgao/declaracaoApi';
import { FAIXAS, ROTULO_DA_FAIXA, rotuloDoBloco, type Sexo } from '@/lib/rebanho/orgao/tipos';
import type { Explicacao, GrupoDoSistema, LinhaDaProposta } from '@/lib/rebanho/orgao/propostaDaDeclaracao';
import { diasAte, prazoDaEtapa, type CelulaEditavel } from '@/lib/rebanho/orgao/montarDeclaracao';
import { ROTULO_DO_STATUS, type StatusDaFazenda } from '@/lib/rebanho/orgao/etapaDaTela';
import { abrirRelatorioPdf, baixarRelatorioExcel, baixarRelatorioPdf, type Relatorio } from '@/lib/rebanho/orgao/relatorioDaDeclaracao';
import { EnviarArquivoDialog } from '@/components/envio/EnviarArquivoDialog';
import { useContabilidade } from '@/hooks/useContabilidade';
import { contatosDoEnvio } from '@/lib/contabil/contabil';
import type { ContabilApi } from '@/lib/contabil/contabilApi';
import { AREA_DA_TELA, type Destinatario } from '@/lib/envio/envioDeArquivo';
import { declaradaForaDoPrazo, ROTULO_DO_FLUXO, type EstadoDoFluxo } from '@/lib/rebanho/orgao/fluxoDaDeclaracao';
import { acimaDoIndice, type RegrasDoOrgao } from '@/lib/rebanho/orgao/regrasDoOrgao';

const REGRA_DO_PDF: RegraDeAceite = { tipos: ['pdf'], tamanhoMaxBytes: 10 * 1024 * 1024 };
const lerPdfDoApp: LerLinhasDoPdf = async (f) => (await extrairLinhasPdf(f)).linhas;
const dataBR = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');
const n0 = (v: number | null | undefined) => (v === null || v === undefined ? '—' : v.toLocaleString('pt-BR'));
const comSinal = (v: number) => (v > 0 ? `+${v.toLocaleString('pt-BR')}` : v.toLocaleString('pt-BR'));
const NOME: Record<Sexo, string> = { F: 'Fêmea', M: 'Macho' };
const GRUPO: Record<Sexo, string> = { F: 'Fêmeas', M: 'Machos' };
/* as colunas do mock v3 (somam 756px) */
/* Gabriel 28/11: Consumo separado de Mortes (11 colunas); as editáveis em 62 px (campo de 42) para caber em 1126 */
const COLS = [38, 110, 48, 62, 62, 62, 62, 40, 54, 52, 42];   // a Faixa cabe "acima de 36 meses ⚠" numa linha (mesma largura total)
const LARGURA = COLS.reduce((a, c) => a + c, 0);
const TH = cn(TH_REGUA, 'sticky top-0 z-10 bg-primary text-center');
/* Gabriel 29/11: TODAS as colunas numéricas centralizadas; a coluna do ÓRGÃO em cinza (é o real do órgão, não se edita) */
const NUM = cn(TD_REGUA_NUM, 'text-center');
const ORGAO = 'bg-slate-200/70';
const COR_DO_STATUS: Record<StatusDaFazenda, string> = {
  a_declarar: 'bg-amber-100 text-amber-900', declarada: 'bg-emerald-100 text-emerald-800', sem_rebanho: 'bg-slate-200 text-slate-600',
};
const CLASSE: Record<Explicacao['classe'], string> = {
  a: 'morte/consumo não declarado', b: 'contagem sem registro', c: 'saída sem eGTA', d: 'sexo declarado antes', e: 'GTA/nota ≠ embarque',
};
const faixaDoGrupo = (g: GrupoDoSistema) => rotuloDoBloco(g.de, g.ate);
/* o que o SISTEMA põe em cada bloco da comparação (Gabriel 28/11: 0-12 · 13-36 · 37+; a declaração segue nas 4 faixas do órgão) */
const COMPOSICAO: Record<Sexo, Record<'ate36' | 'acima36', string>> = {
  F: { ate36: 'desmama com mais de 12 meses + novilhas', acima36: 'vacas (a vaca primípara com menos de 36 meses conta aqui no sistema; no órgão pode estar em 25 a 36)' },
  M: { ate36: 'desmama com mais de 12 meses + garrotes', acima36: 'bois e touros' },
};
const composicaoDoBloco = (s: Sexo, g: GrupoDoSistema): string | undefined =>
  g.de === 0 ? undefined : g.de === 1 && g.ate === 3
    ? `13 meses ou mais no sistema: a fazenda não separa novilhas de vacas no mapa (desmama com mais de 12 meses + vacas) — a diferença é das fêmeas adultas juntas`
    : g.de === 3 ? `acima de 36 meses no sistema: ${COMPOSICAO[s].acima36}` : `${rotuloDoBloco(g.de, g.ate)} no sistema: ${COMPOSICAO[s].ate36} (o sistema não separa 13-24 de 25-36: a diferença é do bloco)`;
const difs = (f: DaFazenda) => (f.proposta ? (['F', 'M'] as const).flatMap((s) => (f.proposta?.sistema[s] ?? [])
  .filter((g) => g.dif !== null && g.dif !== 0).map((g) => ({ s, g }))) : []);
const causasDe = (f: DaFazenda, s: Sexo) => f.explicacoes.filter((x) => x.sexo === s || x.sexo === null);

/** A tela do menu: o cliente vem do contexto. */
export function DeclaracaoOrgaoTab() {
  const { clienteAtual, isAdmin } = useCliente();
  return <DeclaracaoOrgao clienteId={clienteAtual?.id ?? null} clienteNome={clienteAtual?.nome ?? ''} admin={!!isAdmin} />;
}

/** A tela de verdade (monta isolada na bancada e no teste: a API, o leitor do PDF e o "hoje" injetáveis). */
export function DeclaracaoOrgao(props: { clienteId: string | null; clienteNome: string; api?: DeclaracaoApi; lerPdf?: LerLinhasDoPdf; hoje?: string; admin?: boolean; contabil?: ContabilApi }) {
  const { clienteId, clienteNome } = props;
  const hoje = props.hoje ?? hojeLocal();
  const d = useDeclaracaoOrgao({ clienteId, hoje, api: props.api, lerPdf: props.lerPdf ?? lerPdfDoApp });
  /* CONTADOR-CONTATOS-01: o escritório e os contatos do cliente — o "Para" do envio já vem com o contato de Rebanho */
  const contabil = useContabilidade(clienteId, props.contabil);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [frase, setFrase] = useState<string | null>(null);
  /* CONTADOR-CONTATOS-01: o modal único de envio (Exportar ▾ › Enviar ao contador / Enviar para…; o "ao contador" do passo 4 é o mesmo) */
  const [envio, setEnvio] = useState<'contador' | 'outro' | null>(null);
  const [causa, setCausa] = useState<{ s: Sexo; g: GrupoDoSistema } | null>(null);
  const atual = d.porFazenda.find((f) => f.fazenda.id === escolhida) ?? d.porFazenda.find((f) => f.status === 'a_declarar') ?? d.porFazenda[0] ?? null;
  /* IAGRO-ENCERRADA-COMPROVANTE (Chat 01/12 08:00): na etapa encerrada, a fazenda ainda não declarada ACEITA o comprovante da declaração
     feita no órgão (registro do que já aconteceu); declarar pelo sistema segue bloqueado */
  const aceitaComprovante = !!atual && (!atual.soLeitura || (d.encerrada && atual.declaracao?.status !== 'declarada'));
  /* arrastar o PDF sobre o corpo da tela (antes de qualquer retorno: é hook) */
  const soltarNaTela = useSoltarArquivo({ regra: REGRA_DO_PDF, desabilitado: !!d.ocupado,
    onArquivos: (arqs) => { if (arqs[0] && atual && aceitaComprovante) { setFrase(null); void d.soltarPdf(atual.fazenda.id, arqs[0]).then(setFrase); } } });

  if (!clienteId) return <Vazio texto="Escolha o cliente." />;
  if (d.erro) return <Vazio texto={d.erro} />;
  if (d.carregando) return <Vazio texto="Carregando…" />;
  if (!d.uf) return <Vazio texto="Nenhuma fazenda tem a UF no cadastro: cadastre a UF para ver a etapa do órgão." />;
  if (!d.ano || !d.mes) return <Vazio texto={`Sem etapa de declaração cadastrada para ${d.uf}.`} />;

  const etapa = d.etapa;
  const prazo = etapa ? prazoDaEtapa(etapa) : null;
  const faltam = prazo ? diasAte(hoje, prazo) : null;
  const orgao = etapa ? `${etapa.orgao} (${etapa.uf})` : d.uf;
  const rotuloEtapa = `${d.mes}/${d.ano}`;
  const agir = (p: Promise<string | null>) => { setFrase(null); void p.then(setFrase); };
  const declarada = atual?.declaracao?.status === 'declarada';
  const mm = (d.etapa?.fim ?? hoje).slice(0, 7);
  const relatorioDe = (so?: string): Relatorio => ({ cliente: clienteNome, etapa: rotuloEtapa, orgao, emitidoEm: dataBR(hoje),
    mesCurto: `${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(mm.slice(5, 7)) - 1] ?? '—'}/${mm.slice(2, 4)}`,
    fazendas: d.porFazenda.filter((f) => f.proposta && (!so || f.fazenda.id === so))
      .map((f) => ({ nome: f.fazenda.nome, dataDoSaldo: f.comprovante ? dataBR(f.dataDosNumeros) : null, proposta: f.proposta, explicacoes: f.explicacoes })) });
  /* Gabriel 28/11: sem "Sugestão" no nome */
  const nomeDoArquivo = `Evolucao_rebanho_${mm}_${clienteNome.replace(/[^\p{L}\p{N}]+/gu, '_')}`;
  /* REGISTRAR a evolução: grava esta versão e ABRE o PDF desta fazenda (sem baixar) */
  const registrarEAbrir = (fazendaId: string) => {   // registra ESTA fazenda; o PDF leva todas
    setFrase(null);
    void d.registrar(fazendaId).then(async (fr) => {
      setFrase(fr);
      if (fr) return;
      /* Chat 29/11 10:48: o PDF é o do mock v4 — as fazendas do cliente juntas numa página (a registrada não sai sozinha) */
      await abrirRelatorioPdf(`${nomeDoArquivo}.pdf`, relatorioDe())
        .catch((e: unknown) => { console.error('[declaração ao órgão] pdf', e); setFrase('Registrada. Não consegui abrir o PDF: use Exportar ▾ PDF.'); });
    });
  };
  /* o texto padrão do envio (editável no modal): a etapa, o cliente, as fazendas do PDF e o prazo */
  const comProposta = d.porFazenda.filter((f) => f.proposta);
  const nFazendas = comProposta.length;
  const textoDoEnvio = (para: readonly Destinatario[]) => {
    const nomes = para.map((x) => x.nome?.trim()).filter((x): x is string => !!x);
    return [`Olá${nomes.length ? `, ${nomes.join(' e ')}` : ''}.`, '',
      `Segue a evolução do rebanho da etapa de ${rotuloEtapa} (${orgao}) de ${clienteNome} — ${comProposta.map((f) => f.fazenda.nome).join(', ') || '—'}${prazo ? ` — para a declaração até ${dataBR(prazo)}` : ''}.`,
      'As trocas de faixa em itálico foram estimadas pelo tempo (o mapa não separa aquelas faixas).', '',
      'Qualquer dúvida, é só responder este e-mail.'].join('\n');
  };
  const exportar = (tipo: 'excel' | 'pdf') => {
    const r = relatorioDe();
    const nome = nomeDoArquivo;
    agir((tipo === 'excel' ? baixarRelatorioExcel(`${nome}.xlsx`, r) : baixarRelatorioPdf(`${nome}.pdf`, r))
      .then(() => null, (e: unknown) => { console.error('[declaração ao órgão] relatório', e); return 'Não consegui gerar o relatório. Tente de novo.'; }));
  };
  const pill = declarada ? `declarada em ${dataBR(atual?.declaracao?.declaradaEm?.slice(0, 10))} · só leitura`
    : d.encerrada ? `etapa encerrada em ${dataBR(prazo)} · só leitura`
    : faltam === null ? 'sem etapa no calendário' : faltam >= 0 ? `prazo ${dataBR(prazo).slice(0, 5)} · faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`
    : `venceu há ${-faltam} ${faltam === -1 ? 'dia' : 'dias'}`;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-3 text-[11px]" data-testid="declaracao-orgao">
      <div className="flex h-[40px] shrink-0 items-center gap-3 rounded-md bg-primary px-3 text-primary-foreground">
        <span className="shrink-0 text-[13px] font-semibold">Declaração do rebanho</span>
        <ComoFazer regras={d.regras} admin={!!props.admin} ocupado={!!d.ocupado} aoGravar={(c) => agir(d.gravarRegras(c))} />
        <span className="min-w-0 flex-1 truncate" title={`${clienteNome} · ${orgao} · etapa de ${rotuloEtapa}`}>{clienteNome} · {orgao} · etapa de {rotuloEtapa}</span>
        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', declarada || d.encerrada ? 'bg-slate-200 text-slate-700' : 'bg-amber-300 text-amber-950')}
          data-testid="prazo">{pill}</span>
      </div>

      <div className="flex h-[28px] shrink-0 items-center gap-2">
        <span className="shrink-0 text-[10px] text-muted-foreground">Etapa</span>
        <div className="w-[76px] shrink-0" data-testid="seletor-ano">
          <SearchableSelect value={d.ano} onValueChange={(v) => { d.escolherEtapa(v, d.mes ?? ''); setFrase(null); }} semTodos
            options={d.anos.map((a) => ({ value: a, label: a }))} triggerClassName="h-[26px] text-[10.5px]" />
        </div>
        <Segmentado valor={d.mes} onEscolher={(m) => { d.escolherEtapa(d.ano ?? '', m); setFrase(null); }}
          opcoes={d.meses.map((m) => ({ valor: m, rotulo: m }))} />
        <span className="shrink-0 text-[10px] text-muted-foreground">Fazenda</span>
        <div className="flex w-[260px] shrink-0 items-center gap-1" data-testid="seletor-fazenda">
          <div className="min-w-0 flex-1">
            <SearchableSelect value={atual?.fazenda.id ?? ''} onValueChange={(v) => { setEscolhida(v); setFrase(null); }} semTodos placeholder="Fazenda"
              options={d.porFazenda.map((f) => ({ value: f.fazenda.id, label: f.fazenda.nome, hint: ROTULO_DO_STATUS[f.status] }))}
              triggerClassName="h-[26px] text-[10.5px] font-semibold" nomeInteiro />
          </div>
          {atual && <span className={cn('w-[70px] shrink-0 rounded-full py-px text-center text-[9.5px] font-semibold',
            atual.status === 'sem_rebanho' ? COR_DO_STATUS[atual.status] : COR_DO_FLUXO[atual.fluxo])}
            data-testid="status-da-fazenda">{atual.status === 'sem_rebanho' ? ROTULO_DO_STATUS[atual.status] : ROTULO_DO_FLUXO[atual.fluxo]}</span>}
        </div>
        {atual && <ChipDivergencias f={atual} />}
        <span className="shrink-0 whitespace-nowrap text-[10px] text-muted-foreground" data-testid="fora-da-uf" title={d.foraDaUf.length ? `fora desta UF: ${d.foraDaUf.map((f) => `${f.nome} (${f.uf ?? 'sem UF — cadastre'})`).join(', ')}` : undefined}>
          {d.foraDaUf.length > 0 ? `${d.foraDaUf.length} fora da UF` : ''}
        </span>
        <span className="min-w-0 flex-1" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-[26px] shrink-0 text-[10.5px]" disabled={!d.porFazenda.some((f) => f.proposta)} data-testid="exportar">Exportar ▾</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[270px]">
            <DropdownMenuItem onSelect={() => exportar('excel')} data-testid="exportar-excel">
              <span className="flex flex-col"><span>Relatório de sugestão · Excel</span><span className="opacity-75">.xlsx · uma aba por fazenda + diferenças</span></span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => exportar('pdf')} data-testid="exportar-pdf">
              <span className="flex flex-col"><span>Relatório de sugestão · PDF</span><span className="opacity-75">para o contador ou o declarante</span></span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setEnvio('contador')} data-testid="exportar-enviar-contador">
              <span className="flex flex-col"><span>Enviar ao contador…</span><span className="opacity-75">o PDF, para o contato de Rebanho do escritório</span></span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setEnvio('outro')} data-testid="exportar-enviar-outro">
              <span className="flex flex-col"><span>Enviar para…</span><span className="opacity-75">outro contato ou um e-mail digitado</span></span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <EnviarArquivoDialog aberto={envio !== null} aoFechar={() => setEnvio(null)} modo={envio ?? 'contador'} area={AREA_DA_TELA['declaracao-orgao']}
          contatos={contatosDoEnvio(contabil.dados?.contatos ?? [])} escritorio={contabil.dados?.escritorio?.nome ?? null}
          assunto={`Evolução do rebanho ${rotuloEtapa} — ${clienteNome} · ${nFazendas} ${nFazendas === 1 ? 'fazenda' : 'fazendas'}`}
          texto={(para: readonly Destinatario[]) => textoDoEnvio(para)}
          arquivo={{ nome: `${nomeDoArquivo}.pdf`, descricao: `Evolução do rebanho ${rotuloEtapa}`, baixar: () => baixarRelatorioPdf(`${nomeDoArquivo}.pdf`, relatorioDe()) }}
          aoMarcarEnviada={(para) => d.marcarEnviada(para)}
          motivoSemMarcar={d.encerrada ? 'etapa encerrada' : d.porFazenda.some((f) => f.fluxo === 'registrada' || f.fluxo === 'enviada') ? null : 'registre a evolução antes'} />
      </div>

      {!etapa || !atual ? <Vazio texto={!etapa ? `Sem etapa de ${rotuloEtapa} no calendário de ${d.uf}.` : `Nenhuma fazenda em ${d.uf}.`} /> : (
        <>
          {/* UMA linha de 28 px (Gabriel 28/11: a tela não rola): os 4 passos à esquerda (o detalhe no title) e, à direita, na largura da
              coluna de cards, o lugar de soltar o PDF (ou o "Só leitura"). Arrastar o PDF em qualquer lugar da tela também vale. */}
          <div className="flex h-[28px] shrink-0 items-center gap-2">
            <Passos f={atual} encerrada={d.encerrada} semDesde={!d.desde.data}
              fluxo={<FluxoDaEtapa f={atual} ocupado={!!d.ocupado} aoRegistrar={() => registrarEAbrir(atual.fazenda.id)}
                aoEnviar={(destino) => { if (destino === 'contador') setEnvio('contador'); else agir(d.enviar(atual.fazenda.id, destino)); }}
                aoImportar={(arq) => agir(d.soltarPdf(atual.fazenda.id, arq))} />} />
            {/* a data da última declaração (o "desde"): sozinha pela ordem da regra, ou digitada; vazia = âmbar "informe a data" */}
            <div className="flex h-[28px] shrink-0 items-center gap-1.5" data-testid="ultima-declaracao"
              title={d.desde.data ? `de onde veio: ${d.desde.detalhe ?? '—'} · vale para as fazendas desta etapa · muda com trilha`
                : 'informe a data da última declaração (a do Comprovante da Declaração de maio), ou solte o comprovante da declaração / o extrato'}>
              <span className={cn('whitespace-nowrap text-[10px]', d.desde.data ? 'text-muted-foreground' : 'font-semibold text-amber-700')}>Última declaração</span>
              <div className={cn('w-[104px] rounded-md', !d.desde.data && 'ring-1 ring-amber-500')}>
                <DatePicker value={d.desde.data ?? ''} size="compact" disabled={!!d.ocupado || atual.soLeitura} data-testid="campo-ultima-declaracao"
                  onChange={(v) => { if (v !== (d.desde.data ?? '')) agir(d.informarUltima(atual.fazenda.id, v || null)); }} />
              </div>
            </div>
            <ClipeDaDeclaracao docs={documentosDaDeclaracao(atual.declaracao, { comprovante: !!atual.comprovante, extrato: !!atual.extrato })}
              ocupado={!!d.ocupado} bytesDe={d.bytesDoPdf} aoFrase={setFrase}
              aoDesfazer={(q, caminho) => agir(d.desfazerPdf(atual.fazenda.id, q, caminho))}
              aoAnexarLaudo={atual.soLeitura ? undefined : (arq) => agir(d.anexarLaudo(atual.fazenda.id, arq))} />
            {atual.soLeitura && !aceitaComprovante ? (
              <div className="flex h-[28px] w-[180px] shrink-0 items-center gap-2 rounded-md border bg-slate-100 px-2 text-[10px]" data-testid="faixa-so-leitura"
                title={declarada ? `declarada em ${dataBR(atual.declaracao?.declaradaEm?.slice(0, 10))} · os números desta etapa estão congelados`
                  : `etapa encerrada em ${dataBR(prazo)} · sem declaração marcada no sistema para ${atual.fazenda.nome}`}>
                <b className="shrink-0 font-semibold">Só leitura</b>
                <span className="min-w-0 flex-1" aria-hidden />
                {(atual.declaracao?.comprovanteArquivo || atual.declaracao?.saldoArquivo) && (
                  <button type="button" className="shrink-0 text-blue-700 hover:underline" onClick={() => agir(d.abrirComprovante(atual.fazenda.id))}
                    data-testid="abrir-comprovante">{atual.declaracao?.comprovanteArquivo ? 'comprovante ↗' : 'saldo ↗'}</button>
                )}
              </div>
            ) : (
              <AreaDeArquivo regra={REGRA_DO_PDF} className="h-[28px] w-[180px] shrink-0" testId="soltar-pdf-orgao" inputTestId="input-pdf-orgao"
                convite={atual.soLeitura ? 'Soltar comprovante' : 'Soltar PDF'} detalhe=""
                desabilitado={!!d.ocupado} motivoDesabilitado="Gravando…"
                onArquivos={(arqs) => { if (arqs[0]) agir(d.soltarPdf(atual.fazenda.id, arqs[0])); }} />
            )}
          </div>
          {/* arrastar o PDF sobre a tabela ou os cards também vale (o gesto do sistema, `useSoltarArquivo`; fora da área pequena, sem repetir) */}
          <div className={cn('grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_300px] gap-3 rounded-lg', soltarNaTela.sobre && 'ring-2 ring-emerald-500')}
            data-testid="corpo-solta-pdf" {...(aceitaComprovante ? soltarNaTela.alvo : {})}>
            {/* Gabriel 29/11 09:35: a TABELA NÃO ROLA — as linhas são fixas (2 sexos × 4 faixas + subtotais + Total): a altura é a do conteúdo.
                À direita: o "A declarar", a Brucelose (2 linhas) e as Diferenças (a lista rola dentro do card dela, se precisar) */}
            <div className="flex min-h-0 min-w-0 flex-col">
              <Quadro f={atual} encerrada={d.encerrada} semDesde={!d.desde.data} ocupado={!!d.ocupado} regras={d.regras} aoEditar={(c, v) => agir(d.editar(atual.fazenda.id, c, v))}
                aoCausa={(s, g) => setCausa({ s, g })} />
            </div>
            <div className="flex min-h-0 min-w-0 flex-col gap-2 overflow-hidden" data-testid="coluna-direita">
              <Sugestao f={atual} ocupado={!!d.ocupado} aoDesfazer={(m) => agir(d.desfazer(atual.fazenda.id, m))} />
              <CardBrucelose f={atual} />
              <Diferencas f={atual} aoCausa={(s, g) => setCausa({ s, g })} />
            </div>
          </div>
          <ModalDaCausa f={atual} aberto={causa} aoFechar={() => setCausa(null)}
            aoEditar={(s) => { setCausa(null); document.querySelector<HTMLInputElement>(`[data-testid="mc-${s}-3"] input`)?.focus(); }} />
        </>
      )}
      {/* IAGRO-DECLARACAO-REGISTRADA: a frase do gesto é âmbar (o cinza de 10px passava despercebido — "sem comprovante lido" sem motivo) */}
      <div className="h-[16px] shrink-0 truncate text-[10px] font-medium text-amber-700" data-testid="frase-da-declaracao" title={frase ?? undefined}>{frase ?? ''}</div>
    </div>
  );
}

/* ═══ o clipe dos PDFs soltos (Gabriel 28/11): o número de arquivos → minimodal Tipo · arquivo · data · lido · Ver · Baixar · Desfazer ═══ */
const COLS_CLIPE = [150, 118, 72, 44, 30, 40, 52];
function ClipeDaDeclaracao({ docs, ocupado, bytesDe, aoFrase, aoDesfazer, aoAnexarLaudo }: {
  docs: DocumentoDaDeclaracao[]; ocupado: boolean; bytesDe: (caminho: string) => Promise<ArrayBuffer | null>;
  aoFrase: (f: string | null) => void; aoDesfazer: (q: 'saldo' | 'extrato' | 'declaracao_anterior' | 'laudo', caminho: string) => void;
  aoAnexarLaudo?: (arq: File) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [vendo, setVendo] = useState<{ bytes: ArrayBuffer; nome: string } | null>(null);
  const blob = (b: ArrayBuffer) => URL.createObjectURL(new Blob([b], { type: 'application/pdf' }));
  const baixarBytes = (b: ArrayBuffer, nome: string) => {
    if (typeof URL.createObjectURL !== 'function') return;
    const u = blob(b); const a = document.createElement('a');
    a.href = u; a.download = nome; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60_000);
  };
  const pegar = async (doc: DocumentoDaDeclaracao) => {
    const b = await bytesDe(doc.caminho);
    if (!b) aoFrase('Não consegui abrir o arquivo. Tente de novo.');
    return b;
  };
  const LINK = 'text-blue-700 hover:underline disabled:text-muted-foreground disabled:no-underline';
  return (
    <>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <button type="button" className="flex h-[28px] w-[40px] shrink-0 items-center justify-center gap-0.5 rounded-md border bg-card text-[#41506a] hover:bg-[#e7eef8] disabled:opacity-50"
            disabled={docs.length === 0 && !aoAnexarLaudo} data-testid="clipe-declaracao"
            title={docs.length ? `${docs.length} ${docs.length === 1 ? 'PDF guardado' : 'PDFs guardados'} nesta etapa · clique para ver` : 'nenhum PDF guardado nesta etapa'}>
            <Paperclip className="h-3 w-3" aria-hidden />
            <b className="w-[10px] text-[10px] tabular-nums" data-testid="clipe-declaracao-numero">{docs.length || ''}</b>
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={2} className="w-[516px] p-1" data-testid="clipe-declaracao-lista">
          <div className="px-1.5 pb-[3px] pt-0.5 text-[10px] text-muted-foreground">{docs.length} {docs.length === 1 ? 'PDF' : 'PDFs'} desta fazenda nesta etapa</div>
          <table className="table-fixed border-separate border-spacing-0 text-[10px]" style={{ width: COLS_CLIPE.reduce((a, c) => a + c, 0) }}>
            <colgroup>{COLS_CLIPE.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
            <tbody>
              {docs.map((doc) => (
                <tr key={doc.qual} className="h-[22px]" data-testid={`clipe-doc-${doc.qual}`}>
                  <td className="truncate px-1 font-semibold" title={doc.tipo}>{doc.tipo}</td>
                  <td className="truncate px-1" title={doc.nome}>{doc.nome}</td>
                  <td className="px-1 tabular-nums">{dataBR(doc.quando)}</td>
                  <td className={cn('px-1', doc.lido ? 'text-emerald-700' : 'text-amber-700')}>{doc.lido ? 'lido' : 'não lido'}</td>
                  <td className="px-1"><button type="button" className={LINK} data-testid={`ver-${doc.qual}`}
                    onClick={async () => { const b = await pegar(doc); if (b) { setAberto(false); setVendo({ bytes: b, nome: doc.nome }); } }}>Ver</button></td>
                  <td className="px-1"><button type="button" className={LINK} data-testid={`baixar-${doc.qual}`}
                    onClick={async () => { const b = await pegar(doc); if (b) baixarBytes(b, doc.nome); }}>Baixar</button></td>
                  <td className="px-1"><button type="button" className={LINK} data-testid={`desfazer-${doc.qual}`}
                    disabled={ocupado || doc.semDesfazer !== null || doc.qual === 'comprovante'}
                    title={doc.semDesfazer ?? 'tira este PDF da declaração (fica na trilha; o arquivo não se apaga)'}
                    onClick={() => { if (doc.qual !== 'comprovante') { setAberto(false); aoDesfazer(doc.qual, doc.caminho); } }}>Desfazer</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Gabriel 29/11 10:0x: o laudo do veterinário (mortes + consumo acima do índice) entra por aqui */}
          {aoAnexarLaudo && (
            <AreaDeArquivo regra={REGRA_DO_PDF} className="mt-1 h-[26px]" testId="anexar-laudo" inputTestId="input-anexar-laudo"
              convite="Anexar laudo do veterinário (PDF)" detalhe="" desabilitado={ocupado} motivoDesabilitado="Gravando…"
              onArquivos={(arqs) => { if (arqs[0]) { setAberto(false); aoAnexarLaudo(arqs[0]); } }} />
          )}
        </PopoverContent>
      </Popover>
      {vendo && (
        <VisualizadorDeDocumento open bytes={vendo.bytes} nome={vendo.nome} onFechar={() => setVendo(null)}
          onNovaAba={() => { if (typeof URL.createObjectURL === 'function') { const u = blob(vendo.bytes); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60_000); } }}
          onBaixar={() => baixarBytes(vendo.bytes, vendo.nome)} />
      )}
    </>
  );
}

function Vazio({ texto }: { texto: string }) {
  return <div className="m-6 rounded-md border border-dashed p-6 text-center text-[11px] text-muted-foreground" data-testid="declaracao-vazia">{texto}</div>;
}

function ChipDivergencias({ f }: { f: DaFazenda }) {
  const n = difs(f).length;
  const semCausa = difs(f).filter(({ s }) => causasDe(f, s).length === 0).length;
  const texto = f.status === 'sem_rebanho' ? 'sem rebanho nesta etapa' : f.declaracao?.status === 'declarada' ? 'declarada · números congelados'
    : !f.comprovante ? 'sem comprovante lido' : !f.proposta ? '—' : n ? `${n} ${n === 1 ? 'diferença' : 'diferenças'}${semCausa ? ` · ${semCausa} sem causa no sistema` : ''}` : 'nenhuma diferença';
  const cor = f.status === 'sem_rebanho' || ((!f.proposta || !f.comprovante) && f.declaracao?.status !== 'declarada') ? 'bg-slate-200 text-slate-600'
    : f.declaracao?.status === 'declarada' || n === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700';
  return <span className={cn('inline-flex h-[20px] w-[220px] shrink-0 items-center justify-center rounded-full text-[10px] font-semibold', cor)}
    data-testid="chip-divergencias">{texto}</span>;
}

function Passo({ n, estado, titulo, detalhe, testid }: { n: number; estado: 'ok' | 'agora' | 'falta'; titulo: string; detalhe: string; testid: string }) {
  return (
    <div className="flex h-[28px] min-w-0 flex-1 items-center gap-1.5 rounded-md border bg-card px-2" data-testid={testid} title={`${titulo}: ${detalhe}`}>
      <span className={cn('flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white',
        estado === 'ok' ? 'bg-emerald-600' : estado === 'agora' ? 'bg-amber-600' : 'bg-slate-400')}>{estado === 'ok' ? '✓' : n}</span>
      <span className="whitespace-nowrap text-[10.5px] font-semibold">{titulo}</span>
    </div>
  );
}

/* "ⓘ Como fazer" (Gabriel 29/11 09:42): o guia da UF vem da tabela `orgao_regras` (nunca texto fixo no código); o admin edita aqui (prévia + trilha) */
function ComoFazer({ regras, admin, ocupado, aoGravar }: { regras: RegrasDoOrgao | null; admin: boolean; ocupado: boolean; aoGravar: (c: Record<string, unknown>) => void }) {
  const [aberto, setAberto] = useState(false);
  const [rascunho, setRascunho] = useState<{ texto: string; fonte: string; ate12: number | null; adulto: number | null; evolucao: number | null } | null>(null);
  if (!regras) return null;
  return (
    <>
      <button type="button" className="shrink-0 rounded-full border border-white/50 px-2 text-[10px] hover:bg-white/10" onClick={() => setAberto(true)}
        data-testid="como-fazer" title={`o guia do órgão (${regras.orgao} ${regras.uf})`}>ⓘ Como fazer</button>
      <Dialog open={aberto} onOpenChange={(o) => { if (!o) { setAberto(false); setRascunho(null); } }}>
        <DialogContent className="w-[640px] max-w-[95vw] gap-0 p-0 text-[11px] [&>button.absolute]:hidden" data-testid="modal-como-fazer" aria-describedby={undefined}>
          <div className="flex h-[40px] items-center gap-2 bg-primary px-3.5 text-primary-foreground">
            <DialogTitle className="min-w-0 flex-1 text-[12.5px] font-semibold">Como fazer a evolução do rebanho — {regras.orgao} ({regras.uf})</DialogTitle>
            {admin && !rascunho && (
              <Button size="sm" variant="outline" className="h-[24px] px-2 text-[10px] text-foreground" data-testid="editar-regras"
                onClick={() => setRascunho({ texto: regras.guiaTexto, fonte: regras.guiaFonte ?? '', ate12: regras.indiceAte12, adulto: regras.indiceAdulto, evolucao: regras.evolucaoPct })}>Editar</Button>
            )}
          </div>
          {!rascunho ? (
            <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto px-3.5 py-3">
              <p className="whitespace-pre-wrap text-[11px] leading-snug" data-testid="guia-texto">{regras.guiaTexto}</p>
              <p className="text-[9.5px] text-muted-foreground">Índice de mortes + consumo no semestre (acima dele a tela avisa e pede o laudo): até 12 meses {regras.indiceAte12.toLocaleString('pt-BR')}% · adultos {regras.indiceAdulto.toLocaleString('pt-BR')}%</p>
              <p className="text-[9.5px] text-muted-foreground">Onde o mapa junta faixas, a troca de faixa é estimada pelo tempo: por semestre passa {regras.evolucaoPct.toLocaleString('pt-BR')}% do saldo anterior de cada faixa, só para a seguinte (em itálico na tabela e no PDF).</p>
              {regras.guiaFonte && <p className="text-[9.5px] text-muted-foreground">Fonte: {regras.guiaFonte}</p>}
            </div>
          ) : (
            <div className="flex flex-col gap-2 px-3.5 py-3" data-testid="editar-regras-form">
              <Textarea className="h-[260px] w-full p-2 text-[11px]" value={rascunho.texto} onChange={(e) => setRascunho({ ...rascunho, texto: e.target.value })}
                data-testid="regras-texto" />
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="shrink-0">Fonte</span>
                <Input className="h-[24px] min-w-0 flex-1 px-2 text-[10.5px]" value={rascunho.fonte} onChange={(e) => setRascunho({ ...rascunho, fonte: e.target.value })} data-testid="regras-fonte" />
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="shrink-0">Índice até 12 meses (%)</span>
                <div className="w-[64px]"><CampoNumeroComConta valor={rascunho.ate12} casas={2} onChange={(v) => setRascunho({ ...rascunho, ate12: v })} className="h-[24px] text-[10.5px]" /></div>
                <span className="shrink-0">adultos (%)</span>
                <div className="w-[64px]"><CampoNumeroComConta valor={rascunho.adulto} casas={2} onChange={(v) => setRascunho({ ...rascunho, adulto: v })} className="h-[24px] text-[10.5px]" /></div>
              </div>
              <div className="flex items-center gap-2 text-[10.5px]">
                <span className="shrink-0">Troca de faixa estimada: passa por semestre (% do saldo anterior)</span>
                <div className="w-[64px]" data-testid="regras-evolucao"><CampoNumeroComConta valor={rascunho.evolucao} casas={0} onChange={(v) => setRascunho({ ...rascunho, evolucao: v })} className="h-[24px] text-[10.5px]" /></div>
              </div>
            </div>
          )}
          <div className="flex h-[46px] items-center justify-end gap-2 border-t px-3.5">
            {rascunho ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setRascunho(null)}>Voltar</Button>
                <Button size="sm" disabled={ocupado || !rascunho.texto.trim() || rascunho.ate12 === null || rascunho.adulto === null || rascunho.evolucao === null} data-testid="salvar-regras"
                  onClick={() => { aoGravar({ guia_texto: rascunho.texto, guia_fonte: rascunho.fonte, indice_morte_ate12: rascunho.ate12, indice_morte_adulto: rascunho.adulto, evolucao_pct_semestre: rascunho.evolucao }); setRascunho(null); }}>Salvar</Button>
              </>
            ) : <Button variant="outline" size="sm" onClick={() => setAberto(false)}>Fechar</Button>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* R8 (Gabriel 29/11 10:48): a troca de faixa ESTIMADA é marcada (itálico + o porquê no title), na tela e no PDF */
const TITULO_ESTIMADO = 'estimado pelo tempo: o mapa não separa estas faixas — confira antes de declarar';
const TITULO_ESTIMADO_DE: Record<'tempo' | 'mapa', string> = {
  tempo: 'estimado pelo tempo: o mapa não separa estas faixas (passa a parte do saldo anterior da regra da UF, só para a faixa seguinte)',
  mapa: 'estimado para o grupo fechar com o mapa (a faixa mais velha das que o mapa junta) — o que não fecha fica na Dif.',
};

const COR_DO_FLUXO: Record<EstadoDoFluxo, string> = {
  a_declarar: 'bg-amber-100 text-amber-900', registrada: 'bg-sky-100 text-sky-900', enviada: 'bg-indigo-100 text-indigo-900', declarada: 'bg-emerald-100 text-emerald-800',
};
/* Gabriel 29/11 09:35: o passo 4 é o FLUXO — Registrar evolução → Enviar (contador / órgão) → Importar a declaração aprovada → declarada ✓ */
function FluxoDaEtapa({ f, ocupado, aoRegistrar, aoEnviar, aoImportar }: {
  f: DaFazenda; ocupado: boolean; aoRegistrar: () => void; aoEnviar: (d: 'contador' | 'orgao') => void; aoImportar: (arq: File) => void;
}) {
  const BOTAO = 'h-[28px] w-full min-w-0 justify-center px-2 text-[10.5px]';
  if (f.fluxo === 'declarada') {
    return <div className="flex h-[28px] min-w-0 flex-1 items-center justify-center rounded-md border bg-emerald-50 text-[10.5px] font-semibold text-emerald-800"
      data-testid="fluxo" data-estado="declarada" title="encerrada com a declaração aprovada no órgão; a próxima etapa parte dela">
      declarada ✓ {dataBR(f.declaracao?.declaradaEm?.slice(0, 10))}{declaradaForaDoPrazo(f.declaracao?.proposta) ? ' · fora do prazo' : ''}</div>;
  }
  const por = f.soLeitura ? 'etapa encerrada' : !f.declaracao || !f.proposta ? 'solte o Comprovante de Saldo antes' : f.proposta.recusas.length ? f.proposta.recusas[0] : null;
  return (
    <div className="flex min-w-0 flex-1" data-testid="fluxo" data-estado={f.fluxo}>
      {f.fluxo === 'a_declarar' && (
        <Button size="sm" className={BOTAO} disabled={ocupado || !!por} onClick={aoRegistrar} data-testid="registrar-evolucao"
          title={por ?? 'grava esta versão (autor e hora ficam na trilha) e abre o PDF'}>Registrar evolução</Button>
      )}
      {f.fluxo === 'registrada' && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className={BOTAO} disabled={ocupado} data-testid="enviar"
              title={`registrada em ${dataBR(f.fluxoInfo.registrada?.em.slice(0, 10))} ${f.fluxoInfo.registrada?.em.slice(11, 16) ?? ''} · o envio é manual: aqui só se registra para quem e quando`}>Enviar ▾</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[230px]">
            <DropdownMenuItem onClick={() => aoEnviar('contador')} data-testid="enviar-contador">ao contador</DropdownMenuItem>
            <DropdownMenuItem onClick={() => aoEnviar('orgao')} data-testid="enviar-orgao">direto ao órgão (e-Saniagro)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {f.fluxo === 'enviada' && (
        <AreaDeArquivo regra={REGRA_DO_PDF} className="h-[28px] w-full" testId="importar-aprovada" inputTestId="input-importar-aprovada"
          convite="Importar aprovada" detalhe="" desabilitado={ocupado} motivoDesabilitado="Gravando…"
          onArquivos={(arqs) => { if (arqs[0]) aoImportar(arqs[0]); }} />
      )}
    </div>
  );
}

function Passos({ f, encerrada, semDesde, fluxo }: { f: DaFazenda; encerrada: boolean; semDesde: boolean; fluxo: ReactNode }) {
  const declarada = f.declaracao?.status === 'declarada';
  const n = difs(f).length;
  const total = f.proposta ? (['F', 'M'] as const).reduce((a, s) => a + (f.proposta?.sistema[s] ?? []).reduce((b, g) => b + g.cab, 0), 0) : null;
  const casadas = f.casamento ? f.casamento.casados.reduce((a, x) => a + x.documentos.length, 0) : null;
  const semRebanho = f.status === 'sem_rebanho';
  return (
    <div className="flex min-w-0 flex-1 gap-2">
      <Passo n={1} testid="passo-saldo" estado={f.comprovante && !semDesde ? 'ok' : f.comprovante ? 'agora' : 'falta'} titulo="Saldo do órgão"
        detalhe={f.comprovante ? `Comprovante ${dataBR(f.comprovante.saldoEm.slice(0, 10))} ${f.comprovante.saldoEm.slice(11, 16)} · lido${semDesde ? ' · falta a data da última declaração' : ''}`
          : semRebanho ? 'sem bovinos no comprovante' : encerrada ? 'etapa encerrada' : 'solte o Comprovante de Saldo (PDF)'} />
      <Passo n={2} testid="passo-sistema" estado={f.proposta ? 'ok' : 'falta'} titulo="Sistema na data"
        detalhe={semRebanho ? `sem bovinos em ${dataBR(f.dataDosNumeros)}` : semDesde && !f.proposta ? 'falta a data da última declaração'
          : `rebanho em ${dataBR(f.dataDosNumeros)} · ${n0(total)} cab${casadas !== null ? ` · ${casadas} eGTA casadas` : ''}`} />
      <Passo n={3} testid="passo-conferir" estado={declarada || (f.proposta && n === 0) ? 'ok' : f.proposta ? 'agora' : 'falta'} titulo="Conferir"
        detalhe={semRebanho ? 'nada a conferir' : f.proposta ? `${n} ${n === 1 ? 'diferença' : 'diferenças'}` : '—'} />
      {fluxo}
    </div>
  );
}

/* ═══ a tabela ═══ */
function CelulaEditada({ valor, sugerido, editavel, aoMudar, testid }: {
  valor: number | null; sugerido: number | null; editavel: boolean; aoMudar: (v: number | null) => void; testid: string;
}) {
  const editado = valor !== sugerido;
  if (!editavel) return <span className="tabular-nums" data-testid={testid}>{n0(valor)}</span>;
  return (
    <span className="inline-flex items-center justify-center gap-0.5" data-testid={testid}>
      <CampoNumeroComConta valor={valor} casas={0} soAoSair onChange={(v) => aoMudar(v === null ? null : Math.max(0, Math.round(v)))}
        placeholder="—" title={valor === null ? 'o sistema não sabe: preencha' : editado ? `editado · sugerido ${n0(sugerido)}` : 'sugerido pelo sistema · editável'}
        className={cn('h-[17px] w-[42px] text-right text-[10px]', editado && 'bg-amber-100', valor === null && 'border-amber-500 bg-amber-50')} />
      <button type="button" className={cn('w-[10px] text-[10px] text-muted-foreground hover:text-foreground', !editado && 'invisible')}
        title={`voltar ao sugerido (${n0(sugerido)})`} onClick={() => aoMudar(null)} data-testid={`${testid}-voltar`}>↺</button>
    </span>
  );
}

function Info({ aoClicar, titulo, testid }: { aoClicar: () => void; titulo: string; testid: string }) {
  return (
    <button type="button" onClick={aoClicar} title={titulo} data-testid={testid}
      className="ml-1 inline-flex h-[13px] w-[13px] items-center justify-center rounded-full border border-current align-middle text-[8.5px] font-bold">i</button>
  );
}

function Quadro({ f, encerrada, semDesde, ocupado, aoEditar, aoCausa, regras }: {
  f: DaFazenda; encerrada: boolean; semDesde: boolean; ocupado: boolean; aoEditar: (c: CelulaEditavel, v: number | null) => void; aoCausa: (s: Sexo, g: GrupoDoSistema) => void;
  regras: RegrasDoOrgao | null;
}) {
  const p = f.proposta;
  const editavel = !!p && !ocupado && !f.soLeitura && !!f.comprovante;
  const dataCurta = dataBR(f.dataDosNumeros);
  const mapaDe = `${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(f.mesDoMapa.slice(5, 7)) - 1] ?? '—'}/${f.mesDoMapa.slice(0, 4)}`;
  const total = (sel: (l: LinhaDaProposta) => number | null) => {
    if (!p) return null;
    const xs = (['F', 'M'] as const).flatMap((s) => p.linhas[s].map(sel));
    return xs.some((x) => x === null) ? null : xs.reduce<number>((a, x) => a + (x ?? 0), 0);
  };
  const sistemaSoma = (sel: (g: GrupoDoSistema) => number | null) => {
    if (!p) return null;
    const xs = (['F', 'M'] as const).flatMap((s) => p.sistema[s].map(sel));
    return xs.some((x) => x === null) ? null : xs.reduce<number>((a, x) => a + (x ?? 0), 0);
  };
  const totalSistema = sistemaSoma((g) => g.cab);
  const doSexo = (s: Sexo, sel: (l: LinhaDaProposta) => number | null) => {
    if (!p) return null;
    const xs = p.linhas[s].map(sel);
    return xs.some((x) => x === null) ? null : xs.reduce<number>((a, x) => a + (x ?? 0), 0);
  };
  const sistemaDoSexo = (s: Sexo, sel: (g: GrupoDoSistema) => number | null) => {
    if (!p) return null;
    const xs = p.sistema[s].map(sel);
    return xs.some((x) => x === null) ? null : xs.reduce<number>((a, x) => a + (x ?? 0), 0);
  };
  /* "editado para bater": a diferença do bloco é 0 e alguma célula dele foi editada (o editado não é lançamento do sistema) */
  const paraBater = (s: Sexo, g: GrupoDoSistema): boolean => !!p && g.dif === 0 && p.linhas[s].some((l) => l.faixa >= g.de && l.faixa <= g.ate
    && ((l.faixa === 0 && l.nascimentos !== l.sugerido.nascimentos) || l.mortes !== l.sugerido.mortes || l.consumo !== l.sugerido.consumo
      || (l.faixa < 3 && l.passa !== l.sugerido.passa && l.sugerido.passa !== null)));
  const totalDif = sistemaSoma((g) => g.dif);
  const colgroup = <colgroup>{COLS.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>;
  const vazio = f.status === 'sem_rebanho' ? { b: 'Sem rebanho nesta etapa', t: `Nem o sistema nem o comprovante do órgão têm bovinos de ${f.fazenda.nome} em ${dataBR(f.dataDosNumeros)}.`,
    t2: f.soLeitura ? '' : 'Se o órgão tiver, solte o comprovante acima.' }
    : !p ? (encerrada ? { b: 'Etapa encerrada', t: 'Não há declaração marcada no sistema para esta fazenda nesta etapa.', t2: '' }
      : semDesde ? { b: 'Falta a data da última declaração', t: 'Digite a data em "Última declaração" (acima), ou solte o Comprovante da Declaração de maio ou o Extrato do Produtor: o sistema conta nascimentos, mortes e movimentos desde ela.',
        t2: f.comprovante ? 'O Comprovante de Saldo já foi lido.' : 'E o Comprovante de Saldo desta fazenda.' }
      : { b: 'Falta o saldo do órgão', t: 'Solte acima o Comprovante de Saldo do e-Saniagro: o sistema compara na mesma data.', t2: '' }) : null;
  return (
    <div className="flex min-w-0 shrink-0 flex-col overflow-hidden rounded-lg border bg-card" data-testid="tabela-evolucao">
      <div className="flex h-[30px] shrink-0 items-center gap-2 px-2.5">
        <span className="shrink-0 whitespace-nowrap text-[12px] font-semibold">Sugestão de evolução por sexo e faixa · bovinos</span>
        {/* a legenda vira ⓘ (Gabriel 28/11: a tela não rola) */}
        <span className="inline-flex h-[13px] w-[13px] shrink-0 cursor-help items-center justify-center rounded-full border border-current text-[8.5px] font-bold text-muted-foreground"
          data-testid="legenda-da-tabela"
          title={'Sugerido = órgão + nascimentos − mortes − consumo + o que entra da faixa anterior − o que passa para a próxima. Vendas, abates e transferências com eGTA já estão no órgão. Faixa em laranja: o sistema não sabe, preencha. Valor editado fica amarelo com ↺. Diferença = sistema − sugerido: ⓘ abre a causa.'}>i</span>
        <span className="min-w-0 flex-1" />
        <span className="shrink-0 whitespace-nowrap text-right text-[10px] text-muted-foreground" data-testid="datas-da-comparacao"
          title="o órgão na data do comprovante; o sistema é o MAPA do mês da etapa (o fechamento é mensal), sem cortar por data">
          órgão em {dataCurta} × mapa de {mapaDe}
          {f.mapaAberto && <span className="text-amber-700" data-testid="mapa-aberto" title={`o mapa de ${mapaDe} ainda está aberto: a conta usa o mapa atual`}> · aberto</span>}
        </span>
      </div>
      {/* a frase que amarra com o Fechamento (Gabriel 28/11): o número do mapa e o da declaração batem ou se explicam */}
      <div className="h-[16px] shrink-0 whitespace-nowrap px-2.5 text-[9.5px] text-muted-foreground" data-testid="frase-do-fechamento">
        {p ? <>mapa de {mapaDe}: <b className="text-foreground">{n0(totalSistema)}</b> · órgão {dataCurta}: <b className="text-foreground">{n0(total((l) => l.iagro))}</b>
          {' · a declarar: '}+{n0(total((l) => (l.faixa === 0 ? l.nascimentos : 0)))} nasc. · −{n0(total((l) => l.mortes))} mortes · −{n0(total((l) => l.consumo))} consumo
          {' → '}<b className="text-foreground">{n0(total((l) => l.proposto))}</b>
          {[...p.linhas.F, ...p.linhas.M].some((l) => l.estimado) && (
            <span className="ml-1 cursor-help font-semibold text-amber-700" data-testid="legenda-estimado" title={`itálico = ${TITULO_ESTIMADO}`}>ⓘ</span>
          )}</> : ''}
      </div>
      {/* sem rolagem: a altura é a das linhas fixas (o vazio ocupa o mesmo lugar: nada se desloca) */}
      <div className="min-h-[275px]" data-testid="tabela-sem-rolagem">
        {vazio ? (
          <div className="flex h-[275px] flex-col items-center justify-center gap-1 text-muted-foreground" data-testid="quadro-vazio">
            <b className="text-[12px] font-semibold text-foreground">{vazio.b}</b><span>{vazio.t}</span>{vazio.t2 && <span>{vazio.t2}</span>}
          </div>
        ) : p && (
          <table className="table-fixed border-separate border-spacing-0" style={{ width: '100%', minWidth: LARGURA }}>
            {colgroup}
            <thead><tr>
              <th className={cn(TH, 'text-left')}>Sexo</th><th className={cn(TH, 'text-left')}>Faixa (órgão)</th>
              <th className={TH} title={`o comprovante do órgão em ${dataBR(f.dataDosNumeros)}`}>Órgão</th>
              <th className={TH} title="Nascimentos: lançados no sistema desde a última declaração · editável">Nasc.</th>
              <th className={TH} title="Mortes · editável">Mortes</th>
              <th className={TH} title="Consumo (e doação) · editável">Consumo</th>
              <th className={TH} title="Passa p/ próxima faixa (sobe 1 faixa) · editável">Passa</th>
              <th className={TH} title="da faixa anterior">Entra</th>
              <th className={TH}>Sugerido</th>
              <th className={TH} title={`Sistema em ${dataBR(f.dataDosNumeros)}: último fechamento + movimentos até a data do saldo`}>Sistema</th>
              <th className={TH} title="Diferença = sistema − sugerido">Dif.</th>
            </tr></thead>
            <tbody>
              {(['F', 'M'] as const).map((s) => (
                <Fragment key={s}>
                  <tr className="h-[20px] bg-muted"><td colSpan={11} className={cn(TD_REGUA, 'font-semibold')}>{GRUPO[s]}</td></tr>
                  {FAIXAS.map((k) => {
                    const l = p.linhas[s][k];
                    const g = p.sistema[s].find((x) => k >= x.de && k <= x.ate) ?? null;
                    const primeira = !!g && g.de === k;
                    const alt = g ? g.ate - g.de + 1 : 1;
                    const naoFecha = !!g && g.dif !== null && g.dif !== 0;
                    const fundo = naoFecha ? 'bg-red-50' : '';
                    return (
                      <tr key={k} className="h-[19px]" data-testid={`linha-${s}-${k}`}>
                        <td className={cn(TD_REGUA, 'border-b border-border/40', fundo)}>{NOME[s]}</td>
                        <td className={cn(TD_REGUA, 'whitespace-nowrap border-b border-border/40', fundo)}>
                          {ROTULO_DA_FAIXA[k]}
                          {(() => {
                            const a = acimaDoIndice(l, regras);
                            return a && (
                              <span className="ml-1 cursor-help font-semibold text-amber-700" data-testid={`acima-do-indice-${s}-${k}`}
                                title={`Mortes + consumo = ${a.taxa.toLocaleString('pt-BR')}% da faixa no semestre — acima do índice de ${a.indice.toLocaleString('pt-BR')}% (${regras?.orgao ?? 'órgão'} ${regras?.uf ?? ''}). Não bloqueia: anexe o laudo do veterinário pelo 📎 (Anexar laudo).`}>⚠</span>
                            );
                          })()}
                        </td>
                        <td className={cn(NUM, 'border-b border-border/40', fundo, ORGAO)} data-testid={`orgao-${s}-${k}`}>{n0(l.iagro)}</td>
                        <td className={cn(NUM, 'border-b border-border/40', fundo)}>{k === 0 ? (
                          <CelulaEditada valor={l.nascimentos} sugerido={l.sugerido.nascimentos} editavel={editavel} testid={`nasc-${s}`}
                            aoMudar={(v) => aoEditar({ sexo: s, campo: 'nascimentos' }, v)} />) : '—'}</td>
                        <td className={cn(NUM, 'border-b border-border/40', fundo)}>
                          <CelulaEditada valor={l.mortes} sugerido={l.sugerido.mortes} editavel={editavel} testid={`mc-${s}-${k}`}
                            aoMudar={(v) => aoEditar({ sexo: s, campo: 'mortes', faixa: k }, v)} /></td>
                        <td className={cn(NUM, 'border-b border-border/40', fundo)}>
                          <CelulaEditada valor={l.consumo} sugerido={l.sugerido.consumo} editavel={editavel} testid={`consumo-${s}-${k}`}
                            aoMudar={(v) => aoEditar({ sexo: s, campo: 'consumo', faixa: k }, v)} /></td>
                        <td className={cn(NUM, 'border-b border-border/40', fundo, l.estimado && 'italic')} data-estimado={l.estimado}
                          title={l.estimado ? TITULO_ESTIMADO_DE[l.estimado] : undefined}>{k === 3 ? '—' : (
                          <CelulaEditada valor={l.passa} sugerido={l.sugerido.passa} editavel={editavel} testid={`passa-${s}-${k}`}
                            aoMudar={(v) => aoEditar({ sexo: s, campo: 'passa', faixa: k === 0 ? 0 : k === 1 ? 1 : 2 }, v)} />)}</td>
                        <td className={cn(NUM, 'border-b border-border/40', fundo)}>{k === 0 ? '—' : n0(l.entra)}</td>
                        <td className={cn(NUM, 'border-b border-border/40 font-semibold', naoFecha ? 'bg-red-100/70' : 'bg-blue-50',
                          l.proposto !== null && l.proposto < 0 && 'bg-red-200 text-red-800', l.saldoEstimado && 'italic')} data-testid={`sugerido-${s}-${k}`}
                          data-estimado={l.saldoEstimado ? 'sim' : undefined}
                          title={l.proposto !== null && l.proposto < 0 ? 'nenhuma faixa pode ficar negativa: corrija mortes, consumo ou o que passa' : l.saldoEstimado ? TITULO_ESTIMADO : undefined}>{n0(l.proposto)}</td>
                        {(!g || primeira) && (
                          <td rowSpan={g ? alt : 1} className={cn(NUM, 'border-b border-border/40', fundo, alt > 1 && 'border-l bg-slate-50')}
                            title={g ? composicaoDoBloco(s, g) : undefined}
                            data-testid={`sistema-${s}-${k}`}>{g ? n0(g.cab) : '—'}</td>
                        )}
                        {(!g || primeira) && (
                          <td rowSpan={g ? alt : 1} data-testid={`dif-${s}-${k}`}
                            /* a diferença que FECHOU por edição (sem lançamento no sistema): sinalizada, nunca escondida (Gabriel 28/11) */
                            data-editado-para-bater={g && paraBater(s, g) ? '' : undefined}
                            title={g && paraBater(s, g) ? 'editado para bater: a diferença fechou por edição, sem lançamento no sistema — confira' : undefined}
                            className={cn(NUM, 'border-b border-border/40 font-semibold', fundo, alt > 1 && 'bg-slate-50',
                              g && paraBater(s, g) && 'bg-amber-100 text-amber-800',
                              !g || g.dif === null ? '' : g.dif < 0 ? 'text-red-600' : g.dif > 0 ? 'text-amber-700' : 'text-emerald-700')}>
                            {!g || g.dif === null ? '—' : comSinal(g.dif)}
                            {g && naoFecha && <Info aoClicar={() => aoCausa(s, g)} titulo="não fecha: ver a causa" testid={`causa-${s}-${k}`} />}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {/* o subtotal do sexo (Gabriel 28/11), logo abaixo do bloco */}
                  {/* regra permanente (Gabriel 29/11 09:39): subtotal com fundo próprio #eef1f6, negrito, borda superior 1px #c5cdd9 */}
                  <tr className="h-[19px] bg-[#eef1f6] font-semibold [&>td]:border-t [&>td]:border-[#c5cdd9]" data-testid={`subtotal-${s}`}>
                    <td className={TD_REGUA} colSpan={2}>Total {GRUPO[s].toLowerCase()}</td>
                    <td className={NUM}>{n0(doSexo(s, (l) => l.iagro))}</td>
                    <td className={NUM}>{n0(doSexo(s, (l) => (l.faixa === 0 ? l.nascimentos : 0)))}</td>
                    <td className={NUM}>{n0(doSexo(s, (l) => l.mortes))}</td>
                    <td className={NUM}>{n0(doSexo(s, (l) => l.consumo))}</td>
                    <td className={NUM}>{n0(doSexo(s, (l) => (l.faixa < 3 ? l.passa : 0)))}</td>
                    <td className={NUM}>{n0(doSexo(s, (l) => l.entra))}</td>
                    <td className={NUM}>{n0(doSexo(s, (l) => l.proposto))}</td>
                    <td className={NUM}>{n0(sistemaDoSexo(s, (g) => g.cab))}</td>
                    <td className={NUM}>{(() => { const v = sistemaDoSexo(s, (g) => g.dif); return v === null ? '—' : comSinal(v); })()}</td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
            {/* o TOTAL logo abaixo da última linha (Gabriel 28/11); preso no fundo SÓ quando a tabela rola (sticky no scrollport) */}
            <tfoot><tr className="sticky bottom-0 z-10 h-[23px] bg-primary font-semibold text-primary-foreground [&>td]:border-t-[1.5px] [&>td]:border-[#1a2742]" data-testid="linha-total">
              <td className={cn(TD_REGUA, 'bg-primary')} colSpan={2}>Total bovinos</td>
              <td className={cn(NUM, 'bg-primary')}>{n0(total((l) => l.iagro))}</td>
              <td className={cn(NUM, 'bg-primary')}>{n0(total((l) => (l.faixa === 0 ? l.nascimentos : 0)))}</td>
              <td className={cn(NUM, 'bg-primary')}>{n0(total((l) => l.mortes))}</td>
              <td className={cn(NUM, 'bg-primary')}>{n0(total((l) => l.consumo))}</td>
              <td className={cn(NUM, 'bg-primary')}>{n0(total((l) => (l.faixa < 3 ? l.passa : 0)))}</td>
              <td className={cn(NUM, 'bg-primary')}>{n0(total((l) => l.entra))}</td>
              <td className={cn(NUM, 'bg-primary')}>{n0(total((l) => l.proposto))}</td>
              <td className={cn(NUM, 'bg-primary')}>{n0(totalSistema)}</td>
              <td className={cn(NUM, 'bg-primary')}>{totalDif === null ? '—' : comSinal(totalDif)}</td>
            </tr></tfoot>
          </table>
        )}
      </div>
    </div>
  );
}

/* ═══ o lado direito ═══ */
function Card({ titulo, selo, children, testid, className }: { titulo: string; selo?: ReactNode; children: ReactNode; testid: string; className?: string }) {
  return (
    <div className={cn('shrink-0 rounded-lg border bg-card px-2.5 py-2', className)} data-testid={testid}>
      <div className="mb-1 flex h-[20px] items-center gap-1.5"><span className="flex-1 text-[12px] font-semibold">{titulo}</span>{selo}</div>
      {children}
    </div>
  );
}
function Linha({ rotulo, valor, recuo }: { rotulo: string; valor: string; recuo?: boolean }) {
  return (
    <div className={cn('flex h-[20px] items-center border-b border-border/40 text-[10.5px]', recuo && 'pl-3 text-muted-foreground')}>
      <span className="min-w-0 flex-1 truncate" title={rotulo}>{rotulo}</span><span className="w-[60px] shrink-0 text-right font-semibold tabular-nums text-foreground">{valor}</span>
    </div>
  );
}

function Sugestao({ f, ocupado, aoDesfazer }: { f: DaFazenda; ocupado: boolean; aoDesfazer: (motivo: string) => void }) {
  const [motivo, setMotivo] = useState<string | null>(null);
  const p = f.proposta;
  const declarada = f.declaracao?.status === 'declarada';
  const nasc = (s: Sexo) => p?.linhas[s][0].nascimentos ?? null;
  const nascSist = (s: Sexo) => p?.linhas[s][0].sugerido.nascimentos ?? null;
  const aPreencher = p ? (['F', 'M'] as const).reduce((a, s) => a + p.linhas[s].filter((l) => l.faixa < 3 && l.passa === null).length, 0) : null;
  const troca = p ? (['F', 'M'] as const).reduce<number | null>((a, s) => p.linhas[s].reduce<number | null>((b, l) => (b === null || (l.faixa < 3 && l.passa === null) ? null : b + (l.faixa < 3 ? l.passa ?? 0 : 0)), a), 0) : null;
  const total = (xs: (number | null)[]) => (xs.some((x) => x === null) ? null : xs.reduce<number>((a, x) => a + (x ?? 0), 0));
  /* Gabriel 29/11: o card é uma TABELINHA — linhas A declarar · Nascimentos · Mortes · Consumo × colunas Fêmeas · Machos · Total; o número
     editado por você fica âmbar com "sistema: X · você: Y"; Mortes e Consumo têm ⓘ com as faixas */
  const porSexo = (s: Sexo, sel: (l: LinhaDaProposta) => number | null) => (p ? total(p.linhas[s].map(sel)) : null);
  const sexos = ['F', 'M'] as const;
  const faixasDe = (campo: 'mortes' | 'consumo') => (p ? sexos.flatMap((s) => p.linhas[s].filter((l) => (l[campo] ?? 0) > 0 || l[campo] !== l.sugerido[campo])
    .map((l) => `${NOME[s].toLowerCase()} ${ROTULO_DA_FAIXA[l.faixa]}: ${n0(l[campo])}${l[campo] !== l.sugerido[campo] ? ` (você; sistema ${n0(l.sugerido[campo])})` : ''}`)) : []);
  type Linha3 = { rotulo: string; testid: string; valor: (s: Sexo) => number | null; sistema?: (s: Sexo) => number | null; info?: string[] };
  const LINHAS3: Linha3[] = [
    { rotulo: 'A declarar', testid: 'declarar', valor: (s) => porSexo(s, (l) => l.proposto) },
    { rotulo: 'Nascimentos', testid: 'declarar-nascimentos', valor: (s) => nasc(s), sistema: (s) => nascSist(s) },
    { rotulo: 'Mortes', testid: 'declarar-mortes', valor: (s) => porSexo(s, (l) => l.mortes), sistema: (s) => porSexo(s, (l) => l.sugerido.mortes), info: faixasDe('mortes') },
    { rotulo: 'Consumo', testid: 'declarar-consumo', valor: (s) => porSexo(s, (l) => l.consumo), sistema: (s) => porSexo(s, (l) => l.sugerido.consumo), info: faixasDe('consumo') },
  ];
  const celula = (valor: number | null, sistema: number | null | undefined, testid: string) => {
    const editado = sistema !== undefined && valor !== sistema;
    return (
      <td className={cn('h-[20px] text-center text-[10.5px] font-semibold tabular-nums', editado && 'bg-amber-100')} data-testid={testid}
        data-editado={editado ? '' : undefined} title={editado ? `sistema: ${n0(sistema ?? null)} · você: ${n0(valor)}` : undefined}>{n0(valor)}</td>
    );
  };
  return (
    <Card titulo={declarada ? 'O que foi declarado' : 'A declarar'} testid="sugestao"
      selo={<span className="shrink-0 text-[9.5px] text-muted-foreground">{declarada ? 'congelado na declaração' : 'o que vai para o formulário do órgão'}</span>}>
      <table className="w-full table-fixed border-separate border-spacing-0" data-testid="declarar-tabela">
        <colgroup><col /><col style={{ width: 56 }} /><col style={{ width: 56 }} /><col style={{ width: 60 }} /></colgroup>
        <thead><tr className="h-[18px] text-[9.5px] text-muted-foreground">
          <th className="text-left font-medium" />
          <th className="text-center font-medium">Fêmeas</th><th className="text-center font-medium">Machos</th><th className="text-center font-medium">Total</th>
        </tr></thead>
        <tbody>
          {LINHAS3.map((x) => (
            <tr key={x.testid} className="border-b border-border/40" data-testid={`${x.testid}-linha`}>
              <td className="h-[20px] text-[10.5px]">
                <span className="inline-flex items-center gap-1">{x.rotulo}
                  {x.info && (
                    <span className="inline-flex h-[12px] w-[12px] cursor-help items-center justify-center rounded-full border border-current text-[8px] font-bold text-muted-foreground"
                      title={x.info.length ? x.info.join('\n') : 'nenhuma nesta etapa'} data-testid={`${x.testid}-faixas`}>i</span>
                  )}
                </span>
              </td>
              {celula(x.valor('F'), x.sistema?.('F'), `${x.testid}-F`)}
              {celula(x.valor('M'), x.sistema?.('M'), `${x.testid}-M`)}
              {celula(p ? total([x.valor('F'), x.valor('M')]) : null, x.sistema && p ? total([x.sistema('F'), x.sistema('M')]) : undefined, `${x.testid}-total`)}
            </tr>
          ))}
        </tbody>
      </table>
      {declarada ? <Linha rotulo="Troca de faixa" valor={n0(troca)} /> : <Linha rotulo="Troca de faixa a preencher" valor={n0(aPreencher)} />}
      {declarada && (motivo === null ? (
        <div className="mt-1.5 flex h-[22px] items-center justify-end">
          <Button variant="outline" size="sm" className="h-[22px] px-2 text-[10px]" disabled={ocupado} onClick={() => setMotivo('')}
            title="volta a rascunho; pede o motivo (fica na trilha)" data-testid="desfazer-declarado">Desfazer o declarado</Button>
        </div>
      ) : (
        <ConfirmarComMotivo titulo="Desfazer o declarado" motivo={motivo} onMotivoChange={setMotivo} onVoltar={() => setMotivo(null)} confirmando={ocupado}
          onConfirmar={() => { aoDesfazer(motivo); setMotivo(null); }} className="mt-1.5" />
      ))}
    </Card>
  );
}

function Diferencas({ f, aoCausa }: { f: DaFazenda; aoCausa: (s: Sexo, g: GrupoDoSistema) => void }) {
  const ds = difs(f);
  return (
    <Card titulo="Diferenças" testid="diferencas" className="flex min-h-[64px] flex-1 flex-col"
      selo={ds.length && !f.soLeitura ? <span className="shrink-0 rounded-full bg-red-100 px-1.5 text-[9.5px] font-semibold text-red-700">conferir antes</span> : undefined}>
      {/* altura fixa de 4 linhas de 24 px (rola se houver mais): o card de baixo nunca se desloca; as linhas mudam de propósito com o comprovante */}
      <div className="min-h-0 flex-1 overflow-y-auto" data-desloca-livre data-testid="diferencas-linhas">
      {!f.proposta ? <p className="text-[10px] text-muted-foreground">{f.status === 'sem_rebanho' ? 'Nada a conferir nesta etapa.' : '—'}</p>
        : ds.length === 0 ? <p className="text-[10px] text-emerald-700">Órgão e sistema batem em todas as faixas.</p>
        : ds.map(({ s, g }) => {
          const causas = causasDe(f, s);
          const faixa = `${NOME[s]} ${faixaDoGrupo(g)}`;
          const causa = causas.length ? CLASSE[causas[0].classe] : 'sem causa';
          return (
            <div key={`${s}${g.de}`} className="flex h-[24px] items-center gap-1 text-[10px]" data-testid={`diferenca-${s}-${g.de}`}>
              <span className="flex min-w-0 flex-1 flex-col leading-[11px]" title={`${faixa} · ${causa}`}>
                <span className="whitespace-nowrap">{faixa}</span><span className="whitespace-nowrap text-[9.5px] text-muted-foreground">{causa}</span>
              </span>
              <span className={cn('w-[36px] shrink-0 text-right font-semibold tabular-nums', causas.length === 0 && 'text-red-600')}>{comSinal(g.dif ?? 0)}</span>
              <Info aoClicar={() => aoCausa(s, g)} titulo="ver a causa" testid={`ver-causa-${s}-${g.de}`} />
            </div>
          );
        })}
      </div>

    </Card>
  );
}

function ModalDaCausa({ f, aberto, aoFechar, aoEditar }: { f: DaFazenda; aberto: { s: Sexo; g: GrupoDoSistema } | null; aoFechar: () => void; aoEditar: (s: Sexo) => void }) {
  const [verMov, setVerMov] = useState(false);
  const causas = aberto ? causasDe(f, aberto.s) : [];
  const movs = f.casamento?.movimentoSemEgta ?? [];
  return (
    <Dialog open={!!aberto} onOpenChange={(o) => { if (!o) { setVerMov(false); aoFechar(); } }}>
      <DialogContent className="w-[560px] max-w-[95vw] gap-0 p-0 text-[11px] [&>button.absolute]:hidden" data-testid="modal-causa" aria-describedby={undefined}>
        {aberto && (
          <>
            <div className="flex h-[40px] items-center gap-2 bg-primary px-3.5 text-primary-foreground">
              <DialogTitle className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">{NOME[aberto.s]} de {faixaDoGrupo(aberto.g)} · não fecha</DialogTitle>
              <button type="button" className="shrink-0" onClick={() => { setVerMov(false); aoFechar(); }} title="Fechar">✕</button>
            </div>
            <div className="flex flex-col gap-2.5 px-3.5 py-3">
              <div className="grid grid-cols-3 gap-2">
                {[['Sugerido para o órgão', n0(aberto.g.proposto)], [`Sistema em ${dataBR(f.dataDosNumeros).slice(0, 5)}`, n0(aberto.g.cab)],
                  ['Diferença', comSinal(aberto.g.dif ?? 0)]].map(([r, v], i) => (
                  <div key={r} className="flex h-[46px] flex-col justify-center rounded-md border px-2.5">
                    <small className="whitespace-nowrap text-[9.5px] text-muted-foreground">{r}</small>
                    <b className={cn('text-[13px] tabular-nums', i === 2 && 'text-red-600')}>{v}</b>
                  </div>
                ))}
              </div>
              {causas.length === 0 ? <p className="text-[10.5px]">O sistema não tem causa registrada para esta diferença. Ela vai ao relatório como "sem causa no sistema".</p>
                : causas.map((c, i) => (
                  <div key={i} className="grid grid-cols-[36px_150px_minmax(0,1fr)] items-start gap-2 border-b border-border/40 pb-1.5 text-[10.5px]">
                    <span className="text-right font-bold tabular-nums text-red-600">{comSinal(c.cab)}</span>
                    <span className="truncate rounded bg-muted px-1.5 text-[9.5px] font-semibold" title={CLASSE[c.classe]}>{CLASSE[c.classe]}</span>
                    <p className="leading-snug">{c.texto}</p>
                  </div>
                ))}
              {verMov && (
                <ul className="flex flex-col gap-0.5 text-[10px]" data-testid="movimentos-da-causa">
                  {movs.length === 0 ? <li className="text-muted-foreground">Nenhuma saída ou entrada sem eGTA nesta fazenda.</li>
                    : movs.map((m) => <li key={m.id}>{m.sentido === 'saida' ? 'Saída' : 'Entrada'} de {m.cab} cab em {dataBR(m.data)}{m.numeroDocumento ? ` · nº ${m.numeroDocumento}` : ' · sem nº de GTA'}</li>)}
                </ul>
              )}
              <p className="text-[9.5px] leading-snug text-muted-foreground">O sistema não decide e não sugere morte. Morte só entra se você editar Mortes/consumo; o que ficar vai ao relatório com a causa.</p>
            </div>
            <div className="flex h-[46px] items-center justify-end gap-2 border-t px-3.5">
              <Button variant="outline" size="sm" onClick={() => setVerMov((v) => !v)} data-testid="ver-movimentos">{verMov ? 'Esconder os movimentos' : 'Ver os movimentos'}</Button>
              {!f.soLeitura && <Button variant="outline" size="sm" onClick={() => aoEditar(aberto.s)} data-testid="editar-mortes">Editar mortes/consumo</Button>}
              <Button size="sm" onClick={() => { setVerMov(false); aoFechar(); }}>Fechar</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CardBrucelose({ f }: { f: DaFazenda }) {
  const b = f.brucelose;
  return (
    <Card titulo="Brucelose" testid="brucelose"
      selo={b && b.aVacinar !== null ? <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[9.5px] font-semibold text-amber-900">{b.aVacinar} a vacinar</span> : undefined}>
      <Linha rotulo="Última vacinação (órgão)" valor={dataBR(b?.ultimaVacina ?? f.comprovante?.vacinaBrucelose)} />
      <Linha rotulo="Vacinar até" valor={dataBR(b?.vacinarAte)} />
    </Card>
  );
}
