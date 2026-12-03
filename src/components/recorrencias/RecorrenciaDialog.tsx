import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Repeat } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useFazenda } from '@/contexts/FazendaContext';
import { useFinanceiroV2 } from '@/hooks/useFinanceiroV2';
import { FazendaSelect } from '@/components/shared/FazendaSelect';
import { FavorecidoSelect } from '@/components/shared/FavorecidoSelect';
import { ClassificacaoLancamento, atividadeValida, type ClassificacaoValor } from '@/components/shared/ClassificacaoLancamento';
import { escopoDoSubcentro } from '@/lib/financeiro/escopoDoSubcentro';
import { DiaVencimentoGrade } from './DiaVencimentoGrade';
import { ContaBancariaSelect } from '@/components/shared/ContaBancariaSelect';
import {
  resumoVivo, primeiroVencimentoDe, mesDoFatoDe, propagarRecorrencia, mudouOQueSePropaga, geraAoSalvarAEdicao, gerarRecorrencia,
  foraDaVigencia, vigenciaEncolheu,
  type Recorrencia, type MesDoFato, type ResultadoPropagacao, type PayloadDaRegra, type ForaDaVigencia,
} from '@/hooks/useRecorrencias';
import { ForaDaVigenciaDialog } from './ForaDaVigenciaDialog';
import { Segmentado } from '@/components/ui/segmentado';
import { BlocoFormulario, REGUA_CAMPO } from '@/components/ui/bloco-formulario';
import { Checkbox } from '@/components/ui/checkbox';
import { EXPLICACAO_A_CONFIRMAR, ROTULO_TIPO } from '@/lib/financeiro/recorrenciasDoMes';
import { PropagarRecorrenciaDialog } from './PropagarRecorrenciaDialog';
import { GeradoAposSalvarDialog, type EstadoDoGerado } from './GeradoAposSalvarDialog';
import { cn } from '@/lib/utils';
import { CampoMoeda } from '@/components/ui/campo-moeda';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Ajuda } from '@/components/ui/ajuda';
import { useFormasPagamento } from '@/hooks/useFormasPagamento';
import { SeletorDeForma } from '@/components/financeiro-v2/SeletorDeForma';
import { MesDaVigencia } from './MesDaVigencia';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { lerRegraDaConta, ROTULO_DO_LADO, type LadoDoLivro } from '@/lib/financeiro/livroCaixa';
import { aplicarAtalho, atalhoDe, ATALHOS_DA_VIGENCIA, fraseDaVigencia, mesesDaVigencia, rotuloDoMes, type AtalhoDaVigencia } from '@/lib/financeiro/vigenciaDaRecorrencia';
import { NovoFornecedorDialog } from '@/components/financeiro-v2/NovoFornecedorDialog';

/** As duas respostas. O rótulo diz o QUE, o exemplo diz QUANDO usar. */
const OPCOES_MES_DO_FATO: readonly { valor: MesDoFato; rotulo: string; exemplo: string }[] = [
  { valor: 'proprio',  rotulo: 'Do próprio mês', exemplo: 'assinaturas, mensalidades, honorários' },
  { valor: 'anterior', rotulo: 'Do mês anterior', exemplo: 'água, luz, telefone — consumo medido' },
];


/**
 * RecorrenciaDialog — o cadastro da REGRA, não do lançamento.
 * FIN-RECORRENCIA-01, Tempo 1.
 *
 * ⚠ OS SELETORES SÃO OS DA CASA, e é o mesmo motivo do criar-da-linha: a regra
 * herda fazenda, favorecido, classificação, conta e safra, e o operador já sabe
 * escolher cada um desses no modal de lançamento. Construir seletores próprios
 * daria dois jeitos de escolher a mesma coisa.
 *
 * ⚠ AS TRÊS DATAS SÃO A ÂNCORA, E NÃO HÁ CAMPO DE DESLOCAMENTO. "Competência do
 * 1º" e "Vencimento do 1º" declaram a relação; a distância entre elas é o que a
 * geração preserva mês a mês. Um campo "pagar N meses depois" seria uma terceira
 * cópia da mesma verdade, e o dia em que discordasse das datas ninguém saberia
 * qual das duas manda.
 *
 * ⚠ O RESUMO VIVO É A EXPLICAÇÃO QUE SUBSTITUI O CAMPO AUSENTE. Sem ele, a
 * relação entre as três datas fica implícita e o operador só descobre o
 * deslocamento depois de gerar. A frase o diz antes de gravar.
 */
interface Props {
  /** Ausente = criar. Presente = editar aquela regra. */
  recorrencia?: Recorrencia | null;
  clienteId: string | null;
  aoFechar: () => void;
  aoSalvar: () => void | Promise<void>;
}

/* RECORRENCIA-MODAL-02 (lote 114650) — os tipos de documento que a recorrência aceita (o CHECK da coluna). A FORMA vem do catálogo único (useFormasPagamento + SeletorDeForma, Code 2). */
export const TIPOS_DE_DOCUMENTO_DA_RECORRENCIA = ['Nota Fiscal', 'Fatura', 'Recibo', 'Contrato', 'Folha de Pagamento', 'Outros'] as const;

export function RecorrenciaDialog({ recorrencia, clienteId, aoFechar, aoSalvar }: Props) {
  const { fazendas } = useFazenda();
  const {
    classificacoes, contasBancarias, safras,
    loadClassificacoes, loadContas, loadSafras, criarFornecedor,
  } = useFinanceiroV2();

  useEffect(() => {
    /* FORN-SELETOR-PADRAO-01 fatia 2a — a lista de fornecedores é do leitor único (o seletor a lê); este diálogo não a carrega mais */
    void loadClassificacoes(); void loadContas(); void loadSafras();
  }, [loadClassificacoes, loadContas, loadSafras]);

  const ed = recorrencia ?? null;
  const [descricao, setDescricao] = useState(ed?.descricao ?? '');
  const [fazendaId, setFazendaId] = useState(ed?.fazendaId ?? '');
  const [favorecidoId, setFavorecidoId] = useState(ed?.favorecidoId ?? '');
  const [contaId, setContaId] = useState(ed?.contaBancariaId ?? '');
  /**
   * A CLASSIFICAÇÃO É A DO LANÇAMENTO — PR-FIN-RECORRENCIA-MODAL-01. O mesmo `ClassificacaoLancamento`:
   * atividade primeiro, subcentro filtrado por ela, safra sugerida pela data. Era um `PlanoSubcentroSelect` sozinho,
   * com a lista inteira misturada, e uma safra sem sugestão — a segunda forma de classificar.
   * ⚠ A REGRA GRAVA SÓ `subcentro` E `safra_id` (a `financeiro_recorrencias` não tem cultura, fase, escopo nem chave
   * do plano), e por isso Cultura e Fase ficam ocultas (`ocultarCulturaFase`). A atividade não se grava: na edição
   * ela sai do subcentro (`escopoDoSubcentro`), assim que as classificações carregam.
   * ⚠ O `onChange` RECEBE O UPDATER E O ENTREGA AO `useState` — nunca `fn(value)` aqui (lição do PAR-01a-ii-fix1).
   */
  const [classificacao, setClassificacao] = useState<ClassificacaoValor>({
    atividade: null, safra_id: ed?.safraId ?? '', cultura: '', fase: '', subcentro: ed?.subcentro ?? '',
    macro_custo: '', grupo_custo: '', centro_custo: '', escopo_negocio: '', plano_conta_id: null,
  });
  const subcentro = classificacao.subcentro;
  const safraId = classificacao.safra_id;
  /* Na edição, a atividade e o resumo Macro › Grupo › Centro vêm do plano, quando ele chega. Só preenche o que
     está vazio: depois que o operador mexe, a escolha é dele. */
  useEffect(() => {
    if (!classificacao.subcentro || classificacao.atividade || classificacoes.length === 0) return;
    const alvo = classificacao.subcentro.trim().toLowerCase();
    const cls = classificacoes.find((c) => (c.subcentro || '').trim().toLowerCase() === alvo);
    setClassificacao((c) => (c.atividade ? c : {
      ...c,
      atividade: atividadeValida(escopoDoSubcentro(classificacoes, c.subcentro)),
      macro_custo: cls?.macro_custo ?? c.macro_custo,
      grupo_custo: cls?.grupo_custo ?? c.grupo_custo,
      centro_custo: cls?.centro_custo ?? c.centro_custo,
      escopo_negocio: cls?.escopo_negocio ?? c.escopo_negocio,
      plano_conta_id: cls?.id ?? c.plano_conta_id,
    }));
  }, [classificacoes, classificacao.subcentro, classificacao.atividade]);
  const [fornecedorSearch, setFornecedorSearch] = useState('');
  const [novoFornecedorAberto, setNovoFornecedorAberto] = useState(false);
  const [formaPgto, setFormaPgto] = useState(ed?.formaPagamento ?? '');
  const [observacao, setObservacao] = useState(ed?.observacao ?? '');
  /* ⚠ O SINAL VIVE NO VALOR, e o tipo DERIVA dele — a mesma doutrina da tabela,
     onde `tipo_operacao` acompanha `valor_base`. Dois campos para o mesmo fato
     poderiam discordar; aqui o operador escolhe "Saída" e o valor recebe o
     sinal, ou digita negativo e o seletor acompanha. */
  const [ehSaida, setEhSaida] = useState((ed?.valorBase ?? -1) < 0);
  const [valorTexto, setValorTexto] = useState(ed ? String(Math.abs(ed.valorBase)).replace('.', ',') : '');
  /* REC-VALOR-CERTO-01 — dois atributos da REGRA: o valor é certo ou a confirmar (`tipo_valor`), e é folha de pagamento.
     Trocá-los não altera lançamento nenhum e não abre o Propagar (`mudouOQueSePropaga`). Novo nasce "Certo", sem folha. */
  const [valorAConfirmar, setValorAConfirmar] = useState(ed?.valorAConfirmar ?? false);
  const [folha, setFolha] = useState(ed?.folha ?? false);
  const [diaVencimento, setDiaVencimento] = useState(String(ed?.diaVencimento ?? 10));
  const [dataInicio, setDataInicio] = useState(ed?.dataInicio?.slice(0, 10) ?? '');
  /* ⚠ O VENCIMENTO DO 1º DEIXOU DE SER CAMPO. Ele é DERIVADO do cartão no
     submit — a âncora do banco continua sendo as duas datas, mas o operador
     responde de que mês é a conta, não digita a distância. Ao editar, o caminho
     de volta lê o cartão da regra já gravada. */
  const [mesDoFato, setMesDoFato] = useState<MesDoFato>(
    ed ? mesDoFatoDe(ed.dataInicio, ed.primeiroVencimento) : 'anterior',
  );
  const [dataFim, setDataFim] = useState(ed?.dataFim?.slice(0, 10) ?? '');
  /* RECORRENCIA-MODAL-02 — o tipo de documento (lote 114650) e o "sem fim" (lote 114660: a data_fim vira o horizonte que anda) */
  const [tipoDocumento, setTipoDocumento] = useState(ed?.tipoDocumento ?? '');
  const [semFim, setSemFim] = useState(ed?.semFim ?? false);
  /* FORMA-PAGAMENTO-PADRAO-01 (Code 2, fa43410a) — o leitor único do catálogo; o seletor é o SeletorDeForma */
  const { formas } = useFormasPagamento();
  const hoje = hojeLocal();
  /* o fim da safra escolhida (o atalho "Até o fim da safra") */
  const [fimDaSafra, setFimDaSafra] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    if (!classificacao.safra_id) { setFimDaSafra(null); return; }
    void (async () => {
      try {
        const { data } = await (supabase as any).from('financeiro_safras').select('data_fim').eq('id', classificacao.safra_id).maybeSingle();
        if (vivo) setFimDaSafra(typeof data?.data_fim === 'string' ? data.data_fim : null);
      } catch { if (vivo) setFimDaSafra(null); }
    })();
    return () => { vivo = false; };
  }, [classificacao.safra_id]);
  const [atalho, setAtalho] = useState<AtalhoDaVigencia>(() => (ed ? atalhoDe(ed.dataInicio ?? '', ed.dataFim ?? '', ed.semFim, null) : 'escolher'));
  const escolherAtalho = (a: AtalhoDaVigencia) => {
    setAtalho(a);
    const r = aplicarAtalho(a, { inicio: dataInicio, hoje, fimDaSafra });
    if (!r) { setSemFim(false); return; }
    setDataInicio(r.inicio); setDataFim(r.fim); setSemFim(r.semFim);
  };
  /* Editar: os meses JÁ GERADOS (competência → status), para a régua pintá-los de verde e a frase dizer o que fica */
  const [jaGerados, setJaGerados] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    let vivo = true;
    if (!ed?.id) return;
    void (async () => {
      let data: { data_competencia: string | null; status_transacao: string | null }[] | null = null;
      try { ({ data } = await supabase.from('financeiro_lancamentos_v2').select('data_competencia, status_transacao').eq('recorrencia_id', ed.id).eq('cancelado', false)); } catch { data = null; }
      if (!vivo) return;
      const m = new Map<string, string>();
      for (const l of data ?? []) if (l.data_competencia) m.set(l.data_competencia.slice(0, 7), l.status_transacao ?? 'previsto');
      setJaGerados(m);
    })();
    return () => { vivo = false; };
  }, [ed?.id]);
  /* D1 — o Livro Caixa é LEITURA, pela regra da conta (a mesma da vw_fin_livro_caixa) */
  const [livro, setLivro] = useState<{ lado: LadoDoLivro; motivo: string } | null>(null);
  useEffect(() => {
    let vivo = true;
    if (!clienteId || !classificacao.plano_conta_id) { setLivro(null); return; }
    void lerRegraDaConta(clienteId, classificacao.plano_conta_id).then((r) => { if (vivo) setLivro(r); }, () => { if (vivo) setLivro(null); });
    return () => { vivo = false; };
  }, [clienteId, classificacao.plano_conta_id]);
  const [salvando, setSalvando] = useState(false);
  /* A regra já gravada, esperando a decisão de até onde alcançar o que ela gerou. */
  const [propagar, setPropagar] = useState<{ previa: ResultadoPropagacao | null; recusa: string | null; geraDepois: boolean } | null>(null);
  /* O que o gerar-ao-salvar respondeu (RECORRENCIA-GERA-A-VIGENCIA-INTEIRA-01, parte 2): fica ESCRITO até o Fechar. */
  const [gerado, setGerado] = useState<EstadoDoGerado | null>(null);
  /* P154 — a vigência ENCOLHEU: depois de gravar (e de propagar e gerar), a prévia do banco dos previstos que ficaram fora. */
  const [limparDepois, setLimparDepois] = useState(false);
  const [fora, setFora] = useState<{ previa: ForaDaVigencia | null; carregando: boolean; erro: string | null } | null>(null);

  /**
   * O ÚLTIMO PASSO DO SALVAR quando a vigência encolheu (P154): a simulação de `fn_recorrencia_fora_da_vigencia`. Nada fora = fecha
   * como sempre; algo fora = a prévia (cancelar os previstos ou deixar como está). A regra JÁ ESTÁ GRAVADA nos dois casos.
   */
  const limparOuFechar = async (id: string) => {
    setFora({ previa: null, carregando: true, erro: null });
    const r = await foraDaVigencia(id, false, true);
    if ('erro' in r) { setFora({ previa: null, carregando: false, erro: r.erro }); return; }
    if (r.dados.cancela.length === 0 && r.dados.naoMexe.length === 0) { setFora(null); aoFechar(); return; }
    setFora({ previa: r.dados, carregando: false, erro: null });
  };

  /**
   * O ÚLTIMO PASSO DO SALVAR, quando a vigência ficou mais larga: a MESMA `fn_recorrencia_gerar` do "Gerar lançamentos", sem
   * teto (`ate` nulo = até o fim da vigência). Nenhuma segunda regra de geração. A lista relê logo depois, com o diálogo
   * do resultado ainda aberto.
   */
  const gerarAposSalvar = async (id: string) => {
    setGerado({ rodando: true, resposta: null, erro: null });
    const r = await gerarRecorrencia(id, null, false);
    setGerado({ rodando: false, resposta: r.ok ? r : null, erro: r.ok ? null : (r.erro ?? 'O banco recusou a geração.') });
    await aoSalvar();
  };

  /**
   * ADMINISTRATIVO NÃO TEM SAFRA — FIN-SAFRA-ADM-01, agora também na regra.
   *
   * ⚠ AQUI SÓ O PLANO DECIDE. O modal de lançamento tem o card de Atividade e por isso
   * pergunta aos dois; a recorrência não tem card, então a única fonte é o escopo da linha
   * do plano do subcentro escolhido.
   * ⚠ E QUEM GARANTE É O TRIGGER, não esta linha. Desde o FIN-SAFRA-ADM-03 o
   * `resolve_classificacao_from_plano` zera a safra de qualquer lançamento administrativo —
   * inclusive os que a propagação escrever. O front avisa para o operador não gravar uma
   * regra que promete uma safra que os lançamentos nunca terão.
   */
  const ehAdministrativo = escopoDoSubcentro(classificacoes, subcentro, classificacao.escopo_negocio) === 'administrativo'
    || classificacao.atividade === 'administrativo';

  const valorNum = Number(valorTexto.replace(/\./g, '').replace(',', '.')) || 0;
  /* Uma conta só, usada pela frase E pela gravação: se divergissem, a tela
     prometeria uma data e o banco guardaria outra. */
  const primeiroVenc = dataInicio
    ? primeiroVencimentoDe(dataInicio, Number(diaVencimento) || 1, mesDoFato)
    : '';
  const resumo = resumoVivo(dataInicio, primeiroVenc, dataFim);
  const meses = mesesDaVigencia(dataInicio, dataFim, Number(diaVencimento) || 1, mesDoFato);
  const frase = fraseDaVigencia(meses, Number(diaVencimento) || 1, mesDoFato, valorNum, semFim);
  const gerou = meses.filter((m) => jaGerados.has(m.competencia.slice(0, 7)));
  const aGerar = meses.length - gerou.length;
  const realizados = gerou.filter((m) => ['realizado', 'conciliado'].includes(jaGerados.get(m.competencia.slice(0, 7)) ?? '')).length;
  /* D2 — o DRE é LEITURA, pelo plano (o subcentro decide, como no lançamento) */
  const dreDoPlano = classificacoes.find((c) => (c.subcentro || '').trim().toLowerCase() === (subcentro || '').trim().toLowerCase())?.compoe_dre;
  const contaNome = contasBancarias.find((c) => c.id === contaId);
  const fazendaNome = fazendas.find((f) => f.id === fazendaId)?.nome ?? '';
  const formaEscolhida = formas.find((f) => f.nome === formaPgto);

  /* ⚠ UMA FRASE, TRÊS USOS: `disabled`, `title` e a dica do rodapé. */
  const impedimento: string | null =
    !descricao.trim() ? 'A descrição identifica a regra na lista.'
    : !fazendaId ? 'Escolha a fazenda — o lançamento gerado pertence a uma.'
    : !contaId ? 'Escolha a conta bancária.'
    : !subcentro ? 'Escolha a classificação.'
    : valorNum <= 0 ? 'O valor precisa ser maior que zero — o sinal vem do tipo.'
    : !dataInicio || !dataFim ? 'O início e o fim formam a âncora: sem eles não há o que repetir.'
    : dataFim.slice(0, 7) < dataInicio.slice(0, 7) ? 'A última competência não pode ser antes da primeira.'
    : null;

  const salvar = async () => {
    if (impedimento || !clienteId) return;
    /**
     * ⚠ SINAL TROCADO COM GERADOS EXISTENTES NÃO SALVA — FIN-RECORR-PROPAGA-01 (ajuste).
     *
     * A RPC já recusava a PROPAGAÇÃO, e isso não bastava: a regra salva de qualquer forma, e
     * o estrago não é a divergência, é a próxima geração. Uma regra que virou Entrada com
     * quatro lançamentos de Saída gerados cria os de Entrada ao lado dos antigos — o mês
     * aparece dobrado, com sinais opostos, e nada na tela diz que foram a mesma conta.
     * ⚠ COM ZERO GERADOS O SINAL MUDA À VONTADE: não há com o que divergir, e uma regra
     * recém-criada que nasceu no tipo errado tem de poder ser corrigida.
     * ⚠ A RECUSA DA RPC CONTINUA, como segunda barreira: esta checagem lê `ed.gerados`, que é
     * a contagem da última carga da lista; a da RPC é feita na transação, com `FOR UPDATE`.
     */
    if (ed && (ed.valorBase < 0) !== ehSaida && ed.gerados > 0) {
      toast.error(
        'Trocar entrada por saída exige nova recorrência. Cancele esta regra e crie outra; '
        + `os ${ed.gerados} lançamentos gerados ficam como estão.`,
      );
      return;
    }
    setSalvando(true);
    try {
      const payload: PayloadDaRegra = {
        cliente_id: clienteId,
        fazenda_id: fazendaId,
        descricao: descricao.trim(),
        favorecido_id: favorecidoId || null,
        conta_bancaria_id: contaId,
        subcentro,
        /* O trigger zeraria de qualquer forma; mandar já nulo evita gravar na REGRA uma
           safra que nenhum lançamento dela vai ter. */
        safra_id: ehAdministrativo ? null : (safraId || null),
        forma_pagamento: formaPgto || null,
        observacao: observacao.trim() || null,
        /* ⚠ O SINAL É O ÚNICO CANAL, e `tipo_operacao` NÃO entra no payload: a
           coluna é GENERATED ALWAYS no banco
           (`CASE WHEN valor_base > 0 THEN '1-Entradas' ELSE '2-Saídas' END`), e
           mandá-la — ainda que com o valor certo — faz o Postgres recusar o
           insert inteiro: "cannot insert a non-DEFAULT value into column
           tipo_operacao". O tooltip do campo já prometia que o sinal vem do
           Tipo ao lado; era a gravação que não cumpria. */
        valor_base: ehSaida ? -Math.abs(valorNum) : Math.abs(valorNum),
        dia_vencimento: Number(diaVencimento) || 1,
        data_inicio: dataInicio,
        primeiro_vencimento: primeiroVenc,
        data_fim: dataFim,
        tipo_valor: valorAConfirmar ? 'estimado' : 'exato',
        folha,
        tipo_documento: tipoDocumento || null,
        sem_fim: semFim,
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- idioma documentado
      const q = (supabase as any).from('financeiro_recorrencias');
      const { error } = ed ? await q.update(payload).eq('id', ed.id) : await q.insert(payload);
      /* A mensagem do Postgres nomeia o invariante violado — as CHECKs da tabela
         cuidam de dia válido, período coerente e periodicidade. */
      if (error) { toast.error(error.message ?? 'O banco recusou a regra.'); return; }
      toast.success(ed ? 'Recorrência atualizada.' : 'Recorrência criada.');
      /* ⚠ SÓ A EDIÇÃO PROPAGA. Uma regra recém-criada não gerou nada — perguntar "até onde
         propagar?" sobre zero lançamentos seria um passo a mais para dizer "nenhum".
         ⚠ E A SIMULAÇÃO USA `'futuros'`, não `'nenhum'`: é o escopo que faz a RPC recusar
         sinal trocado ANTES de escrever. A recusa chega aqui como erro e vira a mensagem do
         diálogo — a regra já está salva, e não se chama de novo. */
      /* ⚠ REC-VALOR-CERTO-01 — TROCAR SÓ O TIPO DO VALOR OU A FOLHA NÃO PROPAGA: são atributos da regra, nenhum lançamento os
         tem. A pergunta "até onde propagar?" só aparece quando mudou algo que o Propagar leva aos lançamentos. */
      /* ⚠ RECORRENCIA-GERA-A-VIGENCIA-INTEIRA-01, parte 2 — A ORDEM É: gravar a regra → propagar (se houver, pelo escopo que o
         operador escolher) → GERAR POR ÚLTIMO. O propagar pode mover a competência de lançamento que já existe; gerar antes
         criaria lançamento numa competência para onde outro ainda vai ser movido. */
      const geraDepois = !!ed && geraAoSalvarAEdicao(ed, payload);
      /* P154 — encolheu: limpa POR ÚLTIMO (depois do propagar e do gerar), só com a prévia do banco. */
      const limpa = !!ed && vigenciaEncolheu(ed, payload);
      setLimparDepois(limpa);
      if (ed && mudouOQueSePropaga(ed, payload)) {
        const sim = await propagarRecorrencia(ed.id, 'futuros', true);
        if (!sim.ok) { setPropagar({ previa: null, recusa: sim.erro ?? 'O banco recusou a propagação.', geraDepois }); return; }
        if (sim.dados && sim.dados.futuros + sim.dados.passados > 0) {
          setPropagar({ previa: sim.dados, recusa: null, geraDepois });
          return;
        }
      }
      if (ed && geraDepois) { await gerarAposSalvar(ed.id); return; }
      await aoSalvar();
      if (ed && limpa) { await limparOuFechar(ed.id); return; }
      aoFechar();
    } finally {
      setSalvando(false);
    }
  };

  /* ⚠ O DIÁLOGO DA PROPAGAÇÃO SUBSTITUI ESTE, não o cobre: a regra já foi gravada, e deixar
     o formulário visível atrás convidaria a editá-lo de novo sobre um estado já salvo. */
  if (fora && ed) {
    return (
      <ForaDaVigenciaDialog modo="encurtada" descricao={descricao.trim()} previa={fora.previa} carregando={fora.carregando} erro={fora.erro}
        aoFechar={aoFechar}
        aoConfirmar={async () => {
          const r = await foraDaVigencia(ed.id, false, false);
          if ('erro' in r) { setFora((f) => (f ? { ...f, erro: r.erro } : f)); return; }
          await aoSalvar();
          aoFechar();
        }} />
    );
  }
  if (gerado) {
    return <GeradoAposSalvarDialog descricao={descricao.trim()} estado={gerado}
      aoFechar={() => { if (limparDepois && ed) { setGerado(null); void limparOuFechar(ed.id); return; } aoFechar(); }} />;
  }
  if (propagar) {
    return (
      <PropagarRecorrenciaDialog
        recorrenciaId={ed?.id ?? ''}
        descricao={descricao.trim()}
        previa={propagar.previa}
        recusa={propagar.recusa}
        geraDepois={propagar.geraDepois}
        /* ⚠ QUALQUER SAÍDA do propagar (Propagar, "Não propagar", Fechar, X) passa por aqui — a regra já está gravada, como
           sempre — e, com a vigência mais larga, o gerar roda DEPOIS dela, com o resultado escrito. */
        aoFechar={() => {
          const gera = propagar.geraDepois && !!ed;
          /* P160 — o Propagar avisou competência FORA da vigência: a prévia do P154 roda por último também (nada fora = fecha). */
          const proj = propagar.previa?.competencia?.projecao;
          const limpa = limparDepois || !!proj && (proj.futuros.foraDaVigencia.length > 0 || proj.todos.foraDaVigencia.length > 0);
          if (limpa) setLimparDepois(true);
          setPropagar(null);
          if (gera && ed) { void gerarAposSalvar(ed.id); return; }
          void (async () => { await aoSalvar(); if (limpa && ed) { await limparOuFechar(ed.id); return; } aoFechar(); })();
        }}
      />
    );
  }

  const LBL = 'text-[9.5px] text-muted-foreground';
  const TITULO_BLOCO = 'mb-0.5 text-[11px] font-bold leading-[14px] text-foreground';
  const BLOCO = 'rounded-md border border-border bg-card px-2.5 py-1.5';
  const moedaBr = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const linhaResumo = (rotulo: string, valor: string, testid?: string) => (
    <div className="flex items-start justify-between gap-2 py-px text-[10px]" data-testid={testid}>
      <span className="flex-none text-muted-foreground">{rotulo}</span><span className="min-w-0 break-words text-right">{valor || '—'}</span>
    </div>
  );
  return (
    <>
    <Dialog open onOpenChange={o => !o && aoFechar()}>
      {/* RECORRENCIA-MODAL-02 (mock v1 aprovado, D1–D5) — NO PADRÃO DO MODAL DO LANÇAMENTO: cabeçalho navy, os blocos à esquerda, o Resumo de
          240 px à direita, o rodapé com a frase do que falta. Altura fixa pela tela; nada rola a 1168 (só o corpo, em janela baixa). */}
      <DialogContent className="flex h-[min(728px,calc(100dvh-32px))] w-[min(1024px,calc(100vw-32px))] max-w-none flex-col gap-0 overflow-hidden p-0 text-[11px] [&>button.absolute]:top-2 [&>button.absolute]:text-primary-foreground [&>button.absolute]:opacity-90" data-testid="recorrencia-dialogo">
        <DialogHeader className="shrink-0 bg-primary px-4 py-2 pr-12 text-left text-primary-foreground">
          <DialogTitle className="flex items-baseline gap-2 text-[13px] font-semibold leading-tight text-primary-foreground">
            <Repeat className="h-3.5 w-3.5 self-center" />
            {ed ? 'Editar recorrência' : 'Nova recorrência'}
            <span className="text-[10px] font-normal opacity-80">· a regra que gera os previstos de cada mês</span>
          </DialogTitle>
          <DialogDescription className="sr-only">A recorrência é uma regra: ela não é um lançamento, gera lançamentos previstos.</DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_240px] overflow-hidden">
          <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto bg-muted p-1.5" data-testid="corpo-da-recorrencia">
            {/* IDENTIFICAÇÃO — Descrição · Tipo · Valor base (R$) · O valor é ⓘ / Favorecido (+) · Conta · Fazenda */}
            <section className={BLOCO} data-testid="bloco-identificacao">
              <div className={TITULO_BLOCO}>Identificação</div>
              <div className="grid grid-cols-[minmax(0,1fr)_104px_120px_124px] gap-2">
                <div className="min-w-0"><Label className={LBL}>Descrição *</Label>
                  <Input value={descricao} onChange={e => setDescricao(e.target.value)} className="h-6 text-[10px]" placeholder="Telefone, internet, mão de obra" data-testid="rec-descricao" /></div>
                <div><Label className={LBL}>Tipo *</Label>
                  <Segmentado altura={24} fonte={10} valor={ehSaida ? 'saida' : 'entrada'} onEscolher={v => setEhSaida(v === 'saida')}
                    opcoes={[{ valor: 'saida', rotulo: 'Saída' }, { valor: 'entrada', rotulo: 'Entrada' }]} /></div>
                <div><Label className={LBL}>Valor base *</Label>
                  <CampoMoeda valor={valorNum || null} onChange={(n) => setValorTexto(n == null ? '' : String(Math.abs(n)).replace('.', ','))}
                    className="h-6 text-[10px]" title="Sempre positivo — o sinal vem do Tipo ao lado." /></div>
                <div><Label className={cn(LBL, 'flex items-center gap-1')}>O valor é * <Ajuda titulo="O valor é" oQueE="Certo: cada mês nasce com este valor. A confirmar: é estimativa até o valor do mês ser informado." porQue={EXPLICACAO_A_CONFIRMAR} comoFazer="Escolha A confirmar para conta que varia (energia, água); Certo para mensalidade fixa." /></Label>
                  <div data-testid="rec-tipo-do-valor"><Segmentado altura={24} fonte={10} valor={valorAConfirmar ? 'a_confirmar' : 'certo'} onEscolher={v => setValorAConfirmar(v === 'a_confirmar')}
                    opcoes={[{ valor: 'certo', rotulo: ROTULO_TIPO.certo, title: 'Valor certo: a conta de cada mês nasce com este valor' },
                      { valor: 'a_confirmar', rotulo: ROTULO_TIPO.a_confirmar, title: EXPLICACAO_A_CONFIRMAR }]} /></div></div>
              </div>
              <div className="mt-1 grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.9fr)] gap-2">
                <div className="min-w-0">
                  <FavorecidoSelect value={favorecidoId} onChange={setFavorecidoId} clienteId={clienteId} search={fornecedorSearch} onSearchChange={setFornecedorSearch}
                    onCriarNovo={() => setNovoFornecedorAberto(true)} label="Favorecido" triggerClassName="h-6 text-[10px]" novoButtonClassName="h-6 w-6" />
                </div>
                <div className="min-w-0"><Label className={LBL}>Conta *</Label>
                  <ContaBancariaSelect value={contaId} onValueChange={setContaId} contas={contasBancarias} showBankDetails="agencia" placeholder="Selecionar conta" className="h-6 text-[10px]" /></div>
                <div className="min-w-0">
                  <FazendaSelect value={fazendaId} onChange={setFazendaId} fazendas={fazendas} forcaAdministrativo={false} label="Fazenda *" hideAviso triggerClassName="h-6 text-[10px]" /></div>
              </div>
            </section>

            {/* CLASSIFICAÇÃO — o mesmo componente do lançamento (Atividade · Subcentro com Macro › Grupo › Centro · Safra sugerida pelo 1º venc.) */}
            <section className={BLOCO} data-testid="bloco-classificacao">
              <div className={TITULO_BLOCO}>Classificação</div>
              <ClassificacaoLancamento regua="linha" clienteId={clienteId} value={classificacao} onChange={setClassificacao} classificacoes={classificacoes}
                safras={safras} dataCompetencia={primeiroVenc || dataInicio} tipoOperacao={ehSaida ? '2-Saídas' : '1-Entradas'} ocultarCulturaFase />
            </section>

            {/* VIGÊNCIA — os atalhos · Início · Fim · Dia venc. · de qual mês · a FRASE · a RÉGUA dos meses (os já gerados em verde) */}
            <section className={BLOCO} data-testid="bloco-vigencia">
              <div className={cn(TITULO_BLOCO, 'flex items-center gap-1')}>Vigência <Ajuda titulo="Vigência" oQueE="Os meses de competência em que a regra gera um previsto." porQue="O Fim limita a COMPETÊNCIA, não o vencimento: com 'do mês anterior' o último pagamento cai depois do Fim — e está certo." comoFazer="Use um atalho ou escolha Início e Fim. Sem fim: a regra anda 12 meses à frente sozinha." /></div>
              <Label className={LBL}>Por quanto tempo</Label>
              <div data-testid="rec-atalhos"><Segmentado<AtalhoDaVigencia> altura={24} fonte={10} valor={atalho} onEscolher={escolherAtalho}
                opcoes={ATALHOS_DA_VIGENCIA.map((a) => ({ valor: a.valor, rotulo: a.rotulo, title: a.valor === 'fim_da_safra' && !fimDaSafra ? 'Escolha a safra na Classificação' : undefined }))} /></div>
              <div className="mt-1 grid grid-cols-[112px_112px_64px_minmax(0,1fr)] items-end gap-2">
                <div><Label className={LBL}>Início *</Label>
                  <MesDaVigencia rotulo="Início" value={dataInicio} hoje={hoje} fim={false} onChange={(v) => { setDataInicio(v); setAtalho('escolher'); setSemFim(false); }} /></div>
                <div><Label className={LBL}>Fim {semFim ? '(horizonte)' : '*'}</Label>
                  <MesDaVigencia rotulo="Fim" value={dataFim} hoje={hoje} fim disabled={semFim} onChange={(v) => { setDataFim(v); setAtalho('escolher'); setSemFim(false); }} /></div>
                <div><Label className={LBL}>Dia venc. *</Label>
                  <DiaVencimentoGrade value={Number(diaVencimento) || 1} onChange={(d) => setDiaVencimento(String(d))} className="h-6 text-[10px]" /></div>
                <div><Label className={cn(LBL, 'flex items-center gap-1')}>O que se paga é de qual mês? <Ajuda titulo="De qual mês" oQueE="De que mês é o fato que se paga (a competência)." porQue="A água consumida em agosto vence em setembro: o fato é agosto." comoFazer={OPCOES_MES_DO_FATO.map((o) => `${o.rotulo}: ${o.exemplo}`).join(' · ')} /></Label>
                  <Segmentado<MesDoFato> altura={24} fonte={10} valor={mesDoFato} onEscolher={setMesDoFato} opcoes={OPCOES_MES_DO_FATO.map((o) => ({ valor: o.valor, rotulo: o.rotulo, title: o.exemplo }))} /></div>
              </div>
              <p className="mt-1.5 min-h-[18px] rounded bg-primary/10 px-2 py-0.5 text-[10px] leading-[16px] text-primary" data-testid="rec-frase">
                {ed && gerou.length > 0
                  ? `Já gerou ${gerou.length} (${rotuloDoMes(gerou[0].competencia).split('/')[0]}–${rotuloDoMes(gerou[gerou.length - 1].competencia).split('/')[0]}, ${realizados} ${realizados === 1 ? 'realizado' : 'realizados'}) · ${aGerar} a gerar · ao salvar, o Propagar pergunta até onde levar; os realizados ficam.`
                  : (frase ?? resumo ?? 'Escolha o período: os atalhos acima ou Início e Fim.')}
              </p>
              <div className="mt-1 grid grid-cols-12 gap-1" data-testid="rec-regua">
                {meses.slice(0, 12).map((m) => {
                  const gerado = jaGerados.has(m.competencia.slice(0, 7));
                  return (
                    <div key={m.competencia} className={cn('flex h-[36px] flex-col items-center justify-center rounded border text-center leading-[11px]', gerado ? 'border-[#bbf7d0] bg-[#ecfdf3] text-[#15803d]' : 'border-border bg-card')}
                      title={`competência ${rotuloDoMes(m.competencia)} · vence ${m.vencimento.slice(8, 10)}/${m.vencimento.slice(5, 7)}/${m.vencimento.slice(0, 4)}${gerado ? ' · já gerado' : ''}`} data-testid="rec-mes" data-gerado={gerado ? '' : undefined}>
                      <span className="text-[10px] font-semibold">{m.rotulo}</span>
                      <span className="text-[9px] tabular-nums text-muted-foreground">{m.vencimento.slice(8, 10)}/{m.vencimento.slice(5, 7)}</span>
                      <span className="text-[9px] tabular-nums">{valorNum ? valorNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '—'}</span>
                    </div>
                  );
                })}
              </div>
              <div className="h-[14px] text-[9px] text-muted-foreground" data-testid="rec-regua-mais">
                {meses.length > 12 ? `+ ${meses.length - 12} meses depois de ${rotuloDoMes(meses[11].competencia)}` : Number(diaVencimento) > 28 ? `Em meses curtos o vencimento cai no último dia (dia ${diaVencimento} vira 28/02).` : ''}
              </div>
            </section>

            {/* PAGAMENTO E FISCAL — Forma (catálogo único) · Tipo de documento · Livro Caixa/LCDPR (leitura, D1) · Compõe DRE (leitura, D2) · Folha · Observação */}
            <section className={cn(BLOCO, 'flex min-h-0 flex-1 flex-col')} data-testid="bloco-pagamento">
              <div className={TITULO_BLOCO}>Pagamento e fiscal</div>
              <div className="grid grid-cols-[150px_150px_minmax(0,1fr)_minmax(0,0.8fr)_auto] items-end gap-2">
                <div><Label className={LBL}>Forma de pagamento</Label>
                  <SeletorDeForma valor={formaPgto} aoMudar={(f) => setFormaPgto(f ?? '')} className="h-6 text-[10px]" testid="rec-forma" /></div>
                <div><Label className={LBL}>Tipo de documento</Label>
                  <SearchableSelect value={tipoDocumento || '__none__'} onValueChange={(v) => setTipoDocumento(v === '__none__' ? '' : v)} allValue="__none__" allLabel="—" dense placeholder="Buscar tipo"
                    options={TIPOS_DE_DOCUMENTO_DA_RECORRENCIA.map((t) => ({ value: t, label: t }))} triggerClassName="h-6 min-h-0 py-0 text-[10px]" /></div>
                <div className="min-w-0"><Label className={cn(LBL, 'flex items-center gap-1')}>Livro Caixa / LCDPR <Ajuda titulo="Livro Caixa / LCDPR" oQueE="Se os previstos entram no Livro Caixa do produtor." porQue="Quem decide é a regra da conta do plano — a mesma do lançamento (D1: leitura, não interruptor)." comoFazer="Depois de gerado, a exceção se faz no lançamento (Mudar)." /></Label>
                  <div className="flex h-6 items-center gap-1 text-[10px]" title={livro?.motivo} data-testid="rec-livro">
                    <span className={cn('h-2 w-2 rounded-full', livro?.lado === 'entra' ? 'bg-[#15803d]' : livro ? 'bg-muted-foreground' : 'bg-border')} />
                    {livro ? `${ROTULO_DO_LADO[livro.lado]} · pela regra da conta` : '—'}
                  </div></div>
                <div className="min-w-0"><Label className={LBL}>Compõe DRE</Label>
                  <div className="flex h-6 items-center gap-1 text-[10px]" data-testid="rec-dre">
                    <span className={cn('h-2 w-2 rounded-full', dreDoPlano === true ? 'bg-[#15803d]' : dreDoPlano === false ? 'bg-muted-foreground' : 'bg-border')} />
                    {dreDoPlano == null ? '—' : `${dreDoPlano ? 'Sim' : 'Não'} · pelo plano`}
                  </div></div>
                <label className="flex h-6 cursor-pointer items-center gap-1.5 whitespace-nowrap text-[10px]">
                  <Checkbox checked={folha} onCheckedChange={v => setFolha(v === true)} className="h-3.5 w-3.5" data-testid="rec-folha" /> Folha de pagamento</label>
              </div>
              <Label className={cn(LBL, 'mt-1')}>Observação</Label>
              <Textarea value={observacao} onChange={e => setObservacao(e.target.value)} className="min-h-[40px] flex-1 resize-none text-[10px]" data-testid="rec-observacao" />
            </section>
          </div>

          {/* RESUMO — o que vai ser gerado, à direita, sem rolar */}
          <aside className="flex min-h-0 flex-col gap-1.5 overflow-hidden border-l border-border bg-card px-3 py-2" data-testid="rec-resumo">
            <div className="text-[11px] font-bold text-foreground">Resumo</div>
            <div className={cn('text-[16px] font-bold tabular-nums', ehSaida ? 'text-destructive' : 'text-[#15803d]')} data-testid="rec-resumo-valor">
              {valorNum ? `${ehSaida ? '− ' : '+ '}${moedaBr(valorNum)}` : '—'}</div>
            <div className="-mt-1 text-[9.5px] text-muted-foreground" data-testid="rec-resumo-tipo">por mês · valor {valorAConfirmar ? 'a confirmar' : 'certo'} · {ehSaida ? 'saída' : 'entrada'}</div>
            <div className="border-t border-border pt-1">
              {linhaResumo('Favorecido', ed?.favorecidoNome && favorecidoId === ed.favorecidoId ? ed.favorecidoNome : favorecidoId ? 'escolhido' : '')}
              {linhaResumo('Conta', contaNome ? (contaNome.nome_exibicao || contaNome.nome_conta) : '')}
              {linhaResumo('Fazenda', fazendaNome)}
              {linhaResumo('Plano', subcentro)}
            </div>
            <div className="border-t border-border pt-1">
              {linhaResumo('Previstos', ed ? `${gerou.length} gerados · ${aGerar} a gerar` : meses.length ? String(meses.length) : '', 'rec-resumo-previstos')}
              {linhaResumo('1º venc.', meses[0] ? `${meses[0].vencimento.slice(8, 10)}/${meses[0].vencimento.slice(5, 7)}/${meses[0].vencimento.slice(0, 4)}` : '')}
              {linhaResumo('Último venc.', meses.length ? `${meses[meses.length - 1].vencimento.slice(8, 10)}/${meses[meses.length - 1].vencimento.slice(5, 7)}/${meses[meses.length - 1].vencimento.slice(0, 4)}` : '')}
              {linhaResumo('Total no período', meses.length && valorNum ? moedaBr(valorNum * meses.length) : '')}
            </div>
            <div className="border-t border-border pt-1">
              {linhaResumo('Forma', formaEscolhida ? `${formaEscolhida.sigla} · ${formaEscolhida.nome}` : formaPgto)}
              {linhaResumo('Documento', tipoDocumento)}
              {linhaResumo('Livro Caixa', livro ? ROTULO_DO_LADO[livro.lado] : '')}
              {linhaResumo('DRE', dreDoPlano == null ? '' : dreDoPlano ? 'Sim' : 'Não')}
            </div>
            {ehAdministrativo && safraId && <p className="text-[9.5px] text-amber-700">Administrativo não tem safra: os previstos nascem sem safra.</p>}
          </aside>
        </div>

        <DialogFooter className="flex h-[40px] shrink-0 flex-row items-center gap-2 border-t bg-accent px-4 sm:justify-between">
          <span className="min-w-0 truncate text-[10px] text-muted-foreground" title={impedimento ?? ''} data-testid="rec-falta">
            {impedimento ?? (ed && gerou.length > 0 ? `Muda ${aGerar} previstos · ${gerou.length} já gerados ficam.` : 'Tudo pronto para criar.')}</span>
          <span className="flex flex-none items-center gap-2">
            <Button variant="outline" size="sm" className="h-[24px] px-3 text-[10px]" onClick={aoFechar}>Cancelar</Button>
            <Button type="button" size="sm" className="h-[24px] gap-1.5 px-3 text-[10px]" disabled={impedimento !== null || salvando} title={impedimento ?? undefined}
              onClick={() => { void salvar(); }} data-testid="rec-salvar">
              {salvando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {ed ? 'Salvar' : 'Criar recorrência'}
            </Button>
          </span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {/* 2a-fix1 — o cadastro de fornecedor do "+": o mesmo `NovoFornecedorDialog` do modal do lançamento. A fazenda do fornecedor é
        opcional (PR-FORNECEDOR-FAZENDA-01): vai a da recorrência, se já escolhida. Quem grava é `criarFornecedor`, que avisa o
        leitor único — o novo aparece na lista e fica escolhido, sem F5. */}
    <NovoFornecedorDialog
      open={novoFornecedorAberto}
      onClose={() => setNovoFornecedorAberto(false)}
      defaultNome={fornecedorSearch}
      clienteId={clienteId}
      onSelecionar={(f) => { setFavorecidoId(f.id); setFornecedorSearch(''); }}
      onSave={async (nome, cpfCnpj) => {
        const novo = await criarFornecedor(nome, fazendaId || null, cpfCnpj);
        if (novo) { setFavorecidoId(novo.id); setFornecedorSearch(''); setNovoFornecedorAberto(false); }
      }}
    />
    </>
  );
}
