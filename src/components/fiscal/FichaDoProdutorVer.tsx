/**
 * CADASTROS-PADRAO-01 (mock aprovado, Gabriel 15:42; Chat 15:48 "abas iguais nos 2 modos") — o modo VER da Identificação do Produtor: ficha
 * de banco (rótulo cinza + valor, seções com linha fina), a MESMA peça de Contas (`FichaVer`). Só LÊ o formulário que a ficha já montou
 * (`formDoTitular`) e as pendências do BANCO (`frasesPorCampo`): o campo que o banco diz que falta aparece como "falta" (laranja), o opcional
 * vazio não é desenhado. O município mostra o código IBGE pela tabela oficial (a mesma regra do gatilho do banco); fora dela = dito.
 */
import { SecaoDaFicha, type ItemDaFicha } from '@/components/cadastro/FichaVer';
import { useMunicipiosDaUf } from '@/hooks/useMunicipiosDaUf';
import { municipioDaTabela } from '@/lib/validadores/municipio';
import { ROTULO_REGIME, tipoDoDocumento, type FormTitular } from '@/lib/fiscal/produtores';
import type { CampoPendente } from '@/lib/fiscal/pendenciasDoProdutor';

const dataBr = (iso: string): string => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : iso);
const juntar = (...p: Array<string | null | undefined>): string => p.map(x => (x ?? '').trim()).filter(Boolean).join(' · ');
const ROTULO_PREFERENCIA: Record<string, string> = { email: 'e-mail', whatsapp: 'WhatsApp' };

export function FichaDoProdutorVer({ form, frases, municipiosDaUf = useMunicipiosDaUf }: {
  form: FormTitular; frases: Partial<Record<CampoPendente, string>>;
  /** os municípios da UF (injetável: o teste não vai ao banco) */
  municipiosDaUf?: typeof useMunicipiosDaUf;
}) {
  const { municipios, carregando } = municipiosDaUf(form.uf);
  const tipo = tipoDoDocumento(form.documento);
  const pj = tipo === 'PJ';
  const f = (c: CampoPendente) => !!frases[c];
  const doIbge = form.municipio.trim() ? municipioDaTabela(form.municipio, municipios) : null;
  const ibge = !form.municipio.trim() || carregando || municipios.length === 0 ? null
    : doIbge ? { texto: `IBGE ${doIbge.cod_ibge}`, fora: false } : { texto: 'não está na tabela do IBGE', fora: true };

  const quemE: ItemDaFicha[] = [
    { rotulo: 'Nome completo', valor: form.nome, span: 2, testId: 'ver-produtor-nome' },
    { rotulo: 'Nome de uso', valor: form.nome_uso, testId: 'ver-produtor-nome-uso' },
    { rotulo: pj ? 'CNPJ' : 'CPF', valor: form.documento, numero: true, testId: 'ver-produtor-documento' },
    { rotulo: 'Nascimento', valor: form.nascimento ? dataBr(form.nascimento) : '', data: true, falta: !pj && f('nascimento'), testId: 'ver-produtor-nascimento' },
    { rotulo: 'Papel', valor: form.papel === 'terceiro' ? 'terceiro' : 'produtor', testId: 'ver-produtor-papel' },
    { rotulo: 'CNPJ do estabelecimento', valor: form.cnpj_produtor, numero: true, testId: 'ver-produtor-cnpj-estab' },
    { rotulo: 'Regime do IR', valor: form.regime_ir ? ROTULO_REGIME[form.regime_ir] : '', falta: f('regime_ir'), testId: 'ver-produtor-regime' },
  ];
  const contatos: ItemDaFicha[] = [
    /* o termo do Open Finance da PF vai ao e-mail pessoal e ao celular do titular: vazios = "falta" (sempre à vista); na PJ, quem recebe é o representante */
    { rotulo: 'E-mail pessoal', valor: form.email_pessoal, falta: f('email_pessoal') || !pj, span: 2, testId: 'ver-produtor-email-pessoal' },
    { rotulo: 'Celular / WhatsApp', valor: form.celular, numero: true, falta: !pj, testId: 'ver-produtor-celular' },
    { rotulo: 'Telefone fixo', valor: form.telefone_fixo, numero: true, testId: 'ver-produtor-fixo' },
    { rotulo: 'Preferência', valor: ROTULO_PREFERENCIA[form.contato_preferencia] ?? '', testId: 'ver-produtor-preferencia' },
    { rotulo: 'Contato alternativo', valor: juntar(form.contato_alt_nome, form.contato_alt_relacao, form.contato_alt_celular, form.contato_alt_email),
      span: 3, testId: 'ver-produtor-contato-alt' },
  ];
  const representante: ItemDaFicha[] = [
    { rotulo: 'Nome', valor: form.rep_nome, falta: f('rep_nome'), span: 2, testId: 'ver-produtor-rep-nome' },
    { rotulo: 'CPF', valor: form.rep_cpf, numero: true, falta: f('rep_nome'), testId: 'ver-produtor-rep-cpf' },
    { rotulo: 'Cargo', valor: form.rep_cargo, testId: 'ver-produtor-rep-cargo' },
    { rotulo: 'E-mail', valor: form.rep_email, falta: f('rep_nome'), span: 2, testId: 'ver-produtor-rep-email' },
    { rotulo: 'Celular', valor: form.rep_celular, numero: true, testId: 'ver-produtor-rep-celular' },
  ];
  const endereco: ItemDaFicha[] = [
    { rotulo: 'Logradouro · nº', valor: juntar(form.endereco, form.numero), falta: f('endereco') || f('numero'), span: 2, testId: 'ver-produtor-logradouro' },
    { rotulo: 'Bairro', valor: form.bairro, falta: f('bairro'), testId: 'ver-produtor-bairro' },
    { rotulo: 'CEP', valor: form.cep, numero: true, falta: f('cep'), testId: 'ver-produtor-cep' },
    { rotulo: 'Município · UF', valor: juntar(form.municipio, form.uf), falta: f('municipio') || f('uf'), span: 2, testId: 'ver-produtor-municipio',
      conteudo: form.municipio.trim() || form.uf.trim() ? (
        <>
          {juntar(form.municipio, form.uf)}
          {ibge && <span className={ibge.fora ? ' text-orange-700 dark:text-orange-400' : ' text-muted-foreground'} data-testid="ver-produtor-ibge"> ({ibge.texto})</span>}
        </>
      ) : undefined },
  ];
  const ies = form.ies.filter(i => i.ie.trim()).map(i => `${i.uf} ${i.ie}`).join(' · ');

  return (<>
    <SecaoDaFicha titulo="Quem é" itens={quemE} testId="ver-produtor-quem" />
    <SecaoDaFicha titulo="Contatos pessoais" dica="quem recebe o termo do Open Finance e os avisos" itens={contatos} testId="ver-produtor-contatos"
      vazia="nenhum contato pessoal (na PJ, o termo do Open Finance vai ao representante legal)" />
    {pj && <SecaoDaFicha titulo="Representante legal" dica="quem assina o termo e os contratos" itens={representante} testId="ver-produtor-representante" />}
    <SecaoDaFicha titulo="Contato fiscal" itens={[{ rotulo: 'E-mail das notas (contador)', valor: form.email_fiscal, falta: f('email_fiscal'), span: 2,
      testId: 'ver-produtor-email-fiscal' }]} testId="ver-produtor-fiscal" />
    <SecaoDaFicha titulo="Endereço fiscal" dica="vai para a nota, a TecnoSpeed e o LCDPR" itens={endereco} testId="ver-produtor-endereco" />
    <SecaoDaFicha titulo="Inscrições estaduais" itens={[{ rotulo: 'UF e número', valor: ies, falta: f('ies'), span: 4, numero: true,
      testId: 'ver-produtor-ies' }]} testId="ver-produtor-ies-bloco" />
  </>);
}
