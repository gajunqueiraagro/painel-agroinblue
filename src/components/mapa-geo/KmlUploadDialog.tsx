/**
 * MAPA-IMPORT-01b — "Importar mapa da fazenda" (mock aprovado `docs/mocks/mock-importar-mapa-v2.html`, 30/10/2026).
 * Cada polígono do arquivo ganha um DESTINO (pasto da fazenda, pasto novo, área da fazenda ou "Não importar"); a regra é a de
 * `src/lib/mapa/destinoDoPoligono.ts` (sugestão inicial, o que barra o Salvar, o que vai gravar). Gravar troca o mapa inteiro da fazenda
 * numa transação (`fn_mapa_fazenda_substituir`), criando os pastos novos no mesmo passo.
 * Layout fixo: 900px de largura, 640px de altura (até 95% da janela), cabeçalho e rodapé de 40px; só o corpo da tabela rola; a barra de
 * seleção tem lugar reservado; o "Remover mapa atual" tem lugar reservado (nada se desloca).
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { SearchableSelect, type OpcaoSearchable } from '@/components/ui/searchable-select';
import { Loader2, X } from 'lucide-react';
import { ErroDoMapa, fraseSemPoligono, lerArquivoDeMapa } from '@/lib/kmlParser';
import { useSoltarArquivo } from '@/lib/arquivo/useSoltarArquivo';
import type { RegraDeAceite } from '@/lib/arquivo/aceitarArquivo';
import { areaEmHectares, areaNaTabela } from '@/lib/mapa/areaDoPoligono';
import {
  AREAS_DA_FAZENDA, ROTULO_DA_AREA, aplicarEmLote, arquivoDeTalhoes, contarLinhas, contarParaNumerar, destinoDoValor, itensParaGravar,
  montarLinhas, numerarLinhas, problemasDasLinhas, renumerarNumerados, semNome, situacaoDaLinha, trocarDestino, trocarNome, valorDoDestino, type CorDaSituacao,
  type LinhaDoMapa,
} from '@/lib/mapa/destinoDoPoligono';
import type { PoligonoParaGravar } from '@/hooks/usePastoGeometrias';
import type { Pasto } from '@/hooks/usePastos';
import { PreviaDoMapa } from './PreviaDoMapa';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Grava o mapa; `aoRecusar` recebe a frase da recusa (escrita no rodapé). Devolve se gravou. */
  onUpload: (itens: PoligonoParaGravar[], aoRecusar: (frase: string) => void) => Promise<boolean>;
  /** O gesto contrário: tira o mapa atual da fazenda. */
  onRemove?: () => Promise<boolean>;
  /** Os pastos da fazenda (ativos e inativos: os inativos só entram na regra do nome repetido). */
  pastos: Pasto[];
  hasExistingMap?: boolean;
  fazendaId?: string | null;
  fazendaCodigo?: string | null;
  fazendaNome?: string | null;
}

const REGRA_DO_MAPA: RegraDeAceite = { tipos: ['kml', 'kmz', 'geojson'] };
/* ⚠ A LISTA DO SELETOR ACIMA DO MODAL (MAPA-IMPORT-01b-fix1, medido): este modal fica em z-[1000] (acima dos controles do Leaflet da
   página do mapa) e o painel do `SearchableSelect` nasce em z-50 — abria ATRÁS do modal e parecia não abrir. */
const LISTA_ACIMA_DO_MODAL = 'z-[1100]';
const LARGURAS = [22, 132, 62, 176, 92];
const LARGURA_DA_TABELA = LARGURAS.reduce((s, w) => s + w, 0);

const SELO: Record<CorDaSituacao, string> = {
  vermelho: 'bg-[#FBE3E0] text-[#B03A2E]',
  azul: 'bg-[#E3ECF8] text-[#1F5FA8]',
  verde: 'bg-[#E3F2E8] text-[#2F6E45]',
  cinza: 'bg-[#ECEEF1] text-[#5A6472]',
  ambar: 'bg-[#F6EBC8] text-[#7A5A06]',
};

function dataDoCadastro(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const [a, m, d] = iso.slice(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : null;
}

function opcoesDosPastos(ativos: readonly Pasto[], primeiro: ReadonlySet<string>): OpcaoSearchable[] {
  const porNome = [...ativos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true, sensitivity: 'base' }));
  return [
    ...porNome.filter(p => primeiro.has(p.id)).map(p => ({ value: `pasto:${p.id}`, label: p.nome, hint: 'candidato' })),
    ...porNome.filter(p => !primeiro.has(p.id)).map(p => ({ value: `pasto:${p.id}`, label: p.nome, hint: 'pasto' })),
  ];
}

/* MAPA-IMPORT-01c: a área só pelo nome; o grupo vai no hint à direita ("área"), como o "pasto" dos pastos. */
const OPCOES_DE_AREA: OpcaoSearchable[] = AREAS_DA_FAZENDA.map(a => ({ value: `area:${a}`, label: ROTULO_DA_AREA[a], hint: 'área' }));
const OPCAO_NAO: OpcaoSearchable = { value: 'nao', label: 'Não importar' };
/* MAPA-IMPORT-KMZ-01 etapa 2 (D4) — o que nasce NOVO do mapa: pasto (pecuária) ou talhão (lavoura · eucalipto) — todos linhas de `pastos` */
const OPCOES_DE_NOVO: OpcaoSearchable[] = [
  { value: 'novo', label: '+ Novo pasto' },
  { value: 'talhao:agricultura', label: '+ Novo talhão (lavoura)' },
  { value: 'talhao:eucalipto', label: '+ Novo talhão (eucalipto)' },
];

function Card({ titulo, valor, cor, destaque, dica }: { titulo: string; valor: string; cor: string; destaque?: boolean; dica?: string }) {
  return (
    <div className="h-10 w-[104px] flex-none rounded-md bg-white px-2 py-[5px]" style={{ borderLeft: `3px solid ${cor}` }} title={dica}>
      <div className="text-[9px] leading-[11px] text-[#4A5361]">{titulo}</div>
      <div className="text-[15px] font-semibold leading-[18px] tabular-nums" style={destaque ? { color: cor } : undefined}>{valor}</div>
    </div>
  );
}

export function KmlUploadDialog({
  open, onOpenChange, onUpload, onRemove, pastos, hasExistingMap, fazendaId, fazendaCodigo, fazendaNome,
}: Props) {
  const [arquivo, setArquivo] = useState<{ nome: string; pontos: number } | null>(null);
  const [linhas, setLinhas] = useState<LinhaDoMapa[]>([]);
  const [erroDoArquivo, setErroDoArquivo] = useState('');
  const [lendo, setLendo] = useState(false);
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [destinoDoLote, setDestinoDoLote] = useState('');
  const [acesa, setAcesa] = useState<number | null>(null);
  const [erroDoBanco, setErroDoBanco] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const linhaRefs = useRef(new Map<number, HTMLTableRowElement>());

  const ativos = useMemo(
    () => pastos.filter(p => p.ativo && (!fazendaId || p.fazenda_id === fazendaId)),
    [pastos, fazendaId],
  );
  const daFazenda = useMemo(() => pastos.filter(p => !fazendaId || p.fazenda_id === fazendaId), [pastos, fazendaId]);
  const problemas = useMemo(() => problemasDasLinhas(linhas, daFazenda), [linhas, daFazenda]);
  const contagem = useMemo(() => contarLinhas(linhas, ativos), [linhas, ativos]);
  const opcoesDoLote = useMemo<OpcaoSearchable[]>(() => [
    ...opcoesDosPastos(ativos, new Set()),
    ...OPCOES_DE_NOVO,
    ...OPCOES_DE_AREA,
    OPCAO_NAO,
  ], [ativos]);

  const lerArquivo = useCallback(async (file: File) => {
    setErroDoArquivo('');
    setErroDoBanco('');
    setMarcadas(new Set());
    setLendo(true);
    try {
      const lido = await lerArquivoDeMapa(file);
      setArquivo({ nome: file.name, pontos: lido.pontosIgnorados });
      if (lido.poligonos.length === 0) {
        setLinhas([]);
        /* MAPA-IMPORT-KMZ-01: diz o que o arquivo tem (pontos, linhas), nunca só "nenhum polígono" */
        setErroDoArquivo(fraseSemPoligono(lido));
        return;
      }
      const poligonos = lido.poligonos.map(p => ({ nome: p.name, geojson: p.geojson, areaHa: areaEmHectares(p.geojson) }));
      /* D1 — o arquivo de TALHÕES ("TALHOES Barra Bonita.kmz"): as linhas sem destino nascem "+ Novo talhão (lavoura)" */
      setLinhas(montarLinhas(poligonos, ativos, fazendaId, arquivoDeTalhoes(file.name)));
    } catch (err) {
      console.error(err);
      setArquivo({ nome: file.name, pontos: 0 });
      setLinhas([]);
      /* MAPA-IMPORT-KMZ-01: a recusa da leitura com o MOTIVO (XML inválido com linha e coluna; KMZ sem .kml) */
      setErroDoArquivo(err instanceof ErroDoMapa ? err.message : 'Não foi possível ler o mapa. Confira se o arquivo é KML, KMZ ou GeoJSON.');
    } finally {
      setLendo(false);
    }
  }, [ativos, fazendaId]);

  /* UI-ARRASTAR-ARQUIVO-01b: o arquivo arrastado e o escolhido no seletor passam pelo MESMO dono (`useSoltarArquivo`). */
  const soltar = useSoltarArquivo({ regra: REGRA_DO_MAPA, desabilitado: salvando, onArquivos: arquivos => { if (arquivos[0]) void lerArquivo(arquivos[0]); } });

  const limpar = () => {
    setArquivo(null);
    setLinhas([]);
    setErroDoArquivo('');
    setMarcadas(new Set());
    setDestinoDoLote('');
    setAcesa(null);
    setErroDoBanco('');
    soltar.limparRecusa();
    if (inputRef.current) inputRef.current.value = '';
  };

  const fechar = () => {
    if (salvando || removendo) return;
    limpar();
    onOpenChange(false);
  };

  /* MAPA-IMPORT-KMZ-01 etapa 2 — o nome editável e o "Numerar sem nome / repetidos" (D1–D3, pela posição no mapa) */
  const paraNumerar = useMemo(() => contarParaNumerar(linhas), [linhas]);
  const numerar = () => { setErroDoBanco(''); setLinhas(ls => numerarLinhas(ls, daFazenda)); };
  const mudarNome = (i: number, nome: string) => { setErroDoBanco(''); setLinhas(ls => trocarNome(ls, i, nome)); };

  const mudarDestino = (i: number, valor: string) => {
    setErroDoBanco('');
    /* etapa 2 (Chat 13:25): numerada que muda de destino é renumerada com o prefixo novo (Pasto ↔ Talhão) */
    setLinhas(ls => renumerarNumerados(trocarDestino(ls, i, destinoDoValor(valor)), daFazenda));
  };

  const aplicarLote = () => {
    if (marcadas.size === 0 || !destinoDoLote) return;
    setErroDoBanco('');
    setLinhas(ls => renumerarNumerados(aplicarEmLote(ls, marcadas, destinoDoValor(destinoDoLote)), daFazenda));
    setMarcadas(new Set());
    setDestinoDoLote('');
  };

  const marcar = (i: number, sim: boolean) => setMarcadas(m => {
    const n = new Set(m);
    if (sim) n.add(i); else n.delete(i);
    return n;
  });
  const todasMarcadas = linhas.length > 0 && marcadas.size === linhas.length;

  /* UX-OBRIGATORIOS-01: com linha sem destino ou repetida, nada grava; as linhas já estão em vermelho e a primeira vem para a vista. */
  const salvar = async () => {
    setErroDoBanco('');
    if (linhas.length === 0) return;
    if (problemas.size > 0) {
      const primeira = linhas.find(l => problemas.has(l.i));
      if (primeira) linhaRefs.current.get(primeira.i)?.scrollIntoView({ block: 'center' });
      return;
    }
    setSalvando(true);
    try {
      const ok = await onUpload(itensParaGravar(linhas), frase => setErroDoBanco(frase));
      if (ok) limpar();
    } finally {
      setSalvando(false);
    }
  };

  const remover = async () => {
    if (!onRemove) return;
    setRemovendo(true);
    try {
      const ok = await onRemove();
      if (ok) { limpar(); onOpenChange(false); }
    } finally {
      setRemovendo(false);
    }
  };

  const mensagem = erroDoBanco
    || (contagem.escolher === 1 ? 'Falta 1 polígono sem destino — escolha um destino ou "Não importar"' : '')
    || (contagem.escolher > 1 ? `Faltam ${contagem.escolher} polígonos sem destino — escolha um destino ou "Não importar"` : '')
    || (problemas.size > 0 ? `${problemas.size} polígonos com destino repetido — troque o destino de um deles` : '');
  const temArquivo = linhas.length > 0;
  const titulo = [fazendaCodigo, fazendaNome].filter(Boolean).join(' · ');
  const semMapaNomes = contagem.semMapa.map(p => {
    const fim = dataDoCadastro(p.data_fim);
    return fim ? `${p.nome} (encerrado ${fim})` : p.nome;
  });
  const semMapaVisiveis = semMapaNomes.slice(0, 3);
  const semMapaResto = semMapaNomes.length - semMapaVisiveis.length;

  return (
    <Dialog open={open} onOpenChange={o => { if (!o) fechar(); }}>
      <DialogContent
        className="z-[1000] flex h-[min(640px,95vh)] w-[900px] max-w-[900px] flex-col gap-0 overflow-hidden rounded-lg border-0 bg-[#EEF0F3] p-0 [&>button:last-child]:hidden"
        aria-describedby={undefined}
        {...soltar.alvo}
        data-testid="importar-mapa"
      >
        {/* Cabeçalho 40px — UM só ✕ (o do primitivo fica escondido) */}
        <div className="flex h-10 flex-none items-center gap-2.5 bg-[#1B2A44] px-3.5 text-white">
          <DialogTitle className="text-[13px] font-semibold leading-none">Importar mapa da fazenda</DialogTitle>
          <span className="text-[10px] text-[#AEB9CC]">{titulo}</span>
          <button type="button" onClick={fechar} className="ml-auto text-[#AEB9CC] hover:text-white" aria-label="Fechar">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Arquivo + contadores (40px) */}
        <div className="flex flex-none gap-2 px-3 pb-1.5 pt-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            title={arquivo ? `${arquivo.nome} — clique para trocar o arquivo` : 'Selecionar arquivo KML, KMZ ou GeoJSON'}
            data-reticencias-com-title
            className={`flex h-10 w-[226px] flex-none flex-col justify-center rounded-md px-2 py-[5px] text-left ${soltar.sobre ? 'bg-[#E6EEF8] ring-1 ring-[#1F5FA8]' : 'bg-white'}`}
          >
            <span className="truncate text-[11px] font-semibold leading-[13px]">{arquivo ? arquivo.nome : 'Selecionar arquivo'}</span>
            <span className="truncate text-[9px] leading-[11px] text-[#5A6472]">
              {lendo ? 'Lendo o arquivo…'
                : arquivo && temArquivo ? `${linhas.length} polígonos · ${arquivo.pontos} pontos de rótulo ignorados`
                : 'Clique para escolher · ou arraste para cá'}
            </span>
          </button>
          {/* MAPA-IMPORT-KMZ-01 etapa 2 (Gabriel 01/12 12:49: "o quadro não abre o seletor"): SEM `accept` — no Safari/macOS o filtro por extensão
              (.kmz/.geojson não têm tipo no sistema) deixa os arquivos APAGADOS no seletor; quem confere é a MESMA regra do arrastar
              (`REGRA_DO_MAPA`, a recusa com o motivo no lugar da frase). O valor zera a cada escolha (escolher o mesmo arquivo de novo funciona). */}
          <input ref={inputRef} type="file" className="hidden" data-testid="importar-mapa-arquivo"
            onChange={e => { soltar.receber(e.target.files); e.target.value = ''; }} />
          <Card titulo="Pastos ligados" valor={temArquivo ? String(contagem.ligados) : '—'} cor="#3E8E5A" />
          {/* etapa 2 — os novos: pasto | talhão (o title diz) */}
          <Card titulo="Novos (P | T)" valor={temArquivo ? `${contagem.novos} | ${contagem.talhoes}` : '—'} cor="#1F5FA8"
            dica="Novos: pastos | talhões" />
          <Card titulo="Áreas da fazenda" valor={temArquivo ? String(contagem.areas) : '—'} cor="#8A93A0" />
          <Card titulo="A escolher" valor={temArquivo ? String(contagem.escolher) : '—'} cor="#C0392B" destaque />
          <Card titulo="Sem mapa" valor={temArquivo ? String(contagem.semMapa.length) : '—'} cor="#1B2A44" />
        </div>

        {/* Pastos ativos do cadastro sem polígono (18px) */}
        <div className="h-[18px] flex-none px-3 pt-1 text-[9.5px] leading-[14px] text-[#4A5361]" title={semMapaNomes.join(' · ')}>
          {soltar.recusa || erroDoArquivo ? <span className="text-[#B03A2E]">{soltar.recusa || erroDoArquivo}</span>
            : !temArquivo ? null
            : semMapaNomes.length === 0 ? 'Todos os pastos ativos do cadastro têm polígono no arquivo.'
            : (
              <>
                Cadastro sem polígono no arquivo:{' '}
                {semMapaVisiveis.map((n, k) => <span key={n}>{k > 0 ? ' · ' : ''}<b className="text-[#1d232b]">{n}</b></span>)}
                {semMapaResto > 0 ? ` e mais ${semMapaResto}` : ''} — ficam sem mapa, dá para desenhar depois.
              </>
            )}
        </div>

        {/* Corpo: tabela 496px | prévia */}
        <div className="flex min-h-0 flex-1 gap-2 px-3">
          <div className="relative flex min-h-0 w-[496px] flex-none flex-col rounded-md bg-white">
            {/* Barra de seleção — lugar SEMPRE reservado (28px): a tabela não muda de altura nem de posição */}
            <div className={`flex h-7 flex-none items-center gap-2 rounded-t-md px-2 text-[10.5px] ${marcadas.size > 0 ? 'bg-[#1F5FA8] text-white' : 'bg-[#F3F5F8] text-[#6B7480]'}`}>
              {marcadas.size > 0 ? (
                <>
                  <b className="w-[86px] flex-none tabular-nums">{marcadas.size} selecionados</b>
                  <span className="flex-none">Destino:</span>
                  <div className="w-[168px] flex-none text-[#1d232b]">
                    <SearchableSelect value={destinoDoLote} onValueChange={setDestinoDoLote} options={opcoesDoLote}
                      allLabel="Escolher…" allValue="" semTodos dense contentClassName={LISTA_ACIMA_DO_MODAL}
                      triggerClassName="h-[18px] px-1.5 text-[10px]" />
                  </div>
                  <button type="button" onClick={aplicarLote} disabled={!destinoDoLote}
                    className="flex h-[18px] flex-none items-center rounded-[3px] bg-white px-2.5 font-semibold text-[#1F5FA8] disabled:opacity-60">
                    Aplicar
                  </button>
                  <button type="button" onClick={() => setMarcadas(new Set())} className="ml-auto flex-none text-[#CFE0F5] hover:text-white">
                    Limpar seleção
                  </button>
                </>
              ) : (
                <>
                  {/* etapa 2 — o "Numerar" mora AQUI, à direita, com lugar reservado (a barra não muda de altura) */}
                  <span className="min-w-0 flex-1 whitespace-nowrap" data-testid="importar-mapa-barra-texto">
                    {!temArquivo ? ''
                      : paraNumerar.semNome || paraNumerar.repetidos
                        ? [paraNumerar.semNome ? `${paraNumerar.semNome} sem nome` : '', paraNumerar.repetidos ? `${paraNumerar.repetidos} repetidos` : '']
                          .filter(Boolean).join(' · ')
                        : linhas.some(l => l.numerado) ? 'Numerados pela posição no mapa · clique no nome' : 'Marque para dar o mesmo destino a vários'}
                  </span>
                  {temArquivo && (
                    <button type="button" onClick={numerar} disabled={!paraNumerar.semNome && !paraNumerar.repetidos} data-testid="importar-mapa-numerar"
                      title="Preenche os sem nome (Talhão 01…/Pasto 01…) e os repetidos (X - 2) pela posição no mapa (norte → sul, oeste → leste). Dá para editar depois."
                      className="flex h-[18px] flex-none items-center whitespace-nowrap rounded-[3px] border border-[#1F5FA8] bg-white px-2 text-[10px] font-semibold text-[#1F5FA8] disabled:border-[#CBD2DB] disabled:text-[#9AA3AE]">
                      Numerar sem nome / repetidos
                    </button>
                  )}
                </>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto" style={{ scrollbarGutter: 'stable' }} data-testid="importar-mapa-corpo">
              <table className="border-collapse" style={{ tableLayout: 'fixed', width: LARGURA_DA_TABELA }}>
                <colgroup>{LARGURAS.map((w, k) => <col key={k} style={{ width: w }} />)}</colgroup>
                <thead>
                  <tr>
                    {['', 'Nome', 'Área ha', 'Destino', 'Situação'].map((t, k) => (
                      <th key={k} className={`sticky top-0 z-[1] h-[22px] whitespace-nowrap bg-[#2B3A55] text-[10px] font-semibold text-white ${k === 0 ? 'pl-1.5' : 'px-1.5'} ${k === 2 ? 'text-right' : 'text-left'}`}>
                        {k === 0 ? (
                          <Checkbox checked={todasMarcadas} disabled={!temArquivo} aria-label="Marcar todos"
                            onCheckedChange={v => setMarcadas(v === true ? new Set(linhas.map(l => l.i)) : new Set())}
                            className="h-[11px] w-[11px] rounded-[2px] border-[#8FA0BD] [&_svg]:h-[9px] [&_svg]:w-[9px]" />
                        ) : t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l, k) => {
                    const motivo = problemas.get(l.i);
                    const situacao = situacaoDaLinha(l, motivo);
                    const marcada = marcadas.has(l.i);
                    const fundo = marcada ? 'bg-[#EAF1FB]' : motivo ? 'bg-[#FFF6F4]' : k % 2 === 1 ? 'bg-[#F7F8FA]' : 'bg-white';
                    const opcoes: OpcaoSearchable[] = [
                      ...opcoesDosPastos(ativos, new Set(l.candidatos.map(c => c.id))),
                      ...OPCOES_DE_NOVO,
                      ...OPCOES_DE_AREA,
                      OPCAO_NAO,
                    ];
                    const rotulo = opcoes.find(o => o.value === valorDoDestino(l.destino))?.label ?? 'Escolher…';
                    return (
                      <tr
                        key={l.i}
                        ref={el => { if (el) linhaRefs.current.set(l.i, el); else linhaRefs.current.delete(l.i); }}
                        onMouseEnter={() => setAcesa(l.i)}
                        onMouseLeave={() => setAcesa(a => (a === l.i ? null : a))}
                        className={`${fundo} ${acesa === l.i ? 'outline outline-2 -outline-offset-2 outline-[#1B2A44]' : ''}`}
                        title={motivo}
                        data-pendente={motivo ? 'sim' : undefined}
                      >
                        <td className="h-5 border-b border-[#EEF0F2] pl-1.5">
                          <Checkbox checked={marcada} onCheckedChange={v => marcar(l.i, v === true)} aria-label={`Marcar ${l.nome}`}
                            className="h-[11px] w-[11px] rounded-[2px] border-[#9AA3AE] [&_svg]:h-[9px] [&_svg]:w-[9px]" />
                        </td>
                        {/* etapa 2 — o NOME se digita (vale para o + Novo pasto/talhão); "sem nome" em cinza itálico; o do arquivo no title */}
                        <td className="h-5 border-b border-[#EEF0F2] px-1" title={l.nomeDoArquivo !== l.nome ? `${l.nome} (no arquivo: ${l.nomeDoArquivo || 'vazio'})` : l.nome}>
                          <Input value={semNome(l.nome) && !l.numerado ? '' : l.nome} placeholder="sem nome" aria-label="Nome do polígono"
                            onChange={e => mudarNome(l.i, e.target.value)} data-testid="importar-mapa-nome"
                            className={`h-4 rounded-[3px] border-transparent px-1 py-0 text-[10.5px] shadow-none hover:border-[#CBD2DB] focus-visible:border-[#1F5FA8] focus-visible:ring-1 focus-visible:ring-[#cfe0f5] focus-visible:ring-offset-0 placeholder:italic placeholder:text-[#8A93A0] ${l.numerado ? 'bg-[#F3F7FC]' : 'bg-transparent'}`} />
                        </td>
                        <td className="h-5 border-b border-[#EEF0F2] px-1.5 text-right text-[10.5px] tabular-nums">{areaNaTabela(l.areaHa)}</td>
                        <td className="h-5 border-b border-[#EEF0F2] px-1.5" title={motivo ? `${rotulo} — ${motivo}` : rotulo}>
                          <SearchableSelect
                            value={valorDoDestino(l.destino)}
                            onValueChange={v => mudarDestino(l.i, v)}
                            options={opcoes}
                            allLabel="Escolher…"
                            allValue=""
                            semTodos
                            dense
                            contentClassName={LISTA_ACIMA_DO_MODAL}
                            triggerClassName={`h-4 px-1.5 text-[10px] rounded-[3px] ${motivo ? 'border-[#C0392B] text-[#C0392B]' : 'border-[#CBD2DB]'}`}
                          />
                        </td>
                        <td className="h-5 border-b border-[#EEF0F2] px-1.5">
                          <span className={`whitespace-nowrap rounded-lg px-[5px] py-px text-[9px] font-semibold ${SELO[situacao.cor]}`}>{situacao.texto}</span>
                        </td>
                      </tr>
                    );
                  })}
                  {!temArquivo && (
                    <tr>
                      <td colSpan={5} className="px-3 pt-6 text-center text-[10.5px] text-[#6B7480]">
                        {lendo ? 'Lendo o arquivo…' : 'Selecione o arquivo do mapa (KML, KMZ ou GeoJSON) no quadro acima, ou arraste para cá.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div className="min-w-0 flex-1 rounded-md bg-white p-1.5">
            {temArquivo ? (
              <PreviaDoMapa linhas={linhas} acesa={acesa} aoPassar={setAcesa} />
            ) : (
              <div className="flex h-full items-center justify-center rounded bg-[#DCE3D3] text-[10.5px] text-[#4A5361]">
                Nenhum mapa carregado
              </div>
            )}
          </div>
        </div>

        <div className="h-2 flex-none" />

        {/* Rodapé 40px — o lugar do "Remover mapa atual" fica reservado mesmo sem mapa */}
        <div className="flex h-10 flex-none items-center gap-2 border-t border-[#D9DEE5] bg-white px-3">
          <div className="w-[132px] flex-none">
            {hasExistingMap && onRemove ? (
              <button type="button" onClick={remover} disabled={removendo || salvando}
                className="flex h-6 items-center gap-1 rounded border border-[#E3B4AE] bg-white px-2.5 text-[11px] text-[#B03A2E] hover:bg-[#FBE3E0] disabled:opacity-60">
                {removendo ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                Remover mapa atual
              </button>
            ) : null}
          </div>
          <span className="min-w-0 flex-1 truncate text-[10px] text-[#B03A2E]" title={mensagem} data-reticencias-com-title data-testid="mensagem-do-rodape">{mensagem}</span>
          <button type="button" onClick={fechar} disabled={salvando}
            className="flex h-6 flex-none items-center rounded border border-[#CBD2DB] bg-white px-3 text-[11px] disabled:opacity-60">
            Cancelar
          </button>
          <button type="button" onClick={salvar} disabled={!temArquivo || salvando}
            className="flex h-6 w-[118px] flex-none items-center justify-center gap-1 rounded bg-[#E8B93A] px-3 text-[11px] font-semibold text-[#1d232b] disabled:opacity-60">
            {salvando ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            {hasExistingMap ? 'Substituir mapa' : 'Salvar mapa'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
