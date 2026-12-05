/**
 * CASAR-MODAL-REGUA-01 v3 (mock aprovado, Gabriel 02/12 15:48: "EXTRATO em cima, SISTEMA em 2 andares") — o "Casar com o banco" em DOIS
 * BLOCOS empilhados com o rótulo vertical (o padrão dos cards do Financeiro):
 *  · EXTRATO · real (azul): Data · Histórico do banco (INTEIRO, quebra, nunca "…") · Valor — na MESMA grade do 1º andar do sistema (a data do
 *    banco sobre o Pgto., o histórico sobre a Descrição, o valor sobre o Valor);
 *  · SISTEMA (verde), por lançamento, 2 andares: (1) Comp. · Venc. · Pgto. · Descrição · NF · Valor · Status (o de HOJE do lançamento) ·
 *    Aplicar (o campo + o gesto do modal + ✕); (2) Fornecedor · Nome no banco (✓ confere / ≠ nome: o nome do fornecedor no texto do banco,
 *    `nomeNoBanco`) · Fazenda · Atividade · Plano de contas.
 *  · rodapé navy: N lançamentos · aplicado × extrato × diferença (o "Fica" saiu da linha).
 * REGRAS SOBERANAS (15:33): uma informação por coluna; data menor que o texto (9,5 × 10,5); título com o alinhamento do dado; Fornecedor e
 * Plano nunca cortam (quebram); o extrato não tem "favorecido" (não se inventa campo). Só DESENHA: o valor de cada campo e o remover são
 * do modal (o mesmo estado `levados`, o mesmo Conciliar — nenhuma regra nova de gravação).
 * Abaixo de 1100px (a regra do P101) o 1º andar perde Comp. e Pgto. (o Pgto. é a data do banco, logo acima; a competência vai ao title da Descrição).
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useLarguraDaJanela } from '@/hooks/useLarguraDaJanela';
import { formatNFNumber } from '@/lib/financeiro/documentoHelper';
import { STATUS_FILTRO_LABEL, STATUS_PALETA } from '@/lib/financeiro/statusFinanceiro';
import { nomeNoBanco } from '@/lib/conciliacao/sugestoesLimpas';

export interface LinhaDoLevado {
  lancamento_id: string; data_vencimento?: string | null; descricao: string | null; fornecedor?: string | null;
  numero_documento?: string | null; status_transacao?: string | null; valor_assinado: number; valorTexto: string;
  /** CONC-CASAR-1X1-TABELA-01 — a fazenda (código; o nome no title), a atividade (escopo do plano) e o plano (subcentro) */
  fazendaCodigo?: string | null; fazendaNome?: string | null; escopoNegocio?: string | null; subcentro?: string | null;
  /** CASAR-MODAL-REGUA-01 v3 — a competência e o pagamento do PRÓPRIO lançamento (do complemento) */
  competencia?: string | null; data_pagamento?: string | null;
  /** R2 — com NF o aplicado é o valor da NF: o campo não se edita (a diferença se resolve na caixa da NF) */
  travadoNaNf?: boolean;
  /** CONC-SUGESTOES-V2 C — vencimento estimado (nenhum boleto, duplicata, cartão ou contrato o declara) */
  vencEstimado?: boolean;
}
/** a atividade curta pelo escopo do plano (o mesmo vocabulário da barra de atividade do seletor de conta) */
export function atividadeCurta(escopo: string | null | undefined): string {
  const e = (escopo ?? '').trim().toLowerCase();
  if (e === 'pecuaria') return 'Pec.';
  if (e === 'agricultura') return 'Agri.';
  if (e === 'administrativo') return 'Adm.';
  if (e === 'silvicultura') return 'Silv.';
  return '—';
}
/** CASAR-MODAL-REGUA-01 v3 — a atividade por extenso (a coluna tem lugar: nada abreviado) */
export function atividadeInteira(escopo: string | null | undefined): string {
  const e = (escopo ?? '').trim().toLowerCase();
  if (e === 'pecuaria') return 'Pecuária';
  if (e === 'agricultura') return 'Agricultura';
  if (e === 'administrativo') return 'Administrativo';
  if (e === 'silvicultura') return 'Silvicultura';
  return '—';
}
/** "Nome no banco": o fornecedor está no texto do banco? sem fornecedor não há o que conferir */
export function nomeNoBancoDaLinha(fornecedor: string | null | undefined, historico: string | null | undefined): 'confere' | 'difere' | 'sem' {
  if (!fornecedor?.trim()) return 'sem';
  return nomeNoBanco(fornecedor, historico) ? 'confere' : 'difere';
}
/* 1º andar (e o extrato na mesma grade): Comp. 72 · Venc. 72 · Pgto. 72 · Descrição (o resto) · NF 86 · Valor 90 (o pior caso −99.999.999,99 pede 89: achado do gate do Code 6, 05/12 09:51) · Status 96 · Aplicar 136
   (campo 92 + gesto 16 + ✕ 16 + recuos); 2º andar: Fornecedor (metade do resto) · Nome no banco 104 · Fazenda 64 · Atividade 96 · Plano (o resto) */
export const LARGURA_MINIMA_DAS_COLUNAS_EXTRAS = 1100;
const ANDAR_1_LARGO: readonly (number | null)[] = [72, 72, 72, null, 86, 90, 96, 136];
const ANDAR_1_ESTREITO: readonly (number | null)[] = [72, null, 86, 90, 96, 136];
const ANDAR_2: readonly (number | null)[] = [null, 104, 64, 96, null];
const PALETA: Record<string, { texto: string } | undefined> = {
  previsto: STATUS_PALETA.previsto, programado: STATUS_PALETA.programado, agendado: STATUS_PALETA.agendado,
  realizado: STATUS_PALETA.realizado, conciliado: STATUS_PALETA.conciliado,
};
export const TITULO_ESTIMADO = 'Vencimento estimado: nenhum boleto, duplicata da NF, cartão ou contrato o declara (foi digitado ou sugerido).';
/** pgto. no banco − vencimento, em dias (− = pago antes) */
export function deltaDias(banco: string | null | undefined, venc: string | null | undefined): number | null {
  if (!banco || !venc) return null;
  return Math.round((Date.parse(banco.slice(0, 10)) - Date.parse(venc.slice(0, 10))) / 86400000);
}
const fmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dataBR = (d: string | null | undefined) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');
export const valorDoCampo = (t: string) => Number(t.replace(/\./g, '').replace(',', '.')) || 0;

/** o que fica de cada lançamento depois do casar: inteira (aplicado = valor), parcial (falta), a mais (aplicado > valor) */
export function oQueFica(valor: number, aplicado: number): { texto: string; classe: string; tipo: 'inteira' | 'parcial' | 'a_mais' } {
  const d = Math.round((Math.abs(aplicado) - Math.abs(valor)) * 100) / 100;
  if (Math.abs(d) < 0.005) return { tipo: 'inteira', texto: 'inteira', classe: 'bg-emerald-50 text-emerald-700' };
  if (d < 0) return { tipo: 'parcial', texto: `parcial · falta ${fmt(-d)}`, classe: 'bg-amber-50 text-amber-800' };
  return { tipo: 'a_mais', texto: `a mais ${fmt(d)}`, classe: 'bg-rose-50 text-rose-700' };
}

const TH = 'h-[18px] px-1.5 text-[10px] font-semibold text-slate-600 whitespace-nowrap';
const TD = 'h-[24px] px-1.5 text-[10.5px] leading-[13px] align-middle';
const TD_DATA = cn(TD, 'whitespace-nowrap text-[9.5px] tabular-nums');
const TD_NUM = cn(TD, 'whitespace-nowrap text-right tabular-nums');

function Bloco({ rotulo, sub, tom, children, testid }: { rotulo: string; sub?: string; tom: 'extrato' | 'sistema'; children: ReactNode; testid: string }) {
  return (
    <div data-testid={testid} className={cn('grid grid-cols-[28px_minmax(0,1fr)] overflow-hidden rounded-[10px] border-[1.5px]',
      tom === 'extrato' ? 'border-[#7f9cc7] bg-[#eaf1fb]' : 'border-[#9fb59a] bg-[#f2f7f0]')}>
      <div className={cn('flex rotate-180 flex-col items-center justify-center gap-0.5 whitespace-nowrap py-2 text-[9.5px] font-extrabold tracking-[0.08em] [writing-mode:vertical-rl]',
        tom === 'extrato' ? 'bg-[#c9daf1] text-[#1f3d6b]' : 'bg-[#d6e6d1] text-[#2f5228]')} data-testid={tom === 'extrato' ? 'bloco-extrato-rotulo' : 'bloco-sistema-rotulo'}>
        <span>{rotulo}</span>{sub && <span className="text-[8.5px] font-semibold tracking-[0.04em]">{sub}</span>}
      </div>
      <div className="min-w-0 px-2 py-1">{children}</div>
    </div>
  );
}

export function TabelaDosLevados({ extrato, levados, onValor, onRemover, somenteLeitura, rotuloDoCampo, acaoNoCampo }: {
  extrato: { data: string | null; historico: string | null; valor: number };
  nomeConta?: string | null;
  levados: readonly LinhaDoLevado[];
  onValor: (id: string, texto: string) => void;
  onRemover: (id: string) => void;
  /** o campo que não se edita (ex.: o juro do pós-fixado, que o banco diz) */
  somenteLeitura?: (id: string) => boolean;
  rotuloDoCampo?: (l: LinhaDoLevado) => string;
  /** o gesto do modal colado ao campo (o "absorver a diferença", ⇆) */
  acaoNoCampo?: (l: LinhaDoLevado) => ReactNode;
}) {
  const aplicado = levados.reduce((t, l) => t + valorDoCampo(l.valorTexto), 0);
  const banco = Math.abs(extrato.valor);
  const dif = Math.round((aplicado - banco) * 100) / 100;
  const inteiras = levados.filter((l) => oQueFica(l.valor_assinado, valorDoCampo(l.valorTexto)).tipo === 'inteira').length;
  const parciais = levados.filter((l) => oQueFica(l.valor_assinado, valorDoCampo(l.valorTexto)).tipo === 'parcial').length;
  const aMais = levados.filter((l) => oQueFica(l.valor_assinado, valorDoCampo(l.valorTexto)).tipo === 'a_mais').length;
  const larga = useLarguraDaJanela() >= LARGURA_MINIMA_DAS_COLUNAS_EXTRAS;
  const andar1 = larga ? ANDAR_1_LARGO : ANDAR_1_ESTREITO;
  const cols1 = <colgroup>{andar1.map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup>;
  const cor = (v: number) => (v < 0 ? 'text-rose-600' : 'text-emerald-700');
  /* o extrato na grade do 1º andar: data sob a coluna do Pgto. (estreita: a 1ª), histórico sobre Descrição + NF, valor sobre Valor */
  const vaziasAntesDaData = larga ? 2 : 0;
  return (
    <div className="space-y-2" data-testid="tabela-dos-levados">
      <Bloco rotulo="EXTRATO" sub="real" tom="extrato" testid="bloco-extrato">
        <table className="w-full table-fixed border-collapse" data-testid="levados-extrato-tabela">
          {cols1}
          <thead><tr>
            {Array.from({ length: vaziasAntesDaData }, (_, i) => <th key={i} className={TH} />)}
            <th className={cn(TH, 'text-left')}>Data</th>
            <th className={cn(TH, 'text-left')} colSpan={2}>Histórico do banco</th>
            <th className={cn(TH, 'text-right')}>Valor</th>
            <th className={TH} /><th className={TH} />
          </tr></thead>
          <tbody><tr data-testid="levados-extrato">
            {Array.from({ length: vaziasAntesDaData }, (_, i) => <td key={i} className={TD} data-sem-data="" />)}
            <td className={TD_DATA}>{dataBR(extrato.data)}</td>
            <td className={cn(TD, 'whitespace-normal break-words font-medium')} colSpan={2} data-testid="levados-extrato-historico">{extrato.historico || '—'}</td>
            <td className={cn(TD_NUM, 'font-bold', cor(extrato.valor))} data-testid="levados-extrato-valor">{fmt(extrato.valor)}</td>
            <td className={TD} /><td className={TD} />
          </tr></tbody>
        </table>
      </Bloco>

      <Bloco rotulo="SISTEMA" tom="sistema" testid="bloco-sistema">
        {levados.length === 0 && <div className="px-1 py-1 text-[10.5px] italic text-muted-foreground" data-testid="levados-vazio">nenhum lançamento levado</div>}
        {levados.map((l, k) => {
          const st = (l.status_transacao ?? '').trim().toLowerCase();
          const nf = l.numero_documento ? (formatNFNumber(l.numero_documento) || l.numero_documento) : '—';
          const nome = nomeNoBancoDaLinha(l.fornecedor, extrato.historico);
          const tituloDesc = [l.descricao ?? '—', !larga && l.competencia ? `Competência: ${dataBR(l.competencia)}` : null].filter(Boolean).join(' · ');
          return (
            <div key={l.lancamento_id} className={cn(k > 0 && 'mt-1 border-t border-[#c6d3c2] pt-1')} data-testid="levado-bloco">
              <table className="w-full table-fixed border-collapse">
                {cols1}
                {k === 0 && <thead><tr>
                  {larga && <th className={cn(TH, 'text-left')}>Comp.</th>}
                  <th className={cn(TH, 'text-left')}>Venc.</th>
                  {larga && <th className={cn(TH, 'text-left')}>Pgto.</th>}
                  <th className={cn(TH, 'text-left')}>Descrição</th>
                  <th className={cn(TH, 'text-right')}>NF</th>
                  <th className={cn(TH, 'text-right')}>Valor</th>
                  <th className={cn(TH, 'text-center')}>Status</th>
                  <th className={cn(TH, 'text-right')}>Aplicar</th>
                </tr></thead>}
                <tbody><tr data-testid="levado-linha">
                  {larga && <td className={TD_DATA} data-testid="levado-linha-competencia">{dataBR(l.competencia)}</td>}
                  {l.vencEstimado
                    /* o "~" é desenho (CSS), fora do texto: a célula segue uma data dd/mm/aaaa para quem lê e para o gate */
                    ? <td className={cn(TD_DATA, "italic text-muted-foreground before:content-['~']")} title={TITULO_ESTIMADO} data-testid="levado-linha-venc-estimado">{dataBR(l.data_vencimento)}</td>
                    : <td className={TD_DATA} data-testid="levado-linha-venc">{dataBR(l.data_vencimento)}</td>}
                  {larga && <td className={TD_DATA} data-testid="levado-linha-pgto"
                    title={l.data_pagamento ? undefined : 'Sem pagamento no lançamento: ao casar, o pagamento fica a data do banco.'}>
                    {dataBR(l.data_pagamento)}</td>}
                  <td className={cn(TD, 'truncate')} title={tituloDesc} data-testid="levado-linha-descricao">{l.descricao ?? '—'}</td>
                  <td className={TD_NUM} data-testid="levado-linha-nf">{nf}</td>
                  <td className={cn(TD_NUM, cor(l.valor_assinado))} data-testid="levado-linha-valor">{fmt(l.valor_assinado)}</td>
                  <td className={cn(TD, 'whitespace-nowrap text-center')} data-testid="levado-linha-status">
                    <span className={cn('font-medium', PALETA[st]?.texto ?? 'text-muted-foreground')}>{st ? (STATUS_FILTRO_LABEL[st] ?? l.status_transacao) : '—'}</span>
                  </td>
                  <td className={cn(TD, 'px-0.5')}><div className="flex items-center justify-end gap-0.5">
                    <input value={l.valorTexto} readOnly={l.travadoNaNf || somenteLeitura?.(l.lancamento_id)} inputMode="decimal"
                      title={l.travadoNaNf ? 'Com NF, o aplicado é o valor da NF e não muda: a diferença se resolve na caixa da NF, embaixo.' : undefined}
                      data-travado={l.travadoNaNf ? 'nf' : undefined}
                      onChange={(e) => onValor(l.lancamento_id, e.target.value)}
                      aria-label={rotuloDoCampo?.(l) ?? `Valor aplicado em ${l.descricao ?? 'lançamento'}`}
                      className={cn('h-[20px] w-[92px] min-w-0 rounded border bg-white px-1 text-right text-[10.5px] font-medium tabular-nums', cor(l.valor_assinado),
                        l.travadoNaNf && 'cursor-not-allowed bg-muted')}
                      data-testid="levado-linha-aplicado" />
                    {acaoNoCampo?.(l)}
                    <button type="button" onClick={() => onRemover(l.lancamento_id)} aria-label={`Remover ${l.descricao ?? 'lançamento'} deste casamento`}
                      title="Tira este lançamento do casamento. Nada é apagado." className="h-[17px] w-[16px] shrink-0 rounded text-[10px] text-muted-foreground hover:bg-muted hover:text-foreground"
                      data-testid="levado-linha-remover">✕</button>
                  </div></td>
                </tr></tbody>
              </table>
              <table className="mt-0.5 w-full table-fixed border-collapse border-t border-dashed border-[#c6d3c2]" data-testid="levado-andar-2">
                <colgroup>{ANDAR_2.map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup>
                {k === 0 && <thead><tr>
                  <th className={cn(TH, 'text-left')}>Fornecedor</th>
                  <th className={cn(TH, 'text-center')}>Nome no banco</th>
                  <th className={cn(TH, 'text-left')}>Fazenda</th>
                  <th className={cn(TH, 'text-left')}>Atividade</th>
                  <th className={cn(TH, 'text-left')}>Plano de contas</th>
                </tr></thead>}
                <tbody><tr>
                  <td className={cn(TD, 'whitespace-normal break-words')} data-testid="levado-linha-fornecedor">{l.fornecedor || '—'}</td>
                  <td className={cn(TD, 'whitespace-nowrap text-center')} data-testid="levado-linha-nome-banco" data-nome={nome}
                    title={nome === 'confere' ? 'O nome do fornecedor está no histórico do banco.' : nome === 'difere' ? 'O nome do fornecedor NÃO aparece no histórico do banco: confira.' : 'Lançamento sem fornecedor.'}>
                    {nome === 'confere' ? <span className="font-bold text-emerald-700">✓ confere</span>
                      : nome === 'difere' ? <span className="font-bold text-amber-700">≠ nome</span> : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className={cn(TD, 'whitespace-nowrap')} title={l.fazendaNome ?? undefined} data-testid="levado-linha-fazenda">{l.fazendaCodigo || '—'}</td>
                  <td className={cn(TD, 'whitespace-nowrap')} data-testid="levado-linha-atividade">{atividadeInteira(l.escopoNegocio)}</td>
                  <td className={cn(TD, 'whitespace-normal break-words')} data-testid="levado-linha-plano">{l.subcentro || '—'}</td>
                </tr></tbody>
              </table>
            </div>
          );
        })}
      </Bloco>

      {/* o rodapé: total aplicado × extrato × diferença (o que o Conciliar vai conferir) */}
      <table className="w-full table-fixed border-separate border-spacing-0 rounded-md bg-primary text-[10.5px] text-primary-foreground" data-testid="levados-rodape">
        <colgroup><col /><col style={{ width: 160 }} /><col style={{ width: 160 }} /><col style={{ width: 160 }} /></colgroup>
        <tbody><tr className="h-[24px]">
          <td className="truncate px-2" title={`${levados.length} lançamentos · ${inteiras} inteiras · ${parciais} parciais · ${aMais} a mais`} data-testid="levados-resumo">
            {levados.length} lançamento{levados.length === 1 ? '' : 's'} · {inteiras} inteira{inteiras === 1 ? '' : 's'}{parciais ? ` + ${parciais} parcial${parciais === 1 ? '' : 's'}` : ''}{aMais ? ` + ${aMais} a mais` : ''}
          </td>
          <td className="whitespace-nowrap px-2 text-right">aplicado <b className="tabular-nums" data-testid="levados-total-aplicado">{fmt(aplicado)}</b></td>
          <td className="whitespace-nowrap px-2 text-right">extrato <b className="tabular-nums" data-testid="levados-total-extrato">{fmt(banco)}</b></td>
          <td className="whitespace-nowrap px-2 text-right">diferença <b className={cn('tabular-nums', Math.abs(dif) < 0.005 ? 'text-emerald-300' : 'text-amber-300')}
            data-testid="levados-diferenca">{fmt(dif)}</b></td>
        </tr></tbody>
      </table>
    </div>
  );
}
