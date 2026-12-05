/**
 * FISCAL onda 1 (a) · CADASTROS › PRODUTORES (gabarito: ui-validar/cadastro-produtor-mock.html, aprovado C1–C3 em 05/11; a onda 1 pelo
 * Gabriel em 09/11 10:36). O banco é o que já está no proto (117270/117280/117290); nenhuma migration nova.
 *
 * ⚠ DOIS LUGARES FIXOS: a lista dos titulares do cliente à esquerda (220–300 px pela janela: a 135% a ficha precisa de ~620 px; só ela rola) e a ficha à direita (abas sempre no mesmo
 * lugar; a que não vale fica APAGADA com o motivo). A tela não rola: cada aba rola só a tabela dela.
 * ⚠ SALVAR = PRÉVIA ANTES: o Salvar do rodapé vai ao banco com `p_simular = true`; a prévia mostra o que muda e as pendências ("cadastro
 * incompleto" é aviso, nunca bloqueio); "Gravar" repete com `false`. A recusa fica no rodapé (nunca toast).
 * ⚠ TODO GESTO TEM VOLTA: "Desfazer" (rodapé) devolve a ficha ao que era antes da ÚLTIMA gravação desta sessão, pelo mesmo gravador e com
 * prévia; "Inativar" é o cancelar (nada se apaga; o banco recusa se houver participação vigente, acordo ou conta ligada); "Reativar" volta.
 * ⚠ NOVO PRODUTOR: só a Identificação vale até o primeiro Salvar; depois a ficha segue aberta nele.
 */
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileDown, Plus, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Abas } from '@/components/ui/abas';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCliente } from '@/contexts/ClienteContext';
import { useFazenda } from '@/contexts/FazendaContext';
import { useLarguraDaJanela } from '@/hooks/useLarguraDaJanela';
import { cn } from '@/lib/utils';
import {
  composicaoPorFazenda, dadosDoForm, formDoTitular, linhaDoTitular, pendenciasDoForm, seloDoTitular, tipoDoDocumento,
  type CondicaoFutura, type FormTitular, type Titular,
} from '@/lib/fiscal/produtores';
import { documentoNaTabela } from '@/lib/fiscal/documentoNaTabela';
import { baixarFichas, fichaDoProdutor, pendentesDoCliente } from '@/lib/fiscal/fichaDeCadastro';
import { carregarLogoBase64 } from '@/lib/pdf/pdfChassi';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { finalidadeDe, frasesPorCampo, itemCurto, pendenciasDaFicha, pendenciasPorAba, resumoDasPendencias, faltasDoTermoNaFicha, linhaDoQueFaltaDoProdutor, type AbaDaFicha, type CampoPendente } from '@/lib/fiscal/pendenciasDoProdutor';
import { LinhaDoQueFalta } from '@/components/cadastro/FichaVer';
import { FichaDoProdutorVer } from './FichaDoProdutorVer';
import { useAcordos, useCondicoesFuturas, useContasDoCliente, useImoveis, useProdutoresApi, useTitulares } from '@/hooks/useProdutores';
import { useGestoComPrevia } from './PreviaDoBanco';
import { AbaCertificado, AbaContas, AbaFiscal, AbaGrupo, AbaIdentificacao } from './AbasDoProdutor';
import { QuadroDaContabilidade } from '@/components/contabil/ContabilidadeTela';
import { useContabilidade } from '@/hooks/useContabilidade';
import type { ContabilApi } from '@/lib/contabil/contabilApi';
import { AbaFazendas } from './FazendasDoProdutor';
import { CAMPOS_DA_FICHA, BOTAO_DA_FICHA } from './camposDaFicha';

type Aba = AbaDaFicha;
const TOM: Record<'verde' | 'ambar' | 'cinza', string> = {
  verde: 'bg-emerald-50 text-emerald-800', ambar: 'bg-amber-50 text-amber-800', cinza: 'bg-muted text-muted-foreground',
};
const par = (a: string, b: string): [string, string] => [a, b];
const TAG_TIPO: Record<'PF' | 'PJ', string> = { PF: 'bg-slate-100 text-slate-700', PJ: 'bg-violet-50 text-violet-800' };
/** nome de arquivo sem acento nem espaço ("Faz. São José" → "faz-sao-jose") */
const nomeDeArquivo = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cliente';
const ROTULO_ABA: Record<Aba, string> = {
  identificacao: 'Identificação', fazendas: 'Fazendas', fiscal: 'Fiscal', contas: 'Contas', contabilidade: 'Contabilidade', certificado: 'Certificado', grupo: 'Grupo',
};


export function ProdutoresTela({ onIrParaContabilidade, contabil, modoInicial = 'ver' }: {
  onIrParaContabilidade?: () => void; contabil?: ContabilApi;
  /** CADASTROS-PADRAO-01: o produtor que existe abre em VER; quem abre direto no formulário diz 'editar' (o novo é sempre EDITAR) */
  modoInicial?: 'ver' | 'editar';
} = {}) {
  const { clienteAtual } = useCliente();
  const clienteId = clienteAtual?.id ?? null;
  const { data: titulares = [], isLoading, error } = useTitulares(clienteId);
  const futuras = useCondicoesFuturas(clienteId, titulares);
  const [selecionado, setSelecionado] = useState<string | 'novo' | null>(null);

  /* abre no primeiro titular; quem some da lista (troca de cliente) solta a seleção */
  useEffect(() => {
    if (selecionado === 'novo') return;
    if (selecionado && titulares.some(t => t.id === selecionado)) return;
    setSelecionado(titulares[0]?.id ?? null);
  }, [titulares, selecionado]);

  const titular = selecionado && selecionado !== 'novo' ? titulares.find(t => t.id === selecionado) ?? null : null;

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col bg-background" data-testid="produtores-tela">
      <div className="flex h-[30px] shrink-0 items-center gap-2 px-4 pt-1">
        <p className="min-w-0 flex-1 whitespace-nowrap text-[10px] text-muted-foreground">quem responde pelo imposto: o destinatário da nota e quem declara o livro caixa</p>
        <Button size="sm" className="h-[24px] shrink-0 gap-1 bg-cta px-2.5 text-[10px] font-semibold text-cta-foreground hover:bg-cta-hover"
          disabled={!clienteId} title={clienteId ? undefined : 'Escolha um cliente primeiro'} onClick={() => setSelecionado('novo')} data-testid="produtores-novo">
          <Plus className="size-3.5" /> Produtor
        </Button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[clamp(220px,24vw,300px)_minmax(0,1fr)] gap-2 px-4 pb-2 pt-1">
        {/* A LISTA — duas linhas de altura fixa por titular; só ela rola */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border bg-card" data-testid="produtores-lista">
          <div className="flex h-[28px] shrink-0 items-center justify-between border-b px-2.5 text-[10px] font-semibold">
            <span>Produtores</span>
            <span className="text-[10px] font-normal tabular-nums text-muted-foreground">{titulares.length}</span>
          </div>
          {/* PRODUTORES-TELA-02 (2): a lista é LISTA (não tabela: a régua da linha é 24 e o item tem 2 linhas) — o NOME INTEIRO na 1ª linha (quebra
              se precisar; fora de tabela nada de "…"), o documento mascarado e os selos na 2ª */}
          <div className="min-h-0 flex-1 overflow-y-auto py-0.5">
            <ul data-testid="produtores-lista">
                {titulares.map(t => {
                  const selo = seloDoTitular(t, futuras.get(t.id) ?? null);
                  const linha = linhaDoTitular(t);
                  /* PROD-PENDENCIAS-VISIVEIS-01: na LISTA o CPF vai mascarado (o inteiro só na ficha), também no title */
                  const docInteiro = `${t.tipo === 'PF' ? 'CPF' : 'CNPJ'} ${t.documento_formatado}`;
                  const doc = `${t.tipo === 'PF' ? 'CPF' : 'CNPJ'} ${documentoNaTabela(t.documento)}`;
                  const resto = linha.startsWith(docInteiro) ? linha.slice(docInteiro.length) : '';
                  const inteiro = `${t.nome} · ${doc}${resto}${t.pendencias.length ? ` · cadastro incompleto: ${t.pendencias.join(', ')}` : ''}`;
                  return (
                    <li key={t.id} title={inteiro}>
                        <button type="button" onClick={() => setSelecionado(t.id)} data-testid="produtores-item"
                          className={cn('flex w-full flex-col gap-0.5 border-l-[3px] px-2.5 py-1 text-left hover:bg-muted/50',
                            t.id === selecionado ? 'border-l-primary bg-primary/5' : 'border-l-transparent', !t.ativo && 'opacity-60')}>
                          {/* CADASTROS-PADRAO-01 (regra de lista, Chat 13:21): ALTURA ÚNICA — o nome numa linha com "…" (o inteiro no title do item);
                              a 2ª linha sem quebrar: o documento (diz CPF/CNPJ, por isso sai o selo PF/PJ) + a condição + "incompleto" */}
                          <span className="truncate text-[10px] font-semibold leading-[13px]" data-reticencias-com-title="" title={inteiro}>{t.nome}</span>
                          <span className="flex min-w-0 flex-nowrap items-center gap-1 whitespace-nowrap text-[9.5px] leading-[14px] text-muted-foreground">
                            <span className="shrink-0 tabular-nums">{doc}</span>
                            <span className={cn('shrink-0 rounded px-1 text-[9px] font-semibold', TOM[selo.tom])}>{selo.texto}</span>
                            {/* o "incompleto" vira uma bolinha âmbar (o texto no title): rótulo nunca corta seco quando a condição é longa */}
                            {t.pendencias.length ? <span className="h-[6px] w-[6px] shrink-0 rounded-full bg-amber-500" title={`cadastro incompleto: ${t.pendencias.join(", ")}`}
                              aria-label="cadastro incompleto" data-testid="produtores-item-incompleto" /> : null}
                          </span>
                        </button>
                    </li>
                  );
                })}
                {titulares.length === 0 && (
                  <li className="px-2.5 py-4 text-center text-[10px] text-muted-foreground">
                    {isLoading ? 'Carregando…' : error ? 'Não consegui ler os produtores. Tente de novo.' : 'Nenhum produtor cadastrado: use “+ Produtor”.'}
                  </li>
                )}
                {selecionado === 'novo' && (
                  <li className="flex flex-col gap-0.5 border-l-[3px] border-l-primary bg-primary/5 px-2.5 py-1">
                    <span className="text-[10px] font-semibold leading-[13px]">Novo produtor</span>
                    <span className="text-[9.5px] leading-[14px] text-muted-foreground">ainda não gravado</span>
                  </li>
                )}
            </ul>
          </div>
        </section>

        {/* A FICHA */}
        {clienteId && (selecionado === 'novo' || titular) ? (
          <FichaDoProdutor key={selecionado === 'novo' ? 'novo' : titular?.id} titular={titular} titulares={titulares} futura={titular ? futuras.get(titular.id) ?? null : null} clienteId={clienteId} cliente={clienteAtual?.nome ?? ''} onIrParaContabilidade={onIrParaContabilidade} contabil={contabil}
            aoCriar={id => setSelecionado(id)} modoInicial={modoInicial} />
        ) : (
          <section className="flex min-h-0 items-center justify-center rounded-lg border bg-card text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" />{clienteId ? 'Escolha um produtor ou cadastre um novo.' : 'Escolha um cliente primeiro.'}</span>
          </section>
        )}
      </div>
    </div>
  );
}

function FichaDoProdutor({ titular, titulares, futura, clienteId, cliente, aoCriar, onIrParaContabilidade, contabil, modoInicial }: { titular: Titular | null; titulares: readonly Titular[]; futura: CondicaoFutura | null; clienteId: string; cliente: string; aoCriar: (id: string) => void; onIrParaContabilidade?: () => void; contabil?: ContabilApi; modoInicial: 'ver' | 'editar' }) {
  const api = useProdutoresApi();
  const { fazendas: todasFazendas } = useFazenda();
  const fazendas = useMemo(() => todasFazendas.filter(f => f.id !== '__global__').map(f => ({ id: f.id, nome: f.nome })), [todasFazendas]);
  const { data: acordos = [] } = useAcordos(clienteId);
  const { data: imoveis = [] } = useImoveis(clienteId);
  const { data: contas = [] } = useContasDoCliente(clienteId);
  const nomes = useMemo(() => new Map<string, string>([...titulares.map(t => par(t.id, t.nome)), ...fazendas.map(f => par(f.id, f.nome))]), [titulares, fazendas]);
  const gesto = useGestoComPrevia(nomes);
  const composicao = useMemo(() => composicaoPorFazenda(titulares), [titulares]);

  const base = useMemo(() => formDoTitular(titular), [titular]);
  const [form, setForm] = useState<FormTitular>(base);
  const [aba, setAba] = useState<Aba>('identificacao');
  /* CADASTROS-PADRAO-01 (mock aprovado 15:42; Chat 15:48): o produtor que existe abre em VER (ficha de banco); o novo, em EDITAR. As abas são as
     MESMAS nos dois modos; só a Identificação (a que tem o formulário) muda de cara. Trocar de produtor volta ao VER. */
  const [modo, setModo] = useState<'ver' | 'editar'>(titular ? modoInicial : 'editar');   // a ficha remonta a cada produtor (key): nasce no modo certo
  const ver = modo === 'ver' && !!titular;
  /* PROD-PENDENCIAS-VISIVEIS-01: as pendências são as do BANCO (titular.pendencias); aqui só o lugar de cada uma */
  const pendencias = useMemo(() => pendenciasDaFicha(titular?.pendencias ?? []), [titular]);
  const porAba = useMemo(() => pendenciasPorAba(titular?.pendencias ?? []), [titular]);
  const frases = useMemo(() => frasesPorCampo(titular?.pendencias ?? []), [titular]);
  const [listaAberta, setListaAberta] = useState(false);
  /* PROD-FICHA-CADASTRO-01: a ficha para o cliente preencher à caneta (PDF) — deste produtor ou de todos os pendentes do cliente */
  const [fichaAberta, setFichaAberta] = useState(false);
  const pendentes = useMemo(() => pendentesDoCliente(titulares), [titulares]);
  const emitirFicha = async (quem: readonly Titular[], arquivo: string) => {
    setFichaAberta(false);
    if (!quem.length) return;
    const logo = await carregarLogoBase64().catch(() => undefined);
    const hoje = hojeLocal();
    const naoCouberam = baixarFichas(quem.map(t => fichaDoProdutor(t, titulares, cliente, hoje)), arquivo, logo);
    if (naoCouberam.length) console.warn('[ficha de cadastro] texto que não coube:', naoCouberam);
  };
  const irPara = (destino: Aba | null, campo: CampoPendente | null) => {
    setListaAberta(false);
    if (!destino) return;
    setModo('editar');   // a pendência leva ao CAMPO: só o modo EDITAR tem campo
    setAba(destino);
    /* depois que a aba desenha: o campo aparece e recebe o foco (o miolo rola até ele) */
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const alvo = campo ? document.querySelector<HTMLElement>(`[data-campo-pendente="${campo}"]`) : null;
      if (!alvo) return;
      alvo.scrollIntoView({ block: 'nearest' });
      alvo.querySelector<HTMLElement>('input, button')?.focus();
    }));
  };
  const [erros, setErros] = useState<Partial<Record<'nome' | 'documento' | 'ies', string>>>({});
  const [rodape, setRodape] = useState<string | null>(null);
  /** a ficha como era ANTES da última gravação desta sessão (o Desfazer); nula = nada a desfazer */
  const [anterior, setAnterior] = useState<FormTitular | null>(null);
  const mudou = useMemo(() => Object.keys(dadosDoForm(titular ? base : null, form)).length > 0, [base, form, titular]);

  /* a ficha relida do banco (depois de gravar) substitui o formulário se o operador não está no meio de uma edição */
  const [baseVista, setBaseVista] = useState(base);
  useEffect(() => {
    if (base === baseVista) return;
    setBaseVista(base);
    if (!Object.keys(dadosDoForm(baseVista, form)).length || !titular) setForm(base);
  }, [base, baseVista, form, titular]);

  const set = <K extends keyof FormTitular>(k: K, v: FormTitular[K]) => {
    setForm(f => ({ ...f, [k]: v })); setRodape(null); setErros(e => ({ ...e, [k]: undefined }));
  };

  const salvar = async () => {
    const pend = pendenciasDoForm(form);
    if (Object.keys(pend).length) { setErros(pend); setRodape(Object.values(pend)[0] ?? null); setAba('identificacao'); return; }
    const dados = dadosDoForm(titular ? base : null, form);
    if (titular && !Object.keys(dados).length) { setRodape('Nada mudou.'); return; }
    const antes = titular ? base : null;
    const e = await gesto.previa(titular ? `${titular.nome} · salvar a ficha` : 'Novo produtor', s => api.gravarTitular(clienteId, titular?.id ?? null, dados, s),
      r => {
        if (antes) setAnterior(antes);
        setModo('ver');   // gravou: volta à ficha de leitura (o Desfazer segue no rodapé)
        const id = r && typeof r === 'object' && 'titular_id' in r && typeof r.titular_id === 'string' ? r.titular_id : null;
        if (!titular && id) aoCriar(id);
      });
    setRodape(e);
  };
  const desfazer = async () => {
    if (!titular || !anterior) return;
    const dados = dadosDoForm(base, anterior);
    if (!Object.keys(dados).length) { setAnterior(null); return; }
    setRodape(await gesto.previa(`${titular.nome} · desfazer a última gravação`, s => api.gravarTitular(clienteId, titular.id, dados, s), () => setAnterior(null)));
  };
  const trocarAtivo = async () => {
    if (!titular) return;
    setRodape(await gesto.previa(`${titular.nome} · ${titular.ativo ? 'inativar' : 'reativar'}`,
      s => api.gravarTitular(clienteId, titular.id, { ativo: !titular.ativo }, s)));
  };

  const novo = !titular;
  const terceiro = (titular?.papel ?? form.papel) === 'terceiro';
  const motivoNovo = 'salve o produtor primeiro';
  /* abaixo de 1200px as seis abas não cabem com o nome inteiro (a 918 a Grupo saía da ficha; com o "● N" das pendências, também a 1000):
     o nome curto, o inteiro no title. A mesma largura deixa o botão da ficha de cadastro só com o ícone (o nome do produtor cabe inteiro) */
  const curtas = useLarguraDaJanela() < 1200;
  const abas: Array<{ valor: Aba; rotulo: string; curto?: string; desabilitada?: boolean; title?: string; n?: number }> = [
    /* CONTADOR-CONTATOS-01: a 7ª aba (Contabilidade) — abaixo de 1200px os curtos encolhem para as sete caberem a 750px (o nome inteiro no title) */
    { valor: 'identificacao', rotulo: 'Identificação' },
    { valor: 'fazendas', rotulo: 'Fazendas e participação', curto: 'Fazendas', desabilitada: novo, title: novo ? motivoNovo : undefined, n: titular?.fazendas.length },
    { valor: 'fiscal', rotulo: 'Fiscal e Reforma', curto: 'Fiscal', desabilitada: novo, title: novo ? motivoNovo : undefined },
    { valor: 'contas', rotulo: 'Contas bancárias', curto: 'Contas', desabilitada: novo, title: novo ? motivoNovo : undefined, n: titular?.contas.length },
    /* CONTADOR-CONTATOS-01: o escritório de contabilidade do cliente (o mesmo para todos os produtores), só leitura + link para Cadastros › Contabilidade */
    { valor: 'contabilidade', rotulo: 'Contabilidade', curto: 'Contabilidade', desabilitada: novo || terceiro, title: novo ? motivoNovo : terceiro ? 'o escritório de contabilidade é do produtor' : undefined },
    { valor: 'certificado', rotulo: 'Certificado digital', curto: 'Certificado' },
    { valor: 'grupo', rotulo: 'Grupo', desabilitada: novo || terceiro, title: novo ? motivoNovo : terceiro ? 'o grupo é só do produtor' : undefined, n: titular?.grupo.length },
  ];
  const tipo = titular?.tipo ?? tipoDoDocumento(form.documento);
  const selo = titular ? seloDoTitular(titular, futura) : null;

  return (
    <section className="flex min-h-0 flex-col overflow-clip rounded-lg border bg-card" data-testid="produtor-ficha">
      <div className="flex h-[30px] shrink-0 items-center gap-2 border-b px-3">
        {/* fora de tabela nada de "…": o nome rola no lugar dele (UI-SEM-CORTE-01) */}
        {/* CADASTROS-PADRAO-01: o nome é o TÍTULO da ficha (h2: régua do título, até 14) */}
        <h2 className="min-w-0 truncate text-[12px] font-semibold" title={titular?.nome} data-reticencias-com-title="" data-testid="produtor-titulo">{titular?.nome ?? 'Novo produtor'}</h2>
        {tipo && <span className={cn('rounded px-1 text-[9.5px] font-semibold leading-[14px]', TAG_TIPO[tipo])}>{tipo}</span>}
        {selo && <span className={cn('whitespace-nowrap rounded px-1 text-[9.5px] font-semibold leading-[14px]', TOM[selo.tom])}>{selo.texto}</span>}
        {titular && pendencias.length > 0 && (
          <Popover open={listaAberta} onOpenChange={setListaAberta}>
            <PopoverTrigger asChild>
              <button type="button" className="inline-flex min-w-0 flex-none items-center gap-1 whitespace-nowrap rounded px-1 text-[10px] text-amber-700 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-600"
                title="ver o que falta" data-testid="produtor-pendencias-botao">
                cadastro incompleto: <b data-testid="produtor-pendencias-resumo">{resumoDasPendencias(titular.pendencias)}</b>
                <span className="inline-flex h-[12px] w-[12px] items-center justify-center rounded-full border border-current text-[8px] font-bold leading-none">i</span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[280px] p-1.5" data-testid="produtor-pendencias-lista">
              <p className="px-1.5 pb-1 text-[10px] text-muted-foreground">O que falta (aviso; nada é bloqueado)</p>
              {/* PRODUTORES-CONTATOS-01 (Chat 15:31): cada item diz PARA QUE falta (Open Finance · nota · LCDPR · IBS/CBS) */}
              <ul>
                {pendencias.map(p => (
                  <li key={p.texto} data-finalidade={finalidadeDe(p.texto)}>
                    <button type="button" onClick={() => irPara(p.aba, p.campo)} disabled={!p.aba} data-testid="produtor-pendencia"
                      className="grid h-[22px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded px-1.5 text-left text-[10px] hover:bg-muted disabled:cursor-default disabled:hover:bg-transparent">
                      <span className="truncate" title={p.texto}><span className="text-muted-foreground">para {finalidadeDe(p.texto)}: </span>{itemCurto(p.texto)}</span>
                      <span className="inline-flex items-center whitespace-nowrap text-[9.5px] text-primary">{p.aba ? <>{ROTULO_ABA[p.aba]}<ChevronRight className="h-3 w-3" /></> : ''}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        )}
        <span className="min-w-0 flex-1" />
        {ver && (
          <Button size="sm" className="h-[22px] flex-none px-3 text-[10px]" onClick={() => setModo('editar')} data-testid="produtor-editar">Editar</Button>
        )}
        <Popover open={fichaAberta} onOpenChange={setFichaAberta}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-[22px] flex-none gap-1 px-2 text-[10px]" data-testid="produtor-ficha-cadastro"
              disabled={!titular && pendentes.length === 0} title="Emitir ficha de cadastro: a ficha em PDF para o cliente conferir e preencher à caneta" aria-label="Emitir ficha de cadastro">
              <FileDown className="h-3 w-3" />{!curtas && ' Emitir ficha de cadastro '}<ChevronDown className="h-3 w-3" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[250px] p-1" data-testid="produtor-ficha-cadastro-menu">
            <button type="button" disabled={!titular || titular.papel !== 'produtor'} data-testid="produtor-ficha-este"
              title={!titular ? 'salve o produtor primeiro' : titular.papel !== 'produtor' ? 'a ficha é do produtor (este é terceiro)' : undefined}
              onClick={() => titular && void emitirFicha([titular], `ficha-de-cadastro-${nomeDeArquivo(titular.nome)}.pdf`)}
              className="flex h-[24px] w-full items-center rounded px-2 text-left text-[10px] hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">Deste produtor</button>
            <button type="button" disabled={pendentes.length === 0} data-testid="produtor-ficha-pendentes"
              title={pendentes.length === 0 ? 'nenhum produtor com cadastro incompleto' : pendentes.map(p => p.nome).join(' · ')}
              onClick={() => void emitirFicha(pendentes, `fichas-de-cadastro-pendentes-${nomeDeArquivo(cliente)}.pdf`)}
              className="grid h-[24px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded px-2 text-left text-[10px] hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">
              <span className="truncate">Todos os pendentes do cliente</span><span className="tabular-nums text-muted-foreground">{pendentes.length}</span>
            </button>
          </PopoverContent>
        </Popover>
      </div>
      {/* PRODUTORES-TELA-02 (3): as Abas da casa (ABAS-PADRAO-01), o nome POR EXTENSO (o longo no title, com as pendências da aba); o contador
          é o número da aba (fazendas, contas, grupo); as pendências estão no cabeçalho ("cadastro incompleto: bairro · CEP") e no title */}
      {/* CADASTROS-PADRAO-01: no VER, o que falta numa linha só, laranja, dizendo PARA QUE ("falta para o Open Finance: e-mail pessoal · a nota: bairro") */}
      {ver && <LinhaDoQueFalta faltas={[]} testId="produtor-ver-falta"
        texto={linhaDoQueFaltaDoProdutor([...(titular?.pendencias ?? []), ...faltasDoTermoNaFicha(base, tipoDoDocumento(base.documento) === 'PJ')])} />}
      <div className="shrink-0 px-2 pt-1">
        <Abas valor={aba} onEscolher={setAba} testId="produtor-guia" rotuloDaLista="Abas do produtor" opcoes={abas.map(a => ({
          valor: a.valor, rotulo: a.curto ?? a.rotulo, desabilitada: a.desabilitada, contador: a.desabilitada ? null : a.n ?? null,
          title: a.title ?? ([a.rotulo, porAba[a.valor] ? `${porAba[a.valor]} pendência(s)` : ''].filter(Boolean).join(' · ') || undefined),
        }))} />
      </div>
      {/* o miolo de cada aba troca de propósito (outros blocos): título, abas e rodapé ficam medidos. Ele ROLA no lugar dele: a 918×516 a
          Identificação não cabe, e sem isso ela passava por baixo do rodapé e fazia a página rolar (a ficha andava 7 px ao trocar de aba) */}
      <div className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto p-2 [scrollbar-gutter:stable]', CAMPOS_DA_FICHA)} data-testid={`produtor-aba-${aba}-miolo`} data-desloca-livre="" data-campos-da-ficha="">
        {aba === 'identificacao' && (ver
          ? <div data-testid="produtor-ver"><FichaDoProdutorVer form={form} frases={frases} /></div>
          : <AbaIdentificacao form={form} set={set} erros={erros} fazendas={fazendas} frases={frases} />)}
        {aba === 'fazendas' && titular && (
          <AbaFazendas titular={titular} titulares={titulares} fazendas={fazendas} imoveis={imoveis} composicao={composicao} acordos={acordos} clienteId={clienteId} previa={gesto.previa} />
        )}
        {aba === 'fiscal' && titular && <AbaFiscal titular={titular} clienteId={clienteId} form={form} set={set} previa={gesto.previa} frases={frases} />}
        {aba === 'contas' && titular && <AbaContas titular={titular} contas={contas} previa={gesto.previa} />}
        {aba === 'contabilidade' && <AbaContabilidade clienteId={clienteId} aoIr={onIrParaContabilidade} api={contabil} />}
        {aba === 'certificado' && <AbaCertificado titularId={titular?.id ?? null} />}
        {aba === 'grupo' && titular && <AbaGrupo titular={titular} titulares={titulares} previa={gesto.previa} />}
      </div>
      {/* O RODAPÉ — a frase (pendência/recusa) no lugar reservado; Inativar · Desfazer · Salvar à direita */}
      <div className="flex h-[40px] shrink-0 items-center gap-2 border-t bg-card px-3">
        {/* GATE-PRODUTORES-CERT-01 (Code 4 25/11): fora de tabela nada termina em "…" — a frase QUEBRA em 2 linhas reservadas (13px × 2 nos 40px
            do rodapé), nunca corta; a pendência/recusa segue com o texto inteiro no title */}
        <p className={cn('line-clamp-2 min-w-0 flex-1 whitespace-normal text-[10px] leading-[13px]', rodape ? 'text-destructive' : 'text-muted-foreground')} title={rodape ?? undefined} data-testid="produtor-rodape">
          {/* CERT-ABA-UX-01 (Amanda 16/11): o certificado grava ao subir; o Salvar/Desfazer do rodapé são só dos dados da ficha */}
          {rodape ?? (mudou ? 'há mudanças não gravadas: Salvar mostra a prévia'
            : aba === 'certificado' ? 'o certificado grava ao subir; Salvar e Desfazer valem só para a ficha' : '')}
        </p>
        {/* CADASTROS-PADRAO-01: no VER o rodapé só informa (mudar = Editar, no cabeçalho); no EDITAR, Cancelar volta ao VER e descarta */}
        {!ver && titular && (
          <Button variant="outline" size="sm" className={cn(BOTAO_DA_FICHA, 'w-[74px]')} disabled={gesto.indo} data-testid="produtor-cancelar"
            title="volta à ficha de leitura sem gravar o que foi digitado"
            onClick={() => { setForm(base); setErros({}); setRodape(null); setModo('ver'); }}>Cancelar</Button>
        )}
        {!ver && titular && (
          <Button variant="outline" size="sm" className={cn(BOTAO_DA_FICHA, 'w-[74px]')} onClick={() => void trocarAtivo()} disabled={gesto.indo}
            title={titular.ativo ? 'nada se apaga: o titular fica inativo (o banco recusa se houver participação, acordo ou conta)' : 'volta a valer'}
            data-testid="produtor-ativo">{titular.ativo ? 'Inativar' : 'Reativar'}</Button>
        )}
        {/* o Desfazer fica no lugar nos dois modos (nada se desloca): desabilitado quando não há gravação desta sessão */}
        <Button variant="outline" size="sm" className={cn(BOTAO_DA_FICHA, 'w-[74px]')} onClick={() => void desfazer()} disabled={!anterior || gesto.indo}
          title={anterior ? 'volta a ficha ao que era antes da última gravação (com prévia)' : 'nada gravado nesta sessão'} data-testid="produtor-desfazer">Desfazer</Button>
        {!ver && <Button size="sm" className={cn(BOTAO_DA_FICHA, 'w-[72px]')} disabled={gesto.indo || (!!titular && !mudou)} onClick={() => void salvar()}
          title={titular && !mudou ? 'nada mudou' : 'mostra a prévia antes de gravar'} data-testid="produtor-salvar">Salvar</Button>}
      </div>
      {gesto.dialogo}
    </section>
  );
}

/* CONTADOR-CONTATOS-01 — a aba Contabilidade do produtor: o MESMO quadro de Cadastros › Contabilidade, só leitura (o escritório é do cliente) */
function AbaContabilidade({ clienteId, aoIr, api }: { clienteId: string; aoIr?: () => void; api?: ContabilApi }) {
  const c = useContabilidade(clienteId, api);
  const link = aoIr ? <button type="button" className="text-[10px] font-medium text-primary hover:underline" onClick={aoIr} data-testid="produtor-ir-contabilidade">editar em Cadastros › Contabilidade ↗</button> : null;
  if (c.erro) return <p className="text-[10px] text-destructive">{c.erro}</p>;
  if (!c.dados) return <p className="text-[10px] text-muted-foreground">Carregando…</p>;
  return <QuadroDaContabilidade dados={c.dados} link={link} />;
}
