/**
 * CAD-CONTAS-BANCARIAS-01 — o modal da conta bancaria (mock aprovado 20/10 12h53): 780x500 fixo, sem rolagem, fundo cinza com blocos
 * brancos, quatro abas — Dados da conta · Banco e gerente · Saldo inicial · Importacao e vinculos. Nova conta: o mesmo modal, vazio, a aba
 * Saldo inicial com o selo "obrigatório" e o botao "Criar".
 *
 * ⚠ GRAVA PELO ESCRITOR UNICO (`fn_conta_bancaria_salvar`), e SO' O QUE MUDOU (`mudancas`). Saldo inicial e data seguem a semente do mes
 *   em `financeiro_saldos_bancarios_v2` (o caminho de sempre), a Auditoria registra quem, quando, antes -> depois.
 * ⚠ SENHA NUNCA: nenhum campo de senha ou acesso de internet banking (e o escritor recusa chave fora da lista).
 * ⚠ "Efeito na Conciliacao" e' o DONO da Conciliacao (P58: `fn_conta_bancaria_efeito_conciliacao`, a mesma interna do status mensal), lido so' quando a
 *   aba abre — nenhum calculo paralelo.
 */
import { MAX_APELIDO, siglaDaConta } from '@/lib/financeiro/apelidoDaConta';
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { BlocoFormulario, CorpoFormulario, GRADE_FORMULARIO, REGUA_CAMPO, Rotulo } from '@/components/ui/bloco-formulario';
import { Abas } from '@/components/ui/abas';
import { LinhaDoQueFalta } from '@/components/cadastro/FichaVer';
import { FichaDaContaVer, type NomesDaFicha } from '@/components/financeiro-v2/FichaDaContaVer';
import { fraseDoTitular, planoDoTitular, rotuloDaPessoa, titularInicial, type EscolhaDoTitular, type PessoaDoCliente } from '@/lib/financeiro/titularDaConta';

const OUTRO_TITULAR = '__outro__';
import { CLASSE_REGUA } from '@/lib/ui/regua';

/* CONTAS-REGUA (Chat 04/12 08:14): a tela Contas inteira na RÉGUA ÚNICA — o campo é o token `controle` (24 / 10) por cima do REGUA_CAMPO
   compartilhado (28 / 11; os outros modais seguem com ele até a vez deles) */
const CAMPO = cn(REGUA_CAMPO, CLASSE_REGUA.controle);
import { Segmentado } from '@/components/ui/segmentado';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { DatePicker, formatIsoToBr } from '@/components/ui/date-picker';
import { CampoMoeda } from '@/components/ui/campo-moeda';
import { AreaDeArquivo } from '@/components/ui/area-de-arquivo';
import { cn } from '@/lib/utils';
import { ROTULO_DA_BANDEIRA, bandeiraDaConta } from '@/lib/financeiro/contaSugerida';

import { REGRA_ARQUIVO_DO_DOCUMENTO } from '@/hooks/useLancamentoDocumentos';
import { anexarSaldoDocumento, cancelarSaldoDocumento, useSaldoDocumentos } from '@/hooks/useExtratoDaConta';
import { invalidarDono } from '@/hooks/useResumoConciliacao';
import { avisarContaBancariaMudou } from '@/lib/financeiro/canalContasBancarias';
import { diasDoCartao } from '@/lib/financeiro/diasDoCartao';
import { fraseDoErroDaConta } from '@/lib/financeiro/fraseDoErroDaConta';
import { diaDoVencimentoDoCartao, explicacaoDaFatura } from '@/lib/financeiro/pagamentoNoCartao';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import {
  brl, codigoDeDoisDigitos, diaDoCampo, faltasDoFormulario, formularioDaConta, fraseDaPreviaInativar, inativaDesdeValida, lerPreviaInativar,
  listaDaPreviaInativar, mudancas, mudaOSaldoInicial, nomeDaConta, primeiroDoMes, proximoCodigoLivre, subtituloDaConta, tipoContaDoFormulario,
  type BancoReferencia, type ContaBancariaCadastro, type FormatoNaTela, type FormularioConta, type TipoNaTela,
  FINS_DE_SEMANA, FORMAS_FATURA, ROTULO_FIM_DE_SEMANA, ROTULO_FORMA_FATURA, ehCaixa, finalDoCartaoValido,
  type FimDeSemanaDoCartao, type FormaPagamentoFatura, faltasDaFichaDaConta, ROTULO_DO_QUE_FALTA,
} from '@/lib/financeiro/contasBancarias';

/** CONTAS-CADASTRO-02 — os vocabulários do banco para o cartão (como paga a fatura; o que acontece no fim de semana) */
const OPCOES_FORMA_FATURA = FORMAS_FATURA.map(value => ({ value, label: ROTULO_FORMA_FATURA[value] }));
const OPCOES_FIM_DE_SEMANA = FINS_DE_SEMANA.map(value => ({ value, label: ROTULO_FIM_DE_SEMANA[value] }));
const formaDoCampo = (v: string): '' | FormaPagamentoFatura => OPCOES_FORMA_FATURA.find(o => o.value === v)?.value ?? '';
const fimDoCampo = (v: string): '' | FimDeSemanaDoCartao => OPCOES_FIM_DE_SEMANA.find(o => o.value === v)?.value ?? '';

/** NF-CARTAO-SUGERE-01 (D1) — as bandeiras (a lista do leiaute da NF-e) */
const OPCOES_BANDEIRA = Object.entries(ROTULO_DA_BANDEIRA).map(([value, label]) => ({ value, label }));

export type AbaDaConta = 'dados' | 'gerente' | 'saldo' | 'importacao';
export type ModoDaFicha = 'ver' | 'editar';
const ABAS: Array<{ valor: AbaDaConta; rotulo: string }> = [
  { valor: 'dados', rotulo: 'Dados da conta' },
  { valor: 'gerente', rotulo: 'Banco e gerente' },
  { valor: 'saldo', rotulo: 'Saldo inicial' },
  { valor: 'importacao', rotulo: 'Importação e vínculos' },
];

const TIPOS: Array<{ valor: TipoNaTela; rotulo: string }> = [
  { valor: 'cc', rotulo: 'Conta corrente' }, { valor: 'inv', rotulo: 'Investimento' },
  { valor: 'cartao', rotulo: 'Cartão' }, { valor: 'caixa', rotulo: 'Caixa físico' },
];
const FORMATOS: Array<{ valor: FormatoNaTela; rotulo: string }> = [
  { valor: 'ofx', rotulo: 'OFX' }, { valor: 'planilha', rotulo: 'Planilha' }, { valor: 'pdf', rotulo: 'PDF' }, { valor: 'sem_extrato', rotulo: 'Sem extrato' },
];
const SEM_VINCULO = '__nenhuma__';
export const FRASE_SEM_SENHA = 'Senhas e acessos do internet banking nunca ficam no sistema.';
/* P59 (Gabriel 23/10/2026) — medido no CAD-CONTAS: so' o MES SEGUINTE parte do saldo inicial; os outros partem do saldo do proprio banco.
   A frase antiga ("refaz os saldos de todos os meses seguintes") dizia mais do que acontece. */
export const FRASE_AVISO_SALDO = 'Mudar o saldo ou a data muda o ponto de partida da Conciliação (o mês seguinte começa daqui). A alteração fica na Auditoria com quem fez e quando.';
export const FRASE_SEM_EXTRATO = 'Conta sem extrato não exige a ponta dela nas transferências.';

interface Painel {
  extratos?: { quantos?: number; primeiro?: string | null; ultimo?: string | null } | null;
  lancamentos?: { quantos?: number; primeiro?: string | null; ultimo?: string | null } | null;
  recorrencias?: { quantos?: number; primeiro?: string | null; ultimo?: string | null } | null;
  ultima_alteracao?: { em?: string | null; por?: string | null } | null;
}

const dataBr = (iso: string | null | undefined): string => (iso ? formatIsoToBr(String(iso).slice(0, 10)) : '');
const fimDoMes = (anoMes: string): string => {
  const [a, m] = anoMes.split('-').map(Number);
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
};

export function ContaBancariaModal({ aberto, onFechar, clienteId, clienteNome, conta, contas, bancos, fazendas, abaInicial = 'dados', modoInicial, onSalvo }: {
  aberto: boolean;
  onFechar: () => void;
  clienteId: string;
  clienteNome?: string | null;
  /** null = nova conta */
  conta: ContaBancariaCadastro | null;
  /** as contas do cliente (para o vinculo de investimento) */
  contas: readonly ContaBancariaCadastro[];
  bancos: readonly BancoReferencia[];
  fazendas: ReadonlyArray<{ id: string; nome: string }>;
  abaInicial?: AbaDaConta;
  /** CADASTROS-PADRAO-01 — a conta existente abre em VER (ficha de banco); a nova, em EDITAR. Quem abre direto no formulário diz 'editar'. */
  modoInicial?: ModoDaFicha;
  /** a conta salva e as de investimento cujo vínculo mudou (o vínculo mora nelas) */
  onSalvo: (contasRelidas: string[]) => void;
}) {
  const nova = !conta;
  const qc = useQueryClient();
  const internaAtual = useMemo(
    () => (conta ? contas.find(c => c.tipo_conta === 'inv' && c.consolida_em_conta_id === conta.id)?.id ?? null : null), [conta, contas]);
  const original = useMemo(() => (conta ? formularioDaConta(conta, '', internaAtual) : null), [conta, internaAtual]);
  const [form, setForm] = useState<FormularioConta>(() => formularioDaConta(conta, fazendas[0]?.id ?? '', internaAtual));
  const [aba, setAba] = useState<AbaDaConta>(abaInicial);
  const modoDeAbrir: ModoDaFicha = conta ? (modoInicial ?? 'ver') : 'editar';
  const [modo, setModo] = useState<ModoDaFicha>(modoDeAbrir);
  const [novoNome, setNovoNome] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  /* CONTA-TITULAR-LIVRE (Chat 04/12 14:56): o titular da conta é escolhido LIVREMENTE entre as pessoas do cliente (produtor ou terceiro do
     cadastro) ou "outro titular" (vira terceiro); grava pelo dono do banco (fn_fiscal_conta_titular_gravar) — nunca o texto solto (a trava recusava) */
  const pessoas = useQuery({
    queryKey: ['pessoas-do-cliente', clienteId], enabled: aberto && !!clienteId,
    queryFn: async (): Promise<PessoaDoCliente[]> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado
      const { data, error } = await (supabase as any).from('fiscal_titulares').select('id, nome, documento, papel, ativo').eq('cliente_id', clienteId).order('nome');
      if (error) throw error;
      return (Array.isArray(data) ? data : []).filter((p: PessoaDoCliente) => p.ativo !== false);
    },
  });
  const listaPessoas = useMemo(() => pessoas.data ?? [], [pessoas.data]);
  const titularAntes = useMemo(() => titularInicial(conta, listaPessoas), [conta, listaPessoas]);
  const [escolha, setEscolha] = useState<EscolhaDoTitular | null>(null);
  const titularAgora: EscolhaDoTitular = escolha ?? titularAntes;
  const planoTitular = planoDoTitular(titularAntes, titularAgora, listaPessoas);
  const fraseTitular = fraseDoTitular(titularAgora);

  useEffect(() => {
    if (!aberto) return;
    const f0 = formularioDaConta(conta, fazendas[0]?.id ?? '', internaAtual);
    /* CONTAS-BANCARIAS-AJUSTES-01 (c): a conta nova já vem com o próximo código livre do tipo (2 dígitos; editável) */
    setForm(conta ? f0 : { ...f0, codigo: proximoCodigoLivre(contas, tipoContaDoFormulario(f0, null)) });
    setAba(abaInicial); setNovoNome(''); setArquivo(null); setErro(null); setEscolha(null); setModo(modoDeAbrir);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reabre o formulario quando o modal abre ou troca de conta
  }, [aberto, conta?.id]);

  const muda = <K extends keyof FormularioConta>(k: K, v: FormularioConta[K]) => setForm(f => ({ ...f, [k]: v }));
  const caixa = form.tipo === 'caixa';
  const cartao = form.tipo === 'cartao';
  const diff = useMemo(() => mudancas(original, form), [original, form]);
  /* (c) o próximo código livre do tipo (o da conta aberta não conta); o código confere 2 dígitos na nova e quando muda */
  const sugestaoCodigo = proximoCodigoLivre(contas, tipoContaDoFormulario(form, conta), conta?.id ?? null);
  const codigoMudou = nova || form.codigo.trim() !== (original?.codigo ?? '').trim();
  const codigoRuim = codigoMudou && !codigoDeDoisDigitos(form.codigo);
  const faltasDoCadastro = faltasDoFormulario(form, nova, { original: original?.codigo ?? '', sugestao: sugestaoCodigo });
  /* CONTA-INATIVAR-DATA-01 — inativar (ou mudar a data): a PRÉVIA do banco (`fn_conta_inativar_previa`: saldo zero no fim do mês anterior,
     nenhum lançamento nem extrato a partir da data) antes de gravar; recusa = o campo vermelho e o Salvar travado com a frase (mostra, não esconde) */
  const inativando = !nova && !form.ativa && inativaDesdeValida(form.inativaDesde)
    && (!!conta?.ativa || form.inativaDesde !== (original?.inativaDesde ?? ''));
  const previaInativar = useQuery({
    queryKey: ['conta-inativar-previa', conta?.id, form.inativaDesde],
    enabled: aberto && inativando,
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
      const { data, error } = await (supabase as any).rpc('fn_conta_inativar_previa', { p_cliente_id: clienteId, p_conta_id: conta!.id, p_desde: form.inativaDesde });
      if (error) throw error;
      return lerPreviaInativar(data);
    },
  });
  const pendenciaDaInativacao = !inativando ? null
    : previaInativar.isLoading ? 'a conferência da inativação (lendo…)'
    : !previaInativar.data ? 'a conferência da inativação (não consegui conferir; tente de novo)'
    : !previaInativar.data.pode ? fraseDaPreviaInativar(previaInativar.data) : null;
  const faltas = [...faltasDoCadastro, ...(pendenciaDaInativacao ? [pendenciaDaInativacao] : []), ...(fraseTitular ? [`o titular (${fraseTitular})`] : [])];
  const campoInativaRuim = !form.ativa && !nova && (!inativaDesdeValida(form.inativaDesde) || (!!previaInativar.data && !previaInativar.data.pode));
  const tituloInativa = form.ativa ? 'A conta está ativa.' : nova ? 'A conta nova nasce ativa.'
    : previaInativar.data ? listaDaPreviaInativar(previaInativar.data)
    : 'A partir deste dia (1º do mês) a conta não recebe lançamento novo e sai dos seletores; antes dele, tudo igual.';
  /* trocar o tipo na conta nova troca a sugestão, se o código ainda é a sugestão do tipo de antes */
  const escolherTipo = (v: TipoNaTela) => setForm(f => {
    const antes = proximoCodigoLivre(contas, tipoContaDoFormulario(f, conta), conta?.id ?? null);
    const depois = { ...f, tipo: v };
    return nova && f.codigo.trim() === antes ? { ...depois, codigo: proximoCodigoLivre(contas, tipoContaDoFormulario(depois, conta)) } : depois;
  });
  const nadaMudou = !nova && Object.keys(diff).length === 0 && !arquivo && planoTitular.passo === 'nada';

  /* ─── leituras ─────────────────────────────────────────────────────────── */
  const painel = useQuery({
    queryKey: ['conta-bancaria-painel', conta?.id],
    enabled: aberto && !!conta,
    queryFn: async (): Promise<Painel | null> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
      const { data, error } = await (supabase as any).rpc('fn_conta_bancaria_painel', { p_conta_id: conta!.id });
      if (error) throw error;
      return (data ?? null) as Painel | null;
    },
  });
  /* CARTAO-LANCAMENTO-01 (mock v2, Gabriel 30/10 18:28/18:36) — o dia de vencimento SUGERIDO pelas faturas do cartão (o mais frequente em 12
     meses): só aparece como sugestão no campo vazio; o operador confirma ("usar") ou digita. Conta nova não tem faturas. */
  const diasDasFaturas = useQuery({
    queryKey: ['dias-do-cartao', conta?.id],
    enabled: aberto && !!conta && cartao,
    queryFn: () => (conta ? diasDoCartao(conta.id) : Promise.resolve([])),
  });
  const sugeridoPelasFaturas = diaDoVencimentoDoCartao(null, diasDasFaturas.data ?? [])?.dia ?? null;
  /* NF-CARTAO-SUGERE-01 (D1) — a bandeira escrita no NOME do cartão (a sugestão do campo vazio) */
  const bandeiraPeloNome = cartao ? bandeiraDaConta({ id: '', nome_conta: form.nome, nome_exibicao: null, tipo_conta: 'cartao' }) : null;
  const explicacao = explicacaoDaFatura(diaDoCampo(form.diaFechamento), diaDoCampo(form.diaVencimento) ?? sugeridoPelasFaturas, hojeLocal());
  const autorId = painel.data?.ultima_alteracao?.por ?? null;
  const autor = useQuery({
    queryKey: ['nomes-dos-autores', clienteId, autorId],
    enabled: !!autorId,
    queryFn: async (): Promise<string | null> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
      const { data } = await (supabase as any).rpc('fn_nomes_dos_autores', { p_cliente_id: clienteId, p_user_ids: [autorId] });
      const r = Array.isArray(data) ? data[0] : null;
      return r?.nome || r?.email || null;
    },
  });

  /* "Efeito na Conciliação" — P58 (Gabriel 23/10/2026): UMA ida ao banco (`fn_conta_bancaria_efeito_conciliacao`): os meses conciliados,
     o último e o saldo dele, pela MESMA interna do status mensal da Conciliação, só desta conta (antes: o status do ano de TODAS as contas,
     um pedido por ano — ~25 s no NJ). A igualdade com a régua antiga foi provada no banco (Vera 6 e NJ 17 contas, 0 diferenças). */
  const mesInicio = conta?.mes_inicio && /^\d{4}-\d{2}$/.test(conta.mes_inicio) ? conta.mes_inicio : null;
  const efeitoLido = useQuery({
    queryKey: ['conta-bancaria-efeito-conciliacao', conta?.id, mesInicio],
    enabled: aberto && aba === 'saldo' && !!conta && !!mesInicio,
    queryFn: async () => lerEfeitoDaConciliacao(await efeitoDaConciliacaoDoBanco(conta!.id)),
  });
  const efeito = efeitoLido.data ? { meses: efeitoLido.data.meses, ultimo: efeitoLido.data.ultimo } : null;
  const saldoDoUltimo = { data: efeitoLido.data && efeitoLido.data.ultimo ? { saldo_final: efeitoLido.data.saldoFinal, saldo_data: efeitoLido.data.saldoData } : null };

  /* o comprovante do saldo: o anexo do mês de início (`financeiro_saldo_documentos`, o mesmo da Conciliação) */
  const [anoIni, mesIni] = mesInicio ? mesInicio.split('-').map(Number) : [0, 0];
  const docs = useSaldoDocumentos(conta && mesInicio ? clienteId : null, conta?.id ?? null, anoIni, mesIni);
  const comprovante = docs.documentos[0] ?? null;

  /* ─── opções ───────────────────────────────────────────────────────────── */
  const opcoesBanco = useMemo(() => bancos.filter(b => b.nome_curto !== 'Dinheiro').map(b => ({
    value: b.nome_curto, label: b.codigo_banco !== '000' ? `${b.codigo_banco} ${b.nome_banco}` : b.nome_banco,
    busca: `${b.codigo_banco} ${b.nome_curto}`,
  })), [bancos]);
  const opcoesBancoComAtual = useMemo(() => (form.banco && !opcoesBanco.some(o => o.value === form.banco)
    ? [{ value: form.banco, label: form.banco, busca: form.banco }, ...opcoesBanco] : opcoesBanco), [opcoesBanco, form.banco]);
  /* CONTAS-CADASTRO-02 — quem paga a fatura: só conta corrente ativa do cliente (o banco recusa outra), mais a de hoje se estiver inativa */
  const opcoesContaPagadora = useMemo(() => contas
    .filter(c => c.id !== conta?.id && (c.tipo_conta || 'cc') === 'cc' && !ehCaixa(c) && (c.ativa || c.id === form.pagaPelaContaId))
    .map(c => ({ value: c.id, label: [c.codigo_conta, nomeDaConta(c)].filter(Boolean).join(' · ') })), [contas, conta?.id, form.pagaPelaContaId]);
  const finalRuim = cartao && form.cartaoFinal.trim() !== '' && !finalDoCartaoValido(form.cartaoFinal);
  const opcoesFazenda = useMemo(() => fazendas.filter(f => f.id !== '__global__').map(f => ({ value: f.id, label: f.nome })), [fazendas]);
  const opcoesVinculo = useMemo(() => {
    const alvoTipo = form.tipo === 'inv' ? 'cc' : 'inv';
    const lista = contas.filter(c => c.id !== conta?.id && (c.tipo_conta || 'cc') === alvoTipo && (c.ativa || c.id === form.contaVinculada))
      .map(c => ({ value: c.id, label: nomeDaConta(c) }));
    return [{ value: SEM_VINCULO, label: 'Nenhuma' }, ...lista];
  }, [contas, conta?.id, form.tipo, form.contaVinculada]);

  /* ─── gravar ───────────────────────────────────────────────────────────── */
  const salvar = async () => {
    if (gravando || faltas.length > 0) return;
    setGravando(true); setErro(null);
    try {
      let contaId = conta?.id ?? null;
      if (Object.keys(diff).length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
        const { data, error } = await (supabase as any).rpc('fn_conta_bancaria_salvar', { p_cliente_id: clienteId, p_conta_id: contaId, p_dados: diff });
        if (error) { setErro(fraseDoErroDaConta(error, 'salvar conta')); return; }
        contaId = (data as { id?: string } | null)?.id ?? contaId;
      }
      /* o titular, pelo dono do banco (depois da conta existir): criar o terceiro, se for "outro titular", e vincular */
      if (contaId && planoTitular.passo !== 'nada') {
        let titularId: string | null = planoTitular.passo === 'vincular' ? planoTitular.titularId : null;
        if (planoTitular.passo === 'criar_e_vincular') {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
          const t = await (supabase as any).rpc('fn_fiscal_titular_gravar', { p_cliente_id: clienteId, p_titular_id: null,
            p_dados: { nome: planoTitular.nome, documento: planoTitular.documento, papel: 'terceiro' }, p_simular: false });
          if (t.error) { setErro(`Conta salva, mas o titular não: ${fraseDoErroDaConta(t.error, 'titular da conta')}`); return; }
          titularId = (t.data as { titular_id?: string } | null)?.titular_id ?? null;
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
        const v = await (supabase as any).rpc('fn_fiscal_conta_titular_gravar', { p_conta_id: contaId, p_titular_id: titularId, p_simular: false });
        if (v.error) { setErro(`Conta salva, mas o titular não: ${fraseDoErroDaConta(v.error, 'titular da conta')}`); return; }
        void qc.invalidateQueries({ queryKey: ['pessoas-do-cliente', clienteId] });
      }
      const mes = (diff.mes_inicio as string | undefined) ?? conta?.mes_inicio ?? null;
      if (arquivo && contaId && mes) {
        const r = await anexarSaldoDocumento({ clienteId, contaId, anoMes: mes, file: arquivo });
        if (!r.ok) toast.error(`Conta salva, mas o comprovante não subiu: ${r.erro ?? 'erro'}`);
        else if (comprovante && mes === mesInicio) {
          await cancelarSaldoDocumento({ documentoId: comprovante.id, clienteId, motivo: 'substituído no cadastro da conta' });
        }
      }
      if (contaId) {
        avisarContaBancariaMudou(clienteId, contaId);
        if (mudaOSaldoInicial(diff) || 'sem_extrato_bancario' in diff || 'conta_interna_id' in diff || 'consolida_em_conta_id' in diff) invalidarDono(qc, clienteId);
        void qc.invalidateQueries({ queryKey: ['conta-bancaria-painel', contaId] });
        toast.success(nova ? 'Conta criada' : 'Conta atualizada');
        onSalvo([contaId, ...(internaAtual ? [internaAtual] : []), ...(form.contaVinculada ? [form.contaVinculada] : [])]);
      }
      onFechar();
    } finally {
      setGravando(false);
    }
  };

  const adicionarNome = () => {
    const n = novoNome.trim();
    if (!n) return;
    if (!form.nomesReconhecimento.some(x => x.toLowerCase() === n.toLowerCase())) muda('nomesReconhecimento', [...form.nomesReconhecimento, n]);
    setNovoNome('');
  };

  const titulo = nova ? 'Nova conta bancária' : modo === 'ver' ? (cartao ? 'Cartão' : 'Conta') : 'Editar conta';
  const subtitulo = conta ? subtituloDaConta(conta, bancos) : (clienteNome ?? '');
  const ultimaAlteracao = painel.data?.ultima_alteracao?.em
    ? `Última alteração ${dataBr(painel.data.ultima_alteracao.em)}${autor.data ? ` por ${autor.data}` : ''}` : '';
  const rodapeTexto = erro ? erro : modo === 'ver' ? ultimaAlteracao : faltas.length > 0 && !nova ? `Falta: ${faltas.join(', ')}` : nova ? 'Campos com * são obrigatórios' : ultimaAlteracao;

  const campo = (k: keyof FormularioConta, rotulo: string, opts: { obrig?: boolean; span?: string; placeholder?: string; testId?: string; desabilitado?: boolean; erro?: string } = {}) => (
    <label className={cn('min-w-0', opts.span)}>
      <Rotulo texto={rotulo} obrig={opts.obrig} />
      <Input className={cn(CAMPO, opts.erro && 'border-destructive focus-visible:ring-destructive')} value={String(form[k] ?? '')}
        placeholder={opts.desabilitado ? 'não se aplica' : opts.placeholder} title={opts.erro} aria-invalid={opts.erro ? true : undefined}
        disabled={opts.desabilitado} onChange={e => muda(k, e.target.value as never)} data-testid={opts.testId} />
    </label>
  );

  /* CADASTROS-PADRAO-01 — o modo VER: os nomes prontos (o mesmo que o formulário mostra) e o que falta (linha laranja do topo) */
  const titularEscolhido = titularAgora.modo === 'cadastro' ? listaPessoas.find(p => p.id === titularAgora.titularId) ?? null : null;
  const nomesDaFicha: NomesDaFicha = {
    banco: caixa ? '' : (opcoesBancoComAtual.find(o => o.value === form.banco)?.label ?? form.banco),
    bandeira: OPCOES_BANDEIRA.find(o => o.value === form.bandeira)?.label ?? '',
    fazenda: opcoesFazenda.find(o => o.value === form.fazendaId)?.label ?? '',
    titular: titularEscolhido?.nome ?? (titularAgora.modo === 'outro' ? titularAgora.nome : ''),
    titularDocumento: titularEscolhido?.documento ?? (titularAgora.modo === 'outro' ? titularAgora.documento : ''),
    pagaPela: opcoesContaPagadora.find(o => o.value === form.pagaPelaContaId)?.label ?? '',
    vinculada: opcoesVinculo.find(o => o.value === form.contaVinculada)?.label ?? '',
    comprovante: comprovante?.nome ?? '',
  };
  const faltasDaFicha = faltasDaFichaDaConta(form, nomesDaFicha.titular.trim() !== '');
  const ver = modo === 'ver';
  const cancelarEdicao = () => {
    if (nova || modoInicial === 'editar') { onFechar(); return; }
    setForm(formularioDaConta(conta, fazendas[0]?.id ?? '', internaAtual)); setEscolha(null); setArquivo(null); setNovoNome(''); setErro(null); setModo('ver');
  };
  const VER_CORPO = 'min-h-0 flex-1 overflow-auto rounded-md bg-card px-3 py-1';

  const usoLinhas: Array<[string, Painel['extratos']]> = [
    ['Extratos importados', painel.data?.extratos], ['Lançamentos financeiros', painel.data?.lancamentos], ['Recorrências', painel.data?.recorrencias],
  ];
  const semUso = !conta || usoLinhas.every(([, u]) => !u?.quantos);

  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) onFechar(); }}>
      <DialogContent className="flex h-[min(500px,calc(100vh-16px))] w-[min(780px,calc(100vw-16px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button.absolute]:hidden"
        data-testid="modal-conta-bancaria" onPointerDownOutside={(e) => e.preventDefault()}>
        <div className="flex h-[32px] shrink-0 items-center gap-2.5 bg-primary px-3 text-primary-foreground">
          <DialogTitle className={cn('shrink-0 whitespace-nowrap font-semibold', CLASSE_REGUA.tituloModal)}>{titulo}</DialogTitle>
          <DialogDescription className="uma-linha-que-rola min-w-0 flex-1 text-[10px] text-primary-foreground/80" title={subtitulo} data-testid="subtitulo-conta">
            {subtitulo}
          </DialogDescription>
          <button type="button" onClick={onFechar} className="shrink-0 rounded p-0.5 hover:bg-white/10" aria-label="Fechar"><X className="h-3.5 w-3.5" /></button>
        </div>

        {ver && <LinhaDoQueFalta faltas={faltasDaFicha.map(c => ROTULO_DO_QUE_FALTA[c])} testId="ficha-conta-falta" />}

        {/* CONTAS-REGUA: as abas são NAVEGAÇÃO → as Abas da casa (ABAS-PADRAO-01; 26 / 10); na conta nova a do saldo diz "obrigatório" */}
        <div className="shrink-0 bg-card px-2 pt-1">
          <Abas valor={aba} onEscolher={setAba} testId="aba-conta" rotuloDaLista="Abas da conta"
            opcoes={ABAS.map(a => ({ valor: a.valor, rotulo: a.valor === 'saldo' && nova ? `${a.rotulo} · obrigatório` : a.rotulo }))} />
        </div>

        {/* o miolo de cada aba troca de propósito (outros campos): `data-desloca-livre`; cabeçalho, abas e rodapé ficam medidos */}
        <div className="flex min-h-0 flex-1 flex-col" data-desloca-livre="">
        <CorpoFormulario className="min-h-0 flex-1 overflow-hidden">
          {ver && (aba === 'dados' || aba === 'gerente') && (
            <div className={VER_CORPO} data-testid="ficha-conta-ver">
              <FichaDaContaVer aba={aba} form={form} nomes={nomesDaFicha} faltas={faltasDaFicha} />
              {aba === 'gerente' && <p className="pt-1 text-[10px] text-muted-foreground">{FRASE_SEM_SENHA}</p>}
            </div>
          )}
          {!ver && aba === 'dados' && (<>
            <BlocoFormulario titulo="Identificação" testId="bloco-identificacao">
              <div className={cn(GRADE_FORMULARIO, 'grid-cols-4')}>
                {campo('nome', 'Nome da conta', { obrig: true, span: 'col-span-2', testId: 'campo-nome-conta' })}
                {/* FIN-LISTA-CONTA-01 — Código (2 dígitos) e o APELIDO (até 8, a coluna Conta das listas) dividem a MESMA célula: nada se desloca */}
                <div className="grid min-w-0 grid-cols-[52px_minmax(0,1fr)] gap-1.5">
                  {campo('codigo', 'Código', { obrig: true, placeholder: sugestaoCodigo, testId: 'campo-codigo-conta',
                    erro: codigoRuim ? `2 dígitos · o próximo livre do tipo: ${sugestaoCodigo}` : undefined })}
                  {campo('apelido', 'Apelido', { placeholder: siglaDaConta({ nome: form.nome, tipo: form.tipo === 'caixa' ? 'cc' : form.tipo, banco: form.banco, numero: form.contaComDigito }),
                    testId: 'campo-apelido-conta', erro: form.apelido.trim().length > MAX_APELIDO ? `até ${MAX_APELIDO} caracteres (a coluna Conta das listas)` : undefined })}
                </div>
                <div className="min-w-0">
                  <Rotulo texto="Situação" />
                  <div className={cn('flex items-center gap-1.5', CLASSE_REGUA.controle)}>
                    <Switch checked={form.ativa} onCheckedChange={v => muda('ativa', v)} data-testid="campo-situacao" disabled={nova}
                      title={nova ? 'A conta nova nasce ativa; inative depois de criada.' : undefined} />{form.ativa ? 'Ativa' : 'Inativa'}
                  </div>
                </div>
                <div className="col-span-2 min-w-0">
                  <Rotulo texto="Tipo" obrig />
                  <Segmentado altura={24} fonte={10} valor={form.tipo} onEscolher={escolherTipo} opcoes={TIPOS} />
                </div>
                <div className="min-w-0">
                  <Rotulo texto="Fazenda" obrig />
                  <SearchableSelect value={form.fazendaId} onValueChange={v => muda('fazendaId', v)} options={opcoesFazenda}
                    semTodos allValue="" allLabel="Selecione" placeholder="Selecione" dense triggerClassName={CAMPO} />
                </div>
                {/* CONTA-INATIVAR-DATA-01 — "Inativa desde" (o dia 1º do mês escolhido): sempre no lugar (nada se desloca), desabilitado com a conta
                    ativa; a conferência do banco no `title` (a lista dos lançamentos a partir da data) e o vermelho quando recusa */}
                <div className="min-w-0" title={tituloInativa} data-testid="campo-inativa-desde-bloco">
                  <Rotulo texto="Inativa desde" obrig={!form.ativa && !nova} />
                  <DatePicker value={form.ativa ? '' : form.inativaDesde} onChange={v => muda('inativaDesde', primeiroDoMes(v))}
                    disabled={form.ativa || nova} placeholder={form.ativa || nova ? '—' : 'dd/mm/aaaa'}
                    className={cn(CAMPO, campoInativaRuim && 'border-destructive')} />
                  <span className="sr-only" data-testid="campo-inativa-desde-frase">
                    {previaInativar.data ? fraseDaPreviaInativar(previaInativar.data) : ''}</span>
                </div>
              </div>
            </BlocoFormulario>
            <BlocoFormulario titulo={cartao ? 'Dados do cartão' : 'Dados bancários'} testId="bloco-dados-bancarios">
              <div className={cn(GRADE_FORMULARIO, 'grid-cols-4')}>
                <div className="col-span-2 min-w-0">
                  <Rotulo texto="Banco" />
                  {caixa
                    ? <Input className={CAMPO} disabled value="Caixa físico" readOnly />
                    : <SearchableSelect value={form.banco} onValueChange={v => muda('banco', v)} options={opcoesBancoComAtual}
                        semTodos allValue="" allLabel="Selecione" placeholder="Selecione" dense triggerClassName={CAMPO} />}
                </div>
                {/* CARTAO-LANCAMENTO-01 — no cartão, Agência e Conta (que ele não usa) dão lugar aos dois dias, no mesmo lugar e tamanho */}
                {cartao ? (<>
                  <label className="min-w-0">
                    <Rotulo texto="Dia de fechamento" />
                    <div className="relative">
                      <Input className={cn(CAMPO, 'pr-[72px] tabular-nums')} value={form.diaFechamento} inputMode="numeric" maxLength={2}
                        onChange={e => muda('diaFechamento', e.target.value.replace(/\D/g, ''))} data-testid="campo-dia-fechamento" />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[9.5px] text-muted-foreground">de cada mês</span>
                    </div>
                  </label>
                  <label className="min-w-0">
                    <Rotulo texto="Dia de vencimento" />
                    <div className="relative">
                      <Input className={cn(CAMPO, 'pr-[96px] tabular-nums')} value={form.diaVencimento} inputMode="numeric" maxLength={2}
                        placeholder={sugeridoPelasFaturas != null ? String(sugeridoPelasFaturas) : ''}
                        onChange={e => muda('diaVencimento', e.target.value.replace(/\D/g, ''))} data-testid="campo-dia-vencimento" />
                      {!form.diaVencimento && sugeridoPelasFaturas != null && (
                        <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 whitespace-nowrap text-[9px] text-muted-foreground underline"
                          onClick={() => muda('diaVencimento', String(sugeridoPelasFaturas))} data-testid="usar-dia-sugerido"
                          title="O dia mais frequente das faturas deste cartão nos últimos 12 meses — clique para usar">sugerido pelas faturas</button>
                      )}
                    </div>
                  </label>
                </>) : (<>
                  {campo('agencia', 'Agência', { desabilitado: caixa })}
                  {campo('contaComDigito', 'Conta e dígito', { desabilitado: caixa, placeholder: '00000-0' })}
                </>)}
                {/* CONTA-TITULAR-LIVRE: a pessoa do cliente (com busca) ou "outro titular" (nome + CPF/CNPJ); o mesmo lugar e tamanho (nada se desloca) */}
                <div className="col-span-2 min-w-0" data-testid="campo-titular">
                  <Rotulo texto="Titular" />
                  {titularAgora.modo === 'outro'
                    ? <div className="relative"><Input className={cn(CAMPO, fraseTitular && 'border-destructive')} value={titularAgora.nome} placeholder="nome do titular (outra pessoa)"
                        onChange={e => setEscolha({ modo: 'outro', nome: e.target.value, documento: titularAgora.documento })} data-testid="campo-titular-outro-nome" />
                        <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-primary underline" onClick={() => setEscolha({ modo: 'nenhum' })}
                          data-testid="campo-titular-voltar-lista">escolher da lista</button></div>
                    : <SearchableSelect value={titularAgora.modo === 'cadastro' ? titularAgora.titularId : ''} semTodos allValue="" allLabel="Selecione"
                        placeholder={pessoas.isLoading ? 'lendo as pessoas do cliente…' : 'Selecione'} dense triggerClassName={CAMPO}
                        options={[...listaPessoas.map(p => ({ value: p.id, label: rotuloDaPessoa(p) })), { value: OUTRO_TITULAR, label: 'Outro titular (pessoa fora do cadastro)…' }]}
                        onValueChange={v => setEscolha(v === OUTRO_TITULAR ? { modo: 'outro', nome: '', documento: '' } : v ? { modo: 'cadastro', titularId: v } : { modo: 'nenhum' })} />}
                </div>
                <label className="min-w-0" data-testid="campo-titular-documento">
                  <Rotulo texto="CPF ou CNPJ do titular" />
                  {titularAgora.modo === 'outro'
                    ? <Input className={cn(CAMPO, 'tabular-nums', fraseTitular && 'border-destructive')} value={titularAgora.documento} placeholder="000.000.000-00" title={fraseTitular ?? undefined}
                        onChange={e => setEscolha({ modo: 'outro', nome: titularAgora.nome, documento: e.target.value })} data-testid="campo-titular-outro-documento" />
                    : <Input className={cn(CAMPO, 'tabular-nums')} disabled readOnly
                        value={titularAgora.modo === 'cadastro' ? (listaPessoas.find(p => p.id === titularAgora.titularId)?.documento ?? '') : ''} placeholder="vem da pessoa escolhida" />}
                </label>
                {/* NF-CARTAO-SUGERE-01 (D1) — no cartão, a Chave Pix (que ele não usa) dá lugar à BANDEIRA, no mesmo lugar e tamanho; vazia, o
                    nome do cartão sugere ("pelo nome: Visa · usar") */}
                {cartao ? (
                  <div className="min-w-0">
                    <Rotulo texto="Bandeira" />
                    <div className="relative">
                      <SearchableSelect value={form.bandeira} onValueChange={(v) => muda('bandeira', v)} semTodos allValue="" allLabel="Selecione" placeholder="Selecione"
                        options={OPCOES_BANDEIRA} dense triggerClassName={CAMPO} />
                      {!form.bandeira && bandeiraPeloNome && (
                        <button type="button" className="absolute right-7 top-1/2 -translate-y-1/2 whitespace-nowrap text-[9px] text-muted-foreground underline"
                          onClick={() => muda('bandeira', bandeiraPeloNome.bandeira)} data-testid="usar-bandeira-do-nome"
                          title="A bandeira escrita no nome do cartão — clique para gravar no cadastro">{ROTULO_DA_BANDEIRA[bandeiraPeloNome.bandeira]} · usar</button>
                      )}
                    </div>
                  </div>
                ) : campo('chavePix', 'Chave Pix')}
                {/* CONTAS-CADASTRO-02 (D10) — o cartão pede o que é de cartão: o FINAL (4 dígitos, nunca o número inteiro), o limite, a conta que paga
                    a fatura, como paga e o fim de semana (o banco já tinha as colunas; a tela não mostrava). A observação vira uma linha no cartão. */}
                {cartao ? (<>
                  <label className="min-w-0" data-testid="campo-cartao-final">
                    <Rotulo texto="Final do cartão" />
                    <Input className={cn(CAMPO, 'tabular-nums tracking-[0.5px]', finalRuim && 'border-destructive focus-visible:ring-destructive')} value={form.cartaoFinal}
                      inputMode="numeric" maxLength={4} placeholder="4 últimos dígitos" aria-invalid={finalRuim || undefined}
                      title={finalRuim ? 'os 4 últimos dígitos do cartão' : 'só os 4 últimos dígitos — o número inteiro nunca fica no sistema'}
                      onChange={e => muda('cartaoFinal', e.target.value.replace(/\D/g, '').slice(0, 4))} />
                  </label>
                  <div className="min-w-0" data-testid="campo-cartao-limite">
                    <Rotulo texto="Limite" />
                    <CampoMoeda valor={form.limite} onChange={v => muda('limite', v)} className={CAMPO} />
                  </div>
                  <div className="col-span-2 min-w-0" data-testid="campo-cartao-paga-pela">
                    <Rotulo texto="Conta que paga a fatura" />
                    {/* P102: o nome longo da conta ROLA no gatilho (fora de tabela nada de "…") */}
                    <SearchableSelect value={form.pagaPelaContaId} onValueChange={v => muda('pagaPelaContaId', v)} options={opcoesContaPagadora} nomeInteiro
                      semTodos allValue="" allLabel="Selecione" placeholder="Selecione uma conta corrente" dense triggerClassName={CAMPO} />
                  </div>
                  <div className="min-w-0" data-testid="campo-cartao-como-paga">
                    <Rotulo texto="Como paga" />
                    <SearchableSelect value={form.formaPagamentoFatura} onValueChange={v => muda('formaPagamentoFatura', formaDoCampo(v))} options={OPCOES_FORMA_FATURA}
                      semTodos allValue="" allLabel="Selecione" placeholder="Selecione" dense triggerClassName={CAMPO} />
                  </div>
                  <div className="min-w-0" data-testid="campo-cartao-fim-de-semana">
                    <Rotulo texto="Fim de semana" />
                    <SearchableSelect value={form.fimDeSemana} onValueChange={v => muda('fimDeSemana', fimDoCampo(v))} options={OPCOES_FIM_DE_SEMANA}
                      semTodos allValue="" allLabel="Selecione" placeholder="Selecione" dense triggerClassName={CAMPO} />
                  </div>
                  {campo('observacao', 'Observação', { span: 'col-span-2' })}
                </>) : (
                  <label className="col-span-4 min-w-0">
                    <Rotulo texto="Observação" />
                    <Textarea className="h-[44px] min-h-0 resize-none px-2 py-1 text-[10px]" value={form.observacao} onChange={e => muda('observacao', e.target.value)} />
                  </label>
                )}
              </div>
            </BlocoFormulario>
            {/* CARTAO-LANCAMENTO-01 — em qual fatura cai a compra, no espaço vazio de baixo (o modal não muda de altura); a frase sai da MESMA
                regra do vencimento no lançamento (`faturaDaCompra`) */}
            {cartao && (
              <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[9.5px] leading-[1.5] text-slate-700 dark:bg-slate-900 dark:text-slate-300"
                data-testid="explicacao-da-fatura">
                <b>{explicacao.titulo}</b><br />{explicacao.linha}
                {explicacao.nota && <><br /><span className="text-muted-foreground">{explicacao.nota}</span></>}
              </div>
            )}
          </>)}

          {!ver && aba === 'gerente' && (<>
            <BlocoFormulario titulo="Gerente" testId="bloco-gerente">
              <div className={cn(GRADE_FORMULARIO, 'grid-cols-3')}>
                {campo('gerenteNome', 'Nome')}
                {campo('gerenteTelefone', 'Telefone')}
                {campo('gerenteCelular', 'Celular ou WhatsApp')}
                {campo('gerenteEmail', 'E-mail', { span: 'col-span-2' })}
                <div className="min-w-0">
                  <Rotulo texto="Desde" />
                  <DatePicker value={form.gerenteDesde} onChange={v => muda('gerenteDesde', v)} className={CAMPO} />
                </div>
              </div>
            </BlocoFormulario>
            <BlocoFormulario titulo="Agência" testId="bloco-agencia">
              <div className={cn(GRADE_FORMULARIO, 'grid-cols-3')}>
                {campo('agenciaEndereco', 'Endereço', { span: 'col-span-2' })}
                {campo('agenciaCidadeUf', 'Cidade e UF')}
                {campo('agenciaTelefone', 'Telefone da agência')}
                {campo('agenciaOutroContato', 'Outro contato', { span: 'col-span-2' })}
                <label className="col-span-3 min-w-0">
                  <Rotulo texto="Observação de contato" />
                  <Textarea className="h-[44px] min-h-0 resize-none px-2 py-1 text-[10px]" value={form.agenciaObservacao} onChange={e => muda('agenciaObservacao', e.target.value)} />
                </label>
              </div>
            </BlocoFormulario>
            <p className="px-1 text-[10px] text-muted-foreground" data-testid="frase-sem-senha">{FRASE_SEM_SENHA}</p>
          </>)}

          {aba === 'saldo' && (
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-1.5 min-[820px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              {ver ? (
                <div className={VER_CORPO} data-testid="ficha-conta-ver">
                  <FichaDaContaVer aba="saldo" form={form} nomes={nomesDaFicha} faltas={faltasDaFicha} />
                </div>
              ) : (
              <BlocoFormulario titulo="Ponto de partida da conta" testId="bloco-saldo-inicial">
                <div className={cn(GRADE_FORMULARIO, 'grid-cols-2')}>
                  <div className="min-w-0">
                    <Rotulo texto="Saldo em" obrig />
                    {/* o saldo é do 1º dia do mês (a Conciliação é mensal): a data escolhida vira o dia 1º do mês dela */}
                    <DatePicker value={form.saldoEm} onChange={v => muda('saldoEm', v ? `${v.slice(0, 7)}-01` : '')} className={CAMPO} data-testid="campo-saldo-em" />
                  </div>
                  <div className="min-w-0">
                    <Rotulo texto="Saldo inicial" obrig />
                    <CampoMoeda valor={form.saldoInicial} onChange={v => muda('saldoInicial', v)} aceitaNegativo className={CAMPO} />
                  </div>
                  <div className="col-span-2 min-w-0">
                    <Rotulo texto="Comprovante do saldo" />
                    <AreaDeArquivo regra={REGRA_ARQUIVO_DO_DOCUMENTO} className="h-[24px] text-[10px]" testId="comprovante-saldo"
                      onArquivos={(a) => setArquivo(a[0] ?? null)}
                      conteudo={arquivo ? arquivo.name : comprovante ? comprovante.nome : undefined}
                      tituloDoConteudo={arquivo ? arquivo.name : comprovante?.nome}
                      fixo={arquivo || comprovante ? 'trocar' : undefined}
                      onRemover={arquivo ? () => setArquivo(null) : undefined} />
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
                  É o saldo real do banco no início do dia 1º do mês escolhido. Tudo o que a Conciliação calcula parte daqui.
                </p>
                {!nova && (
                  <p className={cn('mt-1.5 rounded-md bg-amber-50 px-2 py-1 text-[10px] leading-snug text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
                    mudaOSaldoInicial(diff) && 'font-semibold')} data-testid="aviso-saldo-inicial">{FRASE_AVISO_SALDO}</p>
                )}
              </BlocoFormulario>
              )}
              <BlocoFormulario titulo="Efeito na Conciliação" className="hidden min-[820px]:flex" testId="bloco-efeito-conciliacao">
                <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2.5 gap-y-0.5 text-[10px]">
                  <dt className="whitespace-nowrap text-muted-foreground">Conciliação desde</dt>
                  <dd className="whitespace-nowrap text-[9px] font-medium tabular-nums">
                    {form.saldoEm ? formatIsoToBr(form.saldoEm) : <span className="font-normal text-muted-foreground">a data do saldo</span>}
                  </dd>
                  {!nova && (<>
                    <dt className="whitespace-nowrap text-muted-foreground">Meses conciliados</dt>
                    <dd className="whitespace-nowrap font-medium tabular-nums" data-testid="meses-conciliados">
                      {efeito ? efeito.meses : <span className="font-normal text-muted-foreground">{mesInicio ? 'lendo…' : 'sem início'}</span>}
                    </dd>
                    <dt className="whitespace-nowrap text-muted-foreground">Último saldo conferido</dt>
                    <dd className="whitespace-nowrap text-[9px] font-medium tabular-nums">
                      {efeito?.ultimo ? dataBr(saldoDoUltimo.data?.saldo_data ?? fimDoMes(efeito.ultimo)) : <span className="font-normal text-muted-foreground">{efeito ? 'nenhum' : ''}</span>}
                    </dd>
                    {efeito?.ultimo && (<>
                      <dt className="whitespace-nowrap text-muted-foreground">Saldo em {dataBr(saldoDoUltimo.data?.saldo_data ?? fimDoMes(efeito.ultimo))}</dt>
                      <dd className="whitespace-nowrap font-medium tabular-nums">{saldoDoUltimo.data?.saldo_final != null ? brl(Number(saldoDoUltimo.data.saldo_final)) : ''}</dd>
                    </>)}
                  </>)}
                </dl>
              </BlocoFormulario>
            </div>
          )}

          {aba === 'importacao' && (<>
            {ver ? (
              <div className="shrink-0 rounded-md bg-card px-3 py-1" data-testid="ficha-conta-ver">
                <FichaDaContaVer aba="importacao" form={form} nomes={nomesDaFicha} faltas={faltasDaFicha} />
              </div>
            ) : (
            <BlocoFormulario titulo="Como a conta é reconhecida na importação" dica="nomes que aparecem no extrato ou na planilha" testId="bloco-reconhecimento">
              <div className="flex min-h-[24px] flex-wrap items-center gap-1 rounded-md border bg-card px-1 py-0.5" data-testid="nomes-reconhecimento">
                {form.nomesReconhecimento.map(n => (
                  <span key={n} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-primary/10 px-2 text-[10px] text-primary">
                    {n}
                    <button type="button" aria-label={`Tirar ${n}`} className="text-muted-foreground hover:text-foreground"
                      onClick={() => muda('nomesReconhecimento', form.nomesReconhecimento.filter(x => x !== n))}>✕</button>
                  </span>
                ))}
                <input value={novoNome} onChange={e => setNovoNome(e.target.value)} placeholder="+ nome" data-testid="novo-nome-reconhecimento"
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); adicionarNome(); } }} onBlur={adicionarNome}
                  className="h-[20px] min-w-[80px] flex-1 bg-transparent px-1 text-[10px] outline-none placeholder:text-muted-foreground" />
              </div>
              <div className={cn(GRADE_FORMULARIO, 'mt-1.5 grid-cols-3')}>
                <div className="min-w-0">
                  <Rotulo texto="Formato do extrato" />
                  <Segmentado altura={24} fonte={10} valor={(form.formato ?? '') as FormatoNaTela} onEscolher={v => muda('formato', v)} opcoes={FORMATOS} />
                </div>
                {(form.tipo === 'cc' || form.tipo === 'inv') && (
                  <div className="col-span-2 min-w-0">
                    <Rotulo texto={form.tipo === 'inv' ? 'Conta corrente onde esta vive' : 'Conta de investimento que vive dentro desta'} />
                    <SearchableSelect value={form.contaVinculada || SEM_VINCULO} onValueChange={v => muda('contaVinculada', v === SEM_VINCULO ? '' : v)}
                      options={opcoesVinculo} semTodos allValue={SEM_VINCULO} allLabel="Nenhuma" placeholder="Nenhuma" dense triggerClassName={CAMPO} />
                  </div>
                )}
              </div>
              <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
                {form.formato === 'sem_extrato' ? FRASE_SEM_EXTRATO : 'A conta de investimento aparece separada na Conciliação e somada nos saldos por conta.'}
              </p>
            </BlocoFormulario>
            )}
            <BlocoFormulario titulo="Uso da conta" className="min-h-0 flex-1" testId="bloco-uso">
              <div className="min-h-0 flex-1 overflow-auto rounded-md border">
                <table className="w-full border-separate border-spacing-0 text-[10px]">
                  <thead><tr className="sticky top-0 bg-muted text-left text-[9.5px] text-muted-foreground">
                    <th className="h-[21px] border-b px-1.5 font-semibold">O quê</th><th className="h-[21px] border-b px-1.5 text-right font-semibold">Quantos</th>
                    <th className="h-[21px] border-b px-1.5 font-semibold">Primeiro</th><th className="h-[21px] border-b px-1.5 font-semibold">Último</th>
                  </tr></thead>
                  <tbody>
                    {semUso
                      ? <tr><td colSpan={4} className="h-[21px] px-1.5 text-muted-foreground">{conta && painel.isLoading ? 'lendo…' : 'A conta ainda não tem uso.'}</td></tr>
                      : usoLinhas.map(([o, u]) => (
                        <tr key={o}>
                          <td className="h-[21px] whitespace-nowrap border-b px-1.5">{o}</td>
                          <td className="h-[21px] whitespace-nowrap border-b px-1.5 text-right tabular-nums">{(u?.quantos ?? 0).toLocaleString('pt-BR')}</td>
                          <td className="h-[21px] whitespace-nowrap border-b px-1.5 text-[9px] tabular-nums">{dataBr(u?.primeiro)}</td>
                          <td className="h-[21px] whitespace-nowrap border-b px-1.5 text-[9px] tabular-nums">{dataBr(u?.ultimo)}</td>
                        </tr>))}
                  </tbody>
                </table>
              </div>
            </BlocoFormulario>
          </>)}
        </CorpoFormulario>
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t bg-card px-3 py-1.5">
          <span className={cn('uma-linha-que-rola min-w-0 flex-1 text-[10px]', erro ? 'text-destructive' : 'text-muted-foreground')} title={rodapeTexto}
            data-testid="rodape-conta">{rodapeTexto}</span>
          {ver ? (<>
            <Button variant="outline" size="sm" className={CLASSE_REGUA.controle} onClick={onFechar} data-testid="fechar-conta">Fechar</Button>
            <Button size="sm" className={CLASSE_REGUA.controle} onClick={() => setModo('editar')} data-testid="editar-conta">Editar</Button>
          </>) : (<>
            <Button variant="outline" size="sm" className={CLASSE_REGUA.controle} onClick={cancelarEdicao} data-testid="cancelar-conta">Cancelar</Button>
            <Button size="sm" className={CLASSE_REGUA.controle} onClick={() => void salvar()} disabled={gravando || faltas.length > 0 || nadaMudou}
              title={faltas.length > 0 ? `Falta: ${faltas.join(', ')}` : undefined} data-testid="salvar-conta">
              {gravando ? 'Salvando…' : nova ? 'Criar' : 'Salvar'}
            </Button>
          </>)}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** P58 — a resposta de `fn_conta_bancaria_efeito_conciliacao`, lida sem cast. `ultimo` = 'AAAA-MM' (ou nulo). */
export interface EfeitoDaConciliacao { meses: number; ultimo: string | null; saldoData: string | null; saldoFinal: number | null }
export function lerEfeitoDaConciliacao(r: unknown): EfeitoDaConciliacao {
  const o = r && typeof r === 'object' ? r : {};
  const txt = (k: string) => { const v: unknown = Reflect.get(o, k); return typeof v === 'string' && v ? v : null; };
  const n: unknown = Reflect.get(o, 'saldo_final');
  return { meses: Number(Reflect.get(o, 'meses')) || 0, ultimo: txt('ultimo'), saldoData: txt('saldo_data'), saldoFinal: n == null ? null : Number(n) };
}
async function efeitoDaConciliacaoDoBanco(contaId: string): Promise<unknown> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado: o `.rpc` do repo
  const { data, error } = await (supabase as any).rpc('fn_conta_bancaria_efeito_conciliacao', { p_conta_id: contaId });
  if (error) throw error;
  return data;
}
