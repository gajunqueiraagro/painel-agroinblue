/**
 * IMPORTAR-ABATE-01 — "⇪ Importar abate" (Central de OCs): os PDFs do frigorífico (NF, acerto, romaneio) viram a OC de abate inteira —
 * lotes, recebimento e documentos — pela `oc_importar_abate` (banco 117510 + 117530). Mock aprovado: ui-validar/importar-abate-mock.
 *
 *  - NADA GRAVA SEM A PRÉVIA NA TELA (Chat 11/11 16:28): "Ver prévia" chama a RPC com p_simular (o banco desfaz); "Criar" só acende com a
 *    prévia vista e as Dúvidas respondidas.
 *  - DIFERENÇA ENTRE DOCUMENTOS SE MOSTRA, NUNCA SE AJUSTA: o centavo NF × acerto, a soma das faixas × o total impresso (que vira o
 *    componente "diferença do acerto", D-ABATE-1) e a NF de produtor com valor de pauta ficam escritos, em âmbar.
 *  - A mesma NF já no sistema: o banco diz qual OC e o que mudaria (nada é criado); "Abrir a OC".
 *  - Depois de criar, os PDFs sobem anexados aos documentos registrados (o gesto do "anexar" da aba Documentos), e a OC abre.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AreaDeArquivo } from '@/components/ui/area-de-arquivo';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { CampoNumeroComConta } from '@/components/ui/campo-numero-com-conta';
import { FavorecidoSelect } from '@/components/shared/FavorecidoSelect';
import type { FornecedorLido } from '@/lib/fornecedores/leitorDeFornecedores';
import { useFornecedoresDoCliente } from '@/hooks/useFornecedoresDoCliente';
import { useOperacaoDocumentos, type EspecieDoc } from '@/hooks/useOperacaoDocumentos';
import { extrairLinhasPdf } from '@/lib/oc/leitura/linhasDoPdf';
import { lerDocumentosDoImport, entradaDoImport, fazendaPelaNf, remetenteDaNfFrigorifico, documentoDoPdf, marcaDoPdf, documentosSemLeitura, ehImagemDoImport, ESPECIES_SEM_LEITURA, especieSemLeitura, ROTULO_SEM_LEITURA, type EspecieSemLeitura, type DocumentoDoImport, type FazendaSugerida, type MarcaDoPdf } from '@/lib/oc/importar/leituraDoImport';
import { fazendasComIEDoCliente } from '@/components/financeiro-v2/NovoDeXmlDialog';
import type { FazendaComIE } from '@/lib/financeiro/nfe/proporLancamento';
import { chavesDoPacote, diferencaCabeNaOc, docsXOc, lotesComPrecoDiferente, montarPacoteDoAbate, ocParecidaEDesteAbate, partesDoReceber, totalDosLotes, type Duvida, type OcExistente } from '@/lib/oc/importar/pacoteDoAbate';
import { CATEGORIAS } from '@/types/cattle';
import { lerNprDaImagem, type NprLida } from '@/lib/oc/importar/nprOcr';
import type { RegraDeAceite } from '@/lib/arquivo/aceitarArquivo';

/* NPR-IMAGEM: a foto (JPG/PNG) entra também — não é lida, sobe anexada como a espécie escolhida */
const REGRA_PDFS: RegraDeAceite = { tipos: ['pdf', 'jpg', 'png'], tamanhoMaxBytes: 10 * 1024 * 1024, varios: true };
const ROTULO_ESPECIE: Partial<Record<EspecieDoc, string>> = { nf_principal: 'NF do frigorífico', acerto: 'Acerto do abate', romaneio: 'Romaneio', nf_produtor: 'NF de produtor', gta: 'GTA' };
const TODAS_AS_DUVIDAS: Duvida[] = ['fazenda', 'contraparte', 'categoria', 'peso_vivo'];
const FRASE_DUVIDA: Record<Duvida, string> = { fazenda: 'De qual fazenda saiu o gado?', contraparte: 'Quem comprou (o frigorífico)?', categoria: 'Categoria que saiu', peso_vivo: 'Peso vivo médio (kg)' };
const brl = (n: number | null | undefined) => (n == null ? '—' : n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const dataBR = (s: string | null | undefined) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '—');
const soDigitos = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');
/* o resumo do banco escreve "especie:numero" (ex.: "nf_principal:45854"); a tela mostra o nome do documento */
const ROTULO_CURTO: Partial<Record<EspecieDoc, string>> = { nf_principal: 'NF', acerto: 'Acerto', romaneio: 'Romaneio', nf_produtor: 'NF de produtor', gta: 'GTA' };
const rotuloDoDocumento = (s: string) => {
  const [e, n] = s.split(':');
  const nome = Object.entries(ROTULO_CURTO).find(([k]) => k === e)?.[1] ?? e;
  return n ? `${nome} ${n}` : nome;
};
/* cada dúvida tem o seu campo: o rodapé leva até ele (Chat 17:15, ajuste 5) */
const ID_DA_DUVIDA: Record<Duvida, string> = { fazenda: 'importar-duvida-fazenda', contraparte: 'importar-duvida-contraparte', categoria: 'importar-duvida-categoria', peso_vivo: 'importar-duvida-peso' };
const irParaADuvida = (d: Duvida) => {
  const campo = document.getElementById(ID_DA_DUVIDA[d]);
  campo?.scrollIntoView?.({ block: 'nearest' });
  campo?.querySelector<HTMLElement>('button, input')?.focus();
};

interface LoteDoResumo { ordem: number; cab: number; peso_carcaca_kg: number | null; preco_arroba: number | null; valor_liquido: number | null; senar: number | null; funrural: number | null;
  /** 117539: o peso vivo médio que vai a ESTE lote (o dele ou o geral) */
  peso_vivo_medio_kg?: number | null }
/** Rendimento de carcaça do lote: carcaça ÷ (cab × peso vivo); sem peso, nulo ("—") */
const ROTULO_DA_PARTE: Record<'venda' | 'incentivo' | 'senar' | 'funrural' | 'diferenca', string> = {
  venda: 'Venda', incentivo: 'Incentivo do acerto', senar: 'SENAR (retido)', funrural: 'Funrural (retido)', diferenca: 'Diferença do acerto' };
const rendimentoDoLote = (l: LoteDoResumo) => (l.peso_carcaca_kg != null && l.peso_vivo_medio_kg != null && l.peso_vivo_medio_kg > 0 && l.cab > 0
  ? (l.peso_carcaca_kg / (l.cab * l.peso_vivo_medio_kg)) * 100 : null);
interface Resumo { data: string | null; lotes: LoteDoResumo[]; recebimento: { valor: number | null; vencimento: string | null } | null; documentos: string[]; diferenca_acerto: number | null }
interface Previa {
  ok: boolean; ja_existe: boolean; simulado: boolean; operacao_id?: string; rotulo?: string; nada_muda?: boolean;
  diferencas?: { campo: string; hoje: unknown; pacote: unknown }[]; resumo?: Resumo;
}

export interface ImportarAbateDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  clienteId: string;
  fazendas: { id: string; nome: string; codigo?: string | null }[];
  fazendaInicialId: string | null;
  /** a OC criada (ou a que já existia) — a Central a abre */
  onAbrirOperacao: (operacaoId: string) => void;
}

/* Depois de criar: cada documento registrado recebe o PDF DELE (`documentoDoPdf`: espécie + número + cab + kg), pelo MESMO anexar da aba Documentos. */
export function AnexarOsPdfs({ operacaoId, clienteId, arquivos, semLeitura, aoTerminar }: {
  operacaoId: string; clienteId: string; arquivos: { marca: MarcaDoPdf; arquivo: File }[];
  /** NPR-IMAGEM: os sem leitura — cada um ganha um documento da espécie escolhida (sem valores) e o arquivo sobe nele */
  semLeitura: { especie: EspecieSemLeitura; arquivo: File }[];
  aoTerminar: (falhas: number) => void;
}) {
  const api = useOperacaoDocumentos({ operacaoId, clienteId, enabled: true });
  const feito = useRef(false);
  useEffect(() => {
    if (feito.current || api.loading || api.documentos.length === 0) return;
    feito.current = true;
    void (async () => {
      let falhas = 0;
      const usados = new Set<string>();
      for (const a of arquivos) {
        const doc = documentoDoPdf(a.marca, api.documentos, usados);
        if (!doc) { falhas += 1; continue; }
        usados.add(doc.documentoId);
        if (!(await api.anexarArquivo(doc.documentoId, 1, a.arquivo))) falhas += 1;
      }
      for (const s of semLeitura) {
        const id = await api.registrar({ especie: s.especie, componentes: [], lotes: [],
          observacao: `Sem leitura: ${s.arquivo.name} anexado pela importação do abate — confira os campos aqui.` });
        if (!id || !(await api.anexarArquivo(id, 1, s.arquivo))) falhas += 1;
      }
      aoTerminar(falhas);
    })();
  }, [api.loading, api.documentos, api, arquivos, semLeitura, aoTerminar]);
  return null;
}

/** A linha da NPR em foto: lendo / o que o OCR local leu (o valor confere com o a receber dos acertos) / não leu */
function FraseDaFoto({ npr, aReceber }: { npr: NprLida | null | 'lendo' | undefined; aReceber: number | null }) {
  if (npr === 'lendo') return <span className="text-[#5A6472]" data-testid="importar-npr-lendo">Foto: lendo aqui (OCR local, a imagem não sai da máquina)…</span>;
  if (!npr) return <span className="text-amber-700">Foto: não foi lida · sobe anexada; preencha os campos na aba Documentos</span>;
  const difere = npr.valor != null && aReceber != null && Math.round(npr.valor * 100) !== Math.round(aReceber * 100);
  const partes = [npr.numero, npr.valor != null ? `R$ ${brl(npr.valor)}` : null, npr.vencimento ? `vence ${dataBR(npr.vencimento)}` : null].filter(Boolean);
  return <span className={difere || npr.confira.length > 0 ? 'text-amber-700' : ''} data-testid="importar-npr-lida">
    Foto lida aqui (OCR local) · {partes.join(' · ')}{difere ? ` · difere do a receber (R$ ${brl(aReceber)})` : ''}{npr.confira.length > 0 ? ` · confira: ${npr.confira.join(', ')}` : ''}</span>;
}

export function ImportarAbateDialog({ open, onOpenChange, clienteId, fazendas, fazendaInicialId, onAbrirOperacao }: ImportarAbateDialogProps) {
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [lidos, setLidos] = useState<{ documentos: DocumentoDoImport[]; cnpjFrigorifico: string | null; nomeFrigorifico: string | null } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [fazendaId, setFazendaId] = useState<string | null>(fazendaInicialId);
  const [contraparte, setContraparte] = useState<{ id: string; nome: string } | null>(null);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [pesoVivo, setPesoVivo] = useState<number | null>(null);
  /* 117535: a categoria de cada lote (pela ordem); sem escolha = a do lote 1 (a 'Categoria que saiu') */
  const [categoriasPorLote, setCategoriasPorLote] = useState<Record<number, string | null>>({});
  /* NPR-IMAGEM: a espécie de cada documento sem leitura, pelo nome do arquivo (sem escolha = NPR; null = não anexar) */
  const [anexarComo, setAnexarComo] = useState<Record<string, EspecieSemLeitura | null>>({});
  /* IMPORTAR-ABATE-PESO-POR-LOTE-01 (Chat 13/11 10:25): Pureza — lote 1 Angus, lote 2 Charolês, pesos diferentes; o do lote manda */
  const [pesosPorLote, setPesosPorLote] = useState<Record<number, number | null>>({});
  /* IMPORTAR-ABATE-LOTES-01 D1(a): a categoria de cada FAIXA ("lote:faixa"); sem escolha, a que o documento diz */
  const [categoriasPorFaixa, setCategoriasPorFaixa] = useState<Record<string, string | null>>({});
  /* a 'Categoria que saiu' preenchida pelo DOCUMENTO (a frase diz de onde veio; o toque do operador a apaga) */
  const [categoriaDoDocumento, setCategoriaDoDocumento] = useState<string | null>(null);
  /* D1(a) / D2 (Gabriel 27/11): a NPR em FOTO lida aqui, no navegador (tesseract local; a imagem não sai da máquina). Por nome do arquivo. */
  const [nprLidas, setNprLidas] = useState<Record<string, NprLida | null | 'lendo'>>({});
  /* Chat 12/11 17:50: a fazenda que a TELA escolheu (pela NF) precisa do toque do operador; a escolhida por ele (ou a da Central) já vale */
  const [fazendaConfirmada, setFazendaConfirmada] = useState(fazendaInicialId != null);
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [recusa, setRecusa] = useState<string | null>(null);
  const [criada, setCriada] = useState<string | null>(null);
  const [anexos, setAnexos] = useState<string | null>(null);
  const [anexada, setAnexada] = useState(false);

  useEffect(() => {
    if (open) return;
    setArquivos([]); setLidos(null); setPrevia(null); setRecusa(null); setCriada(null); setAnexos(null); setAnexada(false);
    setContraparte(null); setCategoria(null); setPesoVivo(null); setCategoriasPorLote({}); setPesosPorLote({}); setCategoriasPorFaixa({}); setCategoriaDoDocumento(null); setNprLidas({}); setAnexarComo({}); setFazendaId(fazendaInicialId); setFazendaConfirmada(fazendaInicialId != null);
  }, [open, fazendaInicialId]);

  /* O comprador pelo CNPJ lido (exato): sugerido, nunca escolhido por cima do que o operador já marcou. */
  const { fornecedores } = useFornecedoresDoCliente(clienteId || null);
  useEffect(() => {
    if (contraparte || !lidos?.cnpjFrigorifico) return;
    const exato = fornecedores.find(f => soDigitos(f.cpf_cnpj) === soDigitos(lidos.cnpjFrigorifico));
    if (exato) setContraparte({ id: exato.id, nome: exato.nome });
  }, [fornecedores, lidos?.cnpjFrigorifico, contraparte]);

  /* A FAZENDA PELA NF (ajuste 4): a IE do remetente (o produtor) → fazenda_cadastros.ie; sem ela, o nome no endereço. Pré-escolhida
     só quando o campo está vazio; o operador confirma (a frase diz de onde veio). */
  const [fazendasComIe, setFazendasComIe] = useState<FazendaComIE[]>([]);
  useEffect(() => {
    if (!open || !clienteId) return;
    let vivo = true;
    void fazendasComIEDoCliente(clienteId, fazendas).then(l => { if (vivo) setFazendasComIe(l); }).catch(() => {});
    return () => { vivo = false; };
  }, [open, clienteId, fazendas]);
  const fazendaSugerida: FazendaSugerida | null = useMemo(() => {
    const nf = lidos?.documentos.find(d => d.leitura.tipo === 'lido' && d.leitura.grupo === 'nf');
    return nf ? fazendaPelaNf(remetenteDaNfFrigorifico(nf.linhas), fazendasComIe) : null;
  }, [lidos, fazendasComIe]);
  useEffect(() => { if (!fazendaId && fazendaSugerida) { setFazendaId(fazendaSugerida.fazenda.id); setFazendaConfirmada(false); } }, [fazendaSugerida, fazendaId]);


  /* Lê a lista INTEIRA de novo a cada mudança: o CNPJ do frigorífico (que libera o romaneio) depende de todos os PDFs juntos. */
  const lerTodos = async (todos: File[]) => {
    setArquivos(todos); setPrevia(null); setRecusa(null);
    if (todos.length === 0) { setLidos(null); return; }
    setLendo(true);
    try {
      const pdfs = await Promise.all(todos.map(async f => ({ nome: f.name, ...(ehImagemDoImport(f) ? { linhas: [], temTexto: false } : await extrairLinhasPdf(f)) })));
      setLidos(lerDocumentosDoImport(pdfs));
      for (const f of todos.filter(x => ehImagemDoImport(x))) {
        if (f.name in nprLidas) continue;
        setNprLidas(n => ({ ...n, [f.name]: 'lendo' }));
        void lerNprDaImagem(f).then(r => setNprLidas(n => ({ ...n, [f.name]: r }))).catch(() => setNprLidas(n => ({ ...n, [f.name]: null })));
      }
    } catch {
      setRecusa('Não consegui ler os PDFs: confira os arquivos e tente de novo.');
    } finally { setLendo(false); }
  };
  const receber = (novos: File[]) => lerTodos([...arquivos, ...novos.filter(n => !arquivos.some(a => a.name === n.name && a.size === n.size))]);
  const tirar = (nome: string) => lerTodos(arquivos.filter(a => a.name !== nome));

  const montagem = useMemo(() => {
    if (!lidos) return null;
    const { entrada, falta } = entradaDoImport(lidos.documentos, {
      fazendaId, contraparteId: contraparte?.id ?? null, contraparteNome: contraparte?.nome ?? null, categoria, pesoVivoMedioKg: pesoVivo, categoriasPorLote, pesosPorLote, categoriasPorFaixa,
    }, lidos.cnpjFrigorifico);
    if (!entrada) return { falta, m: null };
    return { falta: null, m: montarPacoteDoAbate(entrada) };
  }, [lidos, fazendaId, contraparte, categoria, pesoVivo, categoriasPorLote, pesosPorLote, categoriasPorFaixa]);

  useEffect(() => { setPrevia(null); }, [fazendaId, contraparte, categoria, pesoVivo, categoriasPorLote, pesosPorLote, categoriasPorFaixa]);

  /* D1(a) (pedido 1 da FASE 0): a categoria SAI DO DOCUMENTO — o texto das faixas do acerto. Só preenche o campo vazio; com algum lote
     sem texto que diga, fica em aberto (nunca um padrão). Lote misto: a categoria do lote é a da faixa de mais cabeças, a de cada faixa vai
     na baixa (o "Por faixa"). */
  const docsDaCategoria = montagem?.m?.categoriasDoDocumento ?? null;
  const lotesMontados = montagem?.m?.lotes ?? null;
  useEffect(() => {
    if (categoria || !docsDaCategoria || !lotesMontados || docsDaCategoria.length === 0 || docsDaCategoria.some(c => c == null)) return;
    const doLote = (i: number) => { const c = docsDaCategoria[i]; return c === 'mista' ? (lotesMontados[i]?.faixas?.[0]?.categoria ?? null) : c; };
    const primeiro = doLote(0);
    if (!primeiro) return;
    setCategoria(primeiro);
    setCategoriaDoDocumento(docsDaCategoria.includes('mista') ? 'Mista' : primeiro);
    const outros: Record<number, string | null> = {};
    docsDaCategoria.forEach((_, i) => { const c = doLote(i); if (i > 0 && c && c !== primeiro) outros[i + 1] = c; });
    if (Object.keys(outros).length > 0) setCategoriasPorLote(o => ({ ...outros, ...o }));
  }, [categoria, docsDaCategoria, lotesMontados]);

  const pacote = montagem?.m?.pacote ?? null;
  /* A MESMA OC LANÇADA À MÃO (caso real SM-LT06, 12/11): o "já existe" do banco é pela chave da NF; OC lançada sem documentos passa.
     Antes do Criar: OC de abate VIVA da mesma fazenda e do mesmo comprador com abate a ±3 dias. Achou = não cria (abrir a OC e anexar
     os documentos nela). A consulta que DECIDE nunca falha calada (P146): falhou = "Não consegui verificar" e o Criar fica apagado.
     Chat 13/11 10:10: a OC parecida com NF do frigorífico de OUTRA chave é outro abate do mesmo dia (outra ordem de compra) e não
     bloqueia (`ocParecidaEDesteAbate`); ela fica dita em `outrosAbates`. */
  type OcParecida = { id: string; data_operacao: string; status_comercial: string; valor_acordado: number | null; numero_documento: string | null };
  const [parecidas, setParecidas] = useState<{ ok: true; valor: OcParecida[]; outros: { oc: OcParecida; nfs: string[] }[] } | { ok: false } | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const dataDoAbate = montagem?.m?.pacote?.data_abate ?? null;
  const chavesDaImportacao = useMemo(() => (montagem?.m?.pacote ? chavesDoPacote(montagem.m.pacote) : []), [montagem]);
  const chavesTexto = chavesDaImportacao.join(',');
  useEffect(() => {
    setParecidas(null);
    if (!open || !clienteId || !fazendaId || !contraparte?.id || !dataDoAbate) return;
    let vivo = true;
    const d = new Date(`${dataDoAbate}T12:00:00`);
    const dia = (n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    void (async () => {
      const { data, error } = await (supabase as any).from('zoo_operacoes_comerciais')
        .select('id, data_operacao, status_comercial, valor_acordado, numero_documento')
        .eq('cliente_id', clienteId).eq('fazenda_id', fazendaId).eq('contraparte_id', contraparte.id).eq('tipo_operacao', 'abate')
        .eq('rascunho', false).neq('status_comercial', 'cancelada').gte('data_operacao', dia(-3)).lte('data_operacao', dia(3));
      if (!vivo) return;
      if (error) { console.error('[importar abate] OC parecida', error); setParecidas({ ok: false }); return; }
      const achadas: OcParecida[] = data ?? [];
      const nfsPorOc = new Map<string, { chave: string; numero: string | null }[]>();
      if (achadas.length > 0) {
        const docs = await (supabase as any).from('zoo_operacao_documentos').select('operacao_id, chave_acesso, numero')
          .in('operacao_id', achadas.map(o => o.id)).eq('especie', 'nf_principal').not('cancelado', 'is', true);
        if (!vivo) return;
        if (docs.error) { console.error('[importar abate] NFs da OC parecida', docs.error); setParecidas({ ok: false }); return; }
        const linhas: { operacao_id: string; chave_acesso: string | null; numero: string | null }[] = docs.data ?? [];
        for (const d of linhas) {
          if (!d.chave_acesso) continue;
          nfsPorOc.set(d.operacao_id, [...(nfsPorOc.get(d.operacao_id) ?? []), { chave: d.chave_acesso.trim(), numero: d.numero }]);
        }
      }
      const chaves = chavesTexto ? chavesTexto.split(',') : [];
      const deste = achadas.filter(o => ocParecidaEDesteAbate((nfsPorOc.get(o.id) ?? []).map(n => n.chave), chaves));
      const outros = achadas.filter(o => !deste.includes(o))
        .map(o => ({ oc: o, nfs: (nfsPorOc.get(o.id) ?? []).map(n => n.numero ?? '?') }));
      setParecidas({ ok: true, valor: deste, outros });
    })();
    return () => { vivo = false; };
  }, [open, clienteId, fazendaId, contraparte?.id, dataDoAbate, chavesTexto, tentativa]);
  const ocRepetida = parecidas?.ok ? parecidas.valor[0] ?? null : null;

  /* ANEXAR À OC EXISTENTE (Chat 18:00): a OC de hoje lida para o lado a lado (lotes + abate realizado + recebimento) e os ids dos lotes
     (o documento se liga a eles). Leitura só; o anexar usa o registrar da aba Documentos (não toca lote, rebanho nem financeiro). */
  const [ocExistente, setOcExistente] = useState<{ ok: true; oc: OcExistente; loteIds: string[] } | { ok: false } | null>(null);
  useEffect(() => {
    setOcExistente(null);
    if (!ocRepetida) return;
    let vivo = true;
    void (async () => {
      const [lotes, partes] = await Promise.all([
        (supabase as any).from('zoo_operacao_lotes').select('id, ordem, qtd_negociada, zoo_operacao_abate(cenario, peso_carcaca_kg, preco_arroba, valor_liquido, senar_valor, funrural_valor)')
          .eq('operacao_id', ocRepetida.id).order('ordem'),
        (supabase as any).from('zoo_operacao_partes').select('valor, data_vencimento').eq('operacao_id', ocRepetida.id).eq('cancelada', false).eq('componente', 'recebimento'),
      ]);
      if (!vivo) return;
      if (lotes.error || partes.error) { console.error('[importar abate] OC existente', lotes.error ?? partes.error); setOcExistente({ ok: false }); return; }
      type LinhaLote = { id: string; qtd_negociada: number | null; zoo_operacao_abate: { cenario: string; peso_carcaca_kg: number | null; preco_arroba: number | null; valor_liquido: number | null; senar_valor: number | null; funrural_valor: number | null }[] | null };
      type LinhaParte = { valor: number | null; data_vencimento: string | null };
      const ls: LinhaLote[] = lotes.data ?? [];
      const ps: LinhaParte[] = partes.data ?? [];
      const oc: OcExistente = {
        lotes: ls.map(l => { const a = (l.zoo_operacao_abate ?? []).find(x => x.cenario === 'realizado');
          return { cab: l.qtd_negociada ?? 0, peso_carcaca_kg: a?.peso_carcaca_kg ?? null, preco_arroba: a?.preco_arroba ?? null, valor_liquido: a?.valor_liquido ?? null,
            senar: a?.senar_valor ?? null, funrural: a?.funrural_valor ?? null }; }),
        recebimento: { valor: ps.length ? Math.round(ps.reduce((t, x) => t + (x.valor ?? 0) * 100, 0)) / 100 : null, vencimento: ps[0]?.data_vencimento ?? null },
      };
      setOcExistente({ ok: true, oc, loteIds: ls.map(l => l.id) });
    })();
    return () => { vivo = false; };
  }, [ocRepetida]);
  const ladoALado = ocExistente?.ok && pacote ? docsXOc(pacote, ocExistente.oc) : null;
  const difEntraNaOc = ocExistente?.ok && pacote ? diferencaCabeNaOc(pacote, ocExistente.oc) : false;

  const anexarNaOc = async () => {
    if (!ocRepetida || !ocExistente?.ok || !pacote) return;
    setGravando(true); setRecusa(null);
    try {
      /* os documentos do pacote; o componente da diferença só quando cabe na OC (senão contaria o centavo 2×) */
      const docs = pacote.documentos.map(d => (difEntraNaOc || !Array.isArray(d.componentes) ? d
        : { ...d, componentes: d.componentes.filter((c: { tipo?: string }) => c?.tipo !== 'diferenca_acerto') }));
      for (const d of docs) {
        const { lote_ordem: _lo, ...semOrdem } = d;  /* 117537: o lote do pacote não existe na OC de hoje */
        const { error } = await (supabase as any).rpc('oc_documento_registrar', { p_operacao_id: ocRepetida.id, p_cliente_id: clienteId, p_payload: { ...semOrdem, lotes: ocExistente.loteIds } });
        if (error) { console.error('[importar abate] anexar', error); setRecusa(`Parou no ${rotuloDoDocumento(`${String(d.especie)}:${String(d.numero ?? '')}`)}: ${error.message || 'o banco recusou o documento'}`); return; }
      }
      setAnexada(true); setCriada(ocRepetida.id);
    } finally { setGravando(false); }
  };
  const duvidas = montagem?.m?.duvidas ?? (lidos ? TODAS_AS_DUVIDAS : []);
  const diferencas = montagem?.m?.diferencas ?? [];
  const avisos = montagem?.m?.avisos ?? [];
  /* D-ABATE-1: o total impresso no acerto − a soma das faixas (mostrada desde a leitura, antes das dúvidas) */
  const faixasXAcerto = diferencas.find(d => d.qual === 'faixas_x_acerto');
  const difDoAcerto = faixasXAcerto ? Math.round((faixasXAcerto.b - faixasXAcerto.a) * 100) / 100 : null;

  const chamar = async (simular: boolean): Promise<Previa | null> => {
    if (!pacote) return null;
    setRecusa(null);
    const { data, error } = await (supabase as any).rpc('oc_importar_abate', { p_cliente_id: clienteId, p_pacote: pacote, p_simular: simular });
    if (error) {
      console.error('[importar abate]', error);
      setRecusa(`Nada foi gravado: ${error.message || 'o banco recusou a importação'}`);
      return null;
    }
    return data;
  };
  const verPrevia = async () => { setConferindo(true); try { setPrevia(await chamar(true)); } finally { setConferindo(false); } };
  const criar = async () => {
    setGravando(true);
    try {
      const r = await chamar(false);
      if (r?.ok && r.operacao_id && !r.ja_existe) setCriada(r.operacao_id);
    } finally { setGravando(false); }
  };

  const motivoDoCriar = !lidos ? 'Arraste os PDFs do frigorífico'
    : montagem?.falta === 'acerto' ? 'Falta o acerto do abate (é ele que tem as faixas e o líquido)'
    : montagem?.falta === 'acerto_sem_faixas' ? 'O acerto não trouxe as faixas de preço'
    : montagem?.m?.recusa ? montagem.m.recusa
    : duvidas.length > 0 ? `Responda as dúvidas: ${duvidas.map(d => FRASE_DUVIDA[d].replace('?', '')).join(' · ')}`
    : !fazendaConfirmada ? 'Confirme a fazenda (sugerida pela NF)'
    : parecidas == null ? 'Conferindo se este abate já está lançado…'
    : parecidas.ok === false ? 'Não consegui verificar se este abate já está lançado'
    : ocRepetida ? (ocExistente == null ? 'Lendo a OC que já existe…' : ocExistente.ok === false ? 'Não consegui ler a OC que já existe' : 'Pronto para anexar à OC existente')
    : !previa ? 'Veja a prévia antes de criar'
    : previa.ja_existe ? 'Esta NF já está numa OC: abra a OC'
    : null;

  const arquivosPorEspecie = useMemo(() => (lidos?.documentos ?? [])
    .map(d => ({ marca: marcaDoPdf(d), arquivo: arquivos.find(a => a.name === d.nome) }))
    .filter((x): x is { marca: MarcaDoPdf; arquivo: File } => x.marca != null && x.arquivo != null), [lidos, arquivos]);
  const arquivosSemLeitura = useMemo(() => documentosSemLeitura(lidos?.documentos ?? [], anexarComo)
    .flatMap(s => { const arquivo = arquivos.find(a => a.name === s.nome); return arquivo ? [{ especie: s.especie, arquivo }] : []; }), [lidos, anexarComo, arquivos]);

  const resumo = previa?.resumo ?? null;
  const totais = useMemo(() => {
    const ls = resumo?.lotes ?? [];
    const soma = (f: (l: LoteDoResumo) => number | null) => Math.round(ls.reduce((a, l) => a + (f(l) ?? 0) * 100, 0)) / 100;
    return { cab: ls.reduce((a, l) => a + (l.cab ?? 0), 0), kg: soma(l => l.peso_carcaca_kg), senar: soma(l => l.senar), funrural: soma(l => l.funrural),
      liquido: Math.round((soma(l => l.valor_liquido) + (resumo?.diferenca_acerto ?? 0)) * 100) / 100 };
  }, [resumo]);
  const lotesLidos = montagem?.m?.lotes ?? [];
  /* 117537: o incentivo e a observação (ordem de compra, preço composto) vêm dos lotes montados aqui — o resumo do banco não os traz */
  const loteLido = (ordem: number) => lotesLidos.find(l => l.ordem === ordem);
  const totalPonderado = useMemo(() => totalDosLotes(lotesLidos, o => resumo?.lotes.find(x => x.ordem === o)?.peso_vivo_medio_kg ?? null), [lotesLidos, resumo]);
  const totalIncentivo = Math.round(lotesLidos.reduce((a, l) => a + (l.incentivo ?? 0) * 100, 0)) / 100;
  const precoDiferente = useMemo(() => lotesComPrecoDiferente(resumo?.lotes ?? lotesLidos), [resumo, lotesLidos]);
  const catDoLote = (ordem: number) => categoriasPorLote[ordem] ?? categoria;
  const rotuloCat = (v: string | null) => CATEGORIAS.find(c => c.value === v)?.label ?? '—';
  /* a baixa no rebanho por categoria (a soma das cabeças dos lotes de cada uma) */
  const baixaPorCategoria = (() => {
    const m = new Map<string, number>();
    for (const l of resumo?.lotes ?? []) {
      /* D1(a): o lote de várias faixas baixa POR FAIXA (a categoria da faixa; sem ela, a do lote) */
      const fs = loteLido(l.ordem)?.faixas;
      if (fs) for (const f of fs) { const k = rotuloCat(f.categoria ?? catDoLote(l.ordem)); m.set(k, (m.get(k) ?? 0) + f.cab); }
      else { const k = rotuloCat(catDoLote(l.ordem)); m.set(k, (m.get(k) ?? 0) + (l.cab ?? 0)); }
    }
    return [...m.entries()].map(([k, n]) => `${n} cab · ${k}`).join(' + ');
  })();
  const nomeDaFazenda = (() => { const f = fazendas.find(x => x.id === fazendaId); return f ? (f.codigo ? `${f.codigo} · ${f.nome}` : f.nome) : '—'; })();
  const categoriaLabel = CATEGORIAS.find(c => c.value === categoria)?.label ?? '—';

  return (
    <Dialog open={open} onOpenChange={v => { if (!gravando) onOpenChange(v); }}>
      <DialogContent className="flex h-[580px] max-w-[1000px] flex-col gap-2 p-4" data-testid="importar-abate">
        <DialogHeader className="flex-none">
          <DialogTitle className="text-[14px]">Importar abate · documentos do frigorífico</DialogTitle>
          <DialogDescription className="text-[10.5px]">
            Nada é gravado antes de "Criar OC e lançamentos". Diferença entre os documentos aparece aqui e nunca é ajustada.
          </DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 grid-cols-[1fr_300px] gap-3">
          {/* ── Documentos + prévia ── */}
          <div className="flex min-h-0 flex-col gap-2">
            <AreaDeArquivo regra={REGRA_PDFS} modo="um" className="h-10 flex-none" testId="importar-area"
              convite="Arraste os PDFs aqui ou clique para escolher" detalhe="NF, acerto e romaneio · PDF · NPR em foto (JPG/PNG)"
              onArquivos={fs => void receber(fs)} desabilitado={lendo || gravando || criada != null} />
            <table className="w-full table-fixed text-[10.5px]" data-testid="importar-documentos">
              <colgroup><col className="w-[150px]" /><col /><col className="w-[24px]" /></colgroup>
              <thead><tr className="h-[22px] bg-[#1B2A44] text-left text-[9.5px] font-medium text-white">
                <th className="px-1">Documento</th><th className="px-1">Como leu</th><th /></tr></thead>
              <tbody>
                {(lidos?.documentos ?? []).map(d => (
                  <tr key={d.nome} className="h-[19px] border-b border-black/[0.06]">
                    <td className="px-1 font-medium">{d.especie ? (ROTULO_ESPECIE[d.especie] ?? d.especie) : (
                      /* NPR-IMAGEM: sem leitura, o documento sobe anexado como a espécie escolhida (NPR por padrão) */
                      <span data-testid={`importar-anexar-como-${d.nome}`}>
                        <SearchableSelect value={d.nome in anexarComo ? (anexarComo[d.nome] ?? '') : 'npr'} semTodos allValue="" allLabel="Não anexar"
                          placeholder="Anexar como" onValueChange={v => setAnexarComo(a => ({ ...a, [d.nome]: especieSemLeitura(v) }))}
                          options={ESPECIES_SEM_LEITURA.map(k => ({ value: k, label: `Anexar como ${ROTULO_SEM_LEITURA[k]}` }))}
                          triggerClassName="h-[18px] text-[10px]" />
                      </span>)}</td>
                    <td className="truncate px-1" title={`${d.nome} · ${d.leitura.tipo === 'lido' ? d.leitura.rotulo : d.leitura.frase}`}>
                      {d.leitura.tipo === 'lido' ? `${d.leitura.rotulo} · lido`
                        : d.especie == null && ehImagemDoImport({ name: d.nome }) ? <FraseDaFoto npr={nprLidas[d.nome]} aReceber={pacote?.recebimento.valor ?? null} />
                        : <span className="text-amber-700">{d.leitura.frase}</span>}
                    </td>
                    <td><button type="button" className="text-[#4A5361] hover:text-red-700" aria-label={`Tirar ${d.nome}`}
                      onClick={() => void tirar(d.nome)} disabled={gravando || criada != null}>✕</button></td>
                  </tr>
                ))}
                {!lidos && <tr className="h-[19px]"><td colSpan={3} className="px-1 text-muted-foreground">{lendo ? 'Lendo…' : 'Nenhum PDF ainda'}</td></tr>}
              </tbody>
            </table>

            {diferencas.length > 0 && (
              <div className="flex-none rounded border border-amber-300 bg-amber-50 px-2 py-1 text-[10.5px] text-amber-900" data-testid="importar-diferencas">
                <div className="font-semibold">Diferenças entre os documentos (mostradas, nunca ajustadas)</div>
                {diferencas.map((d, i) => <div key={`${d.qual}-${i}`}>{d.frase}</div>)}
                {difDoAcerto != null && (
                  <div>Entra na OC como "diferença do acerto" de R$ {brl(difDoAcerto)}: os lotes ficam como as faixas e o recebimento é o líquido do acerto.</div>
                )}
              </div>
            )}

            {avisos.length > 0 && (
              <div className="flex-none rounded border border-amber-300 bg-amber-50 px-2 py-1 text-[10.5px] text-amber-900" data-testid="importar-avisos">
                <div className="font-semibold">Falta documento (não trava)</div>
                {avisos.map(t => <div key={t}>{t}</div>)}
              </div>
            )}

            {/* a prévia do banco */}
            <div className="min-h-0 flex-1 overflow-y-auto rounded border border-black/[0.08] p-2" data-testid="importar-previa">
              {!previa && <div className="text-[10.5px] text-muted-foreground">A prévia do banco aparece aqui (nada é gravado).</div>}
              {ocRepetida && (
                <div className="mb-2 rounded border border-amber-400 bg-amber-50 px-2 py-1 text-[11px] text-amber-900" data-testid="importar-oc-repetida">
                  <div className="font-semibold">Este abate já está lançado: OC de {dataBR(ocRepetida.data_operacao)} · {ocRepetida.status_comercial} · R$ {brl(ocRepetida.valor_acordado)}. Não crie outra: anexe os documentos nela.</div>
                  {ladoALado && (
                    <table className="mt-1 w-full table-fixed bg-white text-[10.5px]" data-testid="importar-docs-x-oc">
                      <colgroup><col className="w-[130px]" /><col /><col /></colgroup>
                      <thead><tr className="h-[22px] bg-[#1B2A44] text-[9.5px] font-medium text-white">
                        <th className="px-1 text-left">Campo</th><th className="px-1 text-right">Documentos</th><th className="px-1 text-right">OC de hoje</th></tr></thead>
                      <tbody>{ladoALado.map(x => (
                        <tr key={x.campo} className={`h-[19px] border-b border-black/[0.06] tabular-nums ${x.difere ? 'bg-amber-50 font-semibold text-amber-900' : 'text-[#1d232b]'}`}>
                          <td className="px-1">{x.campo}</td><td className="px-1 text-right">{x.documentos}</td><td className="px-1 text-right">{x.oc}</td></tr>))}
                      </tbody>
                    </table>
                  )}
                  {ocExistente?.ok && (
                    <div className="mt-1" data-testid="importar-o-que-anexa">
                      <div className="font-semibold">O que será feito</div>
                      <ul className="list-disc pl-4">
                        <li>Anexar à OC: {(lidos?.documentos ?? []).filter(d => d.especie).map(d => ROTULO_ESPECIE[d.especie ?? 'outro'] ?? d.especie).join(' · ')} (os PDFs junto)</li>
                        <li>{difEntraNaOc ? `Registrar a diferença do acerto (R$ ${brl(pacote?.diferenca_acerto?.valor)}) como componente do acerto`
                          : pacote?.diferenca_acerto ? 'A diferença do acerto NÃO é registrada: o líquido da OC já tem o centavo (registrar contaria 2×)' : 'Sem diferença do acerto'}</li>
                        <li>Nada de lote, rebanho ou financeiro muda: as diferenças acima ficam para conferir na OC</li>
                      </ul>
                    </div>
                  )}
                  <Button size="sm" variant="outline" className="mt-1 h-6 text-[11px]" onClick={() => { onAbrirOperacao(ocRepetida.id); onOpenChange(false); }}>Só abrir a OC</Button>
                </div>
              )}
              {parecidas?.ok === true && parecidas.outros.length > 0 && !ocRepetida && (
                <div className="mb-2 text-[11px] text-[#5A6472]" data-testid="importar-outro-abate">
                  {parecidas.outros.map(x => `Já há a OC de ${x.oc.data_operacao.split('-').reverse().join('/')} deste comprador (NF ${x.nfs.join(', ') || '—'})`).join(' · ')}: é outra NF, outro abate — não bloqueia.
                </div>
              )}
              {parecidas?.ok === false && (
                <div className="mb-2 text-[11px] text-red-700" data-testid="importar-oc-nao-verificou">Não consegui verificar se este abate já está lançado.
                  {' '}<button type="button" className="underline" onClick={() => setTentativa(t => t + 1)}>Tentar de novo</button></div>
              )}
              {previa?.ja_existe && (
                <div className="text-[11px]">
                  <div className="font-semibold">Esta NF já está na OC {previa.rotulo ?? ''}: nada será criado.</div>
                  {previa.nada_muda ? <div>Os documentos dizem o mesmo que a OC.</div> : (
                    <table className="mt-1 w-full table-fixed text-[10.5px]"><tbody>
                      {(previa.diferencas ?? []).map(d => (
                        <tr key={d.campo} className="h-[19px] border-b border-black/[0.06]">
                          <td className="w-[180px] px-1">{d.campo}</td>
                          <td className="px-1 tabular-nums">OC: {JSON.stringify(d.hoje)}</td>
                          <td className="px-1 tabular-nums">documentos: {JSON.stringify(d.pacote)}</td>
                        </tr>))}
                    </tbody></table>
                  )}
                  {previa.operacao_id && <Button size="sm" variant="outline" className="mt-2 h-6 text-[11px]"
                    onClick={() => { if (previa.operacao_id) { onAbrirOperacao(previa.operacao_id); onOpenChange(false); } }}>Abrir a OC</Button>}
                </div>
              )}
              {resumo && !previa?.ja_existe && (
                <div className="space-y-2 text-[10.5px]">
                  <div className="grid grid-cols-4 gap-2">
                    <div><div className="text-muted-foreground">Abate</div><div className="font-semibold tabular-nums">{dataBR(resumo.data)}</div></div>
                    <div><div className="text-muted-foreground">Cabeças</div><div className="font-semibold tabular-nums">{resumo.lotes.reduce((a, l) => a + (l.cab ?? 0), 0)}</div></div>
                    <div><div className="text-muted-foreground">A receber</div><div className="font-semibold tabular-nums">R$ {brl(resumo.recebimento?.valor)}</div></div>
                    <div><div className="text-muted-foreground">Vencimento</div><div className="font-semibold tabular-nums">{dataBR(resumo.recebimento?.vencimento)}</div></div>
                  </div>
                  {/* IMPORTAR-ABATE-LOTES-01 D1(a) (mock aprovado 28/11): UMA linha por lote do frigorífico (negrito) e as faixas dele embaixo
                     (↳, cinza); Bruto R$ = a soma das faixas; SENAR, Funrural, Incentivo e Líquido só no lote; TOTAL com as médias ponderadas */}
                  <table className="w-full table-fixed" data-testid="importar-lotes">
                    <colgroup><col /><col className="w-[30px]" /><col className="w-[63px]" /><col className="w-[46px]" /><col className="w-[48px]" /><col className="w-[48px]" />
                      <col className="w-[73px]" /><col className="w-[46px]" /><col className="w-[48px]" /><col className="w-[57px]" /><col className="w-[73px]" /></colgroup>
                    <thead><tr className="h-[22px] bg-[#1B2A44] text-[9.5px] font-medium text-white">
                      <th className="px-1 text-left">Lote / faixa</th><th className="px-1 text-right">Cab.</th><th className="px-1 text-right">Carcaça kg</th>
                      <th className="px-1 text-right" title="Peso vivo médio por cabeça que vai ao lote (o do lote ou o geral)">Vivo kg</th>
                      <th className="px-1 text-right" title="Rendimento de carcaça: (carcaça ÷ cab) ÷ peso vivo médio">Rend. %</th>
                      <th className="px-1 text-right" title="Valor ÷ arrobas (no lote de várias faixas, derivado)">R$/@</th><th className="px-1 text-right">Bruto R$</th>
                      <th className="px-1 text-right">SENAR</th><th className="px-1 text-right">Funrural</th>
                      <th className="px-1 text-right" title="Crédito do acerto (ex.: Incentivo Proape-Precoce), já dentro do líquido">Incentivo</th>
                      <th className="px-1 text-right">Líquido R$</th></tr></thead>
                    <tbody>
                      {resumo.lotes.map(l => {
                        const lido = loteLido(l.ordem);
                        const bruto = lido?.bruto ?? (l.valor_liquido ?? 0) + (l.senar ?? 0) + (l.funrural ?? 0) - (lido?.incentivo ?? 0);
                        return [
                          <tr key={l.ordem} className={`h-[19px] border-b border-black/[0.06] font-semibold tabular-nums ${precoDiferente.includes(l.ordem) ? 'bg-amber-50 text-amber-900' : ''}`}
                            title={[lido?.observacao, precoDiferente.includes(l.ordem) ? 'Preço por arroba diferente dos outros lotes: confira a categoria' : null].filter(Boolean).join(' · ') || undefined}>
                            <td className="truncate px-1">Lote {l.ordem}{lido?.faixas ? ` · ${lido.faixas.length} faixas` : ''}</td><td className="px-1 text-right">{l.cab}</td>
                            <td className="px-1 text-right">{brl(l.peso_carcaca_kg)}</td>
                            <td className="px-1 text-right">{brl(l.peso_vivo_medio_kg)}</td><td className="px-1 text-right">{brl(rendimentoDoLote(l))}</td>
                            <td className="px-1 text-right">{brl(l.preco_arroba)}</td><td className="px-1 text-right">{brl(bruto)}</td>
                            <td className="px-1 text-right text-red-700">{brl(l.senar)}</td><td className="px-1 text-right text-red-700">{brl(l.funrural)}</td>
                            <td className="px-1 text-right text-emerald-700">{brl(lido?.incentivo ?? 0)}</td>
                            <td className="px-1 text-right">{brl(l.valor_liquido)}</td>
                          </tr>,
                          ...(lido?.faixas ?? []).map((f, i) => (
                            <tr key={`${l.ordem}:${i}`} className="h-[19px] border-b border-black/[0.06] tabular-nums text-[#5A6472]" data-testid="importar-faixa">
                              <td className="truncate px-1 pl-[14px]" title={f.descricao}>↳ {f.descricao}</td><td className="px-1 text-right">{f.cab}</td>
                              <td className="px-1 text-right">{brl(f.peso_carcaca_kg)}</td><td className="px-1 text-right">—</td><td className="px-1 text-right">—</td>
                              <td className="px-1 text-right">{brl(f.preco_arroba)}</td><td className="px-1 text-right">{brl(f.total)}</td>
                              <td /><td /><td /><td />
                            </tr>)),
                        ];
                      })}
                      {(resumo.diferenca_acerto ?? 0) !== 0 && (
                        <tr className="h-[19px] border-b border-black/[0.06] tabular-nums text-amber-800">
                          <td className="px-1" colSpan={10}>Diferença do acerto (componente explícito)</td><td className="px-1 text-right">{brl(resumo.diferenca_acerto)}</td>
                        </tr>)}
                    </tbody>
                    {/* ajuste 1: o TOTAL = o que entra na OC; o líquido total é o a receber */}
                    <tfoot><tr className="h-[22px] bg-[#1B2A44] font-semibold tabular-nums text-white" data-testid="importar-total">
                      <td className="px-1">Total</td><td className="px-1 text-right">{totais.cab}</td><td className="px-1 text-right">{brl(totais.kg)}</td>
                      <td className="px-1 text-right">{brl(totalPonderado.vivoMedio)}</td><td className="px-1 text-right">{brl(totalPonderado.rendimentoPct)}</td>
                      <td className="px-1 text-right">{brl(totalPonderado.precoArroba)}</td><td className="px-1 text-right">{brl(totalPonderado.bruto)}</td>
                      <td className="px-1 text-right">{brl(totais.senar)}</td><td className="px-1 text-right">{brl(totais.funrural)}</td>
                      <td className="px-1 text-right">{brl(totalIncentivo)}</td>
                      <td className="px-1 text-right">{brl(totais.liquido)}</td></tr></tfoot>
                  </table>
                  {/* D1(a)/D4 a' (28/11): como nasce o a receber — a venda pelo sexo da faixa, o incentivo em conta própria, as retenções negativas */}
                  {pacote && (
                    <div data-testid="importar-como-nasce">
                      <div className="font-semibold">Como nasce o a receber (pelo plano de contas)</div>
                      <table className="mt-1 w-full table-fixed">
                        <colgroup><col className="w-[150px]" /><col /><col className="w-[84px]" /></colgroup>
                        <thead><tr className="h-[22px] bg-[#1B2A44] text-[9.5px] font-medium text-white">
                          <th className="px-1 text-left">Parte</th><th className="px-1 text-left">Conta do plano</th><th className="px-1 text-right">Valor R$</th></tr></thead>
                        <tbody>
                          {partesDoReceber(pacote).map(x => (
                            <tr key={`${x.parte}:${x.conta}`} className="h-[19px] border-b border-black/[0.06] tabular-nums">
                              <td className="truncate px-1">{ROTULO_DA_PARTE[x.parte]}</td><td className="truncate px-1" title={x.conta}>{x.conta}</td>
                              <td className={`px-1 text-right ${x.valor < 0 ? 'text-red-700' : x.parte === 'incentivo' ? 'text-emerald-700' : ''}`}>{brl(x.valor)}</td>
                            </tr>))}
                        </tbody>
                        <tfoot><tr className="h-[22px] bg-[#1B2A44] font-semibold tabular-nums text-white">
                          <td className="px-1">A receber</td><td className="truncate px-1">{pacote.recebimento.documento || 'o líquido do acerto'}</td>
                          <td className="px-1 text-right">{brl(pacote.recebimento.valor)}</td></tr></tfoot>
                      </table>
                    </div>
                  )}
                  {precoDiferente.length > 0 && (
                    <div className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-amber-900" data-testid="importar-preco-diferente">
                      {precoDiferente.length === 1 ? `O lote ${precoDiferente[0]} tem` : `Os lotes ${precoDiferente.join(', ')} têm`} preço por arroba bem diferente
                      do lote de mais cabeças: pode ser outra categoria (ex.: desclassificado). Confira a categoria de cada lote nas dúvidas.
                    </div>
                  )}
                  {/* ajuste 1: o que o "Criar" faz, em frases curtas */}
                  <div data-testid="importar-o-que-cria">
                    <div className="font-semibold">O que será criado</div>
                    <ul className="list-disc pl-4">
                      <li>OC de abate · {nomeDaFazenda} · comprador {contraparte?.nome ?? '—'} · abate em {dataBR(resumo.data)} · {resumo.lotes.length === 1 ? '1 lote' : `${resumo.lotes.length} lotes`}{lotesLidos.some(l => l.faixas) ? ' (as faixas dentro do lote)' : ''}</li>
                      <li>Baixa no rebanho: {baixaPorCategoria || `${totais.cab} cab · ${categoriaLabel}`} · em {dataBR(resumo.data)} · {nomeDaFazenda}</li>
                      <li>Lançamento a receber: R$ {brl(resumo.recebimento?.valor)} · vence {dataBR(resumo.recebimento?.vencimento)} · um só (casa com o extrato); as contas acima saem pela OC, sem caixa</li>
                      {pacote && chavesDaImportacao.length > 0 && <li>{pacote.recebimento.documento || 'A NF do frigorífico'} na Receita: fica "já lançada" (por esta OC), sem abrir Novo lançamento</li>}
                      <li title={(lidos?.documentos ?? []).map(d => d.nome).join(' · ')}>Documentos anexados: {resumo.documentos.map(rotuloDoDocumento).join(' · ') || '—'}</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Dúvidas ── */}
          <div className="flex min-h-0 flex-col gap-2 overflow-y-auto" data-testid="importar-duvidas">
            <div className="text-[11px] font-semibold">Dúvidas {duvidas.length > 0 ? `· ${duvidas.length} em aberto` : '· respondidas'}</div>
            <label className={`text-[10.5px] ${fazendaId && !fazendaConfirmada ? 'rounded-sm bg-amber-50 px-1 ring-1 ring-amber-500' : ''}`} id={ID_DA_DUVIDA.fazenda}>{FRASE_DUVIDA.fazenda}
              <SearchableSelect value={fazendaId ?? ''} onValueChange={v => { setFazendaId(v || null); setFazendaConfirmada(v !== ''); }} semTodos allValue="" allLabel="Escolha a fazenda" placeholder="Buscar fazenda"
                options={fazendas.map(f => ({ value: f.id, label: f.codigo ? `${f.codigo} · ${f.nome}` : f.nome }))} triggerClassName="h-[22px] text-[11px]" />
              {fazendaSugerida && (fazendaId === fazendaSugerida.fazenda.id
                ? (fazendaConfirmada
                    ? <span className="text-[9.5px] text-muted-foreground" data-testid="importar-fazenda-sugerida">{fazendaSugerida.pela === 'ie' ? 'Pela inscrição estadual da NF' : 'Pelo endereço da NF'} · confirmada</span>
                    : <span className="mt-0.5 flex items-center gap-2" data-testid="importar-fazenda-sugerida">
                        <span className={`text-[9.5px] ${fazendaSugerida.pela === 'ie' ? 'text-[#5A6472]' : 'font-semibold text-amber-700'}`}>
                          {fazendaSugerida.pela === 'ie' ? 'Sugerida pela inscrição estadual da NF' : 'Sugerida pelo endereço da NF — CONFIRA'}</span>
                        <Button type="button" size="sm" className="h-[22px] flex-none px-2 text-[10.5px]" onClick={() => setFazendaConfirmada(true)}
                          data-testid="importar-confirmar-fazenda">Confirmar a fazenda</Button>
                      </span>)
                : <span className="text-[9.5px] text-amber-700" data-testid="importar-fazenda-sugerida">A NF indica {fazendaSugerida.fazenda.nome}</span>)}
            </label>
            <label className="text-[10.5px]" id={ID_DA_DUVIDA.contraparte}>{FRASE_DUVIDA.contraparte}
              <FavorecidoSelect<FornecedorLido> value={contraparte?.id ?? ''} clienteId={clienteId || null}
                onChange={id => { if (!id) setContraparte(null); }} onSelected={x => setContraparte({ id: x.id, nome: x.nome })}
                limpavel placeholder="Escolha o frigorífico" triggerClassName="h-[22px] text-[11px]" />
              {lidos?.nomeFrigorifico && <span className="text-[9.5px] text-muted-foreground">Lido no PDF: {lidos.nomeFrigorifico}{lidos.cnpjFrigorifico ? ` · ${lidos.cnpjFrigorifico}` : ''}</span>}
            </label>
            <label className="text-[10.5px]" id={ID_DA_DUVIDA.categoria}>{FRASE_DUVIDA.categoria}
              <SearchableSelect value={categoria ?? ''} onValueChange={v => { setCategoria(v || null); setCategoriaDoDocumento(null); }} semTodos allValue="" allLabel="Escolha a categoria" placeholder="Buscar categoria"
                options={CATEGORIAS.map(c => ({ value: c.value, label: c.label }))} triggerClassName="h-[22px] text-[11px]" />
              {categoriaDoDocumento && <span className="text-[9.5px] text-muted-foreground" data-testid="importar-categoria-do-documento">
                {categoriaDoDocumento === 'Mista' ? 'Mista: faixas de categorias diferentes (veja por faixa)' : `Do documento: o acerto diz ${rotuloCat(categoriaDoDocumento)}`}</span>}
            </label>
            {lotesLidos.some(l => l.faixas) && (
              <div className="text-[10.5px]" data-testid="importar-categoria-por-faixa">
                <div className="text-muted-foreground">Por faixa (sem escolha, a do documento)</div>
                {lotesLidos.flatMap(l => (l.faixas ?? []).map((f, i) => (
                  <div key={`${l.ordem}:${i}`} className="mt-0.5 grid grid-cols-[134px_1fr] items-center gap-1">
                    <span className="truncate tabular-nums" title={`Lote ${l.ordem} · faixa ${f.descricao} · ${f.cab} cab`}>Lote {l.ordem} · {f.descricao} · {f.cab}</span>
                    <SearchableSelect value={categoriasPorFaixa[`${l.ordem}:${i + 1}`] ?? ''} semTodos allValue=""
                      allLabel={f.categoria ? `${rotuloCat(f.categoria)} (do acerto)` : 'A do lote'} placeholder="Buscar categoria"
                      onValueChange={v => setCategoriasPorFaixa(c => ({ ...c, [`${l.ordem}:${i + 1}`]: v || null }))}
                      options={CATEGORIAS.map(c => ({ value: c.value, label: c.label }))} triggerClassName="h-[22px] text-[11px]" />
                  </div>)))}
              </div>
            )}
            {lotesLidos.length > 1 && (
              <div className="text-[10.5px]" data-testid="importar-categoria-por-lote">
                <div className="text-muted-foreground">Por lote (sem escolha, a de cima)</div>
                {lotesLidos.map(l => (
                  <div key={l.ordem} className={`mt-0.5 grid grid-cols-[134px_1fr] items-center gap-1 ${precoDiferente.includes(l.ordem) ? 'text-amber-800' : ''}`}>
                    <span className="whitespace-nowrap tabular-nums" title={l.observacao}>Lote {l.ordem} · {l.cab} cab · {brl(l.preco_arroba)}/@</span>
                    <SearchableSelect value={categoriasPorLote[l.ordem] ?? ''} semTodos allValue="" allLabel={categoria ? `${rotuloCat(categoria)} (a de cima)` : 'A de cima'}
                      placeholder="Buscar categoria" onValueChange={v => setCategoriasPorLote(c => ({ ...c, [l.ordem]: v || null }))}
                      options={CATEGORIAS.map(c => ({ value: c.value, label: c.label }))} triggerClassName="h-[22px] text-[11px]" />
                  </div>
                ))}
              </div>
            )}
            <label className="text-[10.5px]" id={ID_DA_DUVIDA.peso_vivo}>{FRASE_DUVIDA.peso_vivo}
              <CampoNumeroComConta valor={pesoVivo} onChange={setPesoVivo} casas={2} className="h-[22px] text-[11px]" />
              <span className="text-[9.5px] text-muted-foreground">O romaneio traz só a carcaça: o peso vivo é o da saída da fazenda.</span>
            </label>
            {lotesLidos.length > 1 && (
              <div className="text-[10.5px]" data-testid="importar-peso-por-lote">
                <div className="text-muted-foreground">Peso vivo por lote (vazio, o de cima)</div>
                {lotesLidos.map(l => (
                  <div key={l.ordem} className="mt-0.5 grid grid-cols-[134px_1fr] items-center gap-1" data-testid={`importar-peso-lote-${l.ordem}`}>
                    <span className="whitespace-nowrap tabular-nums" title={l.observacao}>Lote {l.ordem} · {l.cab} cab</span>
                    <CampoNumeroComConta valor={pesosPorLote[l.ordem] ?? null} onChange={v => setPesosPorLote(p => ({ ...p, [l.ordem]: v }))} casas={2}
                      placeholder={pesoVivo != null && pesoVivo > 0 ? `${brl(pesoVivo)} (o de cima)` : 'o de cima'} className="h-[22px] text-[11px]" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Rodapé ── */}
        <div className="flex h-[32px] flex-none items-center gap-2 border-t pt-2">
          <Button variant="outline" size="sm" className="h-7 flex-none text-[11px]" onClick={() => onOpenChange(false)} disabled={gravando}>
            {criada ? 'Fechar' : 'Cancelar'}</Button>
          {/* Chat 13/11 10:10: o motivo do botão apagado fica AO LADO do botão (o Gabriel não o via no canto esquerdo) */}
          <span className={`min-w-0 flex-1 text-right text-[10.5px] ${recusa ? 'text-red-700' : motivoDoCriar && !criada ? 'font-semibold text-amber-800' : 'text-[#5A6472]'}`} data-testid="importar-motivo">
            {recusa ?? (criada ? (anexos ?? (anexada ? 'Documentos registrados · anexando os PDFs…' : 'OC criada · anexando os PDFs…'))
              : duvidas.length > 0 && montagem?.m && !montagem.m.recusa
                ? <>Responda as dúvidas: {duvidas.map((d, i) => (
                    <span key={d}>{i > 0 && ' · '}<button type="button" className="underline hover:text-[#1B2A44]" onClick={() => irParaADuvida(d)}
                      data-testid={`importar-ir-${d}`}>{FRASE_DUVIDA[d].replace('?', '')}</button></span>))}</>
                : motivoDoCriar ?? 'Pronto para criar')}
          </span>
          <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => void verPrevia()}
            disabled={!pacote || conferindo || gravando || criada != null}>{conferindo ? 'Conferindo…' : 'Ver prévia'}</Button>
          {ocRepetida ? (
            <Button size="sm" className="h-7 text-[11px]" onClick={() => void anexarNaOc()}
              disabled={motivoDoCriar !== 'Pronto para anexar à OC existente' || gravando || criada != null} title={motivoDoCriar ?? undefined} data-testid="importar-anexar">
              {gravando ? 'Anexando…' : 'Anexar à OC existente'}</Button>
          ) : (
            <Button size="sm" className="h-7 text-[11px]" onClick={() => void criar()}
              disabled={motivoDoCriar != null || gravando || criada != null} title={motivoDoCriar ?? undefined} data-testid="importar-criar">
              {gravando ? 'Criando…' : 'Criar OC e lançamentos'}</Button>
          )}
        </div>

        {criada && (
          <AnexarOsPdfs operacaoId={criada} clienteId={clienteId} arquivos={arquivosPorEspecie} semLeitura={arquivosSemLeitura}
            aoTerminar={falhas => {
              setAnexos(falhas === 0 ? (anexada ? 'Documentos anexados à OC existente.' : 'OC criada com os PDFs anexados.')
                : `${anexada ? 'Documentos registrados' : 'OC criada'} · ${falhas} PDF(s) não anexaram: anexe na aba Documentos.`);
              onAbrirOperacao(criada);
            }} />
        )}
      </DialogContent>
    </Dialog>
  );
}
