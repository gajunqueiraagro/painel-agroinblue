/**
 * OF-TELA-ORDEM-01 (mock v1 aprovado, Gabriel 05/12 06:55) — o CORPO do modal único "Bancos conectados · TecnoSpeed" (sem a Pluggy:
 * OF-PLUGGY-SAIR-01). No TOPO o TITULAR (produtor do cliente, com busca): tudo abaixo é dele. Os 5 passos NA ORDEM REAL, um abaixo do outro,
 * cada um com o estado (feito ✓ / a fazer / bloqueado com o porquê — `estadoDosPassos`); o passo atual abre, os outros ficam numa linha:
 *   1 Contas do titular (tabela: ☐ · Conta · Banco · Agência · Conta · Fazenda; só as dele)
 *   2 Termo (Gerar link · Copiar · WhatsApp · Assinar aqui · e-mail desligado; histórico Preparado · Canal · Situação · Contas · PDF)
 *   3 Cadastro na TecnoSpeed (a FICHA do cadastro, só leitura; falta = "Falta no cadastro: …"; UM clique; nenhum campo em branco)
 *   4 Chave (campos mascarados, só depois do 3)   5 Contas no banco (cria a conta pelo CADASTRO + o link do banco; atualiza sozinho a cada 60 s)
 * O rodapé PRESO tem a ação do passo aberto. Quem grava: o banco (RPCs do termo/ligar) e as bordas `openfinance-tecnospeed` e `of-termo`.
 * Régua da casa: texto 10 · cabeçalho 9,5 · linha 24 · controles 22/24.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFazenda } from '@/contexts/FazendaContext';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { TextoDoTermo } from './TextoDoTermo';
import { bordaDoTermo } from '@/lib/openfinance/bordaDoTermo';
import { FRASE_RESTOS_DO_MODELO, preencherTermo, restosDoModelo, type ContaDoTermo } from '../../../supabase/functions/_shared/of/termo';
import { caminhoDoTermo, FRASE_EMAIL_EM_CONFIGURACAO, situacaoDoTermo, ROTULO_DO_CANAL } from '@/lib/openfinance/termoTela';
import { chaveDoDocumento, mascararAoDigitar } from '@/lib/fornecedores/documentoFiscal';
import { fraseDoCpf } from '@/pages/TermoOpenFinancePage';
import { cifrarPar } from '../../../supabase/functions/_shared/of/envelopeChave';
import { autopreenchidoPeloNavegador, recusaDaChave } from '@/lib/openfinance/tecnospeedTela';
import {
  contaComDigito, contaDaLinha, doTitular, plural, contaParaTecnoSpeed, contasDoTitular, contasNoBanco, ehPJ, estadoDosPassos, faltasDoCadastro, nomeDoBanco,
  pagadorDaLinha, pagadorDoTitular, passoAberto, pedidoDoPagador, permitidaDaLinha, ROTULO_NO_BANCO, termoDaLinhaDoTitular, termosDoTitular, titularDaLinha,
  type BancoDaReferencia, type ContaDoTitular, type LinhaNoBanco, type Passo, type PagadorDoOF, type PermitidaDoOF, type SituacaoDoPagador, type TermoDoTitular, type TitularDoOF,
} from '@/lib/openfinance/passosDoOpenFinance';
import { cn } from '@/lib/utils';

const BTN = 'h-[22px] px-2 text-[10px]';
const BTN_LINHA = 'h-[20px] px-1.5 text-[10px]';
const BTN_PRIM = 'h-[24px] px-3 text-[10px] font-semibold';
const TH = 'h-[22px] truncate px-1 text-left text-[9.5px] font-medium text-primary-foreground';
const TD = 'h-[24px] truncate px-1 text-[10px]';
const TD_NUM = 'h-[24px] whitespace-nowrap px-1 text-right text-[10px] tabular-nums';
const TD_DATA = 'h-[24px] whitespace-nowrap px-1 text-[9px] tabular-nums text-muted-foreground';
const MS_ATUALIZAR = 60_000;
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const mascarado = (doc: string) => (doc.length === 11 ? `***.${doc.slice(3, 6)}.${doc.slice(6, 9)}-**` : doc.length === 14 ? `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8, 12)}-${doc.slice(12)}` : doc);
const rotuloDoDoc = (doc: string) => `${doc.length === 14 ? 'CNPJ' : 'CPF'} ${mascarado(doc)}`;
type Aviso = { ok: boolean; frase: string } | null;
type Resposta = { ok: boolean; frase: string; corpo: Record<string, unknown> };

/** a borda da TecnoSpeed (só o admin): a recusa vem com status ≠ 2xx e a frase no corpo (`error.context`) — a mesma leitura de antes */
async function borda(corpo: Record<string, unknown>): Promise<Resposta> {
  try {
    const { data, error } = await supabase.functions.invoke('openfinance-tecnospeed', { body: corpo });
    const c: Record<string, unknown> = data && typeof data === 'object' ? data : {};
    if (error) {
      let frase = 'Não consegui falar com a borda do Open Finance agora.';
      try { const ctx = Reflect.get(error, 'context'); if (ctx && typeof ctx.json === 'function') { const j = await ctx.json(); if (j && typeof j.frase === 'string') frase = j.frase; } } catch { /* sem corpo */ }
      return { ok: false, frase, corpo: {} };
    }
    return { ok: c.ok === true, frase: typeof c.frase === 'string' ? c.frase : '', corpo: c };
  } catch { return { ok: false, frase: 'Não consegui falar com a borda do Open Finance agora.', corpo: {} }; }
}
const lista = <T,>(dados: unknown, daLinha: (r: Record<string, unknown>) => T | null): T[] =>
  (Array.isArray(dados) ? dados : []).flatMap((r: unknown) => { const x = r && typeof r === 'object' ? daLinha({ ...r }) : null; return x ? [x] : []; });

export function PassosDoOpenFinance({ clienteId, contaInicial = null, onMudou }: { clienteId: string; contaInicial?: string | null; onMudou?: () => void }) {
  const { fazendas } = useFazenda();
  const [titulares, setTitulares] = useState<TitularDoOF[] | null>(null);
  const [contas, setContas] = useState<ContaDoTitular[]>([]);
  const [termos, setTermos] = useState<TermoDoTitular[]>([]);
  const [pagadores, setPagadores] = useState<PagadorDoOF[]>([]);
  const [permitidas, setPermitidas] = useState<PermitidaDoOF[]>([]);
  const [bancos, setBancos] = useState<BancoDaReferencia[]>([]);
  const [titularId, setTitularId] = useState<string | null>(null);
  const [marcadas, setMarcadas] = useState<string[] | null>(null);
  const [aberto, setAberto] = useState<Passo['n'] | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ocupado, setOcupado] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [linkDaConta, setLinkDaConta] = useState<Record<string, string>>({});
  const [chave, setChave] = useState({ id: '', segredo: '' });
  const [presencial, setPresencial] = useState<{ id: string; texto: string; assinante: string; pj: boolean } | null>(null);
  const [cartoes, setCartoes] = useState<{ permitidaId: string; finais: string[] } | null>(null);
  const [cartao, setCartao] = useState({ final4: '', sistema: '' });
  const [agora, setAgora] = useState(() => Date.now());

  const ler = useCallback(async () => {
    const [t, c, a, g, p, b] = await Promise.all([
      (supabase as any).from('fiscal_titulares').select('id, nome, documento, endereco, numero, bairro, municipio, uf, cep, cod_municipio_ibge, rep_nome, rep_cpf, rep_cargo, ativo').eq('cliente_id', clienteId).order('nome'),
      (supabase as any).from('financeiro_contas_bancarias').select('id, nome_conta, nome_exibicao, tipo_conta, banco, agencia, numero_conta, conta_digito, titular_documento, fazenda_id').eq('cliente_id', clienteId).eq('ativa', true),
      (supabase as any).from('openfinance_termo_assinaturas').select('id, titular_id, canal, criado_em, expira_em, aberto_em, aberturas, assinado_em, nome_confere, substituido_em, contas, pdf_path')
        .eq('cliente_id', clienteId).order('criado_em', { ascending: false }).limit(40),
      (supabase as any).from('openfinance_pagadores').select('id, titular_id, ambiente, nome, documento_tipo, documento_final4, payer_cadastrado_em, operational_cadastrada_em')
        .eq('cliente_id', clienteId).eq('ativo', true),
      (supabase as any).from('openfinance_contas_permitidas').select('id, conta_bancaria_id, status_of, status_em, tipo')
        .eq('cliente_id', clienteId).eq('provedor', 'tecnospeed').eq('ativo', true),
      (supabase as any).from('bancos_referencia').select('codigo_banco, nome_banco, nome_curto').eq('ativo', true),
    ]);
    setTitulares(lista(t.data, titularDaLinha));
    setContas(lista(c.data, contaDaLinha));
    setTermos(lista(a.data, termoDaLinhaDoTitular));
    setPagadores(lista(g.data, pagadorDaLinha));
    setPermitidas(lista(p.data, permitidaDaLinha));
    setBancos(Array.isArray(b.data) ? b.data.filter((x: unknown) => x && typeof x === 'object' && typeof Reflect.get(x, 'codigo_banco') === 'string')
      .map((x: object) => ({ codigo_banco: String(Reflect.get(x, 'codigo_banco')), nome_curto: String(Reflect.get(x, 'nome_curto') ?? ''), nome_banco: String(Reflect.get(x, 'nome_banco') ?? '') || null })) : []);
    setAgora(Date.now());
  }, [clienteId]);
  useEffect(() => { void ler(); }, [ler]);

  /* o titular que abre: o da conta da linha ("Conectar"), senão o pagador ligado, senão o 1º com conta, senão o 1º */
  useEffect(() => {
    if (titularId || !titulares || titulares.length === 0) return;
    const daConta = contas.find(c => c.id === contaInicial)?.titularDocumento;
    const escolhido = (daConta && titulares.find(t => t.documento.toUpperCase() === daConta))
      || titulares.find(t => pagadores.some(g => g.titularId === t.id))
      || titulares.find(t => contas.some(c => c.titularDocumento === t.documento.toUpperCase())) || titulares[0];
    setTitularId(escolhido.id);
  }, [titulares, contas, pagadores, contaInicial, titularId]);

  const titular = titulares?.find(t => t.id === titularId) ?? null;
  const { dele, deOutros } = useMemo(() => contasDoTitular(contas, titular), [contas, titular]);
  const tt = useMemo(() => termosDoTitular(termos, titularId, agora), [termos, titularId, agora]);
  const sitPagador = useMemo<SituacaoDoPagador>(() => (titular ? pagadorDoTitular(titular, pagadores, titulares ?? []) : { tipo: 'nenhum' }), [titular, pagadores, titulares]);
  const faltas = useMemo(() => (titular ? faltasDoCadastro(titular) : []), [titular]);
  const linhas = useMemo(() => contasNoBanco(contas, tt.liberadas, permitidas), [contas, tt.liberadas, permitidas]);
  /* as marcadas: a da linha do "Conectar", senão todas as dele (nada marcado sozinho fora do titular) */
  const marcadasAgora = useMemo(() => (marcadas ?? (contaInicial && dele.some(c => c.id === contaInicial) ? [contaInicial] : dele.map(c => c.id))).filter(id => dele.some(c => c.id === id)),
    [marcadas, dele, contaInicial]);
  const passos = estadoDosPassos({ titular, nDele: dele.length, nMarcadas: marcadasAgora.length, assinado: tt.assinado, aberto: tt.aberto, pagador: sitPagador, faltas, linhas });
  const abertoAgora = aberto ?? passoAberto(passos);
  const pagador = sitPagador.tipo === 'deste' ? sitPagador.pagador : null;
  const ambiente = pagadores[0]?.ambiente ?? null;

  /* o passo 4 nunca guarda o par: saiu do passo = os campos se limpam */
  useEffect(() => { if (abertoAgora !== 4) setChave({ id: '', segredo: '' }); }, [abertoAgora]);

  /* passo 5: o estado se ATUALIZA SOZINHO a cada 60 s enquanto o modal está aberto (as que aguardam o titular, no máximo 5 por volta) */
  const aguardando = linhas.filter(l => l.estado === 'aguardando' && l.permitida).map(l => l.permitida?.id ?? '').filter(Boolean).slice(0, 5).join(',');
  useEffect(() => {
    if (!aguardando) return;
    const id = window.setInterval(() => {
      void (async () => { for (const p of aguardando.split(',')) await borda({ acao: 'estado', permitida_id: p }); await ler(); })();
    }, MS_ATUALIZAR);
    return () => window.clearInterval(id);
  }, [aguardando, ler]);

  const escolherTitular = (id: string) => { setTitularId(id || null); setMarcadas(null); setAberto(null); setLink(null); setAviso(null); };
  const mudou = () => { void ler(); onMudou?.(); };

  /* ─── passo 2 · o termo (o banco grava o pedido do CLIENTE + TITULAR; o token volta UMA vez) ─── */
  const preparar = async (canal: 'presencial' | 'link') => {
    if (!titularId) return null;
    setOcupado(true); setLink(null);
    const { data, error } = await (supabase as any).rpc('fn_of_termo_preparar_titular', { p_cliente: clienteId, p_titular: titularId, p_contas: marcadasAgora, p_canal: canal, p_simular: false });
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
    setAviso({ ok: true, frase: 'Link do termo gerado: copie e envie ao titular pelo WhatsApp (vale 7 dias, uma vez; o link não fica guardado).' });
  };
  const copiarLink = () => { if (!link) return; void navigator.clipboard?.writeText(link); setAviso({ ok: true, frase: 'Link do termo copiado: envie ao titular pelo WhatsApp.' }); };
  const whatsapp = () => { if (link) window.open(`https://wa.me/?text=${encodeURIComponent(`Termo de autorização do Open Finance (AGROinBLUE): ${link}`)}`, '_blank', 'noopener'); };
  const assinarAqui = async () => {
    if (!titular) return;
    const r = await preparar('presencial');
    const id = typeof r?.id === 'string' ? r.id : null;
    if (!id) return;
    /* o texto da VERSÃO com que o termo nasceu (não a última que existir) */
    const a = await (supabase as any).from('openfinance_termo_assinaturas').select('contas, representado, versao').eq('id', id).maybeSingle();
    const v = await (supabase as any).from('openfinance_termo_tecnospeed_versoes').select('texto').eq('versao', a.data?.versao ?? 0).maybeSingle();
    const pj = !!a.data?.representado;
    const contasDoTermo: ContaDoTermo[] = Array.isArray(a.data?.contas) ? a.data.contas : [];
    const assinante = pj ? titular.repNome ?? '—' : titular.nome;
    const endereco = [titular.rua, titular.numero, titular.bairro].filter(Boolean).join(', ') + (titular.municipio ? ` · ${titular.municipio}/${titular.uf ?? ''}` : '');
    const texto = preencherTermo(typeof v.data?.texto === 'string' ? v.data.texto : '', { titular_nome: titular.nome, titular_documento_mascarado: mascarado(titular.documento),
      titular_endereco: endereco, representado: a.data?.representado ?? null, assinante_nome: assinante, contas: contasDoTermo,
      representante_cpf_mascarado: pj && titular.repCpf ? mascarado(titular.repCpf.replace(/\D/g, '')) : null, bancos });
    /* OF-TERMO-V3 — a TRAVA: resto de modelo no texto preenchido = não abre para assinar */
    if (restosDoModelo(texto).length) { setAviso({ ok: false, frase: FRASE_RESTOS_DO_MODELO }); return; }
    setPresencial({ id, texto, assinante, pj });
  };
  const baixar = async (id: string) => {
    setOcupado(true);
    let r = await bordaDoTermo({ acao: 'baixar', id });
    if (!r.ok) { const g = await bordaDoTermo({ acao: 'pdf', id }); if (g.ok) r = await bordaDoTermo({ acao: 'baixar', id }); }
    setOcupado(false);
    if (r.ok && typeof r.corpo.url === 'string') window.open(r.corpo.url, '_blank', 'noopener'); else setAviso({ ok: false, frase: r.frase || 'Não consegui abrir o PDF.' });
  };

  /* ─── passo 3 · o pagador pelo CADASTRO (um clique; depois liga ao titular) ─── */
  const ligarPagador = async (pagadorId: string) => {
    if (!titularId) return false;
    const { data, error } = await (supabase as any).rpc('fn_of_pagador_ligar_titular', { p_pagador: pagadorId, p_titular: titularId, p_simular: false });
    if (error) { setAviso({ ok: false, frase: error.code === '22023' || error.code === '42501' ? error.message : 'Não consegui ligar o pagador agora.' }); return false; }
    setAviso({ ok: true, frase: typeof data?.frase === 'string' ? data.frase : 'Pagador ligado a este titular.' });
    return true;
  };
  const cadastrarPagador = async () => {
    if (!titular) return;
    if (sitPagador.tipo === 'ligar') { setOcupado(true); await ligarPagador(sitPagador.pagador.id); setOcupado(false); mudou(); return; }
    const pedido = pedidoDoPagador(titular);
    if (!pedido) { setAviso({ ok: false, frase: `Falta no cadastro: ${faltas.join(', ')}.` }); return; }
    setOcupado(true);
    const r = await borda({ acao: 'pagador', cliente_id: clienteId, ...pedido });
    if (!r.ok) { setOcupado(false); setAviso({ ok: false, frase: r.frase || 'A TecnoSpeed não respondeu: tente de novo.' }); return; }
    const novo = await (supabase as any).from('openfinance_pagadores').select('id').eq('cliente_id', clienteId).eq('ativo', true).limit(1).maybeSingle();
    const id = typeof novo.data?.id === 'string' ? novo.data.id : null;
    const ligou = id ? await ligarPagador(id) : false;
    setOcupado(false);
    if (ligou) setAviso({ ok: true, frase: r.frase || 'Pagador cadastrado na TecnoSpeed com os dados do cadastro.' });
    mudou();
  };

  /* ─── passo 4 · a chave (o par sai CIFRADO; os campos se limpam já no envio) ─── */
  const gravarChave = async () => {
    const par = { client_id: chave.id.trim(), client_secret: chave.segredo.trim() };
    const autopreenchido = ['tecnospeed-client-id', 'tecnospeed-client-secret'].some((id) => autopreenchidoPeloNavegador(document.querySelector(`[data-testid="${id}"]`)));
    let emailDoLogin: string | null = null;
    try { const u = await supabase.auth.getUser(); emailDoLogin = u.data.user?.email ?? null; } catch { /* sem sessão legível: segue a regra do formato */ }
    setChave({ id: '', segredo: '' });
    const recusa = recusaDaChave({ clientId: par.client_id, clientSecret: par.client_secret, emailDoLogin, autopreenchido });
    if (recusa) { setAviso({ ok: false, frase: recusa }); return; }
    setOcupado(true);
    try {
      const pub = await borda({ acao: 'chave_publica' });
      const publica = typeof pub.corpo.publica === 'string' ? pub.corpo.publica : null;
      if (!pub.ok || !publica) { setAviso({ ok: false, frase: pub.frase || 'Não consegui a chave de envio da Lambda.' }); return; }
      const envelope = await cifrarPar(publica, par);
      const r = await borda({ acao: 'chave', cliente_id: clienteId, envelope });
      setAviso({ ok: r.ok, frase: r.frase });
      if (r.ok) mudou();
    } catch { setAviso({ ok: false, frase: 'Não consegui cifrar a chave neste navegador. Nada foi enviado.' }); } finally { setOcupado(false); }
  };

  /* ─── passo 5 · a conta pelo CADASTRO + o link do banco (uma vez, só na tela) ─── */
  const criarConta = async (l: LinhaNoBanco): Promise<boolean> => {
    const f = contaParaTecnoSpeed(l.conta, bancos);
    if ('falta' in f) { setAviso({ ok: false, frase: `${l.conta.nome}: falta ${f.falta}.` }); return false; }
    const r = await borda({ acao: 'conta', cliente_id: clienteId, banco: f.banco, agencia: f.agencia, agencia_digito: f.agenciaDigito, conta: f.conta, conta_digito: f.contaDigito,
      conta_bancaria_id: l.conta.id, rotulo: `${f.banco} · cc final ${f.conta.slice(-4)} → ${l.conta.nome}`.slice(0, 80) });
    setAviso({ ok: r.ok, frase: r.frase || (r.ok ? 'Conta criada: copie o link e envie ao titular.' : 'A borda não respondeu nada: tente de novo.') });
    const lk = typeof r.corpo.link === 'string' ? r.corpo.link : null;
    if (lk) setLinkDaConta(x => ({ ...x, [l.conta.id]: lk }));
    return r.ok;
  };
  const criarUma = async (l: LinhaNoBanco) => { setOcupado(true); await criarConta(l); setOcupado(false); mudou(); };
  const criarFaltantes = async () => {
    setOcupado(true);
    for (const l of linhas.filter(x => x.estado === 'a_criar')) { if (!(await criarConta(l))) break; }
    setOcupado(false); mudou();
  };
  const verEstado = async (l: LinhaNoBanco) => {
    if (!l.permitida) return;
    setOcupado(true);
    const r = await borda({ acao: 'estado', permitida_id: l.permitida.id });
    setOcupado(false); setAviso({ ok: r.ok, frase: r.frase });
    const lk = typeof r.corpo.link === 'string' ? r.corpo.link : null;
    if (lk) setLinkDaConta(x => ({ ...x, [l.conta.id]: lk }));
    if (r.ok) void ler();
  };
  const copiarLinkDaConta = (contaId: string) => { void navigator.clipboard?.writeText(linkDaConta[contaId] ?? ''); setAviso({ ok: true, frase: 'Link do banco copiado. Envie ao titular agora (ele não fica guardado).' }); };
  const verCartoes = async (l: LinhaNoBanco) => {
    if (!l.permitida) return;
    setOcupado(true);
    const r = await borda({ acao: 'cartoes', permitida_id: l.permitida.id });
    setOcupado(false);
    const finais = Array.isArray(r.corpo.cartoes) ? r.corpo.cartoes.filter((x): x is string => typeof x === 'string') : [];
    if (!r.ok || finais.length === 0) { setAviso({ ok: r.ok, frase: r.frase }); return; }
    setCartoes({ permitidaId: l.permitida.id, finais }); setCartao({ final4: finais[0], sistema: '' });
  };
  const ligarCartao = async () => {
    if (!cartoes) return;
    const sis = cartoesDoSistema.find(c => c.id === cartao.sistema);
    setOcupado(true);
    const r = await borda({ acao: 'ligar_cartao', permitida_id: cartoes.permitidaId, final4: cartao.final4, conta_bancaria_id: cartao.sistema, rotulo: `cartão final ${cartao.final4} → ${sis?.nome ?? ''}`.slice(0, 80) });
    setOcupado(false); setAviso({ ok: r.ok, frase: r.frase });
    if (r.ok) { setCartoes(null); mudou(); }
  };
  const [cartoesDoSistema, setCartoesDoSistema] = useState<Array<{ id: string; nome: string }>>([]);
  useEffect(() => {
    if (!cartoes) return;
    void (supabase as any).from('financeiro_contas_bancarias').select('id, nome_conta, nome_exibicao').eq('cliente_id', clienteId).eq('ativa', true).eq('tipo_conta', 'cartao')
      .then((r: { data: unknown }) => setCartoesDoSistema(lista(r.data, (x) => (typeof x.id === 'string' ? { id: x.id, nome: String(x.nome_exibicao || x.nome_conta || 'Cartão') } : null))));
  }, [cartoes, clienteId]);

  const fazendaNome = (id: string | null) => fazendas.find(f => f.id === id)?.nome ?? '—';
  const resumo = !titular ? (titulares && titulares.length === 0 ? 'Nenhum produtor no cadastro (Cadastros › Produtores).' : '')
    : [ehPJ(titular) ? `Pessoa jurídica${titular.repNome ? ` · assina ${titular.repNome}${titular.repCargo ? ` (${titular.repCargo})` : ''}` : ' · falta o representante legal no cadastro'}` : 'Pessoa física',
      `${plural(dele.length, 'conta', 'contas')} ${doTitular(titular)}`, deOutros ? `${plural(deOutros, 'conta', 'contas')} de outro titular fora` : ''].filter(Boolean).join(' · ');

  /* ─── o rodapé: a ação do passo aberto (a fonte única do disabled, do title e da frase) ─── */
  const passoDoRodape = passos[abertoAgora - 1];
  const naoCriadas = linhas.filter(l => l.estado === 'a_criar').length;
  const acao = ((): { rotulo: string; fazer: () => void; motivo?: string; extra?: { rotulo: string; fazer: () => void } } | null => {
    if (passoDoRodape.estado === 'bloqueado') return null;
    if (abertoAgora === 1) return { rotulo: 'Seguir para o termo', fazer: () => setAberto(2), motivo: marcadasAgora.length ? undefined : 'Marque as contas que entram no termo.' };
    if (abertoAgora === 2) return link ? { rotulo: 'Copiar link', fazer: copiarLink, extra: { rotulo: 'Assinar aqui…', fazer: () => void assinarAqui() } }
      : { rotulo: 'Gerar link do termo', fazer: () => void gerarLink(), motivo: marcadasAgora.length ? undefined : 'Marque as contas no passo 1.', extra: { rotulo: 'Assinar aqui…', fazer: () => void assinarAqui() } };
    if (abertoAgora === 3) return passoDoRodape.estado === 'feito' ? null : sitPagador.tipo === 'ligar' ? { rotulo: 'Ligar a este titular', fazer: () => void cadastrarPagador() }
      : { rotulo: 'Cadastrar na TecnoSpeed', fazer: () => void cadastrarPagador(), motivo: faltas.length ? `Falta no cadastro: ${faltas.join(', ')}.` : undefined };
    if (abertoAgora === 4) return { rotulo: pagador?.chaveEm ? 'Trocar a chave' : 'Gravar no cofre', fazer: () => void gravarChave(),
      motivo: chave.id.trim() && chave.segredo.trim() ? undefined : 'Cole o Client ID e o Client Secret da operational.' };
    return naoCriadas ? { rotulo: `Criar ${naoCriadas === 1 ? 'a que falta' : `as ${naoCriadas} que faltam`}`, fazer: () => void criarFaltantes() }
      : { rotulo: 'Atualizar agora', fazer: () => void ler() };
  })();
  const fraseDoRodape = aviso?.frase ?? (abertoAgora === 5 && aguardando ? `Atualiza sozinho a cada 60 s · última leitura ${new Date(agora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : passoDoRodape.frase);

  return (
    <div className="flex min-h-0 flex-1 flex-col text-[10px]" data-testid="of-passos">
      {/* o TITULAR: tudo abaixo é dele */}
      <div className="grid h-[44px] flex-none grid-cols-[44px_360px_150px_minmax(0,1fr)] items-center gap-2 border-b px-3" data-testid="of-titular">
        <span className="text-[10px] font-semibold text-primary">Titular</span>
        {/* o nome no seletor (cabe inteiro: 360 px para 62 letras a 10 px); o CPF/CNPJ na coluna dele; o resumo quebra em até 2 linhas (nada de "…") */}
        <SearchableSelect value={titularId ?? ''} semTodos allValue="" allLabel="escolha o titular" onValueChange={escolherTitular}
          options={(titulares ?? []).map(t => ({ value: t.id, label: t.nome, sub: rotuloDoDoc(t.documento) }))}
          placeholder={titulares === null ? 'Lendo…' : titulares.length ? 'escolha o titular' : 'nenhum produtor no cadastro'} className="h-[24px] text-[10px]" />
        <span className="whitespace-nowrap tabular-nums text-muted-foreground" data-testid="of-titular-documento">{titular ? rotuloDoDoc(titular.documento) : ''}</span>
        <span className="max-h-[26px] overflow-hidden text-[10px] leading-[13px] text-muted-foreground" data-testid="of-titular-resumo">{resumo}</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overflow-x-hidden bg-slate-50 px-3 py-1.5 dark:bg-background" data-testid="of-corpo">
        {passos.map(p => (
          <section key={p.n} className="flex-none rounded-md border bg-background" data-testid={`of-passo-${p.n}`} data-estado={p.estado}>
            <button type="button" className="grid h-[24px] w-full grid-cols-[20px_minmax(0,220px)_minmax(0,1fr)_auto] items-center gap-2 px-2 text-left"
              onClick={() => setAberto(p.n)} aria-expanded={abertoAgora === p.n} data-testid={`of-passo-${p.n}-cabecalho`}>
              <span className={cn('inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border text-[9.5px]',
                p.estado === 'feito' ? 'border-emerald-700 bg-emerald-700 text-white' : abertoAgora === p.n ? 'border-primary bg-primary text-primary-foreground' : 'border-slate-400 text-muted-foreground')}>
                {p.estado === 'feito' ? '✓' : p.n}</span>
              <span className={cn('truncate text-[10px] font-semibold', p.estado === 'bloqueado' ? 'text-muted-foreground' : 'text-primary')}>{p.n} · {p.titulo}</span>
              <span className={cn('truncate', p.estado === 'feito' ? 'text-emerald-700' : p.estado === 'a_fazer' ? 'text-amber-700' : 'text-muted-foreground')} title={p.frase} data-testid={`of-passo-${p.n}-frase`}>{p.frase}</span>
              <span className={cn('inline-flex h-[18px] items-center whitespace-nowrap rounded-full border px-2 text-[9.5px]',
                p.estado === 'feito' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : p.estado === 'a_fazer' ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-slate-200 bg-slate-50 text-muted-foreground')}>
                {p.estado === 'feito' ? 'feito' : p.estado === 'a_fazer' ? 'a fazer' : 'bloqueado'}</span>
            </button>
            {abertoAgora === p.n && p.estado !== 'bloqueado' && (
              <div className="flex flex-col gap-1.5 pb-2 pl-9 pr-2">
                {p.n === 1 && <ContasDoTitular contas={dele} marcadas={marcadasAgora} onMarcar={setMarcadas} bancos={bancos} fazendaNome={fazendaNome} deOutros={deOutros} />}
                {p.n === 2 && <>
                  <div className="flex min-h-[24px] flex-wrap items-center gap-1.5" data-testid="termo-botoes">
                    <Button size="sm" variant="outline" className={BTN} disabled={ocupado || marcadasAgora.length === 0} title={marcadasAgora.length ? 'O link abre o termo no celular do titular (vale 7 dias, uma vez).' : 'Marque as contas no passo 1.'}
                      onClick={() => void gerarLink()} data-testid="termo-gerar-link">Gerar link do termo</Button>
                    <Button size="sm" variant="outline" className={BTN} disabled={!link} title={link ? undefined : 'Gere o link primeiro (ele aparece uma vez).'} onClick={copiarLink} data-testid="termo-copiar-link">Copiar link</Button>
                    <Button size="sm" variant="outline" className={BTN} disabled={!link} title={link ? 'Abre o WhatsApp com o link pronto para enviar' : 'Gere o link primeiro.'} onClick={whatsapp} data-testid="termo-whatsapp">WhatsApp</Button>
                    <Button size="sm" variant="outline" className={BTN} disabled={ocupado || marcadasAgora.length === 0} title="O titular na frente: ele lê, digita nome e CPF e concorda aqui." onClick={() => void assinarAqui()} data-testid="termo-assinar-aqui">Assinar aqui…</Button>
                    <Button size="sm" variant="outline" className={BTN} disabled title={FRASE_EMAIL_EM_CONFIGURACAO} data-testid="termo-enviar-email">Enviar por e-mail</Button>
                    <span className="text-muted-foreground">E-mail em configuração: por enquanto, link pelo WhatsApp.</span>
                  </div>
                  {link && <p className="truncate text-[9px] tabular-nums text-muted-foreground" title={link} data-testid="termo-link">{link}</p>}
                  <TermosDoTitular termos={tt.lista} agora={agora} ocupado={ocupado} onPdf={(id) => void baixar(id)} />
                </>}
                {p.n === 3 && titular && <FichaDoPagador titular={titular} faltas={faltas} />}
                {p.n === 4 && (
                  <div className="flex flex-col gap-1">
                    <div className="flex h-[24px] items-center gap-2" data-testid="tecnospeed-form-chave">
                      {/* rótulos VISÍVEIS; nada com cara de login; o Secret mascarado com autocomplete "new-password" (o Chrome não preenche a senha salva) */}
                      <label htmlFor="tecnospeed-cid" className="flex-none text-[9.5px] text-muted-foreground">Client ID</label>
                      <Input id="tecnospeed-cid" name="tecnospeed-aplicacao-id" className="h-[24px] w-[200px] px-1.5 text-[10px]" placeholder="do Portal" autoComplete="off" spellCheck={false} type="password"
                        data-1p-ignore data-lpignore="true" data-form-type="other" value={chave.id} onChange={(e) => setChave((x) => ({ ...x, id: e.target.value }))} data-testid="tecnospeed-client-id" />
                      <label htmlFor="tecnospeed-csec" className="ml-2 flex-none text-[9.5px] text-muted-foreground">Client Secret</label>
                      <Input id="tecnospeed-csec" name="tecnospeed-aplicacao-chave" className="h-[24px] w-[200px] px-1.5 text-[10px]" placeholder="do Portal" type="password" autoComplete="new-password" spellCheck={false}
                        data-1p-ignore data-lpignore="true" data-form-type="other" value={chave.segredo} onChange={(e) => setChave((x) => ({ ...x, segredo: e.target.value }))} data-testid="tecnospeed-client-secret" />
                    </div>
                    <p className="text-muted-foreground">{pagador?.chaveEm ? `Já cadastrada em ${dataHora(pagador.chaveEm)}: colar uma nova troca a chave. ` : ''}A chave é cifrada aqui antes de sair; o sistema só mostra "cadastrada em".</p>
                  </div>
                )}
                {p.n === 5 && <>
                  <ContasNoBanco linhas={linhas} bancos={bancos} links={linkDaConta} ocupado={ocupado} onCriar={(l) => void criarUma(l)} onCopiar={copiarLinkDaConta}
                    onVerEstado={(l) => void verEstado(l)} onCartoes={(l) => void verCartoes(l)} />
                  {cartoes && (
                    <div className="flex h-[24px] items-center gap-1.5" data-testid="tecnospeed-form-cartao">
                      <span className="flex-none text-muted-foreground">Cartão</span>
                      <div className="w-[96px]"><SearchableSelect value={cartao.final4} semTodos allValue="" allLabel="Cartão" onValueChange={(v) => setCartao((x) => ({ ...x, final4: v }))}
                        options={cartoes.finais.map((f) => ({ value: f, label: `final ${f}` }))} placeholder="Cartão" className="h-[22px] text-[10px]" /></div>
                      <span className="flex-none text-muted-foreground">entra em</span>
                      <div className="w-[200px]"><SearchableSelect value={cartao.sistema} semTodos allValue="" allLabel="Cartão do sistema" onValueChange={(v) => setCartao((x) => ({ ...x, sistema: v }))}
                        options={cartoesDoSistema.map(c => ({ value: c.id, label: c.nome }))} placeholder="Cartão do sistema" className="h-[22px] text-[10px]" /></div>
                      <Button size="sm" className={BTN} disabled={ocupado || !cartao.final4 || !cartao.sistema} title={!cartao.sistema ? 'Escolha o cartão do sistema que recebe a fatura.' : undefined}
                        onClick={() => void ligarCartao()} data-testid="tecnospeed-ligar-cartao">Ligar cartão</Button>
                      <Button size="sm" variant="ghost" className={BTN} onClick={() => setCartoes(null)}>Cancelar</Button>
                    </div>
                  )}
                  <p className="text-muted-foreground">O estado se atualiza sozinho a cada 60 s enquanto o modal está aberto (o banco ativa em 6 a 24 h depois que o titular autoriza no app).</p>
                </>}
              </div>
            )}
          </section>
        ))}
      </div>

      <div className="flex h-[44px] flex-none items-center gap-2 border-t bg-background px-3" data-testid="of-rodape">
        <span className={cn('min-w-0 flex-1 truncate', aviso ? (aviso.ok ? 'text-emerald-700' : 'text-rose-700') : passoDoRodape.estado === 'a_fazer' && faltas.length && abertoAgora === 3 ? 'text-amber-700' : 'text-muted-foreground')}
          title={fraseDoRodape} data-testid="of-rodape-frase">{fraseDoRodape}</span>
        {acao?.extra && <Button size="sm" variant="outline" className={BTN_PRIM} disabled={ocupado || !!acao.motivo} title={acao.motivo} onClick={acao.extra.fazer} data-testid="of-rodape-extra">{acao.extra.rotulo}</Button>}
        {acao && <Button size="sm" className={BTN_PRIM} disabled={ocupado || !!acao.motivo} title={acao.motivo} onClick={acao.fazer} data-testid="of-rodape-acao">
          {ocupado && <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden data-testid="tecnospeed-carregando" />}{acao.rotulo}</Button>}
      </div>
      {presencial && <AssinarAqui termo={presencial} onFechar={() => setPresencial(null)} onAssinado={(frase) => { setPresencial(null); setAviso({ ok: true, frase }); mudou(); }} />}
    </div>
  );
}

function ContasDoTitular({ contas, marcadas, onMarcar, bancos, fazendaNome, deOutros }: {
  contas: ContaDoTitular[]; marcadas: string[]; onMarcar: (ids: string[]) => void; bancos: BancoDaReferencia[]; fazendaNome: (id: string | null) => string; deOutros: number;
}) {
  if (contas.length === 0) return <p className="text-amber-700" data-testid="termo-sem-conta-do-produtor">Nenhuma conta corrente tem este titular: escolha o titular em Cadastros › Contas bancárias.</p>;
  return <>
    <table className="w-full table-fixed border-collapse" data-testid="of-contas-do-titular">
      <colgroup><col style={{ width: 22 }} /><col /><col style={{ width: 130 }} /><col style={{ width: 56 }} /><col style={{ width: 84 }} /><col style={{ width: 200 }} /></colgroup>
      <thead className="bg-primary"><tr><th className={TH} /><th className={TH}>Conta</th><th className={TH}>Banco</th><th className={cn(TH, 'text-right')}>Agência</th><th className={cn(TH, 'text-right')}>Conta</th><th className={TH}>Fazenda</th></tr></thead>
      <tbody>{contas.map(c => (
        <tr key={c.id} className="border-b" data-testid="termo-conta-linha">
          <td className="h-[24px] px-1"><Checkbox className="h-3 w-3" checked={marcadas.includes(c.id)} aria-label={`Incluir ${c.nome} no termo`}
            onCheckedChange={v => onMarcar(v === true ? [...marcadas, c.id] : marcadas.filter(x => x !== c.id))} data-testid="termo-conta" /></td>
          <td className={TD} title={c.nome}>{c.nome}</td>
          <td className={TD} title={nomeDoBanco(c, bancos)}>{nomeDoBanco(c, bancos)}</td>
          <td className={TD_NUM}>{c.agencia ?? '—'}</td>
          <td className={TD_NUM}>{contaComDigito(c)}</td>
          <td className={TD} title={fazendaNome(c.fazendaId)}>{fazendaNome(c.fazendaId)}</td>
        </tr>))}</tbody>
    </table>
    <p className="text-muted-foreground">Só as contas cujo titular é este (Cadastros › Contas bancárias › Titular).{deOutros ? ` ${plural(deOutros, 'conta de outro titular não aparece', 'contas de outro titular não aparecem')} aqui.` : ''}</p>
  </>;
}

function TermosDoTitular({ termos, agora, ocupado, onPdf }: { termos: TermoDoTitular[]; agora: number; ocupado: boolean; onPdf: (id: string) => void }) {
  return (
    <table className="w-full table-fixed border-collapse" data-testid="termo-lista">
      <colgroup><col style={{ width: 112 }} /><col style={{ width: 96 }} /><col /><col style={{ width: 56 }} /><col style={{ width: 44 }} /></colgroup>
      <thead className="bg-primary"><tr><th className={TH}>Preparado</th><th className={TH}>Canal</th><th className={TH}>Situação</th><th className={cn(TH, 'text-right')}>Contas</th><th className={TH}>PDF</th></tr></thead>
      <tbody>{termos.length === 0 ? <tr><td colSpan={5} className={cn(TD, 'text-muted-foreground')} data-testid="termo-sem-termo">Nenhum termo deste titular ainda.</td></tr>
        : termos.map(t => {
          const s = situacaoDoTermo({ id: t.id, canal: t.canal === 'presencial' || t.canal === 'email' ? t.canal : 'link', criado_em: t.criadoEm, expira_em: t.expiraEm, aberto_em: t.abertoEm,
            aberturas: t.aberturas, assinado_em: t.assinadoEm, nome_confere: t.nomeConfere, substituido_em: t.substituidoEm, contas: t.nContas, pdf: t.pdf }, agora);
          return (
            <tr key={t.id} className="border-b" data-testid="termo-linha">
              <td className={TD_DATA}>{dataHora(t.criadoEm)}</td>
              <td className={TD}>{ROTULO_DO_CANAL[t.canal === 'presencial' || t.canal === 'email' ? t.canal : 'link']}</td>
              <td className={cn(TD, s.cor)} title={s.titulo} data-testid="termo-situacao">{s.rotulo}</td>
              <td className={TD_NUM}>{t.nContas}</td>
              <td className="h-[24px] px-1">{t.assinadoEm ? <button type="button" className="text-[10px] text-blue-700 underline" disabled={ocupado} onClick={() => onPdf(t.id)} data-testid="termo-pdf">PDF</button> : <span className="text-muted-foreground">—</span>}</td>
            </tr>);
        })}</tbody>
    </table>
  );
}

function FichaDoPagador({ titular, faltas }: { titular: TitularDoOF; faltas: string[] }) {
  const pj = ehPJ(titular);
  const endereco = [titular.rua, titular.numero, titular.bairro].filter(Boolean).join(', ') || '—';
  const falta = (...k: string[]) => (faltas.some(f => k.includes(f)) ? 'text-amber-700' : '');
  return <>
    {/* a FICHA do cadastro, só leitura, na régua de tabela (uma informação por coluna): nada se digita aqui */}
    <table className="w-full table-fixed border-collapse" data-testid="of-ficha-pagador">
      <colgroup><col /><col style={{ width: 120 }} /><col /><col style={{ width: 130 }} /><col style={{ width: 60 }} /><col style={{ width: 32 }} /><col style={{ width: 70 }} /></colgroup>
      <thead className="bg-primary"><tr><th className={TH}>Nome</th><th className={TH}>{pj ? 'CNPJ' : 'CPF'}</th><th className={TH}>Endereço</th><th className={TH}>Município</th>
        <th className={cn(TH, 'text-right')}>IBGE</th><th className={TH}>UF</th><th className={cn(TH, 'text-right')}>CEP</th></tr></thead>
      <tbody><tr className="border-b">
        <td className={TD} title={titular.nome}>{titular.nome}</td>
        <td className={cn(TD_NUM, 'text-left', falta('CPF/CNPJ'))}>{mascarado(titular.documento) || '—'}</td>
        <td className={cn(TD, falta('endereço', 'número', 'bairro'))} title={endereco}>{endereco}</td>
        <td className={cn(TD, falta('município'))} title={titular.municipio ?? undefined}>{titular.municipio ?? '—'}</td>
        <td className={TD_NUM}>{titular.ibge ?? '—'}</td>
        <td className={cn(TD, falta('UF'))}>{titular.uf ?? '—'}</td>
        <td className={cn(TD_NUM, falta('CEP'))}>{titular.cep ?? '—'}</td>
      </tr></tbody>
    </table>
    {faltas.length > 0 && (
      <div className="flex h-[24px] items-center gap-1.5 whitespace-nowrap rounded border border-amber-300 bg-amber-50 px-2 text-amber-700" data-testid="of-falta-no-cadastro">
        <span>Falta no cadastro: {faltas.join(', ')}.</span>
        <a className="flex-none text-blue-700 underline" href={`${window.location.pathname}?secao=produtores`} target="_blank" rel="noopener" data-testid="of-abrir-ficha">Abrir a ficha do produtor</a>
        <span className="flex-none text-muted-foreground">— volte aqui depois de salvar.</span>
      </div>
    )}
  </>;
}

function ContasNoBanco({ linhas, bancos, links, ocupado, onCriar, onCopiar, onVerEstado, onCartoes }: {
  linhas: LinhaNoBanco[]; bancos: BancoDaReferencia[]; links: Record<string, string>; ocupado: boolean;
  onCriar: (l: LinhaNoBanco) => void; onCopiar: (contaId: string) => void; onVerEstado: (l: LinhaNoBanco) => void; onCartoes: (l: LinhaNoBanco) => void;
}) {
  return (
    <table className="w-full table-fixed border-collapse" data-testid="tecnospeed-contas">
      <colgroup><col /><col style={{ width: 120 }} /><col style={{ width: 56 }} /><col style={{ width: 84 }} /><col style={{ width: 150 }} /><col style={{ width: 104 }} /><col style={{ width: 128 }} /></colgroup>
      <thead className="bg-primary"><tr><th className={TH}>Conta</th><th className={TH}>Banco</th><th className={cn(TH, 'text-right')}>Agência</th><th className={cn(TH, 'text-right')}>Conta</th>
        <th className={TH}>Estado no banco</th><th className={TH}>Atualizado</th><th className={TH} /></tr></thead>
      <tbody>{linhas.length === 0 ? <tr><td colSpan={7} className={cn(TD, 'text-muted-foreground')} data-testid="tecnospeed-sem-conta">Nenhuma conta no termo assinado.</td></tr>
        : linhas.map(l => {
          const r = ROTULO_NO_BANCO[l.estado];
          return (
            <tr key={l.conta.id} className="h-[24px] border-b" data-testid="tecnospeed-conta" data-estado={l.estado}>
              <td className={TD} title={l.conta.nome}>{l.conta.nome}</td>
              <td className={TD} title={nomeDoBanco(l.conta, bancos)}>{nomeDoBanco(l.conta, bancos)}</td>
              <td className={TD_NUM}>{l.conta.agencia ?? '—'}</td>
              <td className={TD_NUM}>{contaComDigito(l.conta)}</td>
              <td className={cn(TD, r.cor)} title={l.permitida?.estado ? `${r.rotulo} (${l.permitida.estado})` : r.rotulo} data-testid="tecnospeed-estado-celula">{r.rotulo}</td>
              <td className={TD_DATA}>{l.permitida?.consultadoEm ? dataHora(l.permitida.consultadoEm) : '—'}</td>
              <td className="h-[24px] whitespace-nowrap px-1 text-right leading-none [&>button]:align-middle">
                {links[l.conta.id] ? <Button size="sm" variant="outline" className={BTN_LINHA} onClick={() => onCopiar(l.conta.id)} title="O link desta conta (vale uma vez): copie e envie ao titular" data-testid="tecnospeed-copiar-link-linha">Copiar link</Button>
                  : l.estado === 'a_criar' ? <Button size="sm" variant="outline" className={BTN_LINHA} disabled={ocupado} onClick={() => onCriar(l)} data-testid="tecnospeed-criar-conta">Criar e gerar link</Button>
                  : l.estado === 'ativo' ? <Button size="sm" variant="outline" className={BTN_LINHA} disabled={ocupado} onClick={() => onCartoes(l)} title="Os cartões que a autorização desta conta liberou" data-testid="tecnospeed-cartoes">Cartões</Button>
                  : <Button size="sm" variant="outline" className={BTN_LINHA} disabled={ocupado} onClick={() => onVerEstado(l)} data-testid="tecnospeed-ver-estado">Ver estado</Button>}
              </td>
            </tr>);
        })}</tbody>
    </table>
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
