/**
 * LIVRO CAIXA F2 — as leituras do banco (nenhuma consulta nova: as RPCs do L1 118550, a trava 115640 e o saldo do financiamento).
 * Recusa do banco NUNCA cala: volta a frase pronta (o texto cru vai ao console por `fraseDoErroFiscal`).
 */
import { supabase } from '@/integrations/supabase/client';
import { fraseDoErroFiscal, type Resultado } from './produtoresApi';
import { ehLinha, linhas, txt } from './produtores';
import { md5 } from '@/lib/arquivo/md5';
import {
  caminhoDaEntrega, dividasDoTomador, lerResumo, lerSituacao, linhasDoTxt, saldoDoContrato, FRASE_TRAVA_FORA_DO_BANCO,
  type ContratoComTomador, type ResumoDoLivro, type SituacaoDoExercicio, type Valor,
} from './livroCaixa';
/** o saldo que não se leu: tipado como `Valor` (sem strictNullChecks o literal `tem: false` alargava para boolean) */
const semSaldo = (porque: string): Valor => ({ tem: false, porque });

async function rpc(nome: string, args: Record<string, unknown>, padrao: string): Promise<Resultado<unknown> & { codigo?: string }> {
  const { data, error } = await (supabase as any).rpc(nome, args);
  if (error) return { ok: false, erro: fraseDoErroFiscal(error, padrao), codigo: error.code };
  return { ok: true, dados: data };
}

export async function lerLivro(cliente: string, titular: string, ano: number): Promise<Resultado<ResumoDoLivro>> {
  const r = await rpc('fn_fiscal_livro_caixa_resumo', { p_cliente: cliente, p_titular: titular, p_ano: ano }, 'Não consegui ler o Livro Caixa. Tente de novo.');
  if (!r.ok) return { ok: false, erro: r.erro };
  const resumo = lerResumo(r.dados);
  return resumo ? { ok: true, dados: resumo } : { ok: false, erro: 'O Livro Caixa veio num formato que eu não sei ler.' };
}

/** a trava: a função ausente (lote ainda não aplicado: PGRST202 / 42883) vira "fora do banco", nunca "aberto" */
export async function lerSituacaoDoExercicio(cliente: string, titular: string, ano: number): Promise<SituacaoDoExercicio> {
  const r = await rpc('fn_lcdpr_exercicio_situacao', { p_cliente: cliente, p_titular: titular, p_ano: ano }, 'Não consegui ler a situação do exercício.');
  if (!r.ok) return { lida: false, porque: r.codigo === 'PGRST202' || r.codigo === '42883' ? FRASE_TRAVA_FORA_DO_BANCO : r.erro };
  return lerSituacao(r.dados);
}

export async function reabrirExercicio(cliente: string, titular: string, ano: number, motivo: string, simular: boolean): Promise<Resultado<unknown>> {
  const r = await rpc('fn_lcdpr_exercicio_reabrir', { p_cliente: cliente, p_titular: titular, p_ano: ano, p_motivo: motivo, p_simular: simular },
    'Não consegui reabrir o exercício. Tente de novo.');
  return r.ok ? { ok: true, dados: r.dados } : { ok: false, erro: r.erro };
}

/** P2 — as dívidas vinculadas em 31/12: os contratos do cliente com o TOMADOR (o titular da conta do contrato) e, SÓ para os do produtor,
    o saldo NA DATA pela fonte única (`fn_financiamento_saldo`). Quem decide "é do produtor" é `dividasDoTomador`. */
export async function lerDividas(cliente: string, documentoDoProdutor: string, ano: number): Promise<Resultado<ContratoComTomador[]>> {
  const { data, error } = await (supabase as any).from('financiamentos')
    .select('id, descricao, numero_contrato, status, financeiro_contas_bancarias(titular_documento)')
    .eq('cliente_id', cliente).neq('status', 'cancelado');
  if (error) return { ok: false, erro: fraseDoErroFiscal(error, 'Não consegui ler os financiamentos. Tente de novo.') };
  const fim = `${ano}-12-31`;
  const base: ContratoComTomador[] = linhas(data).map((c) => {
    const conta = Array.isArray(c.financeiro_contas_bancarias) ? c.financeiro_contas_bancarias[0] : c.financeiro_contas_bancarias;
    return { id: txt(c.id) ?? '', nome: txt(c.descricao) ?? txt(c.numero_contrato) ?? 'Contrato',
      tomador: ehLinha(conta) ? txt(conta.titular_documento) : null, saldo: semSaldo('saldo não lido (não é do produtor)') };
  });
  const meus = new Set(dividasDoTomador(base, documentoDoProdutor).meus.map((c) => c.id));
  const comSaldo = await Promise.all(base.map(async (c) => {
    if (!meus.has(c.id)) return c;
    const s = await rpc('fn_financiamento_saldo', { p_financiamento_id: c.id, p_data: fim }, 'Não consegui ler o saldo.');
    return { ...c, saldo: s.ok ? saldoDoContrato(s.dados) : semSaldo(s.erro) };
  }));
  return { ok: true, dados: comSaldo };
}

/** P5 — a ENTREGA MANUAL: sobe o .txt e o recibo ao armazenamento de documentos que já existe (`fin-documentos`, pasta do cliente) e
    registra pela `fn_lcdpr_entrega_manual` (lote 115640). Falhou ao subir = nada registrado; a recusa do banco volta em frase. */
export async function entregarManual(p: { cliente: string; titular: string; ano: number; txt: File; recibo: File; entregueEm: string; reciboNumero: string }):
  Promise<Resultado<unknown>> {
  try {
    const bytes = new Uint8Array(await p.txt.arrayBuffer());
    const texto = new TextDecoder('latin1').decode(bytes);
    const carimbo = String(Date.now());
    const caminhoTxt = caminhoDaEntrega(p.cliente, p.titular, p.ano, 'txt', p.txt.name, carimbo);
    const caminhoRecibo = caminhoDaEntrega(p.cliente, p.titular, p.ano, 'recibo', p.recibo.name, carimbo);
    const a = await supabase.storage.from('fin-documentos').upload(caminhoTxt, p.txt, { upsert: false });
    if (a.error) return { ok: false, erro: 'Não consegui guardar o .txt. Tente de novo.' };
    const b = await supabase.storage.from('fin-documentos').upload(caminhoRecibo, p.recibo, { upsert: false });
    if (b.error) return { ok: false, erro: 'Não consegui guardar o recibo. Tente de novo.' };
    const r = await rpc('fn_lcdpr_entrega_manual', { p_titular_id: p.titular, p_ano: p.ano, p_qtd_linhas: linhasDoTxt(texto), p_md5: md5(bytes),
      p_txt_path: caminhoTxt, p_recibo_path: caminhoRecibo, p_entregue_em: p.entregueEm, p_recibo_numero: p.reciboNumero.trim() || null, p_simular: false },
      'Não consegui registrar a entrega. Tente de novo.');
    return r.ok ? { ok: true, dados: r.dados } : { ok: false, erro: r.erro };
  } catch (e) {
    console.error('[livro-caixa] entrega manual', e);
    return { ok: false, erro: 'Não consegui registrar a entrega. Tente de novo.' };
  }
}
