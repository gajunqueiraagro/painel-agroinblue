/**
 * OF-TERMO-01 (Gabriel 13:27→17:02; mock aprovado 13:43 com correções 13:48) — o passo "TERMO DE AUTORIZAÇÃO" do Open Finance pela TecnoSpeed,
 * DENTRO de "Bancos conectados" (entre a chave e as contas): sem o termo ASSINADO que inclui a conta, o "Criar e gerar link" é recusado pela borda.
 *   · o PRODUTOR do pagador (Cadastros › Produtores): ligar com prévia (`fn_of_pagador_ligar_titular`: mesmo documento do pagador)
 *   · as CONTAS do termo: só as do produtor (titular da conta = ele; as outras aparecem apagadas com o porquê)
 *   · "Assinar aqui" (titular na frente: o texto INTEIRO do doc + nome + CPF + "Li e concordo") · "Gerar link do termo" (o token aparece UMA vez,
 *     para copiar e mandar pelo WhatsApp) · "Enviar por e-mail" desligado com a frase (o envio entra quando o SES estiver configurado)
 *   · a LISTA dos termos: um texto por situação ("Aguardando o titular" / assinado / substituído / vencido) e o PDF com a página de evidências
 * Régua da casa: texto 10 · cabeçalho 9,5 · linha 24 · botões 22. ALTURA FIXA (nada se desloca). Quem grava é o banco (RPCs) e a borda `of-termo`.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { TextoDoTermo } from './TextoDoTermo';
import { bordaDoTermo } from '@/lib/openfinance/bordaDoTermo';
import { preencherTermo, type ContaDoTermo } from '../../../supabase/functions/_shared/of/termo';
import { caminhoDoTermo, contaDoCadastro, contasDoProdutor, FRASE_EMAIL_EM_CONFIGURACAO, ROTULO_DO_CANAL, situacaoDoTermo, termoDaLinha, type ContaDoCadastro, type TermoDaLista } from '@/lib/openfinance/termoTela';
import { chaveDoDocumento, mascararAoDigitar } from '@/lib/fornecedores/documentoFiscal';
import { fraseDoCpf } from '@/pages/TermoOpenFinancePage';

const BTN = 'h-[22px] px-2 text-[10px]';
const BTN_LINHA = 'h-[22px] px-1 text-[10px]';
const dataCurta = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const mascarado = (doc: string) => (doc.length === 11 ? `***.${doc.slice(3, 6)}.${doc.slice(6, 9)}-**` : doc.length === 14 ? `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8, 12)}-${doc.slice(12)}` : doc);

interface Produtor { id: string; nome: string; documento: string; endereco: string; repNome: string | null; repCargo: string | null }
type Aviso = { ok: boolean; frase: string } | null;
/* eslint-disable @typescript-eslint/no-explicit-any -- idioma documentado: o `.from`/`.rpc` do repo */

export function TermoDoOpenFinance({ clienteId, pagadorId, onMudou }: { clienteId: string; pagadorId: string | null; onMudou?: () => void }) {
  /* TERMO ANTES DO PAGADOR (Chat 18:26, lote 119970): o produtor se escolhe AQUI (o do pagador, quando houver e estiver ligado, vem marcado) */
  const [titularDoPagador, setTitularDoPagador] = useState<string | null>(null);
  const [titularId, setTitularId] = useState<string | null>(null);
  const [produtores, setProdutores] = useState<Produtor[]>([]);
  const [contas, setContas] = useState<ContaDoCadastro[]>([]);
  const [termos, setTermos] = useState<TermoDaLista[]>([]);
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [previaLigar, setPreviaLigar] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ocupado, setOcupado] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [presencial, setPresencial] = useState<{ id: string; texto: string; assinante: string; pj: boolean } | null>(null);

  const ler = useCallback(async () => {
    const [g, p, c, t] = await Promise.all([
      pagadorId ? (supabase as any).from('openfinance_pagadores').select('titular_id').eq('id', pagadorId).maybeSingle() : Promise.resolve({ data: null }),
      (supabase as any).from('fiscal_titulares').select('id, nome, documento, endereco, numero, bairro, municipio, uf, rep_nome, rep_cargo, ativo').eq('cliente_id', clienteId).order('nome'),
      (supabase as any).from('financeiro_contas_bancarias').select('id, nome_conta, nome_exibicao, tipo_conta, banco, agencia, numero_conta, conta_digito, titular_documento').eq('cliente_id', clienteId).eq('ativa', true),
      (supabase as any).from('openfinance_termo_assinaturas').select('id, canal, criado_em, expira_em, aberto_em, aberturas, assinado_em, nome_confere, substituido_em, contas, pdf_path')
        .eq('cliente_id', clienteId).order('criado_em', { ascending: false }).limit(20),
    ]);
    const doPagador = typeof g.data?.titular_id === 'string' ? g.data.titular_id : null;
    setTitularDoPagador(doPagador);
    setTitularId(atual => atual ?? doPagador);
    setProdutores((Array.isArray(p.data) ? p.data : []).filter((x: any) => x.ativo !== false).map((x: any) => ({
      id: String(x.id), nome: String(x.nome ?? ''), documento: String(x.documento ?? ''),
      endereco: [x.endereco, x.numero, x.bairro].filter(Boolean).join(', ') + (x.municipio ? ` · ${x.municipio}/${x.uf ?? ''}` : ''),
      repNome: typeof x.rep_nome === 'string' ? x.rep_nome : null, repCargo: typeof x.rep_cargo === 'string' ? x.rep_cargo : null })));
    setContas((Array.isArray(c.data) ? c.data : []).map(contaDoCadastro).filter((x: ContaDoCadastro | null): x is ContaDoCadastro => !!x));
    setTermos((Array.isArray(t.data) ? t.data : []).map(termoDaLinha).filter((x: TermoDaLista | null): x is TermoDaLista => !!x));
  }, [clienteId, pagadorId]);
  useEffect(() => { void ler(); }, [ler]);

  const produtor = produtores.find(p => p.id === titularId) ?? null;
  const { dele, outras } = useMemo(() => contasDoProdutor(contas, produtor?.documento ?? null), [contas, produtor]);
  useEffect(() => { setMarcadas(m => m.filter(id => dele.some(c => c.id === id))); }, [dele]);
  const agora = Date.now();

  /* o "ligar ao pagador" só existe quando HÁ pagador e ele ainda não aponta para o produtor escolhido */
  const ligar = async (simular: boolean) => {
    if (!pagadorId || !titularId) return;
    setOcupado(true);
    const { data, error } = await (supabase as any).rpc('fn_of_pagador_ligar_titular', { p_pagador: pagadorId, p_titular: titularId, p_simular: simular });
    setOcupado(false);
    if (error) { setPreviaLigar(null); setAviso({ ok: false, frase: error.code === '22023' || error.code === '42501' ? error.message : 'Não consegui ligar agora.' }); return; }
    if (simular) { setPreviaLigar(typeof data?.frase === 'string' ? data.frase : 'Confirme.'); return; }
    setPreviaLigar(null); setAviso({ ok: true, frase: typeof data?.frase === 'string' ? data.frase : 'Pagador ligado.' }); void ler(); onMudou?.();
  };

  /* preparar = o banco grava o pedido do CLIENTE + PRODUTOR (o aberto anterior do mesmo produtor vira "substituído"; pagador não é exigido);
     o token volta UMA vez */
  const preparar = async (canal: 'presencial' | 'link') => {
    if (!titularId) return null;
    setOcupado(true); setLink(null);
    const { data, error } = await (supabase as any).rpc('fn_of_termo_preparar_titular', { p_cliente: clienteId, p_titular: titularId, p_contas: marcadas, p_canal: canal, p_simular: false });
    setOcupado(false);
    if (error) { setAviso({ ok: false, frase: error.code === '22023' || error.code === '42501' ? error.message : 'Não consegui preparar o termo agora.' }); return null; }
    void ler();
    return data && typeof data === 'object' ? data : null;
  };
  const gerarLink = async () => {
    const r = await preparar('link');
    const token = typeof r?.token === 'string' ? r.token : null;
    if (!token) return;
    setLink(caminhoDoTermo(window.location.origin, token));
    setAviso({ ok: true, frase: 'Link do termo gerado: copie e envie ao titular (vale 7 dias, uma vez; o link não fica guardado).' });
  };
  const assinarAqui = async () => {
    if (!produtor) return;
    const r = await preparar('presencial');
    const id = typeof r?.id === 'string' ? r.id : null;
    if (!id) return;
    const [v, a] = await Promise.all([
      (supabase as any).from('openfinance_termo_tecnospeed_versoes').select('texto').order('versao', { ascending: false }).limit(1).maybeSingle(),
      (supabase as any).from('openfinance_termo_assinaturas').select('contas, representado').eq('id', id).maybeSingle(),
    ]);
    const pj = !!a.data?.representado;
    const contasDoTermo: ContaDoTermo[] = Array.isArray(a.data?.contas) ? a.data.contas : [];
    const assinante = pj ? produtor.repNome ?? '—' : produtor.nome;
    const texto = preencherTermo(typeof v.data?.texto === 'string' ? v.data.texto : '', { titular_nome: produtor.nome, titular_documento_mascarado: mascarado(produtor.documento),
      titular_endereco: produtor.endereco, representado: a.data?.representado ?? null, assinante_nome: assinante, contas: contasDoTermo });
    setPresencial({ id, texto, assinante, pj });
  };
  const baixar = async (id: string) => {
    setOcupado(true);
    let r = await bordaDoTermo({ acao: 'baixar', id });
    if (!r.ok) { const g = await bordaDoTermo({ acao: 'pdf', id }); if (g.ok) r = await bordaDoTermo({ acao: 'baixar', id }); }
    setOcupado(false);
    if (r.ok && typeof r.corpo.url === 'string') window.open(r.corpo.url, '_blank', 'noopener'); else setAviso({ ok: false, frase: r.frase || 'Não consegui abrir o PDF.' });
    void ler();
  };

  const podeTermo = !!produtor && marcadas.length > 0;
  const motivoTermo = !produtor ? 'Escolha o produtor (Cadastros › Produtores).' : marcadas.length === 0
    ? (dele.length === 0 ? 'Nenhuma conta corrente tem este produtor como titular: escolha o titular em Cadastros › Contas bancárias.' : 'Marque as contas que entram no termo.') : undefined;
  const pedeLigar = !!pagadorId && !!produtor && titularDoPagador !== produtor.id;

  return (
    <section className="flex h-[204px] flex-none flex-col gap-1 rounded-md border px-2 py-1" data-testid="termo-do-of">
      <div className="flex h-[22px] items-center gap-2">
        <span className="flex-none text-[9.5px] font-semibold text-primary" title="Sem o termo assinado que inclui a conta, o link do banco não sai.">3 · Termo de autorização</span>
        <span className="min-w-0 flex-1" />
        <Button size="sm" variant="outline" className={BTN} disabled title={FRASE_EMAIL_EM_CONFIGURACAO} data-testid="termo-enviar-email">Enviar por e-mail</Button>
        <Button size="sm" variant="outline" className={BTN} disabled={ocupado || !podeTermo} title={motivoTermo ?? 'O link abre o termo no celular do titular (vale 7 dias, uma vez).'} onClick={() => void gerarLink()} data-testid="termo-gerar-link">Gerar link do termo</Button>
        <Button size="sm" className={BTN} disabled={ocupado || !podeTermo} title={motivoTermo ?? 'O titular na frente: ele lê, digita nome e CPF e concorda aqui.'} onClick={() => void assinarAqui()} data-testid="termo-assinar-aqui">{ocupado && <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden />}Assinar aqui…</Button>
      </div>
      {/* o produtor do pagador + as contas do termo (uma linha cada; altura fixa) */}
      <div className="flex h-[24px] items-center gap-1.5" data-testid="termo-produtor">
        <span className="flex-none text-muted-foreground">Produtor</span>
        {/* TERMO ANTES DO PAGADOR: o produtor do cliente se escolhe direto (com busca); o "ligar ao pagador" só quando houver pagador */}
        <div className="min-w-0 flex-1"><SearchableSelect value={titularId ?? ''} semTodos allValue="" allLabel="escolha o produtor"
          options={produtores.map(p => ({ value: p.id, label: `${p.nome} · ${mascarado(p.documento)}` }))}
          onValueChange={v => { setTitularId(v || null); setPreviaLigar(null); setMarcadas([]); }} placeholder={produtores.length ? 'escolha o produtor' : 'nenhum produtor no cadastro'}
          className="h-[22px] text-[10px]" /></div>
        {pedeLigar ? <>
          {previaLigar ? <Button size="sm" className={BTN} disabled={ocupado} onClick={() => void ligar(false)} data-testid="termo-ligar-confirmar">Ligar ao pagador</Button>
            : <Button size="sm" variant="outline" className={BTN} disabled={ocupado} title="O pagador na TecnoSpeed passa a ser deste produtor (o mesmo documento)." onClick={() => void ligar(true)} data-testid="termo-ligar">Ligar ao pagador…</Button>}
        </> : null}
      </div>
      <div className="flex h-[24px] items-center gap-2 overflow-x-auto whitespace-nowrap" data-testid="termo-contas-marcar">
        <span className="flex-none text-muted-foreground">Contas</span>
        {!produtor ? <span className="text-muted-foreground">—</span> : dele.length === 0
          ? <span className="text-amber-700" data-testid="termo-sem-conta-do-produtor">nenhuma conta corrente tem este produtor como titular: escolha o titular em Cadastros › Contas bancárias</span> : null}
        {produtor && dele.map(c => (
          <label key={c.id} className="flex flex-none items-center gap-1" title={`${c.banco ?? ''} · ag. ${c.agencia ?? '—'} · c/c ${c.conta ?? '—'}`}>
            <Checkbox className="h-3 w-3" checked={marcadas.includes(c.id)} onCheckedChange={v => setMarcadas(m => (v === true ? [...m, c.id] : m.filter(x => x !== c.id)))} data-testid="termo-conta" />
            {c.nome}</label>))}
        {produtor && dele.length > 0 && outras.map(c => (
          <span key={c.id} className="flex flex-none items-center gap-1 text-muted-foreground/60" title="O titular desta conta é outro (Cadastros › Contas bancárias): não entra neste termo." data-testid="termo-conta-outra">
            <Checkbox disabled className="h-3 w-3" aria-label={`${c.nome}: titular é outro`} />{c.nome}</span>))}
      </div>
      {/* o link (uma vez) ou a frase — lugar fixo */}
      <div className="flex h-[22px] items-center gap-2" data-testid="termo-acao">
        {link ? <>
          <span className="min-w-0 flex-1 truncate text-[9px] tabular-nums text-muted-foreground" title={link} data-testid="termo-link">{link}</span>
          <Button size="sm" className={BTN} onClick={() => { void navigator.clipboard?.writeText(link); setAviso({ ok: true, frase: 'Link do termo copiado: envie ao titular pelo WhatsApp.' }); }} data-testid="termo-copiar-link">Copiar link</Button>
          <Button size="sm" variant="ghost" className={BTN} onClick={() => setLink(null)}>Fechar</Button>
        </> : <p className={`min-w-0 flex-1 truncate ${aviso ? (aviso.ok ? 'text-emerald-700' : 'text-rose-700') : 'text-muted-foreground'}`} title={aviso?.frase} data-testid="termo-aviso">
          {aviso?.frase ?? previaLigar ?? (pagadorId ? 'Sem o termo assinado, o link do banco não sai: marque as contas e assine aqui ou gere o link.'
            : 'O termo vem antes do pagador (cadastrado depois na TecnoSpeed): escolha o produtor, marque as contas e gere o link.')}</p>}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto rounded border">
        <table className="w-full table-fixed border-collapse">
          <colgroup><col style={{ width: 112 }} /><col style={{ width: 78 }} /><col /><col style={{ width: 50 }} /><col style={{ width: 62 }} /></colgroup>
          <thead className="sticky top-0 bg-primary"><tr className="h-[22px] text-left text-[9.5px] font-medium text-primary-foreground">
            <th className="px-1">Preparado</th><th className="px-1">Canal</th><th className="px-1">Situação</th><th className="px-1 text-right">Contas</th><th /></tr></thead>
          <tbody>
            {termos.length === 0 ? <tr className="h-[24px]"><td colSpan={5} className="px-1 text-muted-foreground" data-testid="termo-sem-termo">Nenhum termo ainda.</td></tr>
              : termos.map(t => { const s = situacaoDoTermo(t, agora); return (
                <tr key={t.id} className="h-[24px] border-b" data-testid="termo-linha">
                  <td className="whitespace-nowrap px-1 text-[9px] tabular-nums text-muted-foreground">{dataCurta(t.criado_em)}</td>
                  <td className="truncate px-1">{ROTULO_DO_CANAL[t.canal]}</td>
                  <td className={`truncate px-1 ${s.cor}`} title={s.titulo} data-testid="termo-situacao">● {s.rotulo}</td>
                  <td className="px-1 text-right tabular-nums">{t.contas}</td>
                  <td className="px-1 text-right">{t.assinado_em && <Button size="sm" variant="ghost" className={BTN_LINHA} disabled={ocupado} onClick={() => void baixar(t.id)} title="O termo assinado com a página de evidências" data-testid="termo-pdf">PDF</Button>}</td>
                </tr>); })}
          </tbody>
        </table>
      </div>
      {presencial && <AssinarAqui termo={presencial} onFechar={() => setPresencial(null)} onAssinado={(frase) => { setPresencial(null); setAviso({ ok: true, frase }); void ler(); onMudou?.(); }} />}
    </section>
  );
}

/** "Assinar aqui": o texto INTEIRO do doc + nome + CPF + "Li e concordo" (o titular na frente do operador; o banco confere) */
function AssinarAqui({ termo, onFechar, onAssinado }: { termo: { id: string; texto: string; assinante: string; pj: boolean }; onFechar: () => void; onAssinado: (frase: string) => void }) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [tocou, setTocou] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [recusa, setRecusa] = useState<string | null>(null);
  const erroCpf = fraseDoCpf(cpf);
  const pode = nome.trim().length >= 3 && !erroCpf && !enviando;
  const assinar = async () => {
    setEnviando(true); setRecusa(null);
    const { data, error } = await (supabase as any).rpc('fn_of_termo_assinar_presencial', { p_id: termo.id, p_nome: nome.trim(), p_cpf: chaveDoDocumento(cpf), p_ua: navigator.userAgent.slice(0, 400) });
    if (error) { setEnviando(false); setRecusa(error.code === '22023' ? error.message : 'Não consegui gravar o aceite agora.'); return; }
    const pdf = await bordaDoTermo({ acao: 'pdf', id: termo.id });
    setEnviando(false);
    const frase = typeof data?.frase === 'string' ? data.frase : 'Termo assinado.';
    onAssinado(pdf.ok ? `${frase} PDF com as evidências guardado.` : `${frase} O PDF não foi gerado agora: use "PDF" na lista.`);
  };
  return (
    <Dialog open onOpenChange={o => { if (!o && !enviando) onFechar(); }}>
      <DialogContent className="flex h-[600px] w-[720px] max-w-[calc(100vw-16px)] flex-col gap-0 overflow-hidden p-0 [&>button]:top-2 [&>button]:text-primary-foreground" data-testid="termo-dialogo">
        <div className="flex h-[34px] flex-none items-center bg-primary px-3"><DialogTitle className="text-[14px] font-semibold text-primary-foreground">Termo de autorização — assinar aqui</DialogTitle></div>
        <DialogDescription className="sr-only">O titular lê o termo e confirma com nome e CPF.</DialogDescription>
        <div className="flex min-h-0 flex-1 flex-col gap-2 bg-slate-50 px-3 py-2 text-[10px]">
          <TextoDoTermo texto={termo.texto} tamanho="mesa" className="min-h-0 flex-1" />
          <div className="grid flex-none grid-cols-[minmax(0,1fr)_150px_auto] items-start gap-2">
            <label className="flex min-w-0 flex-col gap-0.5"><span className="text-[9.5px] text-muted-foreground">{termo.pj ? `Nome completo de quem assina (cadastro: ${termo.assinante})` : 'Nome completo do titular'}</span>
              <Input className="h-[24px] px-1.5 text-[10px]" value={nome} onChange={e => setNome(e.target.value)} data-testid="termo-nome" /></label>
            <label className="flex flex-col gap-0.5"><span className="text-[9.5px] text-muted-foreground">{termo.pj ? 'CPF de quem assina' : 'CPF'}</span>
              <Input className={`h-[24px] px-1.5 text-[10px] tabular-nums ${tocou && erroCpf ? 'border-destructive' : ''}`} inputMode="numeric" placeholder="000.000.000-00"
                value={cpf} onChange={e => setCpf(mascararAoDigitar(e.target.value))} onBlur={() => setTocou(true)} data-testid="termo-cpf" />
              <span className="h-[12px] text-[9px] leading-[12px] text-rose-700" data-testid="termo-frase-cpf">{tocou && cpf ? erroCpf ?? '' : ''}</span></label>
            <Button size="sm" className="mt-[15px] h-[24px] px-3 text-[10px]" disabled={!pode} onClick={() => void assinar()} data-testid="termo-concordo">{enviando && <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden />}Li e concordo</Button>
          </div>
          <p className="h-[12px] flex-none truncate text-[9px] leading-[12px] text-rose-700" title={recusa ?? undefined} data-testid="termo-recusa">{recusa ?? ''}</p>
          <p className="flex-none text-[9px] text-muted-foreground">O aceite grava data, hora, aparelho e a cópia do termo (PDF com a página de evidências). O CPF tem de ser o do cadastro; o nome diferente é gravado e avisado.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
