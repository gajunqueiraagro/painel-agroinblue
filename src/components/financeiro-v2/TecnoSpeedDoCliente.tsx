/**
 * OF-TECNOSPEED-F5 (Gabriel 03/12 17:25 "D1–D4 sim") — o Open Finance pela TecnoSpeed do cliente, SÓ O ADMIN, dentro de "Bancos conectados":
 *   1 · Pagador na TecnoSpeed — cadastra (prévia → cadastrar; a borda grava só depois do aceite da TecnoSpeed);
 *   2 · Chave da TecnoSpeed (D1–D3) — o admin cola Client ID + Client Secret da OPERATIONAL; o par é CIFRADO AQUI (com a chave pública da
 *       Lambda) antes de sair; os campos se limpam no envio; a tela só mostra "cadastrada em DD/MM/AAAA HH:MM · ambiente · por" + Trocar;
 *   3 · Contas na TecnoSpeed — nova conta (banco, agência, conta, a conta do sistema) → o LINK de uso único aparece UMA vez para copiar
 *       (nunca é guardado); o estado de cada conta se relê no banco ("Ver estado").
 * Régua do CPR: texto 10 · cabeçalho 9,5 · data 9 · linha 24 · botões 22. ALTURA FIXA por bloco (nada se desloca). A tela não grava nada
 * direto: quem grava é a borda `openfinance-tecnospeed`.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useEstadoTecnoSpeedAoAbrir } from '@/hooks/useEstadoTecnoSpeedAoAbrir';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';
import { TermoDoOpenFinance } from '@/components/openfinance/TermoDoOpenFinance';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { cifrarPar } from '../../../supabase/functions/_shared/of/envelopeChave';
import { autopreenchidoPeloNavegador, contasDaTecnoSpeed, fraseDaChave, pagadoresDaTecnoSpeed, recusaDaChave, ROTULO_DO_AMBIENTE, rotuloDoEstado, type ContaTecnoSpeed, type PagadorTecnoSpeed } from '@/lib/openfinance/tecnospeedTela';

const BTN = 'h-[22px] px-2 text-[10px]';
const CAMPO = 'h-[22px] px-1.5 text-[10px]';
/** os botões DENTRO da linha da tabela: a mesma régua (22 / 10), sem a folga lateral do botão solto */
const BTN_LINHA = 'h-[22px] px-1 text-[10px]';
const dataCurta = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');

type Resposta = { ok: boolean; frase: string; corpo: Record<string, unknown> };
async function borda(corpo: Record<string, unknown>): Promise<Resposta> {
  try {
    const { data, error } = await supabase.functions.invoke('openfinance-tecnospeed', { body: corpo });
    const c: Record<string, unknown> = data && typeof data === 'object' ? data : {};
    /* a recusa da borda vem com status ≠ 2xx: o supabase-js põe em `error.context` a resposta; a frase está no corpo */
    if (error) {
      let frase = 'Não consegui falar com a borda do Open Finance agora.';
      try { const ctx = Reflect.get(error, 'context'); if (ctx && typeof ctx.json === 'function') { const j = await ctx.json(); if (j && typeof j.frase === 'string') frase = j.frase; } } catch { /* sem corpo */ }
      return { ok: false, frase, corpo: {} };
    }
    return { ok: c.ok === true, frase: typeof c.frase === 'string' ? c.frase : '', corpo: c };
  } catch { return { ok: false, frase: 'Não consegui falar com a borda do Open Finance agora.', corpo: {} }; }
}

export function TecnoSpeedDoCliente({ clienteId }: { clienteId: string }) {
  const [pagadores, setPagadores] = useState<PagadorTecnoSpeed[] | null>(null);
  const [contas, setContas] = useState<ContaTecnoSpeed[]>([]);
  const [contasSistema, setContasSistema] = useState<Array<{ id: string; nome: string }>>([]);
  const [aviso, setAviso] = useState<{ ok: boolean; frase: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [form, setForm] = useState<'pagador' | 'chave' | 'conta' | 'cartao' | null>(null);
  const [pag, setPag] = useState({ nome: '', documento: '', rua: '', numero: '', bairro: '', cidade: '', uf: '', cep: '' });
  const [previaPag, setPreviaPag] = useState<string | null>(null);
  const [chave, setChave] = useState({ id: '', segredo: '' });
  const [conta, setConta] = useState({ banco: '', agencia: '', conta: '', sistema: '' });
  const [link, setLink] = useState<string | null>(null);
  /* BUG 10:48: o link da conta JÁ criada (vem do "Ver estado" quando a TecnoSpeed o devolve) — por linha, só na tela (nunca no banco) */
  const [linkDaConta, setLinkDaConta] = useState<Record<string, string>>({});
  /* os cartões liberados pela autorização da conta (só os 4 dígitos) e a ligação de um deles a um cartão do sistema */
  const [cartoes, setCartoes] = useState<{ permitidaId: string; finais: string[] } | null>(null);
  const [cartao, setCartao] = useState({ final4: '', sistema: '' });

  const ler = useCallback(async () => {
    const [p, c, s] = await Promise.all([
      (supabase as any).from('openfinance_pagadores').select('id, ambiente, nome, documento_tipo, documento_final4, payer_cadastrado_em, operational_cadastrada_em, operational_por')
        .eq('cliente_id', clienteId).eq('ativo', true),
      (supabase as any).from('openfinance_contas_permitidas').select('id, rotulo, tipo, final4, status_of, status_em, criado_em, ambiente, conta_bancaria_id')
        .eq('cliente_id', clienteId).eq('provedor', 'tecnospeed').eq('ativo', true).order('criado_em'),
      (supabase as any).from('financeiro_contas_bancarias').select('id, nome_conta, nome_exibicao, tipo_conta').eq('cliente_id', clienteId).eq('ativa', true),
    ]);
    setPagadores(p.error ? [] : pagadoresDaTecnoSpeed(p.data));
    setContas(c.error ? [] : contasDaTecnoSpeed(c.data));
    setContasSistema(s.error || !Array.isArray(s.data) ? [] : s.data.filter((x: { tipo_conta: string | null }) => x.tipo_conta === 'cc' || x.tipo_conta === 'cartao')
      .map((x: { id: string; nome_conta: string; nome_exibicao: string | null }) => ({ id: x.id, nome: x.nome_exibicao || x.nome_conta })));
  }, [clienteId]);
  useEffect(() => { void ler(); }, [ler]);
  /* OF 13:23 (2): o estado se ATUALIZA SOZINHO ao abrir (as pendentes com consulta velha vão à TecnoSpeed; depois relê) — nunca depender do "Ver estado" */
  const permitidasTs = useMemo(() => contas.map((c) => ({ id: c.id, item_id: '', conta_bancaria_id: null, final4: null, ativo: true, provedor: 'tecnospeed',
    status_of: c.estado, status_em: c.consultadoEm ?? null, tipo: c.tipo })), [contas]);
  useEstadoTecnoSpeedAoAbrir(contas.length ? permitidasTs : null, ler);
  /* o par nunca sobrevive ao formulário: saiu da chave por qualquer caminho (outro botão, Cancelar, gravou) = os campos se limpam */
  useEffect(() => { if (form !== 'chave') setChave({ id: '', segredo: '' }); }, [form]);

  const pagador = pagadores?.[0] ?? null;   // um vivo por ambiente; a borda usa o do ambiente dela
  const endereco = { rua: pag.rua, numero: pag.numero, bairro: pag.bairro, cidade: pag.cidade, uf: pag.uf, cep: pag.cep };

  const conferirPagador = async () => {
    setOcupado(true);
    const r = await borda({ acao: 'pagador', cliente_id: clienteId, nome: pag.nome, documento: pag.documento, endereco, simular: true });
    setOcupado(false);
    if (r.ok) setPreviaPag(r.frase); else setAviso({ ok: false, frase: r.frase });
  };
  const cadastrarPagador = async () => {
    setOcupado(true);
    const r = await borda({ acao: 'pagador', cliente_id: clienteId, nome: pag.nome, documento: pag.documento, endereco });
    setOcupado(false); setAviso({ ok: r.ok, frase: r.frase });
    if (r.ok) { setForm(null); setPreviaPag(null); setPag({ nome: '', documento: '', rua: '', numero: '', bairro: '', cidade: '', uf: '', cep: '' }); void ler(); }
  };
  /* D2: o par sai CIFRADO; os campos se limpam já no envio (o par não fica em estado depois daqui) */
  const gravarChave = async () => {
    const par = { client_id: chave.id.trim(), client_secret: chave.segredo.trim() };
    /* BUG 04/12 09:48: o Chrome preencheu com o LOGIN do usuário — parecer login/senha pessoal = recusa AQUI, antes de cifrar (nada sai) */
    const autopreenchido = ['tecnospeed-client-id', 'tecnospeed-client-secret'].some((id) => autopreenchidoPeloNavegador(document.querySelector(`[data-testid="${id}"]`)));
    let emailDoLogin: string | null = null;
    try { const u = await supabase.auth.getUser(); emailDoLogin = u.data.user?.email ?? null; } catch { /* sem sessão legível: segue a regra do formato */ }
    setChave({ id: '', segredo: '' });
    const recusa = recusaDaChave({ clientId: par.client_id, clientSecret: par.client_secret, emailDoLogin, autopreenchido });
    if (recusa) { setForm(null); setAviso({ ok: false, frase: recusa }); return; }
    setOcupado(true);
    try {
      const pub = await borda({ acao: 'chave_publica' });
      const publica = typeof pub.corpo.publica === 'string' ? pub.corpo.publica : null;
      if (!pub.ok || !publica) { setAviso({ ok: false, frase: pub.frase || 'Não consegui a chave de envio da Lambda.' }); return; }
      const envelope = await cifrarPar(publica, par);
      const r = await borda({ acao: 'chave', cliente_id: clienteId, envelope });
      setAviso({ ok: r.ok, frase: r.frase });
      if (r.ok) { setForm(null); void ler(); }
    } catch { setAviso({ ok: false, frase: 'Não consegui cifrar a chave neste navegador. Nada foi enviado.' }); } finally { setOcupado(false); }
  };
  const criarConta = async () => {
    const sis = contasSistema.find((c) => c.id === conta.sistema);
    setOcupado(true);
    const r = await borda({ acao: 'conta', cliente_id: clienteId, banco: conta.banco, agencia: conta.agencia, conta: conta.conta, conta_bancaria_id: conta.sistema,
      rotulo: `${conta.banco} · cc final ${conta.conta.replace(/\D/g, '').slice(-4)} → ${sis?.nome ?? ''}`.slice(0, 80) });
    /* BUG 10:48 ("não acontece nada"): a frase aparece SEMPRE — dentro do formulário quando ele fica aberto (recusa), no lugar do aviso quando fecha */
    setOcupado(false); setAviso({ ok: r.ok, frase: r.frase || (r.ok ? 'Pronto.' : 'A borda não respondeu nada: tente de novo.') });
    if (r.ok) { setForm(null); setConta({ banco: '', agencia: '', conta: '', sistema: '' }); setLink(typeof r.corpo.link === 'string' ? r.corpo.link : null); void ler(); }
  };
  const verCartoes = async (id: string) => {
    setOcupado(true);
    const r = await borda({ acao: 'cartoes', permitida_id: id });
    setOcupado(false);
    const finais = Array.isArray(r.corpo.cartoes) ? r.corpo.cartoes.filter((x): x is string => typeof x === 'string') : [];
    if (!r.ok || finais.length === 0) { setAviso({ ok: r.ok, frase: r.frase }); return; }
    setCartoes({ permitidaId: id, finais }); setCartao({ final4: finais[0], sistema: '' }); setLink(null); setForm('cartao');
  };
  const ligarCartao = async () => {
    if (!cartoes) return;
    const sis = contasSistema.find((c) => c.id === cartao.sistema);
    setOcupado(true);
    const r = await borda({ acao: 'ligar_cartao', permitida_id: cartoes.permitidaId, final4: cartao.final4, conta_bancaria_id: cartao.sistema,
      rotulo: `cartão final ${cartao.final4} → ${sis?.nome ?? ''}`.slice(0, 80) });
    setOcupado(false); setAviso({ ok: r.ok, frase: r.frase });
    if (r.ok) { setForm(null); setCartoes(null); void ler(); }
  };
  const verEstado = async (id: string) => {
    setOcupado(true);
    const r = await borda({ acao: 'estado', permitida_id: id });
    setOcupado(false); setAviso({ ok: r.ok, frase: r.frase });
    const l = typeof r.corpo.link === 'string' ? r.corpo.link : null;
    if (l) setLinkDaConta((x) => ({ ...x, [id]: l }));
    if (r.ok) void ler();
  };

  const podeChave = !!pagador && chave.id.trim().length > 0 && chave.segredo.trim().length > 0;
  const motivoChave = !pagador ? 'Cadastre primeiro o pagador.' : !podeChave ? 'Cole o Client ID e o Client Secret.' : undefined;
  const podeConta = !!pagador?.operational_cadastrada_em && /^\d{3}$/.test(conta.banco) && conta.agencia.trim() !== '' && conta.conta.trim() !== '' && conta.sistema !== '';
  const motivoConta = !pagador ? 'Cadastre primeiro o pagador.' : !pagador.operational_cadastrada_em ? 'Cadastre primeiro a chave da TecnoSpeed.' : !podeConta ? 'Preencha banco (3 dígitos), agência, conta e a conta do sistema.' : undefined;

  return (
    <div className="flex flex-col gap-1.5 text-[10px]" data-testid="tecnospeed-do-cliente">
      {/* 1 · o pagador */}
      <section className="flex h-[52px] flex-none flex-col justify-center gap-0.5 rounded-md border px-2" data-testid="tecnospeed-pagador">
        <div className="text-[9.5px] font-semibold text-primary">1 · Pagador na TecnoSpeed</div>
        <div className="flex h-[24px] items-center gap-2">
          <span className="min-w-0 flex-1 truncate" title={pagador ? `${pagador.nome} · ${pagador.documento}` : undefined} data-testid="tecnospeed-pagador-frase">
            {pagadores === null ? 'Lendo…' : pagador ? `${pagador.nome} · ${pagador.documento} · ${ROTULO_DO_AMBIENTE[pagador.ambiente]} · cadastrado em ${dataCurta(pagador.cadastradoEm)}` : 'Este cliente ainda não está cadastrado na TecnoSpeed.'}
          </span>
          {pagadores !== null && !pagador && <Button size="sm" className={BTN} disabled={ocupado} onClick={() => { setForm('pagador'); setPreviaPag(null); setAviso(null); }} data-testid="tecnospeed-cadastrar-pagador">Cadastrar…</Button>}
        </div>
      </section>

      {/* 2 · a chave (D1–D3) */}
      <section className="flex h-[52px] flex-none flex-col justify-center gap-0.5 rounded-md border px-2" data-testid="tecnospeed-chave">
        <div className="text-[9.5px] font-semibold text-primary">2 · Chave da TecnoSpeed (operational do cliente)</div>
        <div className="flex h-[24px] items-center gap-2">
          <span className="min-w-0 flex-1 truncate" data-testid="tecnospeed-chave-frase" title="A chave fica só no cofre da AWS: ninguém a vê de novo. Trocar = colar a nova.">{fraseDaChave(pagador)}</span>
          <Button size="sm" variant="outline" className={BTN} disabled={ocupado || !pagador} title={pagador ? undefined : 'Cadastre primeiro o pagador.'}
            onClick={() => { setForm('chave'); setAviso(null); }} data-testid="tecnospeed-trocar-chave">{pagador?.operational_cadastrada_em ? 'Trocar' : 'Cadastrar'}</Button>
        </div>
      </section>

      {/* 3 · OF-TERMO-01: o termo de autorização (sem ele assinado, a borda recusa o "Criar e gerar link") */}
      <TermoDoOpenFinance clienteId={clienteId} pagadorId={pagador?.id ?? null} onMudou={() => void ler()} />

      {/* 4 · as contas */}
      <section className="flex h-[130px] flex-none flex-col gap-1 rounded-md border px-2 py-1" data-testid="tecnospeed-contas">
        <div className="flex h-[22px] items-center gap-2">
          <span className="flex-1 text-[9.5px] font-semibold text-primary">4 · Contas na TecnoSpeed</span>
          <Button size="sm" variant="outline" className={BTN} disabled={ocupado || !pagador?.operational_cadastrada_em} title={motivoConta && !pagador?.operational_cadastrada_em ? motivoConta : undefined}
            onClick={() => { setForm('conta'); setLink(null); setAviso(null); }} data-testid="tecnospeed-nova-conta">+ Nova conta</Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto rounded border">
          <table className="w-full table-fixed border-collapse">
            {/* F5b régua (Chat 07:22): a Conta fica com a sobra (Estado/Desde/ações no justo, medidos a 1168) */}
            <colgroup><col /><col style={{ width: 108 }} /><col style={{ width: 62 }} /><col style={{ width: 112 }} /></colgroup>
            <thead className="sticky top-0 bg-primary"><tr className="h-[22px] text-left text-[9.5px] font-medium text-primary-foreground">
              <th className="px-1">Conta</th><th className="px-1">Estado no banco</th><th className="px-1">Desde</th><th /></tr></thead>
            <tbody>
              {contas.length === 0 ? <tr className="h-[24px]"><td colSpan={4} className="px-1 text-muted-foreground" data-testid="tecnospeed-sem-conta">Nenhuma conta na TecnoSpeed ainda.</td></tr>
                : contas.map((c) => (
                  <tr key={c.id} className="h-[24px] border-b" data-testid="tecnospeed-conta">
                    <td className="truncate px-1" title={c.rotulo}>{c.rotulo}</td>
                    <td className={`whitespace-nowrap px-1 ${rotuloDoEstado(c.estado).cor}`} data-testid="tecnospeed-estado-celula"
                      title={c.consultadoEm ? `consultado na TecnoSpeed ${new Date(c.consultadoEm).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '')}` : undefined}>● {rotuloDoEstado(c.estado).rotulo}</td>
                    <td className="px-1 text-[9px] tabular-nums text-muted-foreground">{dataCurta(c.desde)}</td>
                    <td className="whitespace-nowrap px-1 text-right">{c.tipo === 'BANK' && <>
                      {linkDaConta[c.id] ? <Button size="sm" variant="ghost" className={BTN_LINHA} title="O link desta conta (vale uma vez): copie e envie ao titular"
                        onClick={() => { void navigator.clipboard?.writeText(linkDaConta[c.id]); setAviso({ ok: true, frase: 'Link copiado. Envie ao titular agora (ele não fica guardado).' }); }}
                        data-testid="tecnospeed-copiar-link-linha">Copiar link</Button>
                        : <Button size="sm" variant="ghost" className={BTN_LINHA} disabled={ocupado} onClick={() => void verEstado(c.id)} data-testid="tecnospeed-ver-estado">Ver estado</Button>}
                      <Button size="sm" variant="ghost" className={BTN_LINHA} disabled={ocupado} title="Os cartões que a autorização desta conta liberou (demoram um pouco mais que o extrato)"
                        onClick={() => void verCartoes(c.id)} data-testid="tecnospeed-cartoes">Cartões</Button></>}</td>
                  </tr>))}
            </tbody>
          </table>
        </div>
      </section>

      {/* o lugar FIXO do formulário aberto, do link e do aviso (60px; nada abaixo se desloca) — OF-TERMO-01: era 70, o termo levou os 10 */}
      <section className="flex h-[60px] flex-none flex-col justify-center gap-1 rounded-md border border-dashed px-2" data-testid="tecnospeed-acao">
        {link ? (
          <div className="flex items-center gap-2" data-testid="tecnospeed-link">
            <span className="min-w-0 flex-1"><span className="block">Link para o titular autorizar — vale <b>uma vez</b>; o banco leva de 6 a 24 h para ativar depois.</span>
              <span className="block truncate text-[9px] tabular-nums text-muted-foreground" title={link}>{link}</span></span>
            <Button size="sm" className={BTN} onClick={() => { void navigator.clipboard?.writeText(link); setAviso({ ok: true, frase: 'Link copiado. Ele não fica guardado: envie agora.' }); }} data-testid="tecnospeed-copiar-link">Copiar link</Button>
            <Button size="sm" variant="ghost" className={BTN} onClick={() => setLink(null)}>Fechar</Button>
          </div>
        ) : form === 'cartao' && cartoes ? (
          <div className="flex flex-col gap-0.5"><div className="flex items-center gap-1.5" data-testid="tecnospeed-form-cartao">
            <span className="flex-none text-muted-foreground">Cartão</span>
            <div className="w-[96px]"><SearchableSelect value={cartao.final4} semTodos allValue="" allLabel="Cartão" onValueChange={(v) => setCartao((x) => ({ ...x, final4: v }))}
              options={cartoes.finais.map((f) => ({ value: f, label: `final ${f}` }))} placeholder="Cartão" className="h-[22px] text-[10px]" /></div>
            <span className="flex-none text-muted-foreground">entra em</span>
            <ContaDoSistema contas={contasSistema} valor={cartao.sistema} onMudar={(id) => setCartao((x) => ({ ...x, sistema: id }))} />
            <Button size="sm" className={BTN} disabled={ocupado || !cartao.final4 || !cartao.sistema} title={!cartao.sistema ? 'Escolha o cartão do sistema que recebe a fatura.' : undefined}
              onClick={() => void ligarCartao()} data-testid="tecnospeed-ligar-cartao">{ocupado && <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden data-testid="tecnospeed-carregando" />}Ligar cartão</Button>
            <Button size="sm" variant="ghost" className={BTN} onClick={() => { setForm(null); setCartoes(null); }}>Cancelar</Button>
          </div><FraseDoFormulario aviso={aviso} /></div>
        ) : form === 'chave' ? (
          <div className="flex flex-col gap-0.5"><div className="flex items-center gap-1.5" data-testid="tecnospeed-form-chave">
            {/* F5b (06:25) + BUG 09:48 (o Chrome preencheu com o login do usuário): rótulos VISÍVEIS; nada com cara de login (nome/id sem
                email/user/password); o Secret mascarado com autocomplete "new-password" (o Chrome não preenche a senha salva); sem gerenciador */}
            <label htmlFor="tecnospeed-cid" className="flex-none text-[9.5px] text-muted-foreground">Client ID</label>
            <Input id="tecnospeed-cid" name="tecnospeed-aplicacao-id" className={`${CAMPO} w-[150px]`} placeholder="do Portal" autoComplete="off" spellCheck={false}
              data-1p-ignore data-lpignore="true" data-form-type="other" value={chave.id} onChange={(e) => setChave((x) => ({ ...x, id: e.target.value }))} data-testid="tecnospeed-client-id" />
            <label htmlFor="tecnospeed-csec" className="flex-none text-[9.5px] text-muted-foreground">Client Secret</label>
            <Input id="tecnospeed-csec" name="tecnospeed-aplicacao-chave" className={`${CAMPO} w-[150px]`} placeholder="do Portal" type="password" autoComplete="new-password" spellCheck={false}
              data-1p-ignore data-lpignore="true" data-form-type="other" value={chave.segredo} onChange={(e) => setChave((x) => ({ ...x, segredo: e.target.value }))} data-testid="tecnospeed-client-secret" />
            <Button size="sm" className={BTN} disabled={ocupado || !podeChave} title={motivoChave} onClick={() => void gravarChave()} data-testid="tecnospeed-gravar-chave">{ocupado && <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden data-testid="tecnospeed-carregando" />}Gravar no cofre</Button>
            <Button size="sm" variant="ghost" className={BTN} onClick={() => { setForm(null); setChave({ id: '', segredo: '' }); }}>Cancelar</Button>
          </div><FraseDoFormulario aviso={aviso} /></div>
        ) : form === 'pagador' ? (
          <div className="flex flex-col gap-1" data-testid="tecnospeed-form-pagador">
            <div className="flex gap-1">
              <Input className={`${CAMPO} w-[180px]`} placeholder="Nome do titular" value={pag.nome} onChange={(e) => setPag((x) => ({ ...x, nome: e.target.value }))} />
              <Input className={`${CAMPO} w-[120px]`} placeholder="CPF ou CNPJ" value={pag.documento} onChange={(e) => setPag((x) => ({ ...x, documento: e.target.value }))} />
              <Input className={`${CAMPO} flex-1`} placeholder="Rua" value={pag.rua} onChange={(e) => setPag((x) => ({ ...x, rua: e.target.value }))} />
              <Input className={`${CAMPO} w-[50px]`} placeholder="Nº" value={pag.numero} onChange={(e) => setPag((x) => ({ ...x, numero: e.target.value }))} />
            </div>
            <div className="flex items-center gap-1">
              <Input className={`${CAMPO} w-[110px]`} placeholder="Bairro" value={pag.bairro} onChange={(e) => setPag((x) => ({ ...x, bairro: e.target.value }))} />
              <Input className={`${CAMPO} w-[110px]`} placeholder="Cidade" value={pag.cidade} onChange={(e) => setPag((x) => ({ ...x, cidade: e.target.value }))} />
              <Input className={`${CAMPO} w-[36px]`} placeholder="UF" value={pag.uf} onChange={(e) => setPag((x) => ({ ...x, uf: e.target.value }))} />
              <Input className={`${CAMPO} w-[80px]`} placeholder="CEP" value={pag.cep} onChange={(e) => setPag((x) => ({ ...x, cep: e.target.value }))} />
              <span className={`min-w-0 flex-1 truncate ${!previaPag && aviso && !aviso.ok ? 'text-rose-700' : 'text-muted-foreground'}`} title={previaPag ?? aviso?.frase ?? undefined} data-testid="tecnospeed-previa-pagador">{previaPag ?? (aviso && !aviso.ok ? aviso.frase : '')}</span>
              {previaPag ? <Button size="sm" className={BTN} disabled={ocupado} onClick={() => void cadastrarPagador()} data-testid="tecnospeed-confirmar-pagador">Cadastrar na TecnoSpeed</Button>
                : <Button size="sm" variant="outline" className={BTN} disabled={ocupado} onClick={() => void conferirPagador()} data-testid="tecnospeed-conferir-pagador">Conferir</Button>}
              <Button size="sm" variant="ghost" className={BTN} onClick={() => { setForm(null); setPreviaPag(null); }}>Cancelar</Button>
            </div>
          </div>
        ) : form === 'conta' ? (
          <div className="flex flex-col gap-0.5"><div className="flex items-center gap-1" data-testid="tecnospeed-form-conta">
            <Input className={`${CAMPO} w-[50px]`} placeholder="Banco" inputMode="numeric" value={conta.banco} onChange={(e) => setConta((x) => ({ ...x, banco: e.target.value.replace(/\D/g, '').slice(0, 3) }))} data-testid="tecnospeed-banco" />
            <Input className={`${CAMPO} w-[64px]`} placeholder="Agência" value={conta.agencia} onChange={(e) => setConta((x) => ({ ...x, agencia: e.target.value }))} data-testid="tecnospeed-agencia" />
            <Input className={`${CAMPO} w-[90px]`} placeholder="Conta" value={conta.conta} onChange={(e) => setConta((x) => ({ ...x, conta: e.target.value }))} data-testid="tecnospeed-conta-numero" />
            <ContaDoSistema contas={contasSistema} valor={conta.sistema} onMudar={(id) => setConta((x) => ({ ...x, sistema: id }))} />
            <Button size="sm" className={BTN} disabled={ocupado || !podeConta} title={motivoConta} onClick={() => void criarConta()} data-testid="tecnospeed-criar-conta">{ocupado && <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden data-testid="tecnospeed-carregando" />}Criar e gerar link</Button>
            <Button size="sm" variant="ghost" className={BTN} onClick={() => setForm(null)}>Cancelar</Button>
          </div><FraseDoFormulario aviso={aviso} /></div>
        ) : (
          <p className={`truncate ${aviso ? (aviso.ok ? 'text-emerald-700' : 'text-rose-700') : 'text-muted-foreground'}`} title={aviso?.frase} data-testid="tecnospeed-aviso">
            {aviso?.frase ?? 'O extrato das contas ativas se busca pela Conciliação (4 por dia, a cada 6 h).'}</p>
        )}
      </section>
    </div>
  );
}

/** a conta do sistema que recebe o extrato (a lista do cliente, ativa, corrente ou cartão) — o seletor com busca da casa */
function ContaDoSistema({ contas, valor, onMudar }: { contas: Array<{ id: string; nome: string }>; valor: string; onMudar: (id: string) => void }) {
  return (
    <div className="w-[180px]" data-testid="tecnospeed-conta-sistema">
      {/* sem a opção "Todos": a conta do sistema é UMA (o "Todos" passava no Criar e chegava à borda como conta inválida — print 04/12) */}
      <SearchableSelect value={valor} onValueChange={onMudar} semTodos allValue="" allLabel="Conta do sistema" options={contas.map((c) => ({ value: c.id, label: c.nome }))} placeholder="Conta do sistema" className="h-[22px] text-[10px]" />
    </div>
  );
}

/** BUG 10:48: a resposta da borda DENTRO do formulário aberto (a recusa nunca some calada); 12px reservados, nada se desloca */
function FraseDoFormulario({ aviso }: { aviso: { ok: boolean; frase: string } | null }) {
  return <p className={`h-[12px] truncate text-[9px] leading-[12px] ${aviso ? (aviso.ok ? 'text-emerald-700' : 'text-rose-700') : ''}`} title={aviso?.frase}
    data-testid="tecnospeed-frase-form">{aviso?.frase ?? ''}</p>;
}
