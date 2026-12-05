/**
 * FISCAL onda 1 (a) — as abas da ficha do produtor (gabarito: cadastro-produtor-mock.html): Identificação · Fiscal e Reforma · Contas
 * bancárias · Certificado digital · Grupo. "Fazendas e participação" mora em `FazendasDoProdutor.tsx`.
 *
 * ⚠ IDENTIFICAÇÃO E O REGIME DO IR são o FORMULÁRIO da ficha (o Salvar do rodapé da tela). A condição no IBS/CBS, a conta e o grupo são
 * gestos próprios, cada um com a prévia do banco (`useGestoComPrevia`): as versões (condição, grupo) começam num MÊS.
 * ⚠ SEM NÚMERO INVENTADO: "Receita (limite R$ 3,6 mi)" e "LCDPR" ficam "—" até o Resumo fiscal (onda 2, lê o livro por produtor); o
 * certificado é da frente FISCAL-DFE-01 (só o lugar, apagado).
 */
import { CAMPO_DA_FICHA, BOTAO_DA_FICHA } from './camposDaFicha';
import { useEffect, useMemo, useState } from 'react';
import { consultarCep, fraseDoCep, fraseDoDocumento, fraseDoEmail, fraseDoTelefone, mascararAoDigitar, mascararCep, mascararTelefone, UFS_OFICIAIS, municipioDaTabela, opcoesDoMunicipio, type CepAchado } from '@/lib/validadores';
import { useMunicipiosDaUf } from '@/hooks/useMunicipiosDaUf';
import { Plus, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Segmentado } from '@/components/ui/segmentado';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { DatePicker } from '@/components/ui/date-picker';
import { CampoNumeroComConta } from '@/components/ui/campo-numero-com-conta';
import { BlocoFormulario, Rotulo, GRADE_FORMULARIO } from '@/components/ui/bloco-formulario';
import { TH_REGUA, TD_REGUA, TD_REGUA_TEXTO, TD_REGUA_NUM } from '@/components/ui/regua-tabela';
import { CampoDoMes } from '@/components/mapa-geo/CampoDoMes';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { cn } from '@/lib/utils';
import {
  anosDasVersoes, CONDICOES_IBS, inicioDoMes, mesBR, pct, ROTULO_CONDICAO_IBS, ROTULO_REGIME, soDocumento, tipoDoDocumento, UFS,
  type CondicaoIbs, type FormTitular, type RegimeIr, type Titular,
} from '@/lib/fiscal/produtores';
import type { ContaDoCliente } from '@/lib/fiscal/produtoresApi';
import type { CampoPendente } from '@/lib/fiscal/pendenciasDoProdutor';
import { useHistoricoDaCondicao, useProdutoresApi } from '@/hooks/useProdutores';
import type { Pedido } from './PreviaDoBanco';
import { CertificadoDoProdutor } from './CertificadoDoProdutor';

export const TH_FICHA = cn(TH_REGUA, 'sticky top-0 z-10 bg-primary text-left');
export const TH_FICHA_NUM = cn(TH_FICHA, 'text-right');
export const QUADRO_FICHA = 'min-h-0 overflow-x-hidden overflow-y-auto rounded border bg-card';

/** O ⓘ do mock: o texto longo mora no `title`, nunca na tela. */
export function Info({ texto }: { texto: string }) {
  return (
    <span className="ml-1 inline-flex h-[12px] w-[12px] shrink-0 cursor-help items-center justify-center rounded-full border border-muted-foreground/60 text-[8px] font-bold leading-none text-muted-foreground"
      title={texto} aria-label={texto}>i</span>
  );
}

type SetForm = <K extends keyof FormTitular>(k: K, v: FormTitular[K]) => void;
/** PROD-PENDENCIAS-VISIVEIS-01: a frase do banco por campo que falta (vazio = nada falta). */
type Frases = Partial<Record<CampoPendente, string>>;
const AMBAR = 'border-amber-500 ring-1 ring-amber-400/60';
/** A frase curta embaixo do campo: lugar SEMPRE reservado (12px), vazio quando nada falta — nada se desloca ao gravar. */
function FraseDoCampo({ texto, formato, info, testid }: { texto?: string; formato?: string | null; info?: string | null; testid?: string }) {
  /* PRODUTORES-TELA-02: formato errado (vermelho) manda; depois a pendência do banco (âmbar); senão a informação (cinza, ex.: o CEP achado) */
  const t = formato ?? texto ?? info ?? '';
  return <p className={cn('h-[12px] whitespace-nowrap text-[9px] leading-[12px]', formato ? 'text-destructive' : texto ? 'text-amber-700' : 'text-muted-foreground')}
    title={t || undefined} data-testid={testid}>{t}</p>;
}
type Previa = (titulo: string, pedido: Pedido, depois?: (r: unknown) => void) => Promise<string | null>;
/* PRODUTORES-TELA-02 (4): o CampoDoMes é compartilhado (mapa) e não tem className — a régua (24 / 10) vale SÓ aqui, por fora */
const MES_NA_REGUA = 'contents [&_button]:h-[24px] [&_button]:text-[10px] [&_span]:text-[10px]';

/* ── Identificação ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
export function AbaIdentificacao({ form, set, erros, fazendas, frases = {}, consultaCep = consultarCep, municipiosDaUf = useMunicipiosDaUf }: {
  form: FormTitular; set: SetForm; erros: Partial<Record<'nome' | 'documento' | 'ies', string>>;
  fazendas: ReadonlyArray<{ id: string; nome: string }>; frases?: Frases;
  /** a consulta de CEP (injetável: o teste nunca vai à rede) */
  consultaCep?: (cep: string) => Promise<CepAchado | null>;
  /** CADASTROS-PADRAO-01 — os municípios da UF, da tabela do IBGE (injetável: o teste não vai ao banco) */
  municipiosDaUf?: typeof useMunicipiosDaUf;
}) {
  /* MUNICIPIO PROFISSIONAL (Gabriel 15:23): UF primeiro; o município só entre os daquela UF, da tabela oficial do IBGE (o gatilho do banco liga o
     código de 7 dígitos pelo nome + UF). O CEP preenche e o nome dele vira o OFICIAL quando casa; não casou = dito no campo, nunca chute. */
  const { municipios, carregando: lendoMunicipios, erro: erroMunicipios } = municipiosDaUf(form.uf);
  const [doCep, setDoCep] = useState<{ nome: string; uf: string } | null>(null);
  const casouNaTabela = !!form.municipio.trim() && !!municipioDaTabela(form.municipio, municipios);
  /* a parte do endereço que falta: o banco diz (a frase por campo); o campo vazio fica âmbar */
  const falta = (c: 'endereco' | 'numero' | 'bairro' | 'municipio' | 'uf' | 'cep') => !!(frases[c] || frases.endereco) && !String(form[c] ?? '').trim();
  /* PRODUTORES-TELA-02 (09:39): o FORMATO na digitação — a frase diz o que está errado NO campo (validadores únicos); aparece depois de sair do campo */
  const [tocados, setTocados] = useState<ReadonlySet<string>>(new Set());
  const tocar = (c: string) => setTocados(t => new Set(t).add(c));
  const formato: Record<string, string | null> = {
    documento: tocados.has('documento') ? fraseDoDocumento(form.documento) : null,
    email: tocados.has('email') ? fraseDoEmail(form.email_fiscal) : null,
    /* PRODUTORES-CONTATOS-01: os contatos pessoais e o representante — o mesmo validador único, depois de sair do campo */
    email_pessoal: tocados.has('email_pessoal') ? fraseDoEmail(form.email_pessoal) : null,
    celular: tocados.has('celular') ? fraseDoTelefone(form.celular) : null,
    telefone_fixo: tocados.has('telefone_fixo') ? fraseDoTelefone(form.telefone_fixo) : null,
    contato_alt_celular: tocados.has('contato_alt_celular') ? fraseDoTelefone(form.contato_alt_celular) : null,
    contato_alt_email: tocados.has('contato_alt_email') ? fraseDoEmail(form.contato_alt_email) : null,
    rep_cpf: tocados.has('rep_cpf') && form.rep_cpf.trim() ? (soDocumento(form.rep_cpf).length !== 11 ? 'CPF: 11 dígitos' : fraseDoDocumento(form.rep_cpf)) : null,
    rep_email: tocados.has('rep_email') ? fraseDoEmail(form.rep_email) : null,
    rep_celular: tocados.has('rep_celular') ? fraseDoTelefone(form.rep_celular) : null,
    cep: tocados.has('cep') ? fraseDoCep(form.cep) : null,
    numero: tocados.has('numero') && form.numero.trim().length > 20 ? 'até 20 caracteres (sem número: s/n)' : null,
  };
  const [cepInfo, setCepInfo] = useState<string | null>(null);
  const mudarCep = (v: string) => {
    const m = mascararCep(v);
    set('cep', m);
    setCepInfo(null);
    if (m.replace(/\D/g, '').length !== 8) return;
    setCepInfo('consultando o CEP…');
    void consultaCep(m).then((achado) => {
      if (!achado) { setCepInfo('não achei este CEP: preencha à mão'); return; }
      set('municipio', achado.municipio); set('uf', achado.uf);
      if (!form.bairro.trim() && achado.bairro) set('bairro', achado.bairro);
      if (!form.endereco.trim() && achado.logradouro) set('endereco', achado.logradouro);
      setCepInfo(`achado: ${achado.municipio}/${achado.uf}`);
      setDoCep({ nome: achado.municipio, uf: achado.uf });
    });
  };
  /* o município do CEP confere com a tabela quando a lista da UF chega: casou = a grafia oficial; não casou = dito (o operador escolhe) */
  useEffect(() => {
    if (!doCep || lendoMunicipios || doCep.uf !== form.uf.trim().toUpperCase() || municipios.length === 0) return;
    const m = municipioDaTabela(doCep.nome, municipios);
    if (m && m.nome !== form.municipio) set('municipio', m.nome);
    if (!m) setCepInfo(`o CEP diz ${doCep.nome}/${doCep.uf}, que não está na tabela do IBGE: escolha o município`);
    setDoCep(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- confere uma vez, quando a lista da UF do CEP chega
  }, [doCep, lendoMunicipios, municipios]);
  const opcoesMunicipio = useMemo(() => opcoesDoMunicipio(form.municipio, municipios), [form.municipio, municipios]);
  const tipo = tipoDoDocumento(form.documento);
  const pf = tipo !== 'PJ';
  /* PRODUTORES-CONTATOS-01: um campo de contato = rótulo + input + a frase (formato do validador único, ou a pendência do banco); telefone e CPF
     mascarados ao digitar; e-mail com o teclado de e-mail */
  type ChaveContato = 'email_pessoal' | 'celular' | 'telefone_fixo' | 'contato_alt_nome' | 'contato_alt_relacao' | 'contato_alt_celular' | 'contato_alt_email'
    | 'rep_nome' | 'rep_cpf' | 'rep_cargo' | 'rep_email' | 'rep_celular';
  const campoContato = (k: ChaveContato, rotulo: string, o: { email?: boolean; telefone?: boolean; cpf?: boolean; ambar?: boolean; frase?: string; placeholder?: string } = {}) => {
    const erro: string | null = formato[k] ?? null;
    return (
      <div className="min-w-0" data-campo-pendente={k === 'email_pessoal' ? 'email_pessoal' : undefined}>
        <Rotulo texto={rotulo} />
        <Input value={form[k]} inputMode={o.email ? 'email' : o.telefone || o.cpf ? 'numeric' : undefined} placeholder={o.placeholder ?? (o.telefone ? 'com DDD' : o.cpf ? '000.000.000-00' : undefined)}
          onChange={e => set(k, o.telefone ? mascararTelefone(e.target.value) : o.cpf ? mascararAoDigitar(e.target.value) : e.target.value)} onBlur={() => tocar(k)}
          className={cn(CAMPO_DA_FICHA, (o.telefone || o.cpf) && 'tabular-nums', erro ? 'border-destructive' : o.ambar && AMBAR)} data-testid={`produtor-${k.replace(/_/g, '-')}`} />
        <FraseDoCampo texto={o.frase} formato={erro} testid={`produtor-frase-${k.replace(/_/g, '-')}`} />
      </div>
    );
  };
  const mudarIe = (i: number, campo: 'uf' | 'ie' | 'fazenda_id', v: string) =>
    set('ies', form.ies.map((x, j) => (j === i ? { ...x, [campo]: campo === 'fazenda_id' ? (v || null) : v } : x)));
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5" data-testid="produtor-aba-identificacao">
      <BlocoFormulario titulo="Quem é">
        <div className={cn(GRADE_FORMULARIO, 'grid-cols-[150px_150px_minmax(0,1fr)]')}>
          <div>
            <Rotulo texto="Papel" />
            <Segmentado altura={24} fonte={10} valor={form.papel} onEscolher={v => set('papel', v)} opcoes={[
              { valor: 'produtor', rotulo: 'Produtor', title: 'contribuinte do cliente: entra no livro caixa e na Reforma' },
              { valor: 'terceiro', rotulo: 'Terceiro', title: 'parceiro de rateio (ex.: quem tem a nota no nome e divide a despesa); não é cliente' },
            ]} />
          </div>
          <div>
            <div className="flex items-center"><Rotulo texto={tipo === 'PJ' ? 'CNPJ' : tipo === 'PF' ? 'CPF' : 'CPF ou CNPJ'} obrig className="mb-0.5" />
              <Info texto="Obrigatório. O CNPJ pode ser alfanumérico (12 posições 0-9/A-Z + 2 dígitos). O dígito é conferido ao salvar." /></div>
            <Input value={form.documento} onChange={e => set('documento', mascararAoDigitar(e.target.value))} onBlur={() => tocar('documento')}
              className={cn(CAMPO_DA_FICHA, 'tabular-nums', (erros.documento || formato.documento) && 'border-destructive')} placeholder="000.000.000-00" data-testid="produtor-documento" />
            <FraseDoCampo formato={formato.documento ?? erros.documento} testid="produtor-frase-documento" />
          </div>
          <div>
            <Rotulo texto={tipo === 'PJ' ? 'Razão social' : 'Nome completo'} obrig />
            <Input value={form.nome} onChange={e => set('nome', e.target.value)} className={cn(CAMPO_DA_FICHA, erros.nome && 'border-destructive')} data-testid="produtor-nome" />
          </div>
        </div>
        {/* PF: o CNPJ (agora por inscrição estadual, 115380) e o nascimento; PJ: o lugar fica reservado (a altura do bloco não muda) */}
        <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-[150px_150px_minmax(0,1fr)]')}>
          <div className={cn(!pf && 'invisible')} aria-hidden={!pf || undefined}>
            <div className="flex items-center"><Rotulo texto="CNPJ (2027)" className="mb-0.5" /><Info texto="A partir de 2027 o produtor PF tem um CNPJ por inscrição estadual (cada fazenda com IE é um estabelecimento: matriz e filiais). O CNPJ fica em cada IE da lista abaixo; o CPF continua valendo para o imposto de renda." /></div>
            <p className={cn(CAMPO_DA_FICHA, 'flex items-center truncate text-muted-foreground')} title="O CNPJ fica em cada inscrição estadual da lista abaixo" data-testid="produtor-cnpj-por-ie">por inscrição estadual</p>
          </div>
          <div className={cn(!pf && 'invisible')} aria-hidden={!pf || undefined} data-campo-pendente="nascimento">
            <Rotulo texto="Nascimento" />
            <DatePicker value={form.nascimento} onChange={v => set('nascimento', v ?? '')} className={cn(CAMPO_DA_FICHA, frases.nascimento && AMBAR)} />
            <FraseDoCampo texto={pf ? frases.nascimento : undefined} testid="produtor-frase-nascimento" />
          </div>
          {/* PRODUTORES-CONTATOS-01: como a gente chama ("Rita"); na PJ, o nome fantasia/de uso */}
          <div>
            <Rotulo texto={pf ? 'Nome de uso' : 'Nome fantasia'} />
            <Input value={form.nome_uso} onChange={e => set('nome_uso', e.target.value)} className={CAMPO_DA_FICHA} data-testid="produtor-nome-uso" />
          </div>
        </div>
      </BlocoFormulario>

      <BlocoFormulario titulo="Inscrições estaduais" dica="uma por estado onde produz; é a IE das notas de venda e da GTA"
        acao={<button type="button" className="text-[10px] font-medium text-primary hover:underline" onClick={() => set('ies', [...form.ies, { uf: '', ie: '', fazenda_id: null }])}
          data-testid="produtor-ie-mais">+ estado</button>}>
        <div className="flex flex-col gap-1" data-campo-pendente="ies">
          {form.ies.length === 0 && <p className={cn('h-7 rounded px-1 text-[10px] leading-7', frases.ies ? 'border border-amber-500 text-amber-700' : 'text-muted-foreground')}
            data-testid="produtor-frase-ies">{frases.ies ? `${frases.ies}: use “+ estado”` : 'nenhuma IE: o produtor fica com o aviso "cadastro incompleto"'}</p>}
          {form.ies.map((ie, i) => (
            <div key={i} className={cn(GRADE_FORMULARIO, 'grid-cols-[70px_150px_minmax(0,1fr)_20px] items-center')} data-testid="produtor-ie">
              <SearchableSelect value={ie.uf} onValueChange={v => mudarIe(i, 'uf', v)} semTodos allLabel="UF" allValue="" options={UFS.map(u => ({ value: u, label: u }))}
                triggerClassName={cn(CAMPO_DA_FICHA, erros.ies && !ie.uf && 'border-destructive')} />
              <Input value={ie.ie} onChange={e => mudarIe(i, 'ie', e.target.value)} placeholder="IE" className={cn(CAMPO_DA_FICHA, 'tabular-nums')} />
              <SearchableSelect value={ie.fazenda_id ?? ''} onValueChange={v => mudarIe(i, 'fazenda_id', v)} allLabel="sem fazenda" allValue=""
                options={fazendas.map(f => ({ value: f.id, label: f.nome }))} triggerClassName={CAMPO_DA_FICHA} />
              <button type="button" className="text-muted-foreground hover:text-destructive" title="tirar esta IE (fica inativa, nada se apaga)"
                onClick={() => set('ies', form.ies.filter((_, j) => j !== i))}><X className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      </BlocoFormulario>

      {/* PRODUTORES-CONTATOS-01 (Chat 15:31; lista cadastros-padrao-produtor-campos, seção 2): os contatos PESSOAIS, separados do Contato fiscal
          (o das notas, do contador). O termo do Open Finance vai para o e-mail pessoal (PF) ou o do representante (PJ). */}
      <BlocoFormulario titulo="Contatos pessoais" dica="o termo do Open Finance vai para o e-mail pessoal">
        {/* três linhas: cabe a 918 (o e-mail nunca corta) */}
        <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,1fr)_118px_132px]')}>
          {campoContato('email_pessoal', 'E-mail pessoal', { email: true, ambar: !!frases.email_pessoal, frase: frases.email_pessoal })}
          {campoContato('celular', 'Celular / WhatsApp', { telefone: true })}
          <div><Rotulo texto="Preferência de contato" />
            <Segmentado altura={24} fonte={10} valor={form.contato_preferencia} onEscolher={v => set('contato_preferencia', v === form.contato_preferencia ? '' : v)} opcoes={[
              { valor: 'email', rotulo: 'E-mail', title: 'avisos e o termo por e-mail' },
              { valor: 'whatsapp', rotulo: 'WhatsApp', title: 'avisos pelo WhatsApp do celular' },
            ]} /></div>
        </div>
        <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-[118px_minmax(0,1fr)_110px]')}>
          {campoContato('telefone_fixo', 'Telefone fixo', { telefone: true })}
          {campoContato('contato_alt_nome', 'Contato alternativo')}
          {campoContato('contato_alt_relacao', 'Relação', { placeholder: 'filha, gerente' })}
        </div>
        <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-[118px_minmax(0,1fr)]')}>
          {campoContato('contato_alt_celular', 'Celular do contato', { telefone: true })}
          {campoContato('contato_alt_email', 'E-mail do contato', { email: true })}
        </div>
      </BlocoFormulario>
      {!pf && (
        <BlocoFormulario titulo="Representante legal" dica="quem assina o termo do Open Finance pela empresa">
          <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,1fr)_120px_120px_minmax(0,1fr)_120px]')} data-campo-pendente="rep_nome">
            {campoContato('rep_nome', 'Nome', { ambar: !!frases.rep_nome && !form.rep_nome.trim(), frase: frases.rep_nome })}
            {campoContato('rep_cpf', 'CPF', { cpf: true, ambar: !!frases.rep_nome && !form.rep_cpf.trim() })}
            {campoContato('rep_cargo', 'Cargo', { placeholder: 'sócio, diretor' })}
            {campoContato('rep_email', 'E-mail', { email: true, ambar: !!frases.rep_nome && !form.rep_email.trim() })}
            {campoContato('rep_celular', 'Celular', { telefone: true })}
          </div>
        </BlocoFormulario>
      )}
      <BlocoFormulario titulo="Contato fiscal" dica="o das notas (contador)">
        <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,1fr)]')}>
          <div data-campo-pendente="email_fiscal"><Rotulo texto="E-mail que recebe as notas" />
            <Input value={form.email_fiscal} onChange={e => set('email_fiscal', e.target.value)} onBlur={() => tocar('email')}
              className={cn(CAMPO_DA_FICHA, formato.email ? 'border-destructive' : frases.email_fiscal && AMBAR)} data-testid="produtor-email" />
            <FraseDoCampo texto={frases.email_fiscal} formato={formato.email} testid="produtor-frase-email" /></div>
        </div>
      </BlocoFormulario>
      {/* PRODUTORES-TELA-02 (Chat 09:37/09:39, mock v1 aprovado): o ENDEREÇO FISCAL em partes — o mesmo vai à TecnoSpeed (o pagador do Open
          Finance) e às notas. CEP com máscara e consulta (preenche município/UF; falhou = manual); o bairro com o atalho "Zona Rural"; o nº com "s/n" */}
      <BlocoFormulario titulo="Endereço fiscal" dica="o mesmo vai à TecnoSpeed (Open Finance) e às notas">
        {/* duas linhas (cabe a 918) */}
        <div className={cn(GRADE_FORMULARIO, 'grid-cols-[120px_minmax(0,1fr)_64px]')}>
          <div data-campo-pendente="cep"><Rotulo texto="CEP" />
            <Input value={form.cep} onChange={e => mudarCep(e.target.value)} inputMode="numeric" placeholder="00000-000" onBlur={() => tocar('cep')}
              className={cn(CAMPO_DA_FICHA, 'tabular-nums', formato.cep ? 'border-destructive' : falta('cep') && AMBAR)} data-testid="produtor-cep" />
            <FraseDoCampo texto={frases.cep} formato={formato.cep} info={cepInfo} testid="produtor-frase-cep" /></div>
          <div data-campo-pendente="endereco"><Rotulo texto="Logradouro" />
            <Input value={form.endereco} onChange={e => set('endereco', e.target.value)} placeholder="rua, rodovia ou estrada"
              className={cn(CAMPO_DA_FICHA, falta('endereco') && AMBAR)} data-testid="produtor-logradouro" />
            <FraseDoCampo texto={frases.endereco} testid="produtor-frase-endereco" /></div>
          <div data-campo-pendente="numero"><Rotulo texto="Nº" />
            <Input value={form.numero} onChange={e => set('numero', e.target.value)} placeholder="s/n" onBlur={() => tocar('numero')}
              className={cn(CAMPO_DA_FICHA, 'tabular-nums', formato.numero ? 'border-destructive' : falta('numero') && AMBAR)} data-testid="produtor-numero" />
            <FraseDoCampo texto={frases.numero ? 'falta (use s/n)' : undefined} formato={formato.numero} testid="produtor-frase-numero" /></div>
        </div>
        {/* duas linhas: CEP · Logradouro · Nº / Bairro · UF · Município (UF PRIMEIRO; o município da tabela do IBGE, só os da UF) */}
        <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)]')}>
          <div data-campo-pendente="bairro">
            <div className="flex items-center"><Rotulo texto="Bairro" className="mb-0.5" />
              {!form.bairro.trim() && <button type="button" className="ml-auto text-[9px] text-primary underline" onClick={() => set('bairro', 'Zona Rural')}
                title="endereço rural: o bairro costuma ser Zona Rural" data-testid="produtor-bairro-zona-rural">Zona Rural · usar</button>}</div>
            <Input value={form.bairro} onChange={e => set('bairro', e.target.value)} placeholder="bairro ou localidade"
              className={cn(CAMPO_DA_FICHA, falta('bairro') && AMBAR)} data-testid="produtor-bairro" />
            <FraseDoCampo texto={frases.bairro} testid="produtor-frase-bairro" /></div>
          <div data-campo-pendente="uf">
            <Rotulo texto="UF" />
            <SearchableSelect value={form.uf} onValueChange={v => { set('uf', v); if (v !== form.uf) set('municipio', ''); }} allLabel="—" allValue=""
              options={UFS_OFICIAIS.map(u => ({ value: u, label: u }))} triggerClassName={cn(CAMPO_DA_FICHA, falta('uf') && AMBAR)} />
            <FraseDoCampo texto={frases.uf ? 'falta' : undefined} testid="produtor-frase-uf" />
          </div>
          <div data-campo-pendente="municipio" data-testid="produtor-municipio"><Rotulo texto="Município" />
            <SearchableSelect value={form.municipio} onValueChange={v => set('municipio', v)} semTodos allValue="" dense nomeInteiro
              allLabel={!form.uf.trim() ? 'escolha a UF primeiro' : lendoMunicipios ? 'lendo os municípios…' : 'busque o município'}
              placeholder={!form.uf.trim() ? 'escolha a UF primeiro' : lendoMunicipios ? 'lendo os municípios…' : 'busque o município'}
              disabled={!form.uf.trim()} options={opcoesMunicipio}
              triggerClassName={cn(CAMPO_DA_FICHA, falta('municipio') || (form.municipio.trim() && !lendoMunicipios && !casouNaTabela) ? AMBAR : '')} />
            <FraseDoCampo texto={frases.municipio} testid="produtor-frase-municipio"
              info={erroMunicipios ? 'não consegui ler a tabela do IBGE: tente de novo' : form.municipio.trim() && !lendoMunicipios && municipios.length > 0 && !casouNaTabela ? 'não está na tabela do IBGE: escolha da lista' : null} />
          </div>
        </div>
      </BlocoFormulario>
      <p className="text-[10px] text-muted-foreground">CPF/CNPJ e nome são obrigatórios. O resto falta como aviso ("cadastro incompleto"): nada é bloqueado.</p>
    </div>
  );
}

const rotuloDaCondicao = (v: string): string => { const c = CONDICOES_IBS.find(x => x === v); return c ? ROTULO_CONDICAO_IBS[c] : v; };

/* ── Fiscal e Reforma ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
export function AbaFiscal({ titular, clienteId, form, set, previa, frases = {} }: {
  titular: Titular; clienteId: string; form: FormTitular; set: SetForm; previa: Previa; frases?: Frases;
}) {
  const api = useProdutoresApi();
  const hoje = hojeLocal();
  const { data: historico = [], isLoading } = useHistoricoDaCondicao(clienteId, titular.id);
  const [condicao, setCondicao] = useState<CondicaoIbs>(titular.condicao_ibs?.condicao ?? 'contribuinte_pelo_limite');
  const [mes, setMes] = useState<string | null>(hoje.slice(0, 7));
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const pf = soDocumento(titular.documento).length === 11;
  const regimes: RegimeIr[] = pf ? ['pf_atividade_rural'] : ['pj_presumido', 'pj_real', 'pj_simples'];
  const ehProdutor = titular.papel === 'produtor';

  const gravarCondicao = async () => {
    if (!mes) { setErro('Informe desde quando vale a condição.'); return; }
    if (motivo.trim().length < 3) { setErro('Diga o motivo (pelo menos 3 letras).'); return; }
    setErro(await previa(`${titular.nome} · condição no IBS/CBS`,
      s => api.gravarCondicao(titular.id, inicioDoMes(mes), condicao, motivo.trim(), s)));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5" data-testid="produtor-aba-fiscal">
      <BlocoFormulario titulo="Condição e limites">
        <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,1fr)_170px]')}>
          <div data-campo-pendente="condicao_ibs" className={cn('rounded', frases.condicao_ibs && AMBAR)}>
            <div className="flex items-center"><Rotulo texto="Condição no IBS/CBS" obrig className="mb-0.5" />
              <Info texto="Em 2027 o caso padrão é CONTRIBUINTE. Não contribuinte é a exceção: receita do ano anterior abaixo de R$ 3,6 mi (somando as PJs agropecuárias em que tem participação) e só se o produtor escolher; quem é não contribuinte pode optar por ser contribuinte (vale no mês seguinte e não volta no ano)." /></div>
            <Segmentado altura={24} fonte={10} valor={condicao} onEscolher={v => { setCondicao(v); setErro(null); }}
              opcoes={CONDICOES_IBS.map(c => ({ valor: c, rotulo: ROTULO_CONDICAO_IBS[c], desabilitada: !ehProdutor, title: ehProdutor ? undefined : 'a condição no IBS/CBS é só do produtor' }))} />
          </div>
          <div>
            <Rotulo texto="Desde (mês)" />
            <span className={MES_NA_REGUA}><CampoDoMes valor={mes} onMudar={v => { setMes(v); setErro(null); }} anos={anosDasVersoes(hoje)} anoDeReferencia={Number(hoje.slice(0, 4))} testid="produtor-condicao-mes" /></span>
          </div>
        </div>
        <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-[minmax(0,1fr)_170px] items-end')}>
          <div>
            <Rotulo texto="Motivo da condição" />
            <Input value={motivo} onChange={e => { setMotivo(e.target.value); setErro(null); }} disabled={!ehProdutor} placeholder="ex.: receita do ano anterior acima do limite"
              className={cn(CAMPO_DA_FICHA, erro && 'border-destructive')} data-testid="produtor-condicao-motivo" />
          </div>
          <Button size="sm" variant="outline" className={BOTAO_DA_FICHA} disabled={!ehProdutor} onClick={() => void gravarCondicao()} data-testid="produtor-condicao-gravar"
            title={ehProdutor ? 'mostra a prévia antes de gravar' : 'a condição no IBS/CBS é só do produtor'}>Gravar condição…</Button>
        </div>
        {/* a recusa (vermelho) passa na frente; sem ela, a pendência do banco (âmbar) no mesmo lugar reservado */}
        <p className={cn('mt-0.5 h-[13px] truncate text-[10px]', erro ? 'text-destructive' : 'text-amber-700')} title={erro ?? frases.condicao_ibs}
          data-testid="produtor-frase-condicao">{erro ?? frases.condicao_ibs ?? ''}</p>
        <div className={cn(GRADE_FORMULARIO, 'mt-0.5 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]')}>
          <div data-campo-pendente="regime_ir">
            <Rotulo texto="Regime do IR" />
            <div className={cn('rounded', frases.regime_ir && AMBAR)}>
              <Segmentado altura={24} fonte={10} valor={form.regime_ir || '__nenhum'} onEscolher={v => set('regime_ir', v === '__nenhum' ? '' : v)} opcoes={[
                ...regimes.map(r => ({ valor: r, rotulo: ROTULO_REGIME[r] })),
              ]} />
            </div>
            <FraseDoCampo texto={frases.regime_ir} testid="produtor-frase-regime" />
          </div>
          <div>
            <div className="flex items-center"><Rotulo texto="Receita (limite R$ 3,6 mi)" className="mb-0.5" /><Info texto="Chega com o Resumo fiscal, que lê o livro caixa por produtor (próxima onda). Até lá, sem número." /></div>
            {/* PROD-CAMPOS-01: texto que só informa fica SEM caixa (não parece campo) */}
            <div className={cn(CAMPO_DA_FICHA, 'flex items-center text-muted-foreground')} data-testid="produtor-receita-limite">—</div>
          </div>
          <div>
            <div className="flex items-center"><Rotulo texto="LCDPR (R$ 4,8 mi)" className="mb-0.5" /><Info texto="Acima de R$ 4,8 mi de receita bruta no ano, o LCDPR é obrigatório. O número chega com o Resumo fiscal." /></div>
            <div className={cn(CAMPO_DA_FICHA, 'flex items-center text-muted-foreground')}>—</div>
          </div>
        </div>
      </BlocoFormulario>
      <div className={cn(QUADRO_FICHA, 'flex-1')}>
        <table className="w-full table-fixed border-collapse">
          <colgroup><col /><col style={{ width: 70 }} /><col style={{ width: 70 }} /><col /></colgroup>
          <thead className="text-primary-foreground"><tr><th className={TH_FICHA}>Histórico da condição</th><th className={TH_FICHA}>De</th><th className={TH_FICHA}>Até</th><th className={TH_FICHA}>Motivo</th></tr></thead>
          <tbody>
            {historico.map(h => (
              <tr key={h.id} className="border-b border-border/40">
                <td className={TD_REGUA_TEXTO}>{rotuloDaCondicao(h.condicao)}</td>
                <td className={cn(TD_REGUA_NUM, 'text-left')}>{mesBR(h.vigencia_inicio)}</td>
                <td className={cn(TD_REGUA_NUM, 'text-left')}>{mesBR(h.vigencia_fim)}</td>
                <td className={TD_REGUA_TEXTO} title={h.motivo}>{h.motivo}</td>
              </tr>
            ))}
            {historico.length === 0 && <tr><td colSpan={4} className={cn(TD_REGUA, 'py-3 text-center text-muted-foreground')}>{isLoading ? 'Carregando…' : 'sem condição gravada'}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Contas bancárias ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
export function AbaContas({ titular, contas, previa }: { titular: Titular; contas: readonly ContaDoCliente[]; previa: Previa }) {
  const api = useProdutoresApi();
  const [erro, setErro] = useState<string | null>(null);
  const doc = soDocumento(titular.documento);
  const ligar = async (c: ContaDoCliente, titularId: string | null) =>
    setErro(await previa(`${c.nome} · titular da conta`, s => api.gravarContaTitular(c.id, titularId, s)));
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1" data-testid="produtor-aba-contas">
      <div className={cn(QUADRO_FICHA, 'flex-1')}>
        <table className="w-full table-fixed border-collapse">
          <colgroup><col /><col style={{ width: 130 }} /><col style={{ width: 190 }} /><col style={{ width: 130 }} /></colgroup>
          <thead className="text-primary-foreground"><tr>
            <th className={TH_FICHA}>Conta</th><th className={TH_FICHA}>Banco</th>
            <th className={TH_FICHA}><span className="inline-flex items-center">Titular<Info texto="De quem é a conta. Só a ligação ao produtor grava o titular (o cadastro da conta mostra, não edita)." /></span></th>
            <th className={TH_FICHA} />
          </tr></thead>
          <tbody>
            {contas.map(c => {
              const minha = c.titular_documento != null && soDocumento(c.titular_documento) === doc;
              return (
                <tr key={c.id} className="border-b border-border/40" data-testid="produtor-conta">
                  <td className={TD_REGUA_TEXTO} title={c.nome}>{c.nome}</td>
                  <td className={TD_REGUA_TEXTO} title={c.banco ?? undefined}>{c.banco ?? '—'}</td>
                  <td className={cn(TD_REGUA_TEXTO, minha && 'font-semibold')} title={c.titular_nome ?? 'sem titular'}>{c.titular_nome ?? '—'}</td>
                  <td className={cn(TD_REGUA, 'text-right')}>
                    {minha
                      ? <button type="button" className="text-[10px] text-muted-foreground hover:text-destructive hover:underline" onClick={() => void ligar(c, null)}>desligar</button>
                      : <button type="button" className="text-[10px] font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
                          disabled={!titular.ativo} title={titular.ativo ? undefined : 'titular inativo'} onClick={() => void ligar(c, titular.id)}>
                          {c.titular_nome ? 'trocar para este' : 'ligar a este'}</button>}
                  </td>
                </tr>
              );
            })}
            {contas.length === 0 && <tr><td colSpan={4} className={cn(TD_REGUA, 'py-3 text-center text-muted-foreground')}>nenhuma conta ativa no cliente</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="h-[13px] shrink-0 truncate text-[10px] text-destructive" title={erro ?? undefined}>{erro ?? ''}</p>
    </div>
  );
}

/* ── Certificado digital — NOTAS-RECEITA-A1-01 F2: a aba de verdade mora em `CertificadoDoProdutor` (só metadados; o arquivo vai à borda) ── */
export function AbaCertificado({ titularId }: { titularId: string | null }) {
  if (!titularId) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-1.5" data-testid="produtor-aba-certificado">
        <p className="text-[10px] text-muted-foreground">Salve o produtor para subir o certificado digital A1 dele.</p>
      </div>
    );
  }
  return <CertificadoDoProdutor titularId={titularId} />;
}

/* ── Grupo (as PJs do produtor) ────────────────────────────────────────────────────────────────────────────────────────────── */
export function AbaGrupo({ titular, titulares, previa }: { titular: Titular; titulares: readonly Titular[]; previa: Previa }) {
  const [editando, setEditando] = useState(false);
  const docDe = useMemo(() => new Map(titulares.map(t => [t.id, t.documento_formatado])), [titulares]);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1" data-testid="produtor-aba-grupo">
      <div className={cn(QUADRO_FICHA, 'flex-1')}>
        <table className="w-full table-fixed border-collapse">
          <colgroup><col /><col style={{ width: 120 }} /><col style={{ width: 84 }} /><col style={{ width: 112 }} /><col style={{ width: 88 }} /></colgroup>
          <thead className="text-primary-foreground"><tr>
            <th className={cn(TH_FICHA, 'truncate')} title="Empresa ligada">Empresa</th><th className={TH_FICHA}>CNPJ</th><th className={TH_FICHA_NUM}>Participação</th>
            <th className={TH_FICHA}>Atividade</th><th className={TH_FICHA}>Entra no limite?</th>
          </tr></thead>
          <tbody>
            {titular.grupo.map(g => (
              <tr key={g.empresa_id} className="border-b border-border/40" data-testid="produtor-grupo-linha">
                <td className={TD_REGUA_TEXTO} title={g.empresa}>{g.empresa}</td>
                <td className={cn(TD_REGUA, 'whitespace-nowrap tabular-nums')}>{docDe.get(g.empresa_id) ?? '—'}</td>
                <td className={TD_REGUA_NUM}>{pct(g.participacao)}</td>
                <td className={TD_REGUA_TEXTO} title={g.atividade ?? undefined}>{g.atividade ?? '—'}</td>
                <td className={TD_REGUA}>{g.entra_no_limite ? 'sim' : 'não'}</td>
              </tr>
            ))}
            {titular.grupo.length === 0 && <tr><td colSpan={5} className={cn(TD_REGUA, 'py-3 text-center text-muted-foreground')}>nenhuma empresa ligada</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex h-[22px] shrink-0 items-center gap-3 text-[10px]">
        <button type="button" className="whitespace-nowrap font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline" disabled={titular.papel !== 'produtor'}
          title={titular.papel === 'produtor' ? undefined : 'o grupo é só do produtor'} onClick={() => setEditando(true)} data-testid="produtor-grupo-editar">Editar o grupo…</button>
        <span className="text-muted-foreground">o limite de R$ 3,6 mi soma as receitas das PJs agropecuárias em que o produtor tem participação</span>
      </div>
      {editando && <GrupoDialog titular={titular} titulares={titulares} previa={previa} aoFechar={() => setEditando(false)} />}
    </div>
  );
}

interface LinhaDoGrupo { empresa_id: string; participacao: number | null; atividade: string; entra_no_limite: boolean }
function GrupoDialog({ titular, titulares, previa, aoFechar }: { titular: Titular; titulares: readonly Titular[]; previa: Previa; aoFechar: () => void }) {
  const api = useProdutoresApi();
  const hoje = hojeLocal();
  const [mes, setMes] = useState<string | null>(hoje.slice(0, 7));
  const [linhasG, setLinhas] = useState<LinhaDoGrupo[]>(() => titular.grupo.map(g => ({ empresa_id: g.empresa_id, participacao: g.participacao, atividade: g.atividade ?? '', entra_no_limite: g.entra_no_limite })));
  const [erro, setErro] = useState<string | null>(null);
  const empresas = titulares.filter(t => t.tipo === 'PJ' && t.papel === 'produtor' && t.ativo && t.id !== titular.id);
  const mudar = (i: number, p: Partial<LinhaDoGrupo>) => { setLinhas(l => l.map((x, j) => (j === i ? { ...x, ...p } : x))); setErro(null); };
  const verPrevia = async () => {
    if (!mes) { setErro('Informe o mês de início.'); return; }
    if (linhasG.some(l => !l.empresa_id || !(l.participacao && l.participacao > 0))) { setErro('Escolha a empresa e a participação de cada linha.'); return; }
    const e = await previa(`${titular.nome} · grupo`, s => api.gravarGrupo(titular.id, inicioDoMes(mes),
      linhasG.map(l => ({ empresa_id: l.empresa_id, participacao: l.participacao ?? 0, atividade: l.atividade.trim(), entra_no_limite: l.entra_no_limite })), s), () => aoFechar());
    if (e) setErro(e);
  };
  return (
    <Dialog open onOpenChange={v => { if (!v) aoFechar(); }}>
      <DialogContent className="flex h-[340px] w-[640px] max-w-[calc(100vw-16px)] flex-col gap-0 overflow-hidden p-0 [&>button]:top-2 [&>button]:text-primary-foreground" data-testid="produtor-grupo-dialog">
        <div className="flex h-[34px] shrink-0 items-center bg-primary px-3 pr-10 text-primary-foreground">
          <DialogTitle className="truncate text-[10px] font-semibold">{titular.nome} · empresas do grupo</DialogTitle>
          <DialogDescription className="sr-only">A nova composição do grupo vale a partir do mês escolhido.</DialogDescription>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-1 bg-muted p-2">
          <div className="flex items-end gap-2">
            <div className="w-[170px]"><Rotulo texto="Vale a partir de (mês)" /><span className={MES_NA_REGUA}><CampoDoMes valor={mes} onMudar={setMes} anos={anosDasVersoes(hoje)} anoDeReferencia={Number(hoje.slice(0, 4))} testid="produtor-grupo-mes" /></span></div>
            <p className="pb-1.5 text-[10px] text-muted-foreground">a versão de antes termina no mês anterior; o mesmo mês corrige a versão</p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto rounded border bg-card p-1">
            {linhasG.map((l, i) => (
              <div key={i} className={cn(GRADE_FORMULARIO, 'mb-1 grid-cols-[minmax(0,1fr)_84px_140px_80px_20px] items-center')}>
                <SearchableSelect value={l.empresa_id} onValueChange={v => mudar(i, { empresa_id: v })} semTodos allLabel="empresa" allValue=""
                  options={empresas.map(t => ({ value: t.id, label: t.nome }))} triggerClassName={CAMPO_DA_FICHA} />
                <CampoNumeroComConta valor={l.participacao} onChange={v => mudar(i, { participacao: v })} percentual sufixoDentro="%" className={CAMPO_DA_FICHA} />
                <Input value={l.atividade} onChange={e => mudar(i, { atividade: e.target.value })} placeholder="atividade" className={CAMPO_DA_FICHA} />
                <Segmentado altura={24} fonte={10} valor={l.entra_no_limite ? 'sim' : 'nao'} onEscolher={v => mudar(i, { entra_no_limite: v === 'sim' })}
                  opcoes={[{ valor: 'sim', rotulo: 'sim', title: 'a receita entra no limite' }, { valor: 'nao', rotulo: 'não' }]} />
                <button type="button" className="text-muted-foreground hover:text-destructive" title="tirar esta empresa do grupo" onClick={() => setLinhas(x => x.filter((_, j) => j !== i))}><X className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            {linhasG.length === 0 && <p className="py-2 text-center text-[10px] text-muted-foreground">sem empresas: a partir do mês, o produtor fica sem grupo</p>}
            <button type="button" className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
              disabled={empresas.length === 0} title={empresas.length ? undefined : 'cadastre a empresa (CNPJ, papel produtor) antes'}
              onClick={() => setLinhas(x => [...x, { empresa_id: '', participacao: null, atividade: '', entra_no_limite: true }])}><Plus className="h-3 w-3" /> empresa</button>
          </div>
          <p className="h-[13px] shrink-0 truncate text-[10px] text-destructive" title={erro ?? undefined}>{erro ?? ''}</p>
        </div>
        <div className="flex h-[40px] shrink-0 items-center justify-end gap-2 border-t bg-card px-3">
          <Button variant="outline" size="sm" className={cn(BOTAO_DA_FICHA)} onClick={aoFechar}>Voltar</Button>
          <Button size="sm" className={cn(BOTAO_DA_FICHA)} onClick={() => void verPrevia()} data-testid="produtor-grupo-previa">Ver prévia</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
