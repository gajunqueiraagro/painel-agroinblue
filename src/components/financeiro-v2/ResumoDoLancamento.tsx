import { siglaDaForma } from '@/lib/financeiro/aprovacaoV3';
import { COR_DO_PONTO } from '@/components/financeiro-v2/PontoProntoPagar';
import type { ReactNode } from 'react';
import { Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BlocoDoResumo, CampoFaltando, CampoPendente } from './lancamentoDialogTabs';

/**
 * ResumoDoLancamento — P121 (FIN-MODAL-RESUMO-01, Gabriel 27/10, mock `mock-resumo-lancamento-v1_1.html`; D1 = 240px, a largura de hoje).
 *
 * A coluna "Resumo do lançamento" do modal Editar/Novo lançamento. Era montada DENTRO do `LancamentoV2Dialog` com as peças
 * compartilhadas (`ui/linha-resumo`, usadas por mais 9 modais — Abate, Venda, Compra, Morte, Nascimento…), e rolava: favorecido ou
 * subcentro longos empurravam o resto e o fim sumia. Aqui ela é DO FINANCEIRO, com layout próprio; as peças compartilhadas não mudam.
 *
 * ⚠ A CONTA DAS ALTURAS (medida no navegador, 28/10): título 16 + 2 + linhas de 16 (o favorecido 41, os pares 17) → 123 · 90 · 98 · 69 · 34,
 *   gaps de 2 e o rodapé de 24 (2 linhas) = ~452px. BOLETO D1d D3 (17/11): o Documento ganhou a linha "Boleto" (34 → 50) e o rodapé
 *   ficou com 1 linha (24 → 12, frase mais curta) = ~456px. A menor janela em que o resumo aparece (≥900px de largura) é 1126×579, com 457px úteis.
 *   Linha nova num bloco = refazer a conta e medir nos tamanhos do gate.
 * ⚠ NADA ROLA E NADA MUDA DE ALTURA: cada bloco tem ALTURA FIXA (o nome grande nunca empurra o resto). Texto longo termina em "…" com o
 *   texto inteiro no `title`; o favorecido tem até 2 linhas. O Valor ocupa a linha INTEIRA do bloco (a 20px, "R$ 99.999.999,99" não cabe
 *   ao lado do rótulo em 240px).
 * ⚠ SÓ APRESENTAÇÃO: tudo vem pronto por props — os mesmos valores que o diálogo já calculava. Nenhum estado, regra ou soma.
 *
 * RESUMO-LANC-02 (Gabriel 30/11 07:37, mock `ui-validar/resumo-lanc-02/mock-aprovado.html`: "bater o olho e saber se está tudo certo;
 *   reduzir fontes") — cada bloco diz no título ✓ ou "! falta X" e o cabeçalho soma ("✓ completo" — era "✓ pronto" até o FIN-PRONTO-PAGAR-03 G1 — / "! N pendências"), pela MESMA lista do
 *   Salvar e do "Ver pendência" (`computeValidacaoModal().faltando`); a falta aparece em âmbar na própria linha. Régua compacta: rótulo
 *   9,5 em 62px, valor 10,5; o Valor a 15px na linha dele; Subcentro "Centro › Subcentro" em até 2 linhas; o CNPJ · cidade na largura
 *   inteira. Safra vazia no lançamento NOVO: a da competência com o selo "sugerida" (o banco grava — P138; D1). Fase fora da lavoura:
 *   "não se aplica" (D3). A conta das alturas: 18 + 123 · 72 · 96 · 69 · 50 + 5×2 + 12 = 450px (cabe em 1126×579).
 */
export interface ResumoDoLancamentoProps {
  tipo: { rotulo: string; cor: string };
  competencia: string | null;
  favorecido: string | null;
  /** "CNPJ · Cidade/UF" do cadastro (P117, `linhaDoDocumento`); "sem CNPJ/CPF"; vazio sem favorecido */
  favorecidoDocumento: string;
  descricao: string | null;
  fazenda: string | null;
  valor: string | null;
  /** saída = vermelho; entrada = azul; transferência = cor do texto */
  sentido: 'saida' | 'entrada' | 'transferencia';
  conta: { rotulo: string; nome: string | null }[];
  atividade: string | null;
  safra: string | null;
  fase: string | null;
  centro: string | null;
  subcentro: string | null;
  status: { rotulo: string | null; cor?: string };
  forma: string | null;
  vencimento: string | null;
  pagamento: string | null;
  modalidade: string | null;
  parcelas: string | null;
  /** P121b: o NÚMERO do documento ("NF 000.521.110", inteiro, logo depois do rótulo), o selo da origem ("da compra" · "ligado") e o
   *  `title` com tudo. Sem número: null ("—"). */
  documento: { numero: string; selo: string | null; titulo: string; nota?: boolean } | null;
  /** BOLETO D1d D3 (+ Gabriel 18/11 14:40): o boleto VIVO ligado ("venc dd/mm/aaaa") e o 👁 que abre o PDF dele (null = sem PDF
   *  guardado: o 👁 apagado). Sem boleto: null ("—"). */
  boleto?: { selo: string; onVer: (() => void) | null } | null;
  /** NOTA-ENTREGA-FUTURA-01 (B, mock aprovado 25/11 07:44) — a compra com entrega futura: a linha "Nota" vira "Compra", e entram "Entregas"
   *  (quantas · o que falta) e "LCDPR" (a NF da compra). Sem entrega: null (o bloco de sempre). */
  entregas?: { compra: string | null; entregas: string } | null;
  /** RESUMO-LANC-02 (D2): o que falta, campo a campo — `computeValidacaoModal().faltando` (a MESMA lista do Salvar). Ausente = não marca. */
  faltando?: readonly CampoPendente[];
  /** FIN-PRONTO-PAGAR-03 · G1: o ponto "pronto para pagar" da REGRA DO BANCO (o mesmo da lista e da CPR); nulo = sem ponto (novo, entrada, pago). */
  pronto?: { cor: 'verde' | 'ambar' | 'vermelho' | 'cinza'; dica: string } | null;
  /** RESUMO-LANC-02 (D1): a safra da competência (`_fn_safra_da_competencia`) quando o campo está vazio no NOVO — mostrada "sugerida". */
  safraSugerida?: string | null;
  /** RESUMO-LANC-02 (D3): a fase só vale na PECUÁRIA (cria/recria/engorda); fora dela, "não se aplica". */
  faseNaoSeAplica?: boolean;
}

const COR_FALTA = 'text-[#b0820f] font-semibold';
/** A frase da falta de um campo (se faltar). */
const faltaDe = (f: readonly CampoPendente[] | undefined, ...campos: CampoFaltando[]) => f?.find((x) => campos.includes(x.campo)) ?? null;
/** O título do bloco: ✓ (nada falta), "! falta X" (o 1º que falta no bloco) ou nada (sem a lista). */
function estadoDoBloco(f: readonly CampoPendente[] | undefined, bloco: BlocoDoResumo): ReactNode {
  if (!f) return null;
  const doBloco = f.filter((x) => x.bloco === bloco);
  return doBloco.length === 0
    ? <span className="text-[9.5px] font-semibold text-[#2e8b57]" data-estado="ok">✓</span>
    : <span className={cn('whitespace-nowrap text-[9.5px]', COR_FALTA)} data-estado="falta"
      title={doBloco.map((x) => x.frase).join(' · ')}>! falta {doBloco[0].curta}</span>;
}

/** Título de bloco: pequeno, maiúsculo, navy, com a linha embaixo. */
function Bloco({ titulo, altura, children, testid, estado }: { titulo: string; altura: string; children: ReactNode; testid: string; estado?: ReactNode }) {
  return (
    <section className={cn('shrink-0 overflow-hidden', altura)} data-testid={testid}>
      <div className="flex h-[17px] items-center justify-between gap-1.5 border-b border-border">
        <h4 className="text-[9.5px] font-bold uppercase leading-[12px] tracking-wide text-primary">{titulo}</h4>
        <span className="shrink-0" data-testid={`${testid}-estado`}>{estado}</span>
      </div>
      <div className="pt-[2px]">{children}</div>
    </section>
  );
}

/* ⚠ CADA BLOCO É UMA TABELA (rótulo e valor em `td`): é a regra de corte da casa — nome/texto termina em "…" SÓ em célula, com o
   texto inteiro no `title` (fora de tabela, "…" reprova no gate). Régua fixa: rótulo 62px a 9,5 (RESUMO-LANC-02), valor o resto a 10,5. */
const ROTULO = 'w-[62px] truncate pr-1.5 align-middle text-[9.5px] text-muted-foreground';

/** Uma linha: rótulo curto + valor numa linha com "…" e o texto inteiro no `title`. Sem valor, "—". */
function Linha({ rotulo, valor, className, testid, falta, depois }: { rotulo: string; valor: string | null; className?: string; testid?: string;
  /** RESUMO-LANC-02: o campo obrigatório vazio — a frase em âmbar no lugar do "—" */
  falta?: CampoPendente | null; depois?: ReactNode }) {
  return (
    <tr className="h-[16px] text-[10px] leading-[13px]">
      <td className={ROTULO} title={rotulo}>{rotulo}</td>
      <td className={cn('truncate align-middle', !valor && 'text-muted-foreground', !valor && falta && COR_FALTA, className)}
        title={valor ?? falta?.frase ?? undefined} data-testid={testid}>{valor || falta?.frase || '—'}{valor ? depois : null}</td>
    </tr>
  );
}

function Tabela({ children, colunas = ['62px', undefined] }: { children: ReactNode; colunas?: (string | undefined)[] }) {
  return (
    <table className="w-full table-fixed border-collapse">
      <colgroup>{colunas.map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup>
      <tbody>{children}</tbody>
    </table>
  );
}

/** Duas linhas lado a lado (Status/Forma, Venc./Pgto., Modalid./Parcelas): rótulo curto, valor numa linha.
 *  ⚠ EM 240px A DATA CABE JUSTA (medido 28/10, na largura útil de 218px): rótulo 9,5px em 41px ("Modalid." ≈ 39 + 1 de recuo), valor 10,5px
 *  tabular em 69px (recuo de 3) e 67px (sem recuo) — "10/10/2026" = 63px — e a célula sem o padding de 1px do navegador. Data nunca
 *  corta: mexeu, medir no gate. */
type LadoDoPar = { rotulo: string; valor: string | null; cor?: string; testid?: string; titulo?: string };
function Par({ a, b }: { a: LadoDoPar; b: LadoDoPar }) {
  const lado = (x: LadoDoPar, ultimo: boolean) => (<>
    <td className="truncate px-0 pr-px align-middle text-[9.5px] text-muted-foreground" title={x.rotulo}>{x.rotulo}</td>
    <td className={cn('truncate px-0 align-middle text-[10px] tabular-nums', !ultimo && 'pr-[3px]', !x.valor && 'text-muted-foreground')} title={x.titulo ?? x.valor ?? undefined}>
      {/* o status leva a cor DE HOJE (`STATUS_PALETA`, calculada no diálogo): texto colorido ou a pílula — num span, nunca na célula */}
      <span className={cn(x.valor && x.cor)} data-testid={x.testid}>{x.valor || '—'}</span>
    </td>
  </>);
  return <tr className="h-[17px] text-[11px] leading-[14px]">{lado(a, false)}{lado(b, true)}</tr>;
}

/** RESUMO-LATERAL-FORMA-01 (Gabriel 27/11 17:00, NF 469.017: "Forma: Cartão de c…" cortado) — o valor CURTO da Forma, pela classificação
 *  ÚNICA da forma (`siglaDaForma`, a da Aprovação), nos nomes curtos do sistema: Cartão · Boleto · Pix · TED · Débito · Dinheiro · DA (débito
 *  automático) · Outro. Cabe nos 69px do Par sem "…"; a forma inteira vai no title. O lugar da Forma não muda (o Par é fixo). */
export function formaCurta(f: string | null): string | null {
  if (!f || !f.trim()) return null;
  const s = siglaDaForma(f).sigla;
  return s === 'Bol' ? 'Boleto' : s === 'Déb.' ? 'Débito' : s === 'Din.' ? 'Dinheiro' : s;
}
/** O valor CURTO da Modalidade (cabe nos 69px do Par sem "…"; o inteiro vai no title). */
export function modalidadeCurta(m: string | null): string | null {
  if (m === 'Compra parcelada') return 'Parcelada';
  if (m === 'Parcela solta') return 'Solta';
  return m;
}
/** O title da linha "Nota": o número + a origem por extenso (o selo saiu da linha). */
export function tituloDaNota(d: ResumoDoLancamentoProps['documento']): string | undefined {
  if (!d) return undefined;
  const origem = d.selo === 'da compra' ? 'da compra: a nota está na compra parcelada e vale para as parcelas'
    : d.selo === 'ligado' ? 'documento ligado a este lançamento' : null;
  return origem ? `${d.titulo} · ${origem}` : d.titulo;
}

/** RESUMO-LANC-02 (Chat 19:25): "Safra 26/27 Pecuária" → "26/27 Pecuária" no Resumo (o rótulo da linha já é "Safra"; o mock é assim). */
export function semPrefixoDeSafra(nome: string): string {
  const sem = nome.replace(/^\s*safra\s+/i, '');
  return sem.trim() ? sem : nome;
}
/** RESUMO-LANC-02 (Chat 19:25): a Comp. no Resumo é o MÊS ("11/2026", como no mock), não o dia; 'aaaa-mm-dd' → 'mm/aaaa'. */
export function mesDaCompetencia(data: string | null | undefined): string | null {
  return data && /^\d{4}-\d{2}/.test(data) ? `${data.slice(5, 7)}/${data.slice(0, 4)}` : null;
}

export function ResumoDoLancamento(p: ResumoDoLancamentoProps) {
  const corValor = p.sentido === 'saida' ? 'text-destructive' : p.sentido === 'entrada' ? 'text-blue-600' : '';
  const f = p.faltando;
  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-md border bg-card shadow-sm" data-testid="resumo-lancamento">
      {/* a faixa de 18px de hoje + (RESUMO-LANC-02) o selo que soma: "✓ completo" / "! N pendências" (a mesma lista do Salvar) */}
      <div className="shrink-0 h-[18px] border-b border-border bg-accent/40 flex items-center justify-between gap-2 px-2.5 text-[11px] font-semibold leading-4 text-primary">
        {/* UI-MODAL-AVISOS-01: o título NUNCA quebra (a quebra de 02/12 veio do ponto do G1 que entrou à direita sem reservar o espaço) */}
        <span className="min-w-0 whitespace-nowrap">Resumo do lançamento</span>
        {/* FIN-PRONTO-PAGAR-03 · G1: o ponto da regra do banco (a mesma da lista) + o selo do FORMULÁRIO, que agora se chama "completo"
            (o "pronto" do formulário e o "pronto para pagar" eram duas regras com o mesmo nome — o caso do Rodrigo, 01/12) */}
        <span className="flex flex-none items-center gap-1.5">
        <span className={`inline-block h-2 w-2 flex-none rounded-full ${p.pronto ? COR_DO_PONTO[p.pronto.cor] : ''}`} data-testid="resumo-pronto-pagar"
          role="img" data-cor={p.pronto?.cor ?? ''} aria-label={p.pronto ? `pagamento: ${p.pronto.dica}` : 'pagamento: sem ponto'}
          title={p.pronto ? `Pagamento: ${p.pronto.dica}` : undefined} />
        {f && (f.length === 0
          ? <span className="h-[14px] rounded-[7px] bg-[#e6f2ec] px-1.5 text-[9.5px] leading-[14px] text-[#1f6b43]" data-testid="resumo-selo"
            title="O formulário está completo (o ponto ao lado diz se está pronto para pagar)">✓ completo</span>
          : <span className="h-[14px] whitespace-nowrap rounded-[7px] bg-[#fdf3dc] px-1.5 text-[9.5px] leading-[14px] text-[#7a5a06]" data-testid="resumo-selo"
            title={f.map((x) => x.frase).join(' · ')}>! {f.length} {f.length === 1 ? 'pendência' : 'pendências'}</span>)}
        </span>
      </div>
      {/* ⚠ overflow-hidden, NUNCA auto: o resumo não rola (P121) — as alturas fixas dos blocos são a garantia de que cabe */}
      <div className="flex min-h-0 flex-1 flex-col gap-[2px] overflow-hidden px-2.5 pb-1">
        <Bloco titulo="Identificação" altura="h-[123px]" testid="resumo-identificacao" estado={estadoDoBloco(f, 'identificacao')}>
          <Tabela>
            <Linha rotulo="Tipo" valor={p.tipo.rotulo} className={p.tipo.cor} falta={faltaDe(f, 'tipo')} />
            <Linha rotulo="Comp." valor={p.competencia} falta={faltaDe(f, 'competencia')} />
            {/* o favorecido: até 2 linhas (o resto "…", o nome inteiro no title) e, colado embaixo, "CNPJ · Cidade/UF" pequeno e cinza */}
            <tr className="h-[41px] text-[10px] leading-[13px]">
              <td className={cn(ROTULO, 'align-top pt-px')}>Favorecido</td>
              <td className="py-0 align-top" title={p.favorecido ?? undefined}>
                <div className={cn('line-clamp-2 h-[27px] break-words', !p.favorecido && 'text-muted-foreground', !p.favorecido && faltaDe(f, 'fornecedor') && COR_FALTA)}
                  data-testid="resumo-favorecido">{p.favorecido || faltaDe(f, 'fornecedor')?.frase || '—'}</div>
                {/* RESUMO-LANC-02: "CNPJ · cidade/UF" na largura INTEIRA do bloco (entra sob o rótulo) — o CNPJ nunca corta */}
                <div className="-ml-[62px] h-[13px] w-[calc(100%+62px)] truncate text-[9.5px] leading-[13px] text-muted-foreground" title={p.favorecidoDocumento || undefined}
                  data-testid="resumo-favorecido-documento">{p.favorecidoDocumento}</div>
              </td>
            </tr>
            <Linha rotulo="Descrição" valor={p.descricao} testid="resumo-descricao" falta={faltaDe(f, 'descricao')} />
            <Linha rotulo="Fazenda" valor={p.fazenda} falta={faltaDe(f, 'fazenda')} />
          </Tabela>
        </Bloco>

        <Bloco titulo="Financeiro" altura="h-[72px]" testid="resumo-financeiro" estado={estadoDoBloco(f, 'financeiro')}>
          {/* RESUMO-LANC-02: o Valor na linha dele, rótulo e valor nas MESMAS colunas das linhas (62px | resto), a 15px (era 20) */}
          <div className="grid h-[20px] grid-cols-[62px_minmax(0,1fr)] items-center">
            <span className="text-[9.5px] text-muted-foreground">Valor</span>
            <span className={cn('whitespace-nowrap text-[15px] font-extrabold leading-[20px] tabular-nums', corValor, !p.valor && 'text-muted-foreground',
              !p.valor && faltaDe(f, 'valor') && cn('text-[10px]', COR_FALTA))} data-testid="resumo-valor">
              {p.valor || faltaDe(f, 'valor')?.frase || '—'}</span>
          </div>
          <Tabela>{p.conta.slice(0, 2).map((c) => (
            <Linha key={c.rotulo} rotulo={c.rotulo} valor={c.nome}
              falta={c.rotulo === 'Destino' || (c.rotulo === 'Conta' && p.sentido === 'entrada') ? faltaDe(f, 'conta_destino') : faltaDe(f, 'conta_origem')} />
          ))}</Tabela>
        </Bloco>

        <Bloco titulo="Classificação" altura="h-[84px]" testid="resumo-classificacao" estado={estadoDoBloco(f, 'classificacao')}>
          <Tabela>
            <Linha rotulo="Atividade" valor={p.atividade} />
            {/* D1: safra vazia no NOVO = a da competência com o selo "sugerida" (o banco grava a mesma; o operador troca no campo) */}
            {/* RESUMO-LANC-02 (Chat 19:25, print do Gabriel × mock): a safra SEM o prefixo "Safra" (o rótulo já diz) e o selo "sugerida"
                NUNCA cortado — largura fixa do selo; sem espaço, o NOME é que leva "…" com o inteiro no title */}
            {!p.safra && p.safraSugerida ? (
              <tr className="h-[16px] text-[10px] leading-[13px]">
                <td className={ROTULO} title="Safra">Safra</td>
                <td className="align-middle" title={`${p.safraSugerida} · sugerida pela competência (o banco grava esta ao salvar)`} data-testid="resumo-safra">
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="min-w-0 truncate">{semPrefixoDeSafra(p.safraSugerida)}</span>
                    <span className="flex-none rounded-[7px] bg-[#f6e3b0] px-1.5 text-[9.5px] font-semibold text-[#7a5a06]" data-testid="resumo-safra-selo">sugerida</span>
                  </span>
                </td>
              </tr>
            ) : <Linha rotulo="Safra" valor={p.safra ? semPrefixoDeSafra(p.safra) : null} testid="resumo-safra" falta={faltaDe(f, 'safra')} />}
            {/* D3: fora da lavoura a fase "não se aplica" (cinza claro), nunca "—" */}
            {p.faseNaoSeAplica && !p.fase
              ? <tr className="h-[16px] text-[10px] leading-[13px]"><td className={ROTULO} title="Fase">Fase</td>
                <td className="truncate align-middle text-muted-foreground/70" data-testid="resumo-fase">não se aplica</td></tr>
              : <Linha rotulo="Fase" valor={p.fase} testid="resumo-fase" />}
            {/* Gabriel 14:33 (trem 1): o Subcentro em UMA linha — só o subcentro, em negrito, "…" quando não cabe; o caminho inteiro
                ("Centro › Subcentro") no title. Era "Centro › Subcentro" em até 2 linhas (28px); o bloco desceu 12px (96 → 84) */}
            <tr className="h-[16px] text-[10px] leading-[13px]">
              <td className={ROTULO} title="Subcentro">Subcentro</td>
              <td className="truncate py-0 align-middle" title={p.subcentro ? [p.centro, p.subcentro].filter(Boolean).join(' › ') : faltaDe(f, 'subcentro')?.frase}
                data-reticencias-com-title="">
                {p.subcentro
                  ? <span className="font-semibold" data-testid="resumo-subcentro" title={p.subcentro}>{p.subcentro}</span>
                  : <span className={cn('text-muted-foreground', faltaDe(f, 'subcentro') && COR_FALTA)} data-testid="resumo-subcentro">
                    {faltaDe(f, 'subcentro')?.frase ?? '—'}</span>}
              </td>
            </tr>
          </Tabela>
        </Bloco>

        <Bloco titulo="Pagamento" altura="h-[69px]" testid="resumo-pagamento" estado={estadoDoBloco(f, 'pagamento')}>
          <Tabela colunas={['41px', '69px', '41px', undefined]}>
            {/* RESUMO-LANC-02: no par, a falta é "falta" em âmbar (a frase inteira no title) — o par é estreito */}
            <Par a={p.status.rotulo ? { rotulo: 'Status', valor: p.status.rotulo, cor: p.status.cor, testid: 'resumo-status' }
              : { rotulo: 'Status', valor: faltaDe(f, 'status') ? 'falta' : null, cor: COR_FALTA, titulo: faltaDe(f, 'status')?.frase, testid: 'resumo-status' }}
              b={{ rotulo: 'Forma', valor: formaCurta(p.forma), titulo: p.forma ?? undefined, testid: 'resumo-forma' }} />
            <Par a={p.vencimento ? { rotulo: 'Venc.', valor: p.vencimento }
              : { rotulo: 'Venc.', valor: faltaDe(f, 'vencimento') ? 'falta' : null, cor: COR_FALTA, titulo: faltaDe(f, 'vencimento')?.frase, testid: 'resumo-venc' }} b={p.pagamento ? { rotulo: 'Pgto.', valor: p.pagamento }
              : { rotulo: 'Pgto.', valor: faltaDe(f, 'pagamento') ? 'falta' : null, cor: COR_FALTA, titulo: faltaDe(f, 'pagamento')?.frase, testid: 'resumo-pgto' }} />
            {/* P143 (Code Notas) preenche a Modalidade e as Parcelas na edição; aqui só o lugar e o que o lançamento já tem hoje */}
            {/* Gabriel 18/11 14:40 ("Compra pa…"): o valor da Modalid. é CURTO (cabe nos 69px; o inteiro no title) — `modalidadeCurta` */}
            <Par a={{ rotulo: 'Modalid.', valor: modalidadeCurta(p.modalidade), titulo: p.modalidade ?? undefined, testid: 'resumo-modalidade' }}
              b={{ rotulo: 'Parcelas', valor: p.parcelas, testid: 'resumo-parcelas' }} />
          </Tabela>
        </Bloco>

        <Bloco titulo="Documento" altura={p.entregas ? 'h-[66px]' : 'h-[50px]'} testid="resumo-documento" estado={f ? <span className="text-[9.5px] font-semibold text-[#2e8b57]" data-estado="ok">✓</span> : null}>
          {/* P121b: o número NUNCA corta (sem `truncate`, sem encolher). Gabriel 18/11 14:40 ("da co…"): a ORIGEM ("da compra" = a nota está
              na compra parcelada, vale para as parcelas · "ligado" = documento ligado) sai da linha e vai para o title do número — nada cortado */}
          <Tabela>
            {p.entregas ? (<>
              {/* a NF da compra É a do LCDPR: uma linha só ("NF … · LCDPR"), para o Resumo seguir sem rolar a 1126×579 (P121) */}
              <tr className="h-[16px] text-[11px] leading-[14px]">
                <td className={ROTULO} title="Compra: a NF que gera a conta">Compra</td>
                <td className="align-middle" title={p.entregas.compra ? `NF ${p.entregas.compra}: a NF do lançamento e a do LCDPR` : undefined}>
                  <span className={cn('whitespace-nowrap tabular-nums', !p.entregas.compra && 'text-muted-foreground')} data-testid="resumo-compra">
                    {p.entregas.compra ? `NF ${p.entregas.compra}` : '—'}</span>
                  {p.entregas.compra && <span className="ml-1 whitespace-nowrap text-[10px] text-muted-foreground" data-testid="resumo-lcdpr">· LCDPR</span>}</td>
              </tr>
              <tr className="h-[16px] text-[11px] leading-[14px]">
                <td className={ROTULO} title="Entregas (remessas) ligadas">Entregas</td>
                <td className="align-middle"><span className="whitespace-nowrap tabular-nums" data-testid="resumo-entregas">{p.entregas.entregas}</span></td>
              </tr>
            </>) : (
            <tr className="h-[16px] text-[11px] leading-[14px]">
              {/* Chat 02/12 07:55: "Nota" só com NF; o nº do extrato/boleto (a transferência casada com o banco) vai como "Doc." */}
              {p.documento?.nota === false
                ? <td className={ROTULO} title="Documento (não é nota fiscal)" data-testid="resumo-nota-rotulo">Doc.</td>
                : <td className={ROTULO} title="Nota" data-testid="resumo-nota-rotulo">Nota</td>}
              <td className="align-middle" title={p.documento?.nota === false ? `Documento (não é nota fiscal): ${tituloDaNota(p.documento) ?? ''}` : tituloDaNota(p.documento)}>
                <span className={cn('shrink-0 whitespace-nowrap tabular-nums', !p.documento && 'text-muted-foreground')} data-testid="resumo-nota">
                  {p.documento?.numero || '—'}
                </span>
              </td>
            </tr>
            )}
            {/* BOLETO D1d D3 (+ 14:40): "venc dd/mm/aaaa" (a data nunca corta) e o 👁 do PDF num lugar fixo; sem boleto ligado, "—" */}
            <tr className="h-[16px] text-[11px] leading-[14px]">
              <td className={ROTULO} title="Boleto">Boleto</td>
              <td className="align-middle">
                <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                  {p.boleto ? (
                    <>
                      <span className="shrink-0 whitespace-nowrap tabular-nums" data-testid="resumo-boleto">{p.boleto.selo}</span>
                      <button type="button" className="inline-flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-[3px] text-primary hover:bg-muted disabled:opacity-30"
                        onClick={p.boleto.onVer ?? undefined} disabled={!p.boleto.onVer} aria-label="Ver o PDF do boleto"
                        title={p.boleto.onVer ? 'ver o PDF do boleto' : 'o boleto não tem PDF guardado'} data-testid="resumo-boleto-ver"><Eye className="h-3 w-3" /></button>
                    </>
                  ) : <span className="text-muted-foreground" data-testid="resumo-boleto">—</span>}
                </div>
              </td>
            </tr>
          </Tabela>
        </Bloco>

        {/* fora de tabela nada termina em "…": a frase cabe em 1 linha (o Documento ganhou a linha do Boleto) */}
        {/* com as entregas o Documento ganha uma linha: a dica sai (o lugar dela) para o Resumo seguir sem rolar */}
        <p className={cn('mt-auto h-[12px] shrink-0 whitespace-nowrap text-[9.5px] leading-[12px] text-muted-foreground', p.entregas && 'hidden')}>
          Nome cortado: passe o mouse.
        </p>
      </div>
    </aside>
  );
}
