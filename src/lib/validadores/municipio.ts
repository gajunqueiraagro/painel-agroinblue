/** CADASTROS-PADRAO-01 · MUNICIPIO PROFISSIONAL (Gabriel 15:23) — o município de TODO endereço é o da tabela oficial do IBGE
 *  (`municipios_ibge`, por versão no banco; nada de API na hora de digitar). UF primeiro; o município se escolhe só entre os daquela UF.
 *  A regra de casar um nome (o do CEP, o já gravado) com a tabela é ESTA, sem acento e sem maiúscula — a MESMA do gatilho do banco
 *  (`_fn_titular_municipio_ibge`, `_fn_normalizar_texto`): casou = o nome oficial e o código; não casou = nulo (conferir, nunca chute). */
import { normalizarParaBusca } from '@/lib/texto/busca';

export interface MunicipioIbge { cod_ibge: string; nome: string; uf: string }

export function municipioDaTabela(nome: string | null | undefined, lista: readonly MunicipioIbge[]): MunicipioIbge | null {
  const alvo = normalizarParaBusca(nome).trim();
  if (!alvo) return null;
  return lista.find(m => normalizarParaBusca(m.nome).trim() === alvo) ?? null;
}

/** as opções do seletor: os da UF; o nome gravado que NÃO está na tabela aparece no topo, dito ("não está na tabela do IBGE") — nunca some */
export function opcoesDoMunicipio(atual: string, lista: readonly MunicipioIbge[]): Array<{ value: string; label: string }> {
  const opcoes = lista.map(m => ({ value: m.nome, label: m.nome }));
  const a = atual.trim();
  if (!a || municipioDaTabela(a, lista)) return opcoes;
  /* lista vazia (lendo, erro, UF sem leitura) não acusa nada: o gravado aparece como está */
  return [{ value: a, label: lista.length ? `${a} · não está na tabela do IBGE` : a }, ...opcoes];
}
