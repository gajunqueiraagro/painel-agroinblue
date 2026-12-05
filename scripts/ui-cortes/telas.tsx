/**
 * UI-SEM-CORTE-01 — as telas da bancada do `check:ui-cortes`, por `?tela=`: os componentes REAIS, com dados SINTETICOS.
 *   mesclar · fornecedores · fornecedor-cadastro · contrato · lancamento (`&m=novo|editar`)
 * Cada tela registra o banco simulado em `globalThis.__bancoBancada` (mocks/supabase.ts) antes de montar.
 */
import React from 'react';
import { SeletorPeriodo } from '@/v2/components/SeletorPeriodo';
import { FiltroMultiplo } from '@/v2/components/FiltroMultiplo';
import type { Periodo } from '@/v2/lib/periodo';
import { opcoesDoAtalho } from '@/v2/lib/atalhosProducao';

import { ChuvasTab } from '@/pages/ChuvasTab';
import { PainelPeriodoTab } from '@/components/financeiro-v2/PainelPeriodoTab';
import { createRoot } from 'react-dom/client';
import { KmlUploadDialog } from '@/components/mapa-geo/KmlUploadDialog';
import { ApagarPoligonoLigadoDialog } from '@/components/mapa-geo/ApagarPoligonoLigadoDialog';
import { SubstituirDialog } from '@/components/mapa-geo/SubstituirDialog';
import { EncerrarEmLoteDialog } from '@/components/mapa-geo/EncerrarEmLoteDialog';
import '@/index.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { MesclarFornecedoresDialog } from '@/components/financeiro-v2/MesclarFornecedoresDialog';
import { FornecedorFormDialog } from '@/components/financeiro-v2/FornecedorFormDialog';
import { FinV2FornecedoresTab } from '@/pages/FinV2FornecedoresTab';
import { FormaPeloExtratoDialog } from '@/components/financeiro-v2/FormaPeloExtratoDialog';
import FinanciamentoDetalhe from '@/pages/FinanciamentoDetalhe';
import { ListaDeFinanciamentos } from '@/components/financiamentos/ListaDeFinanciamentos';
import { VincularAUmContrato } from '@/components/financiamentos/VincularAUmContrato';
import { PendenciasDeVinculo } from '@/components/financiamentos/PendenciasDeVinculo';
import { LinhaCreditoDialog } from '@/components/financiamentos/LinhaCreditoDialog';
import { faixaDaLinha } from '@/lib/financiamentos/linhaDeCredito';
import { LancamentoV2Dialog } from '@/components/financeiro-v2/LancamentoV2Dialog';
import { lerNFe } from '@/lib/financeiro/nfe/lerNFe';
import { resolverEmitente } from '@/lib/financeiro/nfe/resolverEmitente';
import { proporLancamento } from '@/lib/financeiro/nfe/proporLancamento';
import { sugestaoParaAProposta } from '@/lib/financeiro/nfe/sugestaoNaProposta';
import { itensDoXml } from '@/lib/financeiro/nfe/itensDaNota';
import { arquivoXmlDaNota, prefillDaNota } from '@/lib/financeiro/nfePrefill';
import { montarNFe, utf8 } from '@/lib/financeiro/nfe/__fixtures__/notas';
import { TRAVAS_DO_MODO_OC } from '@/lib/oc/lancarPeloModal';
import contrato from './dados/contrato.json';
import consorcio from './dados/consorcio.json';
import { CampoMoeda } from '@/components/ui/campo-moeda';
import { REGUA_CAMPO } from '@/components/ui/bloco-formulario';
import contratoCadastro from './dados/contrato-cadastro.json';
import { CadastroDeContratoDialog } from '@/components/financiamentos/CadastroDeContratoDialog';
import { ConsorcioDialog } from '@/components/financiamentos/ConsorcioDialog';
import { LANCAMENTOS } from './dados/financeiro';
import { totaisDaListaV2 } from '@/lib/financeiro/totaisDaListaV2';
import { CriarTransferenciaDialog } from '@/components/conciliacao/CriarTransferenciaDialog';
import { CriarTransferenciasLoteDialog } from '@/components/conciliacao/CriarTransferenciasLoteDialog';
import { ForaDaVigenciaDialog } from '@/components/recorrencias/ForaDaVigenciaDialog';
import { lerForaDaVigencia } from '@/hooks/useRecorrencias';
import { ConciliacaoBancariaTab } from '@/pages/ConciliacaoBancariaTab';
import { PalcoDoMes } from '@/components/conciliacao/PalcoDoMes';
import { ImportarBancoInline } from '@/components/conciliacao/ImportarBancoInline';
import { TrazerDoBanco } from '@/components/conciliacao/TrazerDoBanco';
import { TrazerDaTecnoSpeed } from '@/components/conciliacao/TrazerDaTecnoSpeed';
import { preencherTermo } from '../../supabase/functions/_shared/of/termo';
import { TermoOpenFinancePage } from '@/pages/TermoOpenFinancePage';
import { EscolherContasDoBanco } from '@/components/financeiro-v2/EscolherContasDoBanco';
import { ExtratoDoSistemaDialog } from '@/components/conciliacao/ExtratoDoSistemaDialog';
import * as FAT from './dados/fatura';
import * as CONC from './dados/conciliacao';
import { FAZENDAS_VG as FAZENDAS_VG02, bancoVG02 } from './dados/visaoGeral02';
import { V2Home } from '@/v2/pages/V2Home';
import * as ESP from './dados/espelho';
import type { SugestaoDeTransferencia } from '@/lib/conciliacao/transferenciaDoExtrato';
import { volumeNJ } from './dados/volumeNJ';
import { buscarFornecedores } from '@/lib/fornecedores/buscaDeFornecedor';
import { FinanceiroV2Tab } from '@/pages/FinanceiroV2Tab';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { ContaBancariaSelect } from '@/components/shared/ContaBancariaSelect';
import { FavorecidoSelect } from '@/components/shared/FavorecidoSelect';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ValorInexistente } from '@/components/shared/ValorInexistente';
import { GRUPOS, LEITOR, LINHAS, LISTA, RECENTES, SEM_CADASTRO, USO } from './dados/fornecedores';
import { CasarBlocoModal } from '@/components/financeiro-v2/CasarComBancoModal';
import { CasarComBancoModal } from '@/components/financeiro-v2/CasarComBancoModal';
import { SugestoesCasarModal } from '@/components/financeiro-v2/SugestoesCasarModal';
import { EstacaoConciliar } from '@/components/conciliacao/EstacaoConciliar';
import { sugerirCasamentos, type CandidatoSugestao, type Sugestao } from '@/lib/conciliacao/sugestoesCasamento';
import { VendaModalShell } from '@/components/venda/VendaModalShell';
import { DialogoDesfazerCompromisso } from '@/components/compra/DialogoDesfazerCompromisso';
import { DialogoAtualizarCompromisso } from '@/components/compra/DialogoAtualizarCompromisso';
import { AbateModalShell } from '@/components/abate/AbateModalShell';
import { ModalNegociarLote } from '@/components/abate/ModalNegociarLote';
import { linhaVazia, type LoteAbate } from '@/components/abate/calculoDoLote';
import type { LinhaAbate } from '@/hooks/useOperacaoAbate';
import { CompraModalShell } from '@/components/compra/CompraModalShell';
import { MorteModalShell } from '@/components/morte/MorteModalShell';
import { AvisoPendenciasCliente } from '@/components/consultor/AvisoPendenciasCliente';
import { NovaPendenciaDialog } from '@/components/consultor/NovaPendenciaDialog';
import { ResumoClientesPainel } from '@/components/consultor/ResumoClientesPainel';
import * as OC from './dados/oc';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { AbaContaCorrenteOC } from '@/components/venda/AbaContaCorrenteOC';
import { lerContaCorrente } from '@/lib/oc/contaCorrente';
import { AcessosTab } from '@/pages/AcessosTab';
import { ContasPagarReceberTab } from '@/components/financeiro-v2/ContasPagarReceberTab';
import { AprovarPagamentosV3 } from '@/components/financeiro-v2/aprovar/AprovarPagamentosV3';
import V2Recorrencias from '@/v2/pages/V2Recorrencias';
import * as REC from './dados/recorrencias';
import * as MAPA from './dados/mapaPastos';
import MODULO03 from '@/lib/mapa/__fixtures__/modulo03StaTereza.json';
import P6_PUREZA from '@/lib/mapa/__fixtures__/p6Pureza.json';
import PRACA_P06 from '@/lib/mapa/__fixtures__/pracaP06Pureza.json';
import { areaDoBancoHa } from '@/lib/mapa/criarPiquetes';
import { mapaGlobal } from './dados/mapaGlobal';
import { FechamentoGlobalResumo } from '@/components/FechamentoGlobalResumo';
import { montarResumoGlobal } from '@/lib/pecuaria/fechamentoGlobal';
import { MapaGeoPastosTab } from '@/pages/MapaGeoPastosTab';
import { rotuloDoTipo } from '@/lib/mapa/tiposDeArea';
import * as CONTAS_BANC from './dados/contas';
import * as VG from './dados/visaoGeral';
import * as DRE from './dados/dre';
import { AgriDreLavouraTab } from '@/pages/AgriDreLavouraTab';
import { BarraSecao } from '@/v2/components/BarraSecao';
import { AvisoDeInatividade } from '@/components/auth/AvisoDeInatividade';
import { CHAVE_SAIDA } from '@/hooks/useSaidaPorInatividade';
import AuthPage from '@/pages/AuthPage';
import DefinirSenhaPage from '@/pages/DefinirSenhaPage';
import FinanciamentosListaPage from '@/pages/FinanciamentosListaPage';
import { AlterarSenhaDialog } from '@/components/AlterarSenhaDialog';
import { VisaoGeralFinanceiro } from '@/v2/pages/VisaoGeralFinanceiro';
import { FiltrosBarraVG } from '@/components/financeiro-v2/visaoGeral/FiltrosBarraVG';
import { filtrosVG } from '@/lib/financeiro/visaoGeral';
import { FinV2ContasTab } from '@/pages/FinV2ContasTab';
import { V2Sidebar, LARGURA_DA_LATERAL } from '@/v2/components/V2Sidebar';
import { ClienteSelector } from '@/components/ClienteSelector';
import { FazendaSelector } from '@/components/FazendaSelector';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ConciliarDiferencaModal } from '@/components/conciliacao/ConciliarDiferencaModal';
import { lerSimulacao } from '@/lib/conciliacao/conciliarDiferenca';
import { PlanejamentoFinanceiroTab } from '@/pages/PlanejamentoFinanceiroTab';
import { UnifiedTable } from '@/pages/FinanceiroTab';
import { ValorDaMovimentacao } from '@/components/rebanho/ValorDaMovimentacao';
import { PainelConsultorTab } from '@/pages/PainelConsultorTab';
import { V2PlanejamentoVisaoGeral } from '@/v2/pages/V2PlanejamentoVisaoGeral';
import V2FechamentoPeriodo from '@/v2/pages/V2FechamentoPeriodo';
import * as META from './dados/metaP109';
import { FinV2PlanoContasTab } from '@/pages/FinV2PlanoContasTab';
import { EvolucaoDoAnoTab } from '@/pages/EvolucaoDoAnoTab';
import { EvolucaoMesTab } from '@/pages/EvolucaoMesTab';
import { SeletorDePeriodo } from '@/components/ui/seletor-de-periodo';
import { Segmentado } from '@/components/ui/segmentado';
import type { Intervalo } from '@/lib/periodo/intervaloDeDatas';
import { PLANO as PLANO_DE_CONTAS, DIVIDENDOS as DIVIDENDOS_DO_PLANO } from './dados/planoContas';
import * as LOTES_BANCADA from './dados/lotes';
import { AppDoBolso } from '@/v2/bolso/AppDoBolso';
import { GestaoAVista } from '@/components/gestao/GestaoAVista';

/* Gabriel 29/10 08:26 — os parcelados do LR na nota já lançada (SINTÉTICOS): as 4 do sistema e a prévia da `fn_nota_completar` como o banco a faz */
/* UI-PERIODO-01b — as safras SINTÉTICAS do cadastro (as duas atividades, julho a junho, 26/27 e 25/26) para o componente de período */
const SAFRAS_DA_BANCADA = [['p27', '26/27-Pec', 'pecuaria', '2026'], ['l27', '26/27-Lav', 'agricultura', '2026'], ['p26', '25/26-Pec', 'pecuaria', '2025'], ['l26', '25/26-Lav', 'agricultura', '2025']]
  .map(([id, codigo, escopo, a]) => ({ id, nome: codigo, codigo, escopo_negocio: escopo, data_inicio: `${a}-07-01`, data_fim: `${Number(a) + 1}-06-30`, ativa: true, cliente_id: 'cli' }));
const DESCRICOES_DO_LR: Record<string, string[]> = {
  lr: ['Parcela 1 - None', 'Parcela 2 - None', 'Parcela 3 - Engate rapido sintetico do trator', 'Parcela 4 - None'],
  lr2: ['Reforma sintetica da ponte do retiro', 'Parcela 2 - None', 'Parcela 3 - None', 'Parcela 4 - None'],
};
const VENC_DO_LR = ['2026-10-20', '2026-11-20', '2026-12-20', '2027-01-20'];
const LR_DA_NOTA = (v: string) => (DESCRICOES_DO_LR[v] ?? []).map((descricao, i) => ({ id: `jl-lr${i}`, vencimento: VENC_DO_LR[i], pagamento: i < 3 ? VENC_DO_LR[i] : null,
  competencia: VENC_DO_LR[i], descricao, valor_cent: 49164, status: i < 3 ? 'realizado' : 'programado', conciliado: i === 0, financiamento_id: null,
  conta_bancaria_id: 'sic', numero_documento: 'NF 937', fornecedor_id: 'agro-s', fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda', fornecedor_por: 'cnpj',
  parcelas: [], por: ['numero'], parcela_n: i + 1 }));
const NOMES_DO_LR: Record<string, string> = { 'agro-s': 'Agro Sintetica Insumos Agropecuarios Ltda', 'f-pur': 'Faz. Sintetica', sic: 'Sicredi Lavoura',
  'pl-vet': 'Sanidade Animal — Vacinas e Medicamentos Veterinários', 'pl-maq-agr': 'Manutenção Máquinas Agricultura', 'pl-maq-pec': 'Manutenção Máquinas Pecuária',
  'sf-pec': 'Safra 26/27 Pec.', 'sf-agr': 'Safra 26/27 Agr.' };
/* NOTA-JUNTAR-CLASSIF-01 — `&classif=2`: o molde da NF 176.663 do NJ (SINTÉTICO) nas parcelas do LR: as ímpares em Manutenção Máquinas Agricultura, as
   pares em Manutenção Máquinas Pecuária (cada uma com a safra da sua atividade); juntar com as duas recusa como o banco */
const classifDoLr = (i: number) => (new URLSearchParams(location.search).get('classif') ? (i % 2 === 0 ? ['pl-maq-agr', 'sf-agr'] : ['pl-maq-pec', 'sf-pec']) : ['pl-vet', null]);
const SAFRAS_DO_CLASSIF = [{ id: 'sf-pec', nome: 'Safra 26/27 Pec.', ativa: true, codigo: '26/27-Pec', escopo_negocio: 'pecuaria' },
  { id: 'sf-agr', nome: 'Safra 26/27 Agr.', ativa: true, codigo: '26/27-Agr', escopo_negocio: 'agricultura' }];
/* Gabriel 29/10 10:38 — `v=gulart`: a nota de UMA parcela já lançada 1 de 1, PROGRAMADA (o molde Gulart & Cia, SINTÉTICO; a nota sem duplicata, R$ 9.583,00) */
const GULART_DA_NOTA = () => [{ id: 'jl-g1', vencimento: '2026-10-10', pagamento: null, competencia: '2026-09-30', descricao: 'Compra cantina sintetica', valor_cent: 958300,
  status: 'programado', conciliado: false, financiamento_id: null, conta_bancaria_id: 'sic', numero_documento: '000.000.937', fornecedor_id: 'agro-s',
  fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda', fornecedor_por: 'cnpj', parcelas: [], por: ['numero'], parcela_n: 1 }];
/* Caso 3 (Gabriel 29/10 11:33) — `v=m2`: a nota À VISTA no CARTÃO em 10 (o molde da M2 Tratores NF 14.222, SINTÉTICO; a nota sem duplicata de
   R$ 9.583,00 = 10 × 958,30): 3 achadas — 2 no cartão, 1 na c/c, safras diferentes; "Parc.7" e "Parcela 8 - None" na descrição */
const M2_DA_NOTA = () => [['2026-08-10', 'Manutencao Maquinas Agricultura sintetica 1/3', 'elo', 'realizado'], ['2026-09-10', 'Manutencao Maquinas - Parc.7 2/3', 'elo', 'realizado'],
  ['2026-10-10', 'Parcela 8 - None 3/3', 'sic', 'programado']].map(([vencimento, descricao, conta, status], i) => ({ id: `jl-m2${i}`, vencimento,
  pagamento: status === 'realizado' ? vencimento : null, competencia: '2026-07-06', descricao, valor_cent: 95830, status, conciliado: false, financiamento_id: null,
  conta_bancaria_id: conta, numero_documento: '000.000.937', fornecedor_id: 'agro-s', fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda', fornecedor_por: 'cnpj',
  parcelas: [], por: ['numero'] }));
/* a prévia da `fn_nota_completar` como o banco a faz, a partir dos achados da variante (as pagas: valor, vencimento e conta com o cadeado) */
/* NOTA-PAGA-A-VISTA-01 (Gabriel 31/10) — `v=avista`: a nota de 4 duplicatas (4 × 491,64) paga À VISTA num lançamento só, com o valor da nota
   inteira (R$ 1.966,56), realizado, descrição comprida (o pior caso). SINTÉTICO. */
const AVISTA_DA_NOTA = () => [{ id: 'jl-av', vencimento: '2026-10-10', pagamento: '2026-10-10', competencia: '2026-10-10',
  descricao: 'Brincos de identificação sintéticos — pago à vista no Itaú Personalite, descrição comprida para o pior caso', valor_cent: 196656,
  status: 'realizado', conciliado: false, financiamento_id: null, conta_bancaria_id: 'sic', numero_documento: '937', fornecedor_id: 'agro-s',
  fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda', fornecedor_por: 'cnpj', parcelas: [], por: ['numero'] }];
/* DA-NOTA-JUROS-01 — `v=juros`: o molde da NF 26.185 do NJ (nota R$ 3.441,75 × pago 1 dia depois R$ 3.446,34): a nota SEM duplicata de R$ 9.583,00
   e, no sistema, o PAGO (conciliado) de R$ 9.587,59 (+4,59) achado pelo número. A cena o vincula e entra no "Como vai ficar". SINTÉTICO. */
const JUROS_DA_NOTA = () => [{ id: 'jl-av', vencimento: '2026-10-10', pagamento: '2026-10-11', competencia: '2026-10-10',
  descricao: 'Pecas e implementos sinteticos — pago um dia depois do vencimento, com juros, descrição comprida para o pior caso', valor_cent: 958759,
  status: 'realizado', conciliado: true, financiamento_id: null, conta_bancaria_id: 'sic', numero_documento: '937', fornecedor_id: 'agro-s',
  fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda', fornecedor_por: 'cnpj', parcelas: [], por: ['numero'] }];
/* NOTA-ATUALIZA-PREVISTO-01 — `v=previsto`: o molde do caso da Vera (NF 69.134): a nota SEM duplicata e, no sistema, um PREVISTO de R$ 1.000,00
   achado pelo número (linha "só no sistema"); a cena escolhe "É esta" e 70%. SINTÉTICO. */
/* NOTA-JA-LANCADA-FILIAL-01 — `v=janela`: o molde da NF 321.826 (19/11): a nota SEM duplicata e, no sistema, a compra do MESMO valor
   paga 26 dias depois da emissão por OUTRA filial do emitente (a mesma raiz do CNPJ) — achada só pela janela larga: "talvez esta?", fica de fora
   até o "É esta" à mão. SINTÉTICO. */
const JANELA_DA_NOTA = (): any[] => [{ id: 'jl-jan', vencimento: '2026-10-11', pagamento: '2026-10-11', competencia: '2026-10-11',
  descricao: 'Compra cantina escritório sintética — paga por outra filial do mesmo fornecedor, descrição comprida para o pior caso', valor_cent: 958300,
  status: 'realizado', conciliado: false, financiamento_id: null, conta_bancaria_id: 'sic', numero_documento: null, fornecedor_id: 'agro-s-filial',
  fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda — Filial 80', fornecedor_por: 'cnpj', parcelas: [], por: ['janela'] }];
/* FIN-REGRA-VARIAVEL-FAZENDA-01 — a lista fora da regra fazenda × conta (a resposta da `fn_lancamentos_regra_fazenda_pendentes`), SINTÉTICA */
const FAZENDAS_DA_REGRA = [{ id: 'f-adm', nome: 'Administrativo' }, { id: 'f-sr', nome: 'Fazenda Sintetica Santa Rita do Pardo de Nome Longo' },
  { id: 'f-pur', nome: 'Faz. Sintetica Pureza' }, { id: 'f-lg', nome: 'Faz. Sintetica Lagoa' }];
const PENDENTES_DA_REGRA = (): any[] => {
  const VAR = 'Custo variável (Vacinas e Vermífugos) não vai para o Administrativo: escolha a fazenda produtiva.';
  const FIXO = (sub: string) => `Custo fixo da atividade (${sub}) não vai para o Administrativo: escolha a fazenda ou a conta administrativa.`;
  const b = (o: any) => ({ competencia: '2026-06-24', valor: 375.36, status: 'programado', fornecedor: 'Distribuidora Sintetica de Produtos Veterinarios do Centro Oeste Ltda',
    subcentro: 'Vacinas e Vermífugos', grupo_custo: 'Custo Variável Pecuária', fazenda_id: 'f-adm', regra: VAR, financiamento_id: null, conciliado: false, mes_fechado: false,
    sugestao: { fazenda_id: 'f-sr', vezes: 14, de: 14, origem: 'histórico do fornecedor' }, conta_adm: null, ...o });
  return [
    ...[2, 3, 4, 5].map((k) => b({ id: `vac-${k}`, descricao: `Vacina Sintetica Polivalente de Nome Comprido ${k}/5`, mes_fechado: k === 2 })),
    b({ id: 'adubo', competencia: '2026-07-27', descricao: 'Adubo sintetico para manutenção de pasto das duas fazendas', valor: 276600, status: 'realizado',
      subcentro: 'Manutenção de Pasto', conciliado: true, sugestao: null, regra: 'Custo variável (Manutenção de Pasto) não vai para o Administrativo: escolha a fazenda produtiva.' }),
    b({ id: 'esocial', competencia: '2026-03-20', descricao: 'E-Social sintetico da equipe geral', valor: 15531.22, status: 'realizado', fornecedor: 'Receita Federal Sintetica',
      subcentro: 'Encargos Sociais Pecuária', grupo_custo: 'Custo Fixo Pecuária', regra: FIXO('Encargos Sociais Pecuária'), sugestao: null,
      conta_adm: { plano_conta_id: 'pl-enc-adm', subcentro: 'Encargos Sociais Administrativo' } }),
    ...[1, 2, 3, 4, 5, 6, 7].map((k) => b({ id: `seg-${k}`, competencia: `2026-${String(k + 2).padStart(2, '0')}-10`, descricao: `Seguro Vida Grupo sintetico ${k}/12`,
      valor: 270, status: k < 6 ? 'realizado' : 'programado', fornecedor: 'Seguradora Sintetica', subcentro: 'Seguros Pecuária', grupo_custo: 'Custo Fixo Pecuária',
      regra: FIXO('Seguros Pecuária'), sugestao: { fazenda_id: 'f-pur', vezes: 9, de: 12, origem: 'histórico do fornecedor' },
      conta_adm: { plano_conta_id: 'pl-seg-adm', subcentro: 'Seguros Administrativo' } })),
    /* FIN-REGRA-MODAL-02 — as origens novas da sugestão (descrição, fornecedor, ITR) e a conta ADM pela única do centro (o ITR) */
    b({ id: 'itr', competencia: '2026-09-30', descricao: 'ITR 2026 sintetico - Ret. 7/80 - Fazenda Sintetica Lagoa', valor: 4321.09, status: 'realizado',
      fornecedor: 'Pec.SR-Receita Federal Sintetica', subcentro: 'Taxas e Impostos Fixos Pecuária', grupo_custo: 'Custo Fixo Pecuária',
      regra: FIXO('Taxas e Impostos Fixos Pecuária'), sugestao: { fazenda_id: 'f-lg', vezes: 0, de: 0, origem: 'descricao' },
      conta_adm: { plano_conta_id: 'pl-tax-adm', subcentro: 'Taxas e Impostos Administrativos' } }),
    b({ id: 'ccir', competencia: '2026-10-05', descricao: 'C.C.I.R. sintetico', valor: 123.45, status: 'programado', fornecedor: 'Pec.SR-INCRA Sintetico',
      subcentro: 'Taxas e Impostos Fixos Pecuária', grupo_custo: 'Custo Fixo Pecuária', regra: FIXO('Taxas e Impostos Fixos Pecuária'),
      sugestao: { fazenda_id: 'f-sr', vezes: 0, de: 0, origem: 'fornecedor' }, conta_adm: { plano_conta_id: 'pl-tax-adm', subcentro: 'Taxas e Impostos Administrativos' } }),
    b({ id: 'itr-maior', competencia: '2026-09-30', descricao: 'I.T.R. sintetico da propriedade', valor: 987.65, status: 'programado', fornecedor: 'Receita Federal Sintetica',
      subcentro: 'Taxas e Impostos Fixos Pecuária', grupo_custo: 'Custo Fixo Pecuária', regra: FIXO('Taxas e Impostos Fixos Pecuária'),
      sugestao: { fazenda_id: 'f-sr', vezes: 0, de: 0, origem: 'itr_maior' }, conta_adm: { plano_conta_id: 'pl-tax-adm', subcentro: 'Taxas e Impostos Administrativos' } }),
    b({ id: 'pecas', competencia: '2026-06-16', descricao: 'Peças pá carregadeira sintetica', valor: 1058.06, status: 'realizado', fornecedor: 'Pecas Sinteticas Ltda',
      subcentro: 'Manutenção Máquinas Agricultura', grupo_custo: 'Custo Variável Agricultura', sugestao: { fazenda_id: 'f-pur', vezes: 26, de: 35, origem: 'histórico do fornecedor' },
      regra: 'Custo variável (Manutenção Máquinas Agricultura) não vai para o Administrativo: escolha a fazenda produtiva.' }),
  ];
};
/* FIN-REGRA-MODAL-02 — as FORMAS de dois clientes (medidas no proto 21/11, só contagens e o tamanho dos nomes das fazendas, 10–18 letras; nomes SINTÉTICOS): `vera` = 2 fazendas + ADM, 2 linhas
   de custo fixo sugeridas pelo fornecedor (1 com a conta ADM); `nj` = 4 fazendas + ADM, 20 linhas pelo histórico (19 de custo fixo, 15 com a
   conta ADM, 5 conciliadas) */
const FAZENDAS_DO_CLIENTE: Record<string, any[]> = {
  vera: [{ id: 'f-adm', nome: 'Administrativo' }, { id: 'f-3m', nome: 'Faz. Alto do Norte' }, { id: 'f-bg', nome: 'Faz. Rio Claro II' }],
  nj: [{ id: 'f-adm', nome: 'Administrativo' }, { id: 'f-exp', nome: 'Faz. Boa Vista Nova' }, { id: 'f-luz', nome: 'Faz. Ouro Fino' },
    { id: 'f-pur', nome: 'Faz. Pedra' }, { id: 'f-ret', nome: 'Retiro do Campo' }],
};
const PENDENTES_DO_CLIENTE = (v: string): any[] => {
  const FIXO = (sub: string) => `Custo fixo da atividade (${sub}) não vai para o Administrativo: escolha a fazenda ou a conta administrativa.`;
  const base = { status: 'realizado', financiamento_id: null, conciliado: false, mes_fechado: false, fazenda_id: 'f-adm', grupo_custo: 'Custo Fixo Pecuária' };
  if (v === 'vera') return [
    { ...base, id: 'v-itr', competencia: '2026-09-30', valor: 2345.67, descricao: 'ITR 2026 sintetico - Ret. 7/80', fornecedor: 'Pec.3M-Receita Federal Sintetica',
      subcentro: 'Taxas e Impostos Fixos Pecuária', regra: FIXO('Taxas e Impostos Fixos Pecuária'), sugestao: { fazenda_id: 'f-3m', vezes: 0, de: 0, origem: 'fornecedor' },
      conta_adm: { plano_conta_id: 'pl-tax-adm', subcentro: 'Taxas e Impostos Administrativos' } },
    { ...base, id: 'v-man', competencia: '2026-08-12', valor: 812.4, descricao: 'Manutenção sintetica da casa sede', fornecedor: 'Pec.BG-Construtora Sintetica',
      subcentro: 'Manutenção de Benfeitorias Pecuária', regra: FIXO('Manutenção de Benfeitorias Pecuária'), sugestao: { fazenda_id: 'f-bg', vezes: 0, de: 0, origem: 'fornecedor' }, conta_adm: null },
  ];
  const subs: [string, string | null, string | null][] = [['Encargos Sociais Pecuária', 'Encargos Sociais Administrativo', 'pl-enc-adm'],
    ['Seguros Pecuária', 'Seguros Administrativo', 'pl-seg-adm'], ['Taxas e Impostos Fixos Pecuária', 'Taxas e Impostos Administrativos', 'pl-tax-adm'],
    ['Comunicação e Energia Pecuária', null, null]];
  const fz = ['f-exp', 'f-luz', 'f-pur', 'f-ret'];
  return Array.from({ length: 20 }, (_, i) => {
    const [sub, adm, admId] = i < 15 ? subs[i % 3] : subs[3]; const comConta = i < 15;
    return { ...base, id: `nj-${i}`, competencia: `2026-${String(1 + (i % 10)).padStart(2, '0')}-${String(5 + i).padStart(2, '0')}`, valor: 1234.56 + i * 77.7,
      descricao: i % 5 === 0 ? `Lançamento sintetico de nome bem comprido numero ${i + 1} da folha e encargos` : `Lançamento sintetico ${i + 1}`,
      fornecedor: `Fornecedor Sintetico ${1 + (i % 6)}`, conciliado: [1, 5, 9, 13, 17].includes(i),
      status: i % 7 === 3 ? 'programado' : 'realizado', subcentro: i === 19 ? 'Manutenção Máquinas Pecuária' : sub,
      grupo_custo: i === 19 ? 'Custo Variável Pecuária' : 'Custo Fixo Pecuária',
      regra: i === 19 ? 'Custo variável (Manutenção Máquinas Pecuária) não vai para o Administrativo: escolha a fazenda produtiva.' : FIXO(sub),
      sugestao: { fazenda_id: fz[i % 4], vezes: 9 + (i % 5), de: 14 + (i % 3), origem: 'historico' },
      conta_adm: comConta && i !== 19 ? { plano_conta_id: admId, subcentro: adm } : null };
  });
};
const PREVISTO_DA_NOTA = (): any[] => [{ id: 'jl-prev', vencimento: '2026-11-05', pagamento: null, competencia: '2026-10-05',
  descricao: 'Supermercado sintetico da fazenda (70%)', valor_cent: 100000, status: 'previsto', conciliado: false, financiamento_id: null,
  numero_documento: null, fornecedor_id: 'agro-s', fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda', fornecedor_por: 'cnpj', parcelas: [], por: ['numero'] }];
function completarDoLr(v: string, a: any) {
  const doLr: any[] = (v === 'gulart' || v === 'gulartlongo') ? GULART_DA_NOTA() : v === 'm2' ? M2_DA_NOTA() : v === 'avista' ? AVISTA_DA_NOTA() : v === 'juros' ? JUROS_DA_NOTA() : v === 'previsto' ? PREVISTO_DA_NOTA() : LR_DA_NOTA(v);
  const linhas = (a?.p_lancamentos ?? []).map((x: any) => {
    const i = doLr.findIndex((l) => l.id === x.id); const l = doLr[i]; const paga = l?.status === 'realizado';
    const [plano, safra] = classifDoLr(Math.max(0, i));
    const hoje: Record<string, unknown> = { descricao: l?.descricao ?? null, favorecido_id: 'agro-s', fazenda_id: 'f-pur', conta_bancaria_id: 'sic', plano_conta_id: plano,
      numero_documento: l?.numero_documento ?? null, data_competencia: l?.competencia ?? null, safra_id: safra, valor: (l?.valor_cent ?? 0) / 100, data_vencimento: l?.vencimento ?? null };
    const campos: Record<string, unknown> = {};
    for (const [c, h] of Object.entries(hoje)) {
      const cad = paga && ['valor', 'data_vencimento', 'conta_bancaria_id'].includes(c) ? 'paga: valor, data e conta não mudam' : null;
      const fica = cad ? h : c in x ? x[c] : h;
      campos[c] = { hoje: h, fica, muda: fica !== h, hoje_nome: NOMES_DO_LR[String(h)] ?? null, fica_nome: NOMES_DO_LR[String(fica)] ?? null, cadeado: cad };
    }
    return { id: x.id, descricao: l?.descricao ?? null, situacao: l?.conciliado ? 'conciliada' : paga ? 'realizada' : 'programada', parcela_n: i + 1, campos };
  });
  const grupos = new Map<string, { mes_de: string; subcentro_de: string; mes_para: string; subcentro_para: string; valor: number; lancamentos: number }>();
  for (const l of linhas) {
    const c: any = l.campos; const de = String(c.data_competencia.hoje).slice(0, 7); const para = String(c.data_competencia.fica).slice(0, 7);
    if (de === para) continue;
    const g0 = grupos.get(de + para) ?? { mes_de: de, subcentro_de: NOMES_DO_LR['pl-vet'], mes_para: para, subcentro_para: NOMES_DO_LR['pl-vet'], valor: 0, lancamentos: 0 };
    g0.valor = Math.round((g0.valor + Number(c.valor.fica)) * 100) / 100; g0.lancamentos += 1; grupos.set(de + para, g0);
  }
  /* juntar exige UMA classificação (`fn_parcelamento_juntar_lancamentos`, motivo 'classificacoes'): a mesma recusa do banco */
  if (a?.p_juntar && new Set(linhas.map((l: any) => String(l.campos.plano_conta_id.fica))).size > 1) {
    return { ok: false, recusas: [{ frase: 'Os lançamentos têm classificações diferentes: acerte a classificação antes de juntar.' }], linhas, efeito_dre: [] };
  }
  return { ok: true, recusas: [], linhas, efeito_dre: [...grupos.values()] };
}

/* FIN-V2-DESEMPENHO-01b — a `fn_fin_v2_lista_pagina` da bancada: a página pedida do conjunto SINTÉTICO, com o total e os totais
   do conjunto inteiro (a regra do topo, `totaisDaListaV2`). Sem filtro: a bancada mede a tela, não o predicado. */
function paginaDaBancada(base0: any[], a: any) {
  /* TABELA-ALTURA-FIXA-01 — `&linhas=N`: o recorte de um filtro que acha so' N lancamentos (6, 1, 0): o quadro nao encolhe */
  const corte = new URLSearchParams(location.search).get('linhas');
  /* FIN-CLASSIF-DIVIDIDA-01c — `&div=1`: duas linhas DIVIDIDAS — a 1a filtrada por uma das contas (a parte "de R$ total", "1 de 2 contas"),
     a 2a inteira ("dividido"); o maior valor do mock, R$ 9.583,00. SINTETICO. */
  const base = new URLSearchParams(location.search).get('div') !== '1' ? base0 : base0.map((l, k) => (k === 0
    ? { ...l, valor: -9583, sinal: -1, tipo_operacao: '2-Saídas', valor_parte: 1055, partes_total: 2, partes_casadas: 1 }
    : k === 1 ? { ...l, valor_parte: Math.abs(Number(l.valor)), partes_total: 2, partes_casadas: 2 } : l));
  /* FIN-PRONTO-PAGAR-01 — o código da regra (o banco o calcula; aqui SINTÉTICO, um por linha) nas saídas ainda a pagar; a contagem é do
     recorte sem o filtro de pagamento e o filtro `pronto_pagar` corta a página (a regra do banco: "falta%" = faltando) */
  /* FIN-PRONTO-PAGAR-02 — + o composto (o meio e o documento), o só documento e o PREVISTO (cinza), e a COR de cada um (o banco a manda
     em `pronto_cor`; aqui SINTÉTICA: o composto vermelho = vence em até 2 dias) */
  const CODIGOS: [string | null, string | null, string | null][] = [['falta_forma', null, 'ambar'], ['pronto_boleto', 'Boleto', 'verde'],
    ['falta_chave', 'PIX', 'ambar'], ['nada_a_fazer', 'Débito Automático', 'verde'], ['pronto_chave_cadastro', 'PIX', 'verde'],
    ['falta_dados_bancarios', 'Transferência', 'ambar'], ['falta_boleto+falta_nota', 'Boleto', 'vermelho'], ['previsao', 'PIX', 'cinza'],
    ['falta_nota', 'Débito', 'ambar']];
  /* LIVRO CAIXA F1 — `&livro=1`: o `livro` de cada linha (o banco junta as partes; aqui SINTÉTICO, um por linha: entra, fora, confirmar,
     entra por exceção, partes em lados diferentes, sem marca) e o filtro `livro` corta a página (pendente = "confirmar") */
  const LADOS_DO_LIVRO = [{ lado: 'entra', origem: 'regra', motivo: 'custeio da atividade' }, { lado: 'fora', origem: 'regra', motivo: 'transferência entre contas' },
    { lado: 'confirmar', origem: 'sem_classificacao', motivo: 'lançamento sem classificação' },
    { lado: 'entra', origem: 'excecao', motivo: 'venda da safra 25/26, conferida com o contador (sintético)' },
    { lado: 'misto', origem: 'misto', motivo: 'custeio da atividade · arrendamento' }, null];
  const comLivro = new URLSearchParams(location.search).get('livro') === '1';
  const comCodigo = base.map((l, k) => {
    const aPagar = l.tipo_operacao === '2-Saídas' && l.status_transacao !== 'realizado' && l.sem_movimentacao_caixa !== true;
    const [codigo, forma, cor] = aPagar ? CODIGOS[k % CODIGOS.length] : [null, null, null];
    return { ...l, pronto_pagar: codigo, forma_efetiva: forma, pronto_cor: cor, livro: comLivro ? LADOS_DO_LIVRO[k % LADOS_DO_LIVRO.length] : null };
  });
  const ehFalta = (l: any) => String(l.pronto_pagar).startsWith('falta');
  const ehProntoB = (l: any) => !!l.pronto_pagar && !ehFalta(l) && l.pronto_pagar !== 'previsao';
  const todosCaixa = comCodigo.filter((l) => l.sem_movimentacao_caixa !== true).slice(0, corte === null ? undefined : Number(corte));
  const pp = a?.p_filtros?.pronto_pagar;
  const lv = a?.p_filtros?.livro;
  const caixa = (!pp || pp === 'todos' ? todosCaixa : todosCaixa.filter((l) => (pp === 'faltando' ? ehFalta(l) : ehProntoB(l))))
    .filter((l) => !lv || lv === 'todos' || (l.livro && (lv === 'pendente' ? l.livro.lado === 'confirmar' : l.livro.lado === lv || l.livro.lado === 'misto')));
  const comPonto = todosCaixa.filter((l) => l.pronto_pagar);
  const falta = comPonto.filter((l) => String(l.pronto_pagar).startsWith('falta'));
  const soma = (xs: any[]) => Math.round(xs.reduce((t, l) => t + Math.abs(Number(l.valor)), 0) * 100) / 100;
  const por = Number(a?.p_por_pagina) || 200, pag = Number(a?.p_pagina) || 0;
  /* LANC-FILTROS-02a — `&estresse=1`: o resumo com 9 dígitos em TODOS os cards (−R$ 99.999.999,99; contagens de 5 dígitos), SINTÉTICO —
     nada corta nem empurra a 1126 e 1280 */
  if (new URLSearchParams(location.search).get('estresse') === '1') {
    const M = 99999999.99;
    return {
      pronto_pagar: { prontos: 99999, prontos_valor: M, faltando: 99999, faltando_valor: M },
      versao: 'bancada', pagina: pag, por_pagina: por, total_linhas: caixa.length,
      linhas: caixa.slice(pag * por, (pag + 1) * por).map((l) => ({ ...l, conciliado: false })),
      totais: { entradas: M, saidas: M, transferencias: -M, entradas_sem_caixa: M, saidas_sem_caixa: M },
      sem_caixa: { linhas: 0, total: 0 },
      fornecedores: {},
    };
  }
  return {
    pronto_pagar: { prontos: comPonto.filter(ehProntoB).length, prontos_valor: soma(comPonto.filter(ehProntoB)),
      faltando: falta.length, faltando_valor: soma(falta),
      previsao: comPonto.filter((l) => l.pronto_pagar === 'previsao').length, previsao_valor: soma(comPonto.filter((l) => l.pronto_pagar === 'previsao')) },
    versao: 'bancada', pagina: pag, por_pagina: por, total_linhas: caixa.length,
    linhas: caixa.slice(pag * por, (pag + 1) * por).map((l) => ({ ...l, conciliado: false })),
    totais: (({ entradas, saidas, transferencias, entradasSemCaixa, saidasSemCaixa }) => ({ entradas, saidas, transferencias,
      entradas_sem_caixa: entradasSemCaixa, saidas_sem_caixa: saidasSemCaixa }))(totaisDaListaV2(base, null)),
    sem_caixa: { linhas: base.length - caixa.length, total: 0 },
    /* FIN-V2-FILTRO-FORNECEDOR-01 — o uso por fornecedor no recorte (sem o filtro de fornecedor) */
    fornecedores: caixa.reduce((m: Record<string, number>, l) => { if (l.favorecido_id) m[l.favorecido_id] = (m[l.favorecido_id] ?? 0) + 1; return m; }, {}),
  };
}

/* OF-TERMO-01 — o texto do termo na bancada: a versão 2 (o doc rev 10, com os {{campos}}) e o mesmo preenchido com dados SINTÉTICOS */
/* OF-TERMO-V3 (Chat 05/12 11:48) — o texto da VERSÃO 3 byte a byte (md5 f5656343…, o mesmo do ensaio do lote 119980), preenchido pela regra
   REAL (`preencherTermo`, a mesma da borda e do PDF) com o titular SINTÉTICO: PF por padrão; `&pj=1` a empresa com o representante */
const TEXTO_DO_TERMO_BANCADA = `# Termo de Autorização — Open Finance (AGROinBLUE)

## 1. Partes

**Cliente (titular das contas):** {{cliente_nome}}, CPF/CNPJ {{cliente_documento}}, com endereço em {{cliente_endereco}}{{representacao}}.

**AGROinBLUE:** AGROINBLUE GESTÃO DE CUSTOS E PLANEJAMENTO PECUÁRIO (G. F. DE REZENDE JUNQUEIRA), CNPJ 34.053.649/0001-92, com sede na Avenida da Saudade, 535, sala 54, Cidade Universitária, Presidente Prudente/SP, CEP 19050-310, prestadora dos serviços de consultoria e gestão financeira rural ao Cliente.

## 2. Objeto

O Cliente autoriza a AGROinBLUE a receber, pelo Open Finance, o extrato e o saldo das contas listadas no item 6. O acesso passa pela TecnoSpeed, provedora contratada pela AGROinBLUE, e pela tela de consentimento da instituição regulada parceira dela.

As informações entram no sistema AGROinBLUE apenas para os serviços prestados ao Cliente.

## 3. Finalidade e limites

O acesso é **somente de leitura**. A AGROinBLUE não movimenta dinheiro, não faz pagamentos e não recebe as senhas bancárias do Cliente.

Os dados servem para:

- conciliação bancária e lançamentos do financeiro;
- fluxo de caixa, relatórios gerenciais e Livro Caixa/LCDPR;
- acompanhamento da consultoria contratada.

Os dados não são vendidos, cedidos ou usados para outro fim.

## 4. Consentimento no banco, validade e revogação

Para cada conta, o próprio titular confirma o consentimento na tela do banco (aplicativo ou internet banking), com as suas credenciais. O link de autorização do banco só é liberado depois que o Cliente aceita este Termo no sistema AGROinBLUE (item 7).

A autorização vale enquanto durar o contrato de prestação de serviços ou até ser revogada. O Cliente pode revogá-la a qualquer momento, no aplicativo do banco ou por aviso escrito à AGROinBLUE. Nesse caso, a AGROinBLUE encerra o acesso em até 5 (cinco) dias úteis.

## 5. Proteção de dados e fim do contrato

A AGROinBLUE trata os dados conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018). Ela mantém sigilo, controla quem acessa e guarda as credenciais de integração cifradas, fora do alcance de terceiros.

No fim do contrato ou na revogação, a AGROinBLUE encerra as conexões Open Finance do Cliente. Os lançamentos já registrados ficam com o histórico do Cliente pelo prazo exigido em lei e podem ser entregues a ele ou ao seu contador.

## 6. Contas autorizadas e assinaturas

{{contas_tabela}}

## 7. Assinatura eletrônica

O Cliente aceita este Termo por meio eletrônico, no sistema AGROinBLUE: confere o documento, informa nome e CPF/CNPJ e clica em "Concordo". As partes reconhecem essa forma de assinatura como válida e suficiente para comprovar a autoria e a integridade deste documento, nos termos do art. 10, §2º, da Medida Provisória 2.200-2/2001, sem necessidade de certificado ICP-Brasil.

O sistema registra, numa página de evidências anexa a este Termo: protocolo, nome e CPF/CNPJ informados, e-mail para onde o link foi enviado (quando houver), data e hora do envio, da abertura e do aceite, endereço de rede parcial, aparelho/navegador e a impressão digital (hash SHA-256) do documento. Qualquer alteração posterior no documento muda essa impressão digital.

Após o aceite, o Cliente recebe uma cópia do Termo assinado (por e-mail, quando houver e-mail cadastrado, ou pelo mesmo canal do link), que também fica guardada nos documentos do Cliente no sistema.

Assinado eletronicamente pelo sistema AGROinBLUE, na data e hora registradas na página de evidências.

**Cliente:** {{assinatura_cliente}}

**AGROinBLUE:** Gabriel F. de Rezende Junqueira — CNPJ 34.053.649/0001-92`;
const TERMO_PJ = new URLSearchParams(location.search).get('pj') === '1';
const TEXTO_DO_TERMO_PREENCHIDO_BANCADA = preencherTermo(TEXTO_DO_TERMO_BANCADA, {
  titular_nome: TERMO_PJ ? 'Agropecuária Santa Rita Sintética do Pardo Ltda' : 'Rita de Cássia Sintética de Oliveira Campos',
  titular_documento_mascarado: TERMO_PJ ? '12.345.678/0001-95' : '***.982.247-**',
  titular_endereco: 'Fazenda Santa Rita Sintética, s/n, Zona Rural · Cidade Exemplo/MS',
  representado: TERMO_PJ ? { nome: 'Agropecuária Santa Rita Sintética do Pardo Ltda', cnpj: '12.345.678/0001-95', representante: 'Rita de Cássia Sintética de Oliveira Campos', cargo: 'sócia-administradora' } : null,
  assinante_nome: 'Rita de Cássia Sintética de Oliveira Campos',
  /* como o banco grava: o NOME CURTO do cadastro ("Itaú", "BB"); o item 6 mostra "código · nome" pelo bancos_referencia */
  contas: [{ banco: 'Itaú', agencia: '0471', conta: '12345-6', tipo: 'cc' }, { banco: 'BB', agencia: '2301', conta: '7788-9', tipo: 'cc' }, { banco: 'Sicredi', agencia: '0812', conta: '99887-0', tipo: 'cc' }],
  representante_cpf_mascarado: TERMO_PJ ? '***.982.247-**' : null,
  bancos: [{ codigo_banco: '001', nome_banco: 'Banco do Brasil', nome_curto: 'BB' }, { codigo_banco: '341', nome_banco: 'Itaú Unibanco', nome_curto: 'Itaú' },
    { codigo_banco: '748', nome_banco: 'Sicredi', nome_curto: 'Sicredi' }],
});

const q = new URLSearchParams(location.search);
const tela = q.get('tela') ?? 'mesclar';
const m = q.get('m') ?? 'novo';
const v = q.get('v') ?? '';
/* FIN-FINANC-LAYOUT-02 (a) — `&lib=formas`: as liberações nas quatro situações da tabela nova — em conta casada com desconto (tarifa/IOF:
   bruto 238.425,00, entrou 236.890,12), em conta a casar, direto ao fornecedor (com o nome e uma observação longa) e liquidação do anterior.
   UMA fonte para a aba Liberações do contrato e para a do modal Editar contrato (o mesmo `BlocoLiberacoes`). SINTÉTICO. */
function liberacoesDasFormas(telaBase: any): { libs: any[]; tela: any } {
  const L = (id: string, data: string, valor: number, forma: string, extra: any = {}) => ({ id, data, valor, forma, lancamento_id: null, fornecedor_id: null,
    contrato_liquidado_id: null, destinacao_id: null, observacao: null, cancelado_em: null, ...extra });
  const libs = [
    L('lb-1', '2026-07-30', 238425, 'conta', { lancamento_id: 'lc-lib-1' }),
    L('lb-2', '2026-08-31', 42075, 'conta'),
    L('lb-3', '2026-09-01', 280500, 'fornecedor', { fornecedor_id: 'fo-maq', destinacao_id: 'a6489445-256f-4802-8d88-a6f97985539a',
      observacao: 'Moderfrota exemplo · plantadeira 1211 · chassi sintético 1CQ0000AAA0000000 · NF 73.000 da filial de exemplo' }),
    L('lb-4', '2026-09-15', 1150000, 'liquidacao', { contrato_liquidado_id: 'fin-ant' }),
  ];
  const T = (l: any, entrou: number | null, aid: number) => ({ id: l.id, data: l.data, forma: l.forma, valor: l.valor, destinacao_id: l.destinacao_id,
    destino: l.destinacao_id ? 'Armazém Exemplo' : null, lancamento_id: l.lancamento_id, entrou, a_identificar: aid, excedente: 0 });
  return { libs, tela: { ...telaBase, liberacoes: [T(libs[0], 236890.12, 1534.88), T(libs[1], 0, 42075), T(libs[2], null, 0), T(libs[3], null, 0)],
    liberacoes_total: { qtde: 4, liberado: 1711000, entrou: 236890.12, a_identificar: 43609.88, excedente: 0 } } };
}
const LANC_DA_LIBERACAO = [{ id: 'lc-lib-1', descricao: 'Liberação financiamento Moderfrota exemplo', data_pagamento: '2026-07-30', data_vencimento: '2026-07-30', conta_destino_id: null, conta_bancaria_id: 'bb' }];
const FORNECEDOR_DA_LIBERACAO = [{ id: 'fo-maq', nome: 'Máquinas Agrícolas Exemplo Ltda' }];
/* UI-TEXTO-LONGO-01 — `&desc=curto|longo`: a MESMA tela com uma descrição curta ou com 300 caracteres (o caso do sêmen bovino). O gate
   compara as alturas das duas (modal, resumo lateral, lista de parcelas). Texto sintético. */
const desc = q.get('desc');
const DESC_CURTA = 'Sal mineral';
const DESC_LONGA = ('Sêmen Bovino - SAV EXEMPLO 1234/ 5678 · touro de teste com nome comprido · ').repeat(5).slice(0, 300);
const g = globalThis as any;
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const raiz = createRoot(document.getElementById('root')!);
/* FIN-FINANC-LAYOUT-03 — `&regua=10|11`: a régua única das tabelas de financiamento num dos dois tamanhos (os prints lado a lado para o
   Gabriel escolher); sem o parâmetro, a escolhida (`:root` de reguaDoFinanciamento.css). Na raiz do documento: vale também nos modais. */
if (q.get('regua') === '10' || q.get('regua') === '11') document.documentElement.classList.add(`regua-fin-${q.get('regua')}`);
/* UI-SIDEBAR-ESTREITA-01 — `&lateral=1` poe a barra lateral DE VERDADE (V2Sidebar com os seletores) no lugar do bloco azul. O nome do
   cliente e o da fazenda escolhidos vem de `&cli=` e `&faz=` (`Global` = o global); `&submenu=<grupo>` acende o grupo com a gaveta
   aberta. Sem os parametros, nomes SINTETICOS do pior caso (cliente e fazenda maiores que os reais). */
const LATERAL = q.get('lateral');
const CLI = q.get('cli') ?? 'Cliente Exemplo Nome Longo Agropecuária';
const FAZ = q.get('faz') ?? 'Fazenda Exemplo Nome Longo Retiro';
if (LATERAL) {
  /* ACESSO-UM-CLIENTE-01 — `&umcli=1`: o login que só tem UM cliente (perfil financeiro): o nome aparece travado no lugar do seletor */
  const clientes = q.get('umcli') ? [{ id: 'cli', nome: CLI, perfil: 'financeiro' }]
    : [{ id: 'cli', nome: CLI, perfil: 'admin_agroinblue' }, { id: 'cli2', nome: 'Cliente Exemplo Dois', perfil: 'admin_agroinblue' }];
  g.__clienteBancada = { clienteAtual: clientes[0], clientes, isAdmin: !q.get('umcli'), perfil: 'admin_agroinblue', loading: false,
    setClienteAtual: () => {}, resumoClientes: false, setResumoClientes: () => {} };
  const fazendas = [{ id: 'f1', nome: FAZ === 'Global' ? 'Faz. Exemplo' : FAZ, cliente_id: 'cli' }, { id: 'f2', nome: 'Faz. Exemplo Dois', cliente_id: 'cli' }];
  const atual = FAZ === 'Global' ? { id: '__global__', nome: 'Global', owner_id: '' } : fazendas[0];
  g.__fazendaBancada = { fazendas, fazendaAtual: atual, isGlobal: atual.id === '__global__', fazendaId: atual.id, setFazendaAtual: () => {} };
}
/* CPR-LARGURA-01 — `&semlateral=1`: sem a barra lateral, como o app no Ampliar (o shell a esconde: `intensivo`) */
const Lateral = () => q.get('semlateral') ? null : LATERAL ? (
  <TooltipProvider><V2Sidebar activeSection="financeiro-lanc" onNavigate={() => {}} drawerAtivo={q.get('submenu')} onDrawerToggle={() => {}}
    clienteSelector={<ClienteSelector />} fazendaSelector={q.get('umafaz') ? undefined : <FazendaSelector />} /></TooltipProvider>
) : <div style={{ width: LARGURA_DA_LATERAL, flexShrink: 0, background: '#1e3a5f' }} />;
/* a casca do V2 atras: a barra lateral (a largura do dono, `LARGURA_DA_LATERAL`) e a barra do topo de 96px. FORN-01b — `&barra=32` = a
   barra REAL de hoje (a `BarraSecao`, `h-8`, PR-BARRA-UNICA-01a), para as telas medidas contra o app: Fornecedores e Recorrencias;
   `data-casca` marca o rolador da PAGINA (o `check:ui-desloca` nao o conta como lista) */
const BARRA = Number(q.get('barra') ?? 96);
const Casca = ({ children }: { children?: React.ReactNode }) => (
  <div style={{ display: 'flex', height: '100vh' }}><Lateral />
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}><div style={{ height: BARRA, flexShrink: 0, background: BARRA === 32 ? '#1e3a5f' : '#e9edf2' }} />
      <div data-casca="" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>{children}</div></div></div>);
/* P153 — a resposta da `fn_conciliacao_historico_buscar` na bancada, SINTÉTICA no pior caso: 8 achados (o quadro mostra 6 e rola),
   textos maiores que as colunas, valores no teto, e o fornecedor que o banco não escreve (a faixa amarela). */
const HISTORICO_ACHADOS = {
  total: 8,
  achados: Array.from({ length: 8 }, (_, i) => ({
    /* P153b: todos os status (metade em aberto, sem pagamento; um de outra conta; um conciliado), Comp. · Venc., e a fazenda pelo código */
    lancamento_id: `h${i}`, data_pagamento: i % 2 === 0 ? null : `2031-0${(i % 9) + 1}-1${i % 9}`,
    data_vencimento: `2031-0${(i % 9) + 1}-1${i % 9}`, data_competencia: `2031-0${(i % 9) + 1}-01`,
    status_transacao: i % 2 === 0 ? (['previsto', 'programado', 'agendado', 'previsto'][i / 2]) : 'realizado', conciliado: i === 3,
    fazenda_codigo: 'PUR',
    banco: 'PAGAMENTO DE BOLETO - FORNECEDOR SINTÉTICO COM O NOME BEM COMPRIDO',
    descricao: 'Compra de Insumos para Suplementação do Rebanho de Engorda · Pedido 4521', fornecedor_id: 'f1',
    fornecedor: 'Cooperativa Agropecuária Exemplo dos Produtores Rurais do Vale Ltda', plano_conta_id: 'p1', centro: 'Pecuária Engorda',
    subcentro: 'Nutrição Engorda Suplementação Mineral e Proteinada', fazenda_id: 'fz1', fazenda: 'Fazenda Sintética do Exemplo Comprido',
    conta_bancaria_id: i === 2 || i === 5 ? 'itau' : 'bb', conta: 'Banco Exemplo com o Nome Comprido · Conta Movimento', valor: -99999999.99, onde: ['banco'],
  })),
  resumo: { fornecedor_id: 'f1', fornecedor: 'Cooperativa Agropecuária Exemplo dos Produtores Rurais do Vale Ltda', vezes: 8, desde: '2031-01-10' },
};
const montar = (n: React.ReactNode) => raiz.render(<QueryClientProvider client={qc}><MemoryRouter><Casca>{n}</Casca></MemoryRouter></QueryClientProvider>);
/* P79 — a tela cujo filtro mora na URL (`useFiltroUrl` lê `window.location`) monta no roteador do NAVEGADOR, como no app: no de memória
   dois cliques seguidos não se somariam */
const montarNaUrl = (n: React.ReactNode) => raiz.render(<QueryClientProvider client={qc}><BrowserRouter><Casca>{n}</Casca></BrowserRouter></QueryClientProvider>);

g.__fornecedoresBancada = LEITOR;
const bancoDeFornecedores = {
  from: (t: string, e: any) => {
    if (t === 'financeiro_fornecedores') {
      if (e.in.id) return e.in.id.map((id: string) => LINHAS[id] ?? LISTA.find((x: any) => x.id === id)).filter(Boolean);
      if (e.eq.ativo === false) return LISTA.filter((x: any) => x.ativo === false);
      if (e.eq.ativo === true) return LISTA.filter((x: any) => x.ativo !== false);
      return LISTA;
    }
    if (t === 'fornecedor_mesclagem_log') return RECENTES;
    /* FORN-01b — `&aviso=1`: um inativo (nao mesclado) que ainda tem lancamentos — a faixa nomeia ele (nome SINTETICO) */
    if (t === 'financeiro_lancamentos_v2' && q.get('aviso') && e.eq['financeiro_fornecedores.ativo'] === false)
      return Array.from({ length: 6 }, (_, i) => ({ id: `li${i}`, favorecido_id: 'x3', valor: 6479.33, financeiro_fornecedores: { id: 'x3', nome: String(LISTA.find((x: any) => x.id === 'x3')?.nome), ativo: false, fundido_em_id: null } }));
    if (t === 'financeiro_lancamentos_v2' && 'favorecido_id' in e.is) return [
      { id: 'p1', descricao: 'Pagamento de frete de gado para a Fazenda Exemplo — viagem de retorno' }, { id: 'p2', descricao: 'Pagamento de frete de gado para a Fazenda Exemplo — viagem de retorno' },
      { id: 'p3', descricao: 'Manutenção de cerca' }];
    return [];
  },
  rpc: (fn: string, a: any) => fn === 'fn_fornecedor_repetidos' ? GRUPOS : fn === 'fn_fornecedor_uso' ? USO[a.p_fornecedor] ?? { lancamentos: 0 }
    : fn === 'fn_fornecedor_buscar' ? buscarNaBancada(a) : fn === 'fn_fornecedor_sem_cadastro' ? SEM_CADASTRO
    : fn === 'fn_fornecedor_sem_cadastro_recentes' ? [] : fn === 'fn_fornecedor_lista' ? listaNaBancada(a) : null,
};
/* FORN-LISTA-01 — a RPC da lista, respondida pela bancada (a busca pela PROPRIA funcao da tela; ordem so' pelo nome; a regra do banco e'
   provada pelo teste SQL). Pior caso de proposito: cidade longa, 99.999 lancamentos, data cheia. */
/* FORN-01b — `&n=2356`: a lista do tamanho da real (2.356 ativos), para a paginação "1–50 de 2.356 · Página 1 de 48" */
const N_LISTA = Number(q.get('n') ?? 0);
const LISTA_GRANDE: any[] = N_LISTA > LISTA.length ? [...LISTA, ...Array.from({ length: N_LISTA - LISTA.length }, (_, i) => ({ id: `n${i}`, cliente_id: 'cli',
  nome: `Fornecedor Sintético ${String(i + 1).padStart(4, '0')} Comércio de Produtos Agropecuários`, nome_fantasia: i % 2 ? `Fantasia Sintética ${i + 1}` : null,
  cpf_cnpj: i % 3 ? null : '12.345.678/0001-90', ativo: true, created_at: '2026-01-01T10:00:00Z' }))] : (LISTA as any[]);
function listaNaBancada(a: any) {
  const casam: any[] = a.p_busca ? buscarFornecedores(LISTA_GRANDE, a.p_busca, 'todos') : LISTA_GRANDE;
  const sit = (f: any) => (f.fundido_em_id ? 'mesclado' : f.ativo === false ? 'inativo' : 'ativo');
  const contagens = { ativos: casam.filter((f) => sit(f) === 'ativo').length, inativos: casam.filter((f) => sit(f) === 'inativo').length,
    mesclados: casam.filter((f) => sit(f) === 'mesclado').length, todos: casam.length };
  const s = casam.filter((f) => a.p_situacao === 'todos' || sit(f) === String(a.p_situacao).slice(0, -1))
    .sort((x, y) => String(x.nome).localeCompare(String(y.nome), 'pt-BR'));
  const l = a.p_ids ? s.filter((f) => a.p_ids.includes(f.id)) : s;
  const de = a.p_offset ?? 0;
  const itens = l.slice(de, de + (a.p_limite ?? l.length)).map((f, i) => ({ ...f, municipio: f.municipio ?? (i % 2 ? 'Presidente Prudente' : null),
    uf: f.uf ?? (i % 2 ? 'SP' : null), lancamentos: i === 0 ? 99999 : (i * 7) % 23, ultimo_uso: i % 3 === 2 ? null : '2026-10-20', situacao: sit(f),
    dono_nome: f.fundido_em_id ? String(LINHAS[f.fundido_em_id]?.nome ?? '') : null }));
  return { total: l.length, contagens, documentos: s.map((f) => [f.id, f.cpf_cnpj ?? null]), itens };
}
/* FORN-BUSCA-UNICA-01 — a RPC da busca única, respondida pela PROPRIA funcao da tela (o espelho e' provado pelo teste SQL) */
function buscarNaBancada(a: any) {
  const achados = buscarFornecedores(LISTA as any[], a.p_busca ?? '', a.p_situacao ?? 'ativos');
  const de = a.p_offset ?? 0;
  const itens = (a.p_limite == null ? achados.slice(de) : achados.slice(de, de + a.p_limite)).map((f: any) => ({ ...f, uso: 0 }));
  return { total: achados.length, itens };
}

if (tela === 'mesclar') {
  g.__bancoBancada = bancoDeFornecedores;
  montar(<MesclarFornecedoresDialog aberto aoFechar={() => {}} clienteId="cli" inicial={q.get('vazio') ? undefined : { manter: 'b', absorver: ['c', 'm'] }} />);
} else if (tela === 'forma-pelo-extrato') {
  /* FORN-FORMA-PELO-EXTRATO-01 — o modal com o banco injetado (SINTÉTICO; nomes longos = o pior caso do "…"); `&passo=gravado` abre no 2 */
  const NOMES = ['Agropecuária Exemplo Comércio de Insumos Agrícolas e Veterinários Ltda', 'Distribuidora Modelo', 'Posto Rodovia Exemplo',
    'Veterinária Sintética', 'Casa do Produtor Modelo de Campo Grande', 'Energia Exemplo S.A.', 'Transportadora Exemplo de Gado Ltda'];
  const FORMAS: [string, string, string][] = [['PIX', 'PIX', 'PAGAMENTO PIX'], ['Boleto', 'Boleto', 'LIQUIDACAO BOLETO'], ['Débito', 'Débito', 'COMPRA DEBITO'],
    ['PIX', 'PIX', 'PIX ENVIADO'], ['PIX', 'PIX', 'PIX ENVIADO'], ['Débito Automático', 'Débito Automático', 'PAGTO ENERGIA'], ['Transferência', 'Transferência Bancária', 'TED ENVIADA']];
  const previa = Array.from({ length: 28 }, (_, i) => ({ fornecedor_id: `ff${i}`, nome: `${NOMES[i % NOMES.length]}${i >= NOMES.length ? ` ${i}` : ''}`,
    pagamentos: [14, 11, 22, 6, 8, 12, 3][i % 7] + i, iguais_pct: [100, 100, 95.5, 83.3, 87.5, 100, 100][i % 7], forma: FORMAS[i % 7][0],
    forma_cadastro: FORMAS[i % 7][1], exemplo: FORMAS[i % 7][2], chave_sugerida: i % 7 === 0 ? '12.345.678/0001-90' : null, tipo_chave: i % 7 === 0 ? 'CNPJ' : null,
    abertos_sem_forma: (i * 7) % 41, hoje_forma: i % 7 === 4 ? 'Boleto' : i % 7 === 5 ? 'Débito Automático' : null, hoje_chave: null }));
  const gravacoes = Array.from({ length: 6 }, (_, i) => ({ id: `op${i}`, fornecedor_id: `ff${i}`, forma: FORMAS[i][0], chave: i === 0 ? '12.345.678/0001-90' : null,
    lancamentos: Array.from({ length: 3 + i * 4 }, (_, k) => `l${k}`), recusados: i === 2 ? 1 : 0, feita_em: '2026-11-24T09:42:00Z',
    fornecedor: { nome: previa[i].nome } }));
  const fontes = { ler: async () => previa, gravacoes: async () => gravacoes,
    gravar: async (_c: string, ids: readonly string[], simular: boolean) => ({ ok: true, simulado: simular, fornecedores: ids.map((id) => ({ id })), lancamentos: 123 }),
    desfazer: async () => ({ ok: true, lancamentos_voltaram: 3, mantidos: [] }) };
  montar(<FormaPeloExtratoDialog aberto clienteId="cli" aoFechar={() => {}} fontes={fontes} />);
} else if (tela === 'fornecedores') {
  g.__bancoBancada = bancoDeFornecedores;
  /* FORN-01b — com `&barra=32` a tela entra como no app: sem o `p-3` da bancada, na secao de altura do V2 (`SECOES_APP_SHELL`) */
  montar(BARRA === 32 ? <div className="flex h-full min-h-0 w-full min-w-0 flex-col"><FinV2FornecedoresTab /></div> : <div className="p-3"><FinV2FornecedoresTab /></div>);
} else if (tela === 'financeiro') {
  /* FORN-BUSCA-UNICA-01 — a lista do Financeiro V2 (filtros + tabela), com o filtro de fornecedor da busca única */
  /* FIN-MODAL-FAZENDA-TRAVA-01 — `&v=volume`: o volume do NJ, sintético (2.356 ativos + 861 mesclados, ~3.000 lançamentos, 5 fazendas no Global) */
  if (q.get('n')) g.__nLanc = Number(q.get('n'));
  /* P94 — `&fantasma=1`: a sessão chega com a memória DESTE cliente apontando para cadastros que não existem (fornecedor, fazenda, conta)
     e com o instantâneo da OC (Competência + sem caixa): a tela abre com os avisos e os chips na faixa dos totais */
  if (q.get('fantasma')) {
    sessionStorage.setItem('financeirov2_filtros_ativos:cli', JSON.stringify({ fornecedorFiltro: 'forn-de-outro-cliente', fazendaId: 'faz-de-outro-cliente' }));
    sessionStorage.setItem('financeirov2_return_filters:cli', JSON.stringify({ dataPor: 'competencia', mostrarSemCaixa: true, anosSelecionados: ['2026'],
      fornecedorFiltro: 'forn-de-outro-cliente', fazendaId: 'faz-de-outro-cliente', contaOrigem: 'conta-de-outro-cliente' }));
  }
  const VOL = v === 'volume' ? volumeNJ() : null;
  if (VOL) { g.__fornecedoresBancada = VOL.fornecedores; g.__fazendaBancada = { fazendas: VOL.fazendas, fazendaAtual: { id: '__global__', nome: 'Global', owner_id: '' },
    isGlobal: true, fazendaId: '__global__', setFazendaAtual: () => {} }; }
  /* DOC-ANEXO-E-IMPORT-01 F2 — os documentos das linhas (o clipe e o popover): lf0 com 3 (boleto · comprovante · recibo, nomes longos = o pior
     caso do popover), lf1 com 1 (abre direto), lf2 com a mesma NF em PDF + XML (1 linha) + 1 boleto. SINTÉTICOS. */
  const docDoClipe = (id: string, lanc: string, especie: string, nome: string, data: string, extra: Record<string, unknown> = {}) => ({
    documento_id: id, lancamento_id: lanc, cliente_id: 'cli', origem: 'lancamento', operacao_id: null, especie, numero: null, serie: null,
    chave_acesso: null, nome, tipo: 'application/pdf', url: `cli/${lanc}/${id}.pdf`, data_emissao: data, valor_documento: null, emitente_id: null,
    emitente_nome: null, emitente_documento: null, observacao: null, cancelado: false, cancelado_motivo: null, versao: 1, ligado_a_qtd: 1,
    uploaded_em: '2026-10-02T12:00:00Z', ...extra });
  const DOCS_DO_CLIPE = [
    docDoClipe('dc1', 'lf0', 'boleto', 'Boleto da associação de produtores — mensalidade de setembro de 2026.pdf', '2026-09-11'),
    docDoClipe('dc2', 'lf0', 'comprovante', 'Comprovante de pagamento Banco Alfa 18-09-2026.pdf', '2026-09-18'),
    docDoClipe('dc3', 'lf0', 'recibo', 'Recibo do escritório de contabilidade set-2026.pdf', '2026-09-18'),
    docDoClipe('dc4', 'lf1', 'nf', 'NF 000.000.518.pdf', '2026-10-03', { numero: '518' }),
    docDoClipe('dc5', 'lf2', 'nf', 'NF 000.000.519.pdf', '2026-10-05', { numero: '519' }),
    docDoClipe('dc6', 'lf2', 'nf', 'NF 000.000.519.xml', '2026-10-05', { numero: '519', tipo: 'application/xml', url: 'cli/lf2/dc6.xml' }),
    docDoClipe('dc7', 'lf2', 'boleto', 'Boleto parcela 1.pdf', '2026-10-20'),
    /* DANFE-SOB-DEMANDA-01 — lf4: a NF só com o XML da Receita (sem arquivo guardado): o clipe mostra "PDF · DANFE" (gerado na hora) e "XML · Itens". SINTÉTICO. */
    docDoClipe('dc8', 'lf4', 'nf', 'NF 337107 (XML da Receita)', '2026-11-18', { numero: '337107', serie: '300', tipo: 'application/xml', url: null,
      chave_acesso: '50261106057223030240553000003371071561590540' }),
    /* ANEXO-COL-ALINHA-01 — lf3 com 12 (o contador de 2 dígitos: o clipe não sai do lugar). SINTÉTICOS. */
    ...Array.from({ length: 12 }, (_, i) => docDoClipe(`dc3-${i}`, 'lf3', 'recibo', `Recibo sintético ${i + 1}.pdf`, '2026-10-07')),
  ];
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'financeiro_lancamentos_v2' ? (e.in.id ? [] : VOL ? VOL.lancamentos : LANCAMENTOS)
      : t === 'vw_lancamento_documentos' && !VOL ? DOCS_DO_CLIPE.filter((d) => e.eq.lancamento_id == null || d.lancamento_id === e.eq.lancamento_id)
      : t === 'financeiro_fornecedores' ? (VOL ? VOL.fornecedores : LISTA)
      : t === 'financeiro_safras' ? [{ id: 's-pec', nome: 'Pecuária 25/26', codigo: '25/26-Pec', escopo_negocio: 'pecuaria', ativa: true },
        { id: 's-lav', nome: 'Mandioca 25/26', codigo: '25/26-MAND', escopo_negocio: 'agricultura', ativa: true }]
      : t === 'financeiro_contas_bancarias' ? [{ id: 'bb', nome_conta: 'Banco Alfa', banco: 'BB', fazenda_id: 'f1', ativo: true, ordem_exibicao: 1 }]
      /* BPO-GUIA-01 P2 — `&bpo=1`: o BPO ligado no cliente (a barra dos marcados ganha "Enviar para aprovação") */
      : t === 'financeiro_bpo_config' && q.get('bpo') ? [{ ativo: true }]
      /* LIVRO CAIXA F1 — `&livro=1`: o cliente tem produtor rural cadastrado (a coluna LC e o seletor "Livro caixa" aparecem) */
      : t === 'fiscal_titulares' && q.get('livro') === '1' ? [{ id: 'titular-sint' }] : [],
    rpc: (fn: string, a: any) => fn === 'get_anos_financeiro_v2' ? [{ ano: '2026' }] : fn === 'fn_parcelas_dos_lancamentos' ? {}
      /* P2 — a prévia do envio: entram as marcadas menos uma, que o banco recusa com o motivo (o pior caso da frase) */
      : fn === 'fn_aprovacao_enviar' ? { ok: true, simulado: a.p_simular, enviados: Math.max(0, (a.p_ids ?? []).length - 1), aprovados_pelo_mesmo: 0,
        recusados: (a.p_ids ?? []).slice(0, 1).map((id: string) => ({ id, motivo: 'já pago (realizado)' })) }
      : fn === 'fn_fin_v2_lista_pagina' ? paginaDaBancada(VOL ? VOL.lancamentos : LANCAMENTOS, a)
      /* LANC-ACOES-MASSA-01 fatia 1 — a prévia do Excluir/Marcar realizado: a 1ª fica de fora com a frase longa do banco (o pior caso), o resto muda */
      : fn === 'fn_lancamentos_cancelar' ? { ok: false, simulado: a.p_simular, precisa_entendi: true, cancelados: 0,
        linhas: (a.p_ids ?? []).map((id: string, i: number) => ({ id, pago: i === 1,
          desfaz: i === 1 ? { pagamento: { em: '2026-10-03', conta: 'Banco Alfa', valor: 99999999.99 }, conciliacao: [{ data: '2026-10-03', valor: 99999999.99, historico: 'PIX SINTETICO FRETE' }] } : {},
          recusa: i === 0
          ? { motivo: 'titulo_oc', frase: 'Título de operação comercial — desfaça pelo Desfazer compromisso' } : null })) }
      : fn === 'fn_lancamentos_realizar_lote' ? { simulado: a.p_simular, mudam: (a.p_itens ?? []).slice(1).map((i: any) => ({ id: i.id })), gesto: null,
        recusas: (a.p_itens ?? []).slice(0, 1).map((i: any) => ({ id: i.id, codigo: 'mes_fechado', frase: 'Exercício 2026 entregue no LCDPR: o consultor reabre com motivo.' })) }
      /* FIN-REGRA-VARIAVEL-FAZENDA-01 — `&regra=1`: o selo "N despesas no Administrativo" na faixa dos totais */
      : fn === 'fn_lancamentos_regra_fazenda_pendentes' && q.get('regra') ? PENDENTES_DA_REGRA() : null,
  };
  /* TABELA-ALTURA-FIXA-01 — com `&barra=32` a tela entra como no app (medido em 22/10: Lançamentos abre sem a sub-barra "Financeiro"):
     a barra da secao (32) e a secao que rola, sem o `p-3` da bancada */
  montar(BARRA === 32 ? <div className="w-full min-w-0"><FinanceiroV2Tab filtroAnoInicial="2026" /></div>
    : <div className="p-3 h-full"><FinanceiroV2Tab filtroAnoInicial="2026" /></div>);
} else if (tela === 'valor-inexistente') {
  /* P94 — os seletores da barra de Lançamentos com o valor fora das opções, na largura da barra (12 faixas): a frase vermelha cabe
     rolando no lugar, sem "…" e sem crescer o campo */
  const sel = 'h-6 text-[10px] bg-white border-[#C9D4E2]';
  const X = 'ffffffff-0000-0000-0000-000000000001';
  montar(
    <div className="p-3">
      <div className="grid grid-cols-12 gap-1 items-end" data-testid="barra-inexistente">
        <div className="col-span-2 min-w-0"><SearchableSelect value={X} onValueChange={() => {}} options={[{ value: 'f1', label: 'Faz. Exemplo' }]} allValue="__all__" allLabel="Todas" triggerClassName={sel} valorInexistente /></div>
        <div className="col-span-2 min-w-0"><ContaBancariaSelect value={X} onValueChange={() => {}} contas={[{ id: 'bb', nome_conta: 'Banco Alfa', nome_exibicao: null, tipo_conta: 'cc' }]} placeholder="Todas" prependItems={[{ value: '__all__', label: 'Todas' }]} className={sel} valorInexistente /></div>
        <div className="col-span-2 min-w-0"><SearchableSelect value="Subcentro de outro cliente" onValueChange={() => {}} options={[]} placeholder="Todos" valorInexistente /></div>
        <div className="col-span-2 min-w-0"><FavorecidoSelect value={X} onChange={() => {}} fornecedores={[]} situacao="todos" nomeInteiro limpavel rotuloDoVazio="Todos" placeholder="Todos"
          linhaDoDocumento={false} size="compact" triggerClassName="bg-white border-[#C9D4E2] !text-[9px]" valorInexistente /></div>
        <div className="col-span-2 min-w-0"><Select value={X} onValueChange={() => {}}><SelectTrigger className={`${sel} !border-destructive !text-destructive`}><SelectValue><ValorInexistente onLimpar={() => {}} /></SelectValue></SelectTrigger>
          <SelectContent><SelectItem value="__all__">Todas</SelectItem></SelectContent></Select></div>
      </div>
    </div>);
} else if (tela === 'fornecedor-cadastro') {
  g.__bancoBancada = { from: () => [], rpc: () => null };
  const linha = { ...LINHAS.b, inscricao_municipal: '1234567', cep: '79002-000', complemento: 'Sala 1001 Bloco B', bairro: 'Jardim dos Estados', telefone: '(67) 3333-4444',
    celular: '(67) 99999-8888', contato_nome: 'Maria Exemplo dos Santos', tipo_recebimento: 'Transferência Bancária', banco: '748 · Banco Exemplo', agencia: '0901', conta: '123456-7',
    tipo_conta: 'Corrente', nome_favorecido: 'Luiz Fernando Exemplo da Silva Ltda', cpf_cnpj_pagamento: '54.442.418/0001-88', observacao: 'Fornecedor de insumos; prazo 30 dias' };
  montar(<FornecedorFormDialog open onClose={() => {}} editing={linha as any} allFornecedores={[]} fazendas={[{ id: 'f1', nome: 'Faz. Exemplo' }] as any} clienteId="cli" onSaved={() => {}}
    lerCadastro={async () => []} lerLinha={async () => linha}
    lerUso={async () => ({ cadastradoEm: '2026-01-05T10:00:00Z', lancamentos: 6, comprasParceladas: 1, documentos: 4, ultimoLancamento: '2026-09-30' } as any)} />);
} else if (tela === 'valor-mov') {
  /* CONSUMO-VALOR-KG-ARROBA-01 (mock aprovado 30/11 16:31) — o VALOR DA MOVIMENTAÇÃO no painel de 300 px do modal (`v=padrao` com preço de
     estoque, `sugestao` sem preço com a sugestão e a fonte, `edicao` com o total gravado, `teto` valores no teto) e a lista Saídas › Cons.
     (`v=lista`: 13 consumos SINTÉTICOS, 4 com valor — o rodapé com "13 cab.", "9 sem valor" e as médias). */
  const painel = (el: React.ReactNode) => (
    <div className="flex h-full items-start justify-center bg-muted p-6">
      <div className="w-[300px] rounded-md border border-border bg-card p-2.5" data-testid="valor-mov-painel">
        <div className="mb-1.5 border-b border-border pb-1 text-[10px] font-semibold text-primary">VALOR DO CONSUMO</div>{el}
      </div>
    </div>
  );
  if (v === 'lista') {
    const L = (k: number, data: string, cat: string, peso: number, valor?: number) => ({ id: `c${k}`, data, tipo: 'consumo', categoria: cat, quantidade: 1,
      cenario: 'realizado', statusOperacional: 'realizado', pesoMedioKg: peso, valorTotal: valor, observacao: k % 4 === 0 ? 'Doação ao asilo da cidade vizinha' : 'Consumo Interno' });
    const LS = [L(1, '2026-01-22', 'vacas', 450), L(2, '2026-03-04', 'bois', 430), L(3, '2026-04-17', 'vacas', 480), L(4, '2026-04-20', 'desmama_f', 200),
      L(5, '2026-04-30', 'desmama_f', 140), L(6, '2026-06-09', 'novilhas', 380), L(7, '2026-06-09', 'bois', 380), L(8, '2026-08-14', 'novilhas', 500),
      L(9, '2026-09-11', 'bois', 450, 4000), L(10, '2026-10-09', 'vacas', 480, 5000), L(11, '2026-11-06', 'vacas', 350, 4025), L(12, '2026-11-12', 'vacas', 490, 5635),
      L(13, '2026-11-20', 'vacas', 499.99, 999999.99)];
    montar(<div className="h-full overflow-auto bg-card p-2" data-testid="valor-mov-lista"><UnifiedTable lancamentos={LS} onEdit={() => {}} subTipo="consumo" /></div>);
  } else {
    const Painel = () => {
      const [, setTotal] = React.useState<number | null>(null);
      return v === 'sugestao'
        ? <ValorDaMovimentacao qtd={1} pesoKgCab={350} onTotal={setTotal} padraoKg={null}
            avisoSemPadrao="Sem preço de estoque para Desmama fêmea em 11/2026. Informe o valor."
            sugestao={{ precoKg: 12, fonte: { tipo: 'valor_rebanho', anoMes: '2026-10' } }}
            notas={<p className="leading-tight text-muted-foreground">Entra na DRE como receita interna (Consumo Interno e Doações) e sai do estoque. Não movimenta caixa nem conta bancária.</p>} />
        : v === 'edicao' ? <ValorDaMovimentacao qtd={1} pesoKgCab={350} onTotal={setTotal} totalInicial={4025} padraoKg={12} fontePadrao="Vacas, 11/2026" />
        : v === 'teto' ? <ValorDaMovimentacao qtd={999} pesoKgCab={999.99} onTotal={setTotal} padraoKg={99.99} fontePadrao="Desmama fêmea, 11/2026" />
        : <ValorDaMovimentacao qtd={1} pesoKgCab={480} onTotal={setTotal} padraoKg={12} fontePadrao="Vacas, 10/2026"
            notas={<p className="leading-tight text-muted-foreground">Entra na DRE como receita interna (Consumo Interno e Doações) e sai do estoque. Não movimenta caixa nem conta bancária.</p>} />;
    };
    montar(painel(<Painel />));
  }
} else if (tela === 'mapa-importar') {
  /* MAPA-IMPORT-KMZ-01 etapa 2 — o "Importar mapa da fazenda" aberto (fazenda SINTÉTICA "BAR · Barra Bonita", sem pastos; `&pastos=sim`: 3
     pastos no cadastro). O arquivo entra pelo campo do próprio diálogo (a cena/o print usa `setInputFiles` com um KML SINTÉTICO). */
  g.__bancoBancada = { from: () => [], rpc: () => null };
  const PASTOS_IMP = q.get('pastos') === 'sim' ? [
    { id: 'p1', nome: 'Pasto 01', fazenda_id: 'bar', ativo: true, data_fim: null },
    { id: 'p2', nome: 'Retiro', fazenda_id: 'bar', ativo: true, data_fim: null },
    { id: 'p3', nome: 'Mangueira', fazenda_id: 'bar', ativo: true, data_fim: null }] as any : [];
  montar(<KmlUploadDialog open onOpenChange={() => {}} onUpload={async () => false} pastos={PASTOS_IMP} fazendaId="bar" fazendaCodigo="BAR"
    fazendaNome="Barra Bonita" />);
} else if (tela === 'mapa-dialogos') {
  /* MAPA pacote 03 — os diálogos novos do mapa (dado SINTÉTICO, nomes longos de propósito): `v=` apagar (sem histórico: 3 caminhos + fica com),
     apagar-historico (inativar desligado com a frase do banco), substitui (12 antigos + o quadro de 14 meses), encerrar (13 sem desenho) */
  const MESES = Array.from({ length: 14 }, (_, i) => { const d = new Date(2025, 10 + i, 1); return { ano_mes: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, antes_ha: 762.07, depois_ha: i >= 13 ? 799.84 : 762.07 }; });
  g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_mapa_substituir' ? { encerra_em: '2026-11', meses: MESES } : fn === 'fn_pastos_encerrar_lote' ? { ok: true } : null };
  const ANTIGOS = ['R01', 'R02', 'R03', 'R03 FORMA', 'R03_B', 'R04', 'R05', 'R06', 'R07', 'L01', 'L_02', 'CORREDOR DA REPRESA DO RETIRO DE CIMA']
    .map((nome, i) => ({ id: `p${i}`, nome, ativo: true, tipo_uso: 'eucalipto', areaHa: 50 + i * 7.31, data_fim: null }));
  const fecha = () => {};
  montar(v === 'substitui'
    ? <SubstituirDialog modo="substitui" geo={{ id: 'g1', nome: 'Eucalipto', areaHa: 799.84 }} pastos={ANTIGOS} aoFechar={fecha} aoGravou={fecha} />
    : v === 'encerrar'
      ? <EncerrarEmLoteDialog pastos={[...ANTIGOS, { id: 'res', nome: 'Reserva Legal averbada da matrícula 12.345', tipo_uso: 'reserva', areaHa: 169.8 }]} aoFechar={fecha} aoGravou={fecha} />
      : <ApagarPoligonoLigadoDialog nome="RESERVA LEGAL DO RETIRO DE CIMA" pastoNome="RESERVA LEGAL DO RETIRO DE CIMA" pastoAreaHa={152.68}
          candidatos={v === 'apagar' ? [{ value: 'g2', label: 'Sucuri I-B' }] : []}
          prever={async () => (v === 'apagar-historico'
            ? { podeInativar: false, frase: 'Não dá: o pasto RESERVA LEGAL DO RETIRO DE CIMA tem 3 meses fechados, 12 movimentações — encerre por mês (vigência) em vez de inativar.' }
            : { podeInativar: true, frase: null })}
          gravar={async () => null} ficaCom={fecha} aoFechar={fecha} />);
} else if (tela === 'morte') {
  /* UI-SELETOR-PADRAO-01 (mock aprovado 28/11 09:40) — o modal Morte na régua (sem o bloco grande de cima): `v=` '' o formulário,
     `outro` o "Outro" com o motivo digitado (o campo aparece embaixo). Categorias e fazenda SINTÉTICAS, nome de fazenda longo. */
  g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'get_status_pilares_fechamento' ? { p1_mapa_pastos: { status: 'aberto' } } : null };
  const mascara = (t: string) => ({ displayValue: t, onChange: () => {}, onBlur: () => {}, onFocus: () => {} });
  const Morte = () => {
    const [motivo, setMotivo] = React.useState(v === 'outro' ? '__custom__' : '');
    const [outro, setOutro] = React.useState(v === 'outro' ? 'Não mamou depois do parto, encontrado no pasto da beira do rio' : '');
    const [base, setBase] = React.useState('');
    return (
      <Dialog open><DialogContent className="max-w-5xl max-h-none p-0 gap-0 overflow-hidden [&>button.absolute]:hidden">
        <MorteModalShell modo="criacao" data="2026-11-01" setData={() => {}} qtdInput={mascara('1')} pesoInput={mascara('450,00')}
          categoria="vacas" setCategoria={() => {}} categoriasDisponiveis={[{ value: 'vacas', label: 'Vacas' }, { value: 'novilhas', label: 'Novilhas' }, { value: 'bezerros', label: 'Bezerros machos' }, { value: 'touros', label: 'Touros' }]}
          observacao={base} setObservacao={setBase} morteFazendaId="f" setMorteFazendaId={() => {}} fazendasOC={[{ id: 'f', nome: 'Fazenda Sintética da Baía Grande do Exemplo' }]}
          morteFazendaNome="Fazenda Sintética da Baía Grande do Exemplo" morteFazendaFalta={false}
          motivoMorte={motivo} setMotivoMorte={setMotivo} motivoMorteCustom={outro} setMotivoMorteCustom={setOutro}
          motivosDisponiveis={['Raio', 'Picada de cobra', 'Doença respiratória', 'Tristeza parasitária', 'Clostridiose', 'Intoxicação por planta', 'Acidente', 'Desidratação', 'Parto distócico', 'Ataque de animal', 'Causa desconhecida']}
          valorMorte={null} setValorMorte={() => {}} morteQtd={1} mortePeso={450} submitting={false} handleRequestRegister={() => {}} fecharModalOCComAutosave={() => {}} />
      </DialogContent></Dialog>
    );
  };
  montar(<Morte />);
} else if (tela === 'vinculo-contrato') {
  /* FINANC-VINCULO-OBRIGATORIO-01 FASE 1 (mock aprovado com ajuste) — `v=lista`: "Vincular a um contrato" (nenhum escolhido; o de parcela de valor
     igual com o selo), `v=escolhido`: um escolhido (a frase do encargo), `v=pendencias`: a lista de todas, com o ano. Pior caso SINTÉTICO: nº de
     20, credor de 39, descrição de 43, valores na casa das dezenas de milhões. */
  const CONTRATOS = [
    { id: 'f1', numero_contrato: 'C_102.022.070.010200', descricao: 'Custeio pecuário de reforma de pastagem ex', credor_id: 'b1', data_contrato: '2025-11-21', valor_total: 48500000, status: 'ativo', natureza: 'financiamento' },
    { id: 'f2', numero_contrato: '197006191819500', descricao: 'Custeio agrícola sintético', credor_id: 'b2', data_contrato: '2026-04-30', valor_total: 2000000, status: 'ativo', natureza: 'financiamento' },
    { id: 'f3', numero_contrato: '237/1702/2025/005', descricao: 'Investimento', credor_id: 'b1', data_contrato: '2025-09-30', valor_total: 3300000, status: 'ativo', natureza: 'financiamento' },
    { id: 'f4', numero_contrato: '541.203.246', descricao: 'Capital de giro', credor_id: 'b3', data_contrato: '2025-07-23', valor_total: 800000, status: 'quitado', natureza: 'financiamento' },
  ];
  const CREDORES = [{ id: 'b1', nome: 'Banco Exemplo de Desenvolvimento Regional' }, { id: 'b2', nome: 'Banco Exemplo BBA' }, { id: 'b3', nome: 'Cooperativa Exemplo' }];
  const PEND = Array.from({ length: 24 }, (_x, k) => ({ lancamento_id: `l${k}`, data: `20${20 + (k % 7)}-${String((k % 12) + 1).padStart(2, '0')}-15`, valor: 12345678.9 / (k + 1),
    tipo: ['juros', 'amortizacao', 'captacao'][k % 3], subcentro: ['Juros de Financiamento Pecuária', 'Amortização Financiamento Agricultura', 'Entrada de Financiamento Administrativo'][k % 3],
    fornecedor: 'Banco Exemplo de Desenvolvimento Regional', descricao: 'Pagamento de juros da operação de custeio pecuário exemplo' }));
  g.__bancoBancada = {
    from: (t: string) => t === 'financiamentos' ? CONTRATOS : t === 'financeiro_fornecedores' ? CREDORES : [],
    rpc: (fn: string) => fn === 'fn_financiamentos_situacao_lote' ? {} : fn === 'fn_financiamento_vinculos_pendentes'
      ? { ok: true, anos: [2026, 2025, 2024, 2023, 2022, 2021, 2020].map((ano) => ({ ano, n: 88, valor: 2334125.64 })), itens: PEND }
      : fn === 'fn_lancamento_financiamento' ? null : null,
  };
  const exata = { parcelaId: 'q3', financiamentoId: 'f2', numeroContrato: '197006191819500', numeroParcela: 3, vencimento: '2027-04-30', papel: 'juros' };
  montar(v === 'pendencias' ? <PendenciasDeVinculo clienteId="cli" aoFechar={() => {}} />
    : <VincularAUmContrato lancamentoId="l1" clienteId="cli" tipo="juros" subcentro="Juros de Financiamento Pecuária" valor={12345678.9} data="2026-10-30"
        exata={exata} aoFechar={() => {}} aoVincular={() => {}} onCriarContrato={() => {}} />);
} else if (tela === 'financiamentos-lista') {
  /* FIN-FINANC-LAYOUT-03 — a aba Financiamentos da lista (o `ListaDeFinanciamentos`, que só desenha: os contratos chegam prontos), no
     pior caso SINTÉTICO com os TAMANHOS REAIS do proto (12/11: descrição até 43 caracteres, credor até 39, nº até 20): o nº de contrato mais
     longo, valores na casa das dezenas de milhões, um contrato sem liberação gravada ("?" e "+ ?" na soma), as pendências mais largas
     ("amort. s/ lanç. +1 pendência") e os encerrados. */
  const sal = (contratado: number, liberado: number | null, amortizado: number, pend: string[] = []) => ({ aplicaSaldo: true, regra: null, contratado,
    liberado, liberacoes: liberado === null ? 0 : 1, amortizado, saldo: liberado === null ? null : liberado - amortizado, jurosPagos: 0, jurosPrevistos: 0, foraDasSomas: false, pendencias: pend });
  const k = (id: string, numero: string | null, banco: string, descricao: string, status: string, saldo: any, linha: [string, string] | null, data: string, prox: string | null): any => ({
    id, numeroContrato: numero, banco, bancoDocumento: '11.222.333/0001-81', descricao, status, linhaCreditoId: linha?.[0] ?? null, linhaCreditoNome: linha?.[1] ?? null,
    sucessorNumero: status === 'rolado' ? 'C_998.877.665.540001' : null, saldo, proxVencimento: prox, data, dataOrigem: 'liberacao' });
  const FCO: [string, string] = ['l-fco', 'FCO Rural Exemplo · Investimento Pecuário'];
  const contratos = [
    k('c1', 'C_102.022.070.010200', 'Banco Exemplo de Desenvolvimento Regional', 'Custeio pecuário de reforma de pastagem ex', 'ativo', sal(48500000, 48500000, 12125000, ['amortizacao_sem_lancamento', 'sem_documento']), FCO, '2025-11-21', '2026-12-15'),
    k('c2', 'PR-78.179-EX', 'Banco Exemplo', 'Armazém e máquinas · contrato sintético', 'ativo', sal(7200000, 7188000, 0, ['amortizacao_sem_lancamento']), FCO, '2025-11-21', '2027-01-10'),
    k('c3', '40/00123-4', 'Cooperativa Exemplo', 'Capital de giro', 'ativo', sal(950000, null, 0, ['sem_liberacao']), null, '2026-03-02', '2026-11-30'),
    k('c4', 'CT-6362662/26', 'Máquinas Exemplo', 'Trator 6M exemplo', 'prorrogado', sal(1480000, 1480000, 370000, ['aditivo_a_anexar']), null, '2026-02-10', '2026-12-05'),
    k('c5', '123456789', 'Banco Exemplo', 'Empréstimo pessoal sintético', 'ativo', sal(250000, 250000, 125000), null, '2024-06-14', '2026-12-14'),
    k('c6', 'C_100.000.000.000001', 'Banco Exemplo', 'Contrato quitado', 'quitado', sal(100000, 100000, 100000), null, '2022-01-05', null),
    k('c7', 'C_100.000.000.000002', 'Banco Exemplo', 'Contrato rolado', 'rolado', sal(300000, 300000, 300000), null, '2023-01-05', null),
  ];
  const Lista = () => { const [ab, setAb] = React.useState(q.get('enc') === '1');
    return <div style={{ height: '100%', padding: '8px 16px 4px' }}><ListaDeFinanciamentos contratos={contratos} encerradosAbertos={ab} aoAlternarEncerrados={() => setAb((x) => !x)}
      aoAbrir={() => {}} mostrarBanco parcelasAPagar={14230500} aoAbrirCronograma={() => {}}
      /* FIN-GUARDA-CHUVA G2 — `&linha=1`: o grupo da linha FCO com o ✎ e a faixa Limite · Liberado · Falta liberar · Saldo · Juros (maiores valores) */
      faixasDasLinhas={q.get('linha') === '1' ? new Map([['l-fco', faixaDaLinha({ contratos: 2, contratado: 55700000, liberado: 55688000, liberadoPorLiquidacao: 0,
        faltaLiberar: 12312000, saldo: 43563000, jurosPagos: 12345678.9 }, 68000000)]]) : undefined}
      aoAbrirLinha={q.get('linha') === '1' ? () => {} : undefined} /></div>; };
  montar(<Lista />);
} else if (tela === 'compras-parceladas' || tela === 'parcelamentos') {
  /* COMPRAS-PARC-NF-01 — a aba "Compras parceladas" (a página real) no pior caso SINTÉTICO: 25 compras, descrição e credor de 60 letras,
     valores de 9 dígitos; a NF pela nota já vinculada às parcelas: uma compra com 6 notas (chip "NF 288 +5"), notas de 9 dígitos, e sem nota ("—").
     O `antes` abre a aba (a página nasce em Financiamentos). */
  const LONGO = 'COMERCIAL AGRÍCOLA DE PEÇAS E IMPLEMENTOS EXEMPLO SINTÉTICO LTDA';
  const fins = Array.from({ length: 25 }, (_x, i) => ({ id: `cp${i}`, cliente_id: 'cli', natureza: 'parcelamento', status: i % 7 === 6 ? 'quitado' : 'ativo',
    descricao: i % 3 ? `Compra parcelada de implementos e peças para o trator 7515 exemplo ${i}` : `Ração ${i}`, numero_contrato: null,
    /* COMPRAS-PARC-LAYOUT-02 — uma em cada 5 no Administrativo (o sufixo ADM e a última opção do filtro Atividade) */
    tipo_financiamento: i % 5 === 4 ? 'administrativo' : i % 2 ? 'agricultura' : 'pecuaria', credor_id: `cr${i % 4}`, valor_total: 123456789.01 - i * 1000003.3, total_parcelas: 12,
    data_contrato: `2026-${String(1 + (i % 10)).padStart(2, '0')}-${String(1 + (i % 27)).padStart(2, '0')}`, created_at: '2026-01-01', baixa_em: null,
    financeiro_fornecedores: { nome: i % 4 ? LONGO : 'Agro Exemplo', cpf_cnpj: '11.222.333/0001-81', nome_fantasia: null, aliases_norm: [], ativo: true } }));
  const nf = (lanc: string, n: number) => ({ lancamento_id: lanc, documento_id: `d${n}`, especie: 'nf', numero: n < 1000 ? `000.000.${n}` : n.toLocaleString('pt-BR'),
    serie: '1', data_emissao: '2026-10-06', valor_documento: 98765432.1, emitente_nome: LONGO, cliente_id: 'cli', cancelado: false });
  const parcelas = fins.flatMap((f) => [{ financiamento_id: f.id, lancamento_id: `l-${f.id}-1` }, { financiamento_id: f.id, lancamento_id: `l-${f.id}-2` }]);
  const docs = [...[288, 289, 402, 403, 404, 405].map((n) => nf('l-cp1-1', n)), nf('l-cp1-2', 404),
    /* COMPRAS-PARC-LAYOUT-02 — o pior chip: 3 notas de 9 dígitos ("NF 999999997 +2") */
    ...[999999997, 999999998, 999999999].map((n) => nf('l-cp0-1', n)),
    ...fins.slice(2).flatMap((f, i) => (i % 4 === 3 ? [] : [nf(`l-${f.id}-1`, 123456700 + i * 37)]))];
  /* PARCELAMENTOS-01 — a tela nova com os MESMOS dados (a aba pela URL: `aba=parcelas|consorcios|seguros`); os seguros SINTÉTICOS no pior caso:
     seguradora de 40 letras, apólice com endosso longo, 7 bens, vida com pessoas, prêmio sem valor; a cp3 é a compra de um seguro (sai de Compras) */
  const SEGURADORA = 'Porto Seguro Companhia de Seguros Gerais';
  const seguros = [
    { id: 's1', seguradora: SEGURADORA, apolice: '0531 20 4510560', endosso: 'item 19', ramo: 'veiculo', pessoal: false, segurado: 'Produtor Exemplo', vigencia_inicio: '2026-07-16',
      vigencia_fim: '2027-07-16', premio: 10545.05, importancia_segurada: null, forma_pagamento: 'compra_parcelada', financiamento_id: 'cp3', situacao: 'vigente', parcelas: 10, pagas: 3,
      pago: 3163.5, a_pagar: 7381.55, vencido: 1054.5, proximo_vencimento: '2026-12-20', pendencias: ['parcela_vencida_prevista'], bens: [], pessoas: [] },
    { id: 's2', seguradora: 'Bradesco Auto/Re Companhia de Seguros', apolice: '001779', endosso: null, ramo: 'maquinas_equipamentos', pessoal: false, segurado: 'Produtor Exemplo',
      vigencia_inicio: '2026-10-09', vigencia_fim: '2027-10-09', premio: 11130.45, importancia_segurada: 1260000, forma_pagamento: 'fora_do_sistema', financiamento_id: null, situacao: 'vigente',
      parcelas: 0, pagas: 0, pago: null, a_pagar: null, vencido: null, proximo_vencimento: null, pendencias: ['sem_apolice'],
      bens: Array.from({ length: 7 }, (_x, i) => ({ bem_id: `b${i}`, codigo: `MAQ-0${10 + i}`, descricao: `Trator Exemplo ${i} com nome comprido de máquina` })), pessoas: [] },
    { id: 's3', seguradora: 'Allianz Seguros S/A', apolice: '5177202526910028957', endosso: '1', ramo: 'vida', pessoal: true, segurado: 'Produtor Exemplo', vigencia_inicio: '2026-09-23',
      vigencia_fim: '2027-09-23', premio: 6898.68, importancia_segurada: null, forma_pagamento: 'fora_do_sistema', financiamento_id: null, situacao: 'vigente', parcelas: 0, pagas: 0,
      pago: null, a_pagar: null, vencido: null, proximo_vencimento: null, pendencias: [], bens: [],
      pessoas: [{ id: 'p1', origem: 'titular', nome: 'Produtor Exemplo da Silva', parentesco: null }, { id: 'p2', origem: 'familia', nome: 'Esposa Exemplo', parentesco: 'esposa' }] },
    { id: 's4', seguradora: SEGURADORA, apolice: '237.210-0', endosso: null, ramo: 'vida_grupo', pessoal: false, segurado: 'Produtor Exemplo', vigencia_inicio: '2026-10-02',
      vigencia_fim: '2027-10-02', premio: null, importancia_segurada: 440899.32, forma_pagamento: 'fora_do_sistema', financiamento_id: null, situacao: 'vigente', parcelas: 0, pagas: 0,
      pago: null, a_pagar: null, vencido: null, proximo_vencimento: null, pendencias: [], bens: [], pessoas: [] },
  ];
  g.__bancoBancada = {
    from: (t: string) => t === 'financiamentos' ? fins : t === 'financiamento_parcelas' ? parcelas : t === 'vw_lancamento_documentos' ? docs : [],
    rpc: (fn: string) => (fn === 'fn_financiamentos_situacao_lote' ? {} : fn === 'fn_seguros_lista' ? seguros : null),
  };
  if (tela === 'parcelamentos') {
    const aba = new URLSearchParams(location.search).get('aba');
    void import('@/pages/ParcelamentosPage').then((m) => montar(<m.default abaInicial={aba === 'consorcios' || aba === 'seguros' ? aba : 'parcelas'} />));
  } else montar(<FinanciamentosListaPage />);
} else if (tela === 'linha-credito') {
  /* FIN-GUARDA-CHUVA G2 — o modal da LINHA DE CRÉDITO (820×560), SINTÉTICO: a linha com limite e 4 contratos-filhos (descrição longa, um de
     outro banco, um sem liberação), o aviso de outro credor; `&v=nova` = linha nova (sem contratos); `&v=previa` abre com a revisão feita
     (o `antes` clica em Revisar: a prévia antes × depois na área fixa de 96px). */
  const CREDOR = String(LISTA[0].id);
  const linhaB: any = { id: 'l1', credorId: CREDOR, credorNome: String(LISTA[0].nome), numero: 'PR-78.179-EX', programa: 'FCO Rural Exemplo · Investimento Pecuário',
    descricao: 'Linha sintética de investimento', limite: 68000000, vigenciaInicio: '2025-11-21', vigenciaFim: '2027-11-21', cancelada: false };
  const ct = (id: string, numero: string, descricao: string, contratado: number, liberado: number, saldo: number, juros: number, outro = false) =>
    ({ id, numero, descricao, status: 'ativo', contratado, liberado, liberado_por_liquidacao: 0, saldo, juros_pagos: juros, credor_diferente: outro });
  g.__bancoBancada = {
    from: bancoDeFornecedores.from,
    rpc: (fn: string) => fn === 'fn_linha_credito_tela' ? {
      linha: { id: 'l1', credor_id: CREDOR, credor: linhaB.credorNome, numero: linhaB.numero, programa: linhaB.programa, descricao: linhaB.descricao,
        limite: 68000000, vigencia_inicio: '2025-11-21', vigencia_fim: '2027-11-21' },
      contratos: [
        ct('c1', 'C_102.022.070.010200', 'Custeio pecuário de reforma de pastagem e aquisição de máquinas exemplo', 48500000, 48500000, 36375000, 9876543.21),
        ct('c2', 'PR-78.179-EX-2', 'Armazém e máquinas · contrato sintético', 7200000, 7188000, 7188000, 2469135.69),
        ct('c3', '40/00123-4', 'Capital de giro', 950000, 0, 0, 0),
        ct('c4', 'CT-6362662/26', 'Trator de outro banco', 1480000, 1480000, 1110000, 0, true),
        ct('c5', 'PR-78.192-EX', 'Balança e currais', 636939, 318456, 318456, 41234.5),
        ct('c6', 'PR-79.502-EX', 'Máquinas agrícolas', 2000000, 2000000, 1800000, 150000),
        ct('c7', 'C_102.022.070.010201', 'Reforma de cercas', 400000, 400000, 400000, 0),
      ],
      totais: { contratos: 4, contratado: 58130000, liberado: 57168000, liberado_por_liquidacao: 0, falta_liberar: 10832000, saldo: 44673000, juros_pagos: 12345678.9 },
      avisos: [{ codigo: 'contrato_de_outro_credor' }],
    } : fn === 'fn_linha_credito_salvar' ? { ok: true, simulado: true, sem_mudanca: false, id: 'l1',
      antes: { credor_id: CREDOR, numero: linhaB.numero, programa: linhaB.programa, descricao: linhaB.descricao, limite: 68000000, vigencia_inicio: '2025-11-21', vigencia_fim: '2027-11-21' },
      depois: { credor_id: CREDOR, numero: linhaB.numero, programa: linhaB.programa, descricao: linhaB.descricao, limite: 72500000, vigencia_inicio: '2025-11-21', vigencia_fim: '2028-11-21' },
      avisos: [{ codigo: 'contratado_maior_que_limite' }] } : null,
  };
  montar(<LinhaCreditoDialog aberto aoFechar={() => {}} clienteId="cli" linha={v === 'nova' ? null : linhaB} aoGravar={() => {}} aoAbrirContrato={() => {}} />);
} else if (tela === 'contrato') {
  /* FIN-CONTRATO-TELA-FONTE-01 — `&v=titulo` (título de 120 caracteres), `&v=parcelamento` (compra parcelada com conta longa nas parcelas),
     `&v=consorcio` (o detalhe entrega ao modal do consórcio); sem `v`, o financiamento de sempre. Tudo SINTÉTICO. */
  const base: any = contrato;
  const CONTA_LONGA = 'Banco Exemplo Cooperativo de Crédito Rural · Agência Centro · conta corrente 0012345-6';
  const d: any = v === 'titulo'
    ? { ...base, fin: { ...base.fin, descricao: ('Custeio pecuário de reforma de pastagem e aquisição de máquinas para a fazenda exemplo ').repeat(2).slice(0, 120) } }
    : v === 'parcelamento'
      ? { ...base, fin: { ...base.fin, natureza: 'parcelamento', descricao: 'Compra de sal mineral em 15 parcelas' },
          situacao: { ...base.situacao, natureza: 'parcelamento', parcelas: base.situacao.parcelas.map((x: any) => ({ ...x, conta_nome: CONTA_LONGA,
            competencia: x.data_vencimento, valor_principal: x.valor_total, valor_juros: 0, lancamento_id: x.lancamento_id ?? x.lancamento_juros_id,
            tipo_documento: 'Nota Fiscal', numero_documento: '000012345' })) } }
      : base;
  const c: any = consorcio;
  if (v === 'consorcio') d.fin = { ...base.fin, id: c.tela.contrato.id, natureza: 'consorcio' };
  /* FIN-FINANC-LAYOUT-02 — `&v=curto`: o mesmo crédito com 3 parcelas (a 1ª paga, a 2ª sem lançamento nenhum, a 3ª a vencer), valores de
     milhares: o contrato CURTO do gate, ao lado do de 15 parcelas. SINTÉTICO. */
  if (v === 'curto') {
    const [a, b, cc]: any[] = base.situacao.parcelas.slice(5, 8);
    const sit = [
      { ...a, numero: 1, valor_principal: 40000, valor_juros: 1404.03, valor_total: 41404.03, situacao: 'paga', pago_em: '2026-07-24', valor_pago: 41404.03, prazo: { dias: 2, tipo: 'antes' } },
      { ...b, numero: 2, valor_principal: 40000, valor_juros: 936.02, valor_total: 40936.02, lancamento_id: null, lancamento_juros_id: null, situacao: 'vencida', prazo: { dias: 41, tipo: 'vencida' } },
      { ...cc, numero: 3, valor_principal: 40000, valor_juros: 468.01, valor_total: 40468.01, prazo: { dias: 324, tipo: 'a_vencer' } },
    ];
    d.situacao = { ...base.situacao, parcelas: sit, cartoes: { ...base.situacao.cartoes, parcelas: 3, pagas: 1, pago: 41404.03, a_vencer_qtde: 1, a_vencer: 40468.01,
      vencido_qtde: 1, vencido: 40936.02, soma_principal: 120000, soma_total: 122808.06, juros_previstos: 2808.06, valor_contrato: 120000 } };
    d.parcelas = base.parcelas.slice(5, 8).map((x: any, i: number) => ({ ...x, id: sit[i].id, numero_parcela: i + 1, lancamento_id: sit[i].lancamento_id, lancamento_juros_id: sit[i].lancamento_juros_id }));
    d.fin = { ...base.fin, total_parcelas: 3, valor_total: 120000, descricao: 'Custeio Exemplo curto' };
  }
  /* FIN-PARCELA-VALOR-ZERO-01 — `&zero=1`: a 1ª parcela sem nada a pagar e não paga, vencida no calendário (o banco manda `sem_valor`) */
  if (q.get('zero') === '1') d.situacao = { ...d.situacao, parcelas: d.situacao.parcelas.map((x: any, i: number) => (i === 0
    ? { ...x, valor_principal: 0, valor_juros: 0, valor_total: 0, valor_pago: 0, situacao: 'pendente', sem_valor: true, pago_em: null, prazo: null, lancamento_id: null, lancamento_juros_id: null }
    : x)) };
  /* FIN-FINANC-LAYOUT-02 (a) — `&lib=formas`: as liberações nas três situações da tabela nova — em conta casada com desconto (tarifa/IOF:
     bruto 238.425,00, entrou 236.890,12), em conta a casar, direto ao fornecedor (com o nome) e liquidação do anterior. SINTÉTICO. */
  const LIB_FORMAS = q.get('lib') === 'formas';
  if (LIB_FORMAS) { const lf = liberacoesDasFormas(d.tela); d.liberacoes = lf.libs; d.tela = lf.tela; }
  /* PARC-DOCS-TABELA-01 — `&np=N`: a compra parcelada com N parcelas de R$ 344,00 (o caso real tem 2), todas com lançamento, e
     `&docs=1` uma nota da compra ligada a elas (a lista de documentos da aba ocupa a sua linha). Tudo SINTÉTICO. */
  const NP = Number(q.get('np') ?? 0);
  if (v === 'parcelamento' && NP > 0) {
    const t0: any = d.situacao.parcelas[0], p0: any = base.parcelas[0];
    const venc = (i: number) => { const dt = new Date(Date.UTC(2026, 9 + i, 9)); return dt.toISOString().slice(0, 10); };
    d.parcelas = Array.from({ length: NP }, (_x, i) => ({ ...p0, id: `pp-${i + 1}`, numero_parcela: i + 1, data_vencimento: venc(i), valor_principal: 344, valor_juros: 0,
      valor_total: 344, lancamento_id: `lp-${i + 1}`, lancamento_juros_id: null, status: 'pendente' }));
    d.situacao = { ...d.situacao, parcelas: Array.from({ length: NP }, (_x, i) => ({ ...t0, id: `pp-${i + 1}`, numero: i + 1, data_vencimento: venc(i), competencia: venc(i),
      valor_principal: 344, valor_juros: 0, valor_total: 344, lancamento_id: `lp-${i + 1}`, lancamento_juros_id: null, situacao: 'pendente', prazo: { dias: 17 + 28 * i, tipo: 'a_vencer' },
      conta_nome: CONTA_LONGA, tipo_documento: 'Nota Fiscal', numero_documento: '000012345' })),
      cartoes: { ...d.situacao.cartoes, parcelas: NP, a_vencer_qtde: NP, vencido_qtde: 0, vencido: 0, soma_principal: 344 * NP, soma_total: 344 * NP, a_vencer: 344 * NP, juros_previstos: 0, valor_contrato: 344 * NP } };
    d.fin = { ...d.fin, total_parcelas: NP, valor_total: 344 * NP, descricao: 'Max Prata Exemplo FR 500 ML · compra sintética de medicamento veterinário' };
  }
  const DOCS_DA_COMPRA = q.get('docs') === '1' ? Array.from({ length: Math.max(NP, 1) }, (_x, i) => ({ cliente_id: 'cli', lancamento_id: `lp-${i + 1}`, origem: 'lancamento',
    operacao_id: null, tamanho_bytes: 1, uploaded_em: '2026-10-01T12:00:00Z', uploaded_por: 'u1', observacao: null, cancelado: false, cancelado_em: null, cancelado_motivo: null,
    versao: 1, ligado_a_qtd: Math.max(NP, 1), emitente_id: null, emitente_nome: 'DISTRIBUIDORA SINTÉTICA DE PRODUTOS VETERINÁRIOS DO CENTRO OESTE LTDA', emitente_documento: '11222333000181',
    documento_id: 'd-nf-compra', nome: 'NF 12345.pdf', tipo: 'application/pdf', url: 'c/l/nf.pdf', especie: 'nf', numero: '12345', serie: null, chave_acesso: null,
    data_emissao: '2026-10-01', valor_documento: 344 * Math.max(NP, 1) })) : [];
  /* P102 — o Editar obrigação da compra parcelada (o "Editar" do detalhe): os lançamentos das N parcelas e a prévia do "Voltar para à vista"
     (pronta; `&volta=paga`: a parcela 2 paga, a recusa do banco). SINTÉTICO. */
  const LANC_DA_COMPRA = (d.parcelas ?? []).map((x: any, i: number) => ({ id: x.lancamento_id ?? `lp-${i + 1}`, cliente_id: 'cli', fazenda_id: d.fin.fazenda_id ?? null,
    valor: x.valor_total, data_vencimento: x.data_vencimento, data_competencia: x.data_vencimento, data_pagamento: null, status_transacao: 'programado',
    forma_pagamento: 'Boleto', conta_bancaria_id: null, financiamento_id: d.fin.id, numero_parcela: x.numero_parcela, safra_id: null, cultura: null, fase: null,
    plano_conta_id: null, descricao: `${d.fin.descricao} ${i + 1}/${(d.parcelas ?? []).length}`, cancelado: false }));
  /* a fazenda e a conta do contrato da bancada existem nas listas (sem elas o Editar obrigação mostrava o id cru, o que o app real não faz) */
  if (NP > 0) g.__fazendaBancada = { fazendas: [{ id: d.fin.fazenda_id, nome: 'Faz. Exemplo', cliente_id: 'cli' }], fazendaAtual: null, isGlobal: true, fazendaId: '__global__',
    setFazendaAtual: () => {} };
  const CONTAS_DO_CONTRATO = [{ id: d.fin.conta_bancaria_id, nome_conta: 'Banco Exemplo Cooperativo', nome_exibicao: 'Banco Exemplo Cooperativo', banco: 'Exemplo',
    tipo_conta: 'cc', fazenda_id: d.fin.fazenda_id, codigo_conta: null, agencia: '0001', numero_conta: '12345', conta_digito: '6', ativa: true, aliases: null }];
  const ANTES_DA_VOLTA = LANC_DA_COMPRA.map((l: any, i: number) => ({ numero: i + 1, lancamento_id: l.id, vencimento: l.data_vencimento, valor: l.valor }));
  const VOLTA = q.get('volta') === 'paga'
    ? { ok: false, simulado: true, financiamento_id: d.fin.id, antes: ANTES_DA_VOLTA, recusa: { motivo: 'ha_paga', parcela: 2, frase: `A parcela 2/${ANTES_DA_VOLTA.length} já foi paga em 09/11/2026: desfaça o pagamento antes.` } }
    : { ok: true, simulado: true, financiamento_id: d.fin.id, lancamento_id: LANC_DA_COMPRA[0]?.id ?? 'lp-1', valor: ANTES_DA_VOLTA.reduce((s: number, x: any) => s + Number(x.valor), 0),
        vencimento: ANTES_DA_VOLTA[0]?.vencimento ?? null, competencia: ANTES_DA_VOLTA[0]?.vencimento ?? null, descricao: d.fin.descricao, canceladas: Math.max(ANTES_DA_VOLTA.length - 1, 0),
        original_guardado: false, antes: ANTES_DA_VOLTA };
  const ENCARGOS_DO_CONTRATO = [{ id: 'enc-1', papel: 'tarifa', valor: 23854.16, cancelado: false }, { id: 'enc-2', papel: 'iof', valor: 57.46, cancelado: false },
    { id: 'enc-3', papel: 'iof', valor: 950, cancelado: false }];
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'financiamentos' ? (LIB_FORMAS && e?.in?.id ? [{ id: 'fin-ant', numero_contrato: '40/00123-4' }] : [d.fin]) : t === 'financiamento_parcelas' ? d.parcelas : t === 'financiamento_liberacoes' ? d.liberacoes ?? []
      : t === 'financeiro_lancamentos_v2' && Array.isArray(e?.in?.id) && e.in.id.some((x: string) => x.startsWith('enc-')) ? ENCARGOS_DO_CONTRATO
      : t === 'financeiro_lancamentos_v2' ? (LIB_FORMAS ? LANC_DA_LIBERACAO : LANC_DA_COMPRA)
      : t === 'financeiro_contas_bancarias' ? CONTAS_DO_CONTRATO
      : t === 'financeiro_fornecedores' && LIB_FORMAS ? FORNECEDOR_DA_LIBERACAO
      : t === 'financiamento_destinacoes' ? d.destinacoes ?? [] : t === 'financiamento_documentos' ? d.documentos ?? []
      /* FIN-FINANC-LAYOUT-03 — os encargos ligados ao contrato (tarifa + 2 IOF, como o caso real; valores SINTÉTICOS): o cartão "Encargos na liberação" */
      : t === 'financiamento_encargos' ? (v === 'parcelamento' ? [] : ENCARGOS_DO_CONTRATO.map((x) => ({ papel: x.papel, lancamento_id: x.id }))) 
      : t === 'vw_lancamento_documentos' ? DOCS_DA_COMPRA.filter((x) => (e?.eq?.especie == null || x.especie === e.eq.especie) && (e?.eq?.lancamento_id == null || x.lancamento_id === e.eq.lancamento_id)) : [],
    rpc: (fn: string) => fn === 'fn_financiamento_situacao' ? d.situacao : fn === 'fn_contrato_tela' ? d.tela ?? null : fn === 'fn_financiamento_captacoes_livres' ? []
      : fn === 'fn_consorcio_tela' ? c.tela : fn === 'fn_consorcio_cronograma' ? c.cronograma
      : fn === 'fn_parcelamento_voltar_a_vista' ? VOLTA : null,
  };
  montar(<FinanciamentoDetalhe id={d.fin.id} />);
} else if (tela === 'casar-bloco') {
  /* CONC-BLOCO-SINAL-MISTO-01 — o bloco da Conferência com saída E entrada (PIX −2.893,37 + reembolso +89,71 contra −2.309,64 e −494,02;
     SINTÉTICO). `&v=recusa`: o banco recusa (Mais antigo primeiro com sinal misto) e a tela mostra a frase e as somas da seleção. */
  const HIST = 'PIX ENVIADO · DESTINO ADMINISTRADORA DE CONSORCIOS EXEMPLO SINTETICA LTDA · CONTA 0000-0 · AUTENTICACAO 0000000000000000000';
  const EXT = [{ extrato_id: 'x1', data: '2031-06-19', historico: HIST, valor: -2893.37 }, { extrato_id: 'x2', data: '2031-06-23', historico: 'PIX RECEBIDO · REEMBOLSO SINTETICO', valor: 89.71 }];
  const LAN = [{ lancamento_id: 'y1', data: '2031-06-17', descricao: 'Consórcio Exemplo · Parc 1/80 · fundo comum e reserva', fornecedor: 'Administradora Exemplo Sintética', valor_assinado: -2309.64 },
    { lancamento_id: 'y2', data: '2031-06-17', descricao: 'Taxa adm. e seguro · Parc 1/80', fornecedor: 'Administradora Exemplo Sintética', valor_assinado: -494.02 }];
  const OK = { ok: true, simulado: true, regra: 'exato', matriz: [
    { extrato_id: 'x1', lancamento_id: 'y1', valor_aplicado: 2309.64 }, { extrato_id: 'x1', lancamento_id: 'y2', valor_aplicado: 583.73 },
    { extrato_id: 'x2', lancamento_id: 'y1', valor_aplicado: -89.71 }],
    resumo: { soma_extratos: 2803.66, soma_lancamentos: 2803.66, diferenca: 0, soma_extratos_com_sinal: -2803.66, soma_lancamentos_com_sinal: -2803.66,
      diferenca_com_sinal: 0, sinal_misto: true, quitados: [{ lancamento_id: 'y1' }, { lancamento_id: 'y2' }], parcial: null } };
  const recusa = v === 'recusa';
  /* FIN-POS-FIXADO-01b — `&v=pos`: o bloco com a parcela de contrato pós-fixado recusa com a frase do banco. */
  const pos = v === 'pos';
  g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn !== 'fn_conciliar_bloco' ? null
    : recusa ? { __erro: 'direcao_mista: Mais antigo primeiro aceita só saídas ou só entradas; para saída + reembolso use Soma exata.' }
    : pos ? { __erro: 'parcela_pos: Parcela de contrato pós-fixado: case pelo modal da linha do extrato para gravar o juro real.' } : OK };
  montar(<CasarBlocoModal open onClose={() => {}} extratos={EXT} lancamentos={LAN} nomeConta="Banco Exemplo" regraInicial={recusa ? 'mais_antigo_primeiro' : 'exato'} onConciliado={() => {}} />);
} else if (tela === 'campos-moeda') {
  /* UI-CAMPO-MOEDA-01 — os campos de valor de LARGURA FIXA dos modais que a bancada não monta, com as MESMAS classes e o MESMO
     invólucro de cada um (a regra `valor` do gate põe 999.999.999,99 em cada um e mede) */
  const nada = () => undefined;
  montar(
    <div className="space-y-3 p-4 text-[11px]">
      <div data-campo="boitel">Boitel (BoitelBlocosModais)<div className="mt-1 flex items-center gap-1">
        <CampoMoeda valor={null} onChange={nada} className="h-8 w-[130px] px-2 text-[12px] tabular-nums text-right bg-card" /></div></div>
      <div data-campo="lance">Lance (CadastroDeContratoDialog)<div className="w-[124px]"><CampoMoeda className={REGUA_CAMPO} valor={null} onChange={nada} /></div></div>
      <div data-campo="livre">Parcelas livres (CadastroDeContratoDialog)<div className="grid grid-cols-[30px_130px_140px_140px_20px] items-center gap-2 text-[10px]">
        <span>1</span><span>—</span><CampoMoeda className={REGUA_CAMPO} valor={null} onChange={nada} /><CampoMoeda className={REGUA_CAMPO} valor={null} onChange={nada} /><span /></div></div>
      <div data-campo="edicao">Editar parcelas (EdicaoDoContrato)<table className="table-fixed border-collapse"><colgroup><col style={{ width: 70 }} /><col style={{ width: 130 }} /><col style={{ width: 140 }} /><col style={{ width: 140 }} /></colgroup>
        <tbody><tr><td>1</td><td>—</td><td className="px-1"><CampoMoeda className={REGUA_CAMPO} valor={null} onChange={nada} /></td><td className="px-1"><CampoMoeda className={REGUA_CAMPO} valor={null} onChange={nada} /></td></tr></tbody></table></div>
    </div>,
  );
} else if (tela === 'negociar-lote') {
  /* FIN-VALOR-CALC-01b — o Negociar lote do caso do Gabriel (23/10 09h32), com dado SINTÉTICO: Bois, 136 cab, Realizado, carcaça
     40.676 kg no lote → 2.711,7333 @ × R$ 360,00 = preço base R$ 976.224,00. `&aba=bonus` abre direto na aba dos bônus. */
  const lote: LoteAbate = { id: 'l1', ordem: 1, categoria: 'bois', categoriaLabel: 'Bois', quantidade: 136, pesoMedioKg: 540 };
  /* P92 — `&v=99mi | teto | acima`: o resumo com números grandes (dado SINTÉTICO). Carcaça de 15 kg no lote = 1 @, então o "por @" é o
     próprio total (as duas colunas de número no mesmo tamanho). `teto`: cada linha em R$ 999.999.999,99 (o teto do campo); `acima`: três
     bônus no teto e dois descontos no teto (R$ 2.999.999.999,97 e − R$ 1.999.999.999,98: dez dígitos, a fonte desce até caber). */
  const v = q.get('v');
  const grande = (n: number, acima: boolean): LinhaAbate => ({ ...linhaVazia('l1'), pesoCarcacaKg: 15, pesoCarcacaFonte: 'total',
    precoFonte: 'total', valorBaseOverride: n,
    bonusPrecoce: { valor: n, fonte: 'reais' }, bonusQualidade: { valor: acima ? n : null, fonte: acima ? 'reais' : null },
    bonusListaTrace: { valor: acima ? n : null, fonte: acima ? 'reais' : null },
    descontoQualidade: { valor: n, fonte: 'reais' }, outrosDescontos: { valor: acima ? n : null, fonte: acima ? 'reais' : null },
    funrural: { valor: n, fonte: 'reais' },
    /* IMPORTAR-ABATE-01 (D5) — o SENAR no teto so' no `acima` (os outros casos ficam como eram, medidos) */
    senar: { valor: acima ? n : null, fonte: acima ? 'reais' : null } });
  /* IMPORTAR-ABATE-01 (D5) — `&v=lote6`: o lote 1 do lote 6 depois da reclassificacao (so' os NUMEROS do acerto; 26 vacas, carcaca
     7.051,50 kg, R$ 351,4464/@, SENAR 330,43 no campo dele, Funrural vazio, liquido 164.884,52). `&v=composta`: Funrural + SENAR. */
  const lote6 = { id: 'l1', ordem: 1, categoria: 'vacas', categoriaLabel: 'Vacas', quantidade: 26, pesoMedioKg: 518.59 };
  const linha6 = (funrural: number | null, senar: number): LinhaAbate => ({ ...linhaVazia('l1'), pesoCarcacaKg: 7051.5, pesoCarcacaFonte: 'total',
    precoArroba: 351.4464, precoFonte: 'arroba', funrural: { valor: funrural, fonte: funrural == null ? null : 'reais' },
    senar: { valor: senar, fonte: 'reais' } });
  const linha: LinhaAbate = v === '99mi' ? grande(99999999.99, false) : v === 'teto' ? grande(999999999.99, false)
    : v === 'acima' ? grande(999999999.99, true)
    : v === 'lote6' ? linha6(null, 330.43) : v === 'composta' ? linha6(1403.34, 196.27)
    : { ...linhaVazia('l1'), pesoCarcacaKg: 40676, pesoCarcacaFonte: 'total', precoArroba: 360, precoFonte: 'arroba' };
  montar(<ModalNegociarLote lote={v === 'lote6' || v === 'composta' ? lote6 : lote} linha={linha} cenario="realizado" onAplicar={() => {}} onFechar={() => {}} />);
} else if (tela === 'consorcio') {
  /* FIN-CONSORCIO-02 — o cadastro do consórcio: a tela e o gerador vêm do banco simulado (dado SINTÉTICO, `dados/consorcio.json`, lido do
     banco num bloco revertido); `&novo=1` abre o cadastro novo (sem tela do banco: só o gerador) */
  const d: any = consorcio;
  /* FIN-CONSORCIO-03 — `&fc=pct`: o fundo comum do termo (1,1625% por parcela) e o gerador com o restante nas adiadas */
  const pct = q.get('fc') === 'pct';
  /* FIN-CONSORCIO-04 — `&modo=faixas`: o consórcio gravado pelas faixas do termo (o 002122, as respostas do banco no modo faixas);
     `&n=200`: 200 parcelas em 6 faixas; o gerador simulado responde pelo modo que a tela manda (faixas | regras) */
  const fx = q.get('modo') === 'faixas', n200 = q.get('n') === '200';
  const regrasDaTela = n200 ? d.regras_200 : fx ? d.regras_faixas : pct ? { ...d.tela.contrato.regras, fundo_comum: { modo: 'pct_parcela', valor: 1.1625 } } : d.tela.contrato.regras;
  const telaC = { ...d.tela, contrato: { ...d.tela.contrato, carta: regrasDaTela.carta ?? d.tela.contrato.carta, regras: regrasDaTela } };
  const cronRegras = pct ? d.cronograma_fundo_pct : d.cronograma;
  const cronFaixas = n200 ? d.cronograma_200 : d.cronograma_faixas;
  const modoPedido = (p: unknown) => (typeof p === 'object' && p !== null && 'modo' in p ? p.modo : null);
  g.__bancoBancada = { from: () => [], rpc: (fn: string, a: Record<string, unknown>) => fn === 'fn_consorcio_tela' ? telaC
    : fn === 'fn_consorcio_cronograma' ? (modoPedido(a.p) === 'faixas' ? cronFaixas : n200 ? d.cronograma_200 : cronRegras) : null };
  montar(<ConsorcioDialog aberto aoFechar={() => {}} financiamentoId={q.get('novo') ? null : d.tela.contrato.id} />);
} else if (tela === 'cadastro-contrato') {
  /* FIN-CONTRATO-SALVAR-01 — o cadastro de contrato de crédito: `&m=novo` (vazio) ou `&m=editar` (um contrato antigo SINTÉTICO, como os da
     Santa Rita: sem periodicidade, sem sistema, sem plano dos juros) */
  const d: any = contratoCadastro;
  /* FIN-CONTRATO-CRONOGRAMA-01 — a aba Condições com o cronograma do banco, todos SINTÉTICOS: `&v=sr` (Personalizado, 5 anuais, 2 pagas;
     o principal não fecha por R$ 0,02), `&v=rrcc` (SAC anual pós, a 1ª paga, as 5 ajustadas), `&v=regerar` (o rrcc com a prévia do
     regerar), `&v=120` (120 mensais), `&v=desc` (descrição de 120 caracteres), `&v=sac60` (novo: o banco gera SAC 60 mensais) */
  const somaMeses = (iso: string, k: number) => { const dt = new Date(`${iso}T12:00:00Z`); dt.setUTCMonth(dt.getUTCMonth() + k); return dt.toISOString().slice(0, 10); };
  const linhasSint = (n: number, d1: string, passo: number, principal: number, jurosDe: (i: number) => number, pagas: number, ajustadas: boolean) =>
    Array.from({ length: n }, (_x, i) => ({ id: `p-sint-${i + 1}`, numero: i + 1, venc: somaMeses(d1, i * passo), principal, juros: jurosDe(i), paga: i < pagas, ajustada: ajustadas }));
  const cenario = v === 'sr' ? { contrato: { valor_total: 534107.87, sistema_amortizacao: 'livre', periodicidade: null, tipo_taxa: null, data_primeira_parcela: '2025-05-15', total_parcelas: 5 },
      linhas: linhasSint(5, '2025-05-15', 12, 106821.57, (i) => [53983.43, 33767.64, 31726.01, 21150.67, 10575.34][i], 2, false) }
    : v === 'rrcc' || v === 'regerar' || v === 'desc' ? { contrato: { valor_total: 600022.5, sistema_amortizacao: 'sac', periodicidade: 'anual', tipo_taxa: 'pos', data_primeira_parcela: '2026-08-15', total_parcelas: 5,
        ...(v === 'desc' ? { descricao: ('Custeio pecuário de reforma de pastagem e aquisição de máquinas para a fazenda exemplo ').repeat(2).slice(0, 120) } : {}) },
      linhas: linhasSint(5, '2026-08-15', 12, 120004.5, (i) => [116304.73, 35665.34, 26749, 17832.67, 8916.33][i], 1, true) }
    : v === '120' ? { contrato: { valor_total: 999999999.99, sistema_amortizacao: 'price', periodicidade: 'mensal', tipo_taxa: 'pre', data_primeira_parcela: '2026-01-10', total_parcelas: 120 },
      linhas: linhasSint(120, '2026-01-10', 1, 8333333.33, (i) => 99999999.99 - i * 100000, 10, false) }
    : null;
  const contratoDoCenario = cenario ? { ...d.contrato, ...cenario.contrato } : d.contrato;
  const situacaoDoCenario = cenario ? {
    parcelas: cenario.linhas.map((l) => ({ id: l.id, numero: l.numero, data_vencimento: l.venc, valor_principal: l.principal, valor_juros: l.juros, valor_total: l.principal + l.juros,
      situacao: l.paga ? 'paga' : 'pendente', pago_em: l.paga ? l.venc : null, valor_pago: l.paga ? l.principal + l.juros : 0, lancamento_id: `l-${l.id}`, lancamento_juros_id: `j-${l.id}`,
      fonte: 'lancamento', diverge: false })),
    cartoes: { valor_contrato: contratoDoCenario.valor_total, pago: 0, a_vencer: 0, vencido: 0, pagas: cenario.linhas.filter((l) => l.paga).length, parcelas: cenario.linhas.length,
      juros_previstos: 0, soma_principal: 0, soma_total: 0, divergentes: 0 },
  } : null;
  const fotoSint = (ls: NonNullable<typeof cenario>['linhas'], mais: number) => ls.map((l) => ({ id: l.id, numero_parcela: l.numero, data_vencimento: l.venc, valor_principal: l.principal,
    valor_juros: l.paga ? l.juros : Math.round((l.juros + mais) * 100) / 100, valor_total: l.principal + l.juros, status: l.paga ? 'pago' : 'pendente', ajustada: l.ajustada && mais === 0 }));
  const cronSac60 = { recusa: null, parcelas: 60, parcelas_so_juros: 0, principal_total: 300000, juros_total: 95312.5, total: 395312.5, vencimento_final: '2031-06-10',
    linhas: Array.from({ length: 60 }, (_x, i) => ({ numero: i + 1, vencimento: somaMeses('2026-07-10', i), principal: 5000, juros: Math.round((300000 - i * 5000) * 0.0098 * 100) / 100,
      total: 5000 + Math.round((300000 - i * 5000) * 0.0098 * 100) / 100, saldo_apos: 300000 - (i + 1) * 5000 })) };
  /* FIN-FINANC-LAYOUT-02 — `&lib=formas`: o modal Editar contrato › Liberações com as 4 formas (a MESMA fonte da aba do contrato) */
  const LIB_CAD = q.get('lib') === 'formas' ? liberacoesDasFormas((contrato as any).tela) : null;
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'financiamentos' ? (LIB_CAD && e?.in?.id ? [{ id: 'fin-ant', numero_contrato: '40/00123-4' }] : [contratoDoCenario])
      : LIB_CAD && t === 'financiamento_liberacoes' ? LIB_CAD.libs
      : LIB_CAD && t === 'financeiro_lancamentos_v2' ? LANC_DA_LIBERACAO
      : LIB_CAD && t === 'financeiro_fornecedores' ? FORNECEDOR_DA_LIBERACAO
      : LIB_CAD && t === 'financeiro_contas_bancarias' ? [{ id: contratoDoCenario.conta_bancaria_id, nome_conta: 'Banco Exemplo Cooperativo', nome_exibicao: 'Banco Exemplo Cooperativo', banco: 'Exemplo', tipo_conta: 'cc' }]
      : t === 'financiamento_parcelas' ? (cenario ? cenario.linhas.map((l) => ({ id: l.id, numero_parcela: l.numero, data_vencimento: l.venc, status: l.paga ? 'pago' : 'pendente', ajustada: l.ajustada }))
        : d.vencimentos.map((v: string, i: number) => ({ data_vencimento: v, status: 'pendente', numero_parcela: i + 1 })))
      : t === 'financeiro_plano_contas' ? d.planos : [],
    rpc: (fn: string) => LIB_CAD && fn === 'fn_contrato_tela' ? LIB_CAD.tela : fn === 'fn_financiamento_cronograma' ? (v === 'sac60' ? cronSac60 : d.cronograma)
      : fn === 'fn_financiamento_situacao' ? situacaoDoCenario
      : fn === 'fn_financiamento_parcelas_regerar' && cenario ? { simulado: true, recusa: null, antes: fotoSint(cenario.linhas, 0), depois: fotoSint(cenario.linhas, 1234.56),
          base: { saldo: 480018, guardado: 0, principal: 480018, parcelas: 4, sistema: 'sac', taxa_aa: 12.5, periodicidade: 'anual' }, diferenca_do_saldo: 0 }
      : null,
  };
  montar(<CadastroDeContratoDialog aberto aoFechar={() => {}} financiamentoId={m === 'editar' ? contratoDoCenario.id : null} prefill={m === 'editar' ? undefined : { natureza: 'financiamento' }} />);
} else if (tela === 'cpr') {
  /* FIN-POS-FIXADO-01a — Contas a Pagar e Receber com os dois estimados: uma ocorrência de recorrência a confirmar, os juros
     futuros de um contrato pós-fixado, e uma linha com as duas origens. SINTÉTICO; datas em torno de hoje. */
  const hj = new Date(); const dia = (d: number) => { const x = new Date(hj.getFullYear(), hj.getMonth(), hj.getDate() + d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  /* P106 — a tela abre SEMPRE em "Mês atual" (nada se restaura): `&v=futuro` e `&v=encerrado` são abertos pelo gate clicando "Mês
     futuro" / "Mês anterior". Os dias daqui se medem a partir de hoje; `ate1o(k)` = dias de hoje até o dia 1º do mês hoje+k */
  const ate1o = (k: number) => Math.round((new Date(hj.getFullYear(), hj.getMonth() + k, 1).getTime() - new Date(hj.getFullYear(), hj.getMonth(), hj.getDate()).getTime()) / 86_400_000);
  /* no `futuro` as contas do período andam junto com o 1º do mês seguinte (como no período de antes, de hoje+10: as de +2 a +9 caem
     ANTES dele, a de +12 dentro); o vencido não anda */
  const desl = v === 'futuro' ? ate1o(1) - 10 : 0;
  const lin = (id: string, d: number, valor: number, descricao: string, o: Record<string, unknown> = {}) => ({
    id, cliente_id: 'cli', fazenda_id: 'f1', data_vencimento: dia(d < 0 ? d : d + desl), data_competencia: dia(d < 0 ? d : d + desl), data_pagamento: null, status_transacao: 'programado',
    tipo_operacao: '2-Saídas', valor, sinal: -1, conta_bancaria_id: 'bb', conta_destino_id: null, descricao, favorecido_nome: 'Banco Cooperativo Exemplo de Crédito',
    subcentro: 'Juros de Financiamento Pecuária', macro_custo: 'Despesas Financeiras', cancelado: false, sem_movimentacao_caixa: false, ...o });
  const est = (id: string, estado: string, o: Record<string, unknown> = {}) => ({ lancamento_id: id, estado, rodada: null, motivo: null, observacao: null,
    decidido_por: null, decidido_em: null, lancado_por: 'u2', lancado_em: dia(-3), posso_decidir: estado === 'aguardando', tem_nota: true, tem_boleto: true,
    forma: 'Boleto', pronto_pagar: 'pronto', no_banco: null, no_banco_data: null, destino_mudou: false, ...o });
  const ESTADOS_BPO = [
    est('rec-1', 'aguardando', { tem_nota: false, tem_boleto: false }), est('juros-2', 'aguardando'), est('amort-2', 'aprovado'),
    est('ambas', 'aguardando', { lancado_por: 'u1', posso_decidir: false }), est('avulsa', 'aguardando', { tem_boleto: false }),
    est('parc-1', 'aprovado_regra'), est('vencido-1', 'recusado', { motivo: 'valor diferente do boleto' }),
  ];
  const LINHAS_CPR = [
    lin('rec-1', 2, 435.75, 'Internet Fazenda Exemplo', { subcentro: 'Comunicação e Energia Pecuária' }),
    lin('juros-2', 5, 35665.34, 'Juros 2/5 · 8.233.040 · Giro Rural', { financiamento_id: 'fin-1' }),
    lin('amort-2', 5, 120004.5, 'Amortização 2/5 · 8.233.040 · Giro Rural', { subcentro: 'Amortização de Financiamento', financiamento_id: 'fin-1' }),
    lin('ambas', 9, 999999999.99, 'Lançamento com as duas origens de estimativa', { subcentro: 'Juros de Financiamento Pecuária' }),
    lin('avulsa', 12, 1500, 'Sal mineral', { subcentro: 'Nutrição Engorda', tipo_documento: 'nf', numero_documento: '999999999' }),
    /* P152 — uma PAGA antes do vencimento (fica no dia do pagamento, linha mais clara, Pgto. em azul) e uma parcela de parcelamento
       (selo P, "i/N" do contrato) com NF anexada (o "NF" que abre a aba Documentos) */
    lin('paga-1', 3, 2533.79, 'Manutenção do trator da sede com troca de embreagem', { status_transacao: 'realizado', data_pagamento: dia(0),
      financiamento_id: 'parc-1', subcentro: 'Manutenção Máquinas Pecuária' }),
    lin('parc-1', 7, 990, 'Parcela de óleo lubrificante', { financiamento_id: 'parc-2', subcentro: 'Manutenção Máquinas Pecuária' }),
    /* CPR-AJUSTES-20-10 — um VENCIDO (entra hoje, com o selo e o aviso) e uma ENTRADA no mesmo dia de uma saída (a ordem do dia) */
    lin('vencido-1', -4, 290000, 'Transferência para aplicação em CDB com o nome longo do banco', { subcentro: 'Transferência entre contas' }),
    lin('entrada-1', 12, 21000, 'Venda de bezerros desmamados', { tipo_operacao: '1-Entradas', sinal: 1, conta_bancaria_id: null, conta_destino_id: 'bb', subcentro: 'Venda de Desmama Machos' }),
    /* CPR-AJUSTES-20-10c — `&v=encerrado`: dois vencidos em aberto DENTRO de um período já encerrado (o grupo "Saem hoje", depois do
       Fim do período) — um a pagar com o nome longo e um a receber */
    ...(v === 'encerrado' ? [
      lin('venc-enc-1', Math.min(-1, ate1o(-1) + 9), 112.82, 'Segurança do Trabalho com o laudo técnico anual das instalações da sede', { status_transacao: 'previsto' }),
      lin('venc-enc-2', Math.min(-1, ate1o(-1) + 14), 500, 'Venda de couro do abate', { tipo_operacao: '1-Entradas', sinal: 1, conta_bancaria_id: null, conta_destino_id: 'bb', subcentro: 'Outras Receitas' }),
    ] : []),
  ];
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'vw_financeiro_lancamentos_v2_doc' ? LINHAS_CPR
      : t === 'financeiro_contas_bancarias' ? [{ id: 'bb', nome_conta: 'Banco Alfa', banco: 'BB', fazenda_id: 'f1', ativo: true, ordem_exibicao: 1, tipo_conta: 'conta_corrente' }]
      : t === 'financeiro_recorrencias' ? [{ id: 'reg-1' }]
      /* UI-PERIODO-01b — as safras do cadastro (Pecuária e Lavoura, jul–jun): o "Esta safra · Última safra" do Escolher datas */
      : t === 'financeiro_safras' ? SAFRAS_DA_BANCADA
      /* P152 — o `recorrencia_id` dos ids visíveis (o selo R) */
      : t === 'financeiro_lancamentos_v2' && e.in.id ? [{ id: 'rec-1', recorrencia_id: 'reg-1' }, { id: 'ambas', recorrencia_id: 'reg-1' }]
      : t === 'vw_lancamento_documentos' ? [{ lancamento_id: 'parc-1', especie: 'nf', numero: '177472', cancelado: false, chave_acesso: null }]
      : t === 'financeiro_lancamentos_v2' && e.in.recorrencia_id ? [{ id: 'rec-1', recorrencia_id: 'reg-1', valor: 435.75, data_vencimento: dia(2), status_transacao: 'programado', valor_do_mes_em: null },
          { id: 'ambas', recorrencia_id: 'reg-1', valor: 1, data_vencimento: dia(9), status_transacao: 'programado', valor_do_mes_em: null }]
      : [],
    rpc: (fn: string) => fn === 'fn_juros_estimados_do_cliente' ? [{ lancamento_id: 'juros-2' }, { lancamento_id: 'ambas' }]
      : fn === 'fn_parcelas_dos_lancamentos' ? { 'parc-1': [3, 10] }
      /* BPO-FUNCIONAR-01 — `&bpo=1`: a aprovação ligada (eu, u1, aprovo; a Amanda, u2, lançou quase tudo; uma linha é MINHA: não se marca) */
      : fn === 'fn_aprovacao_estados' ? ESTADOS_BPO
      : fn === 'fn_nomes_dos_autores' ? [{ user_id: 'u1', nome: 'Gestor Sintético', email: null, situacao: 'membro ativo' },
          { user_id: 'u2', nome: 'Amanda Exemplo', email: 'financeiro@exemplo.com', situacao: 'membro ativo' }]
      : null,
  };
  if (q.get('bpo') === '1') {
    const de = g.__bancoBancada.from;
    g.__bancoBancada.from = (t: string, e: any) => t === 'financeiro_bpo_config' ? [{ ativo: true, desde: dia(-30), aprova_abaixo_de: 500 }]
      : t === 'financeiro_aprovadores' ? [{ user_id: 'u1' }] : de(t, e);
  }
  /* CPR-AJUSTES-20-10b — `&v=futuro`: um período que começa depois de hoje (o bloco "Vencidos em aberto · entram no saldo" antes
     do Caixa inicial, e nenhum dia de hoje). P106: o gate clica "Mês futuro" / "Mês anterior" (o retorno de sessão não restaura mais
     o período) */
  montar(<div className="h-full"><ContasPagarReceberTab onIntensiveToggle={() => {}} etapaInicial={q.get('etapa') === 'aprovar' ? 'aprovar' : 'tudo'} /></div>);
} else if (tela === 'bolso') {
  /* MOBILE-01 · 1ª entrega — o bolso do DONO (mock aprovado 29/11) a 390×844, SINTÉTICO e no PIOR caso: o caixa grande, semana com
     muitos lançamentos e vencidos, nomes de fornecedor e descrição longos nos Vencimentos, grupos de nome longo no Resumo, chuva com média.
     `&v=vazio` = nada a vencer, nada no mês, sem chuva. As datas andam com HOJE (a tela calcula a semana pelo dia). */
  const hj = new Date(); const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dia = (n: number) => { const d = new Date(hj); d.setDate(d.getDate() + n); return iso(d); };
  const am = iso(hj).slice(0, 7);
  const vazio = q.get('v') === 'vazio';
  const PAG = (linhas: unknown[], total: number, entradas: number, saidas: number) => ({ total_linhas: total, linhas,
    totais: { entradas, saidas, transferencias: 0, entradas_sem_caixa: 0, saidas_sem_caixa: 0 }, sem_caixa: { linhas: 0, total: 0 }, fornecedores: {} });
  const LV = (id: string, n: number, valor: number, descricao: string, tipo = '2-Saídas') => ({ id, cliente_id: 'cli', data_vencimento: dia(n),
    valor, tipo_operacao: tipo, status_transacao: 'programado', descricao });
  const VENC = vazio ? [] : [
    LV('v1', 0, -48750, 'Sal mineral 80 — Agropecuária Insumos Exemplo do Centro-Oeste Ltda (nota 004.512)'),
    LV('v2', 0, -1176, 'Eixo interno · triângulo'), LV('v3', 1, 412000, 'Venda de 120 bois gordos — Frigorífico Exemplo', '1-Entradas'),
    LV('v4', 3, -98765.43, 'Folha de pagamento de novembro com encargos e adiantamentos'), LV('v5', 6, -3180, 'Energia elétrica'),
    LV('v6', 9, -12500, 'Arrendamento de pasto — parcela 3/12'), LV('v7', 13, -999999.99, 'Parcela de financiamento de máquinas agrícolas'),
  ];
  const GR = (chave: string, rotulo: string, v: number, pct: number, media: number) => ({ chave, tipo: 'grupo', lado: 'saida', rotulo,
    valores: [v * 0.9, v], pct_mes: [pct, pct], vs_media: [100, media] });
  const meses = [{ am: iso(new Date(hj.getFullYear(), hj.getMonth() - 1, 1)).slice(0, 7), previsto: false, vigente: false }, { am, previsto: false, vigente: true }];
  const TELA_VG = { mes_atual: am, meses, grafico: null, conciliado_ate: null, contas_sem_ancora: [], linhas: vazio ? [] : [
    { chave: 'ts', tipo: 'total', lado: 'saida', rotulo: 'Saídas', valores: [-550000, -612000] },
    GR('n', 'Nutrição e suplementação mineral do rebanho', -232560, 38, 94), GR('f', 'Folha e encargos', -146880, 24, 101),
    GR('s', 'Sanidade', -97920, 16, 128), GR('m', 'Manutenção de máquinas e veículos', -80000, 13, 76), GR('o', 'Outras despesas', -54640, 9, 60),
    { chave: 'te', tipo: 'total', lado: 'entrada', rotulo: 'Entradas', valores: [800000, 412000] },
    { chave: 'e1', tipo: 'grupo', lado: 'entrada', rotulo: 'Venda de gado', valores: [800000, 412000], pct_mes: [100, 100], vs_media: [100, 52] },
  ] };
  const ini = new Date(hj.getFullYear(), hj.getMonth() - 1, 1); const fimAnt = new Date(hj.getFullYear(), hj.getMonth(), 0);
  g.__bancoBancada = {
    from: (t: string) => t === 'financeiro_contas_bancarias' ? [
        { id: 'cc1', nome_conta: 'Banco Alfa', nome_exibicao: 'Banco Alfa Personalité', tipo_conta: 'conta_corrente' },
        { id: 'cc2', nome_conta: 'Cooperativa', nome_exibicao: 'Cooperativa de Crédito Exemplo', tipo_conta: 'conta_corrente' }]
      : t === 'financeiro_saldos_bancarios_v2' ? [
        { conta_bancaria_id: 'cc1', ano_mes: iso(ini).slice(0, 7), saldo_inicial: 900000, saldo_final: 1084530.17, saldo_data: iso(fimAnt) },
        { conta_bancaria_id: 'cc2', ano_mes: iso(ini).slice(0, 7), saldo_inicial: 150000, saldo_final: 200000, saldo_data: iso(fimAnt) }]
      : t === 'financeiro_bpo_config' ? [{ ativo: true }]
      : t === 'chuvas' ? (vazio ? [] : [
        { id: 'c1', fazenda_id: 'f1', data: `${am}-03`, milimetros: 82 }, { id: 'c2', fazenda_id: 'f1', data: `${am}-15`, milimetros: 60 },
        { id: 'c3', fazenda_id: 'f1', data: `${hj.getFullYear() - 1}${am.slice(4)}-10`, milimetros: 168 }])
      : [],
    rpc: (fn: string, a: any) => {
      if (fn === 'fn_cpr_cartoes') return { ids: [], saldo: 0 };
      if (fn === 'fn_vg_tela') return TELA_VG;
      if (fn === 'fn_aprovacao_lista_v3') return vazio ? [] : [
        { lancamento_id: 'a1', vencimento: dia(1), status: 'programado', aba: 'aprovar', fornecedor: 'Agropecuária Insumos Exemplo do Centro-Oeste Ltda',
          favorecido_id: 'fa', descricao: 'Sal mineral 80', valor: -48750, forma: 'Boleto', nf: '4512', conta: 'Banco Alfa Personalité',
          subcentro: 'Nutrição · Pecuária', financiamento_id: null, recorrencia_id: null, estado: 'aguardando', motivo: null, posso_decidir: true,
          lancado_por: 'u2', lancado_em: '2026-11-28T12:00:00Z', documento_pedido: 'nota', pronto: 'pronto', pagamento: { forma: 'Boleto', boleto_anexado: true } }];
      if (fn !== 'fn_fin_v2_lista_pagina') return null;
      const f = a?.p_filtros ?? {};
      if (vazio) return PAG([], 0, 0, 0);
      if (f.de === '2000-01-01') return PAG([LV('x1', -3, -3180, 'Energia elétrica de outubro')], 1, 0, -3180);
      if (f.tipo_operacao === '2-Saídas') return PAG([], 12, 0, -186402.9);
      if (f.tipo_operacao === '1-Entradas') return PAG([], 2, 412000, 0);
      return PAG(VENC, VENC.length + 30, 412000, -1164370.42);
    },
  };
  g.__fazendaBancada = { fazendas: [{ id: 'f1', nome: 'Fazenda Três Muchachas do Pantanal Sul', cliente_id: 'cli' }],
    fazendaAtual: { id: 'f1', nome: 'Fazenda Três Muchachas do Pantanal Sul', cliente_id: 'cli' }, isGlobal: false, fazendaId: 'f1' };
  montar(<div style={{ height: '100vh' }}><AppDoBolso onIrPara={() => {}} /></div>);
} else if (tela === 'aprovar-v3') {
  /* APROVAR-PAGAMENTOS-V3 — a tela própria do aprovador (mock aprovado 24/11), SINTÉTICA, no mês corrente: o pior caso de cada coluna
     (fornecedor e descrição longos, conta longa, todos os "pronto", todas as formas, os selos P/R/parcela), uma linha que EU lancei (não se
     marca), Aprovados/Recusados/Pagos com uma cada; o painel da 2ª linha com a NF em PDF + XML (UMA aba) e o boleto. `&v=vazio` = nada. */
  const hj = new Date(); const dm = (d: number) => `${hj.getFullYear()}-${String(hj.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const PIX = { forma: 'PIX', chave: '00196816000132', tipo_chave: 'CNPJ', titular: 'Auto Peças Sintética e Companhia Ltda', doc_pagamento: '00196816000132',
    doc_fornecedor: '00196816000132', boleto_anexado: false, emitente_nf_doc: '00196816000132' };
  const L = (id: string, d: number, o: Record<string, unknown>) => ({ lancamento_id: id, vencimento: dm(d), status: 'programado', aba: 'aprovar',
    fornecedor: 'Auto Peças Sintética e Companhia Ltda', favorecido_id: 'f-' + id, descricao: 'Eixo interno · triângulo', valor: -1176, forma: 'PIX',
    nf: '78728', conta: 'Banco Alfa Personalité', subcentro: 'Manutenção de Máquinas · Pecuária', financiamento_id: null, recorrencia_id: null,
    estado: 'aguardando', motivo: null, posso_decidir: true, lancado_por: 'u2', lancado_em: '2026-10-19T12:00:00Z', documento_pedido: 'nota',
    pronto: 'pronto', pagamento: PIX, ...o });
  /* os PRINTS (fora do repo) podem injetar a lista, o nome do cliente e a linha dos documentos antes de a página montar (`__listaV3Fora`/
     `__clienteV3Fora`/`__docsV3Para`): o gate usa sempre a lista SINTÉTICA abaixo */
  if (typeof g.__clienteV3Fora === 'string') g.__clienteBancada = { clienteAtual: { id: 'cli', nome: g.__clienteV3Fora }, clientes: [{ id: 'cli', nome: g.__clienteV3Fora }],
    isAdmin: false, loading: false };
  const LISTA_V3 = Array.isArray(g.__listaV3Fora) ? g.__listaV3Fora : q.get('v') === 'vazio' ? [] : [
    L('v-pix', 4, {}),
    L('v-semen', 5, { fornecedor: 'Reprodução Animal Sintética do Brasil Ltda', descricao: 'Sêmen Bovino Sexado e Protocolo de IATF 3/8', valor: -3006.5,
      forma: 'Boleto', nf: '000018112', pagamento: { forma: 'Boleto', boleto_anexado: true, linha_digitavel: '34191.79001 01043.510047 91020.150008 1 10010000300650',
        beneficiario: 'Reprodução Animal Sintética do Brasil Ltda', beneficiario_doc: '11222333000181', doc_fornecedor: '11222333000181', emitente_nf_doc: '11222333000181' } }),
    L('v-vacina', 5, { fornecedor: 'Vacinas Sintéticas e Cia Ltda', descricao: 'Vacinas e Vermífugos 2/2', valor: -672.75, forma: 'Boleto', nf: '178768', pronto: 'falta_boleto',
      pagamento: { forma: 'Boleto', boleto_anexado: false } }),
    L('v-contador', 5, { fornecedor: 'Contador Sintético da Silva', descricao: 'Contabilidade mensal', valor: -437.67, nf: null, pronto: 'falta_recibo', recorrencia_id: 'r1',
      documento_pedido: 'recibo', pagamento: { ...PIX, titular: 'Contador Sintético da Silva', doc_pagamento: '12345678909', doc_fornecedor: '12345678909', emitente_nf_doc: null } }),
    L('v-pro1', 6, { fornecedor: 'Sócia Sintética de Souza Exemplo', descricao: 'Pró-labore', valor: -65000, forma: 'Transferência', nf: null, documento_pedido: 'nada',
      pagamento: { forma: 'Transferência', banco: '341 · Itaú', agencia: '0001', conta: '12345-6', titular: 'Sócia Sintética de Souza Exemplo', doc_pagamento: '12345678909' } }),
    L('v-vac2', 6, { fornecedor: 'Vacinas Sintéticas e Cia Ltda', descricao: 'Vacinas e Vermífugos', valor: -13740, forma: 'Boleto', nf: '180974', pronto: 'pronto',
      pagamento: { forma: 'Boleto', boleto_anexado: true } }),
    L('v-fin', 7, { fornecedor: 'Banco Sintético de Crédito Rural S.A.', descricao: 'Parcela do custeio pecuário', valor: -22650, forma: 'Débito Automático', nf: null,
      financiamento_id: 'fin1', documento_pedido: 'nada', pagamento: { forma: 'Débito Automático' } }),
    L('v-sal', 8, { fornecedor: 'Funcionário Sintético Pereira', descricao: 'Salário', valor: -2551.95, forma: 'PIX', nf: null, pronto: 'falta_holerite', documento_pedido: 'holerite',
      lancado_por: 'u1', posso_decidir: false, pagamento: { ...PIX, emitente_nf_doc: null } }),
    L('v-itr', 9, { fornecedor: 'Receita Federal', descricao: 'ITR 2026 · 1ª quota', valor: -1250, forma: 'Boleto', nf: null, pronto: 'falta_guia', documento_pedido: 'guia',
      pagamento: { forma: 'Boleto', boleto_anexado: false } }),
    L('v-semforma', 10, { fornecedor: 'Transportes Sintéticos do Centro-Oeste Ltda', descricao: 'Frete de gado gordo para o frigorífico', valor: -8400, forma: null,
      pronto: 'falta_forma', pagamento: { boleto_anexado: false } }),
    L('v-chave', 11, { fornecedor: 'Posto Sintético', descricao: 'Diesel S10', valor: -12310.4, pronto: 'falta_chave', pagamento: { forma: 'PIX', boleto_anexado: false } }),
    L('v-ted', 12, { fornecedor: 'Cerealista Sintética', descricao: 'Milho moído', valor: -45210.33, forma: 'Transferência', pronto: 'falta_dados_bancarios',
      pagamento: { forma: 'Transferência', boleto_anexado: false } }),
    L('v-aprov', 13, { aba: 'aprovados', estado: 'aprovado', posso_decidir: false }),
    L('v-recus', 14, { aba: 'recusados', estado: 'recusado', motivo: 'valor diferente do combinado', posso_decidir: false }),
    L('v-pago', 3, { aba: 'pagos', status: 'realizado', estado: 'aprovado', posso_decidir: false }),
  ];
  const DOC = { cliente_id: 'cli', lancamento_id: typeof g.__docsV3Para === 'string' ? g.__docsV3Para : 'v-semen', origem: 'lancamento', operacao_id: null, tamanho_bytes: 1, uploaded_em: '2026-10-19T12:00:00Z', uploaded_por: 'u2',
    observacao: null, cancelado: false, cancelado_em: null, cancelado_motivo: null, versao: 1, ligado_a_qtd: 1, emitente_id: null,
    emitente_nome: 'Reprodução Animal Sintética do Brasil Ltda', emitente_documento: '11222333000181', serie: '1', chave_acesso: null, data_emissao: '2026-10-19', valor_documento: 3006.5 };
  const DOCS_V3 = [
    { ...DOC, documento_id: 'd-pdf', nome: 'NF 18112.pdf', tipo: 'application/pdf', url: 'c/l/a.pdf', especie: 'nf', numero: '18112' },
    { ...DOC, documento_id: 'd-xml', nome: 'NFe18112.xml', tipo: 'text/xml', url: 'c/l/b.xml', especie: 'nf', numero: '000.018.112' },
    { ...DOC, documento_id: 'd-bol', nome: 'boleto.pdf', tipo: 'application/pdf', url: 'c/l/c.pdf', especie: 'boleto', numero: null, serie: null },
  ];
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'financeiro_bpo_config' ? [{ ativo: true }]
      : t === 'vw_lancamento_documentos' ? DOCS_V3.filter((d) => !e.eq.lancamento_id || d.lancamento_id === e.eq.lancamento_id)
      /* nos prints de cliente REAL (`__ultimosV3Fora`) o painel não mostra pagamento sintético: só o último real injetado (ou nada) */
      : t === 'financeiro_lancamentos_v2' && e.eq.favorecido_id ? (Array.isArray(g.__ultimosV3Fora)
        ? g.__ultimosV3Fora.filter((u: any) => u.favorecido_id === e.eq.favorecido_id).map((u: any, i: number) => ({ id: `ult-${i}`, data_pagamento: u.data_pagamento, valor: u.valor }))
        : [{ id: 'ant-1', data_pagamento: dm(1), valor: -3006.5 }, { id: 'ant-2', data_pagamento: '2026-10-05', valor: -3006.5 }])
      /* DÉBITO AUTOMÁTICO: o último pagamento do fornecedor em DA (o v-fin veio 18.000 no mês passado → "+26%"); os prints injetam `__ultimosV3Fora` */
      : t === 'financeiro_lancamentos_v2' && e.in.favorecido_id ? (Array.isArray(g.__ultimosV3Fora) ? g.__ultimosV3Fora
        : [{ favorecido_id: 'f-v-fin', data_pagamento: new Date(hj.getFullYear(), hj.getMonth() - 1, 7).toISOString().slice(0, 10), valor: -18000 }])
      : [],
    rpc: (fn: string, a: any) => fn === 'fn_aprovacao_lista_v3' ? LISTA_V3
      : fn === 'fn_parcelas_dos_lancamentos' ? { 'v-semen': [3, 8], 'v-vacina': [2, 2], 'ant-1': [2, 8], 'ant-2': [1, 8] }
      : fn === 'fn_nomes_dos_autores' ? [{ user_id: 'u1', nome: 'Gestor Sintético', email: null, situacao: 'membro ativo' },
          { user_id: 'u2', nome: 'Amanda Exemplo', email: 'financeiro@exemplo.com', situacao: 'membro ativo' }]
      : fn === 'fin_documento_confronto' ? (Array.isArray(g.__ultimosV3Fora) && a?.p_lancamento_id !== DOC.lancamento_id ? null
        : { docs_ativos: 2, valor_documentos: 3006.5, valor_lancamento: 3006.5, diferenca: 0, confere: true })
      : null,
  };
  montar(<AprovarPagamentosV3 />);
} else if (tela === 'contas') {
  /* CAD-CONTAS-BANCARIAS-01 — Financeiro › Contas bancárias: a lista (`&n=longo` = o pior caso), o modal da conta (`&v=editar&aba=dados|gerente|
     saldo|importacao`, aberto pela 1ª linha) e a nova conta (`&v=nova`). SINTÉTICO (`dados/contas.ts`). */
  /* CONTAS-TITULAR-COLUNA-01 — `&n=sr`: as 23 contas no desenho da Santa Rita (SINTÉTICAS; 2 titulares + vazios) */
  const listaBase = q.get('n') === 'sr' ? CONTAS_BANC.CONTAS_SR : q.get('n') === 'longo' ? CONTAS_BANC.CONTAS_LONGAS : CONTAS_BANC.CONTAS;
  /* CARTAO-LANCAMENTO-01 — `&cartao=1`: o cartão SINTÉTICO (k9) com os dias digitados (fecha 3, vence 10) — o modal abre nele */
  /* CONTAS-CADASTRO-02 — o pior caso do cartão: o final, o limite máximo, a conta que paga de nome mais longo (k7), como paga e o fim de semana */
  const lista = q.get('cartao') === '1' ? listaBase.map((c: any) => (c.id === 'k9' ? { ...c, dia_fechamento: 3, dia_vencimento: 10, cartao_final: '3146',
    limite_total: 999999999.99, paga_pela_conta_id: 'k7', forma_pagamento_fatura: 'transferencia', fim_de_semana: 'proximo_dia_util' } : c)) : listaBase;
  /* CONTAS-OF-LINHA-01 — a coluna "Open Finance" com os 5 estados (SINTÉTICO): k1 Itaú conectado (lido hoje 07:40), k2 Bradesco ligado mas o
     último aviso do item pede o titular (⚠ Reconectar), k3 BTG e k5 Bradesco Pessoal "Conectar", k4 Dinheiro "—"; `&of=link` = um link do
     titular vivo (as não ligadas viram "Link enviado"); `&of=conectar` abre o modal do "Conectar" da 1ª linha que o tem */
  const hojeAs = (h: number, m: number) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString(); };
  const OF_EVENTOS = [
    { evento: 'item/created', item_id: 'it-itau', cliente_id: 'cli', client_user_id: 'cli', connector_id: '601', recebido_em: '2026-11-16T20:10:37Z' },
    { evento: 'item/created', item_id: 'it-brad', cliente_id: 'cli', client_user_id: 'cli', connector_id: '602', recebido_em: '2026-11-17T10:00:00Z' },
    { evento: 'item/login_error', item_id: 'it-brad', cliente_id: 'cli', client_user_id: 'cli', connector_id: '602', recebido_em: '2026-11-22T10:00:00Z' },
  ];
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'financeiro_contas_bancarias' ? (e.in.id ? lista.filter((c: any) => e.in.id.includes(c.id))
        /* OF-TERMO-01 — `&of=tecnospeed`: as duas primeiras correntes são do produtor do pagador; as outras, de outro titular (ficam fora do termo) */
        : q.get('of') === 'tecnospeed' ? lista.map((c: any, i: number) => ({ ...c, titular_documento: i < 2 ? '12345674321' : '98765432100' })) : lista)
      : t === 'openfinance_eventos' ? OF_EVENTOS
      /* OF-TERMO-01 — o produtor do pagador, o texto do termo (a versão 2, com {{campos}}) e os termos no PIOR CASO (assinado com nome diferente,
         aguardando aberto 2×, substituído) */
      : t === 'fiscal_titulares' ? [{ id: 'tit-s', nome: 'Fazenda Santa Rita Sintética Agropecuária Produtora com Nome Comprido', documento: '12345674321', endereco: 'Fazenda Santa Rita Sintética',
          numero: 's/n', bairro: 'Zona Rural', municipio: 'Cidade Exemplo', uf: 'MS', rep_nome: null, rep_cargo: null, ativo: true }]
      : t === 'openfinance_termo_tecnospeed_versoes' ? [{ versao: 3, texto: TEXTO_DO_TERMO_BANCADA }]
      : t === 'openfinance_termo_assinaturas' ? (q.get('termo') === 'sem' || q.get('termo') === 'sem-pagador' ? [] : [
          { id: 'ta-1', canal: 'link', criado_em: '2026-12-04T19:10:00Z', expira_em: '2026-12-11T19:10:00Z', aberto_em: '2026-12-04T19:20:00Z', aberturas: 2, assinado_em: '2026-12-04T19:31:00Z',
            nome_confere: false, substituido_em: null, pdf_path: 'p', representado: null, contas: [
              { banco: '341', agencia: '0471', conta: '12345-6', tipo: 'cc', nome: 'Itaú Santa Rita Conta Movimento Sintética' },
              { banco: '001', agencia: '2301', conta: '7788-9', tipo: 'cc', nome: 'BB Custeio Sintético' }] },
          { id: 'ta-2', canal: 'link', criado_em: '2026-12-04T18:00:00Z', expira_em: '2026-12-11T18:00:00Z', aberto_em: '2026-12-04T18:30:00Z', aberturas: 2, assinado_em: null,
            nome_confere: null, substituido_em: null, contas: [{}], pdf_path: null },
          { id: 'ta-3', canal: 'presencial', criado_em: '2026-12-04T17:00:00Z', expira_em: '2026-12-11T17:00:00Z', aberto_em: null, aberturas: 0, assinado_em: null,
            nome_confere: null, substituido_em: '2026-12-04T18:00:00Z', contas: [{}], pdf_path: null }])
      /* OF-TECNOSPEED-F5 — `&of=tecnospeed`: a aba TecnoSpeed de "Bancos conectados" (SINTÉTICO): pagador cadastrado, chave cadastrada, 2 contas
         (a cc esperando o titular com o rótulo mais longo; o cartão ativo) */
      /* OF-TERMO-01 (Chat 18:26) — `&termo=sem-pagador`: o caso da Santa Rita (o pagador é cadastrado depois; o termo vem antes) */
      : t === 'openfinance_pagadores' ? (q.get('of') === 'tecnospeed' && q.get('termo') !== 'sem-pagador' ? [{ id: 'pag-s', ambiente: 'producao', nome: 'Fazenda Santa Rita Sintética Agropecuária',
          documento_tipo: 'cpf', documento_final4: '4321', payer_cadastrado_em: '2026-12-04T12:00:00Z', operational_cadastrada_em: '2026-12-04T13:42:00Z', operational_por: 'u1',
          titular_id: q.get('termo') === 'sem' ? null : 'tit-s' }] : [])
      : t === 'openfinance_contas_permitidas' ? (q.get('of') === 'tecnospeed' ? [
          { id: 'ts-1', rotulo: '341 · cc final 3456 → Itaú Santa Rita Conta Movimento Sintética', tipo: 'BANK', final4: null, status_of: 'PENDING', criado_em: '2026-12-04T14:00:00Z' },
          { id: 'ts-2', rotulo: '341 · cartão final 9876 → Cartão Itaú Santa Rita', tipo: 'CREDIT', final4: '9876', status_of: 'ACTIVE', criado_em: '2026-12-05T09:00:00Z' }]
        /* OF DUAS VERDADES (04/12 10:49) — `&of=ts-linha`: a k1 ligada à TecnoSpeed AINDA PENDENTE (a coluna diz "Aguardando o titular", o selo não conta) */
        : q.get('of') === 'ts-linha' ? [{ item_id: 'chave-pag-s', conta_bancaria_id: 'k1', final4: null, ativo: true, provedor: 'tecnospeed', status_of: 'PENDENTE_ATIVACAO', account_id: 'hSint1' },
          { item_id: 'it-brad', conta_bancaria_id: 'k2', final4: '0001', ativo: true }]
        : [{ item_id: 'it-itau', conta_bancaria_id: 'k1', final4: '7225', ativo: true },
          { item_id: 'it-brad', conta_bancaria_id: 'k2', final4: '0001', ativo: true }])
      : t === 'openfinance_saldos' ? [{ conta_bancaria_id: 'k1', lido_em: hojeAs(7, 40) }]
      : t === 'openfinance_convites' ? (q.get('of') === 'link' ? [{ expira_em: new Date(Date.now() + 20 * 3600e3).toISOString(), usado_em: null, revogado_em: null }] : [])
      : t === 'bancos_referencia' ? CONTAS_BANC.BANCOS
      : t === 'openfinance_termo_versoes' ? [{ versao: 1, texto_md5: '0123456789abcdef0123456789abcdef', texto:
          'Você autoriza o AGROinBLUE a LER, pelo Open Finance regulado, o saldo e o extrato das contas que forem escolhidas. '
          + 'O AGROinBLUE não paga, não transfere e não movimenta nada. Não pedimos nem vemos sua senha: você confirma no app do seu banco. '
          + 'Os dados servem só para a conciliação e o financeiro deste cliente, e ficam visíveis a quem tem acesso a ele no AGROinBLUE. '
          + 'Você pode revogar quando quiser, no app do banco ou em "Desconectar"; o extrato já importado continua no sistema. '
          + 'Tratamos os dados conforme a LGPD, como operadores do cliente.' }]
      : t === 'financeiro_saldos_bancarios_v2' ? [{ saldo_final: 30943.91, saldo_data: '2026-08-31' }] : [],
    rpc: (fn: string, a: any) => fn === 'fn_conta_bancaria_painel' ? CONTAS_BANC.PAINEL
      /* OF-TERMO-01 — preparar o termo (o link volta UMA vez; o presencial abre o diálogo) */
      : fn === 'fn_of_termo_preparar_titular' ? { ok: true, simulado: false, id: 'ta-1', token: a.p_canal === 'link' ? 'e'.repeat(48) : null }
      : fn === 'fn_nomes_dos_autores' ? [{ user_id: 'u1', nome: 'Usuário Exemplo', email: null, situacao: 'membro ativo' }]
      : fn === 'fn_conciliacao_status_ano' ? CONTAS_BANC.reguaDoAno(Number(a.p_ano))
      : fn === 'fn_cartao_dias_de_vencimento' ? [{ dia: 10, lancamentos: 12, ultimo: '2026-10-10' }]
      /* CONTA-INATIVAR-DATA-01 — `&inativar=recusa|ok`: a prévia do "Inativa desde" (a recusa no pior caso: a frase mais longa e a lista) */
      : fn === 'fn_conta_inativar_previa' ? (q.get('inativar') === 'ok'
        ? { pode: true, frase: null, desde: a.p_desde, mes_do_saldo: '2026-01', saldo: 0, tem_saldo: true, abertos: 0, realizados: 0, extrato: 0, lancamentos: [] }
        : { pode: false, desde: a.p_desde, mes_do_saldo: '2026-01', saldo: 0, tem_saldo: true, abertos: 23, realizados: 2, extrato: 0,
            frase: 'A conta tem 25 lançamento(s) a partir de 01/02/2026 (23 em aberto, 2 realizado(s)): mova-os antes de inativar. Nada foi gravado.',
            lancamentos: Array.from({ length: 25 }, (_, i) => ({ dia: `20${27 + Math.floor(i / 2)}-11-01`, valor: -16363.64 - i, status: i < 23 ? 'programado' : 'realizado',
              descricao: `Parcela sintética do financiamento com a descrição bem comprida número ${i + 1}` })) })
      : null,
    /* OPENFINANCE-PRONTO-NJ-01 — `&of=lista`: "Bancos conectados" como a Pluggy vê, no pior caso (nome comprido, Empresa, os 4 estados, a
       frase mais longa) */
    funcao: (nome: string, op: any) => (nome === 'openfinance-contas' && op?.body?.acao === 'conexoes' ? { data: { ok: true, conexoes: [
      { item_id: 'it-itau', banco: 'Itaú Unibanco Personnalité Sintético', empresa: false, situacao: 'conectado', frase: null, criado_em: '2026-11-16T20:10:37Z' },
      { item_id: 'it-sic', banco: 'Sicredi', empresa: true, situacao: 'lendo', frase: 'A Pluggy está lendo as contas do banco; fica pronta em alguns minutos.', criado_em: '2026-11-25T13:47:35Z' },
      { item_id: 'it-bb', banco: 'Banco do Brasil', empresa: false, situacao: 'erro',
        frase: 'O titular não autorizou no app do banco. Nada foi lido; tente de novo se foi engano.', criado_em: '2026-11-25T13:38:11Z' },
      { item_id: 'it-bb2', banco: 'Banco do Brasil', empresa: true, situacao: 'esperando', frase: 'Esperando o titular aprovar no app do banco (o prazo é de 20 minutos).', criado_em: null },
      { item_id: 'it-bb3', banco: 'Banco do Brasil', empresa: false, situacao: 'erro',
        frase: 'O banco esperou a confirmação no app e o tempo acabou. Tente de novo com o celular em mãos.', criado_em: '2026-11-25T13:41:50Z' },
    ] }, error: null }
      /* BUG 10:48 — `&of=tecnospeed`: o "Criar e gerar link" de uma conta que JÁ existe (a recusa vira frase no formulário) */
      : nome === 'openfinance-tecnospeed' && op?.body?.acao === 'conta'
        ? { data: { ok: false, frase: 'A TecnoSpeed recusou a conta (HTTP 422: Conta já cadastrada). Nada foi gravado aqui.' }, error: null }
      : { data: null, error: { message: 'sem função na bancada' } }),
  };
  /* OF-TELA-ORDEM-01 — `&of=ordem&passo=1|2|3pj|4|5`: o modal ÚNICO da TecnoSpeed no PIOR CASO (SINTÉTICO): 2 titulares (PF de nome longo e PJ
     com representante e SEM bairro), 10 contas correntes da PF com nomes e fazendas longos + 2 da PJ; cada `passo` é um estado do fluxo */
  if (q.get('of') === 'ordem') {
    const passo = q.get('passo') ?? '1';
    const PF = { id: 'tit-pf', nome: 'Rita de Cássia Albuquerque Sintética de Oliveira Junqueira', documento: '52998224725', endereco: 'Rodovia MS-040, km 128, Retiro São Sebastião',
      numero: 's/n', bairro: 'Zona Rural', municipio: 'Santa Rita do Pardo', uf: 'MS', cep: '79690000', cod_municipio_ibge: '5007554', ativo: true };
    const PJ = { id: 'tit-pj', nome: 'Agropecuária Santa Rita do Pardo Comércio e Participações Ltda', documento: '12345678000195', endereco: 'Rodovia MS-040, km 130', numero: '10',
      bairro: null, municipio: 'Santa Rita do Pardo', uf: 'MS', cep: '79690000', cod_municipio_ibge: '5007554', rep_nome: 'Rita de Cássia Albuquerque S. de O. Junqueira',
      rep_cpf: '52998224725', rep_cargo: 'sócia-administradora', ativo: true };
    const NOMES: Array<[string, string, string, string, string]> = [
      ['Itaú Personnalité · Movimento Custeio Safra 2026/27', 'Itaú', '0471', '12345', '6'], ['Banco do Brasil · Crédito Rural Pronamp Investimento', 'BB', '2301-7', '77889', '0'],
      ['Bradesco Agronegócio · Folha de Pagamento dos Retiros', 'Bradesco', '3390-2', '0098765', '4'], ['BTG Pactual Empresas · Conta Corrente Operacional', 'BTG', '0001', '1234567', '8'],
      ['Itaú Unibanco · Conta Corrente Máquinas e Implementos', 'Itaú', '0471', '67890', '1'], ['Banco do Brasil · Conta Corrente Arrendamento de Pastos', 'BB', '2301-7', '55443', '2'],
      ['Bradesco Agro · Recebimento de Venda de Gado Gordo', 'Bradesco', '4471', '13000456', '7'], ['Itaú Personnalité · Conta Rural Corrente Geral', 'Itaú', '0574', '00012345', '0'],
      ['BTG Pactual · Insumos Defensivos e Fertilizantes', 'BTG', '0001', '9876543', '3'], ['Banco do Brasil · Conta Corrente Seguro Rural e Proagro', 'BB', '2301-7', '99887', '6'],
    ];
    const contasOF = [...NOMES.map(([nome, banco, agencia, numero, dig], i) => ({ id: `o${i + 1}`, nome_conta: nome, nome_exibicao: null, tipo_conta: 'cc', banco, agencia, numero_conta: numero,
      conta_digito: dig, titular_documento: '52998224725', fazenda_id: `f${(i % 3) + 1}`, ativa: true, codigo_conta: `${101 + i}` })),
      { id: 'o11', nome_conta: 'Itaú Empresas · Conta Movimento da Agropecuária', nome_exibicao: null, tipo_conta: 'cc', banco: 'Itaú', agencia: '0471', numero_conta: '44556', conta_digito: '1', titular_documento: '12345678000195', fazenda_id: 'f1', ativa: true, codigo_conta: '111' },
      { id: 'o12', nome_conta: 'Banco do Brasil · Conta Empresa Agropecuária', nome_exibicao: null, tipo_conta: 'cc', banco: 'BB', agencia: '2301-7', numero_conta: '33221', conta_digito: '9', titular_documento: '12345678000195', fazenda_id: 'f2', ativa: true, codigo_conta: '112' }];
    g.__fazendaBancada = { fazendas: [{ id: 'f1', nome: 'Fazenda Santa Rita do Pardo – Retiro São Sebastião', cliente_id: 'cli' }, { id: 'f2', nome: 'Fazenda Santa Rita – Sede', cliente_id: 'cli' },
      { id: 'f3', nome: 'Fazenda Boa Esperança do Rio Pardo', cliente_id: 'cli' }], fazendaAtual: null, isGlobal: true, fazendaId: '__global__' };
    const deTodas = contasOF.slice(0, 10).map(c => ({ conta_bancaria_id: c.id }));
    const assinado = (titular: string, contas: Array<{ conta_bancaria_id: string }>) => ({ id: `ta-${titular}`, titular_id: titular, canal: 'link', criado_em: '2026-12-05T09:52:00Z', expira_em: '2026-12-12T09:52:00Z',
      aberto_em: '2026-12-05T09:58:00Z', aberturas: 1, assinado_em: '2026-12-05T10:05:00Z', nome_confere: true, substituido_em: null, contas, pdf_path: 'p' });
    const termos = passo === '1' ? [] : passo === '2' ? [
      { id: 'ta-a', titular_id: 'tit-pf', canal: 'link', criado_em: '2026-12-05T09:52:00Z', expira_em: '2026-12-12T09:52:00Z', aberto_em: '2026-12-05T09:58:00Z', aberturas: 1, assinado_em: null, nome_confere: null, substituido_em: null, contas: deTodas, pdf_path: null },
      { id: 'ta-b', titular_id: 'tit-pf', canal: 'presencial', criado_em: '2026-12-04T22:10:00Z', expira_em: '2026-12-11T22:10:00Z', aberto_em: null, aberturas: 0, assinado_em: null, nome_confere: null, substituido_em: '2026-12-05T09:52:00Z', contas: deTodas.slice(0, 8), pdf_path: null },
      { id: 'ta-c', titular_id: 'tit-pf', canal: 'link', criado_em: '2026-11-20T21:40:00Z', expira_em: '2026-11-27T21:40:00Z', aberto_em: null, aberturas: 0, assinado_em: null, nome_confere: null, substituido_em: null, contas: deTodas.slice(0, 5), pdf_path: null }]
      : passo === '3pj' ? [assinado('tit-pj', [{ conta_bancaria_id: 'o11' }, { conta_bancaria_id: 'o12' }])] : [assinado('tit-pf', deTodas)];
    const pagadoresOF = passo === '4' || passo === '5' ? [{ id: 'pag-o', titular_id: 'tit-pf', ambiente: 'homologacao', nome: PF.nome, documento_tipo: 'cpf', documento_final4: '4725',
      payer_cadastrado_em: '2026-12-05T10:20:00Z', operational_cadastrada_em: passo === '5' ? '2026-12-05T10:31:00Z' : null }] : [];
    const ESTADOS = ['ATIVO', 'PENDENTE_ATIVACAO', 'PENDENTE_ATIVACAO', 'ATIVO', null, 'ATIVO', 'PENDENTE_ATIVACAO', 'ATIVO', null, 'REJEITADO'];
    const permitidasOF = passo === '5' ? contasOF.slice(0, 10).flatMap((c, i) => (ESTADOS[i] ? [{ id: `pm-${c.id}`, conta_bancaria_id: c.id, status_of: ESTADOS[i], status_em: '2026-12-05T10:58:00Z', tipo: 'BANK', provedor: 'tecnospeed', ativo: true }] : [])) : [];
    const OD: Record<string, unknown[]> = { fiscal_titulares: passo === '3pj' ? [PJ, PF] : [PF, PJ], financeiro_contas_bancarias: contasOF, openfinance_termo_assinaturas: termos,
      openfinance_pagadores: pagadoresOF, openfinance_contas_permitidas: permitidasOF };
    const base = g.__bancoBancada;
    g.__bancoBancada = { ...base, from: (t: string, e: any) => (t in OD ? (t === 'financeiro_contas_bancarias' && e?.in?.id ? contasOF.filter(c => e.in.id.includes(c.id)) : OD[t]) : base.from(t, e)) };
  }
  montar(<div className="h-full"><FinV2ContasTab /></div>);
  if (q.get('of') === 'lista' || q.get('of') === 'tecnospeed' || q.get('of') === 'ordem') setTimeout(() => { const b = document.querySelector('[data-testid="openfinance-selo"]'); if (b instanceof HTMLElement) b.click(); }, 600);
  if (q.get('of') === 'tecnospeed') setTimeout(() => {
    const b = document.querySelector('[data-testid="openfinance-provedor-tecnospeed"]');   /* F5b: a aba da casa (o rótulo vem 2x: a cópia em negrito) */
    if (b instanceof HTMLElement) b.click();
    if (q.get('form') === 'chave') setTimeout(() => (document.querySelector('[data-testid="tecnospeed-trocar-chave"]') as HTMLElement | null)?.click(), 200);
  }, 1100);
  if (q.get('of') === 'conectar') setTimeout(() => { const b = document.querySelector('[data-testid="of-conectar"]'); if (b instanceof HTMLElement) b.click(); }, 600);
  const abre = q.get('v');
  if (abre) setTimeout(() => {
    /* CARTAO-LANCAMENTO-01 — `&cartao=1` abre a linha do cartão (a tela ordena a lista: a 1ª linha não é a 1ª do banco) */
    const doCartao = q.get('cartao') === '1' ? [...document.querySelectorAll('[data-testid="linha-conta"]')].find((tr) => (tr.textContent ?? '').includes('Cartão Corporativo Exemplo')) : null;
    const alvo = abre === 'nova' ? document.querySelector('[data-testid="nova-conta"]') : doCartao ?? document.querySelector('[data-testid="linha-conta"]');
    (alvo as HTMLElement | null)?.click();
    /* CADASTROS-PADRAO-01 — a conta existente abre em VER; `v=editar` passa ao formulário pelo botão Editar (as abas são as mesmas) */
    if (abre === 'editar') setTimeout(() => (document.querySelector('[data-testid="editar-conta"]') as HTMLElement | null)?.click(), 100);
    const aba = q.get('aba');
    if (aba) setTimeout(() => (document.querySelector(`[data-testid="aba-conta-${aba}"]`) as HTMLElement | null)?.click(), 200);
  }, 400);
} else if (tela === 'visao-geral-02') {
  /* VISAO-GERAL-02 — a Visão Geral nova (V2Home) com o banco SINTÉTICO (`dados/visaoGeral02.ts`), out/2026. `&fz=fA` = uma fazenda;
     sem ele, o Global com as 3. Cliente admin (vê a meta). */
  const fz = q.get('fz');
  const GLOBAL = { id: '__global__', nome: 'Global', owner_id: '' };
  const uma = FAZENDAS_VG02.find((f) => f.id === fz);
  /* VISAO-GERAL-04 — `&muitas=1`: mais 4 fazendas com pecuária e sem dado (miniaturas "sem mapa"), para provar que a coluna da direita não
     cresce além da esquerda (as miniaturas rolam no card) */
  const extras = q.get('muitas') === '1' ? ['fD', 'fE', 'fF', 'fG'].map((id, i) => ({ id, nome: `Faz. Exemplo ${i + 4}`, codigo: `EX${i + 4}`, cliente_id: 'cli',
    tem_pecuaria: true, status_operacional: 'ativa' })) : [];
  /* VG-SR-REBANHO-01 (Gabriel 30/11, Santa Rita) — `&semgado=1`: mais uma fazenda PECUÁRIA sem pasto, sem saldo e sem movimento (a Faz. São João):
     o status do ano a dá "não se aplica" e o Rebanho/Lotação do Global seguem com número. `&semcaixa=1`: out/26 sem saldo de caixa (o card diz
     "—" e "aguardando conciliação", nunca "null"). */
  const semGado = q.get('semgado') === '1';
  const semCaixa = q.get('semcaixa') === '1';
  if (semGado) extras.push({ id: 'fH', nome: 'Faz. Exemplo Sem Gado', codigo: 'EXH', cliente_id: 'cli', tem_pecuaria: true, status_operacional: 'ativa' });
  const comPec = [...FAZENDAS_VG02.filter((f) => f.tem_pecuaria), ...extras];
  g.__fazendaBancada = { fazendas: [...FAZENDAS_VG02, ...extras], fazendasComPecuaria: comPec, fazendaAtual: uma ?? GLOBAL,
    isGlobal: !uma, fazendaId: uma ? uma.id : '__global__', setFazendaAtual: () => {}, loading: false };
  g.__clienteBancada = { clienteAtual: { id: 'cli', nome: 'Cliente Exemplo', perfil: 'admin_agroinblue' }, clientes: [{ id: 'cli', nome: 'Cliente Exemplo' }],
    isAdmin: true, perfil: 'admin_agroinblue', loading: false };
  /* MULTIATIVIDADE (Chat 03/12 11:20) — `&ativ=pec` (só pecuária, como a Vera) e `&ativ=agri` (só lavoura): as atividades LIGADAS do cliente */
  const ativ = q.get('ativ');
  const ATIV_DE: Record<string, unknown[]> = {
    pec: [{ id: 'a1', nome: 'Pecuária de corte', familia: 'pecuaria', grupo_menu: 'pecuaria', ordem: 1, ativo: true }],
    agri: [{ id: 'a2', nome: 'Lavoura', familia: 'lavoura_anual', grupo_menu: 'agricultura', ordem: 1, ativo: true }],
  };
  const bancoBase = ativ && ATIV_DE[ativ] ? { ...bancoVG02, rpc: (fn: string, a: any) => (fn === 'fn_cliente_atividades_liberadas'
    ? { cadastrado: true, atividades: ATIV_DE[ativ] } : bancoVG02.rpc(fn, a)) } : bancoVG02;
  g.__bancoBancada = !semGado && !semCaixa ? bancoBase : {
    ...bancoVG02,
    from: (t: string, e: any) => {
      const r = bancoVG02.from(t, e);
      if (semGado && t === 'fazendas') return [...r, ...extras.filter((x) => x.id === 'fH' && (!e.eq?.tem_pecuaria || x.tem_pecuaria))];
      if (semCaixa && t === 'financeiro_saldos_bancarios_v2') return r.filter((x: any) => x.ano_mes !== '2026-10');
      return r;
    },
    rpc: (fn: string, a: any) => {
      const r: any = bancoVG02.rpc(fn, a);
      if (semGado && fn === 'get_status_pilares_ano' && Array.isArray(r))
        return [...r, ...Array.from({ length: 12 }, (_, i) => ({ fazenda_id: 'fH', fazenda_nome: 'Faz. Exemplo Sem Gado',
          ano_mes: `2026-${String(i + 1).padStart(2, '0')}`, p1: 'nao_aplicavel', p2: 'nao_aplicavel' }))];
      return r;
    },
  };
  montarNaUrl(
    <div className="h-full overflow-auto" data-casca>
      <BarraSecao area="Início" secao="Visão Geral" />
      <V2Home ano="2026" mes="10" viewMode="mes" onViewModeChange={() => {}} onIrPara={() => {}} onMesChange={() => {}} />
    </div>);
} else if (tela === 'visao-geral') {
  /* FIN-VISAO-GERAL-01 PR 3 — Financeiro › Visão Geral: a BARRA REAL (`BarraSecao` com Contas · Fazenda · Safra · Atividade) e a tela, com
     hoje = 22/10/2026. Banco SINTÉTICO (`dados/visaoGeral.ts`); `globalThis.__vgReal` (posto pelo ensaio, nunca no repo) troca a
     resposta da `fn_vg_tela` por uma do banco de verdade. `&modo=sai|ent` abre no modo; `&mes=AAAA-MM` clica o mês. */
  /* P71 — a fazenda de nome mais longo que o maior real (proto 23/10: 18 letras): 33 e 43 letras */
  g.__fazendaBancada = { fazendas: [{ id: 'f1', nome: 'Fazenda Exemplo Nome Longo Retiro', cliente_id: 'cli' }, { id: 'f2', nome: 'Faz. Exemplo Dois', cliente_id: 'cli' },
    { id: 'f3', nome: 'Fazenda Exemplo Nome Muito Longo Retiro Sul', cliente_id: 'cli' }],
    fazendaAtual: null, isGlobal: true, fazendaId: '__global__', setFazendaAtual: () => {} };
  /* PR 5 — `&contas=2`: duas contas escolhidas (o aviso "A lista filtra uma conta por vez" no rodapé da gaveta). Vai DEPOIS da carga
     dos filtros: ela zera a escolha ao trocar de cliente (`useCarregarFiltrosVG`) */
  const duasContas = q.get('contas') === '2';
  /* PR 5b — `&fatura=1`: toda folha com um pagamento de fatura do cartão que a gaveta não conta (a 5ª frase, a mais longa) */
  const comFatura = q.get('fatura') === '1';
  const gavetaVG = (a: any) => { const r = VG.gaveta(a); return comFatura && r.lista ? { ...r, lista: { ...r.lista, faturas_cartao: 1 } } : r; };
  g.__bancoBancada = { from: () => [], rpc: (fn: string, a: any) => fn === 'fn_vg_filtros'
      ? (duasContas && setTimeout(() => filtrosVG.mudar({ contas: ['c1', 'c2'] }), 0), g.__vgFiltrosReal ?? VG.FILTROS)
    : fn === 'fn_vg_tela' ? (g.__vgReal ?? VG.tela({ ...a, varia: q.get('vg_grupos') === 'varia' })) : fn === 'fn_vg_analise' ? VG.analise({ ...a, grande: q.get('vg_grande') === '1', centros13: q.get('vg_centros') === '13' }) : fn === 'fn_vg_gaveta' || fn === 'fn_vg_gaveta_ordenada' ? gavetaVG(a) : null };
  montarNaUrl(
    <div className="flex h-full flex-col">
      <BarraSecao area="Financeiro" secao="Visão Geral" atalho={<FiltrosBarraVG />} />
      <div className="min-h-0 flex-1"><VisaoGeralFinanceiro hoje="2026-10-22" onAnalisar={(x) => { g.__vgIntencao = x; }}
        inicial={{ modo: (q.get('modo') as any) ?? undefined, faixa: (q.get('faixa') as any) ?? undefined, de: q.get('de') ?? undefined,
          ate: q.get('ate') ?? undefined, sel: q.get('mes') ?? undefined }} /></div>
    </div>);
} else if (tela === 'meta') {
  /* P109 — as 4 telas que leem a meta da `fn_meta_linhas` (`&t=fluxo|pc100|vgplan|fech`), com o caso real do NJ 2026 (só os números;
     `dados/metaP109.ts`): Global ou uma fazenda (`&fz=f5`), e `&v=grande` (todo valor ×400). Cada uma mostra o rótulo do regime. */
  const T = q.get('t') ?? 'fluxo';
  const ESCALA = v === 'grande' ? 400 : 1;
  const FZ = META.FAZENDAS.find((f) => f.id === q.get('fz')) ?? null;
  const REAL_2025 = META.realizado2025(ESCALA);
  g.__fazendaBancada = { fazendas: META.FAZENDAS, fazendasComPecuaria: META.FAZENDAS.filter((f) => f.tem_pecuaria), loading: false,
    fazendaAtual: FZ ?? { id: '__global__', nome: 'Global', owner_id: '' }, isGlobal: !FZ, fazendaId: FZ?.id ?? '__global__', setFazendaAtual: () => {} };
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'financeiro_plano_contas' ? META.PLANO : t === 'financeiro_dividendos' ? META.DIVIDENDOS
      : t === 'fazendas' ? META.FAZENDAS : t === 'planejamento_financeiro' ? META.planejamento(ESCALA, e.eq.fazenda_id)
      : t === 'vw_fin_classificacao_por_parte' ? REAL_2025.filter((l) => e.eq.fazenda_id == null || l.fazenda_id === e.eq.fazenda_id) : [],
    rpc: (fn: string, a: any) => fn === 'fn_meta_linhas' ? META.metaLinhas(ESCALA, a.p_regime) : null,
  };
  montar(T === 'fluxo' ? <div className="h-full p-3"><PlanejamentoFinanceiroTab ano={2026} /></div>
    : T === 'pc100' ? <div className="h-full"><PainelConsultorTab filtroGlobal={{ ano: '2026', mes: 10 }} /></div>
    : T === 'vgplan' ? <div className="h-full"><V2PlanejamentoVisaoGeral ano={2026} mes={10} /></div>
    : <div className="h-full"><V2FechamentoPeriodo periodo={{ periodoInicio: '2026-01', periodoFim: '2026-10' }} onPeriodoChange={() => {}} /></div>);
} else if (tela === 'evolucao-ano') {
  /* PROD-EVOLUCAO-01a — Produção › Evolução no Ano (nível 1), meses SINTÉTICOS no pior caso de largura (`mocks/evolucao.ts`); `&faz=1` uma fazenda */
  g.__bancoBancada = { from: () => [], rpc: () => null };
  montar(<div className="h-full"><EvolucaoDoAnoTab /></div>);
} else if (tela === 'dre') {
  /* DRE-LEVE-01 — Executivo › DRE (a página inteira: as faixas de filtro e a grade), dado SINTÉTICO (`dados/dre.ts`): a Pecuária com os
     números do mock e a Lavoura do teste da grade; `&v=grande` = todo valor ×10 (o pior caso de largura). O período vem da URL (`f_de`). */
  const ESCALA_DRE = v === 'grande' ? 10 : 1;
  g.__bancoBancada = {
    from: (t: string) => (t === 'financeiro_safras' ? DRE.SAFRAS : []),
    /* DRE-GRAFICOS-02 — `&desde=2024`: os anos antes dele vêm SEM fazenda (a forma da Vera, com rebanho só de 2024): a Leitura com 5 anos
       mostra esses anos em "—" */
    rpc: (fn: string, a: any) => fn === 'fn_dre_pecuaria'
        ? (q.get('desde') && String(a.p_de ?? '') < String(q.get('desde')) ? { ...DRE.drePecuaria(a, ESCALA_DRE), fazendas: [] } : DRE.drePecuaria(a, ESCALA_DRE))
      : fn === 'fn_dre_lavoura' ? DRE.dreLavoura(ESCALA_DRE)
      /* DRE-VARIACAO-EXPLICA-01 1b: o modal da variação (`&fim=cadastro` = o D3) */
      : fn === 'fn_dre_pecuaria_patrimonio' ? DRE.patrimonio(a, ESCALA_DRE, q.get('fim') === 'cadastro') : null,
  };
  montarNaUrl(<div className="h-full"><AgriDreLavouraTab /></div>);
} else if (tela === 'evolucao-mes') {
  /* PROD-EVOLUCAO-01b — Produção › Evolução por Categoria (nível 2, o mês), linhas SINTÉTICAS no pior caso (`mocks/evolucaoMes.ts`):
     `&tipos=3` só compra/abate/venda · `&aberto=1` sem Fechamento · `&vazio=1` sem linha */
  g.__bancoBancada = { from: () => [], rpc: () => null };
  montar(<div className="h-full"><EvolucaoMesTab anoInicial={2026} mesInicial={9} onVoltar={() => {}} /></div>);
} else if (tela === 'termo-of') {
  /* OF-TERMO-01 — a PÁGINA DO TITULAR (sem login, sem a casca do V2): `&estado=aberto|assinado|vencido`; o texto é o da versão 2 preenchido com
     dados SINTÉTICOS (o pior caso: nome comprido, 3 contas) */
  g.__bancoBancada = { from: () => [], rpc: () => null, funcao: (nome: string, op: any) => {
    if (nome !== 'of-termo') return { data: null, error: { message: 'sem função na bancada' } };
    if (op?.body?.acao === 'assinar') return { data: { ok: true, frase: 'Termo assinado.', nome_confere: true, pdf: true }, error: null };
    const estado = q.get('estado') ?? 'aberto';
    return { data: { ok: true, situacao: estado === 'vencido' ? 'vencido' : 'aberto', texto: TEXTO_DO_TERMO_PREENCHIDO_BANCADA, assinante_nome: 'Rita de Cássia Sintética de Oliveira Campos',
      pj: TERMO_PJ, empresa: TERMO_PJ ? 'Agropecuária Santa Rita Sintética do Pardo Ltda' : null, contas: 3 }, error: null };
  } };
  /* tela inteira, SEM a casca do V2 (o titular não está no sistema) — como a entrada */
  raiz.render(<TermoOpenFinancePage token={'d'.repeat(48)} />);
  if (q.get('estado') === 'assinado') setTimeout(() => {
    const ev = (sel: string, v: string) => { const el = document.querySelector(sel); if (el instanceof HTMLInputElement) { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set; set?.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); } };
    ev('[data-testid="termo-nome"]', 'Rita de Cássia Sintética de Oliveira Campos'); ev('[data-testid="termo-cpf"]', '529.982.247-25');
    setTimeout(() => (document.querySelector('[data-testid="termo-concordo"]') as HTMLElement | null)?.click(), 200);
  }, 700);
} else if (tela === 'entrada' || tela === 'definir-senha') {
  /* ACESSO-CONVITE-01 PR 1 — a tela de entrada (sem "Criar conta"; "Esqueci minha senha") e a página do link do e-mail
     (`&token_hash=…&type=invite|recovery|email_change`, só verificada no clique). Tela inteira, sem a casca do V2. */
  g.__bancoBancada = { from: () => [], rpc: () => null };
  /* SEGURANCA-02 S2 — `&saida=inatividade|teto`: a entrada logo depois da saída automática (a faixa âmbar, B do mock) */
  const saida = q.get('saida');
  if (saida === 'inatividade' || saida === 'teto') {
    try { localStorage.setItem(CHAVE_SAIDA, JSON.stringify({ motivo: saida, inatividadeMs: 30 * 60_000 })); } catch { /* sem armazenamento */ }
  }
  raiz.render(<MemoryRouter>{tela === 'entrada' ? <AuthPage /> : <DefinirSenhaPage />}</MemoryRouter>);
} else if (tela === 'sessao-aviso') {
  /* SEGURANCA-02 S2 — o aviso 2 min antes da saída por inatividade (A do mock), aberto com 1:59 */
  g.__bancoBancada = { from: () => [], rpc: () => null };
  raiz.render(<AvisoDeInatividade restanteMs={119_000} onContinuar={() => {}} onSairAgora={() => {}} />);
} else if (tela === 'filtros-padrao') {
  /* PROD-LANC-FILTROS-01 — Produção › Lançamentos: a fita (o "Personalizado…" = o SeletorDePeriodo do DRE) e o filtro de Categorias no padrão
     único de seleção múltipla, com as 9 categorias do cadastro; `&n=grande` = contagens de 4 dígitos (o pior caso de largura). SINTÉTICO. */
  g.__bancoBancada = { from: () => [], rpc: () => null };
  const grande = q.get('n') === 'grande';
  const CATS = ['Mamotes M', 'Desmama M', 'Garrotes', 'Bois', 'Touros', 'Mamotes F', 'Desmama F', 'Novilhas', 'Vacas']
    .map((l, i) => ({ value: `c${i}`, label: l, contagem: grande ? 1000 + i * 1111 : i * 3 }));
  function FiltrosPadrao() {
    const [periodo, setPeriodo] = React.useState<Periodo>({ de: { ano: 2026, mes: 10 }, ate: { ano: 2026, mes: 10 } });
    const [sel, setSel] = React.useState<string[]>(['c3', 'c8']);
    return (
      <div className="flex flex-wrap items-center gap-1 bg-navy p-2" data-testid="filtros-padrao">
        <SeletorPeriodo className="flex-1" anos={['2025', '2026']} periodo={periodo} onPeriodoChange={setPeriodo} />
        <FiltroMultiplo opcoes={CATS} selecionadas={sel} onChange={setSel} rotulo={{ todos: 'Categorias', um: 'categoria', varios: 'categorias' }}
          className="h-6 w-[136px] justify-between gap-1 whitespace-nowrap px-1.5 text-[10px] font-bold bg-card text-foreground border-border" />
      </div>
    );
  }
  montar(<div className="p-3"><FiltrosPadrao /></div>);
} else if (tela === 'trocar-senha') {
  /* ACESSO-CONVITE-01 PR 1 — o "Trocar senha" (o mesmo gatilho da barra do topo; o cenário abre o modal) */
  g.__bancoBancada = { from: () => [], rpc: () => null };
  montar(<div className="p-4"><AlterarSenhaDialog /></div>);
} else if (tela === 'gestao-vista') {
  /* GESTAO-VISTA-01 — a Gestão à vista nos dois escopos (`&escopo=cliente`), com o pior caso: nomes longos, 4 do rebanho no mesmo dia,
     notas, guias e o fechamento. Datas em volta de HOJE (a tela calcula as faixas pelo dia). SINTÉTICO. */
  const d = (n: number) => { const x = new Date(); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const L = (o: Record<string, unknown>) => ({ cliente_id: 'c1', tipo: 'folha', titulo: 'FGTS 11/2026 — recolhimento mensal da folha', data: d(20), estado: 'prazo',
    detalhe: 'Salários e Encargos Pecuária', ref: 'lancamento', ref_id: `x${Math.random()}`, fazenda_id: null, ...o });
  const LINHAS = [
    ...['c1', 'c2', 'c3', 'c4'].map((c, k) => L({ cliente_id: c, tipo: 'rebanho', titulo: 'Evolução do rebanho · IAGRO/MS', data: d(2), estado: k === 3 ? 'vencida' : 'ate5',
      detalhe: k === 0 ? 'Fazenda Três Muchachas do Pantanal Sul' : `Fazenda ${k}`, ref: 'rebanho_declaracao', ref_id: 'e1', fazenda_id: `f${k}` })),
    L({ tipo: 'fiscal', titulo: 'Ciência das notas (12)', data: d(-3), estado: 'vencida', ref: 'notas_ciencia', ref_id: null }),
    L({ cliente_id: 'c2', tipo: 'fechamento', titulo: 'Fechamento do mês · 10/2026', data: d(-2), estado: 'vencida', ref: 'fechamento', ref_id: null }),
    L({ cliente_id: 'c3', tipo: 'fiscal', titulo: 'Certificado digital vence', data: d(3), estado: 'ate5', ref: 'certificado' }),
    L({}), L({ data: d(20), titulo: 'INSS 11/2026' }), L({ cliente_id: 'c4', data: d(25), titulo: 'DARF IRRF 11/2026' }),
    L({ data: d(-8), titulo: 'FGTS 10/2026', estado: 'concluida' }),
    L({ cliente_id: 'c2', tipo: 'sanidade', titulo: 'Brucelose · IAGRO/MS', data: d(33), detalhe: 'Fazenda 1', ref: 'orgao_etapa' }),
    L({ cliente_id: 'c1', tipo: 'reuniao', titulo: 'Reunião mensal de resultado', data: d(10), ref: 'compromisso' }),
  ];
  g.__bancoBancada = { from: () => [], rpc: (fn: string, a: any) => fn === 'fn_gestao_vista'
    ? (a?.p_cliente ? LINHAS.filter((l) => l.cliente_id === a.p_cliente) : LINHAS) : null };
  const NOMES: Record<string, string> = { c1: 'Vera Ligia Milani Exemplo', c2: 'NJ Pecuária Exemplo', c3: 'Santa Rita Agro Exemplo', c4: 'Agnaldo Cedenho Exemplo' };
  const escopo = q.get('escopo') === 'cliente' ? 'cliente' : 'consultor';
  montar(<div className="h-full"><GestaoAVista escopo={escopo} clienteId={escopo === 'cliente' ? 'c1' : null} nomeDoCliente={(id) => NOMES[id] ?? null} /></div>);
} else if (tela === 'recorrencias') {
  /* REC-COLUNAS-01 — Financeiro › Recorrências (a lista do mês), com o pior texto de cada coluna curta. SINTÉTICO (`dados/recorrencias.ts`). */
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'financeiro_recorrencias' ? REC.REGRAS
      : t === 'financeiro_contas_bancarias' ? REC.CONTAS_REC
      : t === 'financeiro_lancamentos_v2' && e.eq.cancelado === false && !e.in.recorrencia_id ? REC.OCORRENCIAS
      : [],
    rpc: (fn: string) => fn === 'fn_recorrencias_a_gerar' ? REC.A_GERAR : null,
  };
  montar(<div className="h-full"><V2Recorrencias /></div>);
} else if (tela === 'recorrencia-modal') {
  /* RECORRENCIA-MODAL-02 — o modal Nova/Editar recorrência (mock v1 aprovado), dado SINTÉTICO e longo: `v=` '' nova · `editar` com 3 meses
     já gerados (jan–mar: 2 realizados e 1 programado) — a régua os pinta de verde e a frase diz o que fica */
  const montarRec = async () => {
    const { RecorrenciaDialog } = await import('@/components/recorrencias/RecorrenciaDialog');
    const FORMAS = [['pix', 'PIX', 'Pix', 1], ['boleto', 'Boleto', 'Bol', 2], ['cartao_credito', 'Cartão de crédito', 'Cartão', 3], ['debito_automatico', 'Débito automático', 'DA', 4],
      ['debito_conta', 'Débito em conta', 'Déb.', 5], ['transferencia', 'Transferência', 'TED', 6], ['dinheiro', 'Dinheiro', 'Din.', 7], ['cheque', 'Cheque', 'Chq.', 8], ['outro', 'Outro', 'Outro', 9]]
      .map(([codigo, nome, sigla, ordem]) => ({ codigo, nome, sigla, ordem, ativo: true }));
    g.__bancoBancada = {
      from: (t: string, e: any) => t === 'financeiro_formas_pagamento' ? FORMAS.map((f) => ({ ...f, cor: '#64748b', tpag_nfe: [], grafias: [] }))
        : t === 'financeiro_lancamentos_v2' && e?.eq?.recorrencia_id ? [{ data_competencia: '2027-01-01', status_transacao: 'realizado' }, { data_competencia: '2027-02-01', status_transacao: 'realizado' },
          { data_competencia: '2027-03-01', status_transacao: 'programado' }]
        : t === 'financeiro_safras' ? [{ data_fim: '2027-06-30' }] : [],
      rpc: () => null,
    };
    const ed: import('@/hooks/useRecorrencias').Recorrencia | null = v === 'editar' ? {
      id: 'rec-sint', descricao: 'Internet fibra 300 MB da sede e dos retiros (contrato de 24 meses com reajuste anual em janeiro)', favorecidoId: null, favorecidoNome: null,
      contaBancariaId: '', subcentro: 'Telefonia e Internet', safraId: null, formaPagamento: 'Débito automático', observacao: 'Contrato 24 meses, reajuste em janeiro.',
      valorBase: -389.9, tipoOperacao: '2-Saídas', diaVencimento: 10, dataInicio: '2027-01-01', primeiroVencimento: '2027-02-10', dataFim: '2027-12-31', ativo: true,
      ultimoLancamentoGerado: '2027-03-01', fazendaId: '', valorAConfirmar: false, folha: false, tipoDocumento: 'Fatura', semFim: false, proximaCompetencia: '2027-04-01',
      situacao: 'ativa', gerados: 3,
    } : null;
    montar(<RecorrenciaDialog recorrencia={ed} clienteId="cli" aoFechar={() => {}} aoSalvar={() => {}} />);
  };
  void montarRec();
} else if (tela === 'mapa-geo') {
  const UNIDADE = q.get('unidade') === '1';   // MAPA-PIQUETES-03
  /* MAPA-EDITAR-POLIGONO-03: `&laco=1` — o polígono aberto na edição chega com a linha cruzando ela mesma (uma "gravata" na caixa dele),
     como o "APP triângulo" do KMZ; a barra mostra a frase, o destaque e o "Corrigir automaticamente" */
  const gravataDe = (g: { type: string; coordinates: unknown }) => {
    const anel = g.type === 'Polygon' && Array.isArray(g.coordinates) && Array.isArray(g.coordinates[0]) ? g.coordinates[0] : [];
    const xs = anel.map((p: number[]) => p[0]), ys = anel.map((p: number[]) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { type: 'Polygon', coordinates: [[[x0, y0], [x1, y1], [x1, y0], [x0, y1], [x0, y0]]] };
  };
  /* MAPA-EDITAR-POLIGONO-09: `&amontoado=1` — o polígono chega com um ponto a ~0,2 m do 1º (no mesmo lado, sem cruzar): a barra mostra o
     aviso de pontos amontoados e o "Corrigir automaticamente" com todas as opções (o caso da Pureza › 6B→P6 que empurrava o "Prévia e gravar") */
  const amontoadoDe = (g: { type: string; coordinates: unknown }) => {
    const anel: number[][] = g.type === 'Polygon' && Array.isArray(g.coordinates) && Array.isArray(g.coordinates[0]) ? g.coordinates[0] : [];
    if (anel.length < 4) return g;
    const [a, b] = [anel[0], anel[1]];
    const t = 0.2 / (Math.hypot((b[0] - a[0]) * 107000, (b[1] - a[1]) * 111000) || 1);
    return { type: 'Polygon', coordinates: [[a, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...anel.slice(1)]] };
  };
  const formaNaEdicao = (g: { type: string; coordinates: unknown }) => q.get('laco') === '1' ? gravataDe(g) : q.get('amontoado') === '1' ? amontoadoDe(g) : g;
  /* MAPA-PRACA-ESTAVEL-01 (homologação 02/11 21:54, Agnaldo › Sta. Tereza › Modulo 03): `&modulo03=1` — o P_01 ganha a FORMA do Modulo 03
     (18 pontos com lados curtos e o furo no meio, lida do proto só leitura), levada para o canto do P_01; nenhum outro dado do cliente */
  /* PIQUETE-PRO-01: com `&p6=1` a sede e o curral sintéticos do P_01 saem (caíam dentro do P6, que no proto não os tem); o P6 (e a Praça P_06 no furo dele) levados para o canto do P_01 SEM mudar a área: a longitude é corrigida pelo cosseno da
     latitude nova (sem isso o P6 da bancada media 96,7 ha no lugar dos 95,59 do proto) */
  const moverP6 = (p: number[]): number[] => {
    const a0 = P6_PUREZA.coordinates[0];
    const lon0 = Math.min(...a0.map(x => x[0])), lat0 = Math.max(...a0.map(x => x[1]));
    const lat = p[1] + (-19.63 - lat0);
    return [-54.03 + (p[0] - lon0) * Math.cos((p[1] * Math.PI) / 180) / Math.cos((lat * Math.PI) / 180), lat];
  };
  const PRACA_DO_P6 = { id: 'gp6', fazenda_id: 'f1', cliente_id: 'cli', pasto_id: null, tipo: 'praca_alimentacao', nome_original: 'Praça P_06', cor: null,
    geojson: { type: 'Polygon', coordinates: PRACA_P06.coordinates.map(a => a.map(moverP6)) }, created_at: '2026-03-31T10:00:00Z', updated_at: '2026-03-31T10:00:00Z' };
  const comModulo03 = <T extends { id: string; geojson: unknown }>(g: T): T => {
    /* PIQUETE-POLIGONO-01: `&p6=1` — a FORMA do P6 da Pureza (com o furo da praça antiga; lida do proto só leitura), no lugar do P_01 */
    const forma = q.get('p6') === '1' ? P6_PUREZA : q.get('modulo03') === '1' ? MODULO03 : null;
    if (!forma || g.id !== 'g1') return g;
    const aneis = forma.coordinates;
    const [dx, dy] = [-54.03 - Math.min(...aneis[0].map(p => p[0])), -19.63 - Math.max(...aneis[0].map(p => p[1]))];
    if (forma === P6_PUREZA) return { ...g, geojson: { type: 'Polygon', coordinates: aneis.map(a => a.map(moverP6)) } };
    return { ...g, geojson: { type: 'Polygon', coordinates: aneis.map(a => a.map(p => [p[0] + dx, p[1] + dy])) } };
  };
  /* MAPA-02a — Produção › Geo Pastos, o mapa de pastos em tela cheia (mock aprovado mock-mapa-pastos-v2). SINTÉTICO (`dados/mapaPastos.ts`):
     abre no último mês com fechamento de pastos (set/2026; fix1 A: o banco falso ignora `order`/`limit`, a lista vem do mais novo); um pasto sem fechamento no mês, um vazio, um pequeno (rótulo no hover) e o nome mais longo. */
  g.__fazendaBancada = { fazendas: [MAPA.FAZENDA], fazendasComPecuaria: [MAPA.FAZENDA], fazendaAtual: MAPA.FAZENDA, isGlobal: false, fazendaId: 'f1', setFazendaAtual: () => {} };
  g.__bancoBancada = {
    // MAPA-EDITAR-POLIGONO-02: a edição lê o polígono na hora (`.eq('id', …).maybeSingle()`), com a versão
    // MAPA-PIQUETES-02: `&piquetes=1` traz dois polígonos sem classificação (as divisões que viram piquetes)
    from: (t: string, e: any) => t === 'fazenda_geometrias'
        ? ((geos) => (e.eq.id ? geos.filter(g => g.id === e.eq.id).map(g => ({ ...g, versao: 1, geojson: formaNaEdicao(g.geojson) }))
          // MAPA-CRIAR-PIQUETES-01 2b: `versoesDosPoligonos` lê `.select('id, versao').in('id', …)` (a versão fresca do Mover linha / Juntar)
          : e.in.id ? geos.filter(g => e.in.id.includes(g.id)).map(g => ({ ...g, versao: 1 }))
          : geos))([...(q.get('piquetes') ? [...MAPA.GEOMETRIAS, ...MAPA.PIQUETES_SOLTOS] : MAPA.GEOMETRIAS), ...(UNIDADE ? MAPA.UNIDADE_POLIGONOS : []), ...(q.get('praca') === '1' ? MAPA.PRACA_SOBRE_PASTO : []), ...(q.get('galpao') === '1' ? [MAPA.GALPAO_GEOMETRIA] : []), ...(q.get('p6') === '1' ? [PRACA_DO_P6] : [])].filter(x => q.get('p6') !== '1' || (x.id !== 'gi1' && x.id !== 'gi2'))
            /* MAPA-PIQUETE-SUBAREA-01: `&semcontorno=1` — o P_09 SEM o contorno dele (o caso Modulo 05 da Sta. Tereza): o mapa o desenha pelos piquetes */
            .filter(x => q.get('semcontorno') !== '1' || x.id !== 'gu-c').map(comModulo03))
      // MAPA-CRIAR-PIQUETES-01: `&grupo=1` — o P_01 já originou o grupo P_01 com P_01A e P_01B SEM desenho (o caso P6 da Pureza)
      // PIQUETE-POLIGONO-01: `&p6=1` — o P_01 se chama P6 (o nome sugerido dos piquetes é P6-A, P6-B)
      : t === 'pastos' ? [...MAPA.dadosDosCartoes(q.get('cartoes')).pastos.map(x => (q.get('p6') === '1' && x.id === 'p1' ? { ...x, nome: 'P6' } : x)), ...(UNIDADE ? MAPA.UNIDADE_PASTOS : []),
          ...(q.get('grupo') === '1' ? ['P_01A', 'P_01B'].map((nome, i) => ({ ...MAPA.PASTOS[0], id: `p1${'ab'[i]}`, nome, grupo_id: 'gx', data_inicio: '2026-11-01', observacoes: null })) : [])]
      // MAPA-PIQUETES-03: `&unidade=1` — o grupo que nasceu de um pasto (o elo); MAPA-CRIAR-PIQUETES-01: `&grupo=1` — o do P_01
      : t === 'pasto_grupos' ? [...(UNIDADE ? MAPA.UNIDADE_GRUPOS : []), ...(q.get('grupo') === '1' ? [{ id: 'gx', nome: 'P_01', pasto_origem_id: 'p1', cliente_id: 'cli' }] : [])]
      : t === 'categorias_rebanho' ? MAPA.CATEGORIAS
      // MAPA-PERF-01: os itens vêm EMBUTIDOS no fechamento (o banco falso não faz o embed; a linha já o traz)
      : t === 'fechamento_pastos' ? [...MAPA.FECHAMENTOS, ...(UNIDADE ? MAPA.UNIDADE_FECHAMENTOS : [])].sort((a, b) => b.ano_mes.localeCompare(a.ano_mes))
        .map(f => ({ ...f, fechamento_pasto_itens: [...MAPA.dadosDosCartoes(q.get('cartoes')).itens, ...(UNIDADE ? MAPA.UNIDADE_ITENS : [])].filter(i => i.fechamento_id === f.id) }))
      : t === 'fechamento_pasto_itens' ? MAPA.dadosDosCartoes(q.get('cartoes')).itens.filter((i) => !e.in.fechamento_id || e.in.fechamento_id.includes(i.fechamento_id))
      // MAPA-02f-b: a infraestrutura e os bens do Patrimônio (sintéticos)
      // MEDIR-NO-MAPA-01: `&galpao=1` — o Galpao Agricultura (a forma do Retiro Agricultura) e um cocho ao lado
      : t === 'fazenda_infraestruturas' ? [...MAPA.INFRA, ...(q.get('galpao') === '1' ? MAPA.GALPAO_INFRA : [])]
      : t === 'patrimonio_bens' ? MAPA.BENS
      // MAPA-ATIVIDADE-LAVOURA-01: a lavoura do P5A (a safra vem embutida na linha)
      : t === 'agri_safra_area' ? MAPA.LAVOURA
      : [],
    // MAPA-AREA-TIPO-01: a prévia do escritor da classificação (sintética: de "Sem classificação" para o tipo pedido)
    rpc: (fn: string, a: any) => fn === 'fn_mapa_geometria_classificar'
      ? { ok: true, simulado: true, de: { rotulo: 'Sem classificação' }, para: { rotulo: a?.p_tipo === 'pasto' ? 'Pasto' : rotuloDoTipo(a?.p_tipo ?? '') } }
      // MAPA-02f-b: a prévia sintética das funções da infraestrutura e o nome de quem criou
      : fn === 'fn_infra_salvar'
        ? { ok: true, simulado: !!a?.p_simular, rotulo: 'Cocho', forma: 'Point', pasto: a?.p_infra?.pasto_id ? { id: a.p_infra.pasto_id, nome: 'P_01' } : null, bem: null, avisos: [] }
      : fn === 'fn_infra_desativar' ? { ok: true, simulado: !!a?.p_simular }
      // MAPA-AREA-TIPOS-02: a prévia sintética da estrutura com valor da área (o polígono em várias partes, o pior caso da frase)
      : fn === 'fn_mapa_estrutura_da_area' ? { ok: true, simulado: true, ja_existe: false, tipo: 'sede_casa', rotulo: 'Sede / casa', area_ha: 0.05, partes: 3 }
      // INFRA-FICHAS-PATR-01: a prévia sintética do criar bem (a resposta do escritor do Patrimônio, com um aviso longo)
      : fn === 'fn_infra_criar_bem' ? { ok: true, simulado: !!a?.p_simular, bem: { ok: true, simulado: true, categoria: { codigo: a?.p_bem?.categoria_codigo, nome: 'Rede de água e bebedouros' },
          vida_util_meses: a?.p_bem?.vida_util_meses ?? 180, residual_pct: 0, avisos: ['O bem nasce sem valor: ligue as notas fiscais no Patrimônio para ele depreciar.'] } }
      : fn === 'fn_nomes_dos_autores' ? [{ user_id: 'u1', nome: 'Gabriel Junqueira', email: null, situacao: 'membro ativo' }]
      : fn === 'fn_piquetes_concluir' ? MAPA.previaDosPiquetes(a ?? {})   // MAPA-PIQUETES-02: a prévia sintética
      // MAPA-CRIAR-PIQUETES-01: a prévia sintética do "Criar piquetes" (caso novo, ou o grupo que já existe com `&grupo=1`)
      /* PIQUETE-POLIGONO-01: com `&p6=1` a prévia sintética usa a área de cada polígono desenhado (a conta do banco) e o nome P6; o mês é o escolhido */
      : fn === 'fn_piquetes_criar' && q.get('p6') === '1' ? ((pq: { nome: string; pasto_id: string | null; geojson: GeoJSON.Polygon | GeoJSON.MultiPolygon | null }[]) => {
          const areas = pq.map(x => (x.geojson ? Math.round(areaDoBancoHa(x.geojson) * 100) / 100 : 0));
          const soma = Math.round(areas.reduce((t, v) => t + v, 0) * 100) / 100;
          const mes = String(a?.p_mes ?? '2026-11-01');
          const mm = `${mes.slice(5, 7)}/${mes.slice(0, 4)}`;
          const fim = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1, 0);
          const br = (v: number) => v.toFixed(2).replace('.', ',');
          return { ok: true, simulado: !!a?.p_simular, caso: 'novo', contorno: { id: 'g1', criado: false, area_ha: soma },
            piquetes: pq.map((x, i) => ({ nome: x.nome, area_ha: areas[i], liga: 'novo', pasto_id: null })), soma_ha: soma, dif_contorno_ha: 0,
            concluir: { frase: `P6 vira o grupo P6 com ${pq.length} piquetes (${br(soma)} ha) a partir de ${mm}; P6 fica encerrado em ${String(fim.getDate()).padStart(2, '0')}/${String(fim.getMonth() + 1).padStart(2, '0')}/${fim.getFullYear()}.` },
            ligar: null };
        })(a?.p_piquetes ?? [])
      : fn === 'fn_piquetes_criar' ? ((pq: { nome: string; pasto_id: string | null }[]) => ({
          ok: true, simulado: !!a?.p_simular, caso: q.get('grupo') === '1' ? 'grupo_existente' : 'novo', contorno: { id: 'g1', criado: false, area_ha: 41.6 },
          piquetes: pq.map(x => ({ nome: x.nome, area_ha: Math.round(4160 / pq.length) / 100, liga: x.pasto_id ? 'existente' : 'novo', pasto_id: x.pasto_id })),
          soma_ha: 41.6, dif_contorno_ha: 0,
          concluir: q.get('grupo') === '1' ? null : { frase: `P_01 vira o grupo P_01 com ${pq.length} piquetes (41,60 ha) a partir de 11/2026; P_01 fica encerrado em 31/10/2026.` },
          ligar: q.get('grupo') === '1' ? { frase: 'As 2 divisões P_01A, P_01B de P_01 ganham o desenho; nenhum pasto é criado e a área oficial não muda.', sem_desenho: null } : null,
        }))(a?.p_piquetes ?? [])
      /* MAPA-CRIAR-PIQUETES-01 fatia 2b — o caminho de volta (as respostas seguem os `v_res` das migrations 20261028115230/240/250): só com `&unidade=1`
         (P_09 Retiro de Cima → P_09A + P_09B, grupo `gu`); áreas na casa dos milhares para esticar as colunas */
      : fn === 'fn_piquetes_mover_linha' ? {
          ok: true, simulado: !!a?.p_simular, mes: a?.p_mes ?? '2026-11-01', gesto_id: 'gs1', lote: null,
          itens: [
            { pasto_id: 'pua', nome: 'P_09A', situacao: 'mudou', motivo: null, area_antes: 1234.56, area_mapa: 1331.07, dif_ha: 96.51, dif_pct: 7.8 },
            { pasto_id: 'pub', nome: 'P_09B', situacao: 'mudou', motivo: null, area_antes: 987.65, area_mapa: 891.14, dif_ha: -96.51, dif_pct: -9.8 },
          ],
          soma_antes_ha: 2222.21, soma_depois_ha: 2222.21, dif_soma_ha: 0, area_muda: true,
          frase: 'A linha entre P_09A e P_09B se move; a área oficial das duas passa a valer a do mapa a partir de 11/2026 (P_09A 1.331,07 ha, P_09B 891,14 ha; a soma não muda).',
        }
      : fn === 'fn_piquetes_juntar' ? {
          ok: true, simulado: !!a?.p_simular, mes: a?.p_mes ?? '2026-11-01',
          fica: { id: 'pua', nome: 'P_09A', area_antes_ha: 1234.56, area_depois_ha: 2222.21 },
          sai: { id: 'pub', nome: 'P_09B', area_antes_ha: 987.65, encerra_em: '2026-10-31' },
          grupo: { nome: 'P_09 Retiro de Cima', divisoes: 2 },
          frase: 'P_09A absorve P_09B: passa de 1.234,56 ha para 2.222,21 ha a partir de 11/2026; P_09B encerra em 31/10/2026 e o histórico dele fica.',
        }
      : fn === 'fn_piquetes_desfazer' ? {
          ok: true, simulado: !!a?.p_simular, modo: 'criados',
          pai: { id: 'pu', nome: 'P_09 Retiro de Cima', volta_a_valer: true },
          divisoes: [{ id: 'pua', nome: 'P_09A', fica_inativo: true }, { id: 'pub', nome: 'P_09B', fica_inativo: true }],
          poligonos: [{ id: 'gu-a', nome: 'P_09A', destino: 'apagar' }, { id: 'gu-b', nome: 'P_09B', destino: 'soltar' }],
          areas: [],
          frase: 'P_09 Retiro de Cima volta a valer inteiro (2.222,21 ha); P_09A e P_09B ficam inativos e o desenho de P_09A sai do mapa.',
        }
      /* PIQUETE-VIGENCIA-01: o "Mudar mês de início" do pai P_09 (os piquetes começam em 09/2026): antes de 09 antecipa, depois adia; `&fechado=1` =
         a recusa do mês fechado com o HINT (o link do Reabrir); o desfazer da última mudança com a frase mais longa */
      : fn === 'fn_piquetes_mudar_inicio' && q.get('fechado') === '1' ? {
          __codigo: 'P0001', __hint: 'fechamento:2026-10',
          __erro: 'Os piquetes de P_09 Retiro de Cima não mudam para 11/2026: o fechamento de 10/2026 está fechado (reabra o mês no Fechamento antes); P_09A recebe lote antes de 11/2026. Nada foi gravado.',
        }
      /* bug do P17 (06/11 17:13): as respostas no formato REAL (grupo, pai.fim_depois, lotação; a GRAVAÇÃO sem frase/meses/pastos); `&caso=p17` = os
         nomes e as áreas reais do P17 da Pureza (a tabela de 5 colunas com o nome mais longo) */
      : fn === 'fn_piquetes_mudar_inicio' && a?.p_simular === false ? { ok: true, simulado: false, trilha_id: 't-bancada', de: '2026-09-01', para: String(a?.p_mes) }
      : fn === 'fn_piquetes_mudar_inicio' ? ((mes: string, p17: boolean) => {
          const ant = mes < '2026-09-01';
          const pastos = p17 ? ['P17-A', 'P17-B', 'P17-C', 'P17-D'].map((nome, i) => ({ id: `p17${i}`, nome })) : [{ id: 'pua', nome: 'P_09A' }, { id: 'pub', nome: 'P_09B' }];
          const fim = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1, 0);
          return {
            ok: true, simulado: true, direcao: ant ? 'antecipar' : 'adiar', de: '2026-09-01', para: mes,
            meses: ant ? ['2026-08'] : (mes >= '2026-11-01' ? ['2026-09', '2026-10'] : ['2026-09']),
            grupo: { id: 'gu', nome: 'P_09 Retiro de Cima' },
            pai: { id: 'pu', nome: 'P_09 Retiro de Cima', fim_antes: '2026-08-31', fim_depois: `${fim.getFullYear()}-${String(fim.getMonth() + 1).padStart(2, '0')}-${String(fim.getDate()).padStart(2, '0')}` },
            area_pai_ha: p17 ? 108.8 : 2222.21,
            lotacao: p17 ? { kg: 0, ua: 0, cabecas: 0, piquete: 'P17-A', ua_ha_grupo: 0, area_grupo_ha: 108.83, ua_ha_piquete: 0, area_piquete_ha: 24.11 }
              : { kg: ant ? 456789 : 0, ua: ant ? 1015.1 : 0, cabecas: ant ? 1234 : 0, piquete: 'P_09A', ua_ha_grupo: ant ? 0.46 : 0, area_grupo_ha: 2222.21, ua_ha_piquete: ant ? 0.79 : 0, area_piquete_ha: 1331.07 },
            pastos, cards: ant ? [{ id: 'c1' }] : [], cabecas_antes: ant ? 1234 : 0, card_vai_para: pastos[0].nome,
            frase: 'a frase do banco (com ponto decimal): a tela monta a dela',
          };
        })(String(a?.p_mes ?? '2026-11-01'), q.get('caso') === 'p17')
      : fn === 'fn_piquetes_mudar_inicio_desfazer' && a?.p_simular === false ? { ok: true, simulado: false, trilha_id: 't-bancada-2', desfez: 't1', de: '2026-11-01', para: '2026-09-01', cards: 0, cabecas: 0 }
      : fn === 'fn_piquetes_mudar_inicio_desfazer' ? {
          ok: true, simulado: !!a?.p_simular, direcao: 'antecipar', meses: ['2026-09', '2026-10'], de: '2026-11-01', para: '2026-09-01', trilha_id: 't1',
          gravada_em: '2026-11-05T21:18:00Z', motivo_do_gesto: 'teste', pai: { id: 'pu', nome: 'P_09 Retiro de Cima' }, cards: 0, cabecas: 0,
          frase: 'Desfaz a mudança de 05/11/2026 18:18: os piquetes (P_09A, P_09B) voltam a começar em 09/2026; P_09 Retiro de Cima volta a valer até 31/08/2026; 0 card(s) (0 cab) voltam a P_09 Retiro de Cima.',
        }
      : null,
  };
  montar(<div className="flex h-full min-h-0 flex-col"><MapaGeoPastosTab /></div>);
} else if (tela === 'mapa-global') {
  /* MAPA-GLOBAL-01 — Produção › Geo Pastos com a barra lateral em Global (mock aprovado mock-geo-global-v1). SINTÉTICO (`dados/mapaGlobal.ts`):
     `n=2` ou `n=5` (o nome mais longo, uma fazenda sem fechamento no mês e uma sem mapa). Abre em set/2026 (o mês anterior ao de hoje). */
  const GL = mapaGlobal(Number(q.get('n') ?? '2'));
  g.__fazendaBancada = { fazendas: GL.FAZENDAS, fazendasComPecuaria: GL.FAZENDAS, fazendaAtual: { id: '__global__', nome: 'Global', owner_id: '', cliente_id: '' },
    isGlobal: true, fazendaId: '__global__', setFazendaAtual: () => {}, loading: false };
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'fazenda_geometrias' ? GL.GEOMETRIAS
      : t === 'pastos' ? GL.PASTOS
      : t === 'categorias_rebanho' ? GL.CATEGORIAS
      : t === 'fechamento_pastos' ? GL.FECHAMENTOS.map(f => ({ ...f, fechamento_pasto_itens: GL.ITENS.filter(i => i.fechamento_id === f.id) }))
      : t === 'fechamento_pasto_itens' ? GL.ITENS.filter((i) => !e.in.fechamento_id || e.in.fechamento_id.includes(i.fechamento_id))
      : [],
    rpc: () => null,
  };
  montar(<div className="flex h-full min-h-0 flex-col"><MapaGeoPastosTab /></div>);
} else if (tela === 'fechamento-global') {
  /* FECH-AREA-GLOBAL-LAYOUT-01 — Produção › Fechamento área em Global (o resumo por fazenda), SINTÉTICO: nov/2026, `n` fazendas (5 =
     o nome mais longo, uma fechada, abertas com meses diferentes e uma SEM pastos; 1; 0 = o vazio dentro do quadro). */
  const n = Number(q.get('n') ?? '5');
  const NOMES = ['Fazenda Santa Clara do Ribeirão das Antas e Anexos', 'Fazenda Boa Vista', 'Fazenda Retiro Novo', 'Fazenda Três Barras', 'Fazenda Eucalipto Sul'];
  const fz = NOMES.slice(0, n).map((nome, i) => ({ id: `fg${i}`, nome, status_operacional: 'ativa' }));
  const pastosG = fz.flatMap((f, i) => (i === 4 ? [] : Array.from({ length: 6 + i * 9 }, (_, k) => ({
    id: `${f.id}-p${k}`, fazenda_id: f.id, ativo: true, tipo_uso: 'cria', area_produtiva_ha: 38.5 + ((k * 7 + i) % 11), data_inicio: null, data_fim: null }))));
  let nk = 0;
  const cardsG = pastosG.flatMap((p) => {
    const i = Number(p.fazenda_id.slice(2)); const k = Number(p.id.split('-p')[1]);
    const out = [{ id: `kg${++nk}`, fazenda_id: p.fazenda_id, pasto_id: p.id, ano_mes: '2026-10', status: i === 3 ? 'rascunho' : 'fechado' }];
    if (i === 3) out.push({ id: `kg${++nk}`, fazenda_id: p.fazenda_id, pasto_id: p.id, ano_mes: '2026-09', status: 'fechado' });
    if (i === 1 || (i === 0 && k % 3 === 0) || (i === 2 && k % 2 === 0)) out.push({ id: `kg${++nk}`, fazenda_id: p.fazenda_id, pasto_id: p.id, ano_mes: '2026-11', status: i === 1 ? 'fechado' : 'rascunho' });
    return out;
  });
  const resumoG = montarResumoGlobal({ fazendas: fz, pastos: pastosG, cards: cardsG, ano: 2026, mes: 11 });
  const cabG = new Map(resumoG.linhas.filter(l => l.ultimo).map((l, i) => [l.fazendaId, 1240 + i * 2317]));
  montar(<div className="flex h-full min-h-0 flex-col"><FechamentoGlobalResumo resumo={resumoG} cabecas={cabG} lendo={false} lendoCabecas={false}
    erro={null} anoFiltro="2026" setAnoFiltro={() => {}} anosDisp={['2026', '2025']} mesFiltro={11} setMesFiltro={() => {}} onAbrirFazenda={() => {}} /></div>);
} else if (tela === 'chuvas-lancar') {
  /* CHUVAS-LANCAR-01 — Produção › Chuvas › lançar (a planilha do ano de UMA fazenda), banco SINTÉTICO: 2026 (jan → out, dias de chuva
     espalhados; o pior caso de largura, 93,0 mm) e 2024–2025 (as linhas do histórico). `&global=1` = o Global (a escolha da estação). */
  const FZ_CH = { id: 'fch', nome: 'Faz. Exemplo Chuva', codigo: 'EXC', cliente_id: 'cli', tem_pecuaria: true };
  const global = q.get('global') === '1';
  g.__clienteBancada = { clienteAtual: { id: 'cli', nome: 'Cliente Exemplo' }, clientes: [{ id: 'cli', nome: 'Cliente Exemplo' }], isAdmin: true, loading: false };
  g.__fazendaBancada = { fazendas: [FZ_CH], fazendasComPecuaria: [FZ_CH], loading: false, setFazendaAtual: () => {},
    fazendaAtual: global ? { id: '__global__', nome: 'Global', owner_id: '' } : FZ_CH, isGlobal: global, fazendaId: global ? '__global__' : FZ_CH.id };
  const CHUVAS_SINT: Record<string, unknown>[] = [];
  let nCh = 0;
  for (const ano of [2024, 2025, 2026]) for (let m = 1; m <= (ano === 2026 ? 10 : 12); m++) {
    const chuvoso = m <= 3 || m >= 10;
    for (let d = 1; d <= 28; d += chuvoso ? 3 : 9) {
      nCh++;
      const mm = Math.round(((nCh * 37) % 230) / 10 * (chuvoso ? 2.5 : 0.6) * 10) / 10;
      if (mm <= 0) continue;
      CHUVAS_SINT.push({ id: `ch${nCh}`, fazenda_id: FZ_CH.id, cliente_id: 'cli', data: `${ano}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        milimetros: ano === 2026 && m === 1 && d === 1 ? 93 : mm, observacao: null });
    }
  }
  g.__bancoBancada = { from: (t: string) => (t === 'chuvas' ? CHUVAS_SINT : []), rpc: () => null };
  montar(<div className="flex h-full min-h-0 flex-col"><ChuvasTab mode="operacional" /></div>);
} else if (tela === 'chuvas-analise') {
  /* CHUVAS-ANALISE-01 F1 — Produção › Chuvas (análise), banco SINTÉTICO de 4 fazendas: SCL/BVT com histórico (2023–2025), RNVX (o
     código mais largo) desde 2025 e NOVA só em 2026 (sem histórico). `&global=1` = Todas as fazendas; `&faz=<id>` = Uma fazenda. */
  const FZS = [
    { id: 'f1', nome: 'Faz. Santa Clara do Norte', codigo: 'SCL', cliente_id: 'cli', tem_pecuaria: true, desde: 2023 },
    { id: 'f2', nome: 'Faz. Boa Vista', codigo: 'BVT', cliente_id: 'cli', tem_pecuaria: true, desde: 2023 },
    { id: 'f3', nome: 'Faz. Retiro Novo', codigo: 'RNVX', cliente_id: 'cli', tem_pecuaria: true, desde: 2025 },
    { id: 'f4', nome: 'Faz. Nova Aquisição', codigo: 'NOVA', cliente_id: 'cli', tem_pecuaria: true, desde: 2026 },
  ];
  const global = q.get('global') === '1';
  const faz = FZS.find(f => f.id === q.get('faz')) ?? FZS[0];
  g.__clienteBancada = { clienteAtual: { id: 'cli', nome: 'Cliente Exemplo' }, clientes: [{ id: 'cli', nome: 'Cliente Exemplo' }], isAdmin: true, loading: false };
  g.__fazendaBancada = { fazendas: FZS, fazendasComPecuaria: FZS, loading: false, setFazendaAtual: () => {},
    fazendaAtual: global ? { id: '__global__', nome: 'Global', owner_id: '' } : faz, isGlobal: global, fazendaId: global ? '__global__' : faz.id };
  const CH: Record<string, unknown>[] = [];
  let n = 0;
  for (const f of FZS) for (let ano = f.desde; ano <= 2026; ano++) for (let m = 1; m <= (ano === 2026 ? 10 : 12); m++) {
    /* perfil do cerrado mês a mês (Chat 12/11 17:30: com só "chuvoso × seco" a média despencava em abr e saltava em out) */
    const fator = [1, 0.9, 0.8, 0.45, 0.2, 0.06, 0.05, 0.1, 0.3, 0.55, 0.85, 1][m - 1];
    for (let d = 2; d <= 28; d += fator >= 0.5 ? 3 : fator >= 0.2 ? 5 : 11) {
      n++;
      const mm = Math.round(((n * 37 + f.id.charCodeAt(1) * 13) % 230) / 10 * 2.6 * Math.max(fator, 0.25) * 10) / 10;
      if (mm <= 0) continue;
      CH.push({ id: `ca${n}`, fazenda_id: f.id, cliente_id: 'cli', data: `${ano}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, milimetros: mm, observacao: null });
    }
  }
  g.__bancoBancada = {
    from: (t: string, e: any) => (t === 'chuvas' ? CH.filter(c => (e?.in?.fazenda_id ? e.in.fazenda_id.includes(c.fazenda_id) : e?.eq?.fazenda_id ? c.fazenda_id === e.eq.fazenda_id : true)) : []),
    rpc: () => null,
  };
  montar(<div className="h-full overflow-auto"><ChuvasTab mode="analitico" onLancar={() => {}} /></div>);
} else if (tela === 'barra-pecuaria') {
  /* PEC-ABAS-01 — a barra do topo das telas da Pecuária com as abas (o `Segmentado` do shell) e a volta ("‹ Voltar", reservado):
     `&aba=<secao>` marca a aba; `&de=<secao>` = veio de outra aba (a volta aparece). */
  const de = q.get('de');
  const opcoes = opcoesDoAtalho(() => true);
  const escolhida = opcoes.find((o) => o.valor === (q.get('aba') ?? 'lancamentos-zoot')) ?? opcoes[0];
  const aba = escolhida.valor;
  montar(<div className="h-full">
    <BarraSecao area="Produção" secao={escolhida.rotulo} reservarVoltar
      voltar={de ? { rotulo: 'Voltar', onVoltar: () => {} } : undefined}
      atalho={<Segmentado altura={22} valor={aba} onEscolher={() => {}} opcoes={opcoes} className="bg-card" />} />
  </div>);
} else if (tela === 'periodo') {
  /* UI-PERIODO-01 — o componente único de período (mock ui-validar/periodo.html, aprovado 04/11 09:33) numa barra de tela, com o
     "hoje" fixo (04/11/2026) e as safras SINTÉTICAS do cadastro (pecuária jul–jun, lavoura set–ago: a data vem do cadastro).
     `&modo=datas|mes|ano`, `&ativ=pec|duas`, `&abrir=1` abre o popup; `&cpr=1` = os 3 botões da CPR + "Escolher datas".
     PERIODO-MESES-ANOS-01: `&fin=1` = o do Financeiro (compacto, com o "Todos"); as safras da pecuária vão de 22/23 a 26/27. */
  const modo = q.get('modo') === 'mes' ? 'mes' : q.get('modo') === 'ano' ? 'ano' : 'datas';
  const atividades: ('pecuaria' | 'agricultura')[] = q.get('ativ') === 'duas' ? ['pecuaria', 'agricultura'] : q.get('ativ') === 'nenhuma' ? [] : ['pecuaria'];
  g.__clienteBancada = { clienteAtual: { id: 'cli', nome: 'Cliente Exemplo' }, clientes: [{ id: 'cli', nome: 'Cliente Exemplo' }], isAdmin: true, loading: false };
  const SAFRAS_SINT = [
    { id: 'p27', codigo: '26/27-Pec', escopo_negocio: 'pecuaria', data_inicio: '2026-07-01', data_fim: '2027-06-30', cliente_id: 'cli', ativa: true },
    { id: 'p26', codigo: '25/26-Pec', escopo_negocio: 'pecuaria', data_inicio: '2025-07-01', data_fim: '2026-06-30', cliente_id: 'cli', ativa: true },
    { id: 'p25', codigo: '24/25-Pec', escopo_negocio: 'pecuaria', data_inicio: '2024-07-01', data_fim: '2025-06-30', cliente_id: 'cli', ativa: true },
    { id: 'p24', codigo: '23/24-Pec', escopo_negocio: 'pecuaria', data_inicio: '2023-07-01', data_fim: '2024-06-30', cliente_id: 'cli', ativa: true },
    { id: 'p23', codigo: '22/23-Pec', escopo_negocio: 'pecuaria', data_inicio: '2022-07-01', data_fim: '2023-06-30', cliente_id: 'cli', ativa: true },
    { id: 'l27', codigo: '26/27-Lav', escopo_negocio: 'agricultura', data_inicio: '2026-09-01', data_fim: '2027-08-31', cliente_id: 'cli', ativa: true },
    { id: 'l26', codigo: '25/26-Lav', escopo_negocio: 'agricultura', data_inicio: '2025-09-01', data_fim: '2026-08-31', cliente_id: 'cli', ativa: true },
  ];
  /* HOTFIX 02/12 (Gabriel 14:16, Vera): `&safras=pec` = só a pecuária tem safra (a Vera: UM atalho de safra numa fileira de 8);
     `&safras=longo` = códigos longos (cliente multiatividade). A régua do calendário roda com o cadastro de rótulo mais longo. */
  const modoSafras = q.get('safras');
  const safrasDaCena = modoSafras === 'pec' ? SAFRAS_SINT.filter((x) => x.escopo_negocio === 'pecuaria')
    : modoSafras === 'longo' ? SAFRAS_SINT.map((x) => ({ ...x, codigo: `${x.codigo}-Corte e Cria Integrada` })) : SAFRAS_SINT;
  g.__bancoBancada = { from: (t: string) => (t === 'financeiro_safras' ? safrasDaCena : []), rpc: () => null };
  function BarraComPeriodo() {
    const [valor, setValor] = React.useState<Intervalo | null>(q.get('cpr') === '1' ? null : { de: '2026-10-01', ate: '2026-10-31' });
    const [semPeriodo, setSemPeriodo] = React.useState(false);
    return (
      <div className="p-3">
        <div className="flex h-[34px] items-center gap-1.5 rounded-md border border-[#D9DEE5] bg-white px-2.5" data-testid="barra-periodo">
          <span className="text-[11px] text-muted-foreground">Período</span>
          {q.get('cpr') === '1' && <Segmentado valor="atual" onEscolher={() => {}} altura={24}
            opcoes={[{ valor: 'anterior', rotulo: 'Mês anterior' }, { valor: 'atual', rotulo: 'Mês atual' }, { valor: 'futuro', rotulo: 'Mês futuro' }]} />}
          <SeletorDePeriodo hoje="2026-11-04" valor={valor} onChange={setValor} modo={modo} atividades={atividades} anoMaisAntigo={2020}
            rotuloVazio="Escolher datas"
            /* DRE-LAYOUT-04 — o calendário compacto do DRE (`&dre=1`): por mês, sem mês solto e sem "Redefinir" (o DRE não passa `padrao`) */
            {...(q.get('dre') === '1' ? { compacto: true, porMes: true, atalhosOcultos: ['este-mes', 'proximo-mes', 'mes-passado'] }
              : q.get('fin') === '1' ? { compacto: true, todos: { ativo: semPeriodo, aoEscolher: () => { setSemPeriodo(true); setValor(null); } } }
              : { padrao: { de: '2026-10-01', ate: '2026-10-31' } })} />
        </div>
      </div>
    );
  }
  montar(<BarraComPeriodo />);
  if (q.get('abrir') === '1') setTimeout(() => document.querySelector<HTMLElement>('[data-testid="seletor-de-periodo"]')?.click(), 300);
} else if (tela === 'painel-periodo') {
  /* UI-PERIODO-01 — Financeiro › Painel por período (a faixa de filtros), banco SINTÉTICO: duas contas e as safras do cadastro; sem lançamento */
  g.__clienteBancada = { clienteAtual: { id: 'cli', nome: 'Cliente Exemplo' }, clientes: [{ id: 'cli', nome: 'Cliente Exemplo' }], isAdmin: true, loading: false };
  g.__fazendaBancada = { fazendas: [], fazendaAtual: { id: '__global__', nome: 'Global', owner_id: '' }, isGlobal: true, fazendaId: '__global__', setFazendaAtual: () => {}, loading: false };
  const CONTAS_PP = [{ id: 'c1', nome_conta: 'Conta Corrente Principal', nome_exibicao: 'Conta Corrente Principal', ativa: true, cliente_id: 'cli' },
    { id: 'c2', nome_conta: 'Aplicação Automática', nome_exibicao: 'Aplicação Automática', ativa: true, cliente_id: 'cli' }];
  const SAFRAS_PP = [{ id: 'p27', nome: '26/27-Pec', codigo: '26/27-Pec', escopo_negocio: 'pecuaria', data_inicio: '2026-07-01', data_fim: '2027-06-30', ativa: true, cliente_id: 'cli' },
    { id: 'l27', nome: '26/27-Lav', codigo: '26/27-Lav', escopo_negocio: 'agricultura', data_inicio: '2026-07-01', data_fim: '2027-06-30', ativa: true, cliente_id: 'cli' },
    ...SAFRAS_DA_BANCADA.filter((x) => x.id.endsWith('26'))];
  g.__bancoBancada = { from: (t: string) => (t === 'financeiro_contas_bancarias' ? CONTAS_PP : t === 'financeiro_safras' ? SAFRAS_PP : []), rpc: () => null };
  montar(<div className="h-full overflow-auto p-3"><PainelPeriodoTab /></div>);
  if (q.get('abrir') === '1') setTimeout(() => document.querySelector<HTMLElement>('[data-testid="painel-periodo"]')?.click(), 600);
} else if (tela === 'acessos') {
  /* ACESSOS-PERFIL-01 — a lista (nome e e-mail pela fonte unica), o "Novo acesso" e o "Editar acesso" (`&v=editar`). SINTETICO. */
  const MEMBROS = [
    { id: 'm1', user_id: 'u-fin', perfil: 'financeiro', ativo: true }, { id: 'm2', user_id: 'u-adm', perfil: 'admin_agroinblue', ativo: true },
    { id: 'm3', user_id: 'u1', perfil: 'gestor_cliente', ativo: true }, { id: 'm4', user_id: 'u-longo', perfil: 'gestor_cliente', ativo: true },
    { id: 'm5', user_id: 'u-sem', perfil: 'campo', ativo: true }];
  const NOMES = [
    { user_id: 'u-fin', nome: 'Fulana Financeira Exemplo', email: 'financeiro@fazendaexemplo.com.br', situacao: 'membro ativo' },
    { user_id: 'u-adm', nome: 'Administrador Exemplo', email: 'admin@exemplo.com', situacao: 'consultor' },
    { user_id: 'u1', nome: 'Eu Mesmo da Bancada', email: 'bancada@exemplo.com', situacao: 'membro ativo' },
    { user_id: 'u-longo', nome: 'Maria Aparecida dos Santos Pereira de Albuquerque Exemplo', email: 'maria.aparecida.santos.pereira.albuquerque@agropecuariaexemplo.com.br', situacao: 'membro ativo' },
    { user_id: 'u-sem', nome: 'usuário removido (0e422659)', email: null, situacao: 'removido' }];
  g.__bancoBancada = { from: (t: string) => t === 'cliente_membros' ? MEMBROS : t === 'fazenda_membros' ? [{ user_id: 'u-fin', fazenda_id: 'f1' }, { user_id: 'u-longo', fazenda_id: 'f1' }] : [],
    rpc: (fn: string) => fn === 'fn_nomes_dos_autores' ? NOMES : null };
  montar(<AcessosTab />);
  if (v === 'editar') setTimeout(() => (document.querySelectorAll('[data-testid="editar-membro"]')[1] as HTMLElement | undefined)?.click(), 300);
} else if (tela === 'oc') {
  /* UI-SEM-CORTE-02 — os tres modais da OC, aba a aba (`&v=venda|abate|compra&aba=`), com dados SINTETICOS (`dados/oc.ts`); o mes
     da operacao FECHADO no P1 (a faixa "Reabrir mês" no rodape). */
  const aba = q.get('aba') ?? '';
  const fechado = q.get('p1') !== 'aberto';
  /* OC-CC-BOTAO-BUSCAR-DESLOCA-01 — `&cc=1`: a OC em CONTA CORRENTE (o `oc_conta_corrente` responde o envelope sintetico, com o
     principal ja' programado ate' o valor da operacao: o motivo e os dois botoes na faixa das sub-abas, como no print de 14h36). */
  const comCC = q.get('cc') === '1';
  g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'get_status_pilares_fechamento'
    ? { p1_mapa_pastos: { status: fechado ? 'oficial' : 'aberto' }, p2_valor_rebanho: { status: 'aberto' } }
    : comCC && fn === 'oc_conta_corrente' ? OC.envelopeContaCorrente(q.get('coberto') !== '0') : null };
  const p: any = v === 'abate' ? OC.propsAbate(aba) : v === 'compra' ? OC.propsCompra(aba) : OC.propsVenda(aba);
  if (v === 'compra' && fechado) p.mesFechadoMsg = OC.MES_FECHADO;
  /* OC-DOC-VENDA-01 — `&docs=1`: a aba Documentos com documentos (abate x venda) e a nota repetida */
  if (q.get('docs') === '1') p.documentosApi = { ...p.documentosApi, documentos: OC.documentosDaOC(v), notaRepetida: OC.notaRepetidaLonga,
    lotes: [{ loteId: 'l1', ordem: 1, categoria: 'bois', qtd: 75 }, { loteId: 'l2', ordem: 2, categoria: 'bois', qtd: 75 }] };
  /* o MESMO DialogContent do `LancamentosTab` (o shell manda na propria altura) */
  montar(<Dialog open><DialogContent className="max-w-5xl max-h-none p-0 gap-0 overflow-hidden [&>button.absolute]:hidden">
    {v === 'abate' ? <AbateModalShell {...p} /> : v === 'compra' ? <CompraModalShell {...p} /> : <VendaModalShell {...p} />}
  </DialogContent></Dialog>);
} else if (tela === 'pendencias') {
  /* UI-SEM-CORTE-02 — o ⚑ do cliente aberto (modal de altura fixa), a Nova pendência e o Resumo dos clientes. */
  const fonte: any = OC.fontePendencias();
  const Abre = () => { React.useEffect(() => { (document.querySelector('[data-testid="aviso-pendencias-botao"]') as HTMLElement | null)?.click(); }, []); return null; };
  if (v === 'nova') montar(<NovaPendenciaDialog open onOpenChange={() => {}} clientes={[{ id: 'cli', nome: 'Cliente Bancada' }]} clienteFixo="cli" criar={async () => null} />);
  else if (v === 'resumo') montar(<ResumoClientesPainel fonte={fonte} />);
  else montar(<div className="bg-primary p-2"><AvisoPendenciasCliente cliente={{ id: 'cli', nome: 'Cliente Bancada' }} onVerNoResumo={() => {}} fonte={fonte} /><Abre /></div>);
} else if (tela === 'oc-cc') {
  /* OC-RECEB-PARCIAL-01 — a conta corrente da venda com o recebimento parcial DIVIDIDO (Receb. 1/2 conciliado + 2/2 programado,
     a faixa "Falta receber …, já programado.") e o "Buscar recebimento no Financeiro" com os dois grupos (`&v=buscar`, nome longo).
     Dados SINTETICOS na forma do `oc_conta_corrente`. */
  const cc = lerContaCorrente(OC.envelopeContaCorrente());
  /* OC-CORRECOES-01 C3 — as tres datas, favorecido, conta bancaria; do comprador tambem os que a regra exclui (apagados, com o motivo) */
  const comum = { subcentro: 'Venda de Desmama Fêmeas', semContaBancaria: false, conciliado: false };
  const itens = [
    { ...comum, lancamentoId: 'm1', data: '2026-09-20', competencia: '2026-09-03', vencimento: '2026-09-20', pagamento: '2026-09-20', valor: 50000,
      descricao: 'Pix do comprador Exemplo da Silva', favorecido: 'Exemplo da Silva Agropecuária Ltda', contaBancaria: 'Banco do Brasil',
      mesmoFavorecido: true, status: 'realizado', motivoExcluido: null },
    { ...comum, lancamentoId: 'x1', data: '2026-09-30', competencia: '2026-09-03', vencimento: '2026-09-30', pagamento: null, valor: 215000,
      descricao: 'Venda 118 Vacas - 1/3', favorecido: 'Exemplo da Silva Agropecuária Ltda', contaBancaria: 'Banco do Brasil',
      mesmoFavorecido: true, status: 'programado', motivoExcluido: 'já está nesta operação (1/1)' },
    { ...comum, lancamentoId: 'x2', data: '2026-10-30', competencia: '2026-09-03', vencimento: '2026-10-30', pagamento: null, valor: 1375000.55,
      descricao: 'Venda 118 Vacas - 2/3', favorecido: 'Exemplo da Silva Agropecuária Ltda', contaBancaria: 'Cooperativa de Crédito Sicredi Exemplo',
      mesmoFavorecido: true, status: 'programado', motivoExcluido: 'ligado a outra operação comercial' },
    { ...comum, lancamentoId: 'o1', data: '2026-09-10', competencia: '2026-09-10', vencimento: '2026-09-10', pagamento: '2026-09-10', valor: 5000,
      descricao: 'Pix recebido de terceiro com um nome muito comprido que nao cabe na coluna', favorecido: 'Terceiro Exemplo',
      contaBancaria: 'Banco do Brasil', mesmoFavorecido: false, status: 'realizado', motivoExcluido: null },
    /* OC-BUSCAR-RECEBIMENTO-01 — os ANTIGOS do caso real (2021, fora da janela da OC): só aparecem com "procurar em todo o histórico" */
    { ...comum, lancamentoId: 'h1', data: '2021-04-24', competencia: '2021-04-24', vencimento: '2021-04-24', pagamento: '2021-04-24', valor: 180000,
      descricao: 'Abate 060 Vacas · Recebimento do frigorífico com a descrição longa de sempre', favorecido: 'Exemplo da Silva Agropecuária Ltda',
      contaBancaria: 'Cooperativa de Crédito Sicredi Exemplo', mesmoFavorecido: true, status: 'conciliado', conciliado: true, motivoExcluido: null },
    { ...comum, lancamentoId: 'h2', data: '2021-05-20', competencia: '2021-05-20', vencimento: '2021-05-20', pagamento: '2021-05-20', valor: 1375000.55,
      descricao: 'Abate 027 Vacas · Recebimento', favorecido: 'Exemplo da Silva Agropecuária Ltda', contaBancaria: 'Banco do Brasil',
      mesmoFavorecido: true, status: 'realizado', motivoExcluido: null },
  ];
  const nada = async () => null;
  const api: any = { contaCorrente: cc, loading: false, erro: null, ocupado: false, recarregar: async () => {}, sincronizarEntregas: nada,
    listarVinculaveis: async () => ({ erro: null, itens }), vincularRecebimento: nada, explicarSaldo: nada, desfazerExplicacao: nada,
    simularExplicacao: async () => ({ previa: null, erro: null }), lerRolCancelamento: async () => ({ rol: null, erro: null }),
    listarLotes: async () => [], listarContas: async () => [] };
  const Abre = () => { React.useEffect(() => { if (v === 'buscar') setTimeout(() => (Array.from(document.querySelectorAll('button'))
    .find(b => b.textContent === '+ Buscar recebimento no Financeiro') as HTMLElement | undefined)?.click(), 50); }, []); return null; };
  /* no "Buscar" a pagina atras do dialogo fica escondida: o X do dialogo sobre o texto da pagina e' sobreposicao da bancada, nao da tela */
  montar(<div className="bg-background p-2" style={v === 'buscar' ? { visibility: 'hidden' } : undefined}>
    <AbaContaCorrenteOC api={api} somenteLeitura={false} /><Abre /></div>);
} else if (tela === 'oc-dialogo') {
  /* OC-DESFAZER-PREVISTO-01b — os tres estados do mock (460x344): bloqueio por realizado/conciliado, agendado com confirmacao e
     o Atualizar com a data proposta ja passada. Dados SINTETICOS; o banco e' o simulado do proprio dialogo (rpc/api). */
  const LANC = '2448e772-1111-4222-8333-944444444444';
  const OP = '1645ba75-0000-4000-8000-000000000000';
  const IDENT = 'Abate 036 N · novilhas · 36 cab';
  const ROL = ['estornar o título de R$ 213.645,23 (venc. 16/10/2026)', 'cancelar a programação', 'cancelar o compromisso'];
  const retorno = (agendados: unknown[]) => ({ ok: true, simulado: true, estorno_id: 'e1', compromisso_id: 'c1', titulos_estornados: [],
    agendados, programacoes_canceladas: 1, operacao_id: OP, operacao_versao: 19 });
  if (v === 'atualizar') {
    const api = {
      simulando: false, reprogramando: false,
      simular: async () => ({ ok: true, valorAntigo: 228400, valorNovo: 213645.23, vencimentoProposto: '2026-10-15', agendados: [], bloqueios: [],
        rol: [{ tipo: 'parcela', descricao: 'Cancela a parcela 1/1 de R$ 228.400,00 (prevista).', id: 'p1' },
          { tipo: 'compromisso', descricao: 'O compromisso passa de R$ 228.400,00 para R$ 213.645,23.', id: 'c1' },
          { tipo: 'parcela_nova', descricao: 'Nova parcela única de R$ 213.645,23 com vencimento em 15/10/2026.', id: null }] }),
      reprogramar: async () => null,
    } as any;
    montar(<DialogoAtualizarCompromisso api={api} loteId="l1" rotulo="Novilhas · 36 cab" versao={18} identidade={IDENT} operacaoId={OP}
      tipoOperacao="abate" onFechar={() => {}} onAtualizado={() => {}} />);
  } else {
    const rpc = async () => v === 'bloqueio'
      ? { data: null, error: { code: 'P0001', message: 'O lançamento de R$ 213.150,75 de 13/07/2026 já foi pago ou conciliado. Desfaça o pagamento no lançamento antes.',
          details: LANC, hint: JSON.stringify({ lancamento_id: LANC, data: '2026-07-13', valor: 213150.75, status: 'realizado', sinal: '1', conciliado: true, sequencia: 1, total: 1 }) } }
      : { data: retorno(v === 'agendado' ? [{ lancamento_id: LANC, sequencia: 1, total: 1, valor: 213645.23, data: '2026-10-16', sinal: '1' }] : []), error: null };
    montar(<DialogoDesfazerCompromisso operacaoId={OP} compromissoId="c1" versao={19} identidade={IDENT} rol={ROL} tipoOperacao="abate"
      onFechar={() => {}} onDesfeito={() => {}} onAbrirLancamento={() => {}} rpc={rpc as any} />);
  }
} else if (tela === 'estacao' && (v === 'nota' || v === 'notadif' || v === 'notaja')) {
  /* CONC-CRIAR-COM-NOTA-01 — o "Criar lançamento" da estação com a NF (o XML SINTÉTICO de sempre: nº 12.345, R$ 16.238,00, emitida em
     30/09/2026), que o roteiro solta no "Ler a NF" do Documentos (`globalThis.__nfBancada`). `nota`: o extrato do mesmo valor (preenche e cria
     pela RPC); `notadif`: o extrato de R$ 16.000,00 (cria com o da nota e abre o Casar com a diferença); `notaja`: a nota já lançada, realizada
     e sem vínculo (o Casar com ela levada, o nº da NF na linha). Tudo SINTÉTICO. */
  const valor = v === 'notadif' ? -16000 : -16238;
  g.__nfBancada = montarNFe({ duplicatas: null });
  const FORN = { id: 'agro', nome: 'Agropecuaria Exemplo Ltda', nome_fantasia: 'Casa do Campo', cpf_cnpj: '11.222.333/0001-81', fazenda_id: null, ativo: true };
  g.__fornecedoresBancada = [FORN];
  /* a última classificação do fornecedor (a sugestão da nota) e o plano dela */
  const ULTIMA = { id: 'lanc-criado', plano_conta_id: 'pl-nut', subcentro: 'Nutrição Engorda', macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação',
    escopo_negocio: 'pecuaria', data_competencia: '2026-08-14', favorecido_id: 'agro', tipo_operacao: '2-Saídas', cancelado: false };
  const JA = { id: 'lanc-ja', vencimento: '2026-11-10', pagamento: '2026-11-10', competencia: '2026-09-30', descricao: 'Compra de insumos sintéticos da nota',
    valor_cent: 1623800, status: 'realizado', conciliado: false, numero_documento: '000012345', fornecedor_id: 'agro', fornecedor_nome: FORN.nome,
    fornecedor_por: 'cnpj', parcelas: [{ n: 1, dif_cent: 0, dif_dias: 0 }], por: ['numero'], conta_bancaria_id: 'bb', cancelado: false };
  g.__bancoBancada = {
    from: (t: string) => t === 'financeiro_contas_bancarias' ? [{ id: 'bb', nome_conta: 'Banco Exemplo', fazenda_id: 'f1', tipo_conta: 'conta_corrente', ativa: true }]
      : t === 'financeiro_fornecedores' ? [FORN] : t === 'financeiro_lancamentos_v2' ? [ULTIMA]
      : t === 'financeiro_plano_contas' ? [{ id: 'pl-nut', cliente_id: 'cli', tipo_operacao: '2-Saídas', macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição',
        centro_custo: 'Suplementação', subcentro: 'Nutrição Engorda', escopo_negocio: 'pecuaria', ativo: true, ordem_exibicao: 1 }] : [],
    rpc: (fn: string) => fn === 'fn_nota_ja_lancada' ? (v === 'notaja' ? [JA] : [])
      : fn === 'fn_criar_lancamento_de_extrato' ? { ok: true, lancamento_id: 'novo', cbi_id: 'cbi' }
      : fn === 'fn_espelho_casar' ? (v === 'notadif' ? { ok: false, motivo: 'soma_nao_bate', no_extrato: valor, soma: -16238, diferenca: -16238 - valor }
        : { ok: true, no_extrato: valor, soma: valor })
      : fn === 'fin_documento_registrar' ? { documento_id: 'doc-1' }
      : fn === 'fin_documento_editar' ? { documento_id: 'doc-1' }
      : fn === 'fn_candidatos_conciliacao' || fn === 'fn_conciliacao_historico_buscar' ? [] : null,
  };
  montar(<EstacaoConciliar contaBancariaId="bb" aoFechar={() => {}} aoMudar={() => {}}
    movimento={{ id: 'ext-1', data_movimento: '2026-10-05', descricao: 'COMPRA DEBITO AGROPECUARIA EXEMPLO', documento: null, valor,
      valorConciliado: 0, valorAberto: valor, situacao: 'nao_conciliado', lancamentoId: null, vinculos: 0,
      lancamentoDescricao: null, lancamentoFavorecido: null }} />);
} else if (tela === 'estacao') {
  /* P153 — a estação "Conciliar movimento do extrato" (do Palco do mês) com o "Procurar no histórico": sem candidato (o caso que abriu
     a frente), SINTÉTICO. `&v=semnome`: o banco não trouxe o nome (Bradesco "PIX ENVIADO" — D1: o campo vazio e a frase). */
  g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_conciliacao_historico_buscar' ? HISTORICO_ACHADOS
    : fn === 'fn_candidatos_conciliacao' ? [] : null };
  montar(<EstacaoConciliar contaBancariaId="bb" aoFechar={() => {}} aoMudar={() => {}}
    movimento={{ id: 'ext-1', data_movimento: '2031-10-05', descricao: v === 'semnome' ? 'PIX ENVIADO'
      : 'PAGAMENTO DE BOLETO - FORNECEDOR SINTÉTICO COM O NOME BEM COMPRIDO DE EXEMPLO AGROPECUÁRIA LTDA', documento: null, valor: -99999999.99,
      valorConciliado: 0, valorAberto: -99999999.99, situacao: 'nao_conciliado', lancamentoId: null, vinculos: 0,
      lancamentoDescricao: null, lancamentoFavorecido: null }} />);
} else if (tela === 'sugestoes-casar') {
  /* P159c — "Sugestões para casar" (mock `mock-sugestoes-casar-v1.html`), SINTÉTICO no pior caso: o nome da conta comprido no título, o
     histórico do banco com a moldura ("Pagamento de Boleto - NOME"), o valor no teto, a sugestão de 1, a soma de 3 com as filhas, a de
     valor diferente e a vencida de mês anterior, com textos maiores que as colunas. `&v=vazio`: nenhuma sugestão. */
  const NOME_F = 'Fornecedor Sintético com o Nome Bem Comprido de Exemplo Agropecuária Ltda';
  const cs = (id: string, venc: string, valor: number, o: Partial<CandidatoSugestao> = {}): CandidatoSugestao => ({ lancamento_id: id, valor_assinado: valor,
    data_vencimento: venc, competencia: venc.slice(0, 8) + '01', descricao: 'Bainha para Inseminação Artificial · Bovinos e Novilhas do Lote Sintético 2/3',
    fornecedor: NOME_F, favorecido_id: 'f1', status_transacao: 'programado', ja_conciliado: false, ...o });
  const SUGS: Sugestao[] = v === 'vazio' ? [] : [
    { tipo: 'mesmo_valor_nome', motivo: 'mesmo valor · nome', diasDiff: 4, vencido: false, valorDiferente: false,
      lancamentos: [cs('u1', '2031-10-09', -99999999.99)] },
    { tipo: 'soma', motivo: 'soma de 3 · fornecedores diferentes', diasDiff: 26, vencido: true, valorDiferente: false,
      lancamentos: [cs('s1', '2031-09-12', -33333333.33, { status_transacao: 'previsto' }), cs('s2', '2031-10-01', -33333333.33, { fornecedor: 'Outro Fornecedor Sintético' }),
        cs('s3', '2031-10-15', -33333333.33, { status_transacao: 'agendado' })] },
    { tipo: 'nome_valor', motivo: 'nome · valor diferente · vencido set', diasDiff: 23, vencido: true, valorDiferente: true,
      lancamentos: [cs('n1', '2031-09-12', -12345678.9)] },
  ];
  if (v === 'rural' || v === 'ruralmuitas') {
    /* CONC-SUGESTOES-TABELA-01 — o caso do Gabriel (04/11 06:36), SINTÉTICO: BB 16/10/2026, "PAGAMENTO DE BOLETO - FORNECEDOR RURAL", −1.265,22.
       As sugestões (o mesmo fornecedor com valor diferente; a soma de 2) e o histórico (em aberto e pago), com o pagamento, a fazenda e a NF
       de cada um lidos pelos ids (`lerComplementoDasLinhas`). Nomes e números inventados. */
    const FR = 'Fornecedor Rural Sintético Ltda';
    const c = (id: string, venc: string, valor: number, o: Partial<CandidatoSugestao> = {}): CandidatoSugestao => ({ lancamento_id: id, valor_assinado: valor,
      data_vencimento: venc, competencia: '2026-10-01', descricao: 'Sal mineral proteinado para recria e engorda — lote de outubro', fornecedor: FR,
      favorecido_id: 'fr', status_transacao: 'programado', ja_conciliado: false, ...o });
    const SUGS_R: Sugestao[] = [
      { tipo: 'mesmo_fornecedor', motivo: 'mesmo fornecedor · valor difere: programado 1.300,00', diasDiff: 1, vencido: false, valorDiferente: true,
        lancamentos: [c('r1', '2026-10-15', -1300)] },
      { tipo: 'soma', motivo: 'soma de 2 · 4 dias', diasDiff: 4, vencido: false, valorDiferente: false,
        lancamentos: [c('r2', '2026-10-12', -632.61, { descricao: 'Sal mineral 1/2' }), c('r3', '2026-10-20', -632.61, { descricao: 'Sal mineral 2/2', status_transacao: 'previsto' })] },
      /* `ruralmuitas` (AJUSTE 07:55): 14 sugestões a mais, com textos maiores que as colunas — a lista rola só DENTRO dela */
      ...(v === 'ruralmuitas' ? Array.from({ length: 14 }, (_, i): Sugestao => ({ tipo: 'nome_valor', motivo: `nome · valor diferente · candidato sintético ${i + 1}`,
        diasDiff: i, vencido: false, valorDiferente: true,
        lancamentos: [c(`m${i}`, `2026-10-${String(1 + i).padStart(2, '0')}`, -(1000 + i * 37.5), {
          descricao: `Lançamento sintético de nome bem comprido para medir o corte da coluna de descrição ${i + 1}`,
          fornecedor: `Fornecedor Sintético de Nome Bem Comprido Agropecuária e Comércio ${i + 1} Ltda` })] })) : []),
    ];
    const COMPL = [
      { id: 'r1', data_pagamento: null, fazenda_id: 'fz1', tipo_documento: 'Nota Fiscal', numero_documento: '000.123.456' },
      { id: 'r2', data_pagamento: null, fazenda_id: 'fz1', tipo_documento: 'Nota Fiscal', numero_documento: '000.123.457' },
      { id: 'r3', data_pagamento: null, fazenda_id: 'fz1', tipo_documento: null, numero_documento: null },
      { id: 'h1', data_pagamento: null, fazenda_id: 'fz1', tipo_documento: 'Nota Fiscal', numero_documento: '000.123.458' },
      { id: 'h2', data_pagamento: '2026-09-16', fazenda_id: 'fz1', tipo_documento: 'Nota Fiscal', numero_documento: '000.120.001' },
    ];
    const lin = (o: Record<string, unknown>) => ({ lancamento_id: 'x', data_pagamento: null, data_vencimento: '2026-10-18', data_competencia: '2026-10-01',
      status_transacao: 'programado', conciliado: false, banco: null, descricao: 'Sal mineral proteinado', fornecedor_id: 'fr', fornecedor: FR,
      plano_conta_id: 'p1', centro: 'Nutrição', subcentro: 'Suplementação', fazenda_id: 'fz1', fazenda: 'Fazenda Exemplo Retiro', fazenda_codigo: 'RET',
      conta_bancaria_id: 'bb', conta: 'Banco do Brasil', valor: -1265.22, onde: ['fornecedor'], ...o });
    const HIST_R = { total: v === 'ruralmuitas' ? 16 : 2, resumo: null, achados: [
      ...(v === 'ruralmuitas' ? Array.from({ length: 14 }, (_, i) => lin({ lancamento_id: `hm${i}`, data_vencimento: `2026-09-${String(1 + i).padStart(2, '0')}`,
        descricao: `Histórico sintético de nome comprido para medir o corte ${i + 1}`, valor: -(900 + i * 41.3),
        ...(i % 3 === 0 ? { status_transacao: 'realizado', data_pagamento: `2026-09-${String(2 + i).padStart(2, '0')}`, conciliado: true } : {}) })) : []),
      lin({ lancamento_id: 'h1' }),
      lin({ lancamento_id: 'h2', status_transacao: 'realizado', data_pagamento: '2026-09-16', data_vencimento: '2026-09-15', data_competencia: '2026-09-01',
        valor: -1240.5, conciliado: true, banco: 'PAGAMENTO DE BOLETO - FORNECEDOR RURAL' }),
    ] };
    const EXT_R = { data: '2026-10-16', historico: 'PAGAMENTO DE BOLETO - FORNECEDOR RURAL', valor: -1265.22 };
    g.__bancoBancada = { from: (t: string) => (t === 'financeiro_lancamentos_v2' ? COMPL : t === 'fazendas' ? [{ id: 'fz1', nome: 'Fazenda Exemplo Retiro', codigo: 'RET' }] : []),
      rpc: (fn: string) => fn === 'fn_conciliacao_historico_buscar' ? HIST_R : null };
    montar(<SugestoesCasarModal open onClose={() => {}} onCasar={() => {}} onCasarSelecionados={() => {}} sugestoes={SUGS_R} clienteId="cli"
      onCriarIgual={() => {}} onCasarDoHistorico={() => {}} contaBancariaId="bb" nomeConta="Banco do Brasil" extrato={EXT_R} />);
  } else if (v === 'edson') {
    /* CONC-CRIAR-COM-NOTA-02 E1 (homologação 09:48), SINTÉTICO no formato do caso Edson: PIX MECANICA LIDER −6.000,00; as 5 NFs em aberto em 2
       cadastros IRMÃOS ("…ME" e "…-ME"), o histórico apontando o 1º; outro fornecedor misturado. As sugestões pelo MOTOR de verdade. */
    const ce = (id: string, forn: string, fav: string, valor: number, venc: string, desc: string): CandidatoSugestao => ({ lancamento_id: id, valor_assinado: valor,
      data_vencimento: venc, competencia: '2031-10-06', descricao: desc, fornecedor: forn, favorecido_id: fav, status_transacao: 'programado', ja_conciliado: false });
    const ME = 'Oficina Exemplo Dias ME'; const ME2 = 'Oficina Exemplo Dias-ME';
    const CANDS = [ce('e288', ME, 'f-me', -1403.35, '2031-10-06', 'Rolamento diant. int. S10/Kombi/Ranger 2.3'), ce('e289', ME, 'f-me', -330, '2031-10-06', 'Bomba alimentadora'),
      ce('e402', ME2, 'f-me2', -2900, '2031-10-10', 'Serviço máquinas'), ce('e404', ME2, 'f-me2', -5250, '2031-10-10', 'Serviço de manutenção BH145 bomba injetora'),
      ce('e405', ME2, 'f-me2', -980, '2031-10-10', 'Serviço máquinas'), ce('seg', 'Seguradora Exemplo Companhia de Seguros', 'f-seg', -270, '2031-10-08', 'Seguro vida - grupo 5/12')];
    const EXT_E = { data: '2031-10-08', historico: 'PIX - ENVIADO - 08/10 15:21 MECANICA LIDER', valor: -6000 };
    const COMPL_E = [['e288', '000.000.288'], ['e289', '000.000.289'], ['e402', '000.000.402'], ['e404', '000.000.404'], ['e405', '000.000.405']]
      .map(([id, nf]) => ({ id, data_pagamento: null, fazenda_id: 'fz1', tipo_documento: 'Nota Fiscal', numero_documento: nf }));
    g.__bancoBancada = { from: (t: string) => (t === 'financeiro_lancamentos_v2' ? COMPL_E : t === 'fazendas' ? [{ id: 'fz1', nome: 'Fazenda Exemplo Retiro', codigo: 'RET' }] : []),
      rpc: () => null };
    montar(<SugestoesCasarModal open onClose={() => {}} onCasar={() => {}} sugestoes={sugerirCasamentos(EXT_E, CANDS, { fornecedorDoHistorico: 'f-me', maximo: 20 })} clienteId="cli"
      onCriarIgual={() => {}} onCasarDoHistorico={() => {}} contaBancariaId="bb" nomeConta="Banco do Brasil" extrato={EXT_E} />);
  } else if (v === 'trsantana' || v === 'prudentao' || v === 'matao') {
    /* CONC-SUGESTOES-V2 (mock aprovado 25/11) — os 3 casos do Gabriel, SINTÉTICOS (nomes e CNPJ inventados, com dígito certo):
       trsantana = Pix −2.002,61 com a EXATA (valor + CNPJ, vencimento ESTIMADO) e 1 possível de OUTRO banco; prudentao = boleto −1.775,13 com 2
       possíveis do mesmo CNPJ (valor diferente) e 1 nota sem lançamento; matao = boleto −6.300,00, o fornecedor achado pelo CNPJ e nada em aberto. */
    const CNPJ = '11222333000181';
    const casoV2 = {
      trsantana: { ext: { data: '2026-11-23', historico: `PAGAMENTO PIX ${CNPJ} Z R SINTETICA PECAS LTDA`, valor: -2002.61 }, forn: 'ZR Sintética Peças Ltda' },
      prudentao: { ext: { data: '2026-11-23', historico: `LIQUIDACAO BOLETO ${CNPJ} AUTO POSTO SINTETICO LTDA`, valor: -1775.13 }, forn: 'Auto Posto Sintético Ltda' },
      matao: { ext: { data: '2026-11-10', historico: `LIQUIDACAO BOLETO SICREDI ${CNPJ} TRANSPORTADORA SINTETICA LTDA`, valor: -6300 }, forn: 'Transportadora Sintética Ltda' },
    }[v];
    const mc = (id: string, o: Record<string, unknown>) => ({ id, descricao: 'Anel 44,04×51,1×3,53 2224 · 13 itens', favorecido: casoV2.forn, numero_documento: '9779',
      data_referencia: '2026-12-10', valor: '2002.61', status: 'programado', ja_conciliado: '0.00', saldo: '2002.61', delta_valor: '0.00', delta_dias: 17,
      score: 70, pre_marcado: false, ambiguo: false, indisponivel: false, motivo_indisponivel: null, transferencia_id: null, contraparte_nome: null,
      competencia: '2026-11-18', vencimento: '2026-12-10', pagamento: null, vencido: false, dias_atraso: null, conta_bancaria_id: 'sic', conta_nome: 'Sicredi Lavoura',
      outra_conta: false, documento_casa: 'cnpj', exata: false, origem: 'lancamento', ...o });
    const MOTOR = v === 'trsantana' ? [mc('ex1', { exata: true }),
        mc('ob1', { descricao: 'Reparo Máquinas 4/4', favorecido: 'Outro Fornecedor Sintético Equipamentos Agrícolas Ltda', valor: '1199.05', saldo: '1199.05',
          delta_valor: '803.56', documento_casa: null, outra_conta: true, conta_bancaria_id: 'bb', conta_nome: 'Banco do Brasil', vencimento: '2026-11-30', numero_documento: '8658' })]
      : v === 'prudentao' ? [mc('p1', { descricao: 'Gasolina comum · 52,3 L', valor: '1820.40', saldo: '1820.40', delta_valor: '-45.27', numero_documento: '112973' }),
        mc('p2', { descricao: 'Diesel S10 · 280 L', valor: '1690.00', saldo: '1690.00', delta_valor: '85.13', documento_casa: 'raiz', numero_documento: '112980' }),
        mc('n1', { origem: 'nota', descricao: 'NF 113001', valor: '1775.13', saldo: '1775.13', delta_valor: '0.00', status: 'nota', vencimento: null, data_referencia: '2026-11-20',
          exata: true, numero_documento: '113001' })]
      : [];
    const DECL = [{ lancamento_id: 'ex1', declarado: null }, { lancamento_id: 'ob1', declarado: 'boleto' }, { lancamento_id: 'p1', declarado: null }, { lancamento_id: 'p2', declarado: 'nota' }];
    const lv = (o: Record<string, unknown>) => ({ lancamento_id: 'x', data_pagamento: null, data_vencimento: '2026-12-10', data_competencia: '2026-11-18',
      status_transacao: 'programado', conciliado: false, banco: null, descricao: 'Anel 44,04×51,1×3,53 2224 · 13 itens', fornecedor_id: 'f1', fornecedor: casoV2.forn,
      plano_conta_id: 'p1', centro: 'Manutenção', subcentro: 'Manutenção Máquinas Agrícolas', fazenda_id: 'fz1', fazenda: 'Fazenda Exemplo Retiro', fazenda_codigo: 'RET',
      conta_bancaria_id: 'sic', conta: 'Sicredi Lavoura', valor: casoV2.ext.valor, onde: ['fornecedor'], ...o });
    const HIST_V2 = { total: 4, resumo: { fornecedor_id: 'f1', fornecedor: casoV2.forn, vezes: 3, desde: '2026-03-19' }, achados: [
      ...(v === 'matao' ? [] : [lv({ lancamento_id: 'ex1' })]),
      lv({ lancamento_id: 'h2', status_transacao: 'conciliado', data_pagamento: '2026-10-05', data_vencimento: '2026-10-05', data_competencia: '2026-10-01', descricao: 'Manutenção Máquinas', valor: -952.2, conciliado: true }),
      lv({ lancamento_id: 'h3', status_transacao: 'conciliado', data_pagamento: '2026-09-10', data_vencimento: '2026-09-10', data_competencia: '2026-09-10', descricao: 'Manutenção Máquinas', valor: -1194.7, conciliado: true }),
      lv({ lancamento_id: 'h4', status_transacao: 'conciliado', data_pagamento: '2026-06-10', data_vencimento: '2026-06-10', data_competencia: '2026-06-10', descricao: 'Reparo Máquinas', valor: -1604.6, conciliado: true, conta_bancaria_id: 'bb', conta: 'Banco do Brasil' }),
    ] };
    g.__bancoBancada = { from: () => [],
      rpc: (fn: string) => fn === 'fn_conciliacao_historico_buscar' ? HIST_V2 : fn === 'fn_candidatos_conciliacao' ? MOTOR : fn === 'fn_vencimentos_declarados' ? DECL : null };
    montar(<SugestoesCasarModal open onClose={() => {}} onCasar={() => {}} onCasarSelecionados={() => {}} sugestoes={[]} clienteId="cli" extratoId="e1"
      onCasarDoMotor={() => {}} onCriarIgual={() => {}} onCasarDoHistorico={() => {}} contaBancariaId="sic" nomeConta="Sicredi Lavoura" extrato={casoV2.ext} />);
  } else if (v === 'limpas') {
    /* CASAR-SUGESTOES-LIMPAS-01 (Chat 30/11 17:18) — o caso do print do Gabriel, SINTÉTICO: BB 03/11/2026, débito −3.484,38 com o nome de uma
       pessoa. Possíveis: a folha (out) e o 13º 1ª parc. da MESMA pessoa (a combinação marcada no topo), os de outra pessoa; recolhidos: 3 parcelas
       de financiamento de 2027–2028 (valor longe) e, à parte, uma CPR e uma mensalidade de OUTRO banco. Nomes e números inventados. */
    const EXT_L = { data: '2026-11-03', historico: 'PIX ENVIADO FULANO SINTETICO PERES', valor: -3484.38 };
    const PF = 'Fulano Sintetico Peres'; const PB = 'Beltrana Sintetica de Oliveira Lima';
    const cl = (id: string, venc: string, comp: string, valor: number, forn: string, desc: string, st = 'programado'): CandidatoSugestao => ({ lancamento_id: id,
      valor_assinado: valor, data_vencimento: venc, competencia: comp, descricao: desc, fornecedor: forn, favorecido_id: forn === PF ? 'pf' : 'pb',
      status_transacao: st, ja_conciliado: false });
    const SUGS_L: Sugestao[] = [
      { tipo: 'mesmo_fornecedor', motivo: 'mesmo fornecedor · valor difere: previsto 1.560,00', diasDiff: 1, vencido: false, valorDiferente: true,
        lancamentos: [cl('l1', '2026-11-02', '2026-10-01', -1560, PF, 'Folha Pagamento', 'previsto')] },
      { tipo: 'nome_valor', motivo: 'nome · valor diferente', diasDiff: 2, vencido: false, valorDiferente: true,
        lancamentos: [cl('l2', '2026-11-05', '2026-10-01', -518, PB, 'Folha Pagamento', 'previsto')] },
      { tipo: 'nome_valor', motivo: 'nome · valor diferente', diasDiff: 27, vencido: false, valorDiferente: true,
        lancamentos: [cl('l3', '2026-11-30', '2026-11-01', -270.17, PF, '13º Salário 1ª Parcela 2026')] },
      { tipo: 'nome_valor', motivo: 'nome · valor diferente', diasDiff: 27, vencido: false, valorDiferente: true,
        lancamentos: [cl('l4', '2026-11-30', '2026-11-01', -462.71, PB, '13º Salário 1ª Parcela 2026')] },
    ];
    const ml = (id: string, o: Record<string, unknown>) => ({ id, descricao: 'Parcela sintética', favorecido: 'Banco Sintético S.A.', numero_documento: null,
      data_referencia: '2026-11-03', valor: '0', status: 'programado', ja_conciliado: '0.00', saldo: '0', delta_valor: '0', delta_dias: 0, score: 40,
      pre_marcado: false, ambiguo: false, indisponivel: false, motivo_indisponivel: null, transferencia_id: null, contraparte_nome: null, competencia: null,
      vencimento: null, pagamento: null, vencido: false, dias_atraso: null, conta_bancaria_id: 'bb', conta_nome: 'Banco do Brasil', outra_conta: false,
      documento_casa: null, exata: false, origem: 'lancamento', parcela_id: null, parcela_rotulo: null, dias_uteis: null, ...o });
    const parc = (pid: string, rot: string, venc: string, valor: string, o: Record<string, unknown> = {}) =>
      ml(`${pid}-a`, { descricao: rot, parcela_id: pid, parcela_rotulo: rot, vencimento: venc, valor, saldo: valor, ...o });
    const MOTOR_L = [
      parc('fa', 'Pronaf sintético · 4/10 · venc. 01/03', '2027-03-01', '39069.68'),
      parc('fb', 'Vagão sintético · 3/6 · venc. 15/08', '2027-08-15', '51572.57'),
      parc('fc', 'Pronaf sintético · 5/10 · venc. 01/03', '2028-03-01', '37526.34'),
      parc('fd', 'CPR sintética · 1/1 · venc. 05/02', '2027-02-05', '3250.00', { favorecido: 'Outro Banco Sintético S.A.', outra_conta: true,
        conta_bancaria_id: 'it', conta_nome: 'Itaú Sintético' }),
      ml('ms', { descricao: 'Mensalidade escolar', favorecido: 'Colégio Sintético Ltda', vencimento: '2026-11-03', valor: '3826.03', saldo: '3826.03',
        outra_conta: true, conta_bancaria_id: 'sic', conta_nome: 'Sicredi Sintético', status: 'previsto' }),
    ];
    g.__bancoBancada = { from: () => [],
      rpc: (fn: string) => fn === 'fn_candidatos_conciliacao' ? MOTOR_L : fn === 'fn_vencimentos_declarados' ? [] : fn === 'fn_conciliacao_historico_buscar'
        ? { total: 0, resumo: null, achados: [] } : null };
    montar(<SugestoesCasarModal open onClose={() => {}} onCasar={() => {}} onCasarSelecionados={() => {}} sugestoes={SUGS_L} clienteId="cli" extratoId="e1"
      onCasarDoMotor={() => {}} onCriarIgual={() => {}} onCasarDoHistorico={() => {}} contaBancariaId="bb" nomeConta="Banco do Brasil" extrato={EXT_L} />);
  } else if (v === 'guariroba') {
    /* P153b — O CASO que abriu a frente, SINTÉTICO: BB 07/10, "PAGAMENTO FATURA DE ÁGUA - AGUAS GUARIROBA SA", −142,72; a sugestão nova
       ("mesmo fornecedor · valor difere: previsto 500,00", calculada pelo motor de verdade) e o histórico com os quatro casos: em aberto
       da mesma conta (Casar), em aberto de outra conta (Casar e trocar conta), pago (Criar igual) e conciliado de outra conta (o selo). */
    const AGUA: CandidatoSugestao = { lancamento_id: 'agua', valor_assinado: -500, data_vencimento: '2031-10-09', competencia: '2031-10-01',
      descricao: 'Agua e Esgoto - Escritorio', fornecedor: 'Aguas Guariroba SA', favorecido_id: 'gua', status_transacao: 'previsto', ja_conciliado: false };
    const EXT = { data: '2031-10-07', historico: 'PAGAMENTO FATURA DE ÁGUA - AGUAS GUARIROBA SA', valor: -142.72 };
    const lin = (o: Record<string, unknown>) => ({ lancamento_id: 'x', data_pagamento: null, data_vencimento: '2031-10-09', data_competencia: '2031-10-01',
      status_transacao: 'previsto', conciliado: false, banco: null, descricao: 'Agua e Esgoto - Escritorio', fornecedor_id: 'gua',
      fornecedor: 'Aguas Guariroba SA', plano_conta_id: 'p1', centro: 'Administração', subcentro: 'Água e Esgoto', fazenda_id: 'fz1',
      fazenda: 'Administrativo', fazenda_codigo: 'ADM', conta_bancaria_id: 'bb', conta: 'Banco do Brasil', valor: -500, onde: ['fornecedor'], ...o });
    const HIST = { total: 4, resumo: null, achados: [
      lin({ lancamento_id: 'g1' }),
      lin({ lancamento_id: 'g2', data_vencimento: '2031-10-10', conta_bancaria_id: 'itau', conta: 'Itaú Personalité', descricao: 'Agua e Esgoto - Sede' }),
      lin({ lancamento_id: 'g3', status_transacao: 'realizado', data_pagamento: '2031-09-08', data_vencimento: '2031-09-09', data_competencia: '2031-09-01',
        valor: -136.53, conciliado: true, banco: 'PAGAMENTO FATURA DE ÁGUA - AGUAS GUARIROBA SA' }),
      lin({ lancamento_id: 'g4', status_transacao: 'realizado', data_pagamento: '2031-08-08', data_vencimento: '2031-08-09', data_competencia: '2031-08-01',
        conta_bancaria_id: 'itau', conta: 'Itaú Personalité', valor: -98.1, conciliado: true }),
    ] };
    g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_conciliacao_historico_buscar' ? HIST : null };
    montar(<SugestoesCasarModal open onClose={() => {}} onCasar={() => {}} sugestoes={sugerirCasamentos(EXT, [AGUA])} clienteId="cli"
      onCriarIgual={() => {}} onCasarDoHistorico={() => {}} contaBancariaId="bb" nomeConta="Banco do Brasil" extrato={EXT} />);
  } else {
  g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_conciliacao_historico_buscar' ? HISTORICO_ACHADOS : null };
  montar(<SugestoesCasarModal open onClose={() => {}} onCasar={() => {}} sugestoes={SUGS} clienteId="cli" onCriarIgual={() => {}}
    onCasarDoHistorico={() => {}} contaBancariaId="bb"
    nomeConta="Banco Exemplo com o Nome Comprido · Conta Movimento Agrícola 0000-0 / 00000-0 Sintética"
    extrato={{ data: '2031-10-05', historico: `PAGAMENTO DE BOLETO - ${NOME_F.toUpperCase()}`, valor: -99999999.99 }} />);
  }
} else if (tela === 'casar-1x1') {
  /* UI-SEM-CORTE-02 — o Casar com o banco 1:1 (o rendimento de R$ 0,01 da Vera, sintetico): o banco simulado diz que nao fecha. */
  if (v === 'pos') {
    /* FIN-POS-FIXADO-01b — a parcela 2 de um contrato pós-fixado (sintética): principal + juros estimado levados, o dono diz o juro real. */
    g.__bancoBancada = {
      from: (t: string) => t === 'financiamento_parcelas' ? [{ id: 'p2', lancamento_id: 'yp' }] : [],
      rpc: (fn: string) => fn === 'fn_juros_estimados_do_cliente' ? [{ lancamento_id: 'yj', financiamento_id: 'f', parcela_id: 'p2' }]
        : fn === 'fn_financiamento_parcela_pos_pagar' ? { ok: true, simulado: true, no_extrato: -99999999.99, soma: -99999999.99,
          parcela: { id: 'p2', numero: 2, principal_id: 'yp', juros_id: 'yj', principal: 88888888.88, juros_estimado: 9999999.99, encargos: 0, juro_real: 11111111.11 } }
        : null };
    montar(<CasarComBancoModal open onClose={() => {}} contaBancariaId="bb" nomeConta="Banco Exemplo Personalité" clienteId="cli"
      extrato={{ extrato_id: 'x1', data: '2027-08-15', historico: 'DEBITO PARCELA CREDITO RURAL · CONTRATO SINTETICO 0.000.000 · PARCELA 2/5', valor: -99999999.99 }}
      iniciais={[{ lancamento_id: 'yp', descricao: 'Amortização 2/5 · 0.000.000 · Custeio Pecuário Sintético', fornecedor: 'Banco Exemplo', valor_assinado: -88888888.88, data_vencimento: '2027-08-15', status_transacao: 'programado' },
        { lancamento_id: 'yj', descricao: 'Juros 2/5 · 0.000.000 · Custeio Pecuário Sintético', fornecedor: 'Banco Exemplo', valor_assinado: -9999999.99, data_vencimento: '2027-08-15', status_transacao: 'programado' }]}
      onConciliado={() => {}} />);
  } else if (v === 'outranota') {
    /* CONC-CASAR-1X1-TABELA-01 (FILA 19/11 07:26) — sintético no formato do caso Luiz Gustavo: NF 585 de 1.404,00 num PIX de 3.404,16; o banco
       simulado devolve a pergunta da NF com os 3 gestos do "a mais" (115570); a leitura dos levados traz Faz./Ativ./Plano */
    g.__bancoBancada = {
      from: (t: string) => t === 'financeiro_lancamentos_v2' ? [{ id: 'g585', data_pagamento: null, fazenda_id: 'fz', tipo_documento: 'nf', numero_documento: '000000585',
          subcentro: 'Manutenção de Máquinas e Implementos Agrícolas', escopo_negocio: 'pecuaria' }]
        : t === 'fazendas' ? [{ id: 'fz', nome: 'Fazenda Exemplo Sintética', codigo: 'FEX' }] : [],
      rpc: (fn: string) => fn === 'fn_espelho_casar' ? { ok: true, simulado: true, no_extrato: -3404.16, soma: -3404.16,
        pergunta_nf: { lancamento_id: 'g585', sentido: 'a_mais', opcoes: ['juros', 'taxa', 'outra_nota'], diferenca: 2000.16,
          frase: 'A NF nº 585 vale R$ 1.404,00 e o banco pagou R$ 3.404,16: o valor da NF não muda. Diga o que é a diferença de R$ 2.000,16: juros/multa, outra despesa sem nota (taxa) ou outra nota do fornecedor que falta lançar.' } } : null };
    montar(<CasarComBancoModal open onClose={() => {}} contaBancariaId="bb" nomeConta="Banco do Brasil" clienteId="cli"
      extrato={{ extrato_id: 'x1', data: '2031-10-20', historico: 'PIX - ENVIADO - 20/10 09:12 OFICINA EXEMPLO PECAS E SERVICOS SINTETICOS', valor: -3404.16 }}
      iniciais={[{ lancamento_id: 'g585', descricao: 'Válvula admissão / CG 150 Metal Leve, válvula escape, juntas e retentores · 9 itens',
        fornecedor: 'Oficina Exemplo Peças e Serviços Sintéticos Ltda', valor_assinado: -1404, data_vencimento: '2031-10-20', status_transacao: 'programado',
        numero_documento: '000000585', usarValorDoBanco: true }]}
      onConciliado={() => {}} />);
  } else if (v === 'edson') {
    /* CONC-CRIAR-COM-NOTA-02 E2 (homologação 09:48) — o Casar com as 5 NFs (sintético no formato do caso Edson): a TABELA, uma linha por NF */
    g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_espelho_casar' ? { ok: false, motivo: 'soma_nao_bate', no_extrato: -6000, soma: -10863.35, diferenca: -4863.35 } : null };
    const le = (id: string, forn: string, valor: number, venc: string, desc: string, nf: string) => ({ lancamento_id: id, descricao: desc, fornecedor: forn,
      valor_assinado: valor, data_vencimento: venc, status_transacao: 'programado', numero_documento: nf });
    montar(<CasarComBancoModal open onClose={() => {}} contaBancariaId="bb" nomeConta="Banco do Brasil"
      extrato={{ extrato_id: 'x1', data: '2031-10-08', historico: 'PIX - ENVIADO - 08/10 15:21 MECANICA LIDER', valor: -6000 }}
      iniciais={[le('e404', 'Oficina Exemplo Dias-ME', -5250, '2031-10-10', 'Serviço de manutenção BH145 bomba injetora', '000000404'),
        le('e402', 'Oficina Exemplo Dias-ME', -2900, '2031-10-10', 'Serviço máquinas', '000000402'),
        le('e288', 'Oficina Exemplo Dias ME', -1403.35, '2031-10-06', 'Rolamento diant. int. S10/Kombi/Ranger 2.3', '000000288'),
        le('e405', 'Oficina Exemplo Dias-ME', -980, '2031-10-10', 'Serviço máquinas', '000000405'),
        le('e289', 'Oficina Exemplo Dias ME', -330, '2031-10-06', 'Bomba alimentadora', '000000289')]}
      onConciliado={() => {}} />);
  } else if (v === 'trsantana') {
    /* CONC-SUGESTOES-V2 C (mock aprovado 25/11) — o casar da exata do caso T R Santana, SINTÉTICO: Pix −2.002,61 em 23/11; o lançamento vence
       em 10/12 mas o vencimento é ESTIMADO (nada o declara: "~", Δ dias neutro, a linha ⓘ diz que não conta como pago antes) */
    g.__bancoBancada = { from: (t: string) => t === 'financeiro_lancamentos_v2' ? [{ id: 'ex1', data_pagamento: null, fazenda_id: 'fz', tipo_documento: 'nf', numero_documento: '9779',
        subcentro: 'Manutenção Máquinas Agrícolas', escopo_negocio: 'agricultura' }] : t === 'fazendas' ? [{ id: 'fz', nome: 'Fazenda Exemplo Retiro', codigo: 'RET' }] : [],
      rpc: (fn: string) => fn === 'fn_espelho_casar' ? { ok: true, simulado: true, no_extrato: -2002.61, soma: -2002.61 }
        : fn === 'fn_vencimentos_declarados' ? [{ lancamento_id: 'ex1', declarado: null }] : null };
    montar(<CasarComBancoModal open onClose={() => {}} contaBancariaId="sic" nomeConta="Sicredi Lavoura" clienteId="cli"
      extrato={{ extrato_id: 'x1', data: '2026-11-23', historico: 'PAGAMENTO PIX 11222333000181 Z R SINTETICA PECAS LTDA', valor: -2002.61 }}
      iniciais={[{ lancamento_id: 'ex1', descricao: 'Anel 44,04×51,1×3,53 2224 · 13 itens', fornecedor: 'ZR Sintética Peças Ltda', valor_assinado: -2002.61,
        data_vencimento: '2026-12-10', status_transacao: 'programado', numero_documento: '9779' }]}
      onConciliado={() => {}} />);
  } else if (v === 'antecipado') {
    /* CONC-CRIAR-COM-NOTA-02 D-h — pago no banco 28 dias ANTES do vencimento, com NF (sintético, valores no teto, nomes longos) */
    g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_espelho_casar' ? { ok: true, simulado: true, no_extrato: -99999999.99, soma: -99999999.99 } : null };
    montar(<CasarComBancoModal open onClose={() => {}} contaBancariaId="bb" nomeConta="Banco Exemplo Personalité"
      extrato={{ extrato_id: 'x1', data: '2026-10-13', historico: 'PIX AGENDAMENTO 10/10 · FERRAGENS EXEMPLO PARAFUSOS E FERRAMENTAS SINTETICAS LTDA', valor: -99999999.99 }}
      iniciais={[{ lancamento_id: 'ya', descricao: 'Chave ajustável sintética 15", parafusos, brocas · 6 itens', fornecedor: 'Ferragens Exemplo Parafusos e Ferramentas Sintéticas Ltda',
        valor_assinado: -99999999.99, data_vencimento: '2026-11-10', status_transacao: 'programado', numero_documento: '000077066' }]}
      onConciliado={() => {}} />);
  } else if (v === 'trocar') {
    /* P153b (D3) — "Casar e trocar a conta": o em aberto de outra conta levado do histórico, com a confirmação curta (valores no teto) */
    g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_espelho_casar' ? { ok: true, simulado: true, no_extrato: -99999999.99, soma: -99999999.99,
      trocas_conta: [{ lancamento_id: 'yt', de_id: 'itau', de: 'Banco Exemplo Itaú Personalité · Conta Movimento Sintética', para_id: 'bb', para: 'Banco Exemplo Personalité' }] } : null };
    montar(<CasarComBancoModal open onClose={() => {}} contaBancariaId="bb" nomeConta="Banco Exemplo Personalité"
      extrato={{ extrato_id: 'x1', data: '2031-10-07', historico: 'PAGAMENTO FATURA DE ÁGUA - AGUAS GUARIROBA SA · CONTA SINTÉTICA DO ESCRITÓRIO', valor: -99999999.99 }}
      iniciais={[{ lancamento_id: 'yt', descricao: 'Agua e Esgoto - Escritorio da Sede Administrativa', fornecedor: 'Aguas Guariroba SA', valor_assinado: -88888888.88,
        usarValorDoBanco: true, data_vencimento: '2031-10-09', status_transacao: 'previsto',
        trocarConta: { de: 'Banco Exemplo Itaú Personalité · Conta Movimento Sintética', para: 'Banco Exemplo Personalité' } }]}
      onConciliado={() => {}} />);
  } else if (v === 'certo') {
    /* CONC-VALOR-CERTO-ACEITA-01 — valor certo com extrato maior: a pergunta do banco no rodapé e o "Ligar com o valor do extrato" (valores no teto). */
    g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_espelho_casar' ? { ok: true, simulado: true, no_extrato: -99999999.99, soma: -99999999.99,
      pergunta: { lancamento_id: 'yc', valor_extrato: 99999999.99, valor_previsto: 88888888.88,
        frase: 'Este mês veio R$ 99.999.999,99 (previsto R$ 88.888.888,88). Ligar com o valor do extrato?' } } : null };
    montar(<CasarComBancoModal open onClose={() => {}} contaBancariaId="bb" nomeConta="Banco Exemplo Personalité"
      extrato={{ extrato_id: 'x1', data: '2027-08-15', historico: 'PAGAMENTO BOLETO · ALUGUEL SINTETICO DA SEDE · IMOBILIARIA EXEMPLO LTDA', valor: -99999999.99 }}
      iniciais={[{ lancamento_id: 'yc', descricao: 'Aluguel da sede · agosto', fornecedor: 'Imobiliária Exemplo', valor_assinado: -99999999.99, data_vencimento: '2027-08-15', status_transacao: 'programado' }]}
      onConciliado={() => {}} />);
  } else {
  g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_espelho_casar' ? { ok: false, motivo: 'soma_nao_bate', no_extrato: 0.01, soma: 0, diferenca: -0.01 } : null };
  montar(<CasarComBancoModal open onClose={() => {}} contaBancariaId="bb" nomeConta="Banco Exemplo Personalité"
    extrato={{ extrato_id: 'x1', data: '2025-06-30', historico: 'REND PAGO APLIC AUT MAIS · RENDIMENTO SINTETICO DA APLICACAO AUTOMATICA', valor: 0.01 }}
    iniciais={v === 'levado' ? [{ lancamento_id: 'y1', descricao: 'Rendimento de aplicação · junho', fornecedor: 'Banco Exemplo', valor_assinado: 0.01, data_vencimento: '2025-06-30', status_transacao: 'programado' }] : []}
    onConciliado={() => {}} />);
  }
} else if (tela === 'criar-transferencia') {
  /* P139 — "Criar transferência" pela linha do extrato (e o lote). SINTETICO, valores no teto e historicos longos. A resposta da porta
     (`fn_transferencia_do_extrato` com p_simular) no formato do banco: v=espelho (um, escolhido), v=empate (dois a 1 dia), v=gemea (o aviso
     com "Criar mesmo assim"/"Ignorar como duplicada"), v=existente (casar com a ja' lancada), v=lote (o lote com 6 linhas). */
  const CONTAS_T = [
    { id: 'cc', nome_conta: 'Conta Movimento', nome_exibicao: 'Banco Exemplo Cooperativo de Crédito Rural · Conta Movimento', banco: 'Exemplo', agencia: null, numero_conta: null, tipo_conta: 'cc' },
    { id: 'inv', nome_conta: 'Invest', nome_exibicao: 'Banco Exemplo · Investimento Fácil Automático', banco: 'Exemplo', agencia: null, numero_conta: null, tipo_conta: 'inv' },
    { id: 'cb', nome_conta: 'Outra', nome_exibicao: 'Outro Banco Sintético · Conta Corrente PJ', banco: 'Outro', agencia: null, numero_conta: null, tipo_conta: 'cc' },
  ];
  const HIST = 'RESG AUTOMATICO INVESTIMENTO FACIL · APLICACAO SINTETICA DE EXEMPLO · CONTRATO 0000000';
  const esp = (id: string, data: string, dist: number) => ({ id, data, descricao: 'APLICACAO AUTOMATICA INVEST FACIL · MOVIMENTO SINTETICO DE EXEMPLO', valor: '-99999999.99', distancia: dist });
  const base = { ok: true, simulado: true, acao: 'criar', extrato_id: 'e1', valor: '99999999.99', data: '2027-08-15', origem: 'inv', destino: 'cc',
    espelhos: [esp('m1', '2027-08-17', 2)], espelho_id: 'm1', gemeas: [], existente: null };
  const sim = v === 'empate' ? { ...base, espelho_id: null, espelhos: [esp('m1', '2027-08-14', 1), esp('m2', '2027-08-16', 1)] }
    : v === 'gemea' ? { ...base, gemeas: [{ id: 'g1', descricao: 'Resg/vencto Cdb · historico da outra importacao', data: '2027-08-15', valor: '99999999.99' }] }
    : v === 'existente' ? { ...base, acao: 'casar_existente', espelhos: [], espelho_id: null,
      existente: { id: 'l4', descricao: 'Transferência entre contas · lançada antes, sem vínculo', data: '2027-08-15', meia_ponta: true } }
    : base;
  g.__bancoBancada = {
    from: (t: string) => t === 'financeiro_contas_bancarias' ? CONTAS_T : [],
    rpc: (fn: string, a: any) => fn === 'fn_transferencia_do_extrato' ? sim
      : fn === 'fn_transferencias_do_extrato_lote' ? { ok: true, simulado: true, transferencias: a.p_itens.length, espelhos: 3,
        itens: a.p_itens.map((it: any, i: number) => ({ ...base, extrato_id: it.extrato_id, acao: it.outra_conta ? (i === 4 ? 'casar_existente' : 'criar') : 'escolher_conta',
          espelho_id: i % 2 === 0 ? 'm1' : null, gemeas: i === 3 ? sim.gemeas.length ? sim.gemeas : [{ id: 'g1', descricao: 'x', data: '2027-08-15' }] : [],
          existente: i === 4 ? { id: 'l4', descricao: 'lançada', data: '2027-08-15', meia_ponta: false } : null })) }
      : null,
  };
  const MOV = { extrato_id: 'e1', data: '2027-08-15', historico: HIST, valor: 99999999.99, conta_id: 'cc' };
  const SUG: SugestaoDeTransferencia = { extratoId: 'e1', contaSugerida: 'inv', contaNome: 'Banco Exemplo · Investimento Fácil Automático', motivo: 'aplicacao_automatica', candidatas: 1 };
  if (v === 'lote') {
    const movs = Array.from({ length: 6 }, (_, i) => ({ extrato_id: `e${i + 1}`, data: `2027-08-${String(10 + i).padStart(2, '0')}`, historico: `${HIST} · ${i + 1}`,
      valor: i % 2 ? -99999999.99 : 99999999.99, conta_id: 'cc' }));
    montar(<CriarTransferenciasLoteDialog aberto clienteId="cli" movimentos={movs}
      sugestoes={new Map([['e1', SUG], ['e2', { ...SUG, extratoId: 'e2', contaSugerida: 'cb' }], ['e4', { ...SUG, extratoId: 'e4' }], ['e5', { ...SUG, extratoId: 'e5', contaSugerida: 'cb' }]])}
      onFechar={() => {}} onGravado={() => {}} />);
  } else {
    montar(<CriarTransferenciaDialog aberto clienteId="cli" movimento={MOV} sugestao={SUG} onFechar={() => {}} onGravado={() => {}} onIgnorarDuplicada={() => {}} />);
  }
} else if (tela === 'fora-da-vigencia') {
  /* P154 — a prévia dos previstos FORA da vigência (a regra encurtada ou cancelada), com dado SINTÉTICO no pior caso: 12 previstos (um
     com o "valor do mês"), os que não se mexem (programado, conciliado, mês fechado), valores no teto. `&v=cancelar` (o cancelar da lista),
     `&v=vazia` (nada a cancelar), `&v=carregando`, `&v=erro` (a recusa do banco no rodapé). */
  const mes = (k: number) => { const d = new Date(2031, 8 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; };
  const venc = (k: number) => { const d = new Date(2031, 9 + k, 5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-05`; };
  const cancela = Array.from({ length: 12 }, (_, k) => ({ id: `c${k}`, competencia: mes(k), vencimento: venc(k), valor: '99999999.99',
    status: 'previsto', valor_do_mes: k === 3 }));
  const naoMexe = [
    { id: 'n1', competencia: mes(-1), vencimento: venc(-1), valor: '99999999.99', status: 'programado', valor_do_mes: false, motivo: 'programado: só à mão' },
    { id: 'n2', competencia: mes(-2), vencimento: venc(-2), valor: '99999999.99', status: 'conciliado', valor_do_mes: false, motivo: 'conciliado: só à mão' },
    { id: 'n3', competencia: mes(12), vencimento: venc(12), valor: '99999999.99', status: 'previsto', valor_do_mes: false, motivo: 'mês fechado' },
  ];
  const vazia = v === 'vazia';
  const resposta = { ok: true, simulado: true, modo: v === 'cancelar' || vazia ? 'cancelada' : 'encurtada', corte: v === 'cancelar' || vazia ? '2031-09' : null,
    qtde: vazia ? 0 : 12, soma: vazia ? '0' : '1199999999.88', regra_cancelada: false, cancela: vazia ? [] : cancela, nao_mexe: vazia ? [] : naoMexe };
  montar(<ForaDaVigenciaDialog modo={v === 'cancelar' || vazia ? 'cancelar' : 'encurtada'}
    descricao="Folha de Pagamento · Colaborador Sintético com o Nome Bem Comprido de Exemplo · Fazenda Exemplo"
    previa={v === 'carregando' ? null : lerForaDaVigencia(resposta)} carregando={v === 'carregando'}
    erro={v === 'erro' ? 'Os lançamentos mudaram durante a gravação (11 de 12). Nada foi gravado.' : null}
    aoConfirmar={async () => {}} aoFechar={() => {}} />);
} else if (tela === 'aprovar-pagamentos') {
  /* BPO-APROVACAO-01 — a tela do APROVADOR no pior caso (SINTÉTICO): 12 pagamentos em 3 dias, nomes compridos, valores no teto, sem nota/
     sem boleto, uma conta com leitura do banco (fica negativa) e outra sem ("—"); `&v=alertas` a aba dos alertas; `&v=desligado` o BPO
     desligado (a frase). O gate abre a prévia do lote (marca 3 e "Aprovar"). */
  const NOMES = ['Agropecuária Sintética de Insumos e Fertilizantes do Centro-Oeste Ltda', 'Posto Exemplo', 'Veterinária Sintética Comprida Ltda'];
  const LINHAS = Array.from({ length: 12 }, (_, i) => ({ lancamento_id: `p${i}`, rodada: i === 3 ? 2 : 1, situacao: i < 9 ? 'aguardando' : i < 11 ? 'aprovado' : 'recusado',
    motivo: i === 11 ? 'Falta o boleto e conferir se a quantidade bate com o pedido de compra do mês' : null, observacao: i === 3 ? 'mudou: valor' : null,
    vencimento: ['2031-10-21', '2031-10-24', '2031-10-28'][i % 3], valor: i === 0 ? -99999999.99 : -(1234.56 * (i + 1)), descricao: `Compra sintética ${i}`,
    fornecedor: NOMES[i % 3], fazenda: 'Fazenda Sintética com Nome Longo', conta: i % 2 ? 'Sicredi Fazenda 0418' : 'Itaú Personalite 7225',
    conta_bancaria_id: i % 2 ? 'sic' : 'itau', status_transacao: 'programado', tem_nota: i % 4 !== 2, tem_boleto: i % 3 !== 1 }));
  /* BPO-GUIA-01 (23/11) — `&v=vera`: a FORMA da fila da Vera no piloto (14 saídas programadas em 6 dias de vencimento, uma grande e várias
     pequenas), com nomes e valores SINTÉTICOS (a fila real tem pró-labore: dado pessoal não entra na bancada) */
  const DIAS_VERA = ['2031-11-20', '2031-11-23', '2031-12-05', '2031-12-05', '2031-12-05', '2031-12-06', '2031-12-06', '2031-12-06', '2031-12-06',
    '2031-12-06', '2031-12-06', '2031-12-15', '2031-12-15', '2031-12-20'];
  const VALORES_VERA = [150, 110, 3000, 670, 8100, 13700, 60000, 6000, 6000, 6000, 4400, 7200, 4500, 150];
  const LINHAS_VERA = DIAS_VERA.map((d, i) => ({ lancamento_id: `vera${i}`, rodada: 1, situacao: 'aguardando', motivo: null, observacao: null,
    vencimento: d, valor: -VALORES_VERA[i], descricao: `Conta sintética ${i + 1}`, fornecedor: i % 3 ? 'Fornecedor Exemplo' : 'Prestadora Sintética de Serviços Rurais Ltda',
    fazenda: 'Fazenda Exemplo', conta: 'Banco Exemplo 0001', conta_bancaria_id: 'itau', status_transacao: 'programado', tem_nota: i % 2 === 0, tem_boleto: i % 3 === 0 }));
  g.__bancoBancada = {
    from: (t: string) => t === 'financeiro_bpo_config' ? (v === 'desligado' ? [] : [{ ativo: true }])
      : t === 'financeiro_aprovadores' ? [{ id: 'a1' }]
      : t === 'openfinance_saldos' ? [{ conta_bancaria_id: 'itau', saldo: 12410.6, saldo_em: '2031-10-20T11:00:00Z', lido_em: '2031-10-20T11:00:00Z' }]
      /* BPO-GUIA-01 — o passo 6 do guia (só admin): os gestores do cliente, um com nome comprido */
      : t === 'cliente_membros' ? [{ user_id: 'g1', perfil: 'gestor_cliente', ativo: true }, { user_id: 'g2', perfil: 'financeiro', ativo: true }]
      /* BPO-NOMES-LARGURA-01 — `profiles` na forma REAL (id da linha ≠ user_id; o guia não lê mais daqui). O nome vem da fonte única; o
         financeiro sem nome no cadastro chega com o e-mail (a regra da fn_nomes_dos_autores) */
      : t === 'profiles' ? [{ id: 'linha-1', user_id: 'g1', nome: 'Nome Errado de Profiles' }] : [],
    rpc: (fn: string, a: any) => fn === 'fn_nomes_dos_autores' ? [{ user_id: 'g1', nome: 'Gestor Sintético com Nome Comprido da Silva', email: 'gestor@exemplo.com', situacao: 'membro ativo' },
        { user_id: 'g2', nome: 'financeiro@exemplo.com', email: 'financeiro@exemplo.com', situacao: 'membro ativo' }]
      : fn === 'fn_aprovacao_lista' ? (v === 'vera' ? LINHAS_VERA : LINHAS)
      : fn === 'fn_aprovacao_alertas' ? [{ alerta: 'pago_sem_aprovacao', lancamento_id: 'x1', data: '2031-10-13', valor: -2140, valor_aprovado: null, fornecedor: NOMES[0] },
          { alerta: 'aprovado_nao_pago', lancamento_id: 'x2', data: '2031-10-14', valor: -5990, valor_aprovado: -5990, fornecedor: NOMES[1] },
          { alerta: 'pago_diferente', lancamento_id: 'x3', data: '2031-10-12', valor: -99999999.99, valor_aprovado: -99999999.98, fornecedor: NOMES[2] }]
      : fn === 'fn_aprovacao_decidir' ? { ok: true, simulado: a.p_simular, n: (a.p_ids ?? []).length, total: 99999999.99 }
      : fn === 'fn_bpo_config_gravar' ? { ok: true, simulado: a.p_simular, aguardando_ao_ligar: 14 }
      : fn === 'fn_bpo_aprovador_gravar' ? { ok: true, simulado: a.p_simular, mudou: true } : null,
  };
  /* import DENTRO do ramo: o trecho comum da bancada não muda (UI-GATE-RAPIDO-01) */
  void import('@/pages/AprovarPagamentosPage').then(({ default: AprovarPagamentosPage }) => montar(<AprovarPagamentosPage />));
} else if (tela === 'escolher-contas') {
  /* OF-ESCOLHER-CONTAS-LAYOUT-01 + OPENFINANCE-PRONTO-NJ-01 (1) — Escolher contas NUM PASSO: as contas da Pluggy com a coluna "Lança na conta"
     (a conta do sistema SUGERIDA pela agência e conta, nome no pior caso), o cartão ("fatura: pela fonte da fatura") e a prévia depois do
     clique. `&v=lendo`: a Pluggy ainda lendo o banco ("Ler de novo"). SINTÉTICO; nada fala com a Pluggy. */
  const NOME = 'Sicredi Lavoura Pecuária Conta Movimento Sintética';
  const lendo = q.get('v') === 'lendo';
  g.__bancoBancada = {
    from: (t: string) => t === 'openfinance_contas_permitidas' ? []
      : t === 'financeiro_contas_bancarias'
        ? [{ id: 'lav', nome_conta: NOME, nome_exibicao: null, tipo_conta: 'cc', agencia: '0748', numero_conta: '95982', conta_digito: '3', ativa: true },
          { id: 'pes', nome_conta: 'Sicredi Pessoal Sintética', nome_exibicao: null, tipo_conta: 'cc', agencia: '0748', numero_conta: '14495', conta_digito: '6', ativa: true }] : [],
    funcao: (nome: string, op: any) => {
      const acao = op?.body?.acao;
      if (nome !== 'openfinance-contas') return { data: null, error: { message: 'sem função na bancada' } };
      if (acao === 'listar') return { data: lendo ? { ok: true, banco: 'Sicredi', lendo: true, contas: [] } : { ok: true, banco: 'Sicredi', lendo: false, contas: [
        { account_id: 'acc-cc', tipo: 'BANK', tipo_legivel: 'Conta corrente', banco: 'Sicredi', final4: '9823', agencia: '0748', titular: 'Titular Sintético da Conta Comprida', documento: '***.000.000-**', permitida: false },
        { account_id: 'acc-cc2', tipo: 'BANK', tipo_legivel: 'Conta corrente', banco: 'Sicredi', final4: '4956', agencia: '0748', titular: 'Titular Sintético', documento: '***.000.000-**', permitida: false },
        { account_id: 'acc-cartao', tipo: 'CREDIT', tipo_legivel: 'Cartão de crédito', banco: 'Sicredi', final4: '2222', agencia: null, titular: 'Titular Sintético da Conta', documento: '**.000.000/****-**', permitida: false },
      ] }, error: null };
      return { data: { ok: true, simulado: true, ligar: 2, manter: 0, desligar: 0 }, error: null };
    },
  };
  montar(<EscolherContasDoBanco clienteId="cli" itemId="item-sintetico" onFechar={() => {}} />);
} else if (tela === 'importar-banco') {
  /* OF-IMPORTAR-BANCO-QUEBROU-01 (Gabriel 17/11 08:51) — a linha do Importar banco do ADMIN com a conta LIGADA ao Open Finance (aparecem
     "Buscar do banco" e "Conferir com o banco"), o pior caso de nome da conta e a recusa da borda escrita na linha (o gate clica "Conferir").
     `&v=sem`: a mesma conta sem ligação. SINTÉTICO; nada fala com a Pluggy. */
  /* OF-CONFERIR-CASAMENTO-01 — `&v=conferir`: o diálogo "Conferir com o banco" no pior caso (34 casam, 5 com outra data, 5 só no banco,
     7 só no sistema; nomes compridos; valores no teto) */
  const NOME_LONGO = (i: number) => `PIX TRANSF ENVIADO PARA FAVORECIDO SINTÉTICO COM O NOME BEM COMPRIDO NÚMERO ${i}`;
  const diaDe = (i: number) => `2031-10-${String(1 + (i % 13)).padStart(2, '0')}`;
  const SISTEMA = [
    ...Array.from({ length: 34 }, (_, i) => ({ data_movimento: diaDe(i), valor: -(100 + i * 13.17), descricao: NOME_LONGO(i) })),
    ...Array.from({ length: 5 }, (_, i) => ({ data_movimento: '2031-10-06', valor: -(6000 + i), descricao: NOME_LONGO(100 + i) })),
    ...Array.from({ length: 7 }, (_, i) => ({ data_movimento: '2031-10-13', valor: i === 0 ? -99999999.99 : 0.02 + i, descricao: NOME_LONGO(200 + i) })),
  ].sort((x, y) => (x.data_movimento < y.data_movimento ? 1 : -1));
  const TX = [
    ...Array.from({ length: 34 }, (_, i) => ({ id: `t${i}`, accountId: 'acc', description: NOME_LONGO(i), amount: -(100 + i * 13.17), date: `${diaDe(i)}T15:00:00.000Z`, status: 'POSTED', type: 'DEBIT', providerId: `p${i}`, currencyCode: 'BRL' })),
    ...Array.from({ length: 5 }, (_, i) => ({ id: `w${i}`, accountId: 'acc', description: NOME_LONGO(100 + i), amount: -(6000 + i), date: '2031-10-04T15:00:00.000Z', status: 'POSTED', type: 'DEBIT', providerId: `pw${i}`, currencyCode: 'BRL' })),
    ...Array.from({ length: 5 }, (_, i) => ({ id: `b${i}`, accountId: 'acc', description: NOME_LONGO(300 + i), amount: i === 0 ? 99999999.99 : -(7.5 + i), date: '2031-10-09T15:00:00.000Z', status: 'POSTED', type: i === 0 ? 'CREDIT' : 'DEBIT', providerId: `pb${i}`, currencyCode: 'BRL' })),
  ];
  /* OF-TRAZER-DO-BANCO-01: a linha mostra a situação (o 'situacao' da borda: atualizado agora) e o "Trazer do banco"; o "Conferir um
     período" e os "Bancos conectados" moram no ⋯ (o gate abre o menu e clica) */
  g.__bancoBancada = {
    /* OF-PLUGGY-SAIR-01: a conta ligada é da TecnoSpeed (só ela conta como ligada) */
    from: (t: string) => t === 'openfinance_contas_permitidas' ? (v === 'sem' ? [] : [{ id: 'perm-1', item_id: 'chave-sintetica', provedor: 'tecnospeed', tipo: 'BANK', conta_bancaria_id: 'itau', ativo: true }])
      : t === 'extrato_bancario_v2' ? (v === 'conferir' ? SISTEMA : [{ data_movimento: '2031-10-13' }]) : [],
    funcao: (nome: string, op: any) => nome !== 'openfinance-extrato' ? { data: null, error: { message: 'sem função na bancada' } }
      : op?.body?.acao === 'situacao'
        ? { data: { ok: true, acao: 'situacao', item: { status: 'UPDATED', lastUpdatedAt: new Date().toISOString(), nextAutoSyncAt: null } }, error: null }
      : v === 'conferir'
        ? { data: { ok: true, acao: 'conferir', de: '2031-10-01', ate: '2031-10-13', hoje: '2031-10-16', corte: '2031-10-14', ultimoDia: '2031-10-13',
            conta: { id: 'acc', type: 'BANK', subtype: 'CHECKING_ACCOUNT', number: null, balance: null, currencyCode: 'BRL', saldoEm: null }, transacoes: TX, saldoGravado: null }, error: null }
        : { data: { ok: false, frase: 'Não consegui ler o extrato no banco (Pluggy 400). Nada foi lido; tente de novo.' }, error: null },
  };
  montar(<div className="p-3" data-testid="importar-banco-cena">
    <ImportarBancoInline contas={[{ id: 'itau', label: 'Itaú Personalite 7225', tipo_conta: 'cc' }]}
      contaId="itau" onContaChange={() => {}} />
  </div>);
} else if (tela === 'trazer-do-banco') {
  /* OF-TRAZER-DO-BANCO-01 (mock aprovado 26/11) — o modal do "Trazer do banco" no PIOR CASO: 40 linhas da prévia (nomes compridos, valores no
     teto, as três situações: nova · já no sistema · diferente com o nome comprido de lá), o saldo do banco no teto. `&v=nada`: o banco não tem
     nada novo (sem prévia; "Nada a gravar"). `&v=reconectar`: o banco pede o titular (passo 1 para, com o Reconectar). SINTÉTICO; o gate
     clica "Trazer do banco". */
  const NOME = (i: number) => `PIX RECEBIDO DE FAVORECIDO SINTÉTICO COM O NOME BEM COMPRIDO PARA O PIOR CASO NÚMERO ${i}`;
  const hojeISO = new Date().toISOString();
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const MOVS = Array.from({ length: 40 }, (_, i) => ({
    data: hoje, valor: i === 0 ? -99999999.99 : i === 1 ? 99999999.99 : (i % 2 ? 1 : -1) * (1000 + i * 37.11), descricao: NOME(i),
    existeNoDB: i % 5 === 2, dupClassificacao: i % 5 === 3 ? 'GEMEA' : null, dupImportar: i % 5 === 3 ? false : true,
    dupExistenteDescricao: i % 5 === 3 ? `PIX ENVIADO COM O NOME DE LÁ TAMBÉM BEM COMPRIDO NÚMERO ${i}` : null, dupOutraData: i % 10 === 3 ? hoje : null,
  }));
  const previa = v === 'nada' || v === 'reconectar' ? null : { movimentos: MOVS, novosParaSalvar: MOVS.filter((m) => !m.existeNoDB && m.dupImportar !== false).length };
  g.__bancoBancada = {
    from: (t: string) => t === 'extrato_bancario_v2' ? [{ data_movimento: hoje, valor: 10 }]
      : t === 'financeiro_saldos_bancarios_v2' ? [{ saldo_inicial: 1000 }] : [],
    funcao: (nome: string, op: any) => {
      if (nome !== 'openfinance-extrato') return { data: null, error: { message: 'sem função na bancada' } };
      const acao = op?.body?.acao;
      if (acao === 'situacao') return { data: { ok: true, acao, item: { status: 'UPDATED', lastUpdatedAt: v === 'reconectar' ? '2025-01-01T10:00:00.000Z' : hojeISO, nextAutoSyncAt: null } }, error: null };
      if (acao === 'atualizar') return { data: { ok: false, frase: 'O banco pede o titular de novo (confirmação ou consentimento vencido): Contas bancárias › Bancos conectados › Reconectar. Nada foi lido.', reconectar: true }, error: null };
      return { data: { ok: true, acao: 'buscar', de: hoje, ate: hoje, hoje, corte: hoje, ultimoDia: hoje,
        conta: { id: 'acc', type: 'BANK', subtype: 'CHECKING_ACCOUNT', number: null, balance: 99999999.99, currencyCode: 'BRL', saldoEm: hojeISO },
        transacoes: v === 'nada' ? [] : [{ id: 't1', accountId: 'acc', description: NOME(1), amount: -10, date: hojeISO, status: 'POSTED', type: 'DEBIT', providerId: 'p1', currencyCode: 'BRL' }],
        saldoGravado: true, item: { status: 'UPDATED', lastUpdatedAt: hojeISO, nextAutoSyncAt: null } }, error: null };
    },
  };
  montar(<div className="flex justify-end p-3" data-testid="trazer-do-banco-cena">
    <TrazerDoBanco contaId="itau" contaNome="Itaú Personalite Conta Corrente com Nome Comprido 7225" itemId="item-sintetico" desabilitado={false}
      previa={previa} gravando={false} erroDaGravacao={null} aoFonte={async () => null} aoGravar={async () => false} aoCancelar={() => {}}
      aoFrase={() => {}} aoReconectar={() => {}} />
  </div>);
} else if (tela === 'trazer-tecnospeed') {
  /* OF-TECNOSPEED-F5c — o "Trazer do banco" da conta TecnoSpeed no PIOR CASO, já no passo 3 (a bancada clica "Trazer do banco" e "Buscar
     agora"; a borda falsa devolve o protocolo pronto): 40 linhas com nomes compridos, valores no teto, as três situações. `&v=limite`: a busca
     recusada pelo limite (a frase da próxima hora). SINTÉTICO. */
  const NOME = (i: number) => `PIX RECEBIDO DE FAVORECIDO SINTÉTICO COM O NOME BEM COMPRIDO PARA O PIOR CASO NÚMERO ${i}`;
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const MOVS = Array.from({ length: 40 }, (_, i) => ({
    data: hoje, valor: i === 0 ? -99999999.99 : i === 1 ? 99999999.99 : (i % 2 ? 1 : -1) * (1000 + i * 37.11), descricao: NOME(i),
    existeNoDB: i % 5 === 2, dupClassificacao: i % 5 === 3 ? 'GEMEA' : null, dupImportar: i % 5 === 3 ? false : true,
    dupExistenteDescricao: i % 5 === 3 ? `PIX ENVIADO COM O NOME DE LÁ TAMBÉM BEM COMPRIDO NÚMERO ${i}` : null, dupOutraData: null,
  }));
  g.__bancoBancada = {
    from: (t: string) => t === 'extrato_bancario_v2' ? [{ data_movimento: hoje }]
      : t === 'openfinance_protocolos' ? [{ unique_id: 'uq-sint-velho', criado_em: new Date(Date.now() - 7 * 3600e3).toISOString(), sucesso: true }] : [],
    funcao: (nome: string, op: any) => {
      if (nome !== 'openfinance-tecnospeed') return { data: null, error: { message: 'sem função na bancada' } };
      const acao = op?.body?.acao;
      if (acao === 'buscar') return v === 'limite'
        ? { data: { ok: false, motivo: 'intervalo_6h', proxima_em: new Date(Date.now() + 5 * 3600e3).toISOString(), frase: 'O banco só permite uma busca a cada 6 horas por conta. Próxima busca possível: 04/12/2026, 18:00.' }, error: null }
        : { data: { ok: true, unique_id: 'uq-sint-1', tipo: 'BANK' }, error: null };
      return { data: { ok: true, pronto: true, status: 'SUCCESS', resposta: { statement: { status: 'SUCCESS', transaction: {
        credit: [{ transactionId: 'tx-1', date: hoje, amount: '99999999.99', description: NOME(1) }], debit: [] } } } }, error: null };
    },
  };
  montar(<div className="flex justify-end p-3" data-testid="trazer-tecnospeed-cena">
    <TrazerDaTecnoSpeed contaId="itau" contaNome="Itaú Personalite Conta Corrente com Nome Comprido 7225" permitidaId="perm-sint" desabilitado={false}
      previa={v === 'limite' ? null : { movimentos: MOVS, novosParaSalvar: MOVS.filter((m) => !m.existeNoDB && m.dupImportar !== false).length }}
      gravando={false} erroDaGravacao={null} aoFonte={async () => null} aoGravar={async () => false} aoCancelar={() => {}} />
  </div>);
  setTimeout(() => (document.querySelector('[data-testid="trazer-tecnospeed"]') as HTMLElement | null)?.click(), 400);
  setTimeout(() => (document.querySelector('[data-testid="trazer-tecnospeed-buscar"]') as HTMLElement | null)?.click(), 900);
} else if (tela === 'palco-do-mes') {
  /* P124 (CONC-LOTE-SUGESTOES-01) — a Conciliação do mês com o lote: 30 movimentos SINTÉTICOS no pior caso (descrições longas, valores
     no teto), as sugestões do motor simulado (exata, a conferir com e sem empate, sem sugestão) e 4 já conciliados. O gate clica
     "Buscar sugestões do mês"; `&v=recusa` faz o gravador recusar um par. */
  const desc = (i: number) => `PIX - ENVIADO - ${String(2 + (i % 27)).padStart(2, '0')}/10 11:${String(10 + i).padStart(2, '0')} COLABORADOR SINTÉTICO COM O NOME BEM COMPRIDO ${i}`;
  const MOVS = Array.from({ length: 30 }, (_, i) => ({ id: `m${i}`, data_movimento: `2031-10-${String(1 + (i % 28)).padStart(2, '0')}`,
    descricao: desc(i), documento: null, valor: i === 0 ? -99999999.99 : i === 7 ? 99999999.99 : -(1000 + i * 37.11) }));
  const conciliados = new Set(['m3', 'm9', 'm15', 'm21']);
  const cand = (i: number, o: Record<string, unknown> = {}) => ({ id: `l${i}`, descricao: `Folha de Pagamento · Lançamento Sintético com Descrição Longa ${i}`,
    favorecido: `Fornecedor Sintético de Nome Muito Comprido ${i} Ltda`, numero_documento: null, data_referencia: '2031-10-05', vencimento: '2031-10-05',
    valor: String(Math.abs(MOVS[i].valor)), status: i % 3 === 0 ? 'programado' : 'previsto', ja_conciliado: '0', saldo: String(Math.abs(MOVS[i].valor)),
    delta_valor: '0', delta_dias: 3, score: 90, pre_marcado: true, ambiguo: false, indisponivel: false, ...o });
  g.__bancoBancada = {
    from: (t: string) => t === 'extrato_bancario_v2' ? MOVS
      : t === 'conciliacao_bancaria_itens' ? [...conciliados].map((id) => ({ extrato_id: id, valor_aplicado: Math.abs(MOVS[Number(id.slice(1))].valor),
          lancamento_id: `v-${id}`, financeiro_lancamentos_v2: { descricao: 'Tarifa Pacote de Serviços com Descrição Longa', financeiro_fornecedores: { nome: 'Banco Exemplo S.A.' } } }))
      : [],
    rpc: (fn: string, a: any) => {
      if (fn === 'fn_candidatos_conciliacao') {
        const i = Number(String(a.p_extrato_id).slice(1));
        return i % 5 === 1 ? [] : i % 5 === 2 ? [cand(i, { pre_marcado: false, score: 70, delta_valor: '-99999.99', delta_dias: 61 })]
          : i % 5 === 3 ? [cand(i, { pre_marcado: false, ambiguo: true, score: 90 })] : [cand(i)];
      }
      if (fn === 'fn_vincular_extrato_lancamento') return v === 'recusa' ? { __erro: 'sobre_aplicacao: valor excede o aberto do movimento' } : { ok: true };
      return null;
    },
  };
  montar(<PalcoDoMes clienteId="cli" contaId="bb" contaNome="Banco Exemplo com o Nome Comprido · Conta Movimento" ano={2031} mes={10} aoFechar={() => {}} />);
} else if (tela === 'conciliacao' || tela === 'extrato-do-sistema') {
  /* P141 (CONC-LAYOUT-01) — a aba Conciliação (Saldos | Resumo | Status) e o "Extrato do sistema" do ↗, com as linhas do DONO no pior
     caso (`dados/conciliacao.ts`, SINTÉTICO). `&v=sem`: os mesmos números sem nenhum OFX/PDF (o deslocamento compara as duas páginas).
     `&v=carregando`: o modal antes de o dono responder. P166: `&v=ok|pendencia|pendente` a faixa do status nos outros casos e
     `&v=nj` os nomes no tamanho real (`dados/conciliacao.ts`); CONC-LAYOUT-FIXO-01: `&v=vera` os nomes curtos, do tamanho dos da Vera. */
  const semArquivos = v === 'sem';
  /* CONC-PAINEL-CONTA-01 — `&admin=1`: o operador admin (o ✎ da conta aparece e abre o painel lateral) */
  if (q.get('admin') === '1') g.__clienteBancada = { clienteAtual: { id: 'cli', nome: 'Cliente Exemplo', perfil: 'admin_agroinblue' },
    clientes: [{ id: 'cli', nome: 'Cliente Exemplo' }], isAdmin: true, perfil: 'admin_agroinblue', loading: false };
  g.__bancoBancada = {
    from: (t: string, e?: { eq?: Record<string, unknown>; in?: Record<string, unknown[]>; sel?: string }) => t === 'financeiro_contas_bancarias' ? (v === 'nj' || v === 'nj10' ? CONC.CONTAS_TAMANHO_REAL : v === 'vera' ? CONC.CONTAS_VERA : v === 'sr' ? CONC.CONTAS_SR : CONC.CONTAS)
      /* CONC-PAINEL-02 — o painel da conta: o elo arquivo→movimento (`useImportacoesDaConta`), os movimentos do arquivo ("Ver"), o lançamento
         de valor exato ("Explicar a diferença", `&v=sr`) */
      /* CONC-PAINEL-02 ajuste — `&v=nj10`: 10 arquivos na conta (o resumo na faixa e a lista) */
      : t === 'extrato_bancario_v2' && v === 'nj10' && e?.sel?.startsWith('id, data_movimento, descricao, documento') ? (e?.eq?.conta_bancaria_id === 'cc1' ? CONC.MOVS_NJ10 : [])
      : t === 'conciliacao_bancaria_itens' && v === 'nj10' ? CONC.ITENS_NJ10.filter((i) => !e?.in?.extrato_id || e.in.extrato_id.includes(i.extrato_id))
      : t === 'extrato_bancario_v2' && e?.sel?.startsWith('id, importacao_id') ? (semArquivos ? [] : (v === 'nj10' ? CONC.LIGACOES_NJ10 : CONC.LIGACOES).filter((l) => !e?.eq?.conta_bancaria_id || e.eq.conta_bancaria_id === 'cc1'))
      /* UI-TABELA-ROLA-01 — `&v=rola` / `&v=rola-sem-saldo`: o Ver com 40 movimentos (o quadro rola) */
      : t === 'extrato_bancario_v2' && e?.eq?.importacao_id ? (v.startsWith('rola') ? CONC.MOVIMENTOS_DO_ARQUIVO_LONGO : CONC.MOVIMENTOS_DO_ARQUIVO)
      /* CARTAO-FATURA-IMPORT-01 — `&v=fatura`: a prévia da fatura no painel do cartão (o que já está no sistema + o histórico; o plano) */
      : t === 'financeiro_lancamentos_v2' && v.startsWith('fatura') && e?.sel?.startsWith('id, conta_bancaria_id, data_vencimento') ? FAT.LANCAMENTOS_DA_FATURA
      : t === 'financeiro_plano_contas' && v.startsWith('fatura') ? FAT.PLANO_DA_FATURA
      /* CARTAO-FATURA-GRAVAR — a gravação viva desta fatura (`&v=fatura-gravada`: o "Desfazer gravação") */
      : t === 'fatura_cartao_gravacoes' ? (v === 'fatura-gravada' ? FAT.GRAVACAO_DA_FATURA : [])
      : t === 'financeiro_lancamentos_v2' && e?.sel?.includes('status_transacao, conta_bancaria_id') ? (v === 'sr' ? CONC.CANDIDATOS_SR : [])
      : t === 'conciliacao_bancaria_itens' ? []
      /* BAIXA-DESCONTO-BANCO-01 — a parte paga com desconto da NF do dia 03 (`&v=desconto-depois`) */
      : t === 'financeiro_lancamentos_v2' && e?.eq?.origem_tipo === 'conc:desconto_parte' ? (v === 'desconto-depois' ? ESP.PARTES_DO_DESCONTO : [])
      : t === 'financeiro_importacoes_v2' ? (semArquivos ? [] : (v === 'nj10' ? CONC.IMPORTACOES_NJ10 : v === 'rola-sem-saldo' ? CONC.IMPORTACOES_SEM_SALDO : CONC.IMPORTACOES).filter((i) => !e?.in?.id || e.in.id.includes(i.id)))
      : t === 'financeiro_saldo_documentos' ? (semArquivos ? [] : v === 'sr' ? CONC.DOCUMENTOS_SR : CONC.DOCUMENTOS) : [],
    rpc: (fn: string, a: any) => fn === 'fn_conciliacao_resumo_mes'
      ? (v === 'carregando' ? new Promise(() => {}) : CONC.resumoDoMes(a.p_conta_ids ?? null, v))
      : fn === 'fn_conciliacao_status_ano' ? [{ ano_mes: '2031-09', nivel: 'total', status: 'nao_conciliado', motivos: [], avisos: [] }]
      /* P159a — o Espelho da conta escolhida (`dados/espelho.ts`): o Casar lançamentos (Extrato, Sistema, Evolução) e a Conferência */
      : fn === 'fn_extratos_espelhados' ? ESP.espelho(v)
      /* CONC-PAINEL-02 entrega 2 — o motor de cada linha sem par (`&v=nj10`) */
      : fn === 'fn_candidatos_conciliacao' ? (v === 'nj10' ? CONC.candidatosNj10(a.p_extrato_id)
        /* CONC-SUGESTOES-V2 B (`&v=sugv2`): o motor ampliado de cada sem par — 1ª de cada 3 com a EXATA, 2ª com uma de outro banco, 3ª nada */
        : v === 'sugv2' && a.p_ampliado ? candidatosSugV2(a.p_extrato_id) : [])
      : fn === 'fn_vencimentos_declarados' ? []
      /* CARTAO-FATURA-GRAVAR — a prévia/gravação e o desfazer da fatura (`dados/fatura.ts`, no teto) */
      : fn === 'fn_fatura_cartao_gravar' ? FAT.gravarDaBancada(v, a)
      : fn === 'fn_fatura_cartao_desfazer' ? FAT.desfazerDaBancada(a) : null,
  };
  if (v.startsWith('fatura')) g.__fazendaBancada = { fazendas: FAT.FAZENDAS_DA_FATURA, fazendaAtual: null, isGlobal: true, fazendaId: '__global__', setFazendaAtual: () => {} };
  g.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
  /* P159b — montada COMO NO APP (`V2Index`, seção do app-shell: coluna flex que dá a altura até a lista). Num bloco solto quem rolava era
     a moldura da bancada, e o cabeçalho da Evolução "não ficava preso" só aqui. */
  if (tela === 'conciliacao') montar(<div className="flex h-full min-h-0 w-full min-w-0 flex-col"><ConciliacaoBancariaTab initialAno="2031" initialMes="09" /></div>);
  else montar(<ExtratoDoSistemaDialog aberto clienteId="cli" contaId="cc1" contaNome={CONC.CONTAS[0].nome_conta} anoMes="2031-09" onFechar={() => {}} />);
} else if (tela === 'conciliar') {
  /* CONC-SEM-TRAVA-01 (tela) — o modal "Conciliar" no formato da resposta de `fn_conc_simular_diferenca` provada no caso real (OC
     0731374f, Banco do Brasil), com NOMES SINTETICOS: v=sobra (Pix 30/06 R$ 375.000 x Receb. 1/3), v=falta (Pix 30/07 R$ 290.000 x
     Receb. 2/3), v=igual, e v=teto (valores no teto, descricoes longas, 5 lancamentos levados -> "+2"). */
  const COMPRADOR = 'PIX RECEBIDO · COMPRADOR SINTETICO EXEMPLO DA SILVA AGROPECUARIA LTDA';
  const teto = v === 'teto';
  const ext = v === 'falta' ? [{ id: 'e2', data: '2026-07-30', descricao: COMPRADOR, valor: 290000 }]
    : [{ id: 'e1', data: '2026-06-30', descricao: COMPRADOR, valor: teto ? 99999999.99 : 375000 }];
  const lan = v === 'falta' ? [{ id: 'r2', data: '2026-07-30', descricao: 'Venda 118 Vacas - 2/3', valor: 375000, parcela: '2/3' }]
    : v === 'igual' ? [{ id: 'r1', data: '2026-06-30', descricao: 'Venda 118 Vacas - 1/3', valor: 375000, parcela: '1/3' }]
    : teto ? Array.from({ length: 5 }, (_, i) => ({ id: `t${i}`, data: '2026-06-30',
        descricao: `Venda de 150 Novilhas e Vacas de Descarte com Nome Muito Comprido · Recebimento ${i + 1}/9`, valor: 11111111.11, parcela: `${i + 1}/9` }))
    : [{ id: 'r1', data: '2026-06-30', descricao: 'Venda 118 Vacas - 1/3', valor: 215000, parcela: '1/3' }];
  const somaE = ext.reduce((x, e) => x + e.valor, 0); const somaL = lan.reduce((x, l) => x + l.valor, 0);
  const dif = Math.round((somaE - somaL) * 100) / 100;
  const brlB = (n: number) => `R$ ${Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  const resposta = v === 'igual'
    ? { ok: true, sentido: 'igual', soma_extratos: somaE, soma_lancamentos: somaL, diferenca: 0, frase: 'Confere com o banco.', opcoes: [] }
    : v === 'falta'
    ? { ok: true, sentido: 'a_menos', soma_extratos: somaE, soma_lancamentos: somaL, diferenca: dif, data_extrato: '2026-07-30', ocs: [{ operacao_id: 'oc' }],
        frase: `O banco tem ${brlB(somaE)} e os lançamentos ${brlB(somaL)}. Escolha o que fazer com a falta.`,
        opcoes: [
          { codigo: 'juntar_extrato', frase: `Juntar outro movimento do banco de ${brlB(dif)}, do mesmo comprador.`, sugestoes: [
            { extrato_id: 'p85', descricao: COMPRADOR, data: '2026-07-30', valor: 85000, fecha_exato: true, mesmo_favorecido: true },
            { extrato_id: 'p50', descricao: COMPRADOR, data: '2026-07-28', valor: 50000, fecha_exato: false, mesmo_favorecido: true }] },
          { codigo: 'ligar_com_falta', frase: `Ligar o que entrou e deixar ${brlB(dif)} em aberto no Receb. 2/3.`, previa: { recebido: 290000, em_aberto: 85000, vencimento: '2026-07-30' } },
          { codigo: 'desconto_na_oc', frase: `Lançar ${brlB(dif)} de desconto ou abatimento na operação comercial.`, previa: { desconto: 85000, lancamento: 'Venda 118 Vacas - 2/3', recebido: 290000 } },
        ] }
    : { ok: true, sentido: 'a_mais', soma_extratos: somaE, soma_lancamentos: somaL, diferenca: dif, data_extrato: '2026-06-30', ocs: [{ operacao_id: 'oc' }],
        frase: `O banco tem ${brlB(somaE)} e os lançamentos ${brlB(somaL)}. Escolha o destino da sobra.`,
        opcoes: [
          { codigo: 'acrescentar_lancamento', frase: `Acrescentar o lançamento que falta (${brlB(dif)}).`, sugestoes: [
            { lancamento_id: 'r3', descricao: teto ? 'Venda de 150 Novilhas e Vacas de Descarte com Nome Muito Comprido · Recebimento 9/9' : 'Venda 150 Novilhas/Vacas · Recebimento', data: '2026-06-30', valor: dif, parcela: teto ? '9/9' : '3/3', fecha_exato: true },
            { lancamento_id: 'r4', descricao: 'Venda 40 Bezerros · Recebimento', data: '2026-07-15', valor: 98000, parcela: '1/2', fecha_exato: false },
            { lancamento_id: 'r5', descricao: 'Venda 12 Touros · Recebimento', data: '2026-08-01', valor: 61000, parcela: null, fecha_exato: false }] },
          { codigo: 'sobra_na_oc', frase: `Lançar a sobra de ${brlB(dif)} na conta corrente da operação comercial.`, previa: { operacao_id: 'oc', valor: dif, saldo_depois: teto ? -99999999.99 : -590000 } },
          { codigo: 'criar_diferenca', frase: `Criar o lançamento da diferença de ${brlB(dif)}.`, previa: { valor: dif, data: '2026-06-30', subcentro: 'Venda de Fêmeas Adultas', favorecido_origem: 'extrato' } },
        ] };
  const api = { simular: async () => lerSimulacao(resposta), executar: async () => null,
    buscar: async () => [{ id: 'b1', descricao: 'Venda 150 Novilhas/Vacas · Recebimento', data: '2026-06-30', valor: 160000, parcela: '3/3', fechaExato: true }] };
  montar(<ConciliarDiferencaModal open onClose={() => {}} extratos={ext} lancamentos={lan} onConciliado={() => {}} api={api as any} />);
} else if (tela === 'nota-pdf') {
  /* FIN-NOTA-PDF-01 — "Novo lançamento · da nota fiscal" (o mock aprovado). O PDF e' SINTETICO: desenhado pelo jspdf a partir do DANFE
     sintetico (as posicoes do real, dados de teste) e LIDO pelo caminho de verdade (`lerNota` -> pdfjs -> `notaDoDanfe`).
     `v=` ''        nao cadastrado, sem subcentro (o "Falta:")  ·  `cadastrado` fornecedor achado + a sugestao do subcentro + "Atualizar este"
         `registrada` a mesma nota ja' no cliente (barrada)       ·  `diverge` a chave nao confere com o numero
         `longo`     o pior caso: razao social e produtos de 120 caracteres, 12 parcelas e 14 itens (as tabelas rolam dentro do quadro)
         FIN-NOTA-PDF-01b: `lavoura` subcentro de lavoura sugerido (Safra e Cultura do ultimo lancamento)  ·  `semdup` a nota SEM duplicata
         (o molde do caso de 21/10: "Criar lancamento", vencimento = emissao em ambar)  ·  `parcelar` a confirmacao do "Atualizar e parcelar" */
  const montarNotaPdf = async () => {
    const { jsPDF } = await import('jspdf');
    const { PAGINAS_DANFE_SINTETICO, danfeSinteticoSemDuplicata, danfeSinteticoAvulsa } = await import('@/lib/financeiro/nfe/__fixtures__/danfeSintetico');
    const { lerNota } = await import('@/lib/financeiro/nfe/lerNota');
    const { NotaFiscalDialog } = await import('@/components/financeiro-v2/NotaFiscalDialog');
    const { arquivoPdfDaNota } = await import('@/components/financeiro-v2/NovoDeXmlDialog');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [841.89, 595.28] });
    /* P95 — `pelachave`: o PDF ESCANEADO (so' imagem, nenhum texto) seguido pela chave digitada (sintetica): a previa com o chip e a
       emissao e o valor em ambar; `irmas`: a nota sem duplicata achada em 4 parcelas soltas ("… - k/4"), a frase com soma e diferenca */
    if (v === 'pelachave') { doc.setFillColor(214, 211, 204); doc.rect(40, 40, 760, 515, 'F'); }
    else for (const it of (v === 'semdup' || v === 'janela' || v === 'emparcela' || v === 'irmas' || v === 'gulart' || v === 'gulartlongo' || v === 'm2' || v === 'previsto' || v === 'juros' ? danfeSinteticoSemDuplicata() : v === 'avulsa' ? danfeSinteticoAvulsa() : PAGINAS_DANFE_SINTETICO)[0]) {
      const str = v === 'diverge' && it.str === 'Nº 000.000.937' ? 'Nº 000.000.938' : it.str;
      doc.setFontSize(Math.max(4, it.h * 1.15));
      doc.text(str, it.x, 595.28 - it.y);
    }
    const bytes: ArrayBuffer = doc.output('arraybuffer');
    let lido: any;
    if (v === 'pelachave') {
      const { notaDaChaveDigitada, lidoDaChave } = await import('@/lib/financeiro/nfe/chaveDigitada');
      const r = notaDaChaveDigitada('5026 0911 2223 3300 0424 5501 0000 0009 3712 1753 8298');
      if (r.ok === false) { raiz.render(<div>{r.frase}</div>); return; }
      lido = lidoDaChave(r.nota, [{ largura: 841.89, altura: 595.28 }]);
    } else lido = await lerNota(bytes);
    if (!lido.ok) { raiz.render(<div>{lido.frase}</div>); return; }
    /* NOTA-PAGTO-PARCELADO-01 P3 — `&natureza=conserto`: a mesma nota como REMESSA PARA CONSERTO (CFOP 6915): o aviso "não é compra" */
    if (q.get('natureza') === 'conserto') { lido.nota.naturezaOperacao = 'REMESSA DE MERCADORIA OU BEM PARA CONSERTO OU REPARO'; lido.nota.cfops = ['6915']; }
    /* DA-NOTA-ETAPAS-01 — a nota NÃO FINANCEIRA (o molde da NF 7.891, SINTÉTICO): `&natureza=demonstracao` (5912: "Registrar bem de terceiro") e
       `&natureza=devolucao` (1202: sem bem de terceiro) */
    if (q.get('natureza') === 'demonstracao') { lido.nota.naturezaOperacao = 'REMESSA PARA DEMONSTRACAO'; lido.nota.cfops = ['5912']; }
    if (q.get('natureza') === 'devolucao') { lido.nota.naturezaOperacao = 'DEVOLUCAO DE VENDA DE MERCADORIA'; lido.nota.cfops = ['1202']; }
    /* NOTA-PAGTO-PARCELADO-01 P1 — `&outros=1`: os lançamentos SOLTOS do mesmo fornecedor no período: a 4ª parcela desta nota paga por um PIX à
       parte (491,64: marcada, a soma confere com a nota) e duas de outras compras. SINTÉTICOS. */
    const OUTROS = q.get('outros') === '1' ? ([
      ['2027-01-20', null, 491.64, 'programado', 'Medicamentos bovinos sintéticos — a 4ª parcela, paga por PIX à parte (descrição comprida para medir o corte)'],
      ['2026-10-29', '2026-10-26', 2533.79, 'realizado', 'Manutenção de máquina exemplo 1/2'],
      ['2026-07-29', '2026-07-29', 110000, 'realizado', 'Compra de máquina exemplo — outra compra do mesmo fornecedor'],
    ] as any[]).map(([venc, pg, valor, st, desc], i) => ({ id: `ou-${i}`, data_vencimento: venc, data_pagamento: pg, data_competencia: '2026-09-15', descricao: desc,
        valor, status_transacao: st, financiamento_id: null, numero_documento: null, conta_bancaria_id: 'sic', favorecido_id: 'agro-s', cancelado: false, cenario: 'realizado' })) : null;
    if (v === 'gulartlongo') {
      lido.nota.emitente.nome = 'COOPERATIVA AGROINDUSTRIAL SINTETICA DOS PRODUTORES RURAIS DO CENTRO OESTE LTDA';
      lido.nota.emitente.endereco = { ...(lido.nota.emitente.endereco ?? {}), logradouro: 'RODOVIA BR SINTETICA 163 KM 512 SAIDA PARA O DISTRITO INDUSTRIAL', municipio: 'SAO GABRIEL DO OESTE SINTETICO', uf: 'MS' };
    }
    /* DA-NOTA-CLASSIF-01 — `&nome60=1`: o emitente SEM cadastro com a razão social de 60 letras (o cartão Fornecedor não pode empurrar os outros) */
    if (q.get('nome60')) lido.nota.emitente.nome = 'COMERCIAL SINTETICA DE PECAS PNEUS IMPLEMENTOS AGRICOLA LTDA';
    if (v === 'longo') {
      const NOME = 'COOPERATIVA AGROINDUSTRIAL SINTETICA DOS PRODUTORES RURAIS DO MATO GROSSO DO SUL E REGIAO CENTRO OESTE LTDA';
      lido.nota.emitente.nome = NOME;
      lido.nota.itens = Array.from({ length: 14 }, (_, i) => ({ descricao: `PRODUTO SINTETICO DE NOME COMPRIDO ${i + 1} PARA MEDIR O CORTE DA COLUNA DE PRODUTO DA TABELA`,
        quantidade: '1234.0000', unidade: 'UN', valorCent: 99999999, unitarioCent: 8103, detalhe: 'Lote: 000/00 D.Val: 01/01/30' }));
      lido.nota.duplicatas = Array.from({ length: 12 }, (_, i) => ({ numero: String(i + 1).padStart(3, '0'), vencimento: `20${27 + Math.floor((i + 9) / 12)}-${String(((i + 9) % 12) + 1).padStart(2, '0')}-20`, valorCent: 99999999 }));
      lido.nota.somaDuplicatasCent = 99999999 * 12;
      lido.nota.totais = { ...lido.nota.totais, notaCent: 99999999 * 12, descontoCent: 99999999 };
    }
    const forn = { id: 'agro-s', nome: v === 'gulartlongo' ? 'Cooperativa Agroindustrial Sintetica dos Produtores Rurais do Centro Oeste Ltda' : 'Agro Sintetica Insumos Agropecuarios Ltda', cpf_cnpj: '11.222.333/0004-24', fazenda_id: null, ativo: true, tipo_recebimento: null } as any;
    const fornecedores = ['cadastrado', 'registrada', 'lavoura', 'semdup', 'parcelar', 'emparcela', 'pelachave', 'irmas', 'lr', 'lr2', 'gulart', 'gulartlongo', 'm2', 'avista', 'janela', 'juros'].includes(v) ? [forn] : [];
    const resolucao = resolverEmitente(lido.nota.emitente, fornecedores, null);
    const ultima = v === 'cadastrado' || v === 'parcelar' ? { plano_conta_id: 'pl-nut', subcentro: 'Nutrição Engorda', macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação', escopo_negocio: 'pecuaria', data: '2026-08-14' }
      : v === 'lavoura' ? { plano_conta_id: 'pl-lav', subcentro: 'Insumos Lavoura — Defensivos e Fertilizantes', macro_custo: 'Custeio Produtivo', grupo_custo: 'Custeio Lavoura', centro_custo: 'Insumos', escopo_negocio: 'agricultura', data: '2026-08-14', safra_id: 's-soja', cultura: 'soja' }
      : null;
    const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: [{ id: 'f-pur', nome: 'Faz. Sintetica', ie: '280000002' }], emitente: resolucao,
      favorecidoId: resolucao.propostoId, ultima });
    const arquivo = arquivoPdfDaNota(bytes, '000.000.937.pdf');
    const ocorrencias = v === 'registrada' ? [{ origem: 'lancamento', documentoId: 'd1', lancamentoId: 'l9', operacaoId: null, operacaoTipo: null, numero: '000.000.937',
      descricao: 'NF 937 · compra registrada antes', data: '2026-09-15', valor: 1966.56 }] : [];
    const CANCELADOS_DA_NOTA = ['programado', 'agendado'].map((st, i) => ({ id: `jl-canc-${i}`, vencimento: `2026-0${8 + i}-10`, pagamento: null,
      competencia: '2026-08-10', descricao: `Lançamento antigo desta nota, cancelado antes de refazer pelo Novo lançamento — descrição comprida ${i + 1}`,
      valor_cent: i ? 49164 : 196656, status: st, conciliado: false, financiamento_id: null, numero_documento: i ? 'NF_000.000.937' : '937',
      fornecedor_id: 'sem-cnpj', fornecedor_nome: 'Cooperativa Agroindustrial Sintetica dos Produtores Rurais de Exemplo SA', fornecedor_por: 'nome',
      parcelas: [], por: ['numero', 'chave'], cancelado: true }));
    g.__bancoBancada = {
      from: (t: string, e: any) => {
        /* DA-NOTA-CLASSIF-01 — `&sugestao=uma|varias`: a nota já gravada (a sugestão pelos itens responde); sem o parâmetro, a nota não está lá */
        if (t === 'nota_fiscal') return q.get('sugestao') ? [{ id: 'nf-sintetica' }] : [];
        if (OUTROS && t === 'financeiro_fornecedores' && !e?.eq?.id) return [{ id: 'agro-s', nome: 'Agro Sintetica Insumos Agropecuarios Ltda', cpf_cnpj: '11.222.333/0004-24' }];
        if (OUTROS && t === 'financeiro_lancamentos_v2' && e?.in?.favorecido_id) return OUTROS;
        if (t === 'financeiro_fornecedores') return [{ nome_fantasia: null, inscricao_estadual: null, tipo_pessoa: 'PJ', logradouro: null, numero: null, complemento: null, bairro: null, municipio: null, uf: null, cep: null, telefone: null }];
        /* P96a — `v=irmas`: a 4/4 com a NF DIGITADA À MÃO (valor da parcela, emissão do vencimento) — a faixa "Usar a nota lida". SINTÉTICA. */
        if (t === 'financeiro_lancamento_documentos' && v === 'irmas') return [{ id: 'doc-irma-3', lancamento_id: 'jl-irma-3', versao: 2, especie: 'nf',
          numero: '3241', chave_acesso: null, valor_documento: 2395.74, data_emissao: '2027-01-10' }];
        /* Gabriel 29/10 10:38 — "No sistema hoje": a fazenda, o subcentro e o fornecedor de cada achado (SINTÉTICOS; o mesmo para todos os ids da bancada) */
        if (t === 'financeiro_lancamentos_v2' && v === 'm2') return ['jl-m20', 'jl-m21', 'jl-m22'].map((id, i) => ({ id, fazenda_id: 'f-pur',
          subcentro: 'Manutenção de Máquinas Agrícolas', favorecido_id: 'agro-s', plano_conta_id: 'pl-lav', safra_id: i === 2 ? 's-soja-25' : 's-soja' }));
        if (t === 'financeiro_lancamentos_v2' && ['jalancada', 'cancelados', 'emparcela', 'irmas', 'diferenca', 'lr', 'lr2', 'gulart', 'gulartlongo', 'avista', 'previsto', 'janela', 'juros'].includes(v)) return ['jl-jan', 'jl-prev', 'jl-0', 'jl-1', 'jl-2', 'jl-irma', 'jl-d0', 'jl-d1', 'jl-d2', 'jl-d3', 'jl-d4',
          'jl-irma-0', 'jl-irma-1', 'jl-irma-2', 'jl-irma-3', 'jl-p1', 'jl-lr0', 'jl-lr1', 'jl-lr2', 'jl-lr3', 'jl-g1', 'jl-av']
          .map((id) => ({ id, fazenda_id: 'f-pur', subcentro: 'Sanidade Animal — Vacinas e Medicamentos Veterinários', favorecido_id: 'agro-s', plano_conta_id: 'pl-vet' }));
        if (t === 'financeiro_lancamentos_v2' && (v === 'cadastrado' || v === 'parcelar')) return [{ id: 'l-ext', data_vencimento: '2026-10-20', data_competencia: '2026-10-20',
          descricao: 'PAGTO BOLETO AGRO SINTETICA INSUMOS — lançamento criado do extrato bancário com histórico comprido', valor: 491.64, financiamento_id: null, numero_documento: null }];
        return [];
      },
      /* NOTA-JA-LANCADA-01 — `v=jalancada`: 3 das 4 parcelas ja' lancadas (2 pagas, 1 programada, conciliada uma) num cadastro SEM CNPJ
         de nome comprido; a serie-irma de 1 centavo a mais; a 4a falta. Dados SINTETICOS. */
      rpc: (fn: string, a?: any) => fn === 'fn_bem_terceiro_registrar' ? { motivo: 'demonstracao', fornecedor: 'Agro Sintetica Insumos Agropecuarios Ltda', nf: '000.000.937',
          data: '2026-09-20', total: 1966.56, itens: lido.nota.itens.map((i, k) => ({ n: k + 1, descricao: i.descricao, quantidade: 1, valor: i.valorCent / 100 })) }
        : fn === 'fn_nota_ja_lancada' && (v === 'jalancada' || v === 'cancelados') ? [
        /* NOTA-CONTAS-NA-CRIACAO-01 D — `v=cancelados`: os mesmos, e mais 2 CANCELADOS desta nota no fim (selo cinza) */
        ...(v === 'cancelados' ? CANCELADOS_DA_NOTA : []),
        ...[['2026-10-20', 'realizado'], ['2026-11-20', 'realizado'], ['2026-12-20', 'programado']].map(([venc, st], i) => ({
          id: `jl-${i}`, vencimento: venc, pagamento: st === 'realizado' ? venc : null, competencia: '2026-09-15',
          descricao: `Medicamentos Bovinos Sinteticos com descricao bem comprida para o pior caso ${i + 1}/4`, valor_cent: 49164, status: st,
          conciliado: i === 0, financiamento_id: 'fin-x', numero_documento: null, fornecedor_id: 'sem-cnpj',
          fornecedor_nome: 'Cooperativa Agroindustrial Sintetica dos Produtores Rurais de Exemplo SA', fornecedor_por: 'nome',
          parcelas: [{ n: i + 1, dif_cent: 0, dif_dias: 0 }], por: ['valor'] })),
        { id: 'jl-irma', vencimento: '2026-10-20', valor_cent: 49165, status: 'realizado', conciliado: true, fornecedor_id: 'sem-cnpj',
          fornecedor_nome: 'Cooperativa Sintetica', fornecedor_por: 'nome', parcelas: [{ n: 1, dif_cent: 1, dif_dias: 0 }], por: ['valor'] },
      ]
        /* NOTA-CONTAS-NA-CRIACAO-01 C — `v=emparcela`: a nota SEM duplicata ja' lancada como UMA parcela de 4 (valor x 4 = a nota), achada
           pelo numero escrito de outro jeito ("NF_000.000.937"). Dados SINTETICOS. */
        /* D — `v=socancelados`: so' cancelados (a nota NAO esta' lancada; o rodape diz quantos) */
        : fn === 'fn_nota_ja_lancada' && v === 'socancelados' ? CANCELADOS_DA_NOTA
        /* NOTA-ENTREGA-FUTURA-01 (3) — `v=outranota`: o achado do mesmo fornecedor e valor JÁ COM OUTRA NF (o molde Pastoforma: a NF desta nota entra;
           o lançamento está com a remessa, NF 30.436). Nomes compridos para o pior caso. SINTÉTICOS. */
        /* NF-121332 (Chat 30/11 07:18) — `v=outracompra`: a compra de OUTRA NF do mesmo fornecedor (o nº só na 1/3; a 3/3 bate em valor e data com a
           parcela 1 desta nota): fica de fora, dita com o nº; as parcelas desta nota nascem com "Criar". SINTÉTICAS. */
        : fn === 'fn_nota_ja_lancada' && v === 'outracompra' ? [1, 2, 3].map((k) => ({ id: `jl-oc-${k}`, vencimento: `2026-${String(9 + k).padStart(2, '0')}-10`, pagamento: k === 1 ? '2026-10-13' : null,
            competencia: '2026-09-03', descricao: `Suplemento Sintetico Adensado com descricao comprida ${k}/3`, valor_cent: 210000, status: k === 1 ? 'realizado' : 'programado',
            conciliado: k === 1, financiamento_id: 'fin-outra-compra', numero_documento: k === 1 ? '119238' : null, fornecedor_id: 'agro-s', fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda',
            fornecedor_por: 'cnpj', parcelas: k === 3 ? [{ n: 1, dif_cent: 0, dif_dias: 0 }] : [], por: k === 3 ? ['valor', 'soma'] : ['soma'] }))
        : fn === 'fn_nota_ja_lancada' && v === 'outranota' ? [{ id: 'jl-outra', vencimento: '2026-10-20', pagamento: null, competencia: '2026-09-15',
          descricao: 'Medicamentos Bovinos Sinteticos com descricao bem comprida para o pior caso da remessa', valor_cent: 49164, status: 'programado',
          conciliado: false, financiamento_id: null, numero_documento: '000.030.436', fornecedor_id: 'agro-s', fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda',
          fornecedor_por: 'cnpj', parcelas: [{ n: 1, dif_cent: 0, dif_dias: 0 }], por: ['valor'] }]
        /* P95 — `v=irmas`: 4 parcelas soltas no cartao (a nota sem duplicata, R$ 9.583,00), o numero so' em duas; somam R$ 0,02 a menos
           que a nota. SINTETICAS. */
        : fn === 'fn_nota_ja_lancada' && v === 'irmas' ? [239576, 239573, 239575, 239574].map((valor_cent, i) => ({ id: `jl-irma-${i}`, vencimento: `2026-${String(10 + i).padStart(2, '0')}-10`.replace('2026-13', '2027-01'),
          pagamento: null, competencia: '2026-09-15', descricao: `Medicamentos Bovinos Sinteticos no cartão, lançado à mão com descrição comprida - ${i + 1}/4`, valor_cent,
          status: i < 2 ? 'realizado' : 'agendado', conciliado: false, financiamento_id: null, numero_documento: i >= 2 ? 'NF_000.000.937' : null, fornecedor_id: 'agro-s',
          fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda', fornecedor_por: 'cnpj', parcelas: [], por: i >= 2 ? ['numero', 'fracao'] : ['fracao'], fracao_n: 4 }))
        /* P128a — `v=diferenca`: a nota no sistema com DIFERENCA (o molde Ferri & Prado: o dia 4 depois, a 3ª com R$ 0,34 a mais), a 1ª
           conciliada, a 2ª com a nota já anexada (+1 arquivo), a 4ª programada e um irmão do parcelamento que SOBRA ("só no sistema"). SINTÉTICOS. */
        : fn === 'fn_nota_ja_lancada' && v === 'diferenca' ? [
          ...[['2026-10-24', 49164, 'realizado'], ['2026-11-24', 49164, 'realizado'], ['2026-12-24', 49198, 'programado'], ['2027-01-24', 49164, 'programado'], ['2027-02-24', 49164, 'programado']]
            .map(([venc, valor_cent, st], i) => ({ id: `jl-d${i}`, vencimento: venc, pagamento: st === 'realizado' ? venc : null, competencia: '2026-09-15',
              descricao: `Medicamentos Bovinos Sinteticos com descricao bem comprida para o pior caso ${i + 1}/5`, valor_cent, status: st, conciliado: i === 0,
              financiamento_id: 'fin-d', numero_documento: i === 0 ? 'NF 937' : null, fornecedor_id: 'agro-s', fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda',
              fornecedor_por: 'cnpj', parcelas: [], por: i === 0 ? ['numero'] : i === 1 ? ['chave'] : ['parcelamento'], parcela_n: i + 1,
              tem_esta_nota: i === 1, documentos: i === 1 ? 2 : i === 0 ? 1 : 0 })),
        ]
        /* Gabriel 29/10 08:26 — `v=lr` / `v=lr2`: os parcelados do LR (SINTÉTICOS, o mesmo desenho): 4 soltas SEM "k/N", 3 pagas (a 1ª conciliada) e
           1 programada, sem parcelamento. `lr`: "Parcela N - None" e uma com texto; `lr2`: a 1ª escrita à mão. A prévia é a do banco, simulada aqui. */
        : fn === 'fn_nota_ja_lancada' && (v === 'lr' || v === 'lr2') ? LR_DA_NOTA(v)
        /* Gabriel 29/10 10:38 — `v=gulart`: a nota de UMA parcela já lançada 1 de 1, PROGRAMADA (o molde Gulart & Cia, SINTÉTICO) */
        : fn === 'fn_nota_ja_lancada' && (v === 'gulart' || v === 'gulartlongo') ? GULART_DA_NOTA()
        : fn === 'fn_nota_ja_lancada' && v === 'm2' ? M2_DA_NOTA()
        : fn === 'fn_nota_ja_lancada' && v === 'avista' ? AVISTA_DA_NOTA()
        : fn === 'fn_nota_ja_lancada' && v === 'juros' ? JUROS_DA_NOTA()
        : fn === 'fn_nota_ja_lancada' && v === 'janela' ? JANELA_DA_NOTA()
        : fn === 'fn_nota_ja_lancada' && v === 'previsto' ? PREVISTO_DA_NOTA()
        /* DA-NOTA-CLASSIF-01 — a sugestão pelos itens (SINTÉTICA): `uma` = os 3 itens numa conta (outra que a de hoje: aparece o "usar"); `varias` = duas */
        : fn === 'fn_nota_itens_sugerir_conta' ? { ok: true, nota_id: 'nf-sintetica', tipo_operacao: '2-Saídas', itens: [1, 2, 3].map((n) => ({ item_id: `it-${n}`, n_item: n,
          plano_conta_id: q.get('sugestao') === 'varias' && n === 3 ? 'pl-lav' : 'pl-nut', subcentro: q.get('sugestao') === 'varias' && n === 3 ? 'Insumos Lavoura — Defensivos e Fertilizantes' : 'Nutrição Engorda',
          fonte: 'a', confianca: 'alta', porque: 'Já usado 4× neste cliente.', pede_ia: false })) }
        : fn === 'fn_nota_completar' && (v === 'lr' || v === 'lr2' || v === 'gulart' || v === 'gulartlongo' || v === 'm2' || v === 'avista' || v === 'previsto' || v === 'juros') ? completarDoLr(v, a)
        : fn === 'fn_nota_ja_lancada' && v === 'emparcela' ? [{ id: 'jl-p1', vencimento: '2026-10-20', pagamento: null, competencia: '2026-09-15',
          descricao: 'Medicamentos Bovinos Sinteticos — lançado à mão como uma parcela da nota', valor_cent: 49164, status: 'agendado', conciliado: false,
          financiamento_id: null, numero_documento: 'NF_000.000.937', fornecedor_id: 'agro-s', fornecedor_nome: 'Agro Sintetica Insumos Agropecuarios Ltda',
          fornecedor_por: 'cnpj', parcelas: [], por: ['numero'] }]
        /* P96a — a prévia da junção das 4 (a função do banco simulada): o efeito no DRE de passar a competência para a emissão */
        : fn === 'fn_parcelamento_juntar_lancamentos' && v === 'irmas' ? { ok: true, simulado: true, parcelas: 4, soma: 9582.98, descricao: 'Medicamentos Bovinos Sinteticos',
          safra_nova_codigo: '25/26-Pec', lista: [], efeito_por_mes: [{ mes: '2026-09', valor: 9582.98, parcelas: 4 }, { mes: '2026-10', valor: -2395.76, parcelas: -1 },
            { mes: '2026-11', valor: -2395.73, parcelas: -1 }, { mes: '2026-12', valor: -2395.75, parcelas: -1 }, { mes: '2027-01', valor: -2395.74, parcelas: -1 }] }
        /* P74 — os dias de vencimento do cartão SINTÉTICO (o mais frequente: 10) */
        : fn === 'fn_cartao_dias_de_vencimento' ? [{ dia: 10, lancamentos: 409, ultimo: '2026-10-10' }]
        : null,
    };
    const receita = async () => ({ ok: true as const, dados: { razaoSocial: v === 'longo' || q.get('nome60') ? lido.nota.emitente.nome : 'AGRO SINTETICA INSUMOS AGROPECUARIOS LTDA', fantasia: '',
      municipio: 'Campo Grande', uf: 'MS', logradouro: 'Rua das Flores', numero: '100', complemento: 'Sala 1', bairro: 'Centro', cep: '79000-000', matrizFilial: 'FILIAL' } });
    const PLANO = [
      { id: 'pl-nut', subcentro: 'Nutrição Engorda', centro_custo: 'Suplementação', grupo_custo: 'Nutrição', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
      { id: 'pl-vet', subcentro: 'Sanidade Animal — Vacinas e Medicamentos Veterinários', centro_custo: 'Sanidade', grupo_custo: 'Custeio Pecuário', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
      { id: 'pl-lav', subcentro: 'Insumos Lavoura — Defensivos e Fertilizantes', centro_custo: 'Insumos', grupo_custo: 'Custeio Lavoura', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'agricultura' },
      { id: 'pl-maq-agr', subcentro: 'Manutenção Máquinas Agricultura', centro_custo: 'Operações Mecanizadas', grupo_custo: 'Custeio Lavoura', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'agricultura' },
      { id: 'pl-maq-pec', subcentro: 'Manutenção Máquinas Pecuária', centro_custo: 'Máquinas', grupo_custo: 'Custeio Pecuário', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
    ] as any;
    const SAFRAS_N = [{ id: 's-soja', nome: 'Safra 26/27 Soja — Retiro Agricultura Sintético', ativa: true, codigo: '26/27-SOJ', escopo_negocio: 'agricultura' },
      /* Caso 3 — a safra da que ficou na c/c (a de antes) */
      { id: 's-soja-25', nome: 'Safra 25/26 Soja — Retiro Agricultura Sintético', ativa: true, codigo: '25/26-SOJ', escopo_negocio: 'agricultura' }] as any;
    const CONTAS_N = [{ id: 'sic', nome_conta: 'Sicredi Lavoura', banco: 'Sicredi', fazenda_id: 'f-pur', tipo_conta: null, codigo_conta: null, nome_exibicao: 'Sicredi Lavoura', agencia: null, numero_conta: null, conta_digito: null },
      /* P74 — um cartão SINTÉTICO para o "Cartão em N×" */
      { id: 'elo', nome_conta: 'Cartão Elo Exemplo', banco: null, fazenda_id: 'f-pur', tipo_conta: 'cartao', codigo_conta: null, nome_exibicao: 'Cartão Elo Exemplo', agencia: null, numero_conta: null, conta_digito: null }] as any;
    montar(<NotaFiscalDialog open onClose={() => {}} clienteId="cli" clienteNome="Cliente Exemplo"
      nota={{ arquivo, bytes, lido, doXml: { proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, emitente: lido.nota.emitente, resolucao, ocorrencias, arquivo } as any }}
      fazendas={[{ id: 'f-pur', nome: 'Faz. Sintetica', codigo: 'PUR' }] as any} contas={CONTAS_N} classificacoes={PLANO} safras={q.get('classif') ? [...SAFRAS_N, ...SAFRAS_DO_CLASSIF] : SAFRAS_N} fornecedores={fornecedores}
      onCriarFornecedor={async () => null} onCriarLancamento={async () => null} onAbrirNoLancamento={() => {}} onAbrirRegistrada={() => {}} onCriado={() => {}} consultarReceita={receita as any} />);
  };
  void montarNotaPdf();
} else if (tela === 'novo-da-nota') {
  /* P95 — "Novo a partir da nota" no pior caso de texto: uma nota lida, uma pela CHAVE DIGITADA (emissao e valor "—"), duas recusadas com
     o campo "Digitar a chave" (nome de arquivo comprido; PDF escaneado e nota sem chave) e o aviso do arquivo repetido. Dados SINTETICOS. */
  const montarNovoDaNota = async () => {
    const { jsPDF } = await import('jspdf');
    const { PAGINAS_DANFE_SINTETICO } = await import('@/lib/financeiro/nfe/__fixtures__/danfeSintetico');
    const { lerNota } = await import('@/lib/financeiro/nfe/lerNota');
    const { notaDaChaveDigitada, lidoDaChave } = await import('@/lib/financeiro/nfe/chaveDigitada');
    const { FRASE_NOTA_SEM_CHAVE, FRASE_PDF_SEM_TEXTO } = await import('@/lib/financeiro/nfe/danfe');
    const { NovoDeXmlDialog, arquivoPdfDaNota, fraseJaNaLista } = await import('@/components/financeiro-v2/NovoDeXmlDialog');
    const { notaDaNfseMunicipal } = await import('@/lib/financeiro/nfe/danfse');
    const { nfsePresidentePrudente } = await import('@/lib/financeiro/nfe/__fixtures__/nfseMunicipalSintetica');
    const nfseMunicipal: any = notaDaNfseMunicipal(nfsePresidentePrudente());
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [841.89, 595.28] });
    for (const it of PAGINAS_DANFE_SINTETICO[0]) { doc.setFontSize(Math.max(4, it.h * 1.15)); doc.text(it.str, it.x, 595.28 - it.y); }
    const bytes: ArrayBuffer = doc.output('arraybuffer');
    const lido: any = await lerNota(bytes);
    if (!lido.ok) { raiz.render(<div>{lido.frase}</div>); return; }
    const forn: any = { id: 'agro-s', nome: 'Agro Sintetica Insumos Agropecuarios Ltda', cpf_cnpj: '11.222.333/0004-24', fazenda_id: null, ativo: true, tipo_recebimento: null };
    const fazendas = [{ id: 'f-pur', nome: 'Faz. Sintetica', ie: '280000002' }];
    const linha = (id: string, nome: string, l: any) => {
      const resolucao = resolverEmitente(l.nota.emitente, [forn], null);
      const p: any = proporLancamento({ nota: l.nota, avisosDoLeitor: l.avisos, fazendas, emitente: resolucao, favorecidoId: resolucao.propostoId, ultima: null });
      const arquivo = arquivoPdfDaNota(bytes, nome);
      const doXml: any = { proposta: p.proposta, emitenteNome: l.nota.emitente.nome, emitenteDocumento: l.nota.emitente.documento, emitente: l.nota.emitente, resolucao, ocorrencias: [], arquivo };
      return { id, arquivoNome: nome, arquivoTamanho: bytes.byteLength, nota: l.nota, avisos: l.avisos, fazenda: p.proposta.fazendaId ? { ...fazendas[0], aliases: null } : null,
        recusa: null, lancada: false, doXml, jaLancados: 0, paraLancar: { arquivo, bytes, lido: l, doXml },
        /* como `montarLinhaDaNota` (NOTA-NOVA-MODAL-REAL: a tela lê `l.pelaChave`): sem isto a linha da chave digitada saía como lida — o nome
           do cadastro cortado com o title vazio (o nome da nota, que a chave não traz) e a emissão e o valor no lugar do "—" */
        pelaChave: l.pelaChave === true };
    };
    const r: any = notaDaChaveDigitada('5026 0911 2223 3300 0424 5501 0000 0009 3712 1753 8298');
    const LONGO = 'NOTA FISCAL ESCANEADA DO FORNECEDOR SINTETICO DE NOME BEM COMPRIDO 000.000.938 - copia digitalizada em baixa resolucao.pdf';
    const recusada = (id: string, nome: string, frase: string): any => ({ id, arquivoNome: nome, arquivoTamanho: 1000 + id.length, doXml: null, nota: null, avisos: [], fazenda: null,
      lancada: false, recusa: frase, paraDigitar: { arquivo: arquivoPdfDaNota(bytes, nome), bytes } });
    const linhas: any[] = [
      linha('l-lida', '000.000.937.pdf', lido),
      linha('l-chave', '000.000.939.pdf', lidoDaChave(r.nota, [{ largura: 841.89, altura: 595.28 }])),
      /* NFSE-MUNICIPAL-01 — a NFS-e da prefeitura sem chave nacional (sintetica, o layout de Presidente Prudente): o chip "sem chave · confira" */
      linha('l-nfse', 'NFSe-6001-servico.pdf', nfseMunicipal),
      recusada('l-escaneado', LONGO, FRASE_PDF_SEM_TEXTO),
      recusada('l-semchave', '46.995.pdf', FRASE_NOTA_SEM_CHAVE),
    ];
    /* NOTAS-RECEITA-CARD-SEMPRE-01 — `&receita=<estado>` põe o card da Receita na faixa (os 5 estados do mock; dados sintéticos) */
    const estadoPedido = new URLSearchParams(location.search).get('receita');
    const estados: Record<string, import('@/lib/fiscal/estadoDaReceita').EstadoDaReceita> = {
      sem_certificado: { tipo: 'sem_certificado' }, sem_busca: { tipo: 'sem_busca' },
      sem_novas: { tipo: 'sem_novas', ultimaBusca: '2026-11-27T10:23:00Z' }, com_notas: { tipo: 'com_notas', notas: 128, ultimaBusca: '2026-11-27T10:23:00Z' },
      parada: { tipo: 'parada', motivo: 'cadeia', desde: '2026-11-27T10:35:00Z', voltaEm: null, validoAte: null, notas: 128 },
      /* BLOQUEIO-01 — o 656: pausada (âmbar) com a lista abrível */
      pausada: { tipo: 'parada', motivo: 'bloqueio', desde: '2026-11-27T16:45:00Z', voltaEm: '2026-11-27T17:45:00Z', validoAte: null, notas: 128 },
    };
    montar(<NovoDeXmlDialog open onClose={() => {}} clienteId="cli" fazendas={[{ id: 'f-pur', nome: 'Faz. Sintetica' }]} fornecedores={[forn]}
      onAbrirLancamento={() => {}} onAbrirNota={() => {}} lancadas={new Set()} linhasIniciais={linhas} avisoInicial={`${fraseJaNaLista(LONGO)} ${fraseJaNaLista('46.995.pdf')}`}
      estadoReceita={estadoPedido ? estados[estadoPedido] : undefined} podeCadastrarCertificado onCadastrarCertificado={() => {}} onNotasDaReceita={() => {}}
      /* NOTAS-MANIFESTACAO-90D-01 — `&manifestar=amb|verm`: o chip do card (âmbar / vermelho), com o maior texto possível */
      manifestarReceita={q.get('manifestar') === 'amb' ? { texto: '999 a manifestar', urgente: false, onAbrir: () => {} }
        : q.get('manifestar') === 'verm' ? { texto: '999 vencem em 15 dias', urgente: true, onAbrir: () => {} } : null} />);
  };
  void montarNovoDaNota();
} else if (tela === 'regra-fazenda') {
  /* FIN-REGRA-VARIAVEL-FAZENDA-01 — o modal de correção: 17 lançamentos SINTÉTICOS fora da regra (4 parcelas da vacina com sugestão; o adubo
     conciliado SEM sugestão; o E-Social e o Seguro Vida 1/12…7/12 do custo FIXO com a conta administrativa; um em mês fechado), nomes longos
     (o pior caso de texto). `v=recusa`: a prévia do banco recusa (mês fechado). */
  const montarRegra = async () => {
    const { CorrecaoRegraFazendaDialog } = await import('@/components/financeiro-v2/CorrecaoRegraFazenda');
    const { lerPendentes } = await import('@/lib/financeiro/regraFazenda');
    g.__bancoBancada = { rpc: (fn: string, a: any) => fn !== 'fn_lancamentos_trocar_fazenda' ? null : v === 'recusa'
      ? { ok: false, simulado: true, linhas: [], recusas: ['Vacina Sintetica Polivalente de Nome Comprido 2/5 (24/06/2026): 06/2026 fechado: reabra o mês para trocar'] }
      : { ok: true, simulado: true, linhas: (a.p_ids ?? []).map((id: string) => ({ id })), recusas: [] } };
    /* FIN-REGRA-MODAL-02 (b) — as contas administrativas de custo fixo do plano (nomes longos: o pior caso) e o clique da linha */
    const contasAdm = [{ id: 'pl-enc-adm', subcentro: 'Encargos Sociais Administrativo' }, { id: 'pl-seg-adm', subcentro: 'Seguros Administrativo' },
      { id: 'pl-tax-adm', subcentro: 'Taxas e Impostos Administrativos' }, { id: 'pl-long-adm', subcentro: 'Contabilidade Juridico e Consultoria Sintetica Administrativo de Nome Longo' }];
    const doCliente = v === 'vera' || v === 'nj';
    raiz.render(<CorrecaoRegraFazendaDialog clienteId="cli" fazendas={doCliente ? FAZENDAS_DO_CLIENTE[v] : FAZENDAS_DA_REGRA}
      pendentes={lerPendentes(doCliente ? PENDENTES_DO_CLIENTE(v) : PENDENTES_DA_REGRA())} contasAdm={contasAdm}
      onAbrirLancamento={() => {}} onClose={() => {}} />);
  };
  void montarRegra();
} else if (tela === 'trocar-fornecedor') {
  /* FORN-TROCAR-LOTE-01 — o "Trocar fornecedor" da lista: o resumo de 4.851 lancamentos SINTETICOS saindo de 40 fornecedores de nome
     longo (a lista rola dentro do quadro), com os avisos (conciliados, meses fechados, OC) — o pior caso de texto */
  const montarTroca = async () => {
    const { TrocarFornecedorDialog } = await import('@/components/financeiro-v2/TrocarFornecedorDialog');
    const origens = Array.from({ length: 40 }, (_, i) => ({ id: `o${i}`, nome: `Fornecedor Sintetico de Nome Bem Comprido Numero ${i + 1} Comercio de Insumos Agropecuarios Ltda`, lancamentos: 300 - i * 7, soma: 99999.99 - i }));
    g.__bancoBancada = { rpc: (fn: string) => fn === 'fn_lancamentos_trocar_favorecido' ? { ok: true, simulado: true, sem_destino: true, lancamentos: 4851, soma: 1234567.89,
      origens, meses_fechados: [{ fazenda: 'Faz. Exemplo', ano_mes: '2024-03' }, { fazenda: 'Faz. Exemplo Dois', ano_mes: '2024-04' }], meses_fechados_lancamentos: 37,
      conciliados: 1234, ligados_a_oc: 12, ja_no_destino: 0, cancelados: 3, operacao_id: null } : null };
    raiz.render(<TrocarFornecedorDialog clienteId="cli" ids={['x']} onClose={() => {}} />);
  };
  void montarTroca();
} else if (tela === 'conferir-rateio') {
  /* RATEIO-HIGINO-01 — o "Conferir rateio": 23 itens SINTÉTICOS da conta comum (a forma de nov/26: 3 fazendas, rótulo R_D15, um pago, um
     sem rótulo ligado) + 2 "outros do mês"; descrições longas (o pior caso de texto) */
  const montarRateio = async () => {
    const { ConferirRateioDialog } = await import('@/components/financeiro-v2/ConferirRateioDialog');
    const fazs = ['faz-1', 'faz-2', 'faz-3'];
    const itens = Array.from({ length: 25 }, (_, i) => ({
      id: `it-${i}`, descricao: i % 4 === 0 ? `Item Sintetico de Descricao Bem Comprida Numero ${i + 1} Conta de Energia Eletrica da Sede` : `Item ${i + 1}`,
      fazenda_id: fazs[i % 3], plano_conta_id: i % 2 ? 'pc-1' : 'pc-2', valor: 12345.67 + i * 101.01, data_vencimento: `2026-11-${String(5 + (i % 20)).padStart(2, '0')}`,
      data_competencia: '2026-11-01', numero_documento: i >= 23 ? 'R_Folha' : 'R_D15', tipo_documento: 'Recibo',
      status_transacao: i === 1 ? 'realizado' : 'programado', data_pagamento: i === 1 ? '2026-11-05' : null, conciliado_em: null,
    }));
    g.__bancoBancada = { from: (t: string) => (t === 'financeiro_lancamentos_v2' ? itens : []), rpc: () => null };
    raiz.render(<ConferirRateioDialog clienteId="cli" nomeDaConta="Conta Comum Sintetica de Nome Longo"
      pagamento={{ id: 'pag', descricao: 'Rateio D15 Sintetico', valorCent: 99999999, vencimento: '2026-11-16', contaDestinoId: 'cc', status: 'programado', dataPagamento: null }}
      fazendas={[{ id: 'faz-1', codigo: 'F1', nome: 'Faz. Um' }, { id: 'faz-2', codigo: 'F2', nome: 'Faz. Dois' }, { id: 'faz-3', codigo: 'ADM', nome: 'Administrativo' }]}
      contasDoPlano={[{ id: 'pc-1', subcentro: 'Comunicação e Energia Pecuária Sintetica', centro_custo: 'Administração', tipo_operacao: '2-Saídas' },
        { id: 'pc-2', subcentro: 'Contab. Jurídico e Consult. Pecuária', centro_custo: 'Administração', tipo_operacao: '2-Saídas' }]}
      criarItem={async () => null} onClose={() => {}} onGravou={() => {}} />);
  };
  void montarRateio();
} else if (tela === 'plano-contas') {
  /* P172 — Cadastros › Plano de Contas (dado SINTÉTICO, `dados/planoContas.ts`); `&perfil=cliente` = o cliente (só leitura, sem ações) */
  if (q.get('perfil') === 'cliente') g.__clienteBancada = { clienteAtual: { id: 'cli', nome: 'Cliente Bancada' }, clientes: [{ id: 'cli', nome: 'Cliente Bancada' }],
    isAdmin: false, perfil: 'financeiro', loading: false, setClienteAtual: () => {}, resumoClientes: false, setResumoClientes: () => {} };
  g.__bancoBancada = {
    from: (t: string, e: any) => t === 'financeiro_plano_contas' ? PLANO_DE_CONTAS.filter((x) => e.eq.ativo !== true || x.ativo)
      : t === 'financeiro_dividendos' ? DIVIDENDOS_DO_PLANO : [],
    rpc: (fn: string) => fn.startsWith('fn_subcentro_cliente_') ? { antes: { lancamentos_vivos: 12 }, depois: {}, recusa: null, lancamentos_tocados: 7 } : null,
  };
  montar(<FinV2PlanoContasTab onAbrirDividendos={() => {}} />);
} else if (tela === 'patrimonio') {
  /* PATR-01 PR B — Cadastros › Patrimônio: a tela real com a API em memória (`dados/patrimonio.ts`, SINTÉTICO); o modal do bem se abre
     pelo clique na linha (os cenários do gate) */
  const montarPatrimonio = async () => {
    const { PatrimonioTela } = await import('@/components/patrimonio/PatrimonioTela');
    const { PatrimonioApiProvider } = await import('@/hooks/usePatrimonio');
    const { API_PATRIMONIO, FAZENDAS_PATRIMONIO } = await import('./dados/patrimonio');
    g.__fazendaBancada = { fazendas: FAZENDAS_PATRIMONIO, fazendaAtual: null, isGlobal: true, fazendaId: '__global__' };
    montar(<PatrimonioApiProvider api={API_PATRIMONIO}><PatrimonioTela /></PatrimonioApiProvider>);
  };
  void montarPatrimonio();
} else if (tela === 'patrimonio-lancamento') {
  /* LANC-PATRIMONIO-VINCULO-01 — o "Patrimônio" do rodapé do Editar lançamento: o pedaço REAL num rodapé da largura do modal (95%), com a
     API em memória (`dados/patrimonioLancamento.ts`, SINTÉTICO) por `caso=`; `aba=ligar|criar` abre o minimodal já aberto */
  const montarPatrimonioDoLancamento = async () => {
    const { PatrimonioDoLancamento } = await import('@/components/patrimonio/PatrimonioDoLancamento');
    const { apiDaBancada } = await import('./dados/patrimonioLancamento');
    const caso = q.get('caso') ?? 'sem_bem';
    const aba = q.get('aba');
    montar(
      <div className="flex h-screen items-end justify-center bg-muted">
        <div className="mb-4 flex h-[40px] w-[95vw] items-center gap-2 border-t bg-card px-3" data-testid="rodape-da-bancada">
          <button type="button" className="h-[22px] shrink-0 rounded border px-[9px] text-[10px]">Documentos (1)</button>
          <PatrimonioDoLancamento lancamentoId="L1" clienteId="cli" descricao="Inversor 2000W Curral Pasto 23" valor={caso === 'contrato' ? 42000 : 3480}
            fornecedor="Fornecedor X Comércio de Materiais Elétricos" fazendaRotulo="FAZ-A" nota="000.013.262" api={apiDaBancada(caso)} onAbrirBem={() => {}}
            abertoEm={aba === 'ligar' || aba === 'criar' ? aba : undefined} />
          <div className="flex-1" />
          <button type="button" className="h-[26px] shrink-0 rounded border px-3 text-[11px]">Cancelar</button>
          <button type="button" className="h-[26px] shrink-0 rounded bg-primary px-3 text-[11px] text-primary-foreground">Salvar</button>
        </div>
      </div>,
    );
  };
  void montarPatrimonioDoLancamento();
} else if (tela === 'folha') {
  /* FOLHA-01 · PR B (telas) — Financeiro › Folha de pagamento: a tela real com a API em memória (`dados/folha.ts`, SINTÉTICO nas formas do
     proto: `v=nj` 89 funcionários / 157 pendências, `v=vera` 12 / 28); `aba=` e `func=` entram como o ↗ do lançamento; `ok=0` = sem a folha */
  const montarFolha = async () => {
    const { FolhaTela } = await import('@/components/folha/FolhaTela');
    const { FolhaApiProvider } = await import('@/hooks/useFolha');
    const { FolhaMesApiProvider } = await import('@/hooks/useFolhaMes');
    const { apiDaFolha, apiDaFolhaMes, FAZENDAS_DA_FOLHA, fichaCadastroDaFolha } = await import('./dados/folha');
    const { FichaCadastroApiProvider } = await import('@/hooks/useFichaCadastro');
    g.__fazendaBancada = { fazendas: FAZENDAS_DA_FOLHA, fazendaAtual: null, isGlobal: true, fazendaId: '__global__' };
    const forma = q.get('v') === 'vera' ? 'vera' : 'nj';
    const abaQ = q.get('aba');
    const aba = abaQ === 'historico' || abaQ === 'pendencias' || abaQ === 'mes' || abaQ === 'ferias' ? abaQ : 'funcionarios';
    const func = q.get('func');
    const entrada = { aba, funcionarioId: func, voltarAoLancamento: q.get('voltar') === '1' ? () => {} : null };
    /* FOLHA-TELAS-03: `mes=confere` = a folha do mês em que tudo bate; `mes=confirmada` = a já confirmada (o Reabrir) */
    const casoMes = q.get('mes');
    const apiMes = apiDaFolhaMes(forma, casoMes === 'confere' ? 'tudo_confere' : casoMes === 'confirmada' ? 'confirmada' : 'normal');
    montar(
      <FolhaApiProvider api={apiDaFolha(forma, { folhaOk: q.get('ok') !== '0' })}>
        <FichaCadastroApiProvider api={fichaCadastroDaFolha()}>
          <FolhaMesApiProvider api={apiMes}><FolhaTela entrada={entrada} /></FolhaMesApiProvider>
        </FichaCadastroApiProvider>
      </FolhaApiProvider>,
    );
  };
  void montarFolha();
} else if (tela === 'folha-lancamento') {
  /* FOLHA-01 · PR B (telas) — o "Funcionário" do rodapé do Editar lançamento: o pedaço REAL num rodapé da largura do modal (95%), ao lado do
     Patrimônio de mentira; `caso=ligado|sem`; `aba=ligar` abre o minimodal */
  const montarFolhaDoLancamento = async () => {
    const { FuncionarioDoLancamento } = await import('@/components/folha/FuncionarioDoLancamento');
    const { FolhaApiProvider } = await import('@/hooks/useFolha');
    const { apiDaFolha } = await import('./dados/folha');
    const lanc = q.get('caso') === 'ligado' ? 'lanc-ligado' : 'lanc-sem';
    montar(
      <FolhaApiProvider api={apiDaFolha('nj')}>
        <div className="flex h-screen items-end justify-center bg-muted">
          <div className="mb-4 flex h-[40px] w-[95vw] items-center gap-2 border-t bg-card px-3" data-testid="rodape-da-bancada">
            <button type="button" className="h-[22px] shrink-0 rounded border px-[9px] text-[10px]">Documentos (1)</button>
            <button type="button" className="h-[22px] shrink-0 rounded border px-[9px] text-[10px]">Patrimônio</button>
            <FuncionarioDoLancamento lancamentoId={lanc} clienteId="cli" onAbrirFuncionario={() => {}} />
            <div className="flex-1" />
            <button type="button" className="h-[26px] shrink-0 rounded border px-3 text-[11px]">Cancelar</button>
            <button type="button" className="h-[26px] shrink-0 rounded bg-primary px-3 text-[11px] text-primary-foreground">Salvar</button>
          </div>
        </div>
      </FolhaApiProvider>,
    );
  };
  void montarFolhaDoLancamento();
} else if (tela === 'caixa-boletos') {
  /* BOLETO-DDA-API-01 D1c (a) — a caixa de boletos: o modal real com a API e o leitor em memória (`dados/caixaBoletos.ts`, SINTÉTICO);
     o gate solta os PDFs pelo input (o conteúdo é o nome: o leitor da bancada lê por ele) */
  const montarCaixa = async () => {
    const { CaixaDeBoletosDialog } = await import('@/components/financeiro-v2/CaixaDeBoletosDialog');
    const { API_CAIXA_BANCADA, PARCELA_BANCADA, LER_CAIXA_BANCADA, API_ENTRADA_BANCADA, API_ENTRADA_BANCADA_SEM_ENDERECO, HOJE_DA_BANCADA } = await import('./dados/caixaBoletos');
    /* FOLHA-NA-CAIXA-01: o banco da folha em memória; `caso=folha_aplicada` = o documento já aplicado (o Desfazer) */
    const { apiDaFolhaDaBancada, DIVIDIR_DA_BANCADA } = await import('./dados/folhaDaCaixa');
    /* FOLHA-RESUMO-CONTADOR-01: o banco do resumo em memória (`caso=resumo_ok` sem pendência; `caso=resumo_aplicado` = o Desfazer) */
    const { apiDoResumoDaBancada } = await import('./dados/resumoDoContador');
    const folha = { api: apiDaFolhaDaBancada(q.get('caso') === 'folha_aplicada', q.get('caso') === 'folha_completar'), dividir: DIVIDIR_DA_BANCADA, resumo: apiDoResumoDaBancada(q.get('caso')) };
    /* BOLETO D3c: `caso=sem_endereco` = o cliente sem endereço (o "Gerar"). D3d: o "hoje" fixo (o antigo não muda com o dia) e o
       "Lançar nota" presente (a tela de Lançamentos); `caso=sem_lancar` = a caixa aberta do Editar lançamento (sem o "Lançar nota") */
    const entrada = q.get('caso') === 'sem_endereco' ? API_ENTRADA_BANCADA_SEM_ENDERECO : API_ENTRADA_BANCADA;
    const aoLancarNota = q.get('caso') === 'sem_lancar' ? undefined : () => {};
    /* CAIXA-VINCULAR-01: os lançamentos SINTÉTICOS do Vincular — perto de cada linha um já PAGO de mesmo CNPJ/valor (a linha mostra
       "já pago em…" + "Anexar"), e a lista do modal no pior caso (nomes e descrições no teto, valores altos, todos os status);
       `caso=valor` = o programar recusa por valor diferente (o minimodal da confirmação) */
    const lancBancada = (i: number, o: Record<string, unknown> = {}) => ({
      id: `lv${i}`, descricao: i % 2 ? 'Locação de copiadora e cópias excedentes do mês de janeiro de 2025 · contrato 0042' : `Parcela ${i}/12`,
      fornecedor: i % 3 ? 'União Indústria de Suplementação Animal Ltda — Filial Campo Grande' : 'ST Repro', documento: '12345678000190',
      valor: 9_999_999.99 - i, vencimento: '2026-12-10', pagamento: i % 2 ? '2026-12-08' : null, status: ['previsto', 'programado', 'realizado', 'conciliado'][i % 4],
      conta: 'Sicredi Cooperativa 0812 · conta corrente 99999-9', ...o });
    const vincular = {
      perto: async (_c: string, lidos: readonly { valor: number | null; vencimento: string | null; documento: string | null; nome: string | null }[]) => ({ ok: true as const,
        valor: lidos.filter((l) => l.valor != null && l.vencimento).map((l, i) => lancBancada(100 + i, { valor: l.valor, vencimento: l.vencimento,
          documento: l.documento ?? '12345678000190', fornecedor: l.nome ?? 'ST Repro', status: 'realizado', pagamento: l.vencimento })) }),
      lista: async () => ({ ok: true as const, valor: Array.from({ length: 16 }, (_, i) => lancBancada(i)) }),
      vinculo: { documentoDoArquivo: async () => ({ ok: true as const, valor: null }), cancelarDocumento: async () => ({ ok: true as const, valor: true as const }) },
      /* CAIXA-VINCULAR-01 (Gabriel 09:04): o alvo no pior caso (nomes e descrição no teto, 3 documentos anexados) */
      alvos: async (_c: string, ids: readonly string[]) => ({ ok: true as const, valor: ids.map((id, i) => ({ ...lancBancada(200 + i, { id }),
        fazenda: 'Fazenda Santa Bárbara do Rio Pardo — Retiro Velho', documentos: ['NF 000.122.048', 'boleto', 'comprovante'] })) }),
    };
    const parcela = q.get('caso') === 'valor' ? { ...PARCELA_BANCADA, programar: async (_b: string, _l: string, aceitar: boolean) => ({ ok: true as const, dados: aceitar
      ? { ok: true as const, jaEstava: false, mudaValor: true }
      : { ok: false as const, motivo: 'valor_diferente', frase: 'O documento é R$ 9.999.999,99 e o lançamento R$ 9.000.000,00.', valorDocumento: 9_999_999.99, valorLancamento: 9_000_000 } }) } : PARCELA_BANCADA;
    montar(<CaixaDeBoletosDialog clienteId="cli" clienteNome="Cliente Bancada" api={API_CAIXA_BANCADA} parcela={parcela} ler={LER_CAIXA_BANCADA}
      entrada={entrada} hoje={HOJE_DA_BANCADA} aoLancarNota={aoLancarNota} aoFechar={() => {}} folha={folha} intervaloMs={0} vincular={vincular} />);   /* CAIXA-ATUALIZAR-01: a bancada não relê sozinha (a medição é estável) */
  };
  void montarCaixa();
} else if (tela === 'declaracao-orgao') {
  /* REBANHO-ORGAO-01 F3 — a "Declaração ao órgão" (a tela REAL) com a API e o leitor do PDF em memória (`dados/declaracaoOrgao.ts`,
     SINTÉTICO). `&v=vazia` = nenhum PDF lido (IAGRO "—", declarar apagado com o motivo) */
  const montarDeclaracao = async () => {
    const { DeclaracaoOrgao } = await import('@/components/rebanho/orgao/DeclaracaoOrgaoTab');
    const { apiDaDeclaracao, LER_PDF_DA_BANCADA, HOJE_DA_DECLARACAO } = await import('./dados/declaracaoOrgao');
    const { contabilEmMemoria, CONTABIL_DA_BANCADA } = await import('@/lib/contabil/contabilFicticio');
    montar(<DeclaracaoOrgao clienteId="cli" clienteNome="Cliente Bancada" api={apiDaDeclaracao(q.get('v') === 'vazia')} lerPdf={LER_PDF_DA_BANCADA} contabil={contabilEmMemoria(CONTABIL_DA_BANCADA)}
      hoje={HOJE_DA_DECLARACAO} />);
  };
  void montarDeclaracao();
} else if (tela === 'anexar-boletos-caixa') {
  /* BOLETO D1d — o "Anexar vários boletos" com a coluna "Na caixa" (as parcelas gravadas e a caixa em memória, `dados/anexarBoletosCaixa.ts`) */
  const montarAnexar = async () => {
    const { AnexarBoletosDialog } = await import('@/components/financeiro-v2/AnexarBoletosDialog');
    const { PARCELAS_BANCADA, LANCAMENTOS_BANCADA, API_ANEXAR_BANCADA, LER_ANEXAR_BANCADA } = await import('./dados/anexarBoletosCaixa');
    montar(<AnexarBoletosDialog subtitulo="6 parcelas" parcelas={PARCELAS_BANCADA} onConfirmar={async () => null} onFechar={() => {}}
      naCaixa={{ clienteId: 'cli', lancamentos: LANCAMENTOS_BANCADA, api: API_ANEXAR_BANCADA, ler: LER_ANEXAR_BANCADA }} />);
  };
  void montarAnexar();
} else if (tela === 'notas-receita' || tela === 'notas-receita-menu' || tela === 'notas-receita-casar') {
  const notaM = (o: Partial<import('@/lib/fiscal/manifestacao').NotaAManifestar>): import('@/lib/fiscal/manifestacao').NotaAManifestar => ({ chave: '1'.repeat(44), titularId: null,
    numero: '12345', emitente: 'Agropecuária Modelo Comércio de Insumos e Defensivos Agrícolas Ltda', valor: 21900, emissao: '2026-11-05', prazo: '2027-02-03', faltam: 13,
    decisao: null, decisaoEm: null, observacao: null, situacao: 'sem_decisao', ...o });
  const MANIFESTACAO_BANCADA: import('@/lib/fiscal/manifestacao').ManifestacaoApi = {
    ler: async () => ({ ok: true, valor: { quem: null, notas: [notaM({}),
      notaM({ chave: '2'.repeat(44), numero: '8801', emitente: 'Posto Rodovia Ltda', valor: 1243.73, emissao: '2026-11-18', prazo: '2027-02-16', faltam: 80, situacao: 'decidida_no_sistema', decisao: 'nao_realizada', observacao: 'contador avisado' }),
      notaM({ chave: '3'.repeat(44), numero: '3110', emitente: 'Cooperativa Exemplo', valor: 9999999.99, emissao: '2026-11-21', prazo: '2027-02-19', faltam: 83 })] } }),
    registrar: async () => null, desfazer: async () => null, gravarQuem: async () => null,
  };
  /* NOTAS-RECEITA-A1-01 F3.4 MÍNIMA — a lista "Notas da Receita" (o modal real com dados SINTÉTICOS, `dados/notasReceita.ts`) e o "+ Novo ▾"
     com o selo de boletos + notas (D2) */
  const montarReceita = async () => {
    const { NotasDaReceitaDialog } = await import('@/components/fiscal/NotasDaReceitaDialog');
    const { NovoMenuLancamentos } = await import('@/components/financeiro-v2/NovoMenuLancamentos');
    const { DADOS_RECEITA_BANCADA, DADOS_RECEITA_CURTA } = await import('./dados/notasReceita');
    if (tela === 'notas-receita-menu') {
      montar(<div className="flex justify-end p-6"><NovoMenuLancamentos boletosPedemAcao={3} notasDaReceita={12} onEmBranco={() => {}} onDaNota={() => {}} onDosBoletos={() => {}} /></div>);
      return;
    }
    /* UI-LARGURA-FIXA-01 — `v=curta`: o 2º cliente (poucas notas, nomes curtos): a divisão tem de ser a mesma */
    montar(<NotasDaReceitaDialog clienteNome={v === 'curta' ? 'Vera' : 'Cliente Bancada'} dados={v === 'curta' ? DADOS_RECEITA_CURTA : DADOS_RECEITA_BANCADA} carregando={false} erro={null} aoFechar={() => {}}
      aoLancar={() => {}} aoVincular={async () => null} lerXml={async () => '<nfeProc/>'}
      /* NOTA-IGNORAR-01 — ignorar/desfazer sintéticos (nada grava) */
      ignorar={{ ignorar: async () => null, desfazer: async () => null }}
      /* NOTAS-MANIFESTACAO-90D-01 — a aba "A manifestar" com a api SINTÉTICA (nome comprido, valor no teto, as 3 situações; nada grava) */
      manifestacao={{ clienteId: 'cli', api: MANIFESTACAO_BANCADA }} abaInicial={q.get('aba') === 'a_manifestar' ? 'a_manifestar' : undefined}
      /* NOTAS-RECEITA-SEM-LANCAMENTO-01 — a prévia SINTÉTICA do "Registrar bem" (2 itens, nome comprido, valor no teto) */
      registrarBem={async () => ({ ok: true, motivo: 'comodato', fornecedor: 'Distribuidora de Combustível Exemplo de Nome Comprido Ltda', nf: '117573',
        data: '2026-11-02', total: 99999999.99, itens: [{ n: 1, descricao: 'BOMBA DE ABASTECIMENTO COMUM COM BICO AUTOMÁTICO E MEDIDOR DIGITAL', quantidade: 2, valor: 7000 },
          { n: 2, descricao: 'TANQUE AÉREO 15.000 L', quantidade: 1, valor: 99992999.99 }] })} />);
    /* NOTA-RECEITA-CASAR-01 — o quadro "pode já estar lançada" aberto pelo "Lançar" da nota com 3 candidatos */
    if (tela === 'notas-receita-casar') {
      const abrir = () => {
        const linha = [...document.querySelectorAll('[data-testid="receita-linha"]')].find((tr) => tr.textContent?.includes('44.871'));
        const botao = linha?.querySelector<HTMLButtonElement>('[data-testid="receita-lancar"]');
        if (botao) botao.click(); else setTimeout(abrir, 100);
      };
      setTimeout(abrir, 300);
    }
  };
  void montarReceita();
} else if (tela === 'contabilidade') {
  /* CONTADOR-CONTATOS-01 — Cadastros › Contabilidade com o banco em memória (SINTÉTICO): escritório + 4 contatos (1 inativo, 1 sem e-mail) */
  void (async () => {
    const { Contabilidade } = await import('@/components/contabil/ContabilidadeTela');
    const { contabilEmMemoria, CONTABIL_DA_BANCADA } = await import('@/lib/contabil/contabilFicticio');
    montar(<Contabilidade clienteId="cli" clienteNome="Cliente Bancada" api={contabilEmMemoria(CONTABIL_DA_BANCADA)} />);
  })();
} else if (tela === 'produtores') {
  /* FISCAL onda 1 (a) — Cadastros › Produtores: a tela real com a API em memória (`dados/produtores.ts`, SINTÉTICO); a prévia de cada
     gravação se monta a partir do pedido e nada grava */
  const montarProdutores = async () => {
    const { ProdutoresTela } = await import('@/components/fiscal/ProdutoresTela');
    const { ProdutoresApiProvider } = await import('@/hooks/useProdutores');
    const { API_PRODUTORES, FAZENDAS_PRODUTORES } = await import('./dados/produtores');
    g.__fazendaBancada = { fazendas: FAZENDAS_PRODUTORES, fazendaAtual: null, isGlobal: true, fazendaId: '__global__' };
    /* NOTAS-RECEITA-A1-01 F2 — a aba Certificado: `&cert=1` = um ativo (SINTÉTICO) que vence em 20 dias + a trilha, visto pelo gestor (o bloco
       de subir aparece); `&cert=1&recusa=1` = a recusa de não-A1 escrita junto do botão. A tela dos produtores não lê o perfil: nada muda nas outras cenas. */
    if (q.get('cert') === '1') {
      const ate = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
      g.__clienteBancada = { clienteAtual: { id: 'cli', nome: 'Cliente Bancada', perfil: 'gestor_cliente' }, clientes: [{ id: 'cli', nome: 'Cliente Bancada' }], isAdmin: false, perfil: 'gestor_cliente', loading: false };
      g.__bancoBancada = { ...(g.__bancoBancada ?? {}),
        from: (t: string) => (t === 'fiscal_certificados' ? [{ id: 'cert-sint', situacao: 'ativo', documento: '52998224725',
          emissor: 'AC SINTETICA DE TESTE DA BANCADA RFB v5', numero_serie: '0a1b2c', impressao_digital: 'ab12cd34ef567890'.padEnd(64, '0'),
          valido_de: '2026-01-01T00:00:00+00:00', valido_ate: `${ate}T00:00:00+00:00`, enviado_em: '2026-11-13T10:00:00+00:00' }]
          : t === 'fiscal_certificados_trilha' ? [
            { id: 3, acao: 'trocou', em: '2026-11-13T10:00:00Z', motivo: null }, { id: 2, acao: 'recusado_upload', em: '2026-11-12T10:00:00Z', motivo: 'nao_a1' },
            { id: 1, acao: 'subiu', em: '2026-01-02T10:00:00Z', motivo: null }] : []),
        funcao: () => ({ data: null, error: { message: 'non-2xx', context: new Response(JSON.stringify({ ok: false, recusa: 'nao_a1',
          frase: 'Este arquivo não é um certificado A1: não traz a chave. Certificado em cartão ou token (A3) não funciona aqui: é preciso um A1 (arquivo .pfx ou .p12).' }), { status: 422 }) } }),
      };
    }
    const { contabilEmMemoria, CONTABIL_DA_BANCADA } = await import('@/lib/contabil/contabilFicticio');
    /* CADASTROS-PADRAO-01 — a tabela do IBGE SINTÉTICA (o pior caso: o nome mais longo do Brasil na lista de MS, para medir o gatilho) */
    const MUNICIPIOS_SINT = [
      { cod_ibge: '5002704', nome: 'Campo Grande', uf: 'MS' }, { cod_ibge: '5003207', nome: 'Corumbá', uf: 'MS' },
      { cod_ibge: '5099999', nome: 'Município Sintético de Nome Bem Comprido do Mato Grosso do Sul', uf: 'MS' },
      { cod_ibge: '5103403', nome: 'Cuiabá', uf: 'MT' }, { cod_ibge: '3541406', nome: 'Presidente Prudente', uf: 'SP' },
    ];
    const bancoAntes = g.__bancoBancada;
    g.__bancoBancada = { ...(bancoAntes ?? { rpc: () => null }),
      from: (t: string, e: any) => (t === 'municipios_ibge' ? MUNICIPIOS_SINT.filter((m) => m.uf === e?.eq?.uf) : bancoAntes?.from ? bancoAntes.from(t, e) : []) };
    montar(<ProdutoresApiProvider api={API_PRODUTORES}><ProdutoresTela contabil={contabilEmMemoria(CONTABIL_DA_BANCADA)}
      modoInicial={q.get('modo') === 'editar' ? 'editar' : 'ver'} /></ProdutoresApiProvider>);
  };
  void montarProdutores();
} else if (tela === 'lcdpr-conferencia') {
  /* LIVRO-CAIXA-ONDA2 · I3 — a conferência do LCDPR de outro sistema com o nosso livro (arquivo e livro SINTÉTICOS, lcdprSintetico.ts):
     `&grupo=<divergente|coincidencia|arquivo|sistema|bate>` abre o grupo; `&outro=1` = arquivo de outro CPF (para e não compara) */
  const montarConferencia = async () => {
    const { ConferenciaLcdpr } = await import('@/components/fiscal/ConferenciaLcdpr');
    const { ARQUIVO_SINTETICO, CPF_SINTETICO, SISTEMA_SINTETICO } = await import('@/lib/fiscal/lcdpr/lcdprSintetico');
    montar(<div className="h-full overflow-auto p-2"><ConferenciaLcdpr sistema={SISTEMA_SINTETICO}
      cpfDoProdutor={q.get('outro') === '1' ? '22233344405' : CPF_SINTETICO} ano={2026}
      textoInicial={ARQUIVO_SINTETICO} nomeInicial="LCDPR_2026_produtor_exemplo_exportado_do_outro_sistema.txt" /></div>);
  };
  void montarConferencia();
} else if (tela === 'livro-caixa') {
  /* LIVRO CAIXA F2 — Financeiro › Fiscal › Livro Caixa: os produtores da `dados/produtores.ts` (SINTÉTICO) e o resumo do L1 imitado (pior caso:
     valores no teto, nome de contrato longo). `&entregue=1` = o exercício entregue (faixa + Reabrir); sem ele, aberto. */
  const montarLivro = async () => {
    const { LivroCaixaTela } = await import('@/components/fiscal/LivroCaixaTela');
    const { ProdutoresApiProvider } = await import('@/hooks/useProdutores');
    const { API_PRODUTORES } = await import('./dados/produtores');
    const entregue = q.get('entregue') === '1';
    const mes = (m: number) => ({ ano_mes: `2025-${String(m).padStart(2, '0')}`, receita: 987654321.98, saidas: 876543210.99, custeio: 765432109.87, investimento: 111111101.12 });
    const RESUMO = {
      ano: 2025, produtor: { id: 'x', nome: 'Produtor' },
      totais: { receita: 9876543210.98, custeio: 7654321098.76, investimento: 1111111111.11, outras_saidas: 0, resultado: 1111111001.11, linhas: 1234 },
      meses: Array.from({ length: 12 }, (_, i) => mes(i + 1)),
      fora: { linhas: 345, entradas: 35109182.07, saidas: 29716837.51 },
      pendencias: { sem_imovel: { linhas: 830, entradas: 1, saidas: 1 }, confirmar: { linhas: 69, valor: 1 }, participante_sem_documento: { linhas: 37, participantes: 12, valor: 1 },
        sem_participante: 0, vencidos_em_aberto: 3, produtor_sem_endereco: true,
        imoveis_sem_nirf: [{ fazenda_id: 'a', nome: 'Imóvel Alfa' }, { fazenda_id: 'b', nome: 'Imóvel Beta com um nome comprido de exemplo' }], imoveis_sem_ie: [] },
      obrigacao: { ano: 2025, receita: 9876543210.98, limite: 4800000, pct: 324.4, obrigado: true, perto: false },
    };
    g.__bancoBancada = {
      from: (t: string) => (t === 'financiamentos' ? [
        { id: 'fin1', descricao: 'Custeio pecuário Banco Exemplo contrato com um nome bem comprido 667001023007', numero_contrato: '667001023007', status: 'ativo',
          financeiro_contas_bancarias: { titular_documento: '52998224725' } },
        { id: 'fin2', descricao: 'Investimento curral', numero_contrato: '237729', status: 'ativo', financeiro_contas_bancarias: { titular_documento: '52998224725' } },
        { id: 'fin3', descricao: 'Contrato sem tomador', numero_contrato: '111', status: 'ativo', financeiro_contas_bancarias: { titular_documento: null } },
        { id: 'fin4', descricao: 'De outro produtor', numero_contrato: '222', status: 'ativo', financeiro_contas_bancarias: { titular_documento: '11144477735' } }] : []),
      rpc: (fn: string, a: { p_financiamento_id?: string }) => (fn === 'fn_fiscal_livro_caixa_resumo' ? RESUMO
        : fn === 'fn_lcdpr_exercicio_situacao' ? { travado: entregue, pode_reabrir: true, entrega: entregue ? { id: 'e1', entregue_em: '2026-05-29', recibo: '12.34.56.78.90-12' } : null, reaberturas: [] }
        : fn === 'fn_financiamento_saldo' ? (a?.p_financiamento_id === 'fin2' ? { aplica_saldo: false, saldo: 0 } : { aplica_saldo: true, saldo: 9876543.21 })
        : null),
    };
    montar(<ProdutoresApiProvider api={API_PRODUTORES}><LivroCaixaTela /></ProdutoresApiProvider>);
  };
  void montarLivro();
} else if (tela === 'saldo-inicial') {
  /* REBANHO-INICIAL-EDITAR-01 — Cadastros › Fazendas e pastos › Rebanho inicial: o cartão e o Editar do saldo inicial (dado SINTÉTICO).
     O caso do erro: a lista chega DEPOIS do 1º render (vazia → cheia); partida jan/2024 com preço e os janeiros 2025/2026 do fechamento.
     O Editar tem de abrir e gravar jan/2024; a prévia mostra antes × depois. Nada grava (onSetSaldo vazio). */
  const montarSaldo = async () => {
    const { SaldoInicialForm } = await import('@/components/SaldoInicialForm');
    const L = (ano: number, categoria: any, quantidade: number, pesoMedioKg: number, precoKg?: number) => ({ ano, mes: 1, categoria, quantidade, pesoMedioKg, precoKg });
    const SALDOS = [
      L(2024, 'mamotes_m', 120, 106.85, 14.5), L(2024, 'touros', 9, 650, 10.2), L(2024, 'mamotes_f', 140, 108.97, 13.9), L(2024, 'novilhas', 130, 380, 12.1), L(2024, 'vacas', 210, 468.31, 11.05),
      L(2025, 'mamotes_m', 150, 110), L(2025, 'novilhas', 160, 390), L(2025, 'vacas', 260, 470),
      L(2026, 'mamotes_m', 208, 106.85), L(2026, 'novilhas', 217, 450), L(2026, 'vacas', 313, 468.31),
    ];
    const Caixa = () => {
      const [lista, setLista] = React.useState<any[]>([]);
      React.useEffect(() => { const t = setTimeout(() => setLista(SALDOS), 50); return () => clearTimeout(t); }, []);
      return <div className="p-4 w-[300px]"><SaldoInicialForm saldosIniciais={lista} onSetSaldo={() => {}} alwaysVisible totalLancamentos={0} /></div>;
    };
    montar(<Caixa />);
  };
  void montarSaldo();
} else if (tela === 'central-oc') {
  /* OC-LISTA-LAYOUT-01 (mock v2 aprovado 01/12) — Produção › Operações Comerciais, a LISTA (a tela REAL, CentralOperacoesComerciais), dado
     SINTÉTICO: 14 abates com o NÚMERO da OC (nunca o id), contraparte de nome longo (corta com o title), a CATEGORIA em todos os casos
     (1 · "A + B" · "misto (N)" · sem lote "—"), Kg méd. com 2 casas, as pílulas dos 3 eixos. `&faz=1` = a lateral numa fazenda (sem a
     coluna Faz). Nada grava. */
  const montarCentral = async () => {
    const { CentralOperacoesComerciais } = await import('@/components/operacao-comercial/central/CentralOperacoesComerciais');
    const CLI = { id: 'cli', nome: 'Cliente Bancada', perfil: 'admin_agroinblue' };
    g.__clienteBancada = { clienteAtual: CLI, clientes: [CLI], isAdmin: true, perfil: 'admin_agroinblue', loading: false };
    const FAZ = [{ id: 'fz1', nome: 'Faz. Pureza Exemplo', codigo: 'PUR', cliente_id: 'cli' }, { id: 'fz2', nome: 'Faz. Retiro Exemplo', codigo: 'RET', cliente_id: 'cli' },
      { id: 'fz3', nome: 'Faz. Indaiá Exemplo', codigo: 'IND', cliente_id: 'cli' }];
    if (new URLSearchParams(location.search).get('faz') === '1') g.__fazendaBancada = { fazendas: FAZ, fazendaAtual: FAZ[0], isGlobal: false, fazendaId: 'fz1' };
    const CP = [['c1', 'Frigorífico Exemplo Campo Grande Ltda — unidade Rodovia BR-163'], ['c2', 'Frigorífico Exemplo Naviraí S.A.'],
      ['c3', 'Cooperativa Exemplo dos Produtores de Carne do Bolsão Sul-mato-grossense'], ['c4', 'Frigorífico Exemplo Paranaíba']];
    const CATS: string[][] = [['vacas'], ['bois'], ['bois', 'vacas'], ['novilhas'], ['bois', 'vacas', 'novilhas'], ['vacas'], ['bois'],
      ['bois', 'vacas', 'novilhas', 'touros', 'garrotes'], ['touros'], ['vacas'], ['novilhas', 'vacas'], ['bois'], [], ['vacas']];
    const OPS = CATS.map((c, i) => ({ id: `oc${String(i).padStart(2, '0')}-0000-0000-0000-000000000000`, numero: 63 - i, versao: 1,
      data_operacao: `2026-${String(11 - Math.floor(i / 4)).padStart(2, '0')}-${String(28 - (i % 4) * 7).padStart(2, '0')}`, tipo_operacao: 'abate',
      contraparte_id: CP[i % 4][0], fazenda_id: FAZ[i % 3].id, status_comercial: i % 3 === 0 ? 'programada' : 'fechada', rascunho: i % 7 === 6,
      entrega_encerrada: i % 2 === 1, qtd_negociada: c.length ? 30 + i * 7 : null, peso_total_negociado_kg: null,
      valor_acordado: c.length ? 99999.99 + i * 23456.78 : null, valor_total: null, modelo_financeiro: 'titulo' }));
    const LOTES = OPS.flatMap((o, i) => CATS[i].map((cat, k) => ({ operacao_id: o.id, qtd_negociada: 10 + k * 3, peso_medio_negociado_kg: 498.37 + i * 11.11 + k,
      criterio_valor: 'informado', valor_informado: 1000, categoria_negociada: cat })));
    g.__bancoBancada = {
      from: (t: string) => (t === 'zoo_operacoes_comerciais' ? OPS : t === 'fazendas' ? FAZ
        : t === 'financeiro_fornecedores' ? CP.map(([id, nome]) => ({ id, nome, nome_fantasia: null, cpf_cnpj: null, ativo: true, aliases_norm: [], fundido_em_id: null }))
        : t === 'vw_oc_operacao_liquidacao' ? OPS.map((o, i) => ({ operacao_id: o.id, estado_liquidacao: ['liquidada', 'aberta', 'parcial'][i % 3], base: 1000,
          total_liquidado_valido: 500, despesas_pendentes: i % 5 === 0 ? 1234.56 : 0 }))
        : t === 'vw_oc_lotes_recebimento' ? OPS.map((o, i) => ({ operacao_id: o.id, estado_recebimento: i % 2 ? 'parcial' : 'recebido' }))
        : t === 'zoo_operacao_lotes' ? LOTES : []),
      rpc: () => null,
    };
    montar(<CentralOperacoesComerciais />);
  };
  void montarCentral();
} else if (tela === 'fazendas') {
  /* FAZENDA-CADASTRO-01 · F1a/F1b — Cadastros › Fazendas e pastos (a tela REAL, V2Fazendas), dado SINTÉTICO com nomes de exemplo:
     `&f=lista` = o Global (a lista de fazendas + a composição de hoje embaixo); `&f=cadastro` = a aba Cadastro de uma fazenda.
     Casos: uma fazenda com PIQUETES (o pai 120 ha + 2 piquetes de 60: a área conta 120, nunca 240), uma com diferença de área, uma inativa,
     uma sem pasto (linha com "—", nunca zero), a unidade administrativa (linha à parte), nome comprido (corta com o title). Nada grava. */
  const modo = new URLSearchParams(location.search).get('f') ?? 'lista';
  const CLI = { id: 'cli', nome: 'Cliente Bancada', perfil: 'admin_agroinblue' };
  g.__clienteBancada = { clienteAtual: CLI, clientes: [CLI], isAdmin: true, perfil: 'admin_agroinblue', loading: false };
  const F = (id: string, nome: string, codigo: string, status = 'ativa') => ({ id, nome, codigo, codigo_importacao: codigo, cliente_id: 'cli', owner_id: 'u1',
    tem_pecuaria: true, status_operacional: status });
  const FAZENDAS = [F('f1', 'Santa Clara', 'SCL'), F('f2', 'Boa Vista do Retiro de Cima das Três Barras', 'BVT'), F('f3', 'Retiro Novo', 'RNV'),
    F('f4', 'Água Limpa', 'ALP', 'inativa'), F('f5', 'Lagoa Seca', 'LGS'), F('f6', 'Administrativo', 'ADM')];
  /* NOVA-FAZENDA-01 (30/11): `&f=so-adm` = o cliente NOVO, só com a ADM automática — a ficha dela com o "+ Fazenda" no cabeçalho */
  const soAdm = modo === 'so-adm';
  /* CAD-FAZENDAS-02 — `globalThis.__casoFazendas`: o caso REAL injetado SÓ pelo script de foto (arquivo fora do repositório) */
  const CASOF: any = g.__casoFazendas ?? null;
  if (CASOF) { CLI.nome = CASOF.cliente.nome; FAZENDAS.splice(0, FAZENDAS.length, ...CASOF.fazendas.map((f: any) => ({ ...f, cliente_id: 'cli' }))); }
  const ADM = { ...FAZENDAS[5], tem_pecuaria: false, eh_administrativa: true };
  /* VALOR-TERRA-01 — com o caso real, `&abrir=<código>` abre a ficha daquela fazenda */
  const abrir = new URLSearchParams(location.search).get('abrir');
  const atual = soAdm ? ADM : modo === 'cadastro' ? (FAZENDAS.find((f) => abrir && (f.codigo === abrir || f.codigo_importacao === abrir)) ?? FAZENDAS[0])
    : { id: '__global__', nome: 'Global', owner_id: '' };
  g.__fazendaBancada = { fazendas: soAdm ? [ADM] : FAZENDAS, fazendaAtual: atual, isGlobal: modo === 'lista', fazendaId: atual.id,
    setFazendaAtual: () => {}, reloadFazendas: async () => {}, criarFazenda: async () => null };
  const P = (id: string, fazenda: string, nome: string, ha: number, tipo: string, mais: Record<string, unknown> = {}) => ({ id, fazenda_id: fazenda, cliente_id: 'cli',
    nome, lote_padrao: null, area_produtiva_ha: ha, tipo_uso: tipo, qualidade: null, entra_conciliacao: true, ativo: true, observacoes: null, ordem_exibicao: 0,
    data_inicio: '2024-01-01', data_fim: null, grupo_id: null, posse: null, created_at: '2024-01-01', updated_at: '2024-01-01', ...mais });
  const PASTOS = [
    P('p01', 'f1', 'P 01', 61.2, 'cria'), P('p02', 'f1', 'P 02', 67.3, 'cria'), P('p03', 'f1', 'P 03', 120, 'cria', { grupo_id: 'g3' }),
    P('p3a', 'f1', 'Piquete 3A', 60, 'cria', { grupo_id: 'g3' }), P('p3b', 'f1', 'Piquete 3B', 60, 'cria', { grupo_id: 'g3' }),
    P('p04', 'f1', 'P 04', 76.1, 'recria'), P('p05', 'f1', 'P 05', 60, 'reforma_pecuaria'), P('prl', 'f1', 'Reserva', 78, 'reserva'),
    P('pbf', 'f1', 'Sede e estradas', 54, 'benfeitorias'), P('pdv', 'f1', '⚠️ Divergência do Campeiro', 0, 'divergencia'),
    P('b1', 'f2', 'B 01', 300, 'cria'), P('b2', 'f2', 'B 02', 243.5, 'recria'), P('b3', 'f2', 'B 03', 300, 'engorda', { posse: 'arrendada_de_terceiro' }),
    P('r1', 'f3', 'R 01', 1500, 'recria'), P('r2', 'f3', 'R 02', 875.02, 'engorda'), P('r3', 'f3', 'Lavoura', 500, 'agricultura'),
    P('a1', 'f4', 'A 01', 515.5, 'cria'),
  ];
  const GRUPOS = [{ id: 'g3', nome: 'P 03', pasto_origem_id: 'p03', ativo: true, cliente_id: 'cli' }];
  const C = (fazenda_id: string, mais: Record<string, unknown>) => ({ id: `cad-${fazenda_id}`, fazenda_id, cliente_id: 'cli', municipio: null, estado: null, car: null,
    nirf: null, ccir: null, ie: null, roteiro: null, area_total_ha: null, matricula_conferida_em: null, area_pecuaria_ha: null, area_agricultura_ha: null,
    area_app_ha: null, area_reserva_ha: null, area_benfeitorias_ha: null, area_outras_ha: null, area_produtiva_ha: null, ...mais });
  const CADASTROS = [
    C('f1', { municipio: 'Rio Verde de Mato Grosso', estado: 'MS', car: null, nirf: '1.234.567-8', ie: '28.867.397-2', roteiro: null, area_total_ha: 576.6,
      matricula_conferida_em: '2026-08-22T12:00:00Z' }),
    C('f2', { municipio: 'Coxim', estado: 'MS', car: 'MS-5003207-1A2B3C4D5E6F7A8B9C0D1E2F3A4B5C6D', nirf: '2', ccir: '950.123.456.789-0', ie: '28.123.456-7', roteiro: 'BR-163, km 720', area_total_ha: 843.5 }),
    C('f3', { municipio: 'Bataguassu', estado: 'MS', car: 'MS-5002704-FFEEDDCCBBAA99887766554433221100', nirf: '4', ie: '5', roteiro: 'MS-395', area_total_ha: 2890.32 }),
    C('f4', { municipio: 'Camapuã', estado: 'Mato Grosso do Sul', area_total_ha: 515.5 }),
  ];
  const cache = (fazenda_id: string, ano_mes: string, cab: number[], fonte = 'fechamento') => cab.map((saldo_final, i) => ({ fazenda_id, cliente_id: 'cli',
    cenario: 'realizado', ano_mes, categoria_id: `c${i}`, saldo_final, fonte_oficial_mes: fonte }));
  /* o saldo inicial do ano (janeiro): SCL ▲ (verde), BVT e RNV ▼ (vermelho) — a regra do rebanho no ano */
  const jan = (fazenda_id: string, ini: number[]) => ini.map((saldo_inicial, i) => ({ fazenda_id, cliente_id: 'cli', cenario: 'realizado', ano_mes: '2026-01',
    categoria_id: `c${i}`, saldo_inicial, saldo_final: saldo_inicial, fonte_oficial_mes: 'fallback_movimentacao' }));
  const CACHE = [...jan('f1', [500, 480]), ...jan('f2', [720, 520]), ...jan('f3', [1400, 1300]), ...cache('f1', '2026-09', [500, 520]), ...cache('f1', '2026-10', [510, 521]), ...cache('f1', '2026-11', [515, 520], 'projecao'),
    ...cache('f2', '2026-10', [700, 512]), ...cache('f3', '2026-09', [1500, 1193])];
  const LOT: Record<string, { pasto_id: string; area_ha: number; ua: number }[]> = {
    f1: [{ pasto_id: 'p01', area_ha: 61.2, ua: 44 }, { pasto_id: 'p02', area_ha: 67.3, ua: 54.5 }, { pasto_id: 'p03', area_ha: 120, ua: 93.6 }, { pasto_id: 'p04', area_ha: 76.1, ua: 92.8 }],
    f2: [{ pasto_id: 'b1', area_ha: 300, ua: 282 }, { pasto_id: 'b2', area_ha: 243.5, ua: 228.9 }, { pasto_id: 'b3', area_ha: 300, ua: 600 }],
    f3: [{ pasto_id: 'r1', area_ha: 1500, ua: 1680 }, { pasto_id: 'r2', area_ha: 875.02, ua: 980 }],
  };
  const GEOS = ['p01', 'p02', 'p03', 'p3a', 'p3b', 'p04', 'prl', 'pbf', 'b1', 'b2', 'r1', 'a1'].map((pasto_id) => ({ pasto_id, fazenda_id: PASTOS.find((p) => p.id === pasto_id)?.fazenda_id }));
  const MAPA: Record<string, number> = { p01: 61.05, p02: 67.1, p03: 116.4, p04: 76, prl: 77.6, pbf: 53.4 };
  const TRILHA = [
    { created_at: '2026-08-22T14:00:00Z', usuario_id: 'u1', via: null, acao: 'editou', resumo: null, dados_anteriores: { area_total_ha: 560, matricula_conferida_em: null },
      dados_novos: { area_total_ha: 576.6, matricula_conferida_em: '2026-08-22T12:00:00Z' } },
    { created_at: '2026-02-10T10:00:00Z', usuario_id: null, via: 'sistema:notas-fazenda', acao: 'editou', resumo: 'IE vazia → 28.867.397-2 · pela nota do destinatário',
      dados_anteriores: null, dados_novos: null },
  ];
  if (CASOF) {
    PASTOS.splice(0, PASTOS.length, ...CASOF.pastos); GRUPOS.splice(0, GRUPOS.length, ...CASOF.grupos); CADASTROS.splice(0, CADASTROS.length, ...CASOF.cadastros);
    GEOS.splice(0, GEOS.length, ...CASOF.geos); CACHE.splice(0, CACHE.length);
  }
  g.__bancoBancada = {
    from: (t: string, e: any) => {
      const daFaz = (ls: any[]) => (e.eq.fazenda_id ? ls.filter((l) => l.fazenda_id === e.eq.fazenda_id) : ls);
      if (CASOF && t === 'saldos_iniciais') return CASOF.saldos.map((fazenda_id: string) => ({ fazenda_id, quantidade: 1 }));
      if (t === 'pastos') return daFaz(PASTOS);
      if (t === 'pasto_grupos') return GRUPOS;
      if (t === 'fazenda_cadastros') return daFaz(CADASTROS);
      if (t === 'fazenda_geometrias') return e.eq.tipo === 'area_fazenda' ? [] : daFaz(GEOS);
      if (t === 'saldos_iniciais') return daFaz([{ fazenda_id: 'f1', ano: 2024, mes: 1, quantidade: 609 }, { fazenda_id: 'f2', ano: 2024, mes: 1, quantidade: 900 }]);
      if (t === 'zoot_mensal_cache') return daFaz(CACHE);
      if (t === 'chuvas') return daFaz([{ fazenda_id: 'f1', data: '2026-01-10', milimetros: 42 }, { fazenda_id: 'f1', data: '2026-02-03', milimetros: 18.5 },
        { fazenda_id: 'f1', data: '2026-03-01', milimetros: 0 }]);
      if (t === 'fazenda_infraestruturas') return daFaz([{ fazenda_id: 'f1', geometria: { type: 'Point', coordinates: [-54.8437, -18.9241] } }]);
      if (t === 'audit_log') return e.eq.fazenda_id === 'f1' ? TRILHA : [];
      if (t === 'profiles') return [{ user_id: 'u1', nome: 'Consultor Exemplo' }];
      return [];
    },
    rpc: (fn: string, a: any) => {
      if (fn === 'fn_lotacao_do_mes') return LOT[a.p_fazenda_id] ?? [];
      /* VALOR-TERRA-01 — 3 avaliações INVENTADAS (laudo 2022 · pesquisa 2024 · consultor 2026) + 6% a.a.; a resposta tem a forma da RPC do lote */
      if (fn === 'fn_terra_do_cliente') return { ok: true, fazendas: 4, avaliadas: 1, valor_total: 111748800, valor_ha_medio: 24000 };
      if (fn === 'fn_terra_projecao_definir') return { ok: true, simulado: a.p_simular, antes: 6, depois: a.p_pct };
      if (fn === 'fn_terra_avaliacao_gravar') {
        const mat = Number(CADASTROS.find((c: any) => c.fazenda_id === a.p_fazenda)?.area_total_ha ?? 1000);
        const vh = Number(a.p_avaliacao?.valor_ha ?? 0);
        return { ok: true, simulado: a.p_simular, cria_terra: false, base: a.p_avaliacao?.fonte_tipo === 'vtn_itr' ? 'terra_nua' : a.p_avaliacao?.base, valor_ha: vh, area_ha: mat, valor_total: Math.round(vh * mat * 100) / 100 };
      }
      if (fn === 'fn_terra_da_fazenda') {
        const mat = Number(CADASTROS.find((c: any) => c.fazenda_id === a.p_fazenda_id)?.area_total_ha ?? 1000);
        const AV = [{ id: 't1', data: '2022-06-15', valor_ha: 18000, area_ha: Math.round((mat - 56.2) * 100) / 100, base: 'terra_formada', fonte_tipo: 'laudo', fonte: 'Laudo Eng. Exemplo', observacao: 'laudo para o banco (custeio)' },
          { id: 't2', data: '2024-03-10', valor_ha: 21500, area_ha: mat, base: 'terra_formada', fonte_tipo: 'pesquisa_regional', fonte: 'Pesquisa de corretores da região', observacao: null },
          { id: 't3', data: '2026-02-20', valor_ha: 24000, area_ha: mat, base: 'terra_formada', fonte_tipo: 'estimativa_consultor', fonte: null, observacao: 'oferta de vizinho a 25 mil/ha, pasto formado' }]
          .map((x) => ({ ...x, valor_total: Math.round(x.valor_ha * x.area_ha * 100) / 100 }));
        const vig = (ano: number) => AV.filter((x) => Number(x.data.slice(0, 4)) <= ano).slice(-1)[0] ?? null;
        const anos = [2022, 2023, 2024, 2025, 2026].map((ano) => { const v = vig(ano); return { ano, tipo: 'historico', valor_ha: v?.valor_ha ?? null, valor_total: v?.valor_total ?? null }; })
          .concat([1, 2, 3, 4, 5].map((n) => { const vh = Math.round(24000 * 1.06 ** n * 100) / 100; return { ano: 2026 + n, tipo: 'projecao', valor_ha: vh, valor_total: Math.round(vh * mat * 100) / 100 }; }));
        return { ok: true, matricula_ha: mat, valorizacao_anual_pct: 6, valorizacao_definida_em: '2026-02-20', ano_atual: 2026, avaliacoes: AV, anos };
      }
      if (fn === 'fn_pastos_area_comparar') return PASTOS.filter((p) => p.fazenda_id === a.p_fazenda)
        .map((p) => ({ pasto_id: p.id, nome: p.nome, area_mapa_ha: MAPA[p.id] ?? null, n_poligonos: MAPA[p.id] ? 1 : 0 }));
      return null;
    },
  };
  const montarFazendas = async () => {
    const { V2Fazendas } = await import('@/v2/pages/V2Fazendas');
    /* UI-PADRAO-01 — na bancada a fazenda vem pela URL (`f=`): a ficha abre direto, sem a ida ao Global da entrada da tela */
    montar(<V2Fazendas abrirNaLista={false} />);
  };
  void montarFazendas();
} else if (tela === 'pastos') {
  /* FECH-ROTACAO-01 fatia 2 — Cadastros › Pastos (a tela REAL) com o modo "Grupos": dado SINTÉTICO, nomes de exemplo; um grupo de 3
     piquetes (P10A/B/C), um de nome longo com 4 pastos, um inativo e pastos soltos. O banco responde a prévia do `fn_pasto_grupo_salvar`
     a partir do pedido (a frase do banco, a área somada), sem gravar nada. */
  /* PASTOS-CAD-02 — `globalThis.__casoPastos`: o caso REAL injetado SÓ pelo script de foto (`fotoPastosFicha.mjs --caso <json>`, arquivo fora do
     repositório): a fazenda, os pastos, o mapa, a lotação e a matrícula. Sem ele, o dado SINTÉTICO de sempre (nada de cliente no repositório). */
  const CASO: any = g.__casoPastos ?? null;
  const FAZ = CASO ? CASO.fazenda : { id: 'f1', nome: 'Faz. Exemplo Sintética', codigo: 'EXS', cliente_id: 'cli', tem_pecuaria: true };
  g.__fazendaBancada = { fazendas: [FAZ], fazendaAtual: FAZ, isGlobal: false, fazendaId: FAZ.id };
  /* o `canEdit('pastos')` lê o perfil de `clienteAtual` (o padrão da bancada não traz): sem ele a tela abre só para leitura */
  const CLI = { id: 'cli', nome: 'Cliente Bancada', perfil: 'admin_agroinblue' };
  g.__clienteBancada = { clienteAtual: CLI, clientes: [CLI], isAdmin: true, perfil: 'admin_agroinblue', loading: false };
  const pasto = (id: string, nome: string, area: number | null, tipo: string, grupo: string | null, ativo = true, ordem = 0) => ({
    id, fazenda_id: 'f1', cliente_id: 'cli', nome, lote_padrao: null, area_produtiva_ha: area, tipo_uso: tipo, qualidade: null, entra_conciliacao: true,
    ativo, observacoes: null, ordem_exibicao: ordem, data_inicio: null, data_fim: null, grupo_id: grupo, created_at: '2026-01-01', updated_at: '2026-01-01' });
  const PASTOS = [
    pasto('p10a', 'P10A', 21.4, 'recria', 'g1', true, 1), pasto('p10b', 'P10B', 22.9, 'recria', 'g1', true, 2), pasto('p10c', 'P10C', 20, 'recria', 'g1', true, 3),
    pasto('ta1', 'T-A1 Piquete da terminação', 10.25, 'engorda', 'g2', true, 4), pasto('ta2', 'T-A2 Piquete da terminação', 11.5, 'engorda', 'g2', true, 5),
    pasto('ta3', 'T-A3 Piquete da terminação', 12, 'engorda', 'g2', true, 6), pasto('ta4', 'T-A4 Piquete da terminação', 9.75, 'engorda', 'g2', true, 7),
    pasto('p11', 'P11', 35.5, 'cria', null, true, 8), pasto('p13', 'P13 Retiro do córrego de baixo', 1234.56, 'cria', null, true, 9),
    pasto('p14', 'P14', 18, 'vedado', null, true, 10), pasto('p15', 'P15 velho', 9, 'recria', null, false, 11),
    /* PASTO-FICHA-01 PR B — o PAI do grupo P10 (a origem do grupo): na lista ele vem com os piquetes P10A/B/C embaixo e a área = a soma */
    pasto('p10', 'P10', 65.1, 'recria', null, true, 0),
  ];
  /* PASTO-FICHA-01 PR B — o que a ficha acrescenta (SINTÉTICO): forrageira, implantação, avaliação, suporte e lotação do mês fechado */
  const FORR: Record<string, [string, string | null]> = {
    p10: ['fo1', '2019-03-01'], p10a: ['fo1', '2019-03-01'], p11: ['fo2', '2008-01-01'], p13: ['fo3', null], ta1: ['fo4', '2023-11-01'], p14: ['fo2', '2015-10-01'],
  };
  for (const x of PASTOS) { const f = FORR[x.id]; Object.assign(x, { forrageira_principal_id: f?.[0] ?? null, forrageira_implantada_em: f?.[1] ?? null }); }
  if (CASO) PASTOS.splice(0, PASTOS.length, ...CASO.pastos);
  const MES_HOJE = new Date().toISOString().slice(0, 7);
  const [aH, mH] = MES_HOJE.split('-').map(Number);
  const MES_FECHADO = `${mH === 1 ? aH - 1 : aH}-${String(mH === 1 ? 12 : mH - 1).padStart(2, '0')}`;
  const FICHA_BANCADA = {
    catalogo: [
      ...[['fo1', 'Braquiarão — Marandu'], ['fo2', 'Humidícola — comum'], ['fo3', 'Mombaça'], ['fo4', 'Capim-elefante — BRS Capiaçu, de corte e silagem'],
        ['fo5', 'Estilosantes Campo Grande']].map(([id, nome], i) => ({ id, nome, lista: 'forrageira', grupo: 'Braquiárias', cliente_id: null, apelidos: [], ordem: i })),
      ...['Plano (0–3%)', 'Suave ondulado (3–8%)', 'Ondulado (8–20%)'].map((nome, i) => ({ id: `re${i}`, nome, lista: 'relevo', grupo: 'Relevo', cliente_id: null, apelidos: [], ordem: i })),
      ...['Arenoso', 'Médio', 'Argiloso'].map((nome, i) => ({ id: `tx${i}`, nome, lista: 'textura_solo', grupo: 'Textura', cliente_id: null, apelidos: [], ordem: i })),
      ...['Boa', 'Moderada', 'Ruim'].map((nome, i) => ({ id: `dr${i}`, nome, lista: 'drenagem', grupo: 'Drenagem', cliente_id: null, apelidos: [], ordem: i })),
      ...['Natural — árvores / capões', 'Artificial — sombrite'].map((nome, i) => ({ id: `so${i}`, nome, lista: 'sombra', grupo: 'Sombra', cliente_id: null, apelidos: [], ordem: i })),
      ...['Pasto', 'Pasto intensivo / irrigado', 'Confinamento'].map((nome, i) => ({ id: `si${i}`, nome, lista: 'sistema_pasto', grupo: 'pasto', cliente_id: null, apelidos: [], ordem: i })),
    ],
    cards: PASTOS.flatMap((x) => [{ ano_mes: MES_FECHADO, status: 'fechado', pasto_id: x.id }, { ano_mes: MES_HOJE, status: 'aberto', pasto_id: x.id }]),
    avaliacoes: [
      { pasto_id: 'p10', data_avaliacao: '2026-08-14', degradacao: 'leve' }, { pasto_id: 'p11', data_avaliacao: '2025-03-02', degradacao: 'moderada' },
      { pasto_id: 'p13', data_avaliacao: '2026-09-20', degradacao: 'forte' }, { pasto_id: 'ta1', data_avaliacao: '2026-10-01', degradacao: 'sem' },
      { pasto_id: 'p10a', data_avaliacao: '2026-08-14', degradacao: 'muito forte' },
    ],
    potencial: [{ pasto_id: 'p10', potencial_ua_ha: 1.6 }, { pasto_id: 'p11', potencial_ua_ha: 1.1 }, { pasto_id: 'p13', potencial_ua_ha: 0.8 }, { pasto_id: 'ta1', potencial_ua_ha: 2.4 }],
    lotacao: [{ pasto_id: 'p10', ua_ha: 1.42 }, { pasto_id: 'p11', ua_ha: 1.25 }, { pasto_id: 'p13', ua_ha: 0.55 }, { pasto_id: 'ta1', ua_ha: 1.95 }, { pasto_id: 'p14', ua_ha: 0.9 }],
  };
  const GRUPOS = [
    { id: 'g1', fazenda_id: 'f1', nome: 'P10', ativo: true, pasto_origem_id: 'p10' },
    { id: 'g2', fazenda_id: 'f1', nome: 'Terminação intensiva do retiro de cima', ativo: true },
    { id: 'g3', fazenda_id: 'f1', nome: 'Antigo rotacionado', ativo: false },
  ];
  const br = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  g.__bancoBancada = {
    from: (t: string, e: any) => (t === 'pastos' ? PASTOS : t === 'pasto_grupos' ? (CASO ? [] : GRUPOS)
      : t === 'fazenda_cadastros' && CASO ? [{ area_total_ha: CASO.matricula, matricula_conferida_em: CASO.conferida ? '2026-10-01' : null }]
      : t === 'catalogo_itens' ? FICHA_BANCADA.catalogo.filter((i) => !e?.eq?.lista || i.lista === e.eq.lista)
      : t === 'fechamento_pastos' ? FICHA_BANCADA.cards
      : t === 'pasto_condicoes' ? FICHA_BANCADA.avaliacoes.filter((a) => !e?.eq?.pasto_id || a.pasto_id === e.eq.pasto_id)
        .map((a, i) => ({ id: `av${i}`, cercas: 'bom', agua: 'regular', cochos: 'bom', invasoras: 'baixo', cupins: 'medio', erosao: 'sem', cobertura_pct: 85,
          suporte_aguas_ua_ha: 1.6, suporte_seca_ua_ha: 1.0, avaliador: 'Exemplo', observacoes: null, ...a }))
      : t === 'fazenda_infraestruturas' ? (e?.eq?.pasto_id === 'p10' ? [{ id: 'i1', tipo: 'bebedouro', nome: 'Bebedouro do P10', observacao: 'pilheta de alvenaria' },
        { id: 'i2', tipo: 'cocho', nome: 'Cocho coberto 1', observacao: '18 m lineares' }] : [])
      : t === 'patrimonio_bem_pastos' ? [{ pasto_id: 'p10' }] : []),
    rpc: (fn: string, a: any) => {
      if (CASO && fn === 'fn_pastos_potencial_no_mes') return [];
      if (CASO && fn === 'fn_lotacao_do_mes') return a.p_ano_mes === CASO.mes ? CASO.lotacao : [];
      if (CASO && fn === 'fn_pastos_area_comparar') return CASO.mapa;
      if (fn === 'fn_pastos_potencial_no_mes') return FICHA_BANCADA.potencial;
      if (fn === 'fn_lotacao_do_mes') return FICHA_BANCADA.lotacao;
      if (fn === 'fn_pasto_reformas') return a.p_pasto === 'p10' ? [{ bem_id: 'b1', data: '2019-03-01', descricao: 'Reforma do P10 (gradagem + Marandu)',
        area_no_pasto_ha: 64.3, custo_rs: 96450, rs_ha: 1500, contabil_rs: 41200 }] : [];
      /* PASTO-FICHA-01 PR B — a ficha (SINTÉTICA) do pasto pedido */
      if (fn === 'fn_pasto_ficha') {
        const x = PASTOS.find((y) => y.id === a.p_pasto) ?? PASTOS[0];
        const f = FORR[x.id];
        return { pasto: { ...x, posse: 'arrendada_de_terceiro', posse_contraparte_id: null, posse_desde: '2022-01-01', posse_ate: null, sistema_id: 'si0',
            relevo_id: 're1', textura_id: 'tx0', drenagem_id: 'dr0', sombra_id: 'so0', sombra_cobertura: 'parcial', manejo: 'rotacionado', ficha_versao: 3,
            forrageira_secundaria_id: x.id === 'p10' ? 'fo5' : null },
          nomes: { forrageira_principal: FICHA_BANCADA.catalogo.find((i) => i.id === f?.[0])?.nome ?? null, forrageira_secundaria: x.id === 'p10' ? 'Estilosantes Campo Grande' : null,
            relevo: 'Suave ondulado (3–8%)', textura: 'Arenoso', drenagem: 'Boa', sombra: 'Natural — árvores / capões', sistema: 'Pasto' },
          ano_mes: MES_HOJE, area: { oficial_ha: x.area_produtiva_ha, mapa_ha: x.id === 'p10' ? 66.3 : null, trava: null },
          ultima_avaliacao: FICHA_BANCADA.avaliacoes.find((v) => v.pasto_id === x.id) ?? null,
          potencial: FICHA_BANCADA.potencial.find((v) => v.pasto_id === x.id) ? { potencial_ua_ha: FICHA_BANCADA.potencial.find((v) => v.pasto_id === x.id)?.potencial_ua_ha, epoca: 'águas' } : null,
          ultima_reforma: x.id === 'p10' ? { bem_id: 'b1', data: '2019-03-01', descricao: 'Reforma do P10', idade_anos: 7 } : null };
      }
      if (fn === 'fn_pasto_lotacao_meses') {
        return Array.from({ length: 12 }, (_, i) => {
          const t = aH * 12 + (mH - 1) - 1 - i; const am = `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
          const uaHa = Math.round((1.1 + ((i * 37) % 9) / 10) * 100) / 100; const sup = (t % 12) + 1 >= 5 && (t % 12) + 1 <= 10 ? 1.0 : 1.6;
          return { ano_mes: am, epoca: sup === 1.0 ? 'seca' : 'águas', area_ha: 64.3, cabecas: Math.round(uaHa * 64.3 / 0.9), ua: Math.round(uaHa * 64.3 * 100) / 100, ua_ha: uaHa, suporte_ua_ha: sup, acima: uaHa > sup };
        });
      }
      if (fn === 'fn_pasto_ficha_salvar' || fn === 'fn_pasto_criar') {
        return { ok: true, simulado: a.p_simular, sem_mudanca: false, versao: 3, area_ha: a.p_area_ha ?? null, vigente_desde: `${MES_HOJE}-01`,
          muda: Object.entries(a.p_campos ?? {}).slice(0, 6).map(([campo, v]) => ({ campo, antes: null, depois: v })) };
      }
      /* PASTO-AREA-OFICIAL-01 — o modo "Áreas" (SINTÉTICO): a área do mapa de cada pasto (a medição), um travado, um sem polígono, um já
         igual com a última mudança "do mapa" (desfazer) e o P11 que a PRÉVIA recusa (área da fazenda oficializada) */
      const AM = new Date().toISOString().slice(0, 7);
      const MAPA_AREA: Record<string, number | null> = { p10a: 19.87, p10b: 22.9, p10c: 23.41, ta1: 11.02, ta2: 11.5, ta3: 12.3, ta4: 8.9, p11: 50.12, p13: 1198.02, p14: null };
      const TRAVA: Record<string, string> = { ta1: `o pasto está fechado em ${AM.slice(5)}/${AM.slice(0, 4)}` };
      if (fn === 'fn_pastos_area_comparar') {
        return PASTOS.filter((x) => x.ativo).map((x) => {
          const mapa = MAPA_AREA[x.id] ?? null; const of = x.area_produtiva_ha;
          return { pasto_id: x.id, nome: x.nome, ativo: true, area_oficial_ha: of, area_mapa_ha: mapa, n_poligonos: mapa == null ? 0 : 1,
            dif_ha: mapa != null && of != null ? Math.round((mapa - of) * 100) / 100 : null,
            dif_pct: mapa != null && of ? Math.round((mapa - of) / of * 1000) / 10 : null,
            ultima_vigencia_id: x.id === 'ta2' ? 'vig-ta2' : null, ultima_origem: x.id === 'ta2' ? 'mapa' : null,
            ultima_desde: x.id === 'ta2' ? `${AM}-01` : null, ultima_anterior_ha: x.id === 'ta2' ? 12.75 : null, trava: TRAVA[x.id] ?? null };
        });
      }
      if (fn === 'fn_pasto_area_usar_mapa') {
        const itens = PASTOS.filter((x) => (a.p_pastos ?? []).includes(x.id)).map((x) => {
          const mapa = MAPA_AREA[x.id] ?? null; const of = x.area_produtiva_ha ?? 0; const recusa = x.id === 'p11';
          return { pasto_id: x.id, nome: x.nome, situacao: recusa ? 'recusa' : 'muda',
            motivo: recusa ? `A área não muda: a área de ${AM.slice(5)}/${AM.slice(0, 4)} da fazenda já foi oficializada.` : null,
            area_antes: of, area_mapa: mapa, dif_ha: mapa != null ? Math.round((mapa - of) * 100) / 100 : null,
            dif_pct: mapa != null && of ? Math.round((mapa - of) / of * 1000) / 10 : null, lotacao_mes: AM,
            ua_ha_antes: of ? Math.round(52 / of * 100) / 100 : null, ua_ha_depois: !recusa && mapa ? Math.round(52 / mapa * 100) / 100 : null };
        });
        const nr = itens.filter((i) => i.situacao === 'recusa').length;
        return { ok: nr === 0, simulado: a.p_simular, n_muda: itens.length - nr, n_igual: 0, n_recusa: nr, itens };
      }
      if (fn === 'fn_pasto_area_desfazer') {
        return { ok: true, simulado: a.p_simular, itens: [{ vigencia_id: 'vig-ta2', nome: 'T-A2 Piquete da terminação', area_ha: 11.5, volta_para: 12.75, recusa: null }] };
      }
      if (fn === 'fn_pasto_grupo_desativar') {
        const n = PASTOS.filter((x) => x.grupo_id === a.p_grupo_id).length;
        const nome = GRUPOS.find((x) => x.id === a.p_grupo_id)?.nome;
        return { ok: true, simulado: true, frase: `Desativa o grupo ${nome}: ${n} pastos voltam a ficar sem grupo, com o mesmo nome e a mesma área.`, saem: [] };
      }
      if (fn !== 'fn_pasto_grupo_salvar') return null;
      const ids: string[] = a.p_pasto_ids ?? [];
      const escolhidos = PASTOS.filter((x) => ids.includes(x.id));
      const antes = PASTOS.filter((x) => a.p_grupo_id && x.grupo_id === a.p_grupo_id);
      const area = escolhidos.reduce((s, x) => s + (x.area_produtiva_ha ?? 0), 0);
      const vira = (l: typeof PASTOS) => l.map((x) => ({ id: x.id, nome: x.nome, area_ha: x.area_produtiva_ha }));
      const entram = escolhidos.filter((x) => !antes.includes(x)); const saem = antes.filter((x) => !ids.includes(x.id));
      if (a.p_grupo_id && entram.length === 0 && saem.length === 0) return { ok: true, simulado: true, sem_mudanca: true, frase: `O grupo ${a.p_nome.trim()} já está assim.` };
      return { ok: true, simulado: true, frase: `${a.p_grupo_id ? 'O grupo' : 'Cria o grupo'} ${a.p_nome.trim()}: ${ids.length} pastos, ${br(area)} ha.`,
        entram: vira(entram), saem: vira(saem), area_ha: area };
    },
  };
  const montarPastos = async () => {
    const { PastosTab } = await import('@/pages/PastosTab');
    /* PASTO-CADASTRO-GEO-01 (Chat 14:50): o hospedeiro é o da V2Fazendas, que sabe ir ao Geo — o topo da ficha mostra
       "Ver/editar no mapa" ou, no P10 (sem desenho), "Desenhar no mapa" */
    montar(<PastosTab aoAbrirPastoNoMapa={() => {}} />);
  };
  void montarPastos();
} else if (tela === 'mapa-pastos') {
  /* MAPA-REBANHO-02 — Produção › Mapa de pastos (a tela REAL), dado SINTÉTICO de out/2026 no formato do mock: 9 categorias, pastos de cria,
     recria e engorda, um lote com programa ("1ª inseminação"), um lote só texto e comprido (corta com o title), pastos vazios e a conta de
     ajuste do campeiro ("⚠ Div."). Os lotes pela `fn_lotes_da_fazenda` e o nome do programa pelo cadastro do lote, como na tela de verdade. */
  const FAZ = { id: 'f1', nome: 'Faz. Exemplo Sintética', codigo: 'EXS', cliente_id: 'cli', tem_pecuaria: true };
  g.__fazendaBancada = { fazendas: [FAZ], fazendaAtual: FAZ, isGlobal: false, fazendaId: FAZ.id };
  const CLI = { id: 'cli', nome: 'Cliente Bancada', perfil: 'admin_agroinblue' };
  g.__clienteBancada = { clienteAtual: CLI, clientes: [CLI], isAdmin: true, perfil: 'admin_agroinblue', loading: false };
  const COD = ['mamotes_m', 'desmama_m', 'garrotes', 'bois', 'touros', 'mamotes_f', 'desmama_f', 'novilhas', 'vacas'];
  const NOME = ['Mamotes M', 'Desmama M', 'Garrotes', 'Bois', 'Touros', 'Mamotes F', 'Desmama F', 'Novilhas', 'Vacas'];
  const CATS = COD.map((c, i) => ({ id: `c-${c}`, codigo: c, nome: NOME[i], ordem_exibicao: i + 1, ativo: true }));
  const pasto = (id: string, nome: string, area: number, tipo: string, ordem: number) => ({
    id, fazenda_id: 'f1', cliente_id: 'cli', nome, lote_padrao: null, area_produtiva_ha: area, tipo_uso: tipo, qualidade: null, entra_conciliacao: true,
    ativo: true, observacoes: null, ordem_exibicao: ordem, data_inicio: null, data_fim: null, grupo_id: null, created_at: '2026-01-01', updated_at: '2026-01-01' });
  /* [id, nome, área, uso, lote do mês, lote cadastrado, {categoria: [cab, kg]}, qualidade] */
  const LINHAS: [string, string, number, string, string | null, string | null, Record<string, [number, number]>, number | null][] = [
    ['a1', 'A-01', 31.4, 'cria', 'Cria-Prec-1', 'l-cri1', { mamotes_m: [12, 88.5], mamotes_f: [9, 81.25], novilhas: [30, 402.13] }, 6],
    ['a2', 'A-02', 25.0, 'cria', 'Cria-Prec-1', 'l-cri1', { mamotes_m: [8, 92], mamotes_f: [12, 79.5], novilhas: [20, 410] }, 6],
    ['a3', 'A-03', 58.2, 'cria', 'Nov-Ins-01', 'l-ins', { mamotes_m: [7, 95], mamotes_f: [5, 90], novilhas: [41, 355.75], vacas: [22, 470.5] }, 6],
    ['a4', 'A-04', 33.9, 'recria', 'Desm-F-01', 'l-df', { desmama_f: [26, 288.4] }, 6],
    ['a5', 'A-05', 30.1, 'recria', 'Desm-F-01', 'l-df', { desmama_f: [33, 291.6] }, 6],
    ['a6', 'A-06', 67.0, 'recria', 'Nov-Rec', 'l-nov', { novilhas: [70, 398.2] }, 6],
    ['a7', 'A-07', 64.8, 'recria', 'DM-Rec', 'l-dm', { desmama_m: [78, 281.33] }, null],
    ['a8', 'A-08', 61.0, 'recria', null, null, {}, null],
    ['a9', 'A-09', 70.2, 'recria', null, null, {}, null],
    ['b1', 'B-01', 30.5, 'cria', 'Leiteiras e vacas de descarte do retiro', null, { mamotes_m: [4, 85], garrotes: [3, 302.1], mamotes_f: [9, 80], novilhas: [5, 390], vacas: [11, 455.9] }, null],
    ['b2', 'B-02', 41.7, 'engorda', 'Engorda', 'l-eng', { bois: [18, 455.8], touros: [2, 610.25], vacas: [5, 440] }, 7],
    ['dv', '⚠️ Divergência do Campeiro', 0, 'divergencia', null, null, {}, null],
  ];
  /* MAPA-REBANHO-R2 — o caso da PUR (SINTÉTICO): o P7 lançado POR PIQUETES (7A e 7B, que no cadastro vêm ANTES do P7) e o P5 com piquete
     no cadastro mas lançado inteiro. A tela mostra o P7 somando, o 7A e o 7B recuados logo abaixo dele, e o P5 sem sub-linha; nenhum piquete solto. */
  const PIQUETES = [{ ...pasto('7a', '7A', 18.5, 'recria', 0), grupo_id: 'g7' }, { ...pasto('7b', '7B', 21.0, 'recria', 0), grupo_id: 'g7' },
    { ...pasto('p5a', 'P5-A', 12, 'recria', 0), grupo_id: 'g5' }];
  const PAIS = [{ ...pasto('p7', 'P7', 39.5, 'recria', 0), grupo_id: 'g7' }, { ...pasto('p5', 'P5', 12, 'recria', 0), grupo_id: 'g5' }];
  const GRUPOS = [{ id: 'g7', nome: 'P7', pasto_origem_id: 'p7', ativo: true, cliente_id: 'cli' }, { id: 'g5', nome: 'P5', pasto_origem_id: 'p5', ativo: true, cliente_id: 'cli' }];
  const PASTOS = [...LINHAS.map(([id, nome, area, uso], i) => pasto(id, nome, area, uso, i + 1)), ...PIQUETES.slice(0, 2), ...PAIS, PIQUETES[2]];
  const CARDS = LINHAS.map(([id, , , uso, lote], i) => ({ id: `fc-${id}`, pasto_id: id, fazenda_id: 'f1', cliente_id: 'cli', ano_mes: '2026-10',
    status: i < 3 ? 'fechado' : 'rascunho', responsavel_nome: null, lote_mes: lote, tipo_uso_mes: uso, qualidade_mes: LINHAS[i][7], observacao_mes: null,
    created_at: '2026-10-01', updated_at: '2026-10-01' }));
  for (const [id, uso] of [['p7', 'recria'], ['p5', 'recria']]) CARDS.push({ ...CARDS[3], id: `fc-${id}`, pasto_id: id, lote_mes: null, tipo_uso_mes: uso, qualidade_mes: null });
  const ITENS_R2 = [['p7', '7a', 'novilhas', 24, 352.4], ['p7', '7a', 'desmama_f', 10, 280], ['p7', '7b', 'novilhas', 31, 360.1], ['p5', null, 'novilhas', 15, 340]]
    .map(([pid, piq, cod, q, kg]) => ({ id: `i-${pid}-${piq}-${cod}`, fechamento_id: `fc-${pid}`, categoria_id: `c-${cod}`, quantidade: q, peso_medio_kg: kg,
      lote: null, lote_id: null, observacoes: null, origem_dado: 'manual', peso_atualizado: false, piquete_id: piq }));
  const ITENS = [...ITENS_R2, ...LINHAS.flatMap(([id, , , , , loteId, cats]) => Object.entries(cats).map(([cod, [q, kg]]) => ({ id: `i-${id}-${cod}`, fechamento_id: `fc-${id}`,
    categoria_id: `c-${cod}`, quantidade: q, peso_medio_kg: kg, lote: null, lote_id: loteId, observacoes: null, origem_dado: 'manual', peso_atualizado: id === 'a1' })))];
  /* L3 (Gabriel 09/11, o caso Monterrey set/26 — SINTÉTICO, nos números do banco): `&v=rotacao` — o card do P_02 (49,3 ha) com 187 vacas e o
     lote que também esteve no P_01 (50,2 ha, card vazio). A `fn_lotacao_do_mes` daqui faz o rateio por área do banco: 1,11 UA/ha nos dois. */
  const ROTACAO = v === 'rotacao';
  const ALOC: { fechamento_id: string; lote: string; pasto_id: string }[] = [];
  const LOTACAO: Record<string, unknown>[] = [];
  if (ROTACAO) {
    PASTOS.push(pasto('p01', 'P_01', 50.2, 'cria', 20), pasto('p02', 'P_02', 49.3, 'cria', 21));
    for (const id of ['p01', 'p02']) CARDS.push({ ...CARDS[3], id: `fc-${id}`, pasto_id: id, lote_mes: null, tipo_uso_mes: 'cria', qualidade_mes: null });
    ITENS.push({ id: 'i-p02-vacas', fechamento_id: 'fc-p02', categoria_id: 'c-vacas', quantidade: 187, peso_medio_kg: 265.7, lote: null, lote_id: null,
      observacoes: null, origem_dado: 'manual', peso_atualizado: false, piquete_id: null });
    ALOC.push({ fechamento_id: 'fc-p02', lote: '', pasto_id: 'p02' }, { fechamento_id: 'fc-p02', lote: '', pasto_id: 'p01' });
    const ua = 187 * 265.7 / 450;
    for (const [id, area] of [['p01', 50.2], ['p02', 49.3]] as const) {
      const f = area / 99.5;
      LOTACAO.push({ pasto_id: id, grupo_id: null, area_ha: area, cabecas: 187 * f, kg: 187 * 265.7 * f, ua: ua * f, kg_ha: 187 * 265.7 / 99.5, ua_ha: ua / 99.5,
        recebe_de_outro_card: id === 'p01' });
    }
  }
  const lote = (id: string, codigo: string, programa: string | null) => ({ id, codigo, codigos_antigos: [], nome_campeiro: null, situacao: 'ativo',
    formado_em: '2026-01-01', encerrado_em: null, categoria_id: 'k-cat', raca_id: 'k-raca', atividade_id: 'k-ativ', numero: 1, sistema_id: null,
    programa_id: programa, destino_id: null, safra: null, carimbo: null, idade_media_meses: null, meta_peso_kg: null, meta_gmd_kg: null, meta_data: null,
    versao: 1, ano_mes_dado: '2026-10', cabecas: 0, peso_medio_kg: null, gmd_kg: null, pastos: [], lancamentos: 0, conferir: null });
  const LOTES = [lote('l-cri1', 'CRI-PRE-01', null), lote('l-ins', 'CRI-NOV-01', 'k-prog-ins'), lote('l-df', 'REC-DF-01', null),
    lote('l-nov', 'REC-NOV-01', null), lote('l-dm', 'REC-DM-01', null), lote('l-eng', 'ENG-BOI-01', null)];
  const CADASTROS = [{ id: 'k-prog-ins', tipo: 'programa', sigla: null, nome: '1ª inseminação', categorias_rebanho: [], ordem: 1, ativo: true }];
  g.__bancoBancada = {
    from: (t: string, e: { eq: Record<string, unknown> }) => (
      t === 'pastos' ? PASTOS
      : t === 'pasto_grupos' ? GRUPOS
      : t === 'fechamento_pastos' ? CARDS.filter((c) => !e.eq.ano_mes || c.ano_mes === e.eq.ano_mes)
      : t === 'fechamento_pasto_itens' ? ITENS.filter((i) => !e.eq.fechamento_id || i.fechamento_id === e.eq.fechamento_id)
      : t === 'categorias_rebanho' ? CATS
      : t === 'rebanho_lote_cadastros' ? CADASTROS
      : t === 'fechamento_alocacoes' ? ALOC
      : []),
    rpc: (fn: string) => (fn === 'fn_lotes_da_fazenda' ? LOTES : fn === 'fn_lotacao_do_mes' ? LOTACAO : null),
  };
  const montarMapa = async () => {
    const { MapaPastosTab } = await import('@/pages/MapaPastosTab');
    montar(<MapaPastosTab periodo={{ ano: '2026', mes: 10 }} onPeriodoChange={() => {}} />);
  };
  void montarMapa();
} else if (tela === 'fechamento-grupo') {
  /* FECH-ROTACAO-01 fatia 3 — Fechamento de pastos (a tela REAL) com um grupo de pastejo, dado SINTÉTICO de out/2026: o grupo P10
     (P10A com o lote no grupo inteiro, P10B só recebe, P10C vedado), a rotação avulsa P11 → P12 Retiro, e um pasto solto. A lotação
     responde pela mesma regra da `fn_lotacao_do_mes` (rateio por área), calculada aqui a partir dos cards e das alocações. */
  const FAZ = { id: 'f1', nome: 'Faz. Exemplo Sintética', codigo: 'EXS', cliente_id: 'cli', tem_pecuaria: true };
  g.__fazendaBancada = { fazendas: [FAZ], fazendaAtual: FAZ, isGlobal: false, fazendaId: FAZ.id };
  const CLI = { id: 'cli', nome: 'Cliente Bancada', perfil: 'admin_agroinblue' };
  g.__clienteBancada = { clienteAtual: CLI, clientes: [CLI], isAdmin: true, perfil: 'admin_agroinblue', loading: false };
  const pasto = (id: string, nome: string, area: number, tipo: string, grupo: string | null, ordem: number) => ({
    id, fazenda_id: 'f1', cliente_id: 'cli', nome, lote_padrao: null, area_produtiva_ha: area, tipo_uso: tipo, qualidade: null, entra_conciliacao: true,
    ativo: true, observacoes: null, ordem_exibicao: ordem, data_inicio: null, data_fim: null, grupo_id: grupo, created_at: '2026-01-01', updated_at: '2026-01-01' });
  const PASTOS = [pasto('p10a', 'P10A', 21.4, 'recria', 'g1', 1), pasto('p10b', 'P10B', 22.9, 'recria', 'g1', 2), pasto('p10c', 'P10C', 20, 'recria', 'g1', 3),
    pasto('p11', 'P11', 35.5, 'cria', null, 4), pasto('p12', 'P12 Retiro do córrego de baixo', 18, 'cria', null, 5), pasto('t1', 'T-1', 12, 'engorda', null, 6)];
  const card = (id: string, pastoId: string, extra: Record<string, unknown> = {}) => ({ id, pasto_id: pastoId, fazenda_id: 'f1', cliente_id: 'cli', ano_mes: '2026-10',
    status: 'rascunho', responsavel_nome: null, lote_mes: null, tipo_uso_mes: null, qualidade_mes: null, observacao_mes: null, created_at: '2026-10-01', updated_at: '2026-10-01', ...extra });
  const CARDS = [card('fa', 'p10a', { lote_mes: 'L1', tipo_uso_mes: 'recria' }), card('fb', 'p10b'), card('fc', 'p10c', { tipo_uso_mes: 'vedado' }),
    card('f11', 'p11', { tipo_uso_mes: 'cria' }), card('f12', 'p12'), card('ft', 't1', { tipo_uso_mes: 'engorda', status: 'fechado' })];
  /* FECH-PASTO-UNIDADE-01 — `&v=piquetes`: o P6 dividido em P6-A e P6-B (grupo com origem no P6): a grade mostra UM card, o do P6, com o
     selo "2 piquetes"; os piquetes não têm card; no Mapa, os polígonos dos piquetes pintam e abrem o P6 */
  const COM_PIQUETES = v === 'piquetes';
  if (COM_PIQUETES) {
    PASTOS.push(pasto('p6', 'P6', 95.6, 'cria', null, 7), { ...pasto('p6a', 'P6-A', 48.1, 'cria', 'g6', 8), data_inicio: '2026-10-01' },
      { ...pasto('p6b', 'P6-B', 47.5, 'cria', 'g6', 9), data_inicio: '2026-10-01' });
    CARDS.push(card('f6', 'p6', { tipo_uso_mes: 'cria' }));
    /* R1 (Gabriel 08/11 19:18, PUR out/26): o P19A com 4 piquetes — o selo na linha do nome cortava "P19A" em "P…" (agora "97,5 ha · 4 piq.") */
    PASTOS.push(pasto('p19a', 'P19A', 97.5, 'cria', null, 10),
      ...['A', 'B', 'C', 'D'].map((l, i) => ({ ...pasto(`p19a${l}`, `P19A-${l}`, 24.4, 'cria', 'g19', 11 + i), data_inicio: '2026-10-01' })));
    CARDS.push(card('f19', 'p19a', { tipo_uso_mes: 'cria' }));
  }
  /* FECH-CARDS-QUEBRA-01 (Gabriel 11/11 15:15, PUR out/26) — `&v=quebra`: os 4 estados lado a lado — P5 AGRICULTURA 187,1 ha com 2 piquetes
     (o selo vazava da borda), P8 VEDADO 85,3 ha com 4 piquetes e P16/P26 vedados (o bloco descia), P21A cria sem peso (inconsistente) */
  const COM_QUEBRA = v === 'quebra';
  if (COM_QUEBRA) {
    PASTOS.push(pasto('p5', 'P5', 187.1, 'agricultura', null, 7),
      ...['A', 'B'].map((l, i) => ({ ...pasto(`p5${l}`, `P5-${l}`, 93.5, 'agricultura', 'g5', 8 + i), data_inicio: '2026-10-01' })),
      pasto('p8', 'P8', 85.3, 'recria', null, 10),
      ...['A', 'B', 'C', 'D'].map((l, i) => ({ ...pasto(`p8${l}`, `P8-${l}`, 21.3, 'recria', 'g8', 11 + i), data_inicio: '2026-10-01' })),
      pasto('p16', 'P16', 44.7, 'recria', null, 15), pasto('p21a', 'P21A', 62.4, 'cria', null, 16), pasto('p26', 'P26', 128.6, 'recria', null, 17));
    CARDS.push(card('f5q', 'p5', { tipo_uso_mes: 'agricultura' }), card('f8q', 'p8', { tipo_uso_mes: 'vedado' }), card('f16q', 'p16', { tipo_uso_mes: 'vedado' }),
      card('f21q', 'p21a', { tipo_uso_mes: 'cria' }), card('f26q', 'p26', { tipo_uso_mes: 'vedado' }));
  }
  const CATS = [{ id: 'c-bois', codigo: 'bois', nome: 'Bois', ordem_exibicao: 1 }, { id: 'c-vacas', codigo: 'vacas', nome: 'Vacas', ordem_exibicao: 2 }];
  const item = (f: string, cat: string, q: number, peso: number) => ({ id: `${f}-${cat}`, fechamento_id: f, categoria_id: cat, quantidade: q, peso_medio_kg: peso,
    lote: null, observacoes: null, origem_dado: 'manual', peso_atualizado: false });
  const ITENS: (ReturnType<typeof item> & { lote_id?: string; piquete_id?: string })[] = [item('fa', 'c-bois', 100, 450), item('f11', 'c-vacas', 60, 400), item('ft', 'c-bois', 20, 300)];
  if (COM_QUEBRA) ITENS.push(item('f21q', 'c-vacas', 48, 0));
  /* FECH-PASTO-UNIDADE-01 F2 — `&v=piquetes7`: o modal do pasto COM piquetes, nas medidas do caso real (PUR out/26): o P7 (97,5 ha) em
     7A 24,76 · 7B 25,11 · 7C 24,35 · 7D 23,32, lançado POR PIQUETES em out/26 e com set/26 também por piquetes (o mês anterior somado, com
     o lote de cada piquete); o P5 (P5-A 101 · P5-B 86,1) com o card vazio (abre em "Pasto inteiro"). As 9 categorias de verdade (a grade
     inteira, Machos e Fêmeas). Nomes e cabeças SINTÉTICOS. */
  const COM_PIQUETES7 = v === 'piquetes7';
  if (COM_PIQUETES7) {
    CATS.splice(0, CATS.length, ...[['mamotes_m', 'Mamotes M'], ['desmama_m', 'Desmama M'], ['garrotes', 'Garrotes'], ['bois', 'Bois'], ['touros', 'Touros'],
      ['mamotes_f', 'Mamotes F'], ['desmama_f', 'Desmama F'], ['novilhas', 'Novilhas'], ['vacas', 'Vacas']].map(([codigo, nome], i) => ({ id: `c-${codigo}`, codigo, nome, ordem_exibicao: i + 1 })));
    PASTOS.push(pasto('p7', 'P7', 97.54, 'cria', null, 7),
      ...[['7a', '7A', 24.76], ['7b', '7B', 25.11], ['7c', '7C', 24.35], ['7d', '7D', 23.32]].map(([id, nome, ha], i) =>
        ({ ...pasto(`p${id}`, String(nome), Number(ha), 'cria', 'g7', 8 + i), data_inicio: '2026-10-01' })),
      pasto('p5', 'P5', 187.1, 'cria', null, 12),
      { ...pasto('p5a', 'P5-A', 101, 'cria', 'g5', 13), data_inicio: '2026-10-01' }, { ...pasto('p5b', 'P5-B', 86.1, 'cria', 'g5', 14), data_inicio: '2026-10-01' });
    CARDS.push(card('f7', 'p7', { tipo_uso_mes: 'cria', qualidade_mes: 6 }), card('f7-9', 'p7', { ano_mes: '2026-09', status: 'fechado', tipo_uso_mes: 'cria' }),
      card('f5', 'p5', { tipo_uso_mes: 'cria' }));
    const piq = (f: string, cat: string, q: number, peso: number, p: string, lote?: string) => ({ ...item(f, `c-${cat}`, q, peso), id: `${f}-${cat}-${p}`, piquete_id: p, ...(lote ? { lote_id: lote } : {}) });
    ITENS.push(piq('f7', 'vacas', 40, 450, 'p7a'), piq('f7', 'mamotes_f', 14, 32, 'p7a'), piq('f7', 'vacas', 34, 445, 'p7b'), piq('f7', 'mamotes_f', 14, 31, 'p7b'),
      piq('f7', 'mamotes_m', 46, 31, 'p7c'), piq('f7', 'novilhas', 22, 290, 'p7d'),
      piq('f7-9', 'vacas', 74, 450, 'p7a', 'l-dm6'), piq('f7-9', 'mamotes_f', 28, 30, 'p7b'), piq('f7-9', 'mamotes_m', 46, 30, 'p7c'), piq('f7-9', 'novilhas', 22, 285, 'p7d', 'l-px2'));
  }
  /* FECH-TOPO-02 — `&mes=9`: set/26 com os MESMOS cards, todos FECHADOS (o mês fechado do print: "Mês fechado" e o "Preço do rebanho →") */
  const MES_DA_BANCADA = q.get('mes') === '9' ? 9 : 10;
  if (MES_DA_BANCADA === 9) {
    CARDS.push(...CARDS.map((c) => ({ ...c, id: `${c.id}-9`, ano_mes: '2026-09', status: 'fechado' })));
    ITENS.push(...ITENS.map((i) => ({ ...i, id: `${i.id}-9`, fechamento_id: `${i.fechamento_id}-9` })));
  }
  /* LOTES-03 F1 — `&v=lotes`: o P10A com 2 categorias com cabeça e lote (o campo Lote do modal); sem o `v`, o cenário de sempre */
  /* L1 (Gabriel 09/11) — `&cria=1`: o P10A inteiro (as 2 categorias) no lote da cria SEM carimbo (l-vp4): "sem carimbo · definir" no campo Lote, no seletor e no popup */
  /* L1-CARIMBO-SO-COM-BEZERRO-01 (Gabriel 10/11, NJ · Pureza · P10A) — `&cria=1` é o P10A SEM bezerro (caderno "VC MOJADA"): o nome do
     caderno em cinza, nunca o aviso; `&cria=bezerro`: o mesmo P10A com Mamotes F ao pé — "sem carimbo · definir" */
  const COM_BEZERRO = q.get('cria') === 'bezerro';
  const COM_CRIA = q.get('cria') === '1' || COM_BEZERRO;
  /* LOTE-BUSCA-01 — `&v=busca`: o campo Lote com 63 lotes (55 de recria a mais: o corte de 50 escondia o fim), DOIS 8.2 e o caderno "LOT 8.2 F1"
     no P10A; em set/26 o ENG-DM-AN-06 ligado no P10A (100 cab) e o CRI-PP-NE-01 (7.1) no P11; o 7R só no TEXTO do card do P12 (sem ligação) */
  /* LOTE-BUSCA-02 — `&v=busca2`: o caso da Santa Rita 20R-2 (sintético): o lote 10.1 "L20 SP+F1" existe e o caderno do P10A diz "L20 F1+SP C10" */
  const BUSCA2 = v === 'busca2';
  const BUSCA = v === 'busca' || BUSCA2;
  const COM_LOTES = v === 'lotes' || COM_CRIA || BUSCA;
  const base = LOTES_BANCADA.LOTES[0];
  const LOTES_DA_BUSCA = [...LOTES_BANCADA.LOTES,
    { ...base, id: 'l-pp82', codigo: 'CRI-PP-NE-02', nome_campeiro: 'Vacas Nel CAR_8.2', carimbo: '8.2', categoria_id: 'c-pp', atividade_id: 'a-cr', pastos: [], codigos_antigos: [] },
    ...Array.from({ length: 53 }, (_, i) => ({ ...base, id: `l-rec${i}`, codigo: `REC-DM-NE-${String(i + 10).padStart(2, '0')}`, nome_campeiro: null,
      categoria_id: 'c-dm', pastos: [], codigos_antigos: [] })),
    ...(BUSCA2 ? [{ ...base, id: 'l-l20', codigo: 'CRI-N2-NE-10.1', nome_campeiro: 'L20 SP+F1', carimbo: '10.1', categoria_id: 'c-n2', atividade_id: 'a-cr',
      pastos: [], codigos_antigos: [], codigo_regra: 'etapas' }] : [])];
  const lotesDaBusca = (mes: unknown) => (mes !== '2026-09' ? LOTES_DA_BUSCA : LOTES_DA_BUSCA.map((l) => (
    l.id === 'l-dm6' ? { ...l, ano_mes_dado: '2026-09', pastos: ['P10A'], cabecas: 100 }
    : l.id === 'l-pp1' ? { ...l, ano_mes_dado: '2026-09', pastos: ['P11'], cabecas: 60 }
    : { ...l, ano_mes_dado: '2026-08' })));
  if (BUSCA) {
    Object.assign(CARDS[0], { lote_mes: BUSCA2 ? 'L20 F1+SP C10' : 'LOT 8.2 F1' });
    CARDS.push(...[['p10a', 'P10A', 'DM Angus L6'], ['p11', 'P11', 'Vaca Nel CAR_7.1'], ['p12', 'P12 Retiro do córrego de baixo', 'Vacas ressinc. 7R']].map(([id, nome, texto]) =>
      card(`f9-${id}`, id, { ano_mes: '2026-09', status: 'fechado', lote_mes: texto, pastos: { nome } })));
  }
  /* L1 — `&semlote=1`: os itens do P10A SEM lote (a sugestão do campo Lote aparece: busca2 = 1 "Usar", busca = 2, lotes = nenhuma) */
  const SEM_LOTE = q.get('semlote') === '1';
  if (COM_LOTES) {
    Object.assign(ITENS[0], { lote_id: SEM_LOTE ? null : COM_CRIA ? 'l-vp4' : 'l-dm6' });
    ITENS.push({ ...item('fa', 'c-vacas', 30, 420), lote_id: SEM_LOTE ? null : COM_CRIA ? 'l-vp4' : 'l-px2' });
  }
  if (COM_CRIA) Object.assign(CARDS[0], { lote_mes: 'VC MOJADA' });
  if (COM_BEZERRO) {
    CATS.push({ id: 'c-mamf', codigo: 'mamotes_f', nome: 'Mamotes F', ordem_exibicao: 3 });
    ITENS.push({ ...item('fa', 'c-mamf', 12, 35), lote_id: 'l-vp4' });
  }
  /* MAPA-LOTES-01 (C2) — `&v=mapa`: o Fechamento abre na vista Mapa (a escolha guardada); os polígonos SINTÉTICOS de 5 dos 6 pastos
     (o P12 fica sem desenho: vai para a faixa) e a área total por baixo */
  const quadrado = (id: string, pastoId: string | null, tipo: string, x: number, y: number, w: number, h: number) => ({ id, fazenda_id: 'f1', cliente_id: 'cli',
    pasto_id: pastoId, tipo, nome_original: id, cor: null, created_at: '2026-01-01', updated_at: '2026-01-01',
    geojson: { type: 'Polygon', coordinates: [[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]] } });
  const GEOS = [quadrado('g-total', null, 'area_total', -47.905, -15.805, 0.03, 0.02),
    quadrado('g-p10a', 'p10a', 'pasto', -47.904, -15.804, 0.006, 0.008), quadrado('g-p10b', 'p10b', 'pasto', -47.898, -15.804, 0.006, 0.008),
    quadrado('g-p10c', 'p10c', 'pasto', -47.892, -15.804, 0.006, 0.008), quadrado('g-p11', 'p11', 'pasto', -47.904, -15.795, 0.01, 0.008),
    quadrado('g-t1', 't1', 'pasto', -47.893, -15.795, 0.005, 0.006)];
  if (v === 'mapa') { try { window.localStorage.setItem('fechamento-pastos:vista', 'mapa'); } catch { /* sem armazenamento */ } }
  if (COM_PIQUETES) GEOS.push(quadrado('g-p6a', 'p6a', 'pasto', -47.887, -15.804, 0.005, 0.008), quadrado('g-p6b', 'p6b', 'pasto', -47.882, -15.804, 0.005, 0.008));
  const ALOC = [{ fechamento_id: 'fa', lote: '', pasto_id: 'p10a' }, { fechamento_id: 'fa', lote: '', pasto_id: 'p10b' },
    { fechamento_id: 'f11', lote: '', pasto_id: 'p11' }, { fechamento_id: 'f11', lote: '', pasto_id: 'p12' }];
  const lotacao = () => {
    const area = (id: string) => PASTOS.find((x) => x.id === id)?.area_produtiva_ha ?? 0;
    const porPasto = new Map<string, { cab: number; kg: number; ua: number; recebe: boolean }>();
    for (const c of CARDS) porPasto.set(c.pasto_id, { cab: 0, kg: 0, ua: 0, recebe: false });
    for (const c of CARDS) {
      const its = ITENS.filter((i) => i.fechamento_id === c.id);
      if (!its.length) continue;
      const cab = its.reduce((s, i) => s + i.quantidade, 0); const kg = its.reduce((s, i) => s + i.quantidade * i.peso_medio_kg, 0);
      const ua = its.reduce((s, i) => s + (i.peso_medio_kg > 0 ? i.quantidade * i.peso_medio_kg / 450 : i.quantidade), 0);
      const S = ALOC.filter((a) => a.fechamento_id === c.id).map((a) => a.pasto_id); const dest = S.length ? S : [c.pasto_id];
      const A = dest.reduce((s, id) => s + area(id), 0);
      for (const id of dest) {
        const f = dest.length === 1 ? 1 : area(id) / A; const atual = porPasto.get(id) ?? { cab: 0, kg: 0, ua: 0, recebe: false };
        porPasto.set(id, { cab: atual.cab + cab * f, kg: atual.kg + kg * f, ua: atual.ua + ua * f, recebe: atual.recebe || id !== c.pasto_id });
      }
    }
    return [...porPasto].map(([id, v]) => ({ pasto_id: id, grupo_id: PASTOS.find((x) => x.id === id)?.grupo_id ?? null, area_ha: area(id), cabecas: v.cab, kg: v.kg, ua: v.ua,
      kg_ha: v.kg / area(id), ua_ha: v.ua / area(id), recebe_de_outro_card: v.recebe }));
  };
  /* o filtro do `eq`/`in` só nas colunas que a linha tem (a linha sem a coluna passa, como antes) */
  const filtrar = <T extends Record<string, unknown>>(linhas: T[], e: { eq: Record<string, unknown>; in?: Record<string, unknown[]> }) => linhas.filter((r) =>
    Object.entries(e.eq).every(([k, x]) => !(k in r) || r[k] === x) && Object.entries(e.in ?? {}).every(([k, xs]) => !(k in r) || xs.includes(r[k])));
  g.__bancoBancada = {
    from: (t: string, e: { eq: Record<string, unknown>; in?: Record<string, unknown[]> }) => (
      /* F2 `&v=piquetes7`: os leitores do modal filtram por grupo/origem/pasto (`in`/`eq`); sem a variante, a resposta de sempre */
      t === 'pastos' ? (COM_PIQUETES7 ? filtrar(PASTOS, e) : PASTOS) : t === 'pasto_grupos' ? (COM_PIQUETES7 ? filtrar : (l: unknown[]) => l)([{ id: 'g1', fazenda_id: 'f1', nome: 'P10', ativo: true, pasto_origem_id: null },
        ...(COM_PIQUETES ? [{ id: 'g6', fazenda_id: 'f1', nome: 'P6', ativo: true, pasto_origem_id: 'p6' }, { id: 'g19', fazenda_id: 'f1', nome: 'P19A', ativo: true, pasto_origem_id: 'p19a' }] : []),
        ...(COM_QUEBRA ? [{ id: 'g5', fazenda_id: 'f1', nome: 'P5', ativo: true, pasto_origem_id: 'p5' }, { id: 'g8', fazenda_id: 'f1', nome: 'P8', ativo: true, pasto_origem_id: 'p8' }] : []),
        ...(COM_PIQUETES7 ? [{ id: 'g7', fazenda_id: 'f1', nome: 'P7', ativo: true, pasto_origem_id: 'p7' }, { id: 'g5', fazenda_id: 'f1', nome: 'P5', ativo: true, pasto_origem_id: 'p5' }] : [])], e)
      : t === 'fechamento_pastos' ? CARDS.filter((c) => (!e.eq.ano_mes || c.ano_mes === e.eq.ano_mes) && (!COM_PIQUETES7 || !e.eq.pasto_id || c.pasto_id === e.eq.pasto_id))
      /* L1-CARIMBO-SO-COM-BEZERRO-01 — os itens do mês com o pasto embutido (o `useLotesDaFazenda` lê o bezerro e o caderno do lote) */
      : t === 'fechamento_pasto_itens' && e.eq['fechamento_pastos.ano_mes'] ? ITENS.flatMap((i) => {
        const c = CARDS.find((x) => x.id === i.fechamento_id);
        return c && c.ano_mes === e.eq['fechamento_pastos.ano_mes'] && i.quantidade > 0 ? [{ ...i, fechamento_pastos: { fazenda_id: c.fazenda_id, ano_mes: c.ano_mes, lote_mes: c.lote_mes } }] : [];
      })
      : t === 'fechamento_pasto_itens' ? ITENS.filter((i) => !e.eq.fechamento_id || i.fechamento_id === e.eq.fechamento_id)
      : t === 'categorias_rebanho' ? CATS : t === 'fechamento_alocacoes' ? ALOC
      : t === 'fazenda_geometrias' ? GEOS
      : (COM_LOTES || COM_PIQUETES7) && t === 'rebanho_lote_cadastros' ? LOTES_BANCADA.CADASTROS
      /* FECH-REABRIR-JUNTO-01 — `&v=trava`: o Valor do Rebanho de out/26 VALIDADO (o caso EXP R_04): o modal abre com o aviso e o "Reabrir e editar" */
      : v === 'trava' && t === 'valor_rebanho_realizado_validado' ? [{ fazenda_id: 'f1', ano_mes: '2026-10', status: 'validado' }]
      : []),
    rpc: (fn: string, a: Record<string, unknown>) => (fn === 'fn_lotacao_do_mes' ? lotacao()
      /* F2 `&v=piquetes7`: a área de cada piquete NO MÊS (a leitura da casa) */
      : COM_PIQUETES7 && fn === 'fn_pastos_area_do_mes' ? PASTOS.map((x) => ({ pasto_id: x.id, ano_mes: a.p_de, area_ha: x.area_produtiva_ha, fonte: 'vigencia' }))
      : BUSCA && fn === 'fn_lotes_da_fazenda' ? lotesDaBusca(a.p_ano_mes)
      : COM_LOTES || COM_PIQUETES7 ? LOTES_BANCADA.bancoDeLotes().rpc(fn, a) : null),
  };
  const montarFechamento = async () => {
    const { FechamentoTab } = await import('@/pages/FechamentoTab');
    /* FECH-TOPO-COMPACTO-01 — `v=topo`: o topo com TODOS os botões (os três que só aparecem com o hospedeiro que navega) */
    const navegar = () => {};
    /* FECH-TOPO-02 acerto 1: a vista Mapa (v=mapa) com o MESMO hospedeiro do topo — antes só o `v=topo` navegava e a foto do mapa saía
       sem GMD e Mapa (na tela real eles estão nas duas vistas) */
    montar(v === 'topo' || v === 'mapa'
      ? <FechamentoTab filtroAnoInicial="2026" filtroMesInicial={MES_DA_BANCADA} onNavigateToConferenciaGmd={navegar} onNavigateToMapaPastos={navegar}
          onNavigateToValorRebanho={navegar} />
      : <FechamentoTab filtroAnoInicial="2026" filtroMesInicial={MES_DA_BANCADA} />);
  };
  void montarFechamento();
} else if (tela === 'valor-rebanho') {
  /* REVALIDAR-BG-SET26 — Valor do Rebanho (a tela REAL), dado SINTÉTICO de 2026: jul validado e fechado, ago com a cadeia quebrada,
     set invalidado e aberto (o caso da BG), out sem snapshot. O aviso do snapshot é um ESTADO da faixa de 22px do topo: trocar de mês
     não move a régua, a tabela nem os gráficos (o desloca prova). `v=sempreco`: o Revalidar desabilitado com o porquê. */
  const FAZ = { id: 'f1', nome: 'Faz. Exemplo Sintética', codigo: 'EXS', cliente_id: 'cli', tem_pecuaria: true };
  g.__fazendaBancada = { fazendas: [FAZ], fazendaAtual: FAZ, isGlobal: false, fazendaId: FAZ.id };
  const CLI = { id: 'cli', nome: 'Cliente Bancada', perfil: 'admin_agroinblue' };
  g.__clienteBancada = { clienteAtual: CLI, clientes: [CLI], isAdmin: true, perfil: 'admin_agroinblue', loading: false };
  const VAL = [['2026-07', 'validado'], ['2026-08', 'cadeia_quebrada'], ['2026-09', 'invalidado']].map(([m, st]) => ({ fazenda_id: 'f1', cliente_id: 'cli', ano_mes: m, status: st,
    valor_total: 3_300_000, cabecas: 980, peso_medio_kg: 310, arrobas_total: 10_100, preco_arroba_medio: 320, valor_cabeca_medio: 3370 }));
  const FECH = [['2026-07', 'fechado'], ['2026-08', 'fechado'], ['2026-09', 'aberto']].map(([m, st]) => ({ fazenda_id: 'f1', cliente_id: 'cli', ano_mes: m, status: st,
    valor_total: 3_300_000, peso_total_kg: 303_800, fechado_em: '2026-10-08T21:53:41Z' }));
  const CARDS = ['2026-07', '2026-08', '2026-09'].map((m, i) => ({ id: `fp${i}`, pasto_id: 'p1', fazenda_id: 'f1', cliente_id: 'cli', ano_mes: m, status: 'fechado' }));
  g.__bancoBancada = {
    from: (t: string, e: { eq: Record<string, unknown> }) => (
      t === 'valor_rebanho_realizado_validado' ? VAL.filter((r) => !e.eq.ano_mes || r.ano_mes === e.eq.ano_mes)
      : t === 'valor_rebanho_fechamento' ? FECH.filter((r) => !e.eq.ano_mes || r.ano_mes === e.eq.ano_mes)
      : t === 'fechamento_pastos' ? CARDS.filter((c) => !e.eq.ano_mes || c.ano_mes === e.eq.ano_mes)
      : []),
    rpc: () => null,
  };
  const montarValor = async () => {
    const { ValorRebanhoTab } = await import('@/pages/ValorRebanhoTab');
    montar(<ValorRebanhoTab lancamentos={[]} saldosIniciais={[]} filtroAnoInicial="2026" filtroMesInicial={9} />);
  };
  void montarValor();
} else if (tela === 'lotes') {
  /* LOTES-03 F1 — Produção › Lotes (a tela REAL), dado SINTÉTICO (dados/lotes.ts): a lista, o assistente "+ Novo lote" e a ficha.
     `&v=vazio` = a fazenda sem nenhum lote */
  const FAZ = { id: 'f1', nome: 'Faz. Pureza Sintética', codigo: 'PUR', cliente_id: 'cli', tem_pecuaria: true };
  g.__fazendaBancada = { fazendas: [FAZ], fazendaAtual: FAZ, isGlobal: false, fazendaId: FAZ.id };
  const CLI = { id: 'cli', nome: 'Cliente Bancada', perfil: 'admin_agroinblue' };
  g.__clienteBancada = { clienteAtual: CLI, clientes: [CLI], isAdmin: true, perfil: 'admin_agroinblue', loading: false };
  g.__bancoBancada = LOTES_BANCADA.bancoDeLotes(v === 'vazio');
  const montarLotes = async () => {
    const { LotesTab } = await import('@/pages/LotesTab');
    montar(<LotesTab />);
  };
  void montarLotes();
} else if (tela === 'documentos-do-mes') {
  /* FECH-DOCS-02 — o "Documentos do mês" (dado SINTÉTICO): `&n=` documentos no mês (11 e 25 no gate), tipos do catálogo, nomes do
     WhatsApp (o pior caso do corte), out/2026; as setas trocam para nov (0 documentos) e set (3). O topo do diálogo é preso: trocar de
     mês só mexe no rodapé. */
  const N = Number(q.get('n') ?? '11');
  const TIPOS = ['Mapa de rebanho', 'Nascimentos', 'Entradas', 'Vendas', 'Transferências', 'Mortes', 'Desmama', 'Engorda e reclassificação',
    'Pesagem', 'Abate e romaneio', 'Manejo sanitário e vacinação', 'Reprodução (IATF e diagnóstico)', 'Suplementação e trato', 'Chuvas',
    'Estoque de insumos', 'Relatório do campeiro', 'Outro'].map((nome, k) => ({ id: `t${k}`, nome, grupo: k < 10 ? 'Rebanho' : k < 13 ? 'Manejo' : k < 16 ? 'Campo' : 'Outros', ordem: (k + 1) * 10 }));
  const doc = (k: number, mes: string) => ({ id: `d-${mes}-${k}`, tipo_id: `t${(k * 5) % 17}`, ano_mes: mes, versao: 1, url: k % 9 === 4 ? null : `cli/f1/${mes}/d${k}.pdf`,
    nome: k % 3 === 0 ? `WhatsApp Image 2026-10-${String((k % 28) + 1).padStart(2, '0')} at 14.32.${String(k).padStart(2, '0')} (1).jpeg` : `Doc ${k + 1}.pdf`,
    tamanho_bytes: k % 4 === 0 ? 12_345_678 : 345_678, uploaded_em: `2026-10-${String((k % 28) + 1).padStart(2, '0')}T12:00:00Z` });
  const DOCS = [...Array.from({ length: N }, (_, k) => doc(k, '2026-10')), ...Array.from({ length: 3 }, (_, k) => doc(k, '2026-09'))];
  g.__bancoBancada = {
    from: (t: string, e: { eq: Record<string, unknown> }) => (t === 'catalogo_itens' ? TIPOS
      : t === 'pecuaria_fechamento_documentos' ? DOCS.filter((d) => d.ano_mes === e.eq.ano_mes) : []),
  };
  const montarDocs = async () => {
    const { DocumentosDoMesDialog } = await import('@/components/pecuaria/DocumentosDoMesDialog');
    const { useDocumentosDoMes } = await import('@/hooks/useDocumentosDoMes');
    function Hospedeiro() {
      const [mes, setMes] = React.useState('2026-10');
      const api = useDocumentosDoMes('cli', 'f1', mes);
      return <DocumentosDoMesDialog aberto aoFechar={() => {}} fazendaNome="Faz. Exemplo Sintética do Retiro" anoMes={mes} aoTrocarMes={setMes} api={api} />;
    }
    montar(<Hospedeiro />);
  };
  void montarDocs();
} else if (tela === 'comparar-cadastro') {
  /* NOTA-FORNECEDOR-COMPARAR-01 — o "Atualizar o cadastro" (comparar antes de gravar), dados SINTETICOS e longos:
     `v=` ''  o cadastro sem CNPJ, nome digitado a' mao (diferente: FORN-ACHAR-CNPJ-01 — "parece outro fornecedor", sem CNPJ/IE/razão) ·
          `mesmo` o cadastro sem CNPJ com a MESMA razão social (sem o "Ltda": o CNPJ vazio vem marcado) · `errado` o cadastro com OUTRO CNPJ ·
          `provavel` FORN-NOTA-ATUALIZAR-01: sem CNPJ, a razão escrita com um "e" a mais, o MESMO endereço e a mesma cidade ("provável o mesmo") */
  const montarComparar = async () => {
    const { CompararCadastroDialog } = await import('@/components/financeiro-v2/CompararCadastroDialog');
    const hoje = v === 'errado'
      ? { nome: 'Posto Exemplo Combustiveis e Lubrificantes da Regiao Centro Oeste Sintetico Ltda', cpf_cnpj: '11.444.777/0001-61', municipio: 'Campo Grande', uf: 'MS' }
      : v === 'mesmo' ? { nome: 'Cooperativa Agroindustrial Sintética dos Produtores Rurais de Exemplo e Região', cpf_cnpj: null, municipio: 'Campo Grande', uf: 'MS' }
      : v === 'provavel' ? { nome: 'Cooperativa Agroindustrial e Sintética dos Produtores Rurais de Exemplo e Região', nome_fantasia: 'Coop Exemplo', cpf_cnpj: null,
        logradouro: 'RODOVIA SINTETICA BR-000 KM 12, GALPAO 3', numero: 'S/N', bairro: 'DISTRITO INDUSTRIAL', cep: '79000000', municipio: 'CAMPO GRANDE', uf: 'MS' }
      : { nome: 'Pec.3M-Esc. Garças Cooperativa Agroindustrial Sintetica dos Produtores de Exemplo', cpf_cnpj: null, municipio: 'Campo Grande', uf: 'MS' };
    const proposta = { nome: 'COOPERATIVA AGROINDUSTRIAL SINTETICA DOS PRODUTORES RURAIS DE EXEMPLO E REGIAO LTDA', nome_fantasia: 'COOP EXEMPLO',
      cpf_cnpj: '11.222.333/0004-24', inscricao_estadual: '283456789', logradouro: 'Rodovia Sintetica BR-000 Km 12, Galpao 3', numero: 'S/N', bairro: 'Distrito Industrial',
      cep: '79000-000', municipio: 'Campo Grande', uf: 'MS' };
    raiz.render(<CompararCadastroDialog hoje={hoje} proposta={proposta} rotuloOrigem="Da nota (Receita)" uso={{ lancamentos: 9999, ultimo: '2026-10-20' }}
      emitente={{ documento: '11222333000424', nomes: [proposta.nome, proposta.nome_fantasia] }} onConfirmar={async () => null} onClose={() => {}}
      onEscolherOutro={() => {}} onCadastrarNovo={() => {}} />);
  };
  void montarComparar();
} else if (tela === 'juntar-lancamentos') {
  /* LANC-DUPLICATA-01 — "Juntar os dois lançamentos — fica UM", dados SINTÉTICOS e longos (o par Cardan × "Verificar NF" do mock):
     `v=` ''  a prévia (conta, situação e vencimento mudam) · `vinculos` o que sai estava casado no extrato (2 vínculos passam) ·
          `recusa` o banco recusa (a frase dele no diálogo, o Juntar travado) */
  const montarJuntar = async () => {
    const { JuntarLancamentosDialog } = await import('@/components/financeiro-v2/JuntarLancamentosDialog');
    g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn !== 'fn_lancamentos_juntar' ? null
      : v === 'recusa' ? { __erro: 'O que sai já está pago por outro caminho (casado no extrato com outro lançamento): confira antes de juntar.', __codigo: 'P0001' }
      : { antes: { conta_id: 'cc', status: 'programado', vencimento: '2026-10-10', valor: 805.69 }, depois: { conta_id: 'cartao', status: 'realizado', vencimento: '2026-10-13', valor: 805.69 },
        vinculos: v === 'vinculos' ? 2 : 0, sai_motivo: 'juntado com Cardan Sintético do Trator Exemplo 7815 NF 000.435.182' } };
    const nomes = new Map([['cc', 'C/C Sicredi Lavoura Sintética Exemplo 12345-6'], ['cartao', 'Cartão Sicredi Mastercard Sintético final 3114']]);
    const fica = { id: 'f1', descricao: 'Cardan Sintético do Trator Exemplo 7815 com Cruzeta e Maçaneta da Cabine (peças de reposição)',
      fornecedor: 'Shark Tratores e Peças Agrícolas Sintéticas do Centro-Oeste Ltda', valor: 805.69, documento: 'NF 000.435.182', contaId: 'cc', status: 'programado', vencimento: '2026-10-10' };
    const sai = { id: 's1', descricao: 'Verificar NF — compra no cartão Sicredi Mastercard Sintético', fornecedor: 'Shark Tratores e Peças Agrícolas Sintéticas do Centro-Oeste Ltda',
      valor: 805.69, documento: null, contaId: 'cartao', status: 'realizado', vencimento: '2026-10-13' };
    raiz.render(<JuntarLancamentosDialog fica={fica} sai={sai} nomeDaConta={(id) => nomes.get(id)} aoFechar={() => {}} aoJuntou={() => {}} />);
  };
  void montarJuntar();
} else if (tela === 'resolver-vencidos') {
  /* VENCIDOS-RESOLVER-01 — a lista "Resolver vencidos", dados SINTÉTICOS e longos (os seis casos; o cartão sem a função do Code 5):
     `v=` ''  a lista cheia (40 linhas: o corpo rola) · `vazio` nenhum vencido · `falha` a leitura falhou ("Tentar de novo") */
  const montarVencidos = async () => {
    const { ResolverVencidosDialog } = await import('@/components/financeiro-v2/ResolverVencidosDialog');
    const casos = ['extrato', 'duplicado', 'cartao', 'pago_direto', 'saldo_contrato', 'sem_pista'];
    const linhas = v === 'vazio' ? [] : Array.from({ length: 40 }, (_, i) => {
      const caso = casos[i % casos.length];
      return { lancamento_id: `v${i}`, caso, tipo_operacao: '2-Saídas', vencimento: `2026-${String(1 + (i % 11)).padStart(2, '0')}-${String(1 + (i % 27)).padStart(2, '0')}`,
        competencia: '2026-08-01', descricao: `Construção Armazém Sintético - Maquinários e Equipamentos do Exemplo (saldo do contrato, recurso próprio) ${i}`,
        fornecedor: 'Serralheria e Metalúrgica Sintética do Exemplo e Região Centro-Oeste Ltda', conta_id: 'bb', conta: 'Banco Sintético do Exemplo S/A — C/C 12345-6',
        valor: 9876543.21 - i * 1000, status: i % 2 ? 'programado' : 'previsto', mes_vizinho_pago: caso === 'sem_pista' && i % 4 === 0,
        vizinho: 'Arrendamento Sintético · 10/10/2026', par_lancamento_id: caso === 'duplicado' ? `p${i}` : null, par_extrato_id: caso === 'extrato' ? `x${i}` : null,
        par_conta_id: caso === 'extrato' ? 'bb' : null, par_data: '2026-11-16', nome_difere: caso === 'extrato' && i % 2 === 0, financiamento_id: null,
        prova: caso === 'sem_pista' || caso === 'cartao' ? null : '16/11 · PAGAMENTO DE BOLETO - SERRALHERIA E METALURGICA SINTETICA DO EXEMPLO LTDA · 99.999.999/0001-99' };
    });
    g.__bancoBancada = { from: () => [], rpc: (fn: string) => fn === 'fn_vencidos_proposta' ? (v === 'falha' ? { __erro: 'falha sintética' } : linhas)
      : fn === 'fn_vencido_cartao_proposta' ? { __erro: 'function does not exist', __codigo: '42883' } : null };
    raiz.render(<ResolverVencidosDialog clienteId="cli" aberto aoFechar={() => {}} nomeDaConta={() => 'Banco Sintético do Exemplo S/A'} abrirLancamento={() => {}} />);
  };
  void montarVencidos();
} else if (tela === 'tabela-auditoria') {
  /* AUDITORIA-ABA-01 — a tabela única de auditoria (a aba do lançamento), dados SINTÉTICOS e longos: um editar com 3 campos (sublinhas), o
     cancelar + desfazer conciliação do mesmo minuto (agrupado, título comprido), a classificação em Subcentro/Centro/Atividade. `v=` '' · `vazio` */
  const montarAuditoria = async () => {
    const { TabelaDeAuditoria } = await import('@/components/ui/tabela-de-auditoria');
    const { agruparNoMinuto, eventoDoLancamento, eventoDaConciliacao } = await import('@/lib/auditoria/linhasDaTrilha');
    const cat = { safra: () => 'Safra 26/27 Pecuária Sintética do Exemplo', fornecedor: () => 'Consultoria e Assessoria Agropecuária Sintética do Exemplo Ltda' };
    const cbi = { snapshot_historico_banco: 'PIX ENVIADO CONSULTORIA E ASSESSORIA AGROPECUARIA SINTETICA DO EXEMPLO', snapshot_extrato_data: '2026-08-06', snapshot_extrato_valor: -1234567.89 };
    const evs = v === 'vazio' ? [] : [
      eventoDoLancamento({ id: 'a1', acao: 'editou', criadoEm: '2026-12-02T17:36:00Z', autorId: 'u1', antes: { subcentro: 'Contabilidade, Jurídico e Consultoria Pecuária Sintética', centro_custo: 'Administração', escopo_negocio: 'pecuaria' },
        depois: { subcentro: 'Salários e Encargos Administrativos da Fazenda Sintética', centro_custo: 'Mão de Obra', escopo_negocio: 'agricultura' } }, 'Maria Sintética da Silva Exemplo', cat),
      eventoDaConciliacao({ id: 'a2', acao: 'conciliacao_desfeita', criadoEm: '2026-10-03T13:39:05Z', autorId: 'u1', antes: cbi, depois: cbi, motivo: 'mês errado na importação sintética do extrato de agosto' }, 'Maria Sintética da Silva Exemplo'),
      eventoDoLancamento({ id: 'a3', acao: 'cancelou', criadoEm: '2026-10-03T13:39:30Z', autorId: 'u1', antes: { cancelado: false }, depois: { cancelado: true, cancelado_motivo: 'arquivo desfeito: AGO26 -b7e4052e-a3cc-43ea-b199-2f3aa2b545a1.csv' } }, 'Maria Sintética da Silva Exemplo', cat),
      eventoDoLancamento({ id: 'a4', acao: 'editou', criadoEm: '2026-09-09T17:41:00Z', autorId: 'u1', antes: { descricao: 'PIX ENVIADO', numero_documento: '8031817', safra_id: null, valor: 10000 },
        depois: { descricao: 'Serviços prestados de consultoria e assessoria agropecuária sintética (contrato anual)', numero_documento: '000.000.090', safra_id: 's', valor: 1234567.89 } }, 'Maria Sintética da Silva Exemplo', cat),
      eventoDaConciliacao({ id: 'a5', acao: 'conciliacao_criada', criadoEm: '2026-09-09T13:55:00Z', autorId: 'u1', antes: null, depois: cbi, motivo: null }, 'Maria Sintética da Silva Exemplo'),
    ].filter((e): e is NonNullable<typeof e> => e !== null);
    function Hospedeiro() {
      return <div style={{ width: 1060, height: 380, padding: 8 }}><TabelaDeAuditoria linhas={agruparNoMinuto(evs)} /></div>;
    }
    montar(<Hospedeiro />);
  };
  void montarAuditoria();
} else if (tela === 'central-auditoria') {
  /* AUDITORIA-CENTRAL-01 — a Central de Auditoria com dado SINTÉTICO e longo (o pior caso): 40 linhas do audit_log (lançamento criado + NF + boleto
     no mesmo minuto = 1 linha; editar de valor; cancelar com motivo comprido; conciliação; fornecedor; extrato), nomes e descrições de 100+
     caracteres. `v=` '' · `vazio` (nenhum evento) · `detalhe` (o detalhe aberto na 1ª linha) */
  const montarCentral = async () => {
    const { AuditoriaTab } = await import('@/pages/AuditoriaTab');
    const L = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
    const desc = 'Diesel B S10 aditivado, Arla 32 granel e filtros de combustível sintéticos para a frota da fazenda (NF de exemplo)';
    const forn = 'Comércio de Máquinas e Implementos Agrícolas Sintéticos do Exemplo e Região Ltda';
    const quem = 'Maria Sintética da Silva Exemplo de Oliveira';
    const base = '2026-12-02T';
    const audit: any[] = [];
    for (let i = 0; i < 8; i++) {
      const h = String(20 - i).padStart(2, '0');
      audit.push({ id: `c${i}`, created_at: `${base}${h}:10:05Z`, usuario_id: 'u1', modulo: 'financeiro', acao: 'criou', tabela_origem: 'financeiro_lancamentos_v2', registro_id: L(i), resumo: null,
        dados_anteriores: null, dados_novos: { descricao: `${desc} ${i}`, valor: 1234567.89, favorecido_id: 'f1', cancelado: false } });
      audit.push({ id: `d${i}`, created_at: `${base}${h}:10:20Z`, usuario_id: 'u1', modulo: 'financeiro', acao: 'criou', tabela_origem: 'financeiro_lancamento_documentos', registro_id: `doc${i}`, resumo: null,
        dados_anteriores: null, dados_novos: { lancamento_id: L(i), especie: 'nf', numero: '000.123.456', nome: 'nota.pdf', url: 'https://exemplo/nota.pdf' } });
      audit.push({ id: `b${i}`, created_at: `${base}${h}:10:40Z`, usuario_id: 'u1', modulo: 'financeiro', acao: 'criou', tabela_origem: 'financeiro_lancamento_documentos', registro_id: `bol${i}`, resumo: null,
        dados_anteriores: null, dados_novos: { lancamento_id: L(i), especie: 'boleto', nome: 'boleto.pdf' } });
      audit.push({ id: `e${i}`, created_at: `${base}${h}:05:00Z`, usuario_id: 'u1', modulo: 'financeiro', acao: 'editou', tabela_origem: 'financeiro_lancamentos_v2', registro_id: L(i), resumo: null,
        dados_anteriores: { descricao: `${desc} ${i}`, valor: 974.63, favorecido_id: 'f1', data_vencimento: '2026-11-10' }, dados_novos: { descricao: `${desc} ${i}`, valor: 1234567.89, favorecido_id: 'f1', data_vencimento: '2026-12-10' } });
      audit.push({ id: `x${i}`, created_at: `${base}${h}:01:00Z`, usuario_id: 'u1', modulo: 'financeiro', acao: 'cancelou', tabela_origem: 'financeiro_lancamentos_v2', registro_id: L(100 + i), resumo: null,
        dados_anteriores: { descricao: 'Energia elétrica da sede sintética', valor: 482.3, cancelado: false }, dados_novos: { descricao: 'Energia elétrica da sede sintética', valor: 482.3, cancelado: true, cancelado_motivo: 'Mês sem consumo de energia na sede sintética do exemplo (medidor desligado para manutenção)' } });
      audit.push({ id: `k${i}`, created_at: `${base}${h}:00:30Z`, usuario_id: 'u1', modulo: 'financeiro', acao: 'criou', tabela_origem: 'conciliacao_bancaria_itens', registro_id: `cb${i}`, resumo: null,
        dados_anteriores: null, dados_novos: { lancamento_id: L(i), snapshot_historico_banco: 'DÉBITO AUTOMÁTICO PEDÁGIO CONCESSIONÁRIA SINTÉTICA DO EXEMPLO', snapshot_extrato_data: '2026-11-10' } });
      audit.push({ id: `f${i}`, created_at: `${base}${h}:00:10Z`, usuario_id: 'u1', modulo: 'financeiro', acao: 'editou', tabela_origem: 'financeiro_fornecedores', registro_id: `f${i}`, resumo: null,
        dados_anteriores: { nome: forn, tipo_recebimento: null, pix_tipo_chave: null }, dados_novos: { nome: forn, tipo_recebimento: 'PIX', pix_tipo_chave: 'email' } });
    }
    g.__bancoBancada = {
      from: (t: string) => t === 'audit_log' ? (v === 'vazio' ? [] : audit)
        : t === 'financeiro_lancamentos_v2' ? Array.from({ length: 8 }, (_, i) => ({ id: L(i), descricao: `${desc} ${i}`, valor: -1234567.89, favorecido_id: 'f1' }))
        : t === 'financeiro_fornecedores' ? [{ id: 'f1', nome: forn }]
        : t === 'cliente_membros' ? [{ user_id: 'u1' }]
        : t === 'profiles' ? [{ user_id: 'u1', nome: quem }] : [],
      rpc: () => null,
    };
    montar(<div style={{ height: '100%' }}><AuditoriaTab /></div>);
    if (v === 'detalhe') {
      for (let i = 0; i < 50 && !document.querySelector('[data-testid="central-linha"]'); i++) await new Promise((r) => setTimeout(r, 100));
      document.querySelector<HTMLElement>('[data-testid="central-linha"]')?.click();
    }
  };
  void montarCentral();
} else if (tela === 'itens-nota') {
  /* ITENS-NOTA-01 — os itens da nota fora do lancamento, com dado SINTETICO (a nota de 3 itens do teste, repetida):
     `v=` ''         o dialogo da aba Documentos da OC, PIOR CASO: 40 itens, metade com descricao de 120 caracteres (o corpo rola no quadro)
         `guardadas` "Itens das notas ja' guardadas" (o backfill): 30 candidatas, 4 sem arquivo no armazenamento; o Simular le^ de verdade */
  const montarItens = async () => {
    const { itensDoXml } = await import('@/lib/financeiro/nfe/itensDaNota');
    const { XML_ITENS_SINTETICO } = await import('@/lib/financeiro/nfe/__fixtures__/xmlItensSintetico');
    const bytes = new TextEncoder().encode(XML_ITENS_SINTETICO).buffer;
    if (v === 'guardadas') {
      const { ItensDasNotasGuardadasDialog } = await import('@/components/financeiro-v2/ItensDasNotasGuardadasDialog');
      const chave = (k: number) => `5026091122233300042455001${String(k).padStart(9, '0')}1000000010`;
      const docs = Array.from({ length: 30 }, (_, k) => ({ chave_acesso: chave(k), numero: String(1000 + k).padStart(9, '0'), url: k % 7 === 3 ? `cli/sumiu-${k}.pdf` : `cli/nota-${k}.xml` }));
      const nfe = utf8(montarNFe({}));   /* a NF-e SINTETICA completa (6 itens) — o arquivo que o Simular le^ de verdade */
      g.__arquivosBancada = Object.fromEntries(docs.filter((d) => d.url.endsWith('.xml')).map((d) => [d.url, nfe]));
      g.__bancoBancada = {
        from: (t: string) => t === 'financeiro_lancamento_documentos' ? docs.slice(0, 18) : t === 'zoo_operacao_documentos' ? docs.slice(18) : [],
        rpc: (fn: string, a: any) => fn === 'fn_nota_fiscal_gravar' ? { acao: 'criada', itens: a.p_itens.length, soma_cent: a.p_nota.totais.nota_cent, nota_cent: a.p_nota.totais.nota_cent, confere: true, simulado: true } : null,
      };
      raiz.render(<ItensDasNotasGuardadasDialog clienteId="cli" onClose={() => {}} />);
      return;
    }
    const { ItensDaNotaDialog } = await import('@/components/financeiro-v2/ItensDaNotaDialog');
    const base: any = itensDoXml(bytes);
    const LONGA = 'DEFENSIVO AGRICOLA SINTETICO DE NOME MUITO COMPRIDO PARA O PIOR CASO DA BANCADA COM EMBALAGEM DE 20 LITROS E LOTE ';
    /* NOTA-RECEITA-DANFE-ANEXO-01 — `v=dois`: a nota de 2 itens (a tabela encolhe; sem o bloco branco) */
    const itens = Array.from({ length: v === 'dois' ? 2 : 40 }, (_, k) => ({ ...base.itens[k % 3], nItem: k + 1, descricao: k % 2 ? `${LONGA}${k}`.slice(0, 120) : base.itens[k % 3].descricao }));
    const soma = (f: (i: any) => number) => itens.reduce((s, i) => s + f(i), 0);
    const lidos = { ...base, itens, totais: { ...base.totais, produtosCent: soma((i) => i.produtoCent), descontoCent: soma((i) => i.descontoCent),
      freteCent: soma((i) => i.freteCent), seguroCent: soma((i) => i.seguroCent), outrasCent: soma((i) => i.outrasCent), notaCent: soma((i) => i.liquidoCent) } };
    const cabecalho = { chave: '50260911222333000424550010000032411000000010', origem: 'xml', numero: '3241', serie: '1', emissao: '2026-09-29', natureza: 'VENDA',
      regime: '3', emitenteDocumento: '11222333000424', emitenteNome: 'COOPERATIVA AGROINDUSTRIAL SINTETICA DOS PRODUTORES RURAIS DO MATO GROSSO DO SUL E REGIAO CENTRO OESTE LTDA' };
    /* NOTA-PDF-IBS-CBS-01 — `v=pdf-sem-ibs`: a nota lida do PDF que não escreve o IBS/CBS (o selo âmbar "falta o XML"); `v=pdf-ibs-total`:
       o PDF que escreve só o TOTAL (o selo com o total lido). Os mesmos 40 itens, SINTÉTICOS. */
    if (v === 'pdf-sem-ibs' || v === 'pdf-ibs-total') {
      cabecalho.origem = 'pdf';
      lidos.origem = 'pdf';
      lidos.itens = lidos.itens.map((i: any) => ({ ...i, ibsCbs: null }));
      if (v === 'pdf-ibs-total') lidos.totais = { ...lidos.totais, ibsCbs: { vCBS: '30.42', vIBSUF: '3.38', vIBSMun: '0.00', vIBS: '3.38' } };
    }
    raiz.render(<ItensDaNotaDialog clienteId="cli" chave={cabecalho.chave} onClose={() => {}} carregar={async () => ({ cabecalho, lidos } as any)} />);
  };
  void montarItens();
} else if (tela === 'volta-origem') {
  /* NAV-VOLTA-ORIGEM-01 — a peça (`useCamadas`) no caso das Notas da Receita, SINTÉTICO: a lista de baixo + um "Da nota fiscal" de mentira
     por cima (Fechar · Lançar). Lançar tira a nota da lista (como a releitura do app) e volta: a próxima linha fica destacada. */
  const montarVolta = async () => {
    const { NotasDaReceitaDialog } = await import('@/components/fiscal/NotasDaReceitaDialog');
    const { Camada, useCamadas } = await import('@/components/ui/camadas');
    const { Dialog, DialogContent, DialogTitle } = await import('@/components/ui/dialog');
    const { DADOS_RECEITA_BANCADA } = await import('./dados/notasReceita');
    const { useEffect, useState } = await import('react');
    function Volta() {
      const camadas = useCamadas<'receita' | 'xml'>();
      /* a lista entra como camada (como o "Notas da Receita" do Financeiro: `camadas.abrir('receita')`) */
      useEffect(() => { camadas.abrir('receita'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
      const [dados, setDados] = useState(DADOS_RECEITA_BANCADA);
      const [nota, setNota] = useState<string | null>(null);
      return (<>
        <Camada coberta={camadas.coberta('receita')}>
          <NotasDaReceitaDialog clienteNome="Cliente Bancada" dados={dados} carregando={false} erro={null} aoFechar={() => {}} aoVincular={async () => null}
            lerXml={async () => '<nfeProc/>'} retorno={camadas.retornoPara('receita')}
            aoLancar={(arquivo) => { setNota(arquivo.name.replace(/^NFe|\.xml$/g, '')); camadas.abrir('xml', 'receita'); }} />
        </Camada>
        {camadas.aberta('xml') && (
          <Dialog open><DialogContent className="w-[520px] max-w-none p-4" data-testid="volta-de-cima">
            <DialogTitle className="text-[13px]">Da nota fiscal (simulado)</DialogTitle>
            <p className="text-[11px] text-muted-foreground">A lista de baixo segue montada, invisível: a aba, os filtros, a ordem e a rolagem ficam.</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="rounded border px-2 py-1 text-[11px]" data-testid="volta-fechar" onClick={() => camadas.fechar('xml')}>Fechar</button>
              <button type="button" className="rounded bg-primary px-2 py-1 text-[11px] text-primary-foreground" data-testid="volta-lancar"
                onClick={() => { setDados((d) => ({ ...d, lista: d.lista.filter((n) => n.chave !== nota) })); camadas.fechar('xml', 'salvou', nota); }}>Lançar</button>
            </div>
          </DialogContent></Dialog>
        )}
      </>);
    }
    montar(<Volta />);
  };
  void montarVolta();
} else if (tela === 'ligar-compra') {
  /* ENTREGA-FUTURA-LIGAR-01 — o "Ligar à compra" com dado SINTÉTICO: 15 remessas de milho (kg) de um produtor, 2 já ligadas, a compra em
     3 parcelas + 1 frete; `v=curta` = 2 remessas, sem faturamento citado (o 2º cliente da UI-LARGURA-FIXA-01) */
  const montarLigar = async () => {
    const { LigarACompraDialog } = await import('@/components/fiscal/LigarACompraDialog');
    const { montarLista } = await import('@/lib/fiscal/notasDaReceita');
    const emit = '11122233344';
    const ch = (n: number) => `50260902935843000105558900${String(n).padStart(9, '0')}159006279`.slice(0, 44);
    const fat = '50251202935843000105558900085680451000000001';
    const qtd = v === 'curta' ? 2 : 15;
    const linhas = Array.from({ length: qtd }, (_, k) => ({ id: `r${k}`, titularId: 't', chave: ch(9335106 + k * 37), situacao: 'xml', emitenteDocumento: emit,
      emitenteNome: v === 'curta' ? 'Produtor Exemplo' : 'Produtor Rural Exemplo de Nome Bem Comprido da Fazenda Sintética', emissao: `2026-${k < 7 ? '09' : '10'}-${String(3 + (k % 20)).padStart(2, '0')}`,
      valorCent: (k % 3 === 0 ? 4706000 : 1190000 + k * 13000), notaId: null, recebidoEm: null, eventos: [], temXml: true }));
    const at = new Map(linhas.map((l) => [l.chave, { cfops: ['5116'], tpNF: '1', natOp: 'REMESSA ENTREGA FUTURA', refs: v === 'curta' ? [] : [fat], dups: [], tpags: [] }]));
    const noSistema = new Set(v === 'curta' ? [] : [linhas[0].chave, linhas[1].chave]);
    const lista = montarLista(linhas, new Map([['t', 'Produtor']]), noSistema, new Map(), at, '2026-11-22');
    const alvo = lista.find((x) => x.sit === 'nao_financeira') ?? lista[0];
    const xmlDe = (id: string) => {
      const l = linhas.find((x) => x.id === id);
      const kg = ((l?.valorCent ?? 0) / 100).toFixed(4);
      return `<nfeProc><NFe><infNFe Id="NFe${l?.chave ?? ''}" versao="4.00"><ide><mod>55</mod><nNF>${Number((l?.chave ?? '').slice(25, 34))}</nNF><serie>890</serie><dhEmi>${l?.emissao}T10:00:00-04:00</dhEmi><tpNF>1</tpNF><natOp>REMESSA</natOp><finNFe>1</finNFe></ide>`
        + `<emit><CPF>${emit}</CPF><xNome>Produtor Exemplo</xNome></emit><dest><CNPJ>12345678000190</CNPJ><xNome>Cliente</xNome></dest>`
        + `<det nItem="1"><prod><cProd>1</cProd><xProd>MILHO DEBULHADO</xProd><CFOP>5116</CFOP><uCom>KG</uCom><qCom>${kg}</qCom><vUnCom>1.00</vUnCom><vProd>${((l?.valorCent ?? 0) / 100).toFixed(2)}</vProd></prod></det>`
        + `<total><ICMSTot><vProd>${((l?.valorCent ?? 0) / 100).toFixed(2)}</vProd><vFrete>0.00</vFrete><vDesc>0.00</vDesc><vNF>${((l?.valorCent ?? 0) / 100).toFixed(2)}</vNF></ICMSTot></total></infNFe></NFe></nfeProc>`;
    };
    const lancs = [1, 2, 3].map((p) => ({ id: `l${p}`, vencimento: `2026-0${6 + p}-20`, pagamento: `2026-0${6 + p}-20`, competencia: '2026-07-01',
      descricao: `Compra 10.000 sc milho ${p}/3`, valorCent: 20000000, status: 'realizado', conciliado: false, financiamentoId: null, numeroDocumento: null,
      parcelas: [], por: ['escolhido'], cancelado: false, fornecedorId: 'f1', fornecedorNome: 'Produtor Exemplo', fornecedorPor: 'cnpj' }))
      .concat([{ id: 'l9', vencimento: '2026-08-02', pagamento: null, competencia: '2026-08-01', descricao: 'Frete do milho até a fazenda (carreta graneleira terceirizada)',
        valorCent: 950000, status: 'programado', conciliado: false, financiamentoId: null, numeroDocumento: null, parcelas: [], por: ['escolhido'], cancelado: false,
        fornecedorId: 'f1', fornecedorNome: 'Produtor Exemplo', fornecedorPor: 'cnpj' }]);
    raiz.render(<LigarACompraDialog n={alvo} lista={lista} clienteId="cli" lerXml={async (id) => xmlDe(id)} aoFechar={() => {}}
      carregar={async () => ({ ok: true, valor: lancs })} ligar={async () => ({ ligadas: 0, falhas: [] })}
      buscarFaturamento={async () => ({ ok: false, frase: 'bancada' })} />);
  };
  void montarLigar();
} else if (tela === 'abrindo-a-nota') {
  /* NOTA-ABRIR-RAPIDO-01 — o "Abrindo a nota…" do clique no "Lançar": o tamanho do Novo Lançamento, a peça da marca */
  void import('@/components/financeiro-v2/AbrindoANota').then(({ AbrindoANota }) => montar(<AbrindoANota aberto aoFechar={() => {}} />));
} else if (tela === 'danfe-guardadas') {
  /* NOTA-RECEITA-DANFE-ANEXO-01 — o gesto "DANFE das notas já guardadas" com dado SINTÉTICO: 21 notas (emitentes compridos, a 8.702 em 4
     parcelas, 2 sem o XML no armazenamento) ou `v=curta` (2 notas, nomes curtos — o 2º cliente da UI-LARGURA-FIXA-01) */
  const montarDanfes = async () => {
    const { DanfeDasNotasGuardadasDialog } = await import('@/components/financeiro-v2/DanfeDasNotasGuardadasDialog');
    const ch = (n: number) => `5026091122233300042455001${String(n).padStart(9, '0')}1000000010`;
    const NOMES = ['Cooperativa Agroindustrial Sintética dos Produtores Rurais do Centro-Oeste Ltda', 'Casa Agro Exemplo', 'Veterinária Exemplo de Nome Comprido Ltda'];
    const n = v === 'curta' ? 2 : 21;
    const cands = Array.from({ length: n }, (_, k) => ({ chave: ch(8000 + k), ligados: k === 0 ? ['p2', 'p3', 'p4'] : [],
      doc: { id: `x${k}`, lancamento_id: `l${k}`, chave_acesso: ch(8000 + k), nome: `NFe-${8000 + k}.xml`, tipo: 'application/xml', url: `cli/x${k}.xml`,
        especie: 'nf', numero: String(k === 0 ? 8702 : 98000 + k * 37), serie: '1', data_emissao: `2026-09-${String(1 + (k % 28)).padStart(2, '0')}`,
        valor_documento: 259.5, emitente_id: null, emitente_nome: v === 'curta' ? ['Agro Sul', 'Pet Vet'][k] : NOMES[k % 3], emitente_documento: '01440000000200' } }));
    const gerar = async (_c: string, c: { doc: { id: string } }): Promise<{ ok: true; bytes: number } | { ok: false; frase: string }> => (['x5', 'x13'].includes(c.doc.id)
      ? { ok: false, frase: 'sem XML guardado' } : { ok: true, bytes: 78000 + c.doc.id.length * 1500 });
    raiz.render(<DanfeDasNotasGuardadasDialog clienteId="cli" onClose={() => {}} ler={async () => ({ ok: true, valor: cands })} gerar={gerar}
      titulares={async () => ['t1']} buscar={async () => ({ ok: false, frase: 'bancada' })}
      /* BLOQUEIO-01 — `&prox=1`: o produtor na espera da Receita (o botão diz "próxima às HH:MM" e não chama) */
      proxima={async () => (new URLSearchParams(location.search).get('prox') === '1' ? new Date(Date.now() + 40 * 60_000).toISOString() : null)} />);
  };
  void montarDanfes();
} else if (tela === 'custeio-txt') {
  /* CONC-CUSTEIO-FONTE-01 — Conciliação › Importar banco › "Relatório de custeio", no molde do caso do Gabriel (69 itens, divergência em 3
     escopos), com TXT SINTÉTICO no formato do relatório: 3 famílias, 45 itens de nome comprido; os subtotais impressos de 3 sub-famílias
     NÃO batem (a faixa de divergência com as 3 linhas). A seção imita a do `ImportarBancoInline` (cabeçalho preso + a aba), numa área que rola. */
  const montarCusteio = async () => {
    const { default: CusteioTxtImportTab } = await import('@/v2/pages/CusteioTxtImportTab');
    const brlTxt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const linha = (rot: string, nome: string, v: number) => `    ${rot}${' '.repeat(Math.max(1, 13 - rot.length))}${nome.padEnd(40)}${brlTxt(v).padStart(12)}`;
    const item = (nome: string, v: number) => `                 ${nome.padEnd(42)}${brlTxt(v).padStart(12)}`;
    const FAMILIAS: [string, [string, number][]][] = [
      ['ANIMAIS', [['Produtos Veterinarios', 15], ['Sal Mineral e Racao', 10]]],
      ['MANUTENCAO', [['Pecas de Maquinas e Implementos Agricolas', 12]]],
      ['DIVERSOS', [['Despesas Diversas de Escritorio', 8]]],
    ];
    const corpo: string[] = [];
    let total = 0; let k = 0; let erradas = 0;
    const blocos = FAMILIAS.map(([fam, subs]) => {
      const linhasSub = subs.map(([sub, n]) => {
        const itens = Array.from({ length: n }, (_, i) => { k += 1; return [(k % 7 === 3 ? `PRODUTO SINTETICO ${k} COM DESCRICAO MUITO COMPRIDA DO RELATORIO DA FAZENDA QUE NAO CABE NUMA LINHA SO DA TABELA ${i % 3 ? 'LT' : 'KG'}` : `PRODUTO SINTETICO ${k} COM DESCRICAO COMPRIDA DO RELATORIO ${i % 3 ? 'LT' : 'KG'}`), 37.5 * k + 0.4] as [string, number]; });
        const soma = itens.reduce((x, [, v]) => x + v, 0);
        const impresso = erradas < 3 ? soma + 10 * (erradas++ + 1) : soma;
        return { sub, itens, soma, impresso };
      });
      const somaFam = linhasSub.reduce((x, l) => x + l.soma, 0);
      total += somaFam;
      return { fam, linhasSub, somaFam };
    });
    for (const b of blocos) {
      corpo.push(linha('Família:', b.fam, b.somaFam));
      for (const l of b.linhasSub) { corpo.push(linha('Sub-Fam:', l.sub, l.impresso)); for (const [n, v] of l.itens) corpo.push(item(n, v)); }
    }
    const txt = ['R J', 'Sistema de Compras', 'Emissão 06/11/2026 Hr. 14:29:06 Pag. 1', '------------------------------------------------------------------',
      'Custeio Analítico                 Período: 01/10/2026 a 31/10/2026', 'Descrição                                             Valor em Real',
      linha('Fazenda:', 'FAZENDA SINTETICA DA BANCADA', total), ...corpo].join('\r\n');
    const arquivo = new File([txt], 'PLANILHA DESP FAZ SINTETICA 102026.txt', { type: 'text/plain' });
    g.__bancoBancada = { from: () => [], rpc: () => null };
    montar(
      <div className="h-screen overflow-y-auto bg-background" data-testid="bancada-custeio">
        <div className="rounded-lg border border-border bg-card px-2">
          <div className="sticky top-0 z-30 flex h-[30px] items-center gap-2 bg-card">
            <span className="text-[10px] font-semibold text-muted-foreground">Relatório de custeio</span>
            <span className="truncate tabular-nums text-[10px]">{arquivo.name}</span>
          </div>
          <CusteioTxtImportTab arquivoInicial={arquivo} contaBancariaId="conta-bancada" />
        </div>
      </div>);
  };
  void montarCusteio();
} else if (tela === 'documento-nota') {
  /* P127 + P128c — o "Novo documento" do Editar lançamento que LÊ A NOTA solta no Arquivo. O cenário solta o XML SINTÉTICO exposto aqui
     (`__xmlDaBancada`: NF 74974 no molde do print, R$ 408,77, 1 duplicata, 1 item, emitente com nome comprido) ou um PDF que não se lê.
     O lançamento diz outra emissão, outro valor e outro favorecido: a faixa mostra as três divergências lado a lado. */
  const montarDoc = async () => {
    const { FormDocumento } = await import('@/components/financeiro-v2/AbaDocumentosLancamento');
    g.__xmlDaBancada = montarNFe({ numero: '74974', vNF: '408.77', duplicatas: [['001', '2026-09-24', '408.77']],
      nomeEmitente: 'COMERCIO SINTETICO DE PARAFUSOS E FERRAMENTAS INDUSTRIAIS DO CENTRO OESTE LTDA',
      itens: [['PARAFUSO SINTETICO SEXTAVADO M8 X 40 ZINCADO', '100.0000', 'UN', '408.77']] });
    const api: any = { documentos: [], confronto: null, loading: false, saving: false, operacaoId: null, operacaoTipo: null,
      registrar: async () => ({ id: 'x', origem: 'lancamento', operacaoId: null }), editar: async () => true, cancelar: async () => true,
      anexar: async () => true, urlAssinada: async () => null, recarregar: async () => {} };
    /* P164 — `v=confere`: o lançamento diz o valor da nota (e não tem emitente): a nota CONFERE e a faixa diz, pela prévia do banco falso (a
       `fn_nota_completar` com `p_simular`), o que o lançamento fica — nº, tipo e competência */
    const confere = q.get('v') === 'confere';
    /* P167 — `v=cancelar`: editar a NF ligada a 6 parcelas e abrir "Cancelar nota" (a confirmação no RODAPÉ, à vista); `v=repetida`: a mesma NF
       (o mesmo XML) já registrada aqui — a faixa "Esta NF já está registrada…" com "Abrir a que já existe" */
    const DOC_BANCADA = { id: 'doc-bancada', origem: 'lancamento', operacaoId: null, especie: 'nf', especieOC: null, nome: 'nf 74974', numero: '000.074.974',
      serie: '1', chaveAcesso: null, dataEmissao: '2026-09-30', valorDocumento: 408.77, url: 'x', tipo: 'application/xml', tamanhoBytes: 1, observacao: null,
      emitenteId: null, emitenteNome: 'COMERCIO SINTETICO DE PARAFUSOS E FERRAMENTAS INDUSTRIAIS DO CENTRO OESTE LTDA', emitenteDocumento: null, cancelado: false,
      canceladoMotivo: null, versao: 1, ligadoAQtd: 6 };
    if (q.get('v') === 'repetida') api.documentos = [DOC_BANCADA];
    /* NOTA-LIGAR-LANCAMENTO-01 — `v=ligar`: o molde do caso NJ, SINTÉTICO — nota de R$ 280.500 em 2 duplicatas (15% + 85%) da filial 0001-81 anexada
       a um lançamento de 42.075 da filial 0014-94 (mesma razão social): a linha da filial com "Trocar para a filial da nota", o quadro (a 001 é este
       lançamento, a 002 a liberação direta de um contrato) e a participação sugerida 15%. `&troca=1` no cenário abre a prévia da troca. */
    const ligar = q.get('v') === 'ligar';
    if (ligar) {
      g.__xmlDaBancada = montarNFe({ numero: '73007', vNF: '280500.00', duplicatas: [['001', '2026-09-02', '42075.00'], ['002', '2026-10-01', '238425.00']],
        nomeEmitente: 'MAQUINAS AGRICOLAS SINTETICAS DO CENTRO OESTE E REGIAO DO BOLSAO SUL-MATO-GROSSENSE LTDA',
        itens: [['PLANTADEIRA SINTETICA ARTICULADA DE 12 LINHAS COM KIT DE ADUBO', '1.0000', 'UN', '280500.00']] });
      const F01: any = { ...LEITOR[0], id: 'maq-0001', nome: 'Maquinas Agricolas Sinteticas do Centro Oeste e Regiao do Bolsao Sul-mato-grossense Ltda', cpf_cnpj: '11.222.333/0001-81', ativo: true };
      const F14: any = { ...F01, id: 'maq-0014', cpf_cnpj: '11.222.333/0014-94' };
      g.__fornecedoresBancada = [...LEITOR, F01, F14];
      g.__bancoBancada = {
        from: (t: string, e: any) => {
          if (t === 'financeiro_fornecedores' && e?.in?.cpf_cnpj) return [F01];
          if (t === 'financeiro_fornecedores') return [F01, F14];
          if (t === 'financiamento_liberacoes') return [{ id: 'lib-1', data: '2026-10-01', valor: 238425, financiamento_id: 'fin-1' }];
          if (t === 'financiamentos') return [{ id: 'fin-1', numero_contrato: 'CT-6362662/26-SINTETICO' }];
          return [];
        },
        rpc: (fn: string) => (fn === 'fn_nota_ja_lancada' ? [] : fn === 'fn_lancamentos_trocar_favorecido' ? { ok: true, lancamentos: 1, soma: 42075, origens: [],
          meses_fechados: [], conciliados: 0 } : null),
      };
    }
    if (confere) g.__bancoBancada = { from: () => [], rpc: (fn: string, a: any) => (fn !== 'fn_nota_completar' ? null : { ok: true, recusas: [], efeito_dre: [],
      linhas: (a.p_lancamentos ?? []).map((x: any) => ({ id: x.id, descricao: null, situacao: 'conciliada', parcela_n: null, campos: {
        numero_documento: { hoje: '74974', fica: x.numero_documento, muda: true, hoje_nome: null, fica_nome: null, cadeado: null },
        tipo_documento: { hoje: null, fica: x.tipo_documento, muda: true, hoje_nome: null, fica_nome: null, cadeado: null },
        data_competencia: { hoje: '2026-08-24', fica: x.data_competencia, muda: true, hoje_nome: null, fica_nome: null, cadeado: null } } })) }) };
    montar(<FormDocumento api={api} documento={q.get('v') === 'cancelar' ? DOC_BANCADA : null} clienteId="cli" onFechar={() => {}} onAbrirExistente={() => {}}
      sugestao={confere ? { numero: '74974', dataEmissao: '2026-08-24', valor: 408.77, emitenteId: null }
        : ligar ? { numero: null, dataEmissao: '2026-09-01', valor: 42075, emitenteId: 'maq-0014', vencimento: '2026-09-02' }
        : { numero: '74974', dataEmissao: '2026-08-24', valor: 400, emitenteId: LEITOR[0]?.id ?? null }}
      completarPelaNota={confere || ligar ? { lancamentoId: 'lanc-bancada', onCompletado: () => {}, onFornecedorTrocado: () => {} } : undefined}
      onCriarFornecedor={async () => 'bancada'}
      onVerOQueANotaMuda={async () => null} />);
  };
  void montarDoc();
} else if (tela === 'previa-completar') {
  /* P128b — a PRÉVIA CAMPO A CAMPO do "Completar com a nota", no molde da Casa da Cerca (5 parcelas: 1 conciliada, 3 pagas, 1 programada) com
     nomes SINTÉTICOS compridos. O banco falso faz o papel da `fn_nota_completar` com `p_simular`: o que o pedido traz muda, o resto é "igual",
     conta/valor/vencimento das pagas têm cadeado. `cam=2`: o caminho 2 (Venc./Valor da nota na programada); `v=recusa`: o mês fechado. */
  const montarPrevia = async () => {
    const { PreviaCompletar } = await import('@/components/financeiro-v2/PreviaCompletar');
    const { baseDaDescricao } = await import('@/lib/financeiro/nfe/notaCompletar');
    const cam2 = q.get('cam') === '2';
    const SIT = ['conciliada', 'realizada', 'realizada', 'realizada', 'programada'];
    const NOMES: Record<string, string> = { f0: 'Comercio Sintetico de Arames e Mourões do Centro Oeste Ltda', f1: 'Cercas Sinteticas Rurais Ltda',
      z0: 'Fazenda Sintetica Boa Vista do Rio Comprido', z1: 'Fazenda Sintetica Boa Vista', c0: 'Banco Sintetico 0001-2 c/c 99999-9', c1: 'Caixa Sintetica',
      p0: 'Manutenção de Cercas e Benfeitorias', p1: 'Investimento em Benfeitorias Rurais', s0: '2030/31', s1: '2031/32' };
    const HOJE: Record<string, unknown> = { descricao: 'CERCAS SINTETICAS - parcela', favorecido_id: 'f0', fazenda_id: 'z0', conta_bancaria_id: 'c0',
      plano_conta_id: 'p0', numero_documento: '', data_competencia: '2031-05-02', safra_id: 's0' };
    g.__bancoBancada = { from: () => [], rpc: (fn: string, a: any) => {
      if (fn !== 'fn_nota_completar') return null;
      if (q.get('v') === 'recusa') return { ok: false, recusas: [{ frase: 'O mês 05/2031 está fechado: reabra antes de mudar a competência de «Cercas Sinteticas Rurais Ltda - parcela 1/5».' }], linhas: [], efeito_dre: [] };
      const linhas = (a.p_lancamentos ?? []).map((x: any, k: number) => {
        const paga = SIT[k] !== 'programada';
        const campos: Record<string, unknown> = {};
        /* P163 v4 — `v=difere`: a 3/5 numa fazenda diferente (a coluna Fazenda aparece; as outras opcionais, iguais, não) */
        const hojeDela: Record<string, unknown> = q.get('v') === 'difere' && k === 2 ? { ...HOJE, fazenda_id: 'z1' } : HOJE;
        for (const [c, h] of Object.entries(hojeDela)) {
          const fica = c in x ? x[c] : h;
          const cad = paga && c === 'conta_bancaria_id' ? `${SIT[k]}: conta, valor e vencimento não mudam` : null;
          campos[c] = { hoje: h, fica: cad ? h : fica, muda: !cad && fica !== h, hoje_nome: NOMES[String(h)] ?? null, fica_nome: NOMES[String(fica)] ?? null, cadeado: cad };
        }
        const venc = `2031-${String(5 + k).padStart(2, '0')}-20`;
        campos.data_vencimento = { hoje: venc, fica: x.data_vencimento ?? venc, muda: !paga && !!x.data_vencimento && x.data_vencimento !== venc, cadeado: paga ? 'paga' : null };
        campos.valor = { hoje: 631.98, fica: x.valor ?? 631.98, muda: !paga && x.valor !== undefined && x.valor !== 631.98, cadeado: paga ? 'paga' : null };
        return { id: x.id, descricao: `CERCAS SINTETICAS - parcela ${k + 1}/5`, situacao: SIT[k], parcela_n: k + 1, campos };
      });
      /* o efeito no DRE como o banco o calcula: só onde o subcentro ou o mês mudam (P163-1 — era fixo, e dizia "vão para Investimento" com o
         Subcentro desmarcado) */
      const grupos = new Map<string, { mes_de: string; subcentro_de: string; mes_para: string; subcentro_para: string; valor: number; lancamentos: number }>();
      for (const l of linhas) {
        const c: any = l.campos;
        const sub_de = NOMES[String(c.plano_conta_id.hoje)]; const sub_para = NOMES[String(c.plano_conta_id.fica)];
        const mes_de = String(c.data_competencia.hoje).slice(0, 7); const mes_para = String(c.data_competencia.fica ?? c.data_competencia.hoje).slice(0, 7);
        if (sub_de === sub_para && mes_de === mes_para) continue;
        const k = [mes_de, sub_de, mes_para, sub_para].join('|');
        const g0 = grupos.get(k) ?? { mes_de, subcentro_de: sub_de, mes_para, subcentro_para: sub_para, valor: 0, lancamentos: 0 };
        g0.valor += Number(c.valor.fica); g0.lancamentos += 1; grupos.set(k, g0);
      }
      return { ok: true, recusas: [], linhas, efeito_dre: [...grupos.values()].map((x) => ({ ...x, valor: Math.round(x.valor * 100) / 100 })) };
    } };
    const alvos = [1, 2, 3, 4, 5].map((k) => ({ id: `l${k}`, programada: k === 5, notaValorCent: 63200, notaVencimento: `2031-${String(5 + k).padStart(2, '0')}-21`,
      pagamento: k < 5 ? `2031-${String(4 + k).padStart(2, '0')}-20` : null }));
    /* P163 v4 — as opções dos seletores do "Para todas" (a coluna opcional que aparece mede o seletor, não uma célula vazia); os mesmos ids de NOMES */
    const conta = (id: string) => ({ id, nome_conta: NOMES[id], nome_exibicao: NOMES[id], banco: null, fazenda_id: 'z0', tipo_conta: null, codigo_conta: null, agencia: null, numero_conta: null, conta_digito: null });
    const OPCOES: any = {
      fornecedores: ['f0', 'f1'].map((id) => ({ id, nome: NOMES[id], cpf_cnpj: null, fazenda_id: null, ativo: true, tipo_recebimento: null })),
      fazendas: ['z0', 'z1'].map((id) => ({ id, nome: NOMES[id] })), contas: ['c0', 'c1'].map(conta),
      classificacoes: ['p0', 'p1'].map((id) => ({ id, subcentro: NOMES[id], centro_custo: 'Benfeitorias', grupo_custo: 'Infraestrutura', macro_custo: 'Investimentos', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' })),
      safras: ['s0', 's1'].map((id) => ({ id, nome: NOMES[id], codigo: NOMES[id], escopo_negocio: 'pecuaria', ativa: true })) };
    /* P163 v4 — o "para todas" igual ao de hoje (fornecedor, fazenda, conta, subcentro): como no mock, só Comp., Descrição e Nº mudam */
    montar(<PreviaCompletar open opcoes={OPCOES} onFechar={() => {}} clienteId="cli" alvos={alvos} rotulos={Object.fromEntries(alvos.map((x, k) => [x.id, `${k + 1}/5`]))}
      cabecalho="NF 000.004.875 · Cercas Sinteticas Rurais Ltda · R$ 3.160,00" valorNotaCent={316000}
      todasIniciais={{ descricaoBase: baseDaDescricao('Cercas Sinteticas Rurais Ltda - 2/5'), favorecidoId: 'f0', fazendaId: 'z0', contaId: 'c0', planoContaId: 'p0',
        numeroDocumento: 'NF 000.004.875', competencia: '2031-06-02', safraId: null }}
      atualizarNaoPagas={cam2} juntar={!cam2} chave="50310611222333000181550010000048751123456780" onConfirmar={async () => null} />);
  };
  void montarPrevia();
} else if (tela === 'lancamento') {
  /* com `desc`, a edição é parcela de uma compra parcelada SEM número de contrato: o rodapé fala dela (a descrição do contrato é a longa) */
  /* ACESSOS-PERFIL-01 — a aba Auditoria: eventos de dois membros e um sem autor (com e sem `via`), nomes pela fonte única. */
  const AUDIT = [
    { id: 'a1', acao: 'editou', usuario_id: 'u-outro', created_at: '2026-10-12T14:05:00Z', dados_anteriores: { valor: 1000, descricao: 'Sal' }, dados_novos: { valor: 1345.5, descricao: DESC_LONGA }, via: null },
    { id: 'a2', acao: 'editou', usuario_id: null, created_at: '2026-10-11T10:00:00Z', dados_anteriores: { status_transacao: 'previsto' }, dados_novos: { status_transacao: 'programado' }, via: 'sistema:fn_recorrencia_gerar' },
    { id: 'a3', acao: 'editou', usuario_id: null, created_at: '2026-09-11T10:00:00Z', dados_anteriores: { valor: 900 }, dados_novos: { valor: 1000 }, via: null },
    { id: 'a4', acao: 'editou', usuario_id: 'u1', created_at: '2026-09-10T15:00:00Z', dados_anteriores: { observacao: null }, dados_novos: { observacao: 'conferido' }, via: null },
    /* P116 — o Salvar sem mudança (só `updated_at`: some), o "sistema" sem rotina (correção por migration: "sistema · manutenção"), a forma
       de pagamento (antes "ajuste técnico") e o "criou" do gatilho (a criação; a linha do registro não duplica) */
    { id: 'a5', acao: 'editou', usuario_id: 'u1', created_at: '2026-09-10T15:00:19Z', dados_anteriores: { updated_at: 'x' }, dados_novos: { updated_at: 'y' }, via: null },
    { id: 'a6', acao: 'editou', usuario_id: null, created_at: '2026-09-09T12:00:00Z', dados_anteriores: { tipo_operacao: '2-Saídas' }, dados_novos: { tipo_operacao: '1-Entradas' }, via: 'sistema' },
    { id: 'a7', acao: 'editou', usuario_id: 'u-outro', created_at: '2026-09-08T12:00:00Z', dados_anteriores: { forma_pagamento: 'Pix' }, dados_novos: { forma_pagamento: 'Cartão de crédito' }, via: null },
    { id: 'a8', acao: 'criou', usuario_id: 'u1', created_at: '2026-09-01T09:12:47Z', dados_anteriores: null, dados_novos: { descricao: DESC_LONGA }, via: null }]
    /* P116 — `aud=um`: uma pessoa só (a coluna do autor aparece mesmo assim, 62px) */
    .map((e) => (q.get('aud') === 'um' ? { ...e, usuario_id: 'u1', via: null } : e));
  /* DOC-NOTA-XML-PDF-01 — `docs=nota`: a aba Documentos com a MESMA nota em PDF e XML (uma linha, selos PDF e XML), uma nota so' em XML
     (abre os itens) e um boleto; emitente de nome longo. Dados SINTETICOS. */
  const CH = '50311011222333000181550020000157861123456789';
  const docBase = { cliente_id: 'cli', lancamento_id: 'lanc-milho', origem: 'lancamento', operacao_id: null, tamanho_bytes: 1, uploaded_em: '2026-05-10T12:00:00Z',
    uploaded_por: 'u1', observacao: null, cancelado: false, cancelado_em: null, cancelado_motivo: null, versao: 1, ligado_a_qtd: 1, emitente_id: 'agro',
    emitente_nome: 'COOPERATIVA AGROINDUSTRIAL DOS PRODUTORES RURAIS DO MATO GROSSO DO SUL E REGIAO CENTRO OESTE LTDA', emitente_documento: '11222333000181' };
  /* P121b — `&nota=11`: a parcela 2/5 SEM número próprio e a NF da compra ligada, com 11 dígitos (o pior caso do Resumo: o número inteiro + o selo) */
  /* NOTA-ENTREGA-FUTURA-01 (B) — `docs=entregas`: a compra com entrega futura (o molde Pastoforma/milho, SINTÉTICO): a NF da compra (só XML),
     duas entregas (PDF + XML cada), um boleto; o banco diz os papéis e o saldo (`fn_lancamento_entregas`), emitente de nome longo */
  const ENT = q.get('docs') === 'entregas';
  const CH_C = '50261111222333000181550010000301501123456780'; const CH_E1 = '50261111222333000181550010000304361123456781'; const CH_E2 = '50261111222333000181550010000305121123456782';
  const DOCS_ENT = [
    { ...docBase, documento_id: 'de-c', nome: 'NF 30150 (XML da Receita)', tipo: 'application/xml', url: null, especie: 'nf', numero: '000.030.150', serie: '1', chave_acesso: CH_C, data_emissao: '2026-11-10', valor_documento: 600000 },
    { ...docBase, documento_id: 'de-e1p', nome: 'nf 000.030.436 (DANFE)', tipo: 'application/pdf', url: 'c/l/e1.pdf', especie: 'nf', numero: '000.030.436', serie: '1', chave_acesso: CH_E1, data_emissao: '2026-11-18', valor_documento: 18800 },
    { ...docBase, documento_id: 'de-e1x', nome: 'nf 000.030.436', tipo: 'application/xml', url: 'c/l/e1.xml', especie: 'nf', numero: '000.030.436', serie: '1', chave_acesso: CH_E1, data_emissao: '2026-11-18', valor_documento: 18800 },
    { ...docBase, documento_id: 'de-e2x', nome: 'nf 000.030.512', tipo: 'application/xml', url: 'c/l/e2.xml', especie: 'nf', numero: '000.030.512', serie: '1', chave_acesso: CH_E2, data_emissao: '2026-11-22', valor_documento: 19200 },
    { ...docBase, documento_id: 'de-b', nome: 'boleto.pdf', tipo: 'application/pdf', url: 'c/l/b.pdf', especie: 'boleto', numero: null, serie: null, chave_acesso: null, data_emissao: '2026-12-10', valor_documento: 600000 },
  ];
  const ENTREGAS_BANCADA = { compra: { chave: CH_C, nf: '30150' }, entregas: 2,
    papeis: [{ documento_id: 'de-c', papel: 'compra' }, { documento_id: 'de-e1p', papel: 'entrega', n: 1 }, { documento_id: 'de-e1x', papel: 'entrega', n: 1 },
      { documento_id: 'de-e2x', papel: 'entrega', n: 2 }, { documento_id: 'de-b', papel: 'boleto' }],
    itens: [{ produto: 'MILHO DEBULHADO A GRANEL SAFRINHA 2026 PADRAO EXPORTACAO UMIDADE 14%', unidade: 'sc', comprado: 10000, entregue: 3588, falta: 6412 },
      { produto: 'Semente sintética BRS', unidade: 'kg', comprado: 1000, entregue: 1000, falta: 0 }], motivo: null };
  const DOCS_NOTA = ENT ? DOCS_ENT : q.get('nota') === '11' ? [{ ...docBase, documento_id: 'd-n11', nome: 'NF.pdf', tipo: 'application/pdf', url: 'c/l/n.pdf', especie: 'nf',
    numero: '12.345.678.901', serie: null, chave_acesso: null, data_emissao: '2026-05-08', valor_documento: 1000 }]
    : q.get('docs') !== 'nota' && q.get('div') !== '1' ? [] : [
    { ...docBase, documento_id: 'd-pdf', nome: 'NF 15786.pdf', tipo: 'application/pdf', url: 'c/l/a.pdf', especie: 'nf', numero: '15786', serie: null, chave_acesso: CH, data_emissao: '2026-05-08', valor_documento: 102000 },
    { ...docBase, documento_id: 'd-xml', nome: 'NFe15786.xml', tipo: 'text/xml', url: 'c/l/b.xml', especie: 'nf', numero: '000.015.786', serie: '2', chave_acesso: CH, data_emissao: '2026-05-08', valor_documento: 102000 },
    { ...docBase, documento_id: 'd-xml2', nome: 'NFe15790.xml', tipo: 'text/xml', url: 'c/l/c.xml', especie: 'nf', numero: '000.015.790', serie: '2', chave_acesso: CH.slice(0, 34) + '1579011234', data_emissao: '2026-05-09', valor_documento: 1250.4 },
    { ...docBase, documento_id: 'd-bol', nome: 'boleto.pdf', tipo: 'application/pdf', url: 'c/l/d.pdf', especie: 'boleto', numero: '15786', serie: null, chave_acesso: null, data_emissao: '2026-05-10', valor_documento: 102000 },
  ];
  /* FIN-CLASSIF-DIVIDIDA-01b — `div=1`: o lancamento (Sal, R$ 1.345,50) DIVIDIDO pelos itens da nota em 2 contas, a ultima operacao que se
     desfaz e a nota guardada com 18 itens (descricao longa) — a aba Geral mostra as partes; a aba Itens, a vista "Contas". SINTETICO. */
  const DIV = q.get('div') === '1';
  const CENT_DOS_ITENS = [30000, 25000, 25000, 20000, 20000, ...Array.from({ length: 12 }, () => 1100), 1350];
  const NOTA_DIV = { id: 'nf-div', cliente_id: 'cli', chave_acesso: CH, origem: 'xml', regime: '3', numero: '3241', serie: '1', emissao: '2026-09-29',
    natureza: 'VENDA DE MERCADORIA', emitente_documento: '11222333000181', emitente_nome: 'INDUSTRIA SINTETICA DE MATERIAL ELETRICO E POSTES LTDA',
    lido_em: '2026-10-01T10:00:00Z', totais: { produtos_cent: 134550, nota_cent: 134550 } };
  const ITENS_DIV = CENT_DOS_ITENS.map((c, k) => ({ nota_id: 'nf-div', n_item: k + 1, codigo: `78912345${String(1000 + k)}`, unidade: 'UN', quantidade: '1.0000',
    unitario: String(c / 100), descricao: `MATERIAL SINTETICO ${k + 1} CABO FLEXIVEL ISOLADO 1KV ${k % 2 ? 'PRETO' : 'AZUL'} ROLO COM 100 METROS`,
    produto_cent: c, liquido_cent: c, desconto_cent: 0, frete_cent: 0, seguro_cent: 0, outras_cent: 0 }));
  const PARTES_DIV = [
    { ordem: 1, valor: 1200, percentual: 89.18617614, plano_conta_id: 'pl-nut', subcentro: 'Nutrição Engorda', centro_custo: 'Suplementação', escopo_negocio: 'pecuaria', origem: 'nota', nota_itens: [1, 2, 3, 4, 5] },
    { ordem: 2, valor: 145.5, percentual: 10.81382386, plano_conta_id: 'pl-ins', subcentro: 'Insumos Lavoura Milho', centro_custo: 'Insumos', escopo_negocio: 'agricultura', origem: 'nota', nota_itens: Array.from({ length: 13 }, (_, k) => k + 6) },
  ];
  /* P104 — `salsolta`: a 6/6 de uma compra lançada em 6 parcelas SOLTAS (o caso da NF 46.994, SINTÉTICO): as 5 irmãs do mesmo fornecedor */
  const IRMAS_SOLTAS = [1, 2, 3, 4, 5, 6].map((k) => ({ id: k === 6 ? 'lanc-1' : `irma-${k}`, descricao: `Tinta sintetica de nome comprido para medir - ${k}/6`,
    valor: k === 1 ? 620.85 : k === 2 ? 620.80 : 620.83,
    /* P143 — a tabela das irmãs: vencimento, pagamento e status (as 3 primeiras pagas, a 4ª vencida) */
    data_vencimento: `2026-${String(4 + k).padStart(2, '0')}-10`, data_pagamento: k <= 3 ? `2026-${String(4 + k).padStart(2, '0')}-10` : null,
    status_transacao: k <= 3 ? 'realizado' : 'programado', conta_bancaria_id: 'elo' }));
  /* P143-DATAS-01 — `salduas`: DUAS compras iguais seguidas, 12 × 69,90 no cartão (SINTÉTICO): a antiga começou em set/25 (a 6/12…12/12 de
     fev a ago/26), a nova em set/26 (só a 1/12). `&qual=antiga` abre a 6/12; sem ele, a 1/12 da nova */
  const ANTIGA = q.get('qual') === 'antiga';
  const IRMAS_DUAS = [...[6, 7, 8, 9, 10, 11, 12].map((k) => ({ id: ANTIGA && k === 6 ? 'lanc-1' : `antiga-${k}`, k, venc: `2026-${String(k - 4).padStart(2, '0')}-20` })),
    { id: ANTIGA ? 'nova-1' : 'lanc-1', k: 1, venc: '2026-09-20' }].map((x) => ({ id: x.id, descricao: `Assinatura sintetica Parc ${String(x.k).padStart(2, '0')}/12`,
    valor: 69.9, data_vencimento: x.venc, data_pagamento: x.venc, status_transacao: 'realizado', conta_bancaria_id: 'elo' }));
  /* P143 (o caso "Parcela 3 - None" da NF 4964, SINTÉTICO) — `salnota`: a descrição sem "k/N"; as irmãs pela MESMA nota do mesmo fornecedor */
  const IRMAS_DA_NOTA = [
    { id: 'nota-1', descricao: 'Manutencao sintetica de cercas da fazenda exemplo', numero_documento: '4964 / 1', data_vencimento: '2026-08-12', data_pagamento: '2026-08-12', status_transacao: 'realizado' },
    { id: 'nota-2', descricao: 'Manutencao sintetica de cercas', numero_documento: '4964', data_vencimento: '2026-09-11', data_pagamento: '2026-09-11', status_transacao: 'realizado' },
    { id: 'lanc-1', descricao: 'Parcela 3 - None', numero_documento: '4964', data_vencimento: '2026-10-11', data_pagamento: null, status_transacao: 'programado' },
  ].map((x) => ({ ...x, valor: 500, conta_bancaria_id: 'elo' }));
  /* P143 — `salparcela`: o contrato da compra em 4 (`&pp=14`: em 14, a lista rola dentro do bloco), pela leitura de sempre (SINTÉTICO) */
  const PP = Number(q.get('pp') ?? 4);
  const SITUACAO_DA_COMPRA = { parcelas: Array.from({ length: PP }, (_x, i) => ({ id: `pp-${i + 1}`, numero: i + 1,
      data_vencimento: `${2026 + Math.floor((8 + i) / 12)}-${String(((8 + i) % 12) + 1).padStart(2, '0')}-10`, valor_principal: 821.22, valor_juros: 0, valor_total: 821.22,
      situacao: i === 0 ? 'paga' : i === 1 ? 'vencida' : 'pendente', pago_em: i === 0 ? '2026-09-10' : null, valor_pago: i === 0 ? 821.22 : 0,
      lancamento_id: i === 0 ? 'lanc-1' : `lp-${i + 1}`, lancamento_juros_id: null, fonte: 'lancamento', diverge: false,
      conta_nome: 'Cartão Exemplo de Nome Comprido para Medir a Coluna', documentos: [], boletos: 0 })),
    cartoes: { valor_contrato: 821.22 * PP, pago: 821.22, a_vencer: 821.22 * (PP - 2), vencido: 821.22, adiado: 0, adiado_qtde: 0, pagas: 1, parcelas: PP,
      juros_previstos: 0, soma_principal: 821.22 * PP, soma_total: 821.22 * PP, divergentes: 0 } };
  const PARCELA_DA_COMPRA = v === 'salparcela' || v === 'salparcelapaga';
  g.__bancoBancada = { from: (t: string, e: any) => v === 'salsolta' && t === 'financeiro_lancamentos_v2' && e?.eq?.favorecido_id ? IRMAS_SOLTAS
      /* CARTAO-LANCAMENTO-01 — `cartaoavista`: o cadastro do cartão SINTÉTICO com os dias digitados (fecha 3, vence 10); `&dias=sem`, sem */
      : v === 'cartaoavista' && t === 'financeiro_contas_bancarias' ? (q.get('dias') === 'sem' ? [{ id: 'elo', dia_fechamento: null, dia_vencimento: null }] : [{ id: 'elo', dia_fechamento: 3, dia_vencimento: 10 }])
      : v === 'salnota' && t === 'financeiro_lancamentos_v2' && e?.eq?.favorecido_id ? IRMAS_DA_NOTA
      : v === 'salduas' && t === 'financeiro_lancamentos_v2' && e?.eq?.favorecido_id ? IRMAS_DUAS
      : PARCELA_DA_COMPRA && t === 'financiamento_parcelas' ? [{ financiamento_id: 'fin-sint', status: 'pendente' }]
      : PARCELA_DA_COMPRA && t === 'financiamentos' ? [{ natureza: 'parcelamento', status: 'ativo' }]
      /* NOTA-PAGA-POR-TERCEIRO-01 — `&terceiro=marcado`: o "pago por terceiro" vivo (motivo no teto) */
      : q.get('terceiro') === 'marcado' && t === 'financeiro_pago_por_terceiro' ? [{ parceiro_id: 'agro', data_pagamento: '2026-11-20', documento_id: null,
          feito_em: '2026-11-23T20:00:00Z', motivo: 'Comprou no nosso nome e desconta da empreitada da reforma da sede, medição de novembro, conforme o acordo assinado' }]
      : t === 'audit_log' ? AUDIT : t === 'vw_lancamento_documentos' ? DOCS_NOTA
      : DIV && t === 'financeiro_lancamento_partes' ? PARTES_DIV : DIV && t === 'financeiro_lancamento_divisoes' ? [{ id: 'op-div', acao: 'dividir_nota' }]
      : DIV && t === 'nota_fiscal' ? [NOTA_DIV] : DIV && t === 'nota_fiscal_itens' ? ITENS_DIV : [], rpc: (fn: string, a: any) =>
    /* P138 — a safra da competência é do banco: aqui, pelas datas das safras SINTÉTICAS da bancada (a mesma regra) */
    /* NOTA-PAGA-POR-TERCEIRO-01 — a prévia SINTÉTICA (com o aviso do boleto) */
    ENT && fn === 'fn_lancamento_entregas' ? ENTREGAS_BANCADA
    : fn === 'fn_lancamento_pago_por_terceiro' ? { ok: true, simulado: true, parceiro: 'Construtora Exemplo de Nome Comprido Ltda', data_pagamento: '2026-11-20',
      antes: { status: 'programado', data_pagamento: null, sem_caixa: false }, depois: { status: 'realizado', data_pagamento: '2026-11-20', sem_caixa: true },
      avisos: ['Tem boleto ligado: confirme que o terceiro pagou esse boleto.'],
      efeitos: ['sai de "a pagar", da aprovação, dos vencidos e da procura no extrato', 'a despesa continua no DRE com a mesma conta', 'Livro Caixa: fora (sem movimento de caixa) até o contador definir'] }
    : v === 'fase' && fn === 'fn_fase_sugerida' ? (q.get('base') === 'nada' ? null : { fase: 'engorda', base: q.get('base') ?? 'produto',
        nome: q.get('base') === 'produto' || !q.get('base')
          ? (q.get('nome') === 'longo' ? 'CASCA DE SOJA PELETIZADA A GRANEL PARA SUPLEMENTACAO DE BOVINOS EM CONFINAMENTO SAFRA 2026 LOTE 4471 SACARIA 50 KG TIPO EXPORTACAO' : 'Casca de soja peletizada')
          : 'Agropecuaria Exemplo Comércio de Insumos Ltda', subcentro: 'Nutrição Engorda', data: '2026-03-27', lancamento_id: 'sint' })
    : fn === '_fn_safra_da_competencia' ? (SAFRAS.find((s: any) => s.escopo_negocio === a?.p_escopo && a?.p_data >= s.data_inicio && a?.p_data <= s.data_fim)?.id ?? null)
    /* RODAPE-MODAL-01 — `&casado=1`: o lançamento casado com o extrato (o 2º motivo do 🔒 do rodapé, junto da parcela paga) */
    : q.get('casado') === '1' && fn === 'fn_lancamento_casado_com_extrato' ? true
    /* RODAPE-MODAL-01 (Gabriel 01/12 16:16, Vera › Uniformes-EPI 1/2) — `&caso=epi`: o cliente TEM a folha, para provar que o "ligar a um
       funcionário…" NÃO aparece numa conta de investimento (sem a folha a peça some de qualquer jeito e a cena não provaria nada) */
    : q.get('caso') === 'epi' && fn === 'folha_ok' ? true
    : PARCELA_DA_COMPRA && fn === 'fn_financiamento_situacao' ? SITUACAO_DA_COMPRA
    /* P143 — a prévia do "Juntar num parcelamento" das 6 soltas (SINTÉTICO) */
    : v === 'salsolta' && fn === 'fn_parcelamento_juntar_lancamentos' ? { ok: true, simulado: true, parcelas: 6, soma: 3724.97,
        descricao: 'Tinta sintetica de nome comprido para medir', efeito_por_mes: [],
        lista: IRMAS_SOLTAS.map((x, i) => ({ numero: i + 1, lancamento_id: x.id, descricao: x.descricao, vencimento: x.data_vencimento, valor: x.valor, status: x.status_transacao })) }
    : v === 'salnota' && fn === 'fn_parcelamento_juntar_lancamentos' ? { ok: true, simulado: true, parcelas: 3, soma: 1500,
        descricao: 'Manutencao sintetica de cercas da fazenda exemplo', efeito_por_mes: [],
        lista: IRMAS_DA_NOTA.map((x, i) => ({ numero: i + 1, lancamento_id: x.id, descricao: x.descricao, vencimento: x.data_vencimento, valor: x.valor, status: x.status_transacao })) }
    : fn === 'fn_nomes_dos_autores' ? [
      { user_id: 'u-outro', nome: 'Beltrano Gestor da Silva', email: 'beltrano@exemplo.com', situacao: 'ex-membro' },
      { user_id: 'u1', nome: 'Eu Mesmo da Bancada', email: 'bancada@exemplo.com', situacao: 'membro ativo' }]
    : (desc && fn === 'fn_lancamento_financiamento') ? {
    lancamento: { tipo_operacao: '2-Saídas', data: '2026-10-10', valor: 1345.5, descricao: DESC_LONGA },
    atual: { tipo: 'parcela', financiamento_id: 'fin-sint', numero_contrato: null, descricao: DESC_LONGA, parcela: 3, papel: 'principal', vinculo_id: null },
    parcelas: [], liberacoes: [] }
    /* NF-CARTAO-SUGERE-02 — o histórico do fornecedor da nota no cartão (SINTÉTICO): o selo "sugerido · histórico", o "Por que esta conta?"
       e os chips "Últimas compras" (2 contas, as 10 últimas com a loja) aparecem no modal real */
    /* SUGESTAO-CNPJ-FAZENDA-01 (MOCK) — `notafazenda`: as CONTAGENS do NJ · Unipetro (FASE 0 04/12; só números, sem nome nem CNPJ): 12 m no fornecedor
       BB 45 · Sicredi Lavoura 29 · Cartão 1; na fazenda da nota (Retiro do Indaiá) Sicredi Lavoura 27 · BB 1. `&degrau=fornecedor`: sem a fazenda (o de hoje) */
    : v === 'notafazenda' && fn === 'fn_conta_sugerida_historico' ? { desde: '2025-12-04', meses: 12, irmaos: 1,
        fornecedor: [{ conta_id: 'nj-bb', n: 45, ultimo: '2026-11-25' }, { conta_id: 'nj-sl', n: 29, ultimo: '2026-12-03' }, { conta_id: 'nj-ct', n: 1, ultimo: '2026-03-16' }], atividade: [],
        ...(q.get('degrau') === 'fornecedor' ? {} : { fazenda: { nome: 'Retiro do Indaiá', contas: [{ conta_id: 'nj-sl', n: 27, ultimo: '2026-12-03' }, { conta_id: 'nj-bb', n: 1, ultimo: '2026-05-04' }] } }),
        ultimas: [] }
    : (v === 'notacartao' || v === 'notasugere') && fn === 'fn_conta_sugerida_historico' ? { desde: '2025-12-02', meses: 12, irmaos: 2,
        fornecedor: [{ conta_id: 'elo', n: 22, ultimo: '2026-11-24' }, { conta_id: 'sic', n: 3, ultimo: '2026-06-08' }], atividade: [],
        ultimas: Array.from({ length: 10 }, (_, i) => ({ id: `u${i}`, data: `2026-${String(11 - i).padStart(2, '0')}-2${i % 9}`, conta_id: i === 9 ? 'sic' : 'elo',
          valor: 471.8 + i * 113.37, status: i < 5 ? 'programado' : 'realizado', nf: i === 7 ? null : `000.0${90 - i}.48${i}`, loja: i % 2 ? '80' : '307' })) }
    /* P74 — os dias de vencimento do cartão SINTÉTICO (o mais frequente: 10) */
    : fn === 'fn_cartao_dias_de_vencimento' ? [{ dia: 10, lancamentos: 409, ultimo: '2026-10-10' }, { dia: 13, lancamentos: 1, ultimo: '2026-10-13' }]
    /* P74b — a volta para à vista da compra em 4 (pronta; `salparcelapaga`: a parcela 2 paga, a recusa do banco). SINTÉTICO. */
    : fn === 'fn_parcelamento_voltar_a_vista' ? (() => {
      const antes = [1, 2, 3, 4].map((numero) => ({ numero, lancamento_id: `lp-${numero}`, vencimento: `2026-${String(8 + numero).padStart(2, '0')}-10`, valor: 821.22 }));
      return v === 'salparcelapaga'
        ? { ok: false, simulado: true, financiamento_id: 'fin-sint', antes, recusa: { motivo: 'ha_paga', parcela: 2, frase: 'A parcela 2/4 já foi paga em 15/10/2026: desfaça o pagamento antes.' } }
        : { ok: true, simulado: true, financiamento_id: 'fin-sint', lancamento_id: 'lanc-1', valor: 3284.88, vencimento: '2026-08-10', competencia: '2026-08-10',
            descricao: DESC_LONGA, canceladas: 3, original_guardado: true, antes };
    })() : null };

const FAZENDAS = [{ id: 'f-pur', nome: 'Faz. Exemplo' }, { id: 'f-exp', nome: 'Faz. Exemplo Dois' }] as any;
/* SUGESTAO-CNPJ-FAZENDA-01 (MOCK) — os nomes de conta/fazenda/subcentro do caso do Gabriel (print 07:54); sem agência, conta, CNPJ */
const FAZENDAS_NJ = [{ id: 'nj-pur', nome: 'Faz. Pureza' }, { id: 'nj-ret', nome: 'Retiro do Indaiá' }] as any;
const contaNj = (id: string, nome: string, tipo: string | null) => ({ id, nome_conta: nome, banco: null, fazenda_id: 'nj-pur', tipo_conta: tipo, codigo_conta: null,
  nome_exibicao: nome, agencia: null, numero_conta: null, conta_digito: null });
const CONTAS_NJ = [contaNj('nj-bb', 'Banco do Brasil', null), contaNj('nj-sl', 'Sicredi Lavoura', null), contaNj('nj-ct', 'Cartão BB - Ourocard Visa', 'cartao')] as any;
const COMB_AGR = { id: 'pl-comb-agr', plano_conta_id: 'pl-comb-agr', subcentro: 'Combustível Máquinas Agricultura', centro_custo: 'Máquinas', grupo_custo: 'Operações Mecanizadas',
  macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'agricultura' } as any;
const COMB_PEC = { ...COMB_AGR, id: 'pl-comb-pec', plano_conta_id: 'pl-comb-pec', subcentro: 'Combustível Máquinas Pecuária', escopo_negocio: 'pecuaria' } as any;
/* CONTA-INATIVA-NO-LANCAMENTO-01 — `&inativa=1`: o Editar de um lançamento cuja conta foi INATIVADA (o caso do Gabriel 15:13, NJ: 'Troca Interruptor
   e Limpeza Motobomba' · Basmotors · 05/09/2025 · R$ 118,00 · Realizado · 'Sicredi Pecuária') — o gatilho com o nome + 'inativa', o Resumo '… · inativa' */
const INATIVA = q.get('inativa') === '1';
const CONTAS_INATIVAS = [{ id: 'b86a4669-5b50-4d33-9a0f-c54b63d37f37', nome_conta: 'Sicredi Pecuária', banco: 'Sicredi', fazenda_id: 'f-pur', tipo_conta: null, codigo_conta: null,
  nome_exibicao: 'Sicredi Pecuária', agencia: null, numero_conta: null, conta_digito: null, ativa: false }];
const CONTAS = [{ id: 'bb', nome_conta: 'Banco Alfa', banco: 'BB', fazenda_id: 'f-pur', tipo_conta: null, codigo_conta: null, nome_exibicao: 'Banco Alfa', agencia: null, numero_conta: null, conta_digito: null },
  { id: 'sic', nome_conta: 'Banco Beta Lavoura', banco: 'Beta', fazenda_id: 'f-pur', tipo_conta: null, codigo_conta: null, nome_exibicao: 'Banco Beta Lavoura', agencia: null, numero_conta: null, conta_digito: null },
  /* P74 — um cartão SINTÉTICO (o "Parcelar este lançamento" sugere o 1º vencimento pelo dia dele) */
  { id: 'elo', nome_conta: 'Cartão Elo Exemplo', banco: null, fazenda_id: 'f-pur', tipo_conta: 'cartao', codigo_conta: null, nome_exibicao: 'Cartão Elo Exemplo', agencia: null, numero_conta: null, conta_digito: null }];
const AGRO = { id: 'agro', nome: 'Agropecuaria Exemplo Comércio de Insumos Ltda', cpf_cnpj: '11.222.333/0001-81', fazenda_id: null, ativo: true, tipo_recebimento: null } as any;
const CLASSIF = [
  { id: 'pl-nut', subcentro: 'Nutrição Engorda', centro_custo: 'Suplementação', grupo_custo: 'Nutrição', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
  { id: 'pl-milho', subcentro: 'Venda de Milho', centro_custo: 'Vendas Lavoura', grupo_custo: 'Receita Lavoura', macro_custo: 'Receita Operacional', tipo_operacao: '1-Entradas', escopo_negocio: 'agricultura' },
  { id: 'pl-ins', subcentro: 'Insumos Lavoura Milho', centro_custo: 'Insumos', grupo_custo: 'Custeio Lavoura', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'agricultura' },
  { id: 'pl-ent', subcentro: 'Venda de Bezerros', centro_custo: 'Vendas', grupo_custo: 'Receita', macro_custo: 'Receita Operacional', tipo_operacao: '1-Entradas', escopo_negocio: 'pecuaria' },
] as any;
const SAFRAS = [{ id: 's-mil', nome: 'Safra 25/26 Milho', codigo: '25/26-Lav', escopo_negocio: 'agricultura', ativa: true, data_inicio: '2025-07-01', data_fim: '2026-06-30' },
  { id: 's-pec', nome: '25/26 Pecuária', codigo: '25/26-Pec', escopo_negocio: 'pecuaria', ativa: true, data_inicio: '2025-07-01', data_fim: '2026-06-30' }] as any;
const base = { cliente_id: 'cli', fazenda_id: 'f-pur', ano_mes: '2026-05', observacao: null, lote_importacao_id: null, dados_pagamento: null,
  cancelado: false, conciliado_em: null, editado_manual: false, created_by: 'u1', created_at: '2026-05-10T12:00:00Z', updated_at: '2026-05-10T12:00:00Z', origem_lancamento: 'manual' };
const MILHO = { ...base, id: 'lanc-milho', conta_bancaria_id: null, conta_destino_id: 'sic', data_competencia: '2026-05-10', data_pagamento: '2026-05-20',
  data_vencimento: '2026-05-20', valor: 102000, sinal: 1, tipo_operacao: '1-Entradas', status_transacao: 'realizado', descricao: 'Milho Grão',
  macro_custo: 'Receita Operacional', grupo_custo: 'Receita Lavoura', centro_custo: 'Vendas Lavoura', subcentro: 'Venda de Milho', escopo_negocio: 'agricultura',
  numero_documento: '000123', tipo_documento: 'Nota Fiscal', favorecido_id: 'agro', forma_pagamento: 'PIX', plano_conta_id: 'pl-milho', safra_id: 's-mil',
  cultura: v === 'rateio' ? '' : 'milho' } as any;
const SAL = { ...base, id: 'lanc-1', conta_bancaria_id: 'bb', conta_destino_id: null, data_competencia: '2026-09-10', data_pagamento: null,
  data_vencimento: '2026-10-10', valor: 1345.5, sinal: -1, tipo_operacao: '2-Saídas', status_transacao: 'programado', descricao: 'Sal mineral',
  macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação', subcentro: 'Nutrição Engorda', escopo_negocio: 'pecuaria',
  numero_documento: '000123', tipo_documento: 'Nota Fiscal', favorecido_id: 'agro', forma_pagamento: 'Boleto', plano_conta_id: 'pl-nut', safra_id: 's-pec', fase: '',
  ...(INATIVA ? { conta_bancaria_id: CONTAS_INATIVAS[0].id, data_competencia: '2025-09-05', data_vencimento: '2025-09-05', data_pagamento: '2025-09-05', valor: 118,
    status_transacao: 'realizado', descricao: 'Troca Interruptor e Limpeza Motobomba', numero_documento: null, forma_pagamento: 'PIX' } : {}) } as any;

const props: any = {};
if (m === 'editar') props.lancamento = (v === 'sal') ? SAL : MILHO;
/* P74 — `salcartao`: a compra à vista no cartão (o caso da NF 778.618, valores do caso, dados SINTÉTICOS) para o "Parcelar este lançamento";
   `salpago`: a mesma, já paga (o botão apagado com a frase) */
/* P74b — `salparcela`: a parcela 1/4 de uma compra parcelada (a volta para à vista); `salparcelapaga`: a mesma, com a 2/4 paga */
if (m === 'editar' && (v === 'salparcela' || v === 'salparcelapaga')) props.lancamento = { ...SAL, conta_bancaria_id: 'elo', valor: 821.22, data_competencia: '2026-08-10',
  data_vencimento: '2026-09-10', descricao: `${DESC_LONGA} 1/4`, financiamento_id: 'fin-sint', origem_tipo: 'parcela_principal' };
/* RODAPE-MODAL-01 — `&caso=epi` (com `&pp=2&casado=1`): o caso do print do Gabriel 01/12 16:16 — a parcela 1/2 de uma compra de uniformes e EPI
   numa conta de INVESTIMENTO, casada com o extrato e paga (SINTÉTICO) */
if (m === 'editar' && (v === 'salparcela' || v === 'salparcelapaga') && q.get('caso') === 'epi') props.lancamento = { ...props.lancamento,
  descricao: 'Uniformes e EPI sintéticos da equipe de campo 1/2', macro_custo: 'Investimento na Fazenda', grupo_custo: 'Investimento Pecuária',
  centro_custo: 'RH', subcentro: 'Investimento em Uniformes e EPI Pecuária', status_transacao: 'realizado', data_pagamento: '2026-09-10' };
if (m === 'editar' && v === 'salparcela' && q.get('nota') === '11') props.lancamento = { ...props.lancamento, numero_documento: null, tipo_documento: null,
  descricao: 'Ração sintética para engorda 2/5' };
/* P104 — `salsolta`: a parcela 6/6 lançada solta (o bloco não oferece parcelar) */
if (m === 'editar' && v === 'salsolta') props.lancamento = { ...SAL, conta_bancaria_id: 'elo', valor: 620.83, data_competencia: '2026-10-10', data_vencimento: '2026-10-10',
  descricao: 'Tinta sintetica de nome comprido para medir - 6/6', status_transacao: 'agendado' };
/* P143-DATAS-01 — `salduas`: a 1/12 da compra nova (set/26) ou, com `&qual=antiga`, a 6/12 da antiga (fev/26) */
if (m === 'editar' && v === 'salduas') props.lancamento = { ...SAL, conta_bancaria_id: 'elo', valor: 69.9, data_competencia: q.get('qual') === 'antiga' ? '2026-01-26' : '2026-08-26',
  data_vencimento: q.get('qual') === 'antiga' ? '2026-02-20' : '2026-09-20', data_pagamento: q.get('qual') === 'antiga' ? '2026-02-20' : '2026-09-20',
  descricao: `Assinatura sintetica Parc ${q.get('qual') === 'antiga' ? '06' : '01'}/12`, status_transacao: 'realizado' };
/* P143 — `salnota`: "Parcela 3 - None" da NF 4964 (SINTÉTICO): sem "k/N", as irmãs saem pela nota */
if (m === 'editar' && v === 'salnota') props.lancamento = { ...SAL, conta_bancaria_id: 'elo', valor: 500, data_competencia: '2026-07-13', data_vencimento: '2026-10-11',
  descricao: 'Parcela 3 - None', numero_documento: '4964', status_transacao: 'programado' };
/* P143 — `&forma=…`: a forma GRAVADA fora da lista (o "valor atual" do Editar; o bug do 150a759d) */
if (m === 'editar' && q.get('forma') && props.lancamento) props.lancamento = { ...props.lancamento, forma_pagamento: q.get('forma') };
/* CONSERTO "Quem paga" (27/11) — `tipo=entrada` e `status=realizado`: o lançamento em que o "Quem paga" NÃO se aplica (a linha fica, desligada) */
if (m === 'editar' && q.get('tipo') && props.lancamento) props.lancamento = { ...props.lancamento, tipo_operacao: q.get('tipo') === 'entrada' ? '1-Entradas' : '2-Saídas' };
if (m === 'editar' && q.get('status') && props.lancamento) props.lancamento = { ...props.lancamento, status_transacao: q.get('status') ?? undefined };
if (m === 'editar' && (v === 'salcartao' || v === 'salpago')) props.lancamento = { ...SAL, conta_bancaria_id: 'elo', valor: 3284.88, data_competencia: '2026-08-10',
  data_vencimento: '2026-08-10', forma_pagamento: 'Cartão', ...(v === 'salpago' ? { status_transacao: 'realizado', data_pagamento: '2026-08-12' } : {}) };
/* CARTAO-LANCAMENTO-01 — `cartaoavista`: a compra à vista no cartão (mock v2: R$ 312,40 em 30/10; dados SINTÉTICOS) — o vencimento da fatura,
   a frase e a forma "Cartão de crédito" automática */
if (v === 'cartaoavista' && m === 'novo') props.prefill = { tipo_operacao: '2-Saídas', status_transacao: 'previsto', data_competencia: '2026-10-30', valor: 312.4,
  descricao: 'Combustível posto exemplo', fazenda_id: 'f-pur', conta_bancaria_id: q.get('conta') ?? 'elo' };   // `&conta=bb`: a mesma compra numa conta comum (a base do desloca)
/* FASE-SUGERIDA-01 — `v=fase`: o NOVO de pecuária (Agropecuaria Exemplo · Nutrição Engorda) e a fase sugerida pelo banco (SINTÉTICO):
   `&base=produto|fornecedor_subcentro|fornecedor` · `&nome=longo` (o produto de 120 letras, o pior caso da faixa) · `&base=nada` (sem histórico) */
if (v === 'fase' && m === 'novo') props.prefill = { tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria', subcentro: 'Nutrição Engorda', plano_conta_id: 'pl-nut',
  macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação', fase: '', fazenda_id: 'f-pur', data_competencia: '2026-05-10',
  valor: 1345.5, descricao: 'Casca de soja', favorecido_id: 'agro' };
/* CAIXA-BOLETO-CRIA-01 — `v=boleto`: o Novo aberto pelo "Criar lançamento" da Caixa (o que o `prefillDoBoleto` devolve; SINTÉTICO): Programado,
   Boleto, valor, vencimento e competência = o vencimento, o fornecedor achado pelo CNPJ */
if (v === 'boleto' && m === 'novo') props.prefill = { tipo_operacao: '2-Saídas', status_transacao: 'programado', forma_pagamento: 'Boleto', valor: 1248.3,
  data_vencimento: '2026-12-20', data_competencia: '2026-12-20', descricao: 'Agropecuaria Exemplo · boleto 20/12/2026', favorecido_id: 'agro' };
if (v === 'boleto' && m === 'novo') props.doBoleto = true;
if (v === 'rateio' && m === 'novo') props.prefill = { tipo_operacao: '2-Saídas', escopo_negocio: 'agricultura', subcentro: 'Insumos Lavoura Milho', plano_conta_id: 'pl-ins',
  macro_custo: 'Custeio Produtivo', grupo_custo: 'Custeio Lavoura', centro_custo: 'Insumos', cultura: '', fazenda_id: 'f-pur', data_competencia: '2026-05-10', valor: 5000 };
/* P121 — `&resumo=longo`: o caso "Nomes bem longos" do mock (SINTÉTICO) sobre o `v=sal` — favorecido, fazenda, conta, centro e subcentro
   longos e o valor de 7 dígitos. O Resumo do lançamento não rola e não muda de altura (o desloca compara com o `v=sal` curto). */
if (m === 'editar' && q.get('resumo') === 'longo') {
  AGRO.nome = 'Cooperativa Agroindustrial dos Produtores Rurais do Vale do Rio Paraná e Região Ltda';
  FAZENDAS[0].nome = 'Faz. Santa Maria da Boa Esperança';
  CONTAS[0].nome_conta = 'Itaú Personalite Investimentos';
  CONTAS[0].nome_exibicao = 'Itaú Personalite Investimentos';
  CLASSIF[0] = { ...CLASSIF[0], subcentro: 'Peças, Pneus e Manutenção de Tratores e Implementos Pecuária', centro_custo: 'Manutenção de Máquinas e Implementos Agrícolas' };
  props.lancamento = { ...SAL, valor: 1234567.89, subcentro: CLASSIF[0].subcentro, centro_custo: CLASSIF[0].centro_custo,
    descricao: 'Peças de reposição para trator e implementos, conforme pedido de compra 4521 e orçamento aprovado' };
}
/* LANC-IDENTIFICACAO-LARGURA-01 / RESUMO-LATERAL-FORMA-01 (Gabriel 27/11) — `&nome=45|91`: o fornecedor com 45 letras (o limite sem corte a 1280) e
   com 91 (o mais longo da base, medido 27/11; o nome inteiro vai à linha de baixo); `&forma=`: a forma gravada (o Resumo a mostra curta) */
if (m === 'editar' && (q.get('nome') === '45' || q.get('nome') === '91')) {
  AGRO.nome = q.get('nome') === '45' ? 'Cooperativa Agropecuaria de Exemplo do Sul Ltd'.slice(0, 45)
    : 'Cooperativa Agroindustrial dos Produtores Rurais do Vale do Rio Exemplo e Região Centro Lt'.padEnd(91, 'a').slice(0, 91);
}
if (m === 'editar' && q.get('forma')) props.lancamento = { ...(props.lancamento ?? SAL), forma_pagamento: q.get('forma') };
/* SAFRA-NAO-PASSA-01 (C) — `&safra=sem`: o Sal gravado SEM safra numa competência que a safra 25/26 Pecuária cobre (a sugerida entra no campo e
   grava); `&safra=nenhuma`: sem safra numa competência que nenhuma safra cobre (o rodapé diz "sem safra — escolha"). SINTÉTICO. */
if (m === 'editar' && q.get('safra') === 'sem') props.lancamento = { ...(props.lancamento ?? SAL), safra_id: null, data_competencia: '2026-05-10' };
if (m === 'editar' && q.get('safra') === 'nenhuma') props.lancamento = { ...(props.lancamento ?? SAL), safra_id: null, data_competencia: '2026-09-10' };
const NOME_LONGO ='COOPERATIVA AGROINDUSTRIAL DOS PRODUTORES RURAIS DO MATO GROSSO DO SUL E REGIAO CENTRO OESTE LTDA FILIAL CAMPO GRANDE';
if (v === 'xmlnome') {
  const SEM_DOC = { id: 'agro-nd', nome: NOME_LONGO, cpf_cnpj: null, fazenda_id: null, ativo: true, tipo_recebimento: null } as any;
  const bytes = utf8(montarNFe({ nomeEmitente: NOME_LONGO, duplicatas: [['001', '2026-10-30', '3247.60'], ['002', '2026-11-29', '3247.60'], ['003', '2026-12-29', '3247.60'], ['004', '2027-01-28', '3247.60'], ['005', '2027-02-27', '3247.60']] }));
  const lido: any = lerNFe(bytes);
  const resolucao = resolverEmitente(lido.nota.emitente, [SEM_DOC], 'agro-nd');
  const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: [{ id: 'f-pur', nome: 'Faz. Exemplo', ie: null }], emitente: resolucao,
    favorecidoId: resolucao.propostoId, ultima: { plano_conta_id: 'pl-nut', subcentro: 'Nutrição Engorda', macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação', escopo_negocio: 'pecuaria', data: '2026-08-14' } });
  props.prefill = { ...prefillDaNota({ proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, resolucao,
    ocorrencias: [], arquivo: arquivoXmlDaNota(bytes, 'NFe-12345.XML') } as any), conta_bancaria_id: 'bb' };
  props.fornecedores = [SEM_DOC];
  props.documentosAntesDeSalvar = true;
}
/* ITENS-NOTA-FONTE-01 — `xml18`: 18 itens com descricao longa (o molde da nota de 18 itens); `xml14`: 14 itens com codigo de 14 digitos
   (o molde da nota de 14 itens). Dados SINTETICOS; a aba "Itens da nota" tem de mostrar as 18 linhas sem rolar a partir de 1126x579. */
if (v === 'xml18' || v === 'xml14') {
  const n = v === 'xml18' ? 18 : 14;
  const itens: [string, string, string, string, string?][] = Array.from({ length: n }, (_, i) => [
    v === 'xml18' ? `MATERIAL ELETRICO SINTETICO REFERENCIA ${i + 1} CABO FLEXIVEL 2,5MM ROLO 100M COR ${['AZUL', 'PRETO', 'VERDE'][i % 3]}` : `PECA SINTETICA ${i + 1} KIT REPARO`,
    String(i + 1) + '.0000', 'UN', `${(100 + i * 37).toFixed(2)}`, v === 'xml14' ? `78912345${String(100000 + i)}` : undefined]);
  const vNF = itens.reduce((t, x) => t + Number(x[3]), 0).toFixed(2);
  const bytes = utf8(montarNFe({ itens, vNF, duplicatas: [['001', '2026-10-30', vNF]] }));
  const lido: any = lerNFe(bytes);
  const resolucao = resolverEmitente(lido.nota.emitente, [AGRO], null);
  const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: [{ id: 'f-pur', nome: 'Faz. Exemplo', ie: null }], emitente: resolucao,
    favorecidoId: resolucao.propostoId, ultima: null });
  props.prefill = prefillDaNota({ proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, resolucao,
    ocorrencias: [], arquivo: arquivoXmlDaNota(bytes, 'NFe-sintetica.XML') } as any);
  props.documentosAntesDeSalvar = true;
}
/* FORN-CRIAR-DA-NOTA-ERRO (24/11) — `xmlcodigo`: a forma da NF 39.814 — o emitente com o código do sistema emissor ("1 - ") no nome, fora
   do cadastro e SEM fazenda identificada (o caso que dava 22P02). A faixa mostra o nome SEM o código. Nome e CNPJ SINTÉTICOS. */
if (v === 'xmlcodigo') {
  const bytes = utf8(montarNFe({ nomeEmitente: '1 - PNEUS SINTETICOS LTDA', duplicatas: [['001', '2026-10-30', '8119.00'], ['002', '2026-11-29', '8119.00']] }));
  const lido: any = lerNFe(bytes);
  const resolucao = resolverEmitente(lido.nota.emitente, [], null);
  const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: [], emitente: resolucao, favorecidoId: resolucao.propostoId, ultima: null });
  props.prefill = prefillDaNota({ proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, resolucao,
    ocorrencias: [], arquivo: arquivoXmlDaNota(bytes, 'NFe-sintetica.XML') } as any);
  props.fornecedores = [];
  props.documentosAntesDeSalvar = true;
}
if (v === 'xml') {
  const bytes = utf8(montarNFe({ duplicatas: [['001', '2026-10-30', '8119.00'], ['002', '2026-11-29', '8119.00']] }));
  const lido: any = lerNFe(bytes);
  const resolucao = resolverEmitente(lido.nota.emitente, [AGRO], null);
  const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: [{ id: 'f-pur', nome: 'Faz. Exemplo', ie: null }], emitente: resolucao,
    favorecidoId: resolucao.propostoId, ultima: { plano_conta_id: 'pl-nut', subcentro: 'Nutrição Engorda', macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação', escopo_negocio: 'pecuaria', data: '2026-08-14' } });
  props.prefill = prefillDaNota({ proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, resolucao,
    ocorrencias: [{ origem: 'lancamento', documento_id: 'd1', lancamento_id: 'l9', operacao_id: null, operacao_tipo: null, numero: '12345', serie: '1', descricao: 'Compra anterior', data: '2026-09-30', valor: 16238 }],
    arquivo: arquivoXmlDaNota(bytes, 'NFe-12345.XML') } as any);
  props.documentosAntesDeSalvar = true;
}
/* NOTA-ITENS-SUGESTAO (Gabriel 27/11, mock aprovado 10:47) — a sugestão da escada única na proposta da nota (os 6 itens sintéticos do XML):
   `xmlsug1` = todos na mesma conta (a faixa "pelos itens (6): …"); `xmlsug3` = 3 contas + o arame que PERGUNTA obra × manutenção (o aviso
   pequeno "· ver por item"; a aba Itens › Contas com a pergunta, a origem e o total por conta). As contas a mais só nestas cenas. */
/* NF 7.611 (Gabriel 28/11 08:18) — `xmlsug37`: 37 itens (material de construção/elétrico, sintéticos), 17 com conta em 4 contas e 20 SEM conta: o
   "Total por conta" reservava 24 linhas e espremia a lista dos itens a zero. */
if (v === 'xmlsug1' || v === 'xmlsug3' || v === 'xmlsug37') {
  CLASSIF.push(
    { id: 'pl-vac', subcentro: 'Vacinas e Vermífugos', centro_custo: 'Sanidade', grupo_custo: 'Sanidade', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
    { id: 'pl-bri', subcentro: 'Brincos de Identificação', centro_custo: 'Sanidade', grupo_custo: 'Sanidade', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
    { id: 'pl-mcer', subcentro: 'Manutenção de Cercas Pecuária', centro_custo: 'Manutenção Fazenda', grupo_custo: 'Manutenção', macro_custo: 'Custeio Produtivo', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' },
    { id: 'pl-icer', subcentro: 'Investimento em Cercas Pecuária', centro_custo: 'Infraestrutura', grupo_custo: 'Investimento na Fazenda', macro_custo: 'Investimento na Fazenda', tipo_operacao: '2-Saídas', escopo_negocio: 'pecuaria' });
  const MATERIAIS = ['CIMENTO CP II 50KG', 'TINTA ACRILICA FOSCA BRANCO 18L', 'CABO FLEXIVEL 2,5MM 100M AZUL', 'DISJUNTOR BIPOLAR 32A CURVA C',
    'LIXA FERRO GRAO 100', 'PREGO 17X27 COM CABECA KG', 'ARAME RECOZIDO 18 KG', 'PARAFUSO SEXTAVADO ZINCADO 1/4 X 2 COM PORCA E ARRUELA'];
  const itens37: [string, string, string, string][] = Array.from({ length: 37 }, (_x, k) => [`${MATERIAIS[k % MATERIAIS.length]} ${k + 1}`, '2.0000', 'UN', (40 + k * 3.1).toFixed(2)]);
  const bytes = utf8(montarNFe(v === 'xmlsug37' ? { itens: itens37, duplicatas: [['001', '2026-10-30', '2828.40']] } : { duplicatas: [['001', '2026-10-30', '8119.00'], ['002', '2026-11-29', '8119.00']] }));
  const lido: any = lerNFe(bytes);
  const resolucao = resolverEmitente(lido.nota.emitente, [AGRO], null);
  const lidos: any = itensDoXml(bytes);
  const conta = (n: number, plano: string, sub: string, fonte: string, origem: string) =>
    ({ itemId: null, nItem: n, planoContaId: plano, subcentro: sub, fonte, confianca: 'alta', porque: `${origem} (sintético)`, origem, pergunta: null });
  const CONTAS37: [string, string][] = [['pl-nut', 'Nutrição Engorda'], ['pl-vac', 'Vacinas e Vermífugos'], ['pl-bri', 'Brincos de Identificação'], ['pl-mcer', 'Manutenção de Cercas Pecuária']];
  const itens = v === 'xmlsug37'
    ? Array.from({ length: 37 }, (_x, k) => (k < 17 ? conta(k + 1, CONTAS37[k % 4][0], CONTAS37[k % 4][1], 'familia', 'família (sintético)')
      : { itemId: null, nItem: k + 1, planoContaId: null, subcentro: null, fonte: null, confianca: null, porque: 'sem regra (sintético)', origem: null, pergunta: null }))
    : v === 'xmlsug1'
    ? [conta(1, 'pl-nut', 'Nutrição Engorda', 'mesmo_produto', 'mesmo produto em 14/08'), conta(2, 'pl-nut', 'Nutrição Engorda', 'ncm_cliente', 'NCM 2309 · 8× no cliente'),
      conta(3, 'pl-nut', 'Nutrição Engorda', 'fornecedor', 'último deste fornecedor'), conta(4, 'pl-nut', 'Nutrição Engorda', 'regra', 'regra sua'),
      conta(5, 'pl-nut', 'Nutrição Engorda', 'regra', 'regra sua'), conta(6, 'pl-nut', 'Nutrição Engorda', 'regra', 'regra sua')]
    : [conta(1, 'pl-nut', 'Nutrição Engorda', 'mesmo_produto', 'mesmo produto em 14/08'), conta(2, 'pl-nut', 'Nutrição Engorda', 'ncm_cliente', 'NCM 2309 · 8× no cliente'),
      conta(3, 'pl-nut', 'Nutrição Engorda', 'fornecedor', 'último deste fornecedor'), conta(4, 'pl-vac', 'Vacinas e Vermífugos', 'familia', 'família sanidade animal'),
      { itemId: null, nItem: 5, planoContaId: null, subcentro: null, fonte: 'familia_pergunta', confianca: null, porque: 'Material de cerca (sintético)', origem: 'cerca · obra ou manutenção?',
        pergunta: { manutencao: { planoContaId: 'pl-mcer', subcentro: 'Manutenção de Cercas Pecuária' }, obra: { planoContaId: 'pl-icer', subcentro: 'Investimento em Cercas Pecuária' } } },
      conta(6, 'pl-bri', 'Brincos de Identificação', 'mesmo_produto', 'mesmo produto em 02/06')];
  const sugestaoDosItens = sugestaoParaAProposta({ itens, fornecedor: { planoContaId: 'pl-nut', subcentro: 'Nutrição Engorda', ultimo: '2026-08-14' } }, lidos.itens, lido.nota.emissao);
  const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: [{ id: 'f-pur', nome: 'Faz. Exemplo', ie: null }], emitente: resolucao,
    favorecidoId: resolucao.propostoId, ultima: null, sugestaoDosItens });
  props.prefill = prefillDaNota({ proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, resolucao,
    ocorrencias: [{ origem: 'lancamento', documento_id: 'd1', lancamento_id: 'l9', operacao_id: null, operacao_tipo: null, numero: '12345', serie: '1', descricao: 'Compra anterior', data: '2026-09-30', valor: 16238 }],
    arquivo: arquivoXmlDaNota(bytes, 'NFe-12345.XML') } as any);
  props.documentosAntesDeSalvar = true;
}
/* CRIAR-DO-EXTRATO-01 — o "Criar lançamento pela diferença" (extrato) e o Conciliar com referência do Excel (planilha): a faixa de UMA
   linha no topo da Geral; `ref=longo` = histórico de 300 caracteres (a altura tem de ser a da faixa curta). `semvenc` = editar um
   realizado SEM vencimento (o rótulo acende "Vencimento * · Informe o vencimento." ao salvar). Histórico e valores sintéticos. */
if (v === 'extrato' || v === 'planilha') {
  const hist = q.get('ref') === 'longo' ? ('REND PAGO APLIC AUT MAIS CONTA INVESTIMENTO EXEMPLO ' + 'HISTORICO LONGO DO BANCO '.repeat(12)).slice(0, 300) : 'REND PAGO APLIC AUT MAIS';
  props.prefill = { fazenda_id: 'f-pur', conta_destino_id: 'bb', data_pagamento: '2025-09-05', data_competencia: '2025-09-05', data_vencimento: '2025-09-05',
    valor: 1.09, tipo_operacao: '1-Entradas', status_transacao: 'realizado', descricao: 'REND PAGO APLIC AUT MAIS' };
  props.referenciaOperacionalInfo = v === 'extrato'
    ? { origem: 'extrato', conta_nome: 'Banco Alfa', produto_texto: hist, valor: 1.09, data_referencia: '2025-09-05', observacao: 'Movimento do extrato bancário' }
    : { origem: 'planilha', fornecedor_texto: 'Fornecedor Exemplo da Planilha', fazenda_texto: 'Faz. Exemplo', plano_texto: 'Receitas Financeiras',
        produto_texto: hist, observacao: 'Observação da planilha de referência', valor: 1.09, data_referencia: '2025-09-05' };
  if (v === 'extrato') props.ocultarParcelamento = true;
}
/* PARCELAR-DO-EXTRATO-01 (Gabriel 28/11) — `extratoparc`: o Criar pela linha de uma SAÍDA (proposta BRK sintética: o Pix de 1.678,80 em 26/11)
   com o parcelar do Novo; a cena abre Pagamento › Parcelada (a parcela 1 = o movimento, paga e travada). Valores sintéticos. */
if (v === 'extratoparc') {
  props.prefill = { fazenda_id: 'f-pur', conta_bancaria_id: 'bb', data_pagamento: '2026-11-26', data_competencia: '2026-11-26', data_vencimento: '2026-11-26',
    valor: 1678.8, tipo_operacao: '2-Saídas', status_transacao: 'realizado', descricao: 'Uniformes da equipe de campo', forma_pagamento: 'PIX' };
  props.lockedFields = ['valor', 'data_pagamento', 'conta_bancaria_id'];
  props.tiposOperacaoPermitidos = ['2-Saídas', '3-Transferências'];
  props.referenciaOperacionalInfo = { origem: 'extrato', conta_nome: 'Banco Alfa', produto_texto: 'PIX ENVIADO UNIFORMES EXEMPLO', valor: -1678.8,
    data_referencia: '2026-11-26', observacao: 'Movimento do extrato bancário' };
  props.parceladoDoExtrato = { valorCent: 167880, data: '2026-11-26', gravar: async () => ({ financiamentoId: 'fin-bancada' }) };
}
if (v === 'semvenc' && m === 'editar') props.lancamento = { ...MILHO, data_vencimento: null };
/* P138 — `&safra=sem`: o lançamento gravado SEM safra (o campo mostra "Sem safra" e embaixo "sugestão: <safra> · Usar", pela competência) */
if (m === 'editar' && q.get('safra') === 'sem' && props.lancamento) props.lancamento = { ...props.lancamento, safra_id: null };
if (v === 'oc' || v === 'ocdesp') {
  const nat = v === 'oc' ? 'principal' : 'obrigacao';
  props.origemOC = { operacaoId: 'a1b2c3d4-0000-4000-8000-000000000000', versao: 8, natureza: nat, tipoOperacao: 'venda', rotulo: 'OC #a1b2c3d4 · Venda 140 Novilhas',
    itens: [{ codigo: 'frete', nome: 'Frete' }], onVoltar: () => {}, aoLancar: async () => {}, dataDaEntrega: '2026-10-03' };
  props.lockedFields = [...(TRAVAS_DO_MODO_OC as any)[nat]];
  props.prefill = nat === 'principal'
    ? { fazenda_id: 'f-pur', tipo_operacao: '1-Entradas', status_transacao: 'programado', data_competencia: '2026-10-05', valor: 5000, descricao: 'Venda 140 Novilhas · Recebimento',
      favorecido_id: 'agro', subcentro: 'Venda de Bezerros', macro_custo: 'Receita Operacional', grupo_custo: 'Receita', centro_custo: 'Vendas', plano_conta_id: 'pl-ent', escopo_negocio: 'pecuaria', cultura: '', fase: '', conta_bancaria_id: 'bb' }
    : { fazenda_id: 'f-pur', tipo_operacao: '2-Saídas', status_transacao: 'programado', data_competencia: '2026-10-05', valor: 300, descricao: 'Frete da venda',
      subcentro: 'Nutrição Engorda', macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação', plano_conta_id: 'pl-nut', escopo_negocio: 'pecuaria', cultura: '', fase: '', conta_bancaria_id: 'bb' };
}
if (desc) {
  const d = desc === 'longo' ? DESC_LONGA : DESC_CURTA;
  if (props.lancamento) props.lancamento = { ...props.lancamento, descricao: d };
  else props.prefill = { ...(props.prefill ?? {}), descricao: d };
}
/* FIN-MODAL-FAZENDA-TRAVA-01 — `&v=volume`: o VOLUME do NJ (21/10/2026), sintético — 2.356 fornecedores ativos + 861 mesclados (com
   apelidos e documento), 5 fazendas, e o campo Fazenda nascendo vazio (o Global). Mede abrir e escolher a fazenda. */
let FAZ_VOL: any = null;
if (v === 'volume') {
  const PAL = ['Agro', 'Comercial', 'Transportes', 'Cooperativa', 'Posto', 'Mecânica', 'Veterinária', 'Insumos', 'Rural', 'Pecuária'];
  const vol = Array.from({ length: 2356 + 861 }, (_, i) => {
    const mescl = i >= 2356;
    return { id: `fv${i}`, nome: `${PAL[i % 10]} Exemplo ${PAL[(i * 7) % 10]} ${i} Ltda`, nome_fantasia: i % 3 ? `Fantasia ${i}` : null,
      cpf_cnpj: i % 4 ? String(10000000000000 + i * 7919).slice(0, 14) : null, fazenda_id: null, ativo: !mescl,
      fundido_em_id: mescl ? `fv${i % 2356}` : null, tipo_recebimento: null,
      aliases: i % 5 ? [`APELIDO ${i}`, `OUTRO NOME ${i}`] : [], aliases_norm: i % 5 ? [`apelido ${i}`, `outro nome ${i}`] : [] };
  });
  props.fornecedores = vol;
  g.__fornecedoresBancada = vol;
  FAZ_VOL = [{ id: 'f-pur', nome: 'Faz. Pureza' }, { id: 'f-exp', nome: 'Faz. Sto. Expedito' }, { id: 'f-ter', nome: 'Faz. Sta. Tereza' },
    { id: 'f-ret', nome: 'Retiro Agricultura' }, { id: 'f-adm', nome: 'Administrativo' }];
  props.fazendas = FAZ_VOL;
  props.prefill = { tipo_operacao: '2-Saídas', valor: 100 };
}
if (v === 'ref') props.referenciaOperacionalInfo = { fornecedor_texto: 'AGROPECUARIA EXEMPLO LTDA', fazenda_texto: 'EXEMPLO', plano_texto: 'Nutrição Engorda',
  centro_texto: 'Suplementação', produto_texto: 'Sal mineral', valor: -1345.5, data_referencia: '10/09/2026' };

  /* P117 — o fornecedor do lançamento é uma FILIAL com a cidade mais longa do caso (Presidente Prudente/SP): a linha fixa sob o campo diz
     "CNPJ · Cidade/UF" e não empurra nem corta nada; `&cidade=sem` = o cadastro sem cidade (só o CNPJ). SINTÉTICO. */
  if (v !== 'volume') {
    const semCidade = q.get('cidade') === 'sem';
    g.__fornecedoresBancada = [...(g.__fornecedoresBancada ?? []).filter((f: any) => f.id !== 'agro'),
      { ...AGRO, municipio: semCidade ? null : 'Presidente Prudente', uf: semCidade ? null : 'SP' }];
  }
  const renderizar = () => raiz.render(<QueryClientProvider client={qc}><MemoryRouter><Casca />
    <LancamentoV2Dialog open onClose={() => {}} onSave={async () => 'x'} fazendas={FAZENDAS} contas={CONTAS} contasInativas={INATIVA ? CONTAS_INATIVAS : undefined} classificacoes={CLASSIF}
      fornecedores={[AGRO]} safras={SAFRAS} onCriarFornecedor={async () => null}
      /* P128a (porta 2) — o "Ler a NF" do Documentos do Editar (na bancada, a prévia não abre) */
      onLerNotaFiscal={async () => null} {...props} />
  </MemoryRouter></QueryClientProvider>);
  /* NOTA-NOVA-MODAL-REAL (Gabriel 30/10) — a nota que NÃO está no sistema abre DIRETO aqui, pelo `prefillDaNota` (o caminho da lista): `notapdf`
     o PDF sintético (4 duplicatas) · `notachave` só a chave digitada (sem valor nem data) · `notacartao` a nota sem duplicata paga no cartão
     Elo (a conta já escolhida; o cenário escolhe Parcelada 10× no Pagamento). O PDF é desenhado pelo jspdf e LIDO pelo caminho de verdade. */
  /* NOTA-NFSE-LEITURA-02 (Gabriel 08/11, a forma da NF 402) — `notanfse`: o DANFSe nacional sintético (sem IE, IBS/CBS, 3 linhas de serviço)
     de uma filial cuja OUTRA filial é a cadastrada (a faixa nova), a fazenda pelo histórico do fornecedor e a descrição curta do serviço */
  /* NOTA-LEITURA-PRINT-01 (Gabriel 10/11) — `notaprint` / `notaprintnfse`: a NF-e e a NFS-e de Campo Grande impressas pelo "Print To PDF"
     (o fixture sintético com as posições dos reais), desenhadas pelo jspdf e LIDAS pelo caminho de verdade; o mesmo emitente nas duas */
  if (v === 'notaprint' || v === 'notaprintnfse') {
    void (async () => {
      const { jsPDF } = await import('jspdf');
      const { DANFE_PRINT_TO_PDF, NFSE_CAMPO_GRANDE } = await import('@/lib/financeiro/nfe/__fixtures__/notaPrintToPdfSintetica');
      const { lerNota } = await import('@/lib/financeiro/nfe/lerNota');
      const { arquivoPdfDaNota } = await import('@/components/financeiro-v2/NovoDeXmlDialog');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: [595.32, 841.92] });
      /* a fonte do jspdf e' mais larga que a do original: cada texto encolhe ate' a largura dele (a chave nao passa da folha) */
      for (const it of (v === 'notaprint' ? DANFE_PRINT_TO_PDF : NFSE_CAMPO_GRANDE)[0]) {
        const t = Math.max(4, it.h * 1.15); doc.setFontSize(t);
        const largura = doc.getTextWidth(it.str);
        if (it.w > 0 && largura > it.w) doc.setFontSize(t * it.w / largura);
        doc.text(it.str, it.x, 841.92 - it.y);
      }
      const bytes: ArrayBuffer = doc.output('arraybuffer');
      const lido: any = await lerNota(bytes);
      if (!lido.ok) { raiz.render(<div>{lido.frase}</div>); return; }
      const OFICINA = { ...AGRO, id: 'oficina-p', nome: 'Agro Exemplo Pecas e Servicos Ltda', cpf_cnpj: '11.222.333/0004-24' };
      props.fornecedores = [OFICINA];
      const resolucao = resolverEmitente(lido.nota.emitente, [OFICINA], null);
      const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: [{ id: 'f-pur', nome: 'Faz. Exemplo', ie: '123456789' }], emitente: resolucao,
        favorecidoId: resolucao.propostoId, ultima: null });
      if (!p.ok) { raiz.render(<div>{p.frase}</div>); return; }
      props.prefill = prefillDaNota({ proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento,
        emitente: lido.nota.emitente, resolucao, ocorrencias: [], arquivo: arquivoPdfDaNota(bytes, v === 'notaprint' ? 'nfe-print.pdf' : 'nfse-print.pdf') } as any);
      props.documentosAntesDeSalvar = true;
      renderizar();
    })();
  } else if (v === 'notanfse') {
    void (async () => {
      const { jsPDF } = await import('jspdf');
      const { danfseSintetico } = await import('@/lib/financeiro/nfe/__fixtures__/danfseSintetico');
      const { lerNota } = await import('@/lib/financeiro/nfe/lerNota');
      const { arquivoPdfDaNota } = await import('@/components/financeiro-v2/NovoDeXmlDialog');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: [595.28, 841.89] });
      for (const it of danfseSintetico({ bruto: '2.900,00', issApurado: '71,05', liquido: '2.900,00', ibsCbs: true, semIe: true,
        descricao: ['TROCA BOMBA ALIMENTADORA DA CARREGADEIRA W130', '02 DESLOCAMENTOS', 'CARREGADEIRA W130'] })[0]) {
        doc.setFontSize(Math.max(4, it.h * 1.15)); doc.text(it.str, it.x, 841.89 - it.y);
      }
      const bytes: ArrayBuffer = doc.output('arraybuffer');
      const lido: any = await lerNota(bytes);
      if (!lido.ok) { raiz.render(<div>{lido.frase}</div>); return; }
      const FILIAL = { ...AGRO, id: 'oficina-2', nome: 'Oficina Sintetica de Teste Ltda', cpf_cnpj: '11.222.333/0002-62' };
      props.fornecedores = [FILIAL];
      const resolucao = resolverEmitente(lido.nota.emitente, [FILIAL], 'oficina-2');
      const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: FAZENDAS.map((f: any) => ({ ...f, ie: null })), emitente: resolucao,
        favorecidoId: resolucao.propostoId, ultima: null, fazendaDoHistorico: 'f-pur' });
      if (!p.ok) { raiz.render(<div>{p.frase}</div>); return; }
      props.prefill = prefillDaNota({ proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento,
        emitente: lido.nota.emitente, resolucao, ocorrencias: [], arquivo: arquivoPdfDaNota(bytes, 'NF_57.pdf') } as any);
      props.documentosAntesDeSalvar = true;
      renderizar();
    })();
  } else if (v === 'notapdf' || v === 'notachave' || v === 'notacartao' || v === 'notasugere' || v === 'notafazenda' || v === 'notacoluna') {
    void (async () => {
      const { jsPDF } = await import('jspdf');
      const { PAGINAS_DANFE_SINTETICO, danfeSinteticoSemDuplicata, danfeSinteticoFaturaEmColuna } = await import('@/lib/financeiro/nfe/__fixtures__/danfeSintetico');
      const { lerNota } = await import('@/lib/financeiro/nfe/lerNota');
      const { arquivoPdfDaNota } = await import('@/components/financeiro-v2/NovoDeXmlDialog');
      /* NOTA-PDF-REGRESSAO-01 — `notacoluna`: o DANFE em pé com a FATURA em coluna e o item em meias-linhas (o leiaute da NF que não se lia);
         a fonte do tamanho do real (maior, a chave passa da borda e sai cortada) */
      const emPe = v === 'notacoluna';
      const doc = emPe ? new jsPDF({ orientation: 'portrait', unit: 'pt', format: [595.28, 841.89] }) : new jsPDF({ orientation: 'landscape', unit: 'pt', format: [841.89, 595.28] });
      if (emPe) for (const it of danfeSinteticoFaturaEmColuna()[0]) { doc.setFontSize(Math.max(4, it.h)); doc.text(it.str, it.x, 841.89 - it.y); }
      else if (v === 'notachave') { doc.setFillColor(214, 211, 204); doc.rect(40, 40, 760, 515, 'F'); }
      else for (const it of (v === 'notacartao' || v === 'notasugere' || v === 'notafazenda' ? danfeSinteticoSemDuplicata() : PAGINAS_DANFE_SINTETICO)[0]) { doc.setFontSize(Math.max(4, it.h * 1.15)); doc.text(it.str, it.x, 595.28 - it.y); }
      const bytes: ArrayBuffer = doc.output('arraybuffer');
      let lido: any;
      if (v === 'notachave') {
        const { notaDaChaveDigitada, lidoDaChave } = await import('@/lib/financeiro/nfe/chaveDigitada');
        const r = notaDaChaveDigitada('5026 0911 2223 3300 0424 5501 0000 0009 3712 1753 8298');
        if (r.ok === false) { raiz.render(<div>{r.frase}</div>); return; }
        lido = lidoDaChave(r.nota, [{ largura: 841.89, altura: 595.28 }]);
      } else lido = await lerNota(bytes);
      if (!lido.ok) { raiz.render(<div>{lido.frase}</div>); return; }
      const FORN_S = { ...AGRO, id: 'agro-s', nome: 'Agro Sintetica Insumos Agropecuarios Ltda', cpf_cnpj: '11.222.333/0004-24' };
      props.fornecedores = [FORN_S];
      const resolucao = resolverEmitente(lido.nota.emitente, [FORN_S], null);
      const p: any = proporLancamento({ nota: lido.nota, avisosDoLeitor: lido.avisos, fazendas: [{ id: 'f-pur', nome: 'Faz. Exemplo', ie: '280000002' }], emitente: resolucao,
        favorecidoId: resolucao.propostoId, ultima: { plano_conta_id: 'pl-nut', subcentro: 'Nutrição Engorda', macro_custo: 'Custeio Produtivo', grupo_custo: 'Nutrição', centro_custo: 'Suplementação', escopo_negocio: 'pecuaria', data: '2026-08-14' } });
      /* NF-CARTAO-SUGERE-02 — `notasugere`: a nota paga no cartão de crédito Elo (tPag 03, tBand 06, SINTÉTICO) e a conta VAZIA: a sugestão
         nasce, preenche a conta e o selo/"Por que esta conta?" aparecem como no app */
      if (v === 'notasugere') { p.proposta.formaPagamento = 'Cartão de crédito'; p.proposta.pagamentoDaNota = { bandeiras: ['06'], destinatarioDocumento: null }; }
      /* SUGESTAO-CNPJ-FAZENDA-01 (MOCK) — a nota de diesel no BOLETO com a IE da Retiro do Indaiá: a conta pelo 1º degrau (fazenda) e o subcentro
         que o banco devolveria com o degrau da fazenda (21 de 28 na Retiro: Combustível Máquinas Agricultura) */
      if (v === 'notafazenda') {
        p.proposta.formaPagamento = 'Boleto'; p.proposta.pagamentoDaNota = { bandeiras: [], destinatarioDocumento: null };
        p.proposta.fazendaId = 'nj-ret'; p.proposta.origens.fazenda = 'IE 28.000.000-2';
        p.proposta.classificacao = q.get('degrau') === 'fornecedor' ? COMB_PEC : COMB_AGR;
        p.proposta.origens.subcentro = q.get('degrau') === 'fornecedor' ? 'último · 25/11/26' : '21× nesta fazenda';
        props.contas = CONTAS_NJ; props.fazendas = FAZENDAS_NJ; props.classificacoes = [...CLASSIF, COMB_AGR, COMB_PEC];
        /* Chat 12:34 — o fornecedor achado pelo CNPJ é do CADASTRO (ativo, com documento): o leitor único o tem e o campo o mostra, como no app
           (a bancada só o tinha na lista do hospedeiro: o Resumo dizia o nome e o campo "Selecione fornecedor…") */
        g.__fornecedoresBancada = [...(g.__fornecedoresBancada ?? []).filter((f: any) => f.id !== FORN_S.id), { ...FORN_S, cliente_id: 'cli', fazenda_id: null, tipo_recebimento: null }];
      }
      props.prefill = { ...prefillDaNota({ proposta: p.proposta, emitenteNome: lido.nota.emitente.nome, emitenteDocumento: lido.nota.emitente.documento, emitente: lido.nota.emitente,
        resolucao, ocorrencias: [], arquivo: arquivoPdfDaNota(bytes, emPe ? '000.004.321.pdf' : '000.000.937.pdf') } as any), ...(v === 'notacartao' ? { conta_bancaria_id: 'elo' } : {}) };
      props.documentosAntesDeSalvar = true;
      renderizar();
    })();
  } else renderizar();
}

/* CONC-SUGESTOES-V2 B — o motor ampliado sintético da Conferência (`tela=conciliacao&v=sugv2`): pelo id, 1 de cada 3 com a exata */
function candidatosSugV2(extratoId: string) {
  const n = [...String(extratoId)].reduce((t, ch) => t + ch.charCodeAt(0), 0) % 3;
  const base = { descricao: 'Serviço sintético de manutenção de máquinas agrícolas', favorecido: 'Fornecedor Sintético de Nome Comprido Agropecuária Ltda',
    numero_documento: '000123456', data_referencia: '2031-09-20', valor: '1000.00', status: 'programado', ja_conciliado: '0.00', saldo: '1000.00',
    delta_valor: '0.00', delta_dias: 3, score: 70, pre_marcado: false, ambiguo: false, indisponivel: false, motivo_indisponivel: null, transferencia_id: null,
    contraparte_nome: null, competencia: '2031-09-01', vencimento: '2031-09-20', pagamento: null, vencido: false, dias_atraso: null, conta_bancaria_id: 'cc1',
    conta_nome: 'Conta Sintética', outra_conta: false, documento_casa: 'cnpj', exata: false, origem: 'lancamento' };
  if (n === 0) return [{ ...base, id: `ex-${extratoId}`, exata: true }];
  if (n === 1) return [{ ...base, id: `ob-${extratoId}`, documento_casa: null, outra_conta: true, conta_bancaria_id: 'bb', conta_nome: 'Banco do Brasil', delta_valor: '12.50' }];
  return [];
}
