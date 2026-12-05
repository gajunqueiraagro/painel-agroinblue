/**
 * CONTAS-OF-LINHA-01 (mock aprovado, Gabriel 23/11 18:10) — o Open Finance NA LINHA da conta, em Contas bancárias. Puro: sem React e sem rede.
 *
 * A coluna "Open Finance" de cada conta tem 5 estados (iguais para todo cliente):
 *  · `conectado`   — a conta do sistema está ligada a uma conta do banco (`openfinance_contas_permitidas` ativa) e o item está bem;
 *                    "atualizado hh:mm" = a última leitura de saldo (`openfinance_saldos.lido_em`), sem leitura = só "Conectado";
 *  · `reconectar`  — ligada, mas o ÚLTIMO aviso do item pede o titular de novo (`item/error`, `item/login_error`, `item/waiting_user_input`,
 *                    `item/waiting_user_action`) depois do último aviso bom: o banco quer o consentimento de novo;
 *  · `link`        — não ligada, e há um link do titular VIVO para o cliente (`openfinance_convites`: não usado, não revogado, não vencido);
 *  · `conectar`    — não ligada, a conta é CONTA CORRENTE/POUPANÇA (faixa "Conta corrente") e de BANCO (CONTAS-BANCARIAS-AJUSTES-01 b);
 *  · `em_breve`    — CARTÃO de banco, não ligado: botão desabilitado com o motivo (a fatura pelo Open Finance é etapa seguinte);
 *  · `nao_se_aplica` ("—") — caixa físico, permuta, virtual, "Dinheiro"/"Outros", "Pessoal" e cartão de bandeira sem banco: a MESMA regra
 *                    da coluna Banco (`celulaBanco`): banco é o que está em `bancos_referencia` com código ≠ 000. INVESTIMENTO também é "—"
 *                    (o sistema não lê investimento pelo Open Finance), com o motivo próprio no `title`.
 */
import { ehCaixa, faixaDaConta, type BancoReferencia, type ContaBancariaCadastro } from '@/lib/financeiro/contasBancarias';
import type { EventoDaFila } from '@/lib/openfinance/openfinanceTela';

export type EstadoNaLinha =
  | { tipo: 'conectado'; itemId: string; atualizadoEm: string | null }
  | { tipo: 'reconectar'; itemId: string }
  | { tipo: 'link'; ate: string }
  | { tipo: 'conectar' }
  | { tipo: 'em_breve' }
  | { tipo: 'nao_se_aplica'; motivo?: 'investimento' }
  /* OF DUAS VERDADES (Chat 04/12 10:49): a conta da TecnoSpeed tem ESTADO próprio (status_of): pendente ≠ conectado */
  | { tipo: 'aguardando'; atualizadoEm?: string | null }
  | { tipo: 'erro_of'; status: string; atualizadoEm?: string | null };

export interface ContaPermitida { item_id: string; conta_bancaria_id: string | null; final4: string | null; ativo: boolean;
  /* 119900: o provedor e o estado do Open Finance da conta (a TecnoSpeed: PENDENTE_ATIVACAO → ATIVO) */
  provedor?: string | null; status_of?: string | null; account_id?: string | null; id?: string; status_em?: string | null; tipo?: string | null }
export interface SaldoLido { conta_bancaria_id: string | null; lido_em: string }
export interface ConviteDoCliente { expira_em: string; usado_em: string | null; revogado_em: string | null }

/** o banco da conta (o `bancos_referencia` dela) quando ela é de BANCO; senão nulo */
export function bancoDaConta(c: Pick<ContaBancariaCadastro, 'tipo_conta' | 'banco'>, bancos: readonly BancoReferencia[]): BancoReferencia | null {
  if (ehCaixa(c)) return null;
  const b = (c.banco ?? '').trim();
  if (!b) return null;
  const ref = bancos.find(x => x.nome_curto === b);
  return ref && ref.codigo_banco !== '000' ? ref : null;
}

const AVISO_RUIM = new Set(['item/error', 'item/login_error', 'item/waiting_user_input', 'item/waiting_user_action']);
const AVISO_BOM = new Set(['item/created', 'item/updated', 'item/login_succeeded']);

/** o item pede o titular de novo? = o último aviso de estado do item (bom ou ruim) é ruim */
export function itemPedeOTitular(itemId: string, eventos: readonly EventoDaFila[]): boolean {
  let ultimo: EventoDaFila | null = null;
  for (const e of eventos) {
    if (e.item_id !== itemId || !(AVISO_RUIM.has(e.evento) || AVISO_BOM.has(e.evento))) continue;
    if (!ultimo || e.recebido_em > ultimo.recebido_em) ultimo = e;
  }
  return ultimo !== null && AVISO_RUIM.has(ultimo.evento);
}

/** o link do titular vivo do cliente (o de validade mais longa), ou nulo */
export function linkVivo(convites: readonly ConviteDoCliente[], agoraIso: string): string | null {
  let ate: string | null = null;
  for (const c of convites) {
    if (c.usado_em || c.revogado_em || c.expira_em <= agoraIso) continue;
    if (!ate || c.expira_em > ate) ate = c.expira_em;
  }
  return ate;
}

export function estadoNaLinha(
  conta: Pick<ContaBancariaCadastro, 'id' | 'tipo_conta' | 'banco'>,
  d: { bancos: readonly BancoReferencia[]; permitidas: readonly ContaPermitida[]; saldos: readonly SaldoLido[]; eventos: readonly EventoDaFila[];
    convites: readonly ConviteDoCliente[]; agoraIso: string },
): EstadoNaLinha {
  const ligada = d.permitidas.find(p => p.ativo && p.conta_bancaria_id === conta.id);
  if (ligada) {
    /* a TecnoSpeed: a MESMA fonte do estado da aba TecnoSpeed (status_of) — pendente = aguardando o titular, nunca "Conectado" */
    if (ligada.provedor === 'tecnospeed') {
      const st = estadoTecnoSpeed(ligada.status_of);
      if (st === 'aguardando') return { tipo: 'aguardando', atualizadoEm: ligada.status_em ?? null };
      if (st === 'erro') return { tipo: 'erro_of', status: String(ligada.status_of ?? ''), atualizadoEm: ligada.status_em ?? null };
    }
    if (itemPedeOTitular(ligada.item_id, d.eventos)) return { tipo: 'reconectar', itemId: ligada.item_id };
    let lido: string | null = null;
    for (const s of d.saldos) if (s.conta_bancaria_id === conta.id && (!lido || s.lido_em > lido)) lido = s.lido_em;
    return { tipo: 'conectado', itemId: ligada.item_id, atualizadoEm: lido };
  }
  if (!bancoDaConta(conta, d.bancos)) return { tipo: 'nao_se_aplica' };
  const faixa = faixaDaConta(conta);
  if (faixa === 'inv') return { tipo: 'nao_se_aplica', motivo: 'investimento' };
  if (faixa === 'cartao') return { tipo: 'em_breve' };
  const ate = linkVivo(d.convites, d.agoraIso);
  return ate ? { tipo: 'link', ate } : { tipo: 'conectar' };
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');
/** "07:40" — hoje; "22/11 07:40" — outro dia (hora local) */
export function horaDaLeitura(iso: string, agora: Date = new Date()): string {
  const d = new Date(iso);
  const hora = `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
  const mesmoDia = d.getFullYear() === agora.getFullYear() && d.getMonth() === agora.getMonth() && d.getDate() === agora.getDate();
  return mesmoDia ? hora : `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)} ${hora}`;
}

/** a forma CURTA da célula (cabe nos 132px): hoje "07:40"; outro dia "22/11" */
export function horaCurta(iso: string, agora: Date = new Date()): string {
  const longa = horaDaLeitura(iso, agora);
  return longa.length > 5 ? longa.slice(0, 5) : longa;
}

export const FRASE_CARTAO_EM_BREVE = 'Cartão pelo Open Finance: em breve (hoje o sistema conecta só conta corrente e poupança)';
export const FRASE_INVESTIMENTO_SEM_OF = 'Investimento: o sistema não lê investimento pelo Open Finance (só conta corrente e poupança)';

/** o texto da célula, CURTO (a coluna é fixa); o `title` leva a frase inteira, com dia e hora */
export function textoDoEstado(e: EstadoNaLinha, agora: Date = new Date()): { texto: string; titulo: string } {
  switch (e.tipo) {
    case 'conectado': return e.atualizadoEm
      ? { texto: `● Conectado · ${horaCurta(e.atualizadoEm, agora)}`, titulo: `Conectado pelo Open Finance · última leitura do banco ${horaDaLeitura(e.atualizadoEm, agora)}` }
      : { texto: '● Conectado', titulo: 'Conectado pelo Open Finance · ainda sem leitura do banco' };
    case 'reconectar': return { texto: '⚠ Reconectar', titulo: 'O banco pede o titular de novo (confirmação ou consentimento vencido): clique para confirmar' };
    case 'link': return { texto: `Link enviado · ${horaCurta(e.ate, agora)}`, titulo: `Link do titular enviado · vale até ${horaDaLeitura(e.ate, agora)}` };
    case 'conectar': return { texto: 'Conectar', titulo: 'Conectar esta conta pelo Open Finance (só leitura do extrato)' };
    /* CONTAS-BANCARIAS-LISTA-01: "em breve" em cinza, sem caixa alta (mock 26/11) */
    case 'em_breve': return { texto: 'em breve', titulo: FRASE_CARTAO_EM_BREVE };
    case 'aguardando': return { texto: 'Aguardando o titular', titulo: `${FRASE_AGUARDANDO_TITULAR}${e.atualizadoEm ? ` · consultado na TecnoSpeed ${horaDaLeitura(e.atualizadoEm, agora)}` : ''}` };
    case 'erro_of': return { texto: '⚠ Ver no banco', titulo: `Estado na TecnoSpeed: ${e.status}${e.atualizadoEm ? ` (consultado ${horaDaLeitura(e.atualizadoEm, agora)})` : ''}. Abra Bancos conectados › TecnoSpeed.` };
    default: if (e.motivo === 'investimento') return { texto: '—', titulo: FRASE_INVESTIMENTO_SEM_OF };
      return { texto: '—', titulo: 'Caixa físico, permuta, virtual ou conta sem banco: não há Open Finance' };
  }
}

/** os finais da conta (com e sem o dígito: o banco pode contar de um jeito ou de outro), para ela já vir marcada em "Escolher contas" */
export function finaisDaConta(c: Pick<ContaBancariaCadastro, 'numero_conta' | 'conta_digito'>): string[] {
  const so = (v: string | null | undefined) => (v ?? '').replace(/\D/g, '');
  const com = `${so(c.numero_conta)}${so(c.conta_digito)}`;
  const sem = so(c.numero_conta);
  return [...new Set([com, sem].filter(x => x.length >= 4).map(x => x.slice(-4)))];
}

/* ─── OF DUAS VERDADES (Chat 04/12 10:49): o estado da conta TecnoSpeed em 3 casos, para a linha, o selo e a aba lerem IGUAL ─── */
export const FRASE_AGUARDANDO_TITULAR = 'Conta criada na TecnoSpeed: falta o titular autorizar pelo link (o banco ativa em 6 a 24 h depois).';
export function estadoTecnoSpeed(status: string | null | undefined): 'ativo' | 'aguardando' | 'erro' {
  const s = (status ?? '').toUpperCase();
  if (/^(ATIV|ACTIVE)/.test(s)) return 'ativo';
  if (!s || /PENDENT|PENDING|AGUARD|WAITING|CRIAD|CREATED/.test(s)) return 'aguardando';
  return 'erro';
}

/** o SELO do topo ("N bancos conectados") conta pela MESMA regra das linhas: as ligações cujo estado é "Conectado" (a TecnoSpeed por conta,
 *  a Pluggy por item). Pendente/erro não conta. */
export function bancosConectados(permitidas: readonly ContaPermitida[], linhas: ReadonlyArray<{ contaId: string; estado: EstadoNaLinha | null }>): number {
  const chaves = new Set<string>();
  for (const l of linhas) {
    const e = l.estado;
    if (!e || e.tipo !== 'conectado') continue;
    /* a ligação DESTA conta (a TecnoSpeed tem o mesmo item_id para todas as contas do pagador: a chave é a conta) */
    const p = permitidas.find(x => x.ativo && x.conta_bancaria_id === l.contaId);
    chaves.add(p?.provedor === 'tecnospeed' ? `ts:${p.account_id ?? p.item_id}` : `item:${e.itemId}`);
  }
  return chaves.size;
}

/* ─── OF 13:23 (2) — o estado NÃO fica velho na tela: ao abrir Contas / Bancos conectados, as contas da TecnoSpeed que ainda não estão ATIVAS
 * e cuja última consulta tem mais de 5 min são consultadas de novo (no máximo 5 por abertura; a consulta do estado não gasta busca de extrato) ─── */
export const RECONSULTA_MS = 5 * 60_000;
export const MAXIMO_POR_ABERTURA = 5;
export function pendentesParaConsultar(permitidas: readonly ContaPermitida[], agoraMs: number): string[] {
  return permitidas
    .filter(p => p.ativo && p.provedor === 'tecnospeed' && !!p.id && (p.tipo ?? 'BANK') === 'BANK' && estadoTecnoSpeed(p.status_of) !== 'ativo')
    .filter(p => !p.status_em || agoraMs - new Date(p.status_em).getTime() > RECONSULTA_MS)
    .map(p => String(p.id))
    .slice(0, MAXIMO_POR_ABERTURA);
}
