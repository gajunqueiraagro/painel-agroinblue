/**
 * CONTA-TITULAR-LIVRE (Chat 04/12 14:56 — o bug que travava o cadastro da Santa Rita): o titular da CONTA é escolhido LIVREMENTE entre as pessoas
 * do cliente (Cadastros › Produtores: produtor OU terceiro) ou "outro titular" (nome + CPF/CNPJ válidos, que vira um terceiro do cadastro).
 * Nunca forçado do produtor "padrão". O banco é o dono: o titular da conta só se grava por `fn_fiscal_conta_titular_gravar` (a trava
 * `trg_fiscal_conta_titular_um_dono` recusa o texto solto — era a recusa que o modal batia); o terceiro novo nasce por `fn_fiscal_titular_gravar`.
 * Puro: sem React e sem rede.
 */
import { chaveDoDocumento, validarDocumento } from '@/lib/fornecedores/documentoFiscal';

export interface PessoaDoCliente { id: string; nome: string; documento: string; papel: string; ativo: boolean }
export type EscolhaDoTitular =
  | { modo: 'nenhum' }
  | { modo: 'cadastro'; titularId: string }
  | { modo: 'outro'; nome: string; documento: string };

/** o titular de hoje da conta, na lista do cadastro (pelo documento); fora da lista = "outro" com o que está gravado; sem nada = nenhum */
export function titularInicial(conta: { titular_nome?: string | null; titular_documento?: string | null } | null, pessoas: readonly PessoaDoCliente[]): EscolhaDoTitular {
  const doc = chaveDoDocumento(conta?.titular_documento ?? '');
  if (!doc && !(conta?.titular_nome ?? '').trim()) return { modo: 'nenhum' };
  const p = pessoas.find(x => chaveDoDocumento(x.documento) === doc);
  return p ? { modo: 'cadastro', titularId: p.id } : { modo: 'outro', nome: (conta?.titular_nome ?? '').trim(), documento: conta?.titular_documento ?? '' };
}

/** a frase do que falta/está errado no "outro titular" (nula = pode gravar) */
export function fraseDoTitular(e: EscolhaDoTitular): string | null {
  if (e.modo !== 'outro') return null;
  if (!e.nome.trim()) return 'Informe o nome do titular.';
  if (!chaveDoDocumento(e.documento)) return 'Informe o CPF ou o CNPJ do titular.';
  const v = validarDocumento(e.documento);
  return v.valido ? null : v.motivo;
}

export type PlanoDoTitular =
  | { passo: 'nada' }
  | { passo: 'vincular'; titularId: string | null }
  | { passo: 'criar_e_vincular'; nome: string; documento: string };

const iguais = (a: EscolhaDoTitular, b: EscolhaDoTitular): boolean =>
  a.modo === b.modo && (a.modo === 'nenhum'
    || (a.modo === 'cadastro' && b.modo === 'cadastro' && a.titularId === b.titularId)
    || (a.modo === 'outro' && b.modo === 'outro' && a.nome.trim() === b.nome.trim() && chaveDoDocumento(a.documento) === chaveDoDocumento(b.documento)));

/** o que fazer ao gravar: nada (não mudou), vincular (uma pessoa do cadastro, ou nenhuma), ou criar o terceiro e vincular. O "outro" com o
 *  documento de alguém que JÁ está no cadastro vira esse alguém (nunca um terceiro repetido). */
export function planoDoTitular(antes: EscolhaDoTitular, depois: EscolhaDoTitular, pessoas: readonly PessoaDoCliente[]): PlanoDoTitular {
  if (iguais(antes, depois)) return { passo: 'nada' };
  if (depois.modo === 'nenhum') return { passo: 'vincular', titularId: null };
  if (depois.modo === 'cadastro') return { passo: 'vincular', titularId: depois.titularId };
  const ja = pessoas.find(p => chaveDoDocumento(p.documento) === chaveDoDocumento(depois.documento));
  return ja ? { passo: 'vincular', titularId: ja.id } : { passo: 'criar_e_vincular', nome: depois.nome.trim(), documento: depois.documento };
}

/** a linha do seletor: "Nome · CPF ***.982.247-** · produtor" (o CPF mascarado; o CNPJ inteiro) */
export function rotuloDaPessoa(p: PessoaDoCliente): string {
  const d = chaveDoDocumento(p.documento);
  const doc = d.length === 11 ? `CPF ***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : d.length === 14 ? `CNPJ ${validarDocumento(d).formatado || d}` : '';
  return [p.nome, doc, p.papel === 'terceiro' ? 'terceiro' : 'produtor'].filter(Boolean).join(' · ');
}
