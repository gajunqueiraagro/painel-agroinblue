/**
 * PATR-01 · PR B — O MODAL DO BEM (gabarito: mock v4 — abrir o trator, a terra e a "Reforma de pastagem — 6 pastos").
 *
 * ⚠ TAMANHO FIXO (1000 × 540, ou a janela − 16 px), O MODAL NÃO ROLA: só a tabela de dentro de cada aba rola. Trocar de aba não muda
 * tamanho nem posição de nada — as SEIS abas ficam sempre no mesmo lugar; a que não vale para a categoria fica APAGADA com o motivo
 * (`abasDoBem`): Pastos só para pastagem, Depreciação apagada para a terra, Valor de mercado apagado para a pastagem.
 * ⚠ A FAIXA DE RESUMO É DA LISTA (`fn_patrimonio_lista`): situação · aquisição · depreciação acumulada · contábil · mercado.
 * ⚠ SALVAR = PRÉVIA ANTES (`p_simular`). Bem que já depreciou: mudar a situação ou o mês do "em uso" é CORREÇÃO — a prévia mostra a
 * acumulada antes × depois e pede o motivo (ajuste 3.5 do Chat); a trilha é do banco. Validação e recusa ficam no RODAPÉ (nunca em
 * toast, UX-TOAST-01); o campo pendente fica vermelho. Bem novo: Dados e Lançamentos (o valor sem lançamento — a terra — entra já na
 * criação e grava no mesmo Salvar); depois do primeiro Salvar o modal segue aberto no bem.
 * ⚠ B2 (116080): o CÓDIGO do bem ("MAQ-001") vem no título e no campo só leitura (no novo, "gerado ao salvar"); a identificação é em
 * campos separados — Nº próprio, Chassi, Nº de série; Placa e Renavam só em Veículos (ou quando já têm valor), com o LUGAR RESERVADO
 * nas outras categorias (o modal não muda de altura). O campo antigo aparece como "Identificação antiga", só leitura, quando o bem
 * gravado o tem e nenhum dos novos (`mostraIdentificacaoAntiga`); o Salvar NÃO o manda (`payloadDoBem`).
 * ⚠ SALVAR-TRAVA (PATR-01c): ligar/desligar lançamentos, gravar os pastos e mudar/corrigir a vida útil SOBEM a versão do bem. O modal
 * ADOTA a versão nova depois de cada escrita DELE (`adotarVersao`: relê a versão e adota só se subiu exatamente uma — `versaoAdotada`;
 * mudar/corrigir já devolvem a versão). Sem isso o Salvar seguinte mandava a versão velha e o banco recusava. O botão solta assim que
 * a gravação volta: a releitura das listas (`reler`) corre por fora, sem segurar o "Salvando…".
 */
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Segmentado } from '@/components/ui/segmentado';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { DatePicker } from '@/components/ui/date-picker';
import { CampoNumeroComConta } from '@/components/ui/campo-numero-com-conta';
import { FazendaSelect } from '@/components/shared/FazendaSelect';
import { BlocoFormulario, Rotulo, GRADE_FORMULARIO } from '@/components/ui/bloco-formulario';
import { TextoReservado } from '@/components/ui/regua-tabela';
import { useFazenda } from '@/contexts/FazendaContext';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { cn } from '@/lib/utils';
import {
  useCadastroDoBem, useCategoriasPatrimonio, useLancamentosDoBem, usePastosDoBem, useAvaliacoesDoBem, useDocumentosDoBem,
  usePatrimonioApi, useRelerPatrimonio, useDocumentosDosLancamentosDoBem, useSegurosDoBem,
} from '@/hooks/usePatrimonio';
import {
  abasDoBem, brl, dataBR, jaDeprecia, mesBR, mostraIdentificacaoAntiga, mostraPlacaRenavam, ROTULO_SITUACAO, versaoAdotada, type AbaBem, type BemDaLista, type CategoriaBem,
} from '@/lib/patrimonio/patrimonio';
import type { FormBem, PastoLigado } from '@/lib/patrimonio/patrimonioApi';
import { avisoDoCampo, chassiLimpo, pendenciaDoVeiculo, placaLimpa, placaOficial, renavamLimpo } from '@/lib/patrimonio/veiculo';
import { AbaLancamentos } from './AbaLancamentos';
import { AbaPastos } from './AbaPastos';
import { AbaDepreciacao } from './AbaDepreciacao';
import { AbaMercado } from './AbaMercado';
import { AbaDocumentos } from './AbaDocumentos';

const formNovo = (clienteId: string): FormBem => ({
  id: null, versao: null, cliente_id: clienteId, fazenda_id: '', categoria_id: '', codigo: null, descricao: '', marca: '', modelo: '', ano_fabricacao: null,
  identificacao: '', observacao: '', numero_proprio: '', placa: '', chassi: '', numero_serie: '', renavam: '', situacao: 'em_formacao', em_uso_desde: '', atividade: 'pecuaria', financiamento_id: null,
  origem_valor: 'lancamentos', valor_sem_lancamento: null, estimativa_rs_ha: null, estimativa_area_ha: null, area_ha: null,
  matricula: '', nirf: '', seguradora: '', apolice: '', seguro_vence_em: '', vida_util_meses: null, residual_pct: null,
});

/* PATR-BEM-MODAL-02 (5) — a RÉGUA DO CPR no modal do bem (Chat 11:56): texto 10 · rótulo 9 · campo 24 · abas ≤ 28 · botões 24 */
const CAMPO = 'h-6 text-[10px]';
const ROT = 'text-[9px] leading-[12px]';

type Campo = 'categoria' | 'fazenda' | 'descricao' | 'em_uso_desde' | 'motivo' | 'area_ha' | 'valor';

/** O que falta antes de ir ao banco (o banco recusa de novo, com a mesma frase). */
export function pendenciasDoBem(f: FormBem, categoria: CategoriaBem | null): Partial<Record<Campo, string>> {
  const p: Partial<Record<Campo, string>> = {};
  if (!f.categoria_id || !categoria) p.categoria = 'Escolha a categoria do bem.';
  if (!f.fazenda_id) p.fazenda = 'Escolha a fazenda do bem.';
  if (!f.descricao.trim()) p.descricao = 'Informe a descrição do bem.';
  if (f.situacao === 'em_uso' && !f.em_uso_desde) p.em_uso_desde = 'Informe desde quando o bem está em uso.';
  if (f.em_uso_desde && f.em_uso_desde > hojeLocal()) p.em_uso_desde = 'A data de "em uso desde" não pode ser no futuro.';
  if (f.origem_valor === 'sem_lancamento' && !((f.valor_sem_lancamento ?? 0) > 0)) p.valor = 'Informe o valor sem lançamento (aba Lançamentos).';
  if (f.origem_valor === 'estimativa' && !((f.estimativa_rs_ha ?? 0) > 0 && (f.estimativa_area_ha ?? 0) > 0)) p.valor = 'Informe o R$/ha e a área da estimativa (aba Lançamentos).';
  return p;
}

export function BemDialog({ bemId, clienteId, posicao, linha, aoFechar, aoCriar, aoAbrirSeguros }: {
  bemId: string | null; clienteId: string; posicao: string; linha: BemDaLista | null; aoFechar: () => void; aoCriar: (id: string) => void;
  /** abre Parcelamentos › Seguros (o dono do seguro); ausente = o bloco só mostra */
  aoAbrirSeguros?: () => void;
}) {
  const api = usePatrimonioApi();
  const reler = useRelerPatrimonio();
  const { fazendas } = useFazenda();
  const { data: categorias = [] } = useCategoriasPatrimonio();
  const { data: cadastro } = useCadastroDoBem(bemId);
  const { data: lancamentos = [] } = useLancamentosDoBem(bemId, clienteId);
  const { data: pastosGravados } = usePastosDoBem(bemId);
  const { data: avaliacoes = [] } = useAvaliacoesDoBem(bemId);
  const { data: documentos = [] } = useDocumentosDoBem(bemId);
  const segurosDoBem = useSegurosDoBem(bemId);
  /* PATR-BEM-MODAL-02 (4): a NF/boleto dos lançamentos ligados, lidos do lançamento (dono único) */
  const { data: docsDoLancamento = [] } = useDocumentosDosLancamentosDoBem(clienteId, lancamentos.filter(l => l.estado !== 'a_conferir').map(l => l.lancamento_id));

  const [form, setForm] = useState<FormBem>(() => formNovo(clienteId));
  const [carregado, setCarregado] = useState(bemId == null);
  const [aba, setAba] = useState<AbaBem>('dados');
  const [pastos, setPastos] = useState<PastoLigado[] | null>(null);
  const [motivo, setMotivo] = useState('');
  const [pedeMotivo, setPedeMotivo] = useState<string | null>(null);
  const [erros, setErros] = useState<Partial<Record<Campo, string>>>({});
  const [rodape, setRodape] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  /* PATR-DEPREC-INICIO-01 (Gabriel 15:07): corrigir o "em uso desde" (ou a situação) de um bem que JÁ deprecia = correção de cadastro — a
     PRÉVIA roda sozinha (o antes × depois aparece ao lado do campo, com o motivo numa linha), e o Salvar grava e recalcula a série toda */
  const [previaCorrecao, setPreviaCorrecao] = useState<{ antes: number; depois: number } | 'lendo' | null>(null);

  /* o cadastro gravado chega uma vez por bem; depois o formulário é do operador */
  useEffect(() => {
    if (bemId && cadastro && (!carregado || form.id !== cadastro.id)) { setForm(cadastro); setCarregado(true); }
  }, [bemId, cadastro, carregado, form.id]);
  useEffect(() => { if (pastosGravados && pastos == null) setPastos(pastosGravados); }, [pastosGravados, pastos]);

  const categoria = useMemo(() => categorias.find(c => c.id === form.categoria_id) ?? null, [categorias, form.categoria_id]);
  const salvo = form.id != null;
  const abas = abasDoBem(categoria, salvo);
  const hoje = hojeLocal();
  const deprecia = !!linha && jaDeprecia({ deprecia: linha.deprecia, situacao: linha.situacao, em_uso_desde: linha.em_uso_desde }, hoje);
  const tipoDaLinha: 'terra' | 'pastagem' | 'bem' = categoria?.base_mercado === 'terra' ? 'terra' : categoria?.tem_pastos ? 'pastagem' : 'bem';
  const fazendaCodigo = fazendas.find(f => f.id === form.fazenda_id)?.codigo ?? null;
  const placaRenavam = mostraPlacaRenavam(categoria?.codigo, form.placa, form.renavam);
  const antiga = mostraIdentificacaoAntiga(cadastro && cadastro.id === form.id ? cadastro : null);
  const pastosDirty = pastos != null && pastosGravados != null && JSON.stringify(pastos) !== JSON.stringify(pastosGravados);

  const set = <K extends keyof FormBem>(k: K, v: FormBem[K]) => {
    setForm(f => ({ ...f, [k]: v })); setRodape(null);
    const doValor = k === 'origem_valor' || k === 'valor_sem_lancamento' || k === 'estimativa_rs_ha' || k === 'estimativa_area_ha';
    setErros(e => ({ ...e, [k]: undefined, ...(doValor ? { valor: undefined } : {}) }));
  };
  const escolherCategoria = (id: string) => {
    const c = categorias.find(x => x.id === id) ?? null;
    setForm(f => ({
      ...f, categoria_id: id,
      /* bem que ainda não depreciou nasce com a vida/residual da categoria (sugestão, editável na aba Depreciação) */
      ...(deprecia ? {} : { vida_util_meses: c?.vida_util_anos ? Math.round(c.vida_util_anos * 12) : null, residual_pct: c ? c.residual_pct : null }),
    }));
    setErros(e => ({ ...e, categoria: undefined })); setRodape(null);
  };


  /** depois de uma escrita do próprio modal que sobe a versão sem devolvê-la: `antes` = a versão com que ela foi feita */
  const adotarVersao = async (antes: number | null) => {
    const id = form.id;
    if (!id) return;
    const nova = versaoAdotada(antes, await api.versaoDoBem(id));
    if (nova != null) setForm(f => (f.id === id && f.versao === antes ? { ...f, versao: nova } : f));
  };

  const salvar = async () => {
    const pend = pendenciasDoBem(form, categoria);
    if (pastos?.some(p => !(p.area_ha > 0))) pend.area_ha = 'Informe a área de cada pasto marcado (aba Pastos).';
    if (Object.keys(pend).length) { setErros(pend); setRodape(Object.values(pend)[0] ?? null); return; }
    setSalvando(true); setRodape(null);
    try {
      const m = motivo.trim() || null;
      const previa = await api.salvarBem(form, true, m);
      if (!previa.ok) { setRodape(previa.erro); return; }
      const corr = previa.dados.correcao;
      if (corr && typeof corr === 'object' && !Array.isArray(corr)) {
        const antes = Number(Reflect.get(corr, 'acumulada_antes') ?? 0); const depois = Number(Reflect.get(corr, 'acumulada_depois') ?? 0);
        const frase = `Correção: a depreciação acumulada até hoje passa de ${brl(antes)} para ${brl(depois)}.`;
        if (!m) { setPedeMotivo(frase); setErros({ motivo: 'Informe o motivo da correção.' }); setRodape(`${frase} Informe o motivo e salve de novo.`); return; }
      }
      const r = await api.salvarBem(form, false, m);
      if (!r.ok) { setRodape(r.erro); return; }
      const id = typeof r.dados.id === 'string' ? r.dados.id : form.id;
      let versao = typeof r.dados.versao === 'number' ? r.dados.versao : form.versao;
      if (id && pastosDirty && categoria?.tem_pastos && pastos) {
        const p = await api.salvarPastos(id, pastos, false);
        if (!p.ok) { setRodape(p.erro); setForm(f => ({ ...f, id, versao })); void reler(); return; }
        versao = versaoAdotada(versao, await api.versaoDoBem(id)) ?? versao;
      }
      const codigo = typeof r.dados.codigo === 'string' ? r.dados.codigo : form.codigo;
      setForm(f => ({ ...f, id, versao, codigo }));
      setMotivo(''); setPedeMotivo(null); setErros({});
      toast.success(form.id ? 'Bem salvo.' : 'Bem criado. Agora dá para ligar lançamentos, pastos e documentos.');
      void reler();
      if (!form.id && id) aoCriar(id);
    } finally { setSalvando(false); }
  };

  /* Chat 14:08: o bem que deprecia e não tem compra ligada (nenhum lançamento, valor 0, nem "valor sem lançamento") mostra a PENDÊNCIA no próprio bem */
  /* Chat 14:50: veículo (ou máquina emplacada) sem placa/RENAVAM = pendência âmbar (não trava o Salvar) */
  const pendenciaVeiculo = salvo ? pendenciaDoVeiculo({ categoriaCodigo: categoria?.codigo, placa: form.placa, renavam: form.renavam }) : null;
  const correcaoDoUso = salvo && deprecia && !!cadastro && cadastro.id === form.id
    && (form.em_uso_desde !== cadastro.em_uso_desde || form.situacao !== cadastro.situacao);
  /* a sugestão do "em uso desde": a data da 1ª compra ligada (a aquisição) — só sugere, com "confira" */
  const dataDaCompra = lancamentos.filter(l => l.estado === 'soma' && l.data).map(l => l.data ?? '').sort()[0] ?? null;
  const sugereEmUso = !!dataDaCompra && form.situacao === 'em_uso' && dataDaCompra.slice(0, 7) !== (form.em_uso_desde || '').slice(0, 7) ? dataDaCompra : null;
  const semValorDeAquisicao = !!linha && form.origem_valor === 'lancamentos' && lancamentos.length === 0 && !(linha.aquisicao > 0);
  useEffect(() => {
    if (!correcaoDoUso) { setPreviaCorrecao(null); return; }
    let vivo = true;
    setPreviaCorrecao('lendo');
    const t = setTimeout(() => {
      void api.salvarBem(form, true, null).then(r => {
        if (!vivo) return;
        const c = r.ok ? r.dados.correcao : null;
        setPreviaCorrecao(c && typeof c === 'object' && !Array.isArray(c)
          ? { antes: Number(Reflect.get(c, 'acumulada_antes') ?? 0), depois: Number(Reflect.get(c, 'acumulada_depois') ?? 0) } : null);
      });
    }, 400);
    return () => { vivo = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a prévia depende só do que muda o início (data e situação)
  }, [correcaoDoUso, form.em_uso_desde, form.situacao]);
  const titulo = form.id ? [form.codigo, form.descricao || 'Bem'].filter(Boolean).join(' · ') : 'Novo bem';
  const resumo: Array<{ rotulo: string; valor: string; cor?: string }> = [
    { rotulo: 'situação', valor: linha ? ROTULO_SITUACAO[linha.situacao] : ROTULO_SITUACAO[form.situacao] },
    { rotulo: 'valor de aquisição', valor: linha ? (semValorDeAquisicao ? 'sem valor · ligar a compra' : brl(linha.aquisicao)) : '—', cor: semValorDeAquisicao ? 'text-[#b45309]' : undefined },
    { rotulo: 'depreciação acumulada', valor: !linha ? '—' : !linha.deprecia ? 'não deprecia' : linha.situacao === 'em_formacao' ? 'começa no uso' : brl(linha.depreciacao_acumulada) },
    { rotulo: 'valor contábil', valor: linha ? brl(linha.valor_contabil) : '—' },
    { rotulo: 'valor de mercado', valor: linha?.mercado_valor != null ? brl(linha.mercado_valor) : '—', cor: linha?.mercado_valor != null ? 'text-emerald-800' : undefined },
  ];
  const contagem: Partial<Record<AbaBem, number>> = {
    lancamentos: lancamentos.length, pastos: pastos?.length ?? 0, mercado: avaliacoes.length, documentos: documentos.length + docsDoLancamento.length,
  };

  return (
    <Dialog open onOpenChange={v => { if (!v) aoFechar(); }}>
      <DialogContent className="flex h-[min(540px,calc(100vh-16px))] w-[min(1000px,calc(100vw-16px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button]:text-primary-foreground [&>button]:top-2.5 [&_[data-titulo-do-bloco]_h3]:text-[10px] [&_[data-testid=bem-area-documentos]]:text-[10px]"
        data-testid="bem-dialog">
        <div className="flex h-[34px] shrink-0 items-center bg-primary px-3 pr-10 text-primary-foreground">
          <DialogTitle className="min-w-0 truncate text-[14px] font-semibold" title={titulo}>{titulo}</DialogTitle>
          <DialogDescription className="sr-only">Cadastro do bem do patrimônio</DialogDescription>
        </div>

        {/* A FAIXA DE RESUMO — fixa, cinco lugares */}
        <div className="grid h-[36px] shrink-0 grid-cols-5 border-b bg-card" data-testid="bem-resumo">
          {resumo.map(r => (
            <div key={r.rotulo} className={cn('min-w-0 border-r px-3 py-1 last:border-r-0', r.rotulo === 'valor de aquisição' && semValorDeAquisicao && 'cursor-pointer hover:bg-[#fdf6ec]')}
              onClick={r.rotulo === 'valor de aquisição' && semValorDeAquisicao ? () => setAba('lancamentos') : undefined} data-testid={`bem-resumo-${r.rotulo}`}
              title={r.rotulo === 'valor de aquisição' && semValorDeAquisicao ? 'Este bem não tem a compra ligada: ligue o lançamento da compra (aba Lançamentos) ou informe o valor sem lançamento.' : undefined}>
              <div className="text-[9px] leading-none text-muted-foreground">{r.rotulo}</div>
              <div className={cn('mt-1 whitespace-nowrap text-[10px] font-semibold leading-none tabular-nums', r.cor)}>{r.valor}</div>
            </div>
          ))}
        </div>

        {/* AS SEIS ABAS — sempre no mesmo lugar; a apagada diz por quê */}
        <div className="flex h-[32px] shrink-0 items-center border-b bg-card px-3">
          <Segmentado altura={22} valor={aba} onEscolher={setAba} opcoes={abas.map(a => ({
            valor: a.aba, desabilitada: a.apagada, title: a.motivo,
            rotulo: contagem[a.aba] != null
              ? <span>{a.rotulo} <TextoReservado texto={a.apagada ? '' : String(contagem[a.aba])} reserva="999" className="ml-0.5 text-[9.5px] opacity-80" /></span>
              : a.rotulo,
          }))} />
        </div>

        {/* o miolo de cada aba troca de propósito (outros blocos): `data-desloca-livre`, como no ContaBancariaModal; título, resumo, abas e rodapé ficam medidos */}
        <div className="flex min-h-0 flex-1 flex-col bg-muted p-2" data-testid={`bem-aba-${aba}`} data-desloca-livre="">
          {aba === 'dados' && (
            /* Chat 14:50: Identificação MAIS LARGA (descrição inteira), Uso mais estreita; o Seguro numa faixa embaixo, uma linha por apólice */
            <div className="flex min-h-0 flex-1 flex-col gap-1.5">
            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-1.5">
              <BlocoFormulario titulo="Identificação" className="min-h-0">
                {/* PATR-BEM-MODAL-02 (1): Código e Nº próprio sobem para a linha da Categoria/Fazenda, e a DESCRIÇÃO fica com a linha INTEIRA (nada cortado) */}
                <div className={cn(GRADE_FORMULARIO, 'grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)_76px]')}>
                  <div>
                    <Rotulo className={ROT} texto="Código" />
                    <Input value={form.codigo ?? ''} readOnly tabIndex={-1} placeholder="ao salvar" title={form.codigo ?? 'o código é gerado ao salvar'}
                      className={cn(CAMPO, 'bg-muted/60 px-1.5 font-semibold tabular-nums placeholder:font-normal placeholder:text-[9px]')} data-testid="bem-codigo" />
                  </div>
                  <div>
                    <Rotulo className={ROT} texto="Categoria" obrig />
                    <SearchableSelect value={form.categoria_id} onValueChange={escolherCategoria} semTodos allLabel="escolha a categoria" allValue=""
                      options={categorias.map(c => ({ value: c.id, label: c.nome }))} triggerClassName={cn(CAMPO, erros.categoria && 'border-destructive')} />
                  </div>
                  <div>
                    <Rotulo className={ROT} texto="Fazenda" obrig />
                    <FazendaSelect value={form.fazenda_id} onChange={v => set('fazenda_id', v)} fazendas={fazendas} forcaAdministrativo={false}
                      triggerClassName={cn(CAMPO, erros.fazenda && 'border-destructive')} hideAviso />
                  </div>
                  <div><Rotulo className={ROT} texto="Nº próprio" /><Input value={form.numero_proprio} onChange={e => set('numero_proprio', e.target.value)} className={CAMPO} data-testid="bem-numero-proprio" /></div>
                </div>
                <div className="mt-1">
                  <Rotulo className={ROT} texto="Descrição" obrig />
                  <Input value={form.descricao} onChange={e => set('descricao', e.target.value)} title={form.descricao || undefined} className={cn(CAMPO, erros.descricao && 'border-destructive')}
                    placeholder={tipoDaLinha === 'terra' ? 'Terra nua 850 ha' : tipoDaLinha === 'pastagem' ? 'Reforma de pastagem — 6 pastos' : 'Trator Valtra A950 4x4'} data-testid="bem-descricao" />
                </div>
                {/* a linha que muda com o TIPO do bem (máquina · terra · pastagem) — mesma altura nas três */}
                {tipoDaLinha === 'terra' ? (
                  <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-3')} data-testid="bem-linha-terra">
                    <div><Rotulo className={ROT} texto="Área (ha)" /><CampoNumeroComConta valor={form.area_ha} onChange={v => set('area_ha', v)} className={CAMPO} /></div>
                    <div><Rotulo className={ROT} texto="Matrícula" /><Input value={form.matricula} onChange={e => set('matricula', e.target.value)} className={CAMPO} /></div>
                    <div><Rotulo className={ROT} texto="NIRF" /><Input value={form.nirf} onChange={e => set('nirf', e.target.value)} className={CAMPO} /></div>
                  </div>
                ) : tipoDaLinha === 'pastagem' ? (
                  <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-3')} data-testid="bem-linha-pastagem">
                    <div className="col-span-1">
                      <Rotulo className={ROT} texto="Área (ha) — soma dos pastos" />
                      <div className={cn(CAMPO, 'flex items-center justify-end rounded-md border bg-muted/60 px-2 tabular-nums')}>
                        {(pastos ?? []).reduce((t, p) => t + p.area_ha, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <p className="col-span-2 self-end pb-1.5 text-[10px] text-muted-foreground">os pastos se marcam na aba Pastos; o custo se divide pela área</p>
                  </div>
                ) : (
                  <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_64px_minmax(0,1.2fr)]')} data-testid="bem-linha-maquina">
                    <div><Rotulo className={ROT} texto="Marca" /><Input value={form.marca} onChange={e => set('marca', e.target.value)} className={CAMPO} /></div>
                    <div><Rotulo className={ROT} texto="Modelo" /><Input value={form.modelo} onChange={e => set('modelo', e.target.value)} className={CAMPO} /></div>
                    <div><Rotulo className={ROT} texto="Ano" /><Input inputMode="numeric" maxLength={4} value={form.ano_fabricacao != null ? String(form.ano_fabricacao) : ''}
                      onChange={e => { const d = e.target.value.replace(/\D/g, ''); set('ano_fabricacao', d ? Number(d) : null); }} className={cn(CAMPO, 'tabular-nums')} /></div>
                    <div><Rotulo className={ROT} texto="Nº de série" /><Input value={form.numero_serie} onChange={e => set('numero_serie', e.target.value)} className={CAMPO} data-testid="bem-numero-serie" /></div>
                  </div>
                )}
                {/* CHASSI · PLACA · RENAVAM — a linha existe nos três tipos (mesma altura); na terra e na pastagem fica reservada. Placa e
                    Renavam só em Veículos (ou com valor): fora disso o lugar fica reservado, invisível */}
                <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-[minmax(0,1fr)_96px_120px]', tipoDaLinha !== 'bem' && 'invisible')} data-testid="bem-linha-identificacao"
                  aria-hidden={tipoDaLinha !== 'bem' || undefined}>
                  <div><Rotulo className={cn(ROT, avisoDoCampo('chassi', form.chassi) && 'text-[#b45309]')} texto={avisoDoCampo('chassi', form.chassi) ? `Chassi — ${avisoDoCampo('chassi', form.chassi)}` : 'Chassi'} />
                    <Input value={form.chassi} onChange={e => set('chassi', chassiLimpo(e.target.value))} maxLength={17} className={cn(CAMPO, 'uppercase tabular-nums', avisoDoCampo('chassi', form.chassi) && 'border-[#E08A00]')} data-testid="bem-chassi" /></div>
                  <div className={cn(!placaRenavam && 'invisible')} aria-hidden={!placaRenavam || undefined}>
                    <Rotulo className={cn(ROT, avisoDoCampo('placa', form.placa) && 'text-[#b45309]')} texto={avisoDoCampo('placa', form.placa) ? 'Placa — inválida' : 'Placa'} />
                    <Input value={form.placa} onChange={e => set('placa', placaLimpa(e.target.value).slice(0, 7))} onBlur={() => set('placa', placaOficial(form.placa))}
                      title={avisoDoCampo('placa', form.placa) ?? 'antigo AAA-0000 ou Mercosul AAA0A00'} className={cn(CAMPO, 'uppercase tabular-nums', avisoDoCampo('placa', form.placa) && 'border-[#E08A00]')} data-testid="bem-placa" />
                  </div>
                  <div className={cn(!placaRenavam && 'invisible')} aria-hidden={!placaRenavam || undefined}>
                    <Rotulo className={cn(ROT, avisoDoCampo('renavam', form.renavam) && 'text-[#b45309]')} texto={avisoDoCampo('renavam', form.renavam) ? 'RENAVAM — inválido' : 'RENAVAM'} />
                    <Input inputMode="numeric" value={form.renavam} onChange={e => set('renavam', renavamLimpo(e.target.value).slice(0, 11))} maxLength={11}
                      title={avisoDoCampo('renavam', form.renavam) ?? '11 dígitos (o último é o verificador)'} className={cn(CAMPO, 'tabular-nums', avisoDoCampo('renavam', form.renavam) && 'border-[#E08A00]')} data-testid="bem-renavam" />
                  </div>
                </div>
                {/* A IDENTIFICAÇÃO ANTIGA (só leitura) — o lugar fica reservado; aparece só quando o bem gravado tem o campo de antes do B2 e
                    nenhum dos novos (a separação automática não casou). Para usar, copie para os campos acima. */}
                <div className={cn('mt-1', !antiga && 'invisible')} aria-hidden={!antiga || undefined} data-testid="bem-identificacao-antiga">
                  <Rotulo className={ROT} texto="Identificação antiga (só leitura) — passe para os campos acima" />
                  <Input value={form.identificacao} readOnly tabIndex={-1} title={form.identificacao || undefined} className={cn(CAMPO, 'bg-muted/60')} />
                </div>
                <div className="mt-1">
                  <Rotulo className={ROT} texto="Observação" />
                  <Input value={form.observacao} onChange={e => set('observacao', e.target.value)} className={CAMPO} />
                </div>
              </BlocoFormulario>

              <div className="flex min-h-0 flex-col gap-1.5">
                <BlocoFormulario titulo="Uso">
                  <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]')}>
                    <div>
                      <Rotulo className={ROT} texto="Situação" />
                      <Segmentado altura={24} valor={form.situacao} onEscolher={v => set('situacao', v)} opcoes={[
                        { valor: 'em_formacao', rotulo: 'Em formação', title: 'acumula lançamentos, ainda não deprecia' },
                        { valor: 'em_uso', rotulo: 'Em uso', title: 'deprecia desde o mês de "em uso desde"' },
                        { valor: 'baixado', rotulo: 'Baixado / vendido', desabilitada: true, title: 'a baixa chega num PR seguinte' },
                      ]} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <Rotulo className={ROT} texto="Em uso desde" obrig={form.situacao === 'em_uso'} />
                        {sugereEmUso && (
                          <button type="button" className="shrink-0 text-[9px] leading-[12px] text-primary hover:underline" data-testid="bem-sugere-em-uso"
                            title={`A compra ligada mais antiga é de ${dataBR(sugereEmUso)} — confira se o bem entrou em uso nesse mês`}
                            onClick={() => set('em_uso_desde', sugereEmUso)}>{mesBR(sugereEmUso)} (compra) · usar</button>)}
                      </div>
                      <div className={cn(erros.em_uso_desde && '[&_input]:border-destructive')}>
                        <DatePicker value={form.em_uso_desde} onChange={v => set('em_uso_desde', v ?? '')} disabled={form.situacao !== 'em_uso'} className={CAMPO} />
                      </div>
                    </div>
                    {/* PATR-DEPREC-INICIO-01: o MOTIVO fica logo abaixo do "em uso desde" (lugar sempre ocupado; o rótulo tem DUAS linhas reservadas — o antes × depois nunca corta e nada se desloca); mudou a data/situação de um bem que
                        já deprecia = CORREÇÃO: o rótulo mostra a prévia (acumulada e contábil antes × depois) e o motivo vira obrigatório */}
                    <div className="col-span-2" data-testid="bem-correcao-uso">
                      <Rotulo className={cn(ROT, 'h-[24px] !whitespace-normal [overflow-wrap:anywhere] [text-overflow:clip]', correcaoDoUso && 'font-semibold text-[#b45309]')} obrig={correcaoDoUso || !!pedeMotivo}
                        texto={!correcaoDoUso ? (deprecia ? `Motivo da correção — o bem deprecia desde ${mesBR(cadastro?.em_uso_desde ?? linha?.em_uso_desde)}` : 'Motivo da correção')
                          : previaCorrecao === 'lendo' || previaCorrecao == null ? 'Correção do início — calculando o antes × depois…'
                          : `Correção: acumulada ${brl(previaCorrecao.antes)} → ${brl(previaCorrecao.depois)} · contábil ${brl((linha?.aquisicao ?? 0) - previaCorrecao.antes)} → ${brl((linha?.aquisicao ?? 0) - previaCorrecao.depois)} · motivo`} />
                      <Input value={motivo} onChange={e => { setMotivo(e.target.value); setErros(x => ({ ...x, motivo: undefined })); }} disabled={!deprecia}
                        placeholder={correcaoDoUso ? 'por que o início muda? (fica na trilha)' : deprecia ? 'só se mudar a situação ou o mês do "em uso"' : 'só para bem que já deprecia'}
                        className={cn(CAMPO, erros.motivo ? 'border-destructive' : correcaoDoUso && !motivo.trim() && 'border-[#E08A00]')} data-testid="bem-motivo" />
                    </div>
                    <div className="col-span-2">
                      <Rotulo className={ROT} texto="Atividade que usa o bem — compartilhado divide pelo rateio administrativo" />
                      <Segmentado altura={24} valor={form.atividade} onEscolher={v => set('atividade', v)} opcoes={[
                        { valor: 'pecuaria', rotulo: 'Pecuária' }, { valor: 'lavoura', rotulo: 'Lavoura' }, { valor: 'compartilhado', rotulo: 'Compartilhado' },
                      ]} />
                    </div>
                  </div>
                </BlocoFormulario>
              </div>
            </div>
                {/* PATR-BEM-MODAL-02 (Chat 14:08): o SEGURO é da aba Seguros (dono único) — o bloco LÊ as apólices ligadas ao bem; sem campo próprio */}
                <BlocoFormulario titulo="Seguro" dica="da aba Seguros" className="shrink-0">
                  <div className="flex min-h-[38px] flex-col justify-center gap-0.5 text-[10px]" data-testid="bem-seguros">
                    {segurosDoBem.isError ? <span className="text-destructive">Não consegui ler os seguros agora.</span>
                      : !segurosDoBem.data ? <span className="text-muted-foreground">—</span>
                      : segurosDoBem.data.length === 0 ? (
                        <div className="flex items-center gap-2"><span className="text-muted-foreground">— sem apólice ligada</span>
                          {aoAbrirSeguros && <button type="button" className="h-6 rounded border px-2 text-[10px] text-primary hover:bg-muted" onClick={aoAbrirSeguros} data-testid="bem-ligar-seguro">Ligar a um seguro</button>}</div>
                      ) : segurosDoBem.data.slice(0, 2).map(s => (
                        <button key={s.seguro_id} type="button" disabled={!aoAbrirSeguros} onClick={aoAbrirSeguros} data-testid="bem-seguro"
                          title={`${s.seguradora ?? '—'} · apólice ${s.apolice ?? '—'}${s.endosso ? ` · end. ${s.endosso}` : ''} · abre Parcelamentos › Seguros`}
                          className="grid h-[19px] grid-cols-[minmax(0,1fr)_160px_150px_96px] items-center gap-3 rounded px-1 text-left hover:bg-muted disabled:hover:bg-transparent">
                          <span className="truncate" title={s.seguradora ?? undefined}>{s.seguradora ?? '—'}</span>
                          <span className="whitespace-nowrap tabular-nums">{s.apolice ?? '—'}{s.endosso ? ` · end. ${s.endosso}` : ''}</span>
                          <span className={cn('whitespace-nowrap text-[9px] tabular-nums', s.vigente_hoje ? 'text-muted-foreground' : 'text-[#b45309]')}>
                            {s.vigencia_inicio ? dataBR(s.vigencia_inicio) : '—'} a {s.vigencia_fim ? dataBR(s.vigencia_fim) : '—'}</span>
                          <span className="whitespace-nowrap text-right tabular-nums text-[#b91c1c]">{s.premio != null ? brl(s.premio) : '—'}</span>
                        </button>
                      ))}
                    {(segurosDoBem.data?.length ?? 0) > 2 && <span className="text-[9px] text-muted-foreground">+{(segurosDoBem.data?.length ?? 0) - 2} na aba Seguros</span>}
                  </div>
                </BlocoFormulario>
            </div>
          )}
          {aba === 'lancamentos' && (
            <AbaLancamentos bemId={form.id} clienteId={clienteId} form={form} set={set} lancamentos={lancamentos} linha={linha} erroValor={!!erros.valor}
              ehPastagem={!!categoria?.tem_pastos} areaDosPastos={(pastos ?? []).reduce((t, p) => t + p.area_ha, 0)} aoEscrever={adotarVersao} />
          )}
          {aba === 'pastos' && form.id && (
            <AbaPastos fazendaId={form.fazenda_id} fazendaCodigo={fazendaCodigo} pastos={pastos ?? []} setPastos={p => { setPastos(p); setRodape(null); }}
              aquisicao={linha?.aquisicao ?? 0} contabil={linha?.valor_contabil ?? 0} />
          )}
          {aba === 'depreciacao' && form.id && (
            <AbaDepreciacao bemId={form.id} clienteId={clienteId} posicao={posicao} form={form} set={set} categoria={categoria} jaDeprecia={deprecia} linha={linha}
              inicioASalvar={correcaoDoUso ? (form.situacao === 'em_uso' ? form.em_uso_desde : '') : undefined} />
          )}
          {aba === 'mercado' && form.id && (
            <AbaMercado bemId={form.id} avaliacoes={avaliacoes} categoria={categoria} areaDoBem={form.area_ha} contabil={linha?.valor_contabil ?? null} />
          )}
          {aba === 'documentos' && form.id && <AbaDocumentos bemId={form.id} documentos={documentos} doLancamento={docsDoLancamento} />}
        </div>

        {/* O RODAPÉ — a frase da pendência/recusa à esquerda (lugar reservado), Fechar e Salvar à direita */}
        <div className="flex h-[40px] shrink-0 items-center gap-2 border-t bg-card px-3">
          <p className={cn('min-w-0 flex-1 truncate text-[10px]', rodape ? 'text-destructive' : pendenciaVeiculo && !pastosDirty ? 'font-semibold text-[#b45309]' : 'text-muted-foreground')}
            title={rodape ?? pendenciaVeiculo ?? undefined} data-testid="bem-rodape">
            {rodape ?? (pastosDirty ? 'pastos marcados ainda não gravados — Salvar grava' : pendenciaVeiculo ? `⚠ ${pendenciaVeiculo}` : '')}
          </p>
          <Button variant="outline" size="sm" className="h-6 text-[10px]" onClick={aoFechar}>Fechar</Button>
          <Button size="sm" className="h-6 w-[72px] text-[10px]" disabled={salvando || (bemId != null && !carregado)} onClick={() => void salvar()} data-testid="bem-salvar">
            {salvando ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
