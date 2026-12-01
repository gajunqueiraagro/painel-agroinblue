/**
 * REBANHO-ORGAO-01 (F3 v3, mock aprovado 27/11) — o estado da tela "Declaração ao órgão". Ordem de carga:
 *   fazendas (todas menos a administrativa, + UF) e o calendário → a ETAPA ESCOLHIDA (Ano + mês; padrão = a da vez da UF) → as declarações
 *   dela (os PDFs guardados como LINHAS, relidos pelo MESMO leitor) e a última declarada → "desde" → os fatos do banco até o fim do mês →
 *   por fazenda, os fatos NA DATA DO SALDO do órgão (`fatosNaData`: o sistema na mesma data) → a CONTA (`propostaDaDeclaracao`, F2).
 * ⚠ NADA SE ESTIMA: sem comprovante a coluna do órgão é "—"; sem "desde" a tela pede o extrato; a fazenda sem UF fica fora e a tela diz.
 * ⚠ SÓ LEITURA: etapa encerrada (prazo passou) ou fazenda declarada — os números são os CONGELADOS na declaração (`propostaCongelada`).
 * ⚠ NADA GRAVA SEM O GESTO: soltar o PDF, editar uma célula (ao sair), marcar como declarado (com o comprovante, se houver), desfazer
 *   (motivo) e gravar o nº das eGTAs (com a prévia). Estado de dado só depois que a gravação passa. Nada é declarado pelo sistema.
 * ⚠ LEITURA QUE TERMINA DEPOIS DE A TELA SAIR não escreve (`vivo`).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { declaracaoApiDoBanco, type DeclaracaoApi, type DeclaracaoGravada, type FazendaDoCliente } from '@/lib/rebanho/orgao/declaracaoApi';
import { lerComprovanteIagro, bovinosDoComprovante, type ComprovanteLido } from '@/lib/rebanho/orgao/lerComprovanteIagro';
import { lerExtratoIagro, type ExtratoLido } from '@/lib/rebanho/orgao/lerExtratoIagro';
import { casarEgta, egtasDoExtrato, type ResultadoDoCasamento } from '@/lib/rebanho/orgao/casarEgta';
import { explicacoesDeGta, propostaDaDeclaracao, type Explicacao, type PropostaDaFazenda } from '@/lib/rebanho/orgao/propostaDaDeclaracao';
import {
  bruceloseDaFazenda, comEditado, desdeDaDeclaracao, editadosDoBanco, entradaDaProposta, etapaDaVez, etapasDoBanco, fatosDaRpc,
  linhasGuardadas, movimentosParaCasar, prazoDaEtapa, type Brucelose, type CelulaEditavel, type EditadosDaFazenda, type EtapaDoOrgao,
  type FatosDoBanco,
} from '@/lib/rebanho/orgao/montarDeclaracao';
import { fatosNaData, fimDoMes, rebanhoNaData } from '@/lib/rebanho/orgao/sistemaNaData';
import { camposParaDesfazer } from '@/lib/rebanho/orgao/documentosDaDeclaracao';
import { comMetaDe, editadosComFluxo, editadosComLaudos, laudosDe, ehDaEtapa, estadoDoFluxo, fluxoDe, lerDeclaracaoAprovada, mudancasDoAprovado, type DeclaracaoAprovada,
  type DestinoDoEnvio, type EstadoDoFluxo, type Fluxo } from '@/lib/rebanho/orgao/fluxoDaDeclaracao';
import { FAIXAS as FAIXAS_DA_TELA } from '@/lib/rebanho/orgao/tipos';
import { regrasDoBanco, type RegrasDoOrgao } from '@/lib/rebanho/orgao/regrasDoOrgao';
import type { LinhaDaProposta } from '@/lib/rebanho/orgao/propostaDaDeclaracao';
import { desdeComInformada, editadosComUltima, lerComprovanteDaDeclaracao, ultimaInformadaDaEtapa, ultimaInformadaDe } from '@/lib/rebanho/orgao/ultimaDeclaracao';
import {
  anoDaEtapa, anosDasEtapas, etapaDe, etapaEncerrada, etapasDeDeclaracao, mesDaEtapa, mesesDasEtapas, propostaCongelada, statusDaFazenda,
  type StatusDaFazenda,
} from '@/lib/rebanho/orgao/etapaDaTela';

/** Lê o PDF em linhas (o `extrairLinhasPdf`; injetável para a bancada e os testes). */
export type LerLinhasDoPdf = (arquivo: File) => Promise<string[]>;

export interface DaFazenda {
  fazenda: FazendaDoCliente;
  declaracao: DeclaracaoGravada | null;
  comprovante: ComprovanteLido | null;
  extrato: ExtratoLido | null;
  editados: EditadosDaFazenda;
  proposta: PropostaDaFazenda | null;
  casamento: ResultadoDoCasamento | null;
  explicacoes: Explicacao[];
  brucelose: Brucelose | null;
  /** F3 v3 */
  status: StatusDaFazenda;
  /** só leitura: a etapa encerrou ou a fazenda já foi declarada (os números são os congelados) */
  soLeitura: boolean;
  /** 'AAAA-MM-DD' — a data do saldo do órgão (sem comprovante: hoje, dentro da etapa) */
  dataDosNumeros: string;
  /** Gabriel 28/11: o SISTEMA é o MAPA DO MÊS DA ETAPA (o fechamento é mensal; os lançamentos dele levam o fim do mês) — 'AAAA-MM' */
  mesDoMapa: string;
  /** o mapa desse mês está aberto? (null = não sei) — aberto usa o mapa atual, com aviso */
  mapaAberto: boolean | null;
  /** Gabriel 29/11: o fluxo — a declarar → registrada → enviada → declarada ✓ */
  fluxo: EstadoDoFluxo;
  fluxoInfo: Fluxo;
  /** lançamentos da declaração DEPOIS da data do saldo (não estão no saldo do órgão: baixe o comprovante de hoje) */
  depois: { lancamentos: number; cab: number };
}

const ufMaisComum = (fs: readonly FazendaDoCliente[]): string | null => {
  const n = new Map<string, number>();
  for (const f of fs) if (f.uf) n.set(f.uf, (n.get(f.uf) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
};
const soma = (xs: readonly number[]) => xs.reduce((a, x) => a + x, 0);

export function useDeclaracaoOrgao(opcoes: { clienteId: string | null; hoje: string; api?: DeclaracaoApi; lerPdf: LerLinhasDoPdf }) {
  const { clienteId, hoje, lerPdf } = opcoes;
  const api = opcoes.api ?? declaracaoApiDoBanco;
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);

  const [fazendas, setFazendas] = useState<FazendaDoCliente[] | null>(null);
  const [etapas, setEtapas] = useState<EtapaDoOrgao[]>([]);
  const [escolha, setEscolha] = useState<{ ano: string; mes: string } | null>(null);
  const [declaracoes, setDeclaracoes] = useState<DeclaracaoGravada[]>([]);
  const [ultimaDeclarada, setUltimaDeclarada] = useState<string | null>(null);
  const [fatos, setFatos] = useState<FatosDoBanco | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const uf = useMemo(() => (fazendas ? ufMaisComum(fazendas) : null), [fazendas]);
  const daUfEtapas = useMemo(() => etapasDeDeclaracao(etapas, uf), [etapas, uf]);
  const daVez = useMemo(() => etapaDaVez(etapas, uf, 'declaracao', hoje), [etapas, uf, hoje]);
  /* a etapa da tela: a escolhida (Ano + mês) ou, até alguém escolher, a da vez */
  const ano = escolha?.ano ?? (daVez ? anoDaEtapa(daVez) : anosDasEtapas(daUfEtapas)[0] ?? null);
  const mes = escolha?.mes ?? (daVez ? mesDaEtapa(daVez) : mesesDasEtapas(daUfEtapas)[0] ?? null);
  const etapa = useMemo(() => (ano && mes ? etapaDe(daUfEtapas, ano, mes) : null), [daUfEtapas, ano, mes]);
  const encerrada = !!etapa && etapaEncerrada(etapa, hoje);
  const etapaBrucelose = useMemo(() => etapaDaVez(etapas, uf, 'brucelose', etapa && etapa.fim < hoje ? etapa.fim : hoje), [etapas, uf, etapa, hoje]);
  const daUf = useMemo(() => (fazendas ?? []).filter((f) => f.uf === uf), [fazendas, uf]);
  const foraDaUf = useMemo(() => (fazendas ?? []).filter((f) => f.uf !== uf), [fazendas, uf]);

  /* 1. as fazendas e o calendário */
  useEffect(() => {
    if (!clienteId) return;
    setFazendas(null); setFatos(null); setErro(null); setEscolha(null);
    void Promise.all([api.fazendas(clienteId), api.etapas()]).then(([f, e]) => {
      if (!vivo.current) return;
      if (f.ok === false) { setErro(f.erro); return; }
      if (e.ok === false) { setErro(e.erro); return; }
      setFazendas(f.dados); setEtapas(etapasDoBanco(e.dados));
    });
  }, [api, clienteId]);

  /* 2. as declarações da etapa */
  const recarregarDeclaracoes = useCallback(async () => {
    if (!clienteId || !etapa) { setDeclaracoes([]); return; }
    const r = await api.declaracoes(clienteId, etapa.id);
    if (!vivo.current) return;
    if (r.ok === false) { setErro(r.erro); return; }
    setDeclaracoes(r.dados.desta); setUltimaDeclarada(r.dados.ultimaDeclarada);
  }, [api, clienteId, etapa]);
  useEffect(() => { void recarregarDeclaracoes(); }, [recarregarDeclaracoes]);

  /* os PDFs guardados, relidos pelo mesmo leitor */
  const lidos = useMemo(() => Object.fromEntries(declaracoes.map((d) => {
    const ls = linhasGuardadas(d.saldo); const le = linhasGuardadas(d.extrato);
    const c = ls ? lerComprovanteIagro(ls) : null; const x = le ? lerExtratoIagro(le) : null;
    return [d.fazendaId, { comprovante: c && c.ok === true ? c.comprovante : null, extrato: x && x.ok === true ? x.extrato : null }];
  })), [declaracoes]);

  /* o "desde" (Gabriel 28/11): a data informada (digitada ou do Comprovante da Declaração) → a etapa anterior declarada → o extrato → nada */
  const informada = useMemo(() => ultimaInformadaDaEtapa(declaracoes.map((d) => d.editados)), [declaracoes]);
  const desde = useMemo(() => desdeComInformada(informada, desdeDaDeclaracao(ultimaDeclarada, Object.values(lidos).map((l) => l.extrato))),
    [informada, ultimaDeclarada, lidos]);
  /* a data dos números sem comprovante: hoje, dentro da etapa */
  const dataPadrao = etapa ? (hoje < etapa.fim ? (hoje > etapa.inicio ? hoje : etapa.inicio) : etapa.fim) : hoje;
  /* o SISTEMA = o mapa do mês da etapa (Gabriel 28/11): sem cortar por data dentro do mês */
  const mesDoMapa = (etapa ? etapa.fim : dataPadrao).slice(0, 7);
  const dataDoMapa = fimDoMes(mesDoMapa);
  const [mapaFechado, setMapaFechado] = useState<Record<string, boolean>>({});

  /* 3. os fatos até o fim do mês da data mais tardia (o cache é por mês; `fatosNaData` volta até a data de cada fazenda) */
  const ateDosFatos = useMemo(() => {
    const datas = [dataPadrao, dataDoMapa, ...Object.values(lidos).flatMap((l) => (l.comprovante ? [l.comprovante.saldoEm.slice(0, 10)] : []))].sort();
    return fimDoMes(datas[datas.length - 1].slice(0, 7));
  }, [dataPadrao, dataDoMapa, lidos]);
  const recarregarFatos = useCallback(async () => {
    if (!clienteId || !etapa || encerrada || !desde.data || desde.data >= ateDosFatos) { setFatos(null); return; }
    const r = await api.fatos(clienteId, desde.data, ateDosFatos);
    if (!vivo.current) return;
    if (r.ok === false) { setErro(r.erro); return; }
    const f = fatosDaRpc(r.dados);
    if (!f) { setErro('O banco devolveu os fatos num formato que eu não conheço.'); return; }
    setFatos(f);
  }, [api, clienteId, etapa, encerrada, desde.data, ateDosFatos]);
  useEffect(() => { void recarregarFatos(); }, [recarregarFatos]);

  /* as regras do órgão da UF (119240): o guia "Como fazer" e os índices de mortes + consumo (sem a tabela/linha = null: sem guia e sem aviso) */
  const [regras, setRegras] = useState<RegrasDoOrgao | null>(null);
  const recarregarRegras = useCallback(async () => {
    if (!uf) { setRegras(null); return; }
    const r = await api.regras(uf);
    if (vivo.current) setRegras(r.ok ? regrasDoBanco(r.dados) : null);
  }, [api, uf]);
  useEffect(() => { void recarregarRegras(); }, [recarregarRegras]);
  /* o mapa do mês está fechado? (por fazenda; a autoridade do fechamento) — só o aviso; a conta usa o mapa como está */
  useEffect(() => {
    if (!etapa || !daUf.length) return;
    let vale = true;
    void Promise.all(daUf.map(async (fz) => ({ id: fz.id, r: await api.mapaFechado(fz.id, mesDoMapa) }))).then((rs) => {
      if (!vale || !vivo.current) return;
      const fechado: Record<string, boolean> = {};
      for (const { id, r } of rs) if (r.ok) fechado[id] = r.dados;
      setMapaFechado(fechado);
    });
    return () => { vale = false; };
  }, [api, etapa, daUf, mesDoMapa]);

  /* 4. a conta, por fazenda, na data do saldo dela (a da F2, uma só) */
  const porFazenda: DaFazenda[] = useMemo(() => daUf.map((fz): DaFazenda => {
    const d = declaracoes.find((x) => x.fazendaId === fz.id) ?? null;
    const l = lidos[fz.id] ?? { comprovante: null, extrato: null };
    const editados = editadosDoBanco(d?.editados);
    const declarada = d?.status === 'declarada';
    const dataDosNumeros = l.comprovante ? l.comprovante.saldoEm.slice(0, 10) : dataPadrao;
    const iagro = l.comprovante ? bovinosDoComprovante(l.comprovante) : null;
    const noComprovante = iagro ? soma([...iagro.F, ...iagro.M]) : null;
    const noSistema = fatos ? soma(rebanhoNaData(fatos, fz.id, dataDoMapa).map((r) => r.cab)) : fz.temPecuaria ? 1 : 0;
    const base = {
      fazenda: fz, declaracao: d, comprovante: l.comprovante, extrato: l.extrato, editados,
      status: statusDaFazenda({ declarada, bovinosNoComprovante: noComprovante, bovinosNoSistema: noSistema }),
      soLeitura: encerrada || declarada, dataDosNumeros, mesDoMapa,
      mapaAberto: fz.id in mapaFechado ? !mapaFechado[fz.id] : null,
      fluxo: estadoDoFluxo(d?.status ?? null, d?.versao ?? null, fluxoDe(d?.editados)), fluxoInfo: fluxoDe(d?.editados),
      /* Gabriel 28/11: sem a linha "depois de <data do saldo>" — o sistema é o mapa do mês inteiro */
      depois: { lancamentos: 0, cab: 0 },
    };
    /* declarada: os números CONGELADOS (o que foi declarado), nunca a conta de hoje */
    if (declarada) {
      const c = propostaCongelada(d?.proposta);
      return { ...base, proposta: c ? { fazendaId: fz.id, linhas: c.linhas, sistema: c.sistema, recusas: [], avisos: [] } : null,
        casamento: null, explicacoes: [], brucelose: null };
    }
    if (encerrada || !fatos || !etapa || !desde.data) return { ...base, proposta: null, casamento: null, explicacoes: [], brucelose: null };
    const naData = fatosNaData(fatos, dataDoMapa);
    const soEsta = { ...naData, fazendas: naData.fazendas.filter((f) => f.id === fz.id) };
    const conta = soEsta.fazendas.length
      ? propostaDaDeclaracao({ ...entradaDaProposta(soEsta, { [fz.id]: { iagro, extrato: l.extrato } }, { [fz.id]: editados }, etapa.fim, desde.data), evolucaoPorSemestre: regras?.evolucaoPct })
      : null;
    const casamento = l.extrato ? casarEgta(egtasDoExtrato(l.extrato.operacoes), movimentosParaCasar(fatos, fz.id)) : null;
    return {
      ...base,
      proposta: conta?.fazendas.find((p) => p.fazendaId === fz.id) ?? null,
      casamento,
      explicacoes: [...(conta?.explicacoes ?? []).filter((x) => x.fazendaId === fz.id),
        ...(casamento ? explicacoesDeGta(fz.id, casamento.movimentoSemEgta, casamento.egtaSemMovimento) : [])],
      brucelose: etapaBrucelose ? bruceloseDaFazenda(fatos, fz.id, prazoDaEtapa(etapaBrucelose), l.extrato, l.comprovante?.vacinaBrucelose ?? null) : null,
    };
  }), [daUf, declaracoes, lidos, fatos, etapa, etapaBrucelose, desde.data, encerrada, dataPadrao, dataDoMapa, mesDoMapa, mapaFechado, regras]);

  /** As faixas negativas da fazenda com estes editados (a MESMA conta da tela) — o gesto de editar confere antes de gravar. */
  const recusasCom = useCallback((fazendaId: string, editados: EditadosDaFazenda): string[] => {
    const fz = daUf.find((x) => x.id === fazendaId);
    if (!fz || !fatos || !etapa || !desde.data) return [];
    const l = lidos[fz.id] ?? { comprovante: null, extrato: null };
    const iagro = l.comprovante ? bovinosDoComprovante(l.comprovante) : null;
    const naData = fatosNaData(fatos, dataDoMapa);
    const soEsta = { ...naData, fazendas: naData.fazendas.filter((f) => f.id === fz.id) };
    if (!soEsta.fazendas.length) return [];
    const conta = propostaDaDeclaracao({ ...entradaDaProposta(soEsta, { [fz.id]: { iagro, extrato: l.extrato } }, { [fz.id]: editados }, etapa.fim, desde.data), evolucaoPorSemestre: regras?.evolucaoPct });
    return conta.fazendas.find((p) => p.fazendaId === fz.id)?.recusas ?? [];
  }, [daUf, fatos, etapa, desde.data, lidos, dataDoMapa, regras]);

  /* ── os gestos ── */
  const fazer = useCallback(async (chave: string, f: () => Promise<string | null>): Promise<string | null> => {
    if (ocupado) return 'Espere o gesto anterior terminar.';
    setOcupado(chave);
    let frase: string | null;
    try { frase = await f(); } catch (e) { console.error('[declaração ao órgão] gesto', e); frase = 'Não consegui falar com o banco. Tente de novo.'; }
    if (vivo.current) setOcupado(null);
    return frase;
  }, [ocupado]);

  /* BUG 28/11 (BG): re-clicar a etapa ativa zerava os fatos e, com a MESMA etapa, nada os relia — a tabela sumia. A etapa ativa = nada;
     outra etapa = os fatos saem e o efeito relê (a etapa mudou); voltar remonta pelo saldo GUARDADO e pela data, nunca some. */
  const escolherEtapa = useCallback((novoAno: string, novoMes: string) => {
    if (novoAno === ano && novoMes === mes) return;
    setEscolha({ ano: novoAno, mes: novoMes }); setFatos(null);
  }, [ano, mes]);

  /** só o admin: a prévia e depois a gravação (o banco recusa quem não é admin) */
  const gravarRegras = useCallback((campos: Record<string, unknown>) => fazer('regras', async () => {
    if (!uf) return 'Sem UF.';
    const p = await api.gravarRegras(uf, campos, true);
    if (p.ok === false) return p.erro;
    const g = await api.gravarRegras(uf, campos, false);
    if (g.ok === false) return g.erro;
    await recarregarRegras();
    return null;
  }), [fazer, api, uf, recarregarRegras]);

  /** ANEXAR o LAUDO do veterinário (mortes + consumo acima do índice): o PDF na pasta do cliente + a lista em editados.laudos (trilha da RPC). */
  const anexarLaudo = useCallback((fazendaId: string, arquivo: File) => fazer(`laudo:${fazendaId}`, async () => {
    if (!clienteId || !etapa || encerrada) return 'Etapa encerrada: só leitura.';
    const d = declaracoes.find((y) => y.fazendaId === fazendaId);
    if (!d) return 'Solte o Comprovante de Saldo antes de anexar o laudo.';
    const caminho = `${clienteId}/orgao/${etapa.id}/${fazendaId}/laudo_${Date.now()}.pdf`;
    const s = await api.subirPdf(caminho, arquivo);
    if (s.ok === false) return s.erro;
    const g = await api.gravar(fazendaId, etapa.id, { editados: editadosComLaudos(d.editados, [...laudosDe(d.editados), { arquivo: caminho, nome: arquivo.name, em: new Date().toISOString() }]) }, d.versao);
    if (g.ok === false) return g.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, clienteId, etapa, encerrada, declaracoes, api, recarregarDeclaracoes]);

  /** ENCERRAR com a declaração APROVADA (o comprovante desta campanha): grava o DECLARADO no órgão (a próxima etapa parte dele) e diz as
   *  faixas em que ele difere do registrado. O banco recusa faixa negativa (119220). */
  const encerrar = useCallback(async (fazendaId: string, a: DeclaracaoAprovada, arquivo: File): Promise<string | null> => {
    const f = porFazenda.find((x) => x.fazenda.id === fazendaId);
    if (!clienteId || !etapa || !f) return 'Escolha o cliente, a etapa e a fazenda.';
    if (f.declaracao?.status === 'declarada') return 'Esta etapa já está declarada. Nada foi gravado.';
    /* IAGRO-DECLARACAO-REGISTRADA (Chat 30/11 16:52): a declaração JÁ REGISTRADA no órgão (fora do sistema, por terceiro) vale SEM o saldo:
       ela traz o estoque anterior e o atual. Sem a evolução registrada aqui, não há "registrado" a comparar; a referência é a data do registro. */
    const doSistema = f.declaracao !== null && f.fluxo !== 'a_declarar';
    /* IAGRO-ENCERRADA-COMPROVANTE (Chat 01/12 08:00): o comprovante datado depois do prazo é aceito e fica marcado "fora do prazo" */
    const foraDoPrazo = a.data > prazoDaEtapa(etapa);
    const caminho = `${clienteId}/orgao/${etapa.id}/${fazendaId}/declaracao_aprovada.pdf`;
    const s = await api.subirPdf(caminho, arquivo);
    if (s.ok === false) return s.erro;
    let alvo = f.declaracao ? { id: f.declaracao.id, versao: f.declaracao.versao } : null;
    if (!alvo) {
      const g = await api.gravar(fazendaId, etapa.id, { editados: {} }, null);
      if (g.ok === false) return g.erro;
      alvo = g.dados;
    }
    const linha = (k: 0 | 1 | 2 | 3, x: DeclaracaoAprovada['linhas']['F'][number]): LinhaDaProposta => ({
      faixa: k, iagro: x.anterior, nascimentos: k === 0 ? x.nascimentos : null, mortesConsumo: x.mortes + x.consumo, mortes: x.mortes, consumo: x.consumo,
      passa: k < 3 ? x.saida : null, entra: x.entrada, proposto: x.atual,
      sugerido: { nascimentos: k === 0 ? x.nascimentos : null, mortesConsumo: x.mortes + x.consumo, mortes: x.mortes, consumo: x.consumo, passa: k < 3 ? x.saida : null },
    });
    const linhas = { F: FAIXAS_DA_TELA.map((k) => linha(k, a.linhas.F[k])), M: FAIXAS_DA_TELA.map((k) => linha(k, a.linhas.M[k])) };
    const mud = doSistema && f.proposta ? mudancasDoAprovado(f.proposta.linhas, a) : [];
    /* a comparação com o mapa passa a ser contra o DECLARADO (o bloco do mapa soma as faixas declaradas dele) */
    const sistemaContraDeclarado = (sx: 'F' | 'M') => (f.proposta?.sistema[sx] ?? []).map((g) => {
      const proposto = linhas[sx].filter((l) => l.faixa >= g.de && l.faixa <= g.ate).reduce((acc, l) => acc + (l.proposto ?? 0), 0);
      return { ...g, proposto, dif: g.cab - proposto };
    });
    const sistema = { F: sistemaContraDeclarado('F'), M: sistemaContraDeclarado('M') };
    const r = await api.declarar(alvo.id, { referencia: doSistema ? f.dataDosNumeros : a.data, desde: desde.data ?? null, linhas, sistema,
      declarado_no_orgao: { numero: a.numero, data: a.data, registrado: doSistema ? f.proposta?.linhas ?? null : null, ...(doSistema ? {} : { fora_do_sistema: true }), ...(foraDoPrazo ? { fora_do_prazo: true } : {}) } },
      caminho, alvo.versao);
    if (r.ok === false) return r.erro;
    await recarregarDeclaracoes();
    if (!doSistema) {
      const orgao = [...linhas.F, ...linhas.M].reduce((acc, l) => acc + (l.proposto ?? 0), 0);
      const dif = [...sistema.F, ...sistema.M].reduce((acc, g) => acc + g.dif, 0);
      const data = `${a.data.slice(8, 10)}/${a.data.slice(5, 7)}/${a.data.slice(0, 4)}`;
      return `Declaração já registrada no órgão reconhecida (nº ${a.numero}, ${data}, fora do sistema${foraDoPrazo ? ', fora do prazo' : ''}): vale o declarado, ${orgao.toLocaleString('pt-BR')} cab.`
        + (sistema.F.length + sistema.M.length ? ` Sistema ${dif === 0 ? 'igual' : `${dif > 0 ? '+' : '−'}${Math.abs(dif).toLocaleString('pt-BR')} cab.`}: veja a Dif. por faixa.` : '');
    }
    /* curta (a linha da frase não corta): o detalhe por faixa fica gravado com a declaração (declarado_no_orgao.registrado) */
    const declaradaNo = foraDoPrazo ? 'Declarada fora do prazo' : 'Declarada';
    return mud.length
      ? `${declaradaNo} (nº ${a.numero}): o órgão difere do registrado em ${mud.length} ${mud.length === 1 ? 'faixa' : 'faixas'} — vale o declarado.`
      : `${declaradaNo} (nº ${a.numero}): igual ao registrado.`;
  }, [porFazenda, clienteId, etapa, desde.data, api, recarregarDeclaracoes]);

  /** REGISTRAR a evolução: grava esta versão (a trilha da RPC guarda autor e hora) — a tela abre o PDF em seguida. */
  const registrar = useCallback((fazendaId: string) => fazer(`reg:${fazendaId}`, async () => {
    const f = porFazenda.find((x) => x.fazenda.id === fazendaId);
    if (!etapa || encerrada || !f?.declaracao || !f.proposta) return 'Solte o Comprovante de Saldo antes de registrar.';
    if (f.proposta.recusas.length) return `${f.proposta.recusas[0]} Corrija antes de registrar.`;
    const d = f.declaracao;
    const g = await api.gravar(fazendaId, etapa.id, { editados: editadosComFluxo(d.editados, { registrada: { em: new Date().toISOString(), versao: d.versao + 1 } }) }, d.versao);
    if (g.ok === false) return g.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, porFazenda, etapa, encerrada, api, recarregarDeclaracoes]);

  /** ENVIAR: só registra para quem e quando (o envio é manual: o e-mail/WhatsApp com o PDF). */
  const enviar = useCallback((fazendaId: string, destino: DestinoDoEnvio) => fazer(`env:${fazendaId}`, async () => {
    const f = porFazenda.find((x) => x.fazenda.id === fazendaId);
    if (!etapa || encerrada || !f?.declaracao || f.fluxo !== 'registrada' && f.fluxo !== 'enviada') return 'Registre a evolução antes de enviar.';
    const d = f.declaracao;
    const fl = fluxoDe(d.editados);
    const g = await api.gravar(fazendaId, etapa.id, { editados: editadosComFluxo(d.editados, {
      registrada: fl.registrada ? { ...fl.registrada, versao: d.versao + 1 } : undefined, enviada: { em: new Date().toISOString(), destino } }) }, d.versao);
    if (g.ok === false) return g.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, porFazenda, etapa, encerrada, api, recarregarDeclaracoes]);

  /** CONTADOR-CONTATOS-01 (D3, caminho manual): o PDF vai com AS FAZENDAS juntas — "Marcar como enviada" marca toda fazenda REGISTRADA
   *  (ou já enviada: reenvio) com para quem e quando. Nenhuma registrada = a frase (registre antes). */
  const marcarEnviada = useCallback((para: { nome: string | null; email: string }[]) => fazer('env:todas', async () => {
    if (!etapa || encerrada) return 'Etapa encerrada: só leitura.';
    if (!para.length) return 'Escolha para quem foi.';
    const alvos = porFazenda.filter((f) => f.declaracao && (f.fluxo === 'registrada' || f.fluxo === 'enviada'));
    if (!alvos.length) return 'Registre a evolução antes de marcar como enviada.';
    const em = new Date().toISOString();
    for (const f of alvos) {
      const d = f.declaracao;
      if (!d) continue;
      const fl = fluxoDe(d.editados);
      const g = await api.gravar(f.fazenda.id, etapa.id, { editados: editadosComFluxo(d.editados, {
        registrada: fl.registrada ? { ...fl.registrada, versao: d.versao + 1 } : undefined, enviada: { em, destino: 'contador', para, via: 'manual' } }) }, d.versao);
      if (g.ok === false) { await recarregarDeclaracoes(); return `${f.fazenda.nome}: ${g.erro}`; }
    }
    await recarregarDeclaracoes();
    return null;
  }), [fazer, porFazenda, etapa, encerrada, api, recarregarDeclaracoes]);

  /** Soltar o PDF do órgão numa fazenda: lê (comprovante OU extrato), sobe e grava as linhas. Não reconheceu = nada grava. */
  const soltarPdf = useCallback((fazendaId: string, arquivo: File) => fazer(`pdf:${fazendaId}`, async () => {
    if (!clienteId || !etapa) return 'Escolha o cliente e a etapa.';
    const linhas = await lerPdf(arquivo);
    const aprovada = lerDeclaracaoAprovada(linhas);
    if (aprovada.ok && ehDaEtapa(aprovada.aprovada, etapa.fim)) return encerrar(fazendaId, aprovada.aprovada, arquivo);
    /* IAGRO-ENCERRADA-COMPROVANTE (Chat 01/12 08:00): a etapa encerrada não DECLARA pelo sistema, mas REGISTRA o que já aconteceu no
       órgão — só o comprovante da declaração desta campanha entra (acima); saldo, extrato e comprovante anterior, não. */
    if (encerrada) return 'Etapa encerrada: aqui só entra o comprovante da declaração feita no órgão nesta campanha. Nada foi gravado.';
    const daDeclaracao = lerComprovanteDaDeclaracao(linhas);
    if (daDeclaracao) {
      /* o Comprovante da Declaração Semestral: serve à DATA da última declaração (guardada com a fonte; o arquivo vai junto) */
      const caminhoD = `${clienteId}/orgao/${etapa.id}/${fazendaId}/declaracao_anterior.pdf`;
      const sd = await api.subirPdf(caminhoD, arquivo);
      if (sd.ok === false) return sd.erro;
      const dd = declaracoes.find((y) => y.fazendaId === fazendaId);
      const gd = await api.gravar(fazendaId, etapa.id,
        { editados: editadosComUltima(dd?.editados, { data: daDeclaracao.data, fonte: `Comprovante da Declaração nº ${daDeclaracao.numero}`,
          arquivo: caminhoD, lidoEm: new Date().toISOString() }) }, dd?.versao ?? null);
      if (gd.ok === false) return gd.erro;
      await recarregarDeclaracoes();
      return null;
    }
    const c = lerComprovanteIagro(linhas); const x = c.ok === true ? null : lerExtratoIagro(linhas);
    const tipo = c.ok === true ? 'saldo' : x && x.ok === true ? 'extrato' : null;
    if (!tipo) {
      return c.ok === false && c.motivo === 'nao_fecha' ? c.frase : x && x.ok === false && x.motivo === 'nao_fecha' ? x.frase
        : 'Não é um Comprovante de Saldo, um Extrato nem um Comprovante da Declaração da IAGRO que eu conheça. Nada foi gravado.';
    }
    const caminho = `${clienteId}/orgao/${etapa.id}/${fazendaId}/${tipo}.pdf`;
    const s = await api.subirPdf(caminho, arquivo);
    if (s.ok === false) return s.erro;
    const d = declaracoes.find((y) => y.fazendaId === fazendaId);
    const g = await api.gravar(fazendaId, etapa.id, { [tipo]: { linhas, lido_em: new Date().toISOString() }, [`${tipo}_arquivo`]: caminho }, d?.versao ?? null);
    if (g.ok === false) return g.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, clienteId, etapa, encerrada, lerPdf, api, declaracoes, recarregarDeclaracoes, encerrar]);

  /** Uma célula editada (null = volta ao sugerido, o ↺). */
  const editar = useCallback((fazendaId: string, celula: CelulaEditavel, valor: number | null) => fazer(`ed:${fazendaId}`, async () => {
    if (!etapa || encerrada) return null;
    const d = declaracoes.find((y) => y.fazendaId === fazendaId);
    const ed = comEditado(editadosDoBanco(d?.editados), celula, valor);
    /* NENHUMA FAIXA FICA NEGATIVA (Gabriel 28/11): a edição que cria uma faixa negativa é recusada na hora (a que conserta passa) */
    const nova = recusasCom(fazendaId, ed);
    const antes = recusasCom(fazendaId, editadosDoBanco(d?.editados));
    const piora = nova.find((x) => !antes.includes(x));
    if (piora) return `${piora} Nada foi gravado.`;
    const novo = comMetaDe(ed, d?.editados);
    const g = await api.gravar(fazendaId, etapa.id, { editados: novo }, d?.versao ?? null);
    if (g.ok === false) return g.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, etapa, encerrada, declaracoes, api, recarregarDeclaracoes, recusasCom]);

  /** A data da última declaração, digitada (null = tirar a informada). Grava na declaração da fazenda (cria o rascunho se não há), com trilha. */
  const informarUltima = useCallback((fazendaId: string, data: string | null) => fazer(`ult:${fazendaId}`, async () => {
    if (!etapa || encerrada) return 'Etapa encerrada: só leitura.';
    if (data !== null && (data < '2000-01-01' || data > hoje)) return 'Data da última declaração fora do possível.';
    const d = declaracoes.find((y) => y.fazendaId === fazendaId);
    const g = await api.gravar(fazendaId, etapa.id, { editados: editadosComUltima(d?.editados, data ? { data, fonte: 'digitada' } : null) }, d?.versao ?? null);
    if (g.ok === false) return g.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, etapa, encerrada, hoje, declaracoes, api, recarregarDeclaracoes]);

  /** Marcar como declarado (D4: discreto, depois do relatório): congela a conta e guarda o comprovante da declaração, se vier. */
  const declarar = useCallback((fazendaId: string, comprovante: File | null) => fazer(`decl:${fazendaId}`, async () => {
    const f = porFazenda.find((x) => x.fazenda.id === fazendaId);
    if (!clienteId || !f?.declaracao || !f.proposta || !f.comprovante || !etapa || !desde.data) return 'Leia o comprovante do órgão antes de marcar.';
    if (f.proposta.recusas.length) return 'Há faixa negativa: corrija antes de marcar.';
    let caminho: string | null = null;
    if (comprovante) {
      caminho = `${clienteId}/orgao/${etapa.id}/${fazendaId}/comprovante.pdf`;
      const s = await api.subirPdf(caminho, comprovante);
      if (s.ok === false) return s.erro;
    }
    const r = await api.declarar(f.declaracao.id, { referencia: f.dataDosNumeros, desde: desde.data, linhas: f.proposta.linhas, sistema: f.proposta.sistema },
      caminho, f.declaracao.versao);
    if (r.ok === false) return r.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, porFazenda, clienteId, etapa, desde.data, api, recarregarDeclaracoes]);

  const desfazer = useCallback((fazendaId: string, motivo: string) => fazer(`desf:${fazendaId}`, async () => {
    const d = declaracoes.find((y) => y.fazendaId === fazendaId);
    if (!d) return null;
    if (!motivo.trim()) return 'Escreva o motivo para desfazer.';
    const r = await api.desfazer(d.id, motivo.trim());
    if (r.ok === false) return r.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, declaracoes, api, recarregarDeclaracoes]);

  /** O nº das eGTAs casadas: `simular` = a prévia (nada grava). */
  const gravarEgtas = useCallback((fazendaId: string, simular: boolean) => fazer(`egta:${fazendaId}`, async () => {
    const f = porFazenda.find((x) => x.fazenda.id === fazendaId);
    if (!clienteId || !f?.casamento || !f.extrato) return 'Leia o extrato do órgão antes.';
    const egtas = egtasDoExtrato(f.extrato.operacoes);
    const itens = f.casamento.casados.flatMap((c) => c.documentos.flatMap((doc) => {
      const g = egtas.find((e) => e.documento === doc);
      return g ? [{ numero: doc, data: g.data, sentido: g.sentido, cab: g.cab, lancamento_id: c.movimentoId }] : [];
    }));
    if (!itens.length) return 'Nenhuma eGTA casada para gravar.';
    const r = await api.egtas(clienteId, itens, simular);
    if (r.ok === false) return r.erro;
    const t = `${r.dados.grava} nº(s) ${simular ? 'a gravar' : 'gravado(s)'} · ${r.dados.jaEstava} já estava(m)${r.dados.recusa.length ? ` · ${r.dados.recusa.length} recusado(s): ${r.dados.recusa[0]}` : ''}`;
    if (!simular) await recarregarFatos();
    return t;
  }), [fazer, porFazenda, clienteId, api, recarregarFatos]);

  /** Abre o comprovante guardado (o da declaração; sem ele, o saldo do órgão lido). */
  const abrirComprovante = useCallback(async (fazendaId: string): Promise<string | null> => {
    const d = declaracoes.find((y) => y.fazendaId === fazendaId);
    const caminho = d?.comprovanteArquivo ?? d?.saldoArquivo ?? null;
    if (!caminho) return 'Nenhum comprovante guardado nesta etapa.';
    const r = await api.urlDoArquivo(caminho);
    if (r.ok === false) return r.erro;
    window.open(r.dados, '_blank', 'noopener');
    return null;
  }, [declaracoes, api]);

  /** Os bytes de um PDF guardado (para o Ver e o Baixar); null = não consegui. */
  const bytesDoPdf = useCallback(async (caminho: string): Promise<ArrayBuffer | null> => {
    const r = await api.urlDoArquivo(caminho);
    if (r.ok === false) return null;
    try { const res = await fetch(r.dados); return res.ok ? await res.arrayBuffer() : null; } catch (e) { console.error('[declaração ao órgão] pdf', e); return null; }
  }, [api]);
  /** Tirar um PDF da declaração (com trilha); o arquivo fica no bucket. */
  const desfazerPdf = useCallback((fazendaId: string, qual: 'saldo' | 'extrato' | 'declaracao_anterior' | 'laudo', caminho?: string) => fazer(`despdf:${fazendaId}`, async () => {
    if (!etapa || encerrada) return 'Etapa encerrada: só leitura.';
    const d = declaracoes.find((y) => y.fazendaId === fazendaId);
    if (!d) return 'Nada guardado nesta fazenda.';
    const g = await api.gravar(fazendaId, etapa.id, camposParaDesfazer(qual, d.editados, caminho), d.versao);
    if (g.ok === false) return g.erro;
    await recarregarDeclaracoes();
    return null;
  }), [fazer, etapa, encerrada, declaracoes, api, recarregarDeclaracoes]);

  return {
    carregando: !fazendas, erro, uf, etapa, etapaBrucelose, encerrada, desde, porFazenda, foraDaUf, ocupado,
    anos: anosDasEtapas(daUfEtapas), meses: mesesDasEtapas(daUfEtapas), ano, mes, escolherEtapa,
    soltarPdf, editar, informarUltima, bytesDoPdf, desfazerPdf, anexarLaudo, declarar, registrar, enviar, marcarEnviada, regras, gravarRegras, desfazer, gravarEgtas, abrirComprovante,
  };
}
