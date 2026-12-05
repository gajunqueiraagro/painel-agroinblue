/**
 * O CLIPE DA LISTA DE LANÇAMENTOS — DOC-ANEXO-E-IMPORT-01 F2 (D1 do mock `ui-validar/doc-anexo-mock.html`, aprovado 05/11 17:41).
 * Abre o documento DIRETO DA LISTA, sem o modal do lançamento:
 *   · 1 documento → o clique abre o arquivo (nova aba; o XML sem PDF abre os itens da nota, nunca cru — DOC-NOTA-XML-PDF-01);
 *   · 2+ → o número no clipe (selo cinza) e o popover ancorado: "N documentos · clique para abrir" + uma linha por documento =
 *     o SELO DO TIPO primeiro (`SeloDoTipo`, o único) · nome ("…" + `title`) · data (dd/mm/aaaa, à direita — a regra da casa, sem exceção: decisão da noite 05/11, confirmar de manhã); clicar abre aquele.
 * ⚠ LIDO NO CLIQUE (`lerLinhasDoClipe`, a fonte e a regra da aba Documentos): "Carregando…" enquanto lê; a contagem velha que não acha
 *   nada diz "sem documento"; a leitura que falha diz a frase e "Tentar de novo" (P146).
 * ⚠ O CLIQUE NÃO CHEGA À LINHA: o embrulho para o clique e o duplo clique — o popover e o diálogo dos itens são portais, e o evento do
 *   React sobe pela árvore dos componentes até a linha, que abriria o modal.
 * FIN-PRONTO-PAGAR-02 (mock v2 aprovado 28/11 08:25; a coluna segue com 36px): o clique SEMPRE abre o minimodal (também com 1); o número
 *   aparece com 1 ou mais; o clipe fica ÂMBAR quando falta o DOCUMENTO que a conta pede (o código do banco), inclusive sem anexo nenhum;
 *   o minimodal ganha a coluna "nº / valor lido" e o rodapé "comprova · paga" (+ o que falta).
 */
import { useRef, useState, type MouseEvent } from 'react';
import { Paperclip } from 'lucide-react';
import { toast } from 'sonner';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SeloDoTipo } from '@/components/financeiro-v2/SeloDoTipo';
import { ItensDaNotaDialog } from '@/components/financeiro-v2/ItensDaNotaDialog';
import { assinarDocumento, type LancDocumento } from '@/hooks/useLancamentoDocumentos';
import { lerLinhasDoClipe } from '@/lib/financeiro/documentosDoClipe';
import { dataBR } from '@/lib/datas/dataBR';
import { chaveDoDanfeSobDemanda, oQueAbrir, type LinhaDeDocumento } from '@/lib/financeiro/notaDosDocumentos';
import { xmlDaCaixaDaReceita } from '@/lib/fiscal/danfeDasNotasGuardadas';
import { danfePdfDoXml } from '@/lib/fiscal/danfePdf';
import { VisualizadorDeDocumento } from '@/components/financeiro-v2/VisualizadorDeDocumento';
import { tipoDoSelo, ROTULO_DO_SELO, type TipoDoSelo } from '@/lib/financeiro/tipoDoDocumento';
import { formatMoeda } from '@/lib/calculos/formatters';
import { paraPagar, partesDoPronto, textoParaPagar, type ParaPagar } from '@/lib/financeiro/prontoParaPagar';
import { cn } from '@/lib/utils';
import type { Consulta } from '@/lib/financeiro/nfeConsultas';

/* ANEXO-COL-ALINHA-01 (Chat 17/11 06:11, UI-ALINHAMENTO soberano): o clipe fica SEMPRE no mesmo x em todas as linhas — um grupo de
   largura FIXA (o lugar do clipe + o lugar RESERVADO do contador, 2 dígitos) centrado na coluna; com 1 anexo o lugar do contador fica
   vazio, e o "—" sem anexo ocupa o lugar do clipe. */
const GRUPO = 'inline-flex h-[15px] w-[31px] items-center gap-[2px]';
const LUGAR_DO_CLIPE = 'inline-flex w-[11px] flex-none items-center justify-center';
const LUGAR_DO_NUMERO = 'inline-flex w-[18px] flex-none items-center justify-start';

type Estado = { fase: 'fechado' } | { fase: 'lendo' } | { fase: 'lista'; linhas: LinhaDeDocumento[] } | { fase: 'erro'; frase: string };

const parar = (e: MouseEvent) => e.stopPropagation();

/** A coluna "nº / valor lido" do minimodal: "nº 4.260 · R$ 22.900,00"; nada lido = "—". */
export function lidoDoDocumento(d: Pick<LancDocumento, 'numero' | 'valorDocumento'>): string {
  const num = (d.numero ?? '').trim();
  const partes = [num ? `nº ${num}` : '', typeof d.valorDocumento === 'number' && d.valorDocumento > 0 ? formatMoeda(d.valorDocumento) : ''];
  return partes.filter(Boolean).join(' · ') || '—';
}
const COMPROVA: readonly TipoDoSelo[] = ['nf', 'nfse', 'recibo', 'guia'];
const PAGA: readonly TipoDoSelo[] = ['boleto', 'comprovante'];
/** O rodapé: "comprova: NF · paga: Bol" (os tipos das linhas, sem repetir) + o que falta. */
export function rodapeDoClipe(tipos: readonly TipoDoSelo[], falta: string | null | undefined): string {
  const nomes = (lista: readonly TipoDoSelo[]) => [...new Set(tipos.filter((t) => lista.includes(t)))].map((t) => (t === 'boleto' ? 'Bol' : ROTULO_DO_SELO[t]));
  const comprova = nomes(COMPROVA), paga = nomes(PAGA);
  return [comprova.length ? `comprova: ${comprova.join(' · ')}` : '', paga.length ? `paga: ${paga.join(' · ')}` : '', falta ?? ''].filter(Boolean).join(' · ');
}

/** PAGAR-O-QUE-FALTA-01 D3 (mock v1 aprovado 05/12) — a linha "Para pagar" no fim do popover: ✓/✗ do documento e do pagamento pela MESMA
 *  regra da bolinha (o código do banco, `paraPagar`), + o atalho que resolve (o 1º botão do minimodal do ponto). Previsto: cinza, nunca verde. */
export function LinhaParaPagar({ p, onResolver }: { p: ParaPagar; onResolver?: (aba: 'pagamento' | 'documentos') => void }) {
  const acao = p.acao && p.acao.vai !== 'sem_nf' ? p.acao : null;
  return (
    <div className={cn('flex h-[24px] items-center gap-1.5 whitespace-nowrap border-t border-[#eef0f3] px-1.5 text-[10px]', !p.pronto && !p.previsao && 'bg-[#fffaf0]')}
      data-testid="clipe-para-pagar" data-pronto={p.pronto ? 'sim' : 'nao'} title={textoParaPagar(p)}>
      <b className="flex-none text-foreground">Para pagar:</b>
      {p.itens.map((i, k) => (
        <span key={k} className={cn('flex-none', p.previsao ? 'text-muted-foreground' : i.ok ? 'font-semibold text-[#15803d]' : 'font-semibold text-[#8a5212]')}
          data-testid="clipe-para-pagar-item" data-ok={i.ok ? 'sim' : 'nao'}>
          {k > 0 && <span className="mr-1.5 font-normal text-muted-foreground">·</span>}{p.previsao || p.pronto ? (p.pronto ? '✓ ' : '') : i.ok ? '✓ ' : '✗ '}{i.texto}
        </span>
      ))}
      {acao && onResolver && (
        <button type="button" className="ml-auto h-[20px] flex-none rounded border border-[#c9d4e2] bg-white px-2 text-[10px] text-primary hover:bg-[#eef3fa]"
          data-testid="clipe-para-pagar-acao" onClick={() => onResolver(acao.vai === 'pagamento' ? 'pagamento' : 'documentos')}>{acao.rotulo}</button>
      )}
    </div>
  );
}

export function ClipeDaLinha({ clienteId, lancamentoId, qtd, resumo, falta, onAnexar, texto, ler: lerDeFora, codigoPronto, semNfMotivo, onResolver }: {
  clienteId: string | null;
  lancamentoId: string;
  /** as linhas da aba Documentos (`quantasLinhasDoClipe`): 0 = sem clipe (ou o clipe âmbar, se falta o documento); 1+ = o número e o minimodal */
  qtd: number;
  /** o `title` do clipe ("NF 000.000.518 · 1 boleto") */
  resumo: string;
  /** FIN-PRONTO-PAGAR-02 — o DOCUMENTO que falta ("falta NF"), do código do banco; nulo = nada falta (o clipe não fica âmbar) */
  falta?: string | null;
  /** abre o lançamento na aba Documentos (o "Anexar" do minimodal sem documento) */
  onAnexar?: () => void;
  /** CONC-CONFERENCIA-MES-01 (D4): o gatilho é o NÚMERO da nota ("NF 48.211", azul) no lugar do clipe — o MESMO minimodal abre */
  texto?: string;
  /** PARCELAMENTOS-01 (coluna Anexo do contrato/seguro): quem lê no clique, quando o dono NÃO é um lançamento (os documentos do contrato ou
   *  do seguro + os das parcelas). Ausente = os documentos deste lançamento (`lerLinhasDoClipe`), como sempre. */
  ler?: () => Promise<Consulta<LinhaDeDocumento[]>>;
  /** PAGAR-O-QUE-FALTA-01 D3 — o código do "pronto para pagar" da linha (`codigoProntoDaLinha`): com ele, a linha "Para pagar" no fim */
  codigoPronto?: string | null;
  /** o "Sem NF" gravado (o documento conta em ordem) */
  semNfMotivo?: string | null;
  /** o atalho da linha "Para pagar": abre o lançamento na aba que resolve */
  onResolver?: (aba: 'pagamento' | 'documentos') => void;
}) {
  const [estado, setEstado] = useState<Estado>({ fase: 'fechado' });
  const [itensDe, setItensDe] = useState<LancDocumento | null>(null);
  /* DANFE-SOB-DEMANDA-01 — o DANFE gerado na hora (nada gravado) e o "gerando" (sem duplo clique) */
  const [danfe, setDanfe] = useState<{ bytes: ArrayBuffer; nome: string } | null>(null);
  const gerando = useRef(false);
  /* SEM DUPLO CLIQUE: o segundo clique durante a leitura não lê de novo (nem abre a segunda aba) */
  const lendo = useRef(false);
  const ambar = !!falta;
  /* a dica de passar o mouse: o que há ("NF 000.000.518 · 1 boleto") e o que falta ("falta NF") */
  const dica = [qtd > 0 ? resumo : '', falta ?? ''].filter(Boolean).join(' · ') || resumo;
  if (!clienteId || (qtd <= 0 && !ambar)) return (
    <span className={GRUPO} data-clipe-grupo="">
      <span className={cn(LUGAR_DO_CLIPE, 'text-muted-foreground/60')} data-testid="clipe-vazio">—</span>
      <span className={LUGAR_DO_NUMERO} aria-hidden />
    </span>
  );

  const abrir = async (l: LinhaDeDocumento) => {
    const o = oQueAbrir(l);
    if (!o) return;
    if (o.tipo === 'itens') { setItensDe(o.doc); return; }
    const url = o.doc.url ? await assinarDocumento(o.doc.url, o.doc.origem) : null;
    if (!url) { toast.error('Não foi possível abrir o arquivo.'); return; }
    window.open(url, '_blank', 'noopener');
  };
  const ler = async () => {
    if (lendo.current) return;
    lendo.current = true;
    /* FIN-PRONTO-PAGAR-02: sem documento nenhum (só o clipe âmbar), nada a ler — o minimodal diz o que falta e oferece "Anexar" */
    if (qtd <= 0) { lendo.current = false; setEstado({ fase: 'lista', linhas: [] }); return; }
    setEstado({ fase: 'lendo' });
    const r = await (lerDeFora ? lerDeFora() : lerLinhasDoClipe(clienteId, lancamentoId)).finally(() => { lendo.current = false; });
    if (r.ok === false) { setEstado({ fase: 'erro', frase: r.motivo }); return; }
    /* FIN-PRONTO-PAGAR-02 (Gabriel 06:50): o clique SEMPRE abre o minimodal, mesmo com 1 documento — cada linha abre o seu arquivo */
    setEstado({ fase: 'lista', linhas: r.valor });
  };
  const clicar = (e: MouseEvent) => {
    /* (a linha não recebe o clique: quem para é o embrulho) aberto: o clique no clipe FECHA (o Radix cuida); fechado: lê */
    if (estado.fase !== 'fechado') return;
    e.preventDefault();
    void ler();
  };
  const xmlDe = async (d: LancDocumento): Promise<ArrayBuffer | null> => {
    /* DANFE-SOB-DEMANDA-01: sem arquivo guardado, o XML da Receita pela chave */
    if (!d.url) { const c = (d.chaveAcesso ?? '').replace(/\D/g, ''); return c.length === 44 ? xmlDaCaixaDaReceita(clienteId, c) : null; }
    const url = await assinarDocumento(d.url, d.origem);
    if (!url) return null;
    const r = await fetch(url);
    return r.ok ? r.arrayBuffer() : null;
  };
  /* DANFE-SOB-DEMANDA-01 — o DANFE do XML (o MESMO gerador do DANFE-LAYOUT-02, `danfePdfDoXml`) aberto no visualizador; nada é gravado */
  const gerarDanfe = async (l: LinhaDeDocumento, chave: string) => {
    if (gerando.current) return;
    gerando.current = true;
    try {
      const bytes = await xmlDe(l.xml ?? l.principal);
      if (!bytes) { toast.error('Esta nota não tem o XML guardado nem na Receita: não dá para gerar o DANFE.'); return; }
      const r = await danfePdfDoXml(new File([bytes], `NFe${chave}.xml`, { type: 'application/xml' }));
      if (r.ok === false) { toast.error(r.frase); return; }
      setDanfe({ bytes: await new Response(r.pdf).arrayBuffer(), nome: r.pdf.name });
    } catch (e) {
      console.error('[ClipeDaLinha] DANFE', e); toast.error('Não consegui gerar o DANFE agora. Tente de novo.');
    } finally { gerando.current = false; }
  };

  return (
    <span className="inline-flex" onClick={parar} onDoubleClick={parar} data-testid="clipe-da-linha-embrulho">
      <Popover open={estado.fase !== 'fechado'} onOpenChange={(o) => { if (!o) setEstado({ fase: 'fechado' }); }}>
        <PopoverTrigger asChild>
          {texto ? (
            <button type="button" onClick={clicar} title={dica} aria-label={`Documentos: ${dica}`} data-testid="clipe-da-linha-texto"
              className="max-w-full truncate whitespace-nowrap text-left tabular-nums text-[#1f5fbf] hover:underline">{texto}</button>
          ) : (
          <button type="button" onClick={clicar} title={dica} aria-label={`Documentos: ${dica}`} data-testid="clipe-da-linha" data-falta={ambar ? 'sim' : 'nao'}
            className={cn(GRUPO, 'rounded hover:bg-[#e7eef8]', ambar ? 'text-[#E08A00]' : 'text-[#41506a] hover:text-primary')} data-clipe-grupo="">
            <span className={LUGAR_DO_CLIPE} data-testid="clipe-lugar"><Paperclip className="h-2.5 w-2.5" aria-hidden /></span>
            <span className={LUGAR_DO_NUMERO} data-testid="clipe-lugar-numero">
              {qtd >= 1 && (
                <b className={cn('rounded-[7px] px-[3px] text-[9.5px] font-semibold leading-[13px] tabular-nums', ambar ? 'bg-[#fdf1e3] text-[#8a5212]' : 'bg-[#6b7a90] text-white')}
                  data-testid="clipe-numero">{qtd}</b>
              )}
            </span>
          </button>
          )}
        </PopoverTrigger>
        {/* UI-LARGURA-FIXA-01 (Gabriel 19/11): o popover tem a largura da tabela (412 + p-1 + borda), não a do conteúdo */}
        <PopoverContent align="end" sideOffset={2} className="w-[524px] p-1" data-testid="clipe-popover">
          {estado.fase === 'lendo' && <div className="px-1.5 py-1 text-[10px] text-muted-foreground" data-testid="clipe-carregando">Carregando…</div>}
          {estado.fase === 'erro' && (
            <div className="flex items-center gap-2 px-1.5 py-1 text-[10px] text-destructive" data-testid="clipe-erro">
              <span>{estado.frase}</span>
              <button type="button" className="flex-none text-blue-700 underline-offset-2 hover:underline" onClick={() => { void ler(); }}>Tentar de novo</button>
            </div>
          )}
          {estado.fase === 'lista' && (() => {
            const tipos = estado.linhas.map((l) => tipoDoSelo({ especie: l.principal.especie, especieOC: l.principal.especieOC, chaveAcesso: l.principal.chaveAcesso }));
            const comprova = tipos.find((t) => COMPROVA.includes(t));
            const pp = codigoPronto && partesDoPronto(codigoPronto) ? paraPagar(codigoPronto, semNfMotivo, comprova ? ROTULO_DO_SELO[comprova] : null) : null;
            const linhaPP = pp ? <LinhaParaPagar p={pp} onResolver={(aba) => { setEstado({ fase: 'fechado' }); (onResolver ?? (aba === 'documentos' ? () => onAnexar?.() : undefined))?.(aba); }} /> : null;
            return estado.linhas.length === 0
            ? (<>
              <div className="flex h-7 items-center gap-2 px-1.5 text-[10px]" data-testid="clipe-sem-documento">
                <span className={ambar ? 'font-semibold text-[#8a5212]' : 'text-muted-foreground'}>{ambar ? `nenhum documento anexado · ${falta}` : 'sem documento'}</span>
                {onAnexar && (
                  <button type="button" className="ml-auto flex-none rounded bg-primary px-2 py-0.5 text-[10px] text-primary-foreground" data-testid="clipe-anexar"
                    onClick={() => { setEstado({ fase: 'fechado' }); onAnexar(); }}>Anexar documento</button>
                )}
              </div>
              {linhaPP}</>
            )
            : <>
              <div className="px-1.5 pb-[3px] pt-0.5 text-[10px] text-muted-foreground" data-testid="clipe-titulo">
                {estado.linhas.length} {estado.linhas.length === 1 ? 'documento' : 'documentos'} · clique para abrir
              </div>
              {/* UMA TABELA (a regra de corte: nome em tabela = "…" + o nome inteiro no `title`; fora de tabela "…" reprova — gate de 06/11):
                  colunas fixas, a linha inteira abre (clique, Enter ou espaço) */}
              {/* FIN-PRONTO-PAGAR-02: a régua de fonte (UI-FONTES-REGUA-01) vale para o que o diff toca — a tabela vai a 10px (era 11) */}
              <table className="table-fixed border-collapse text-[10px]" style={{ width: 514 }}>
                <colgroup><col style={{ width: 92 }} /><col style={{ width: 196 }} /><col style={{ width: 72 }} /><col style={{ width: 154 }} /></colgroup>
                <tbody>
                  {estado.linhas.flatMap((l) => {
                    /* DANFE-SOB-DEMANDA-01 — a NF sem PDF: "PDF · DANFE" (gerado do XML na hora) e "XML · Itens" */
                    const chaveDanfe = chaveDoDanfeSobDemanda(l);
                    if (chaveDanfe) {
                      const doc = l.xml ?? l.principal;
                      return [
                        { key: `${doc.id}-danfe`, d: l.principal, nome: 'PDF · DANFE', title: 'DANFE gerado do XML na hora (não fica gravado)', linha: l, testId: 'clipe-documento-danfe',
                          acao: () => { void gerarDanfe(l, chaveDanfe); } },
                        { key: `${doc.id}-xml`, d: l.principal, nome: 'XML · Itens', title: `${doc.nome || 'XML'} · abre os itens da nota`, linha: l, testId: 'clipe-documento-xml',
                          acao: () => { setItensDe(doc); } },
                      ];
                    }
                    /* NOTA-RECEITA-DANFE-ANEXO-01 — a NF com PDF E XML vira DUAS linhas: o PDF (o DANFE) e o XML (os itens) */
                    if (l.pdf?.url && l.xml?.url) {
                      const { pdf, xml } = l;
                      return [
                        { key: `${pdf.id}-pdf`, d: l.principal, nome: 'PDF · DANFE', title: pdf.nome || 'DANFE', linha: { ...l, xml: null }, testId: 'clipe-documento-pdf', acao: null },
                        { key: `${xml.id}-xml`, d: l.principal, nome: 'XML · Itens', title: `${xml.nome || 'XML'} · abre os itens da nota`, linha: { ...l, pdf: null }, testId: 'clipe-documento-xml', acao: null },
                      ];
                    }
                    const nome = l.pdf?.nome || l.principal.nome || '—';
                    return [{ key: l.principal.id, d: l.principal, nome, title: nome, linha: l, testId: 'clipe-documento-unico', acao: null }];
                  }).map(({ key, d, nome, title, linha: l, testId, acao }) => {
                    const temArquivo = !!acao || !!oQueAbrir(l);
                    const abrirEsta = () => { if (!temArquivo) return; setEstado({ fase: 'fechado' }); if (acao) acao(); else void abrir(l); };
                    return (
                      <tr key={key} data-testid="clipe-documento" data-qual={testId} tabIndex={temArquivo ? 0 : -1} aria-disabled={!temArquivo}
                        onClick={abrirEsta} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirEsta(); } }}
                        className={cn('h-[21px] outline-none focus-visible:bg-[#eef3fa]', temArquivo ? 'cursor-pointer hover:bg-[#eef3fa]' : 'cursor-default opacity-60')}>
                        <td className="whitespace-nowrap rounded-l-[5px] pl-1.5"><SeloDoTipo tipo={tipoDoSelo({ especie: d.especie, especieOC: d.especieOC, chaveAcesso: d.chaveAcesso })} /></td>
                        <td className="truncate whitespace-nowrap px-1" title={temArquivo ? title : `${title} · sem arquivo anexado`} data-testid="clipe-documento-nome">{nome}</td>
                        <td className="whitespace-nowrap text-right text-[9px] tabular-nums text-muted-foreground" data-testid="clipe-documento-data">{dataBR(d.dataEmissao)}</td>
                        <td className="truncate whitespace-nowrap rounded-r-[5px] pr-1.5 text-right tabular-nums" title={lidoDoDocumento(d)} data-testid="clipe-documento-lido">{lidoDoDocumento(d)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="flex h-[22px] items-center whitespace-nowrap border-t border-[#eef0f3] px-1.5 text-[10px] text-muted-foreground" data-testid="clipe-rodape">
                {/* PAGAR-O-QUE-FALTA-01: com a linha "Para pagar", o que falta sai dela (o rodapé não repete) */}
                {rodapeDoClipe(tipos, pp ? null : falta)}
              </div>
              {linhaPP}
            </>;
          })()}
        </PopoverContent>
      </Popover>
      {danfe && (
        <VisualizadorDeDocumento open bytes={danfe.bytes} nome={danfe.nome} onFechar={() => setDanfe(null)}
          onNovaAba={() => { const u = URL.createObjectURL(new Blob([danfe.bytes], { type: 'application/pdf' })); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60_000); }} />
      )}
      {itensDe && clienteId && (
        <ItensDaNotaDialog clienteId={clienteId} chave={(itensDe.chaveAcesso ?? '').replace(/\D/g, '')} onClose={() => setItensDe(null)}
          lerArquivo={() => xmlDe(itensDe)} />
      )}
    </span>
  );
}
