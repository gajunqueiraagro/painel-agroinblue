/** CONTADOR-CONTATOS-01 — uma porta do banco em MEMÓRIA (testes e bancada; dados FICTÍCIOS). Grava de verdade na memória (prévia não grava). */
import type { ContabilApi } from './contabilApi';
import type { DadosContabil } from './contabil';

export const AREAS_FICTICIAS = [
  { codigo: 'fiscal', rotulo: 'Fiscal / Notas e GTA', ordem: 1, ativo: true }, { codigo: 'folha', rotulo: 'Folha de pagamento / eSocial', ordem: 2, ativo: true },
  { codigo: 'rebanho', rotulo: 'Rebanho / declaração ao órgão', ordem: 3, ativo: true }, { codigo: 'ir', rotulo: 'IR / ITR / LCDPR', ordem: 4, ativo: true },
  { codigo: 'contabil', rotulo: 'Contábil / balanço', ordem: 5, ativo: true }, { codigo: 'geral', rotulo: 'Geral', ordem: 6, ativo: true },
];

export function contabilEmMemoria(inicial: DadosContabil): ContabilApi & { estado: () => DadosContabil } {
  let d: DadosContabil = structuredClone(inicial);
  let n = 0;
  return {
    estado: () => d,
    ler: async () => ({ ok: true, dados: structuredClone(d) }),
    gravarEscritorio: async (_c, x, simular) => {
      if (typeof x.nome !== 'string' || !x.nome.trim()) return { ok: false, erro: 'Informe o nome do escritório.' };
      if (!simular) {
        const s = (k: string) => (typeof x[k] === 'string' && String(x[k]).trim() ? String(x[k]).trim() : null);
        d = { ...d, escritorio: { nome: x.nome.trim(), documento: s('documento'), crc: s('crc'), email: s('email'), fone: s('fone'), cidade: s('cidade'), uf: s('uf') } };
      }
      return { ok: true, dados: true };
    },
    gravarContato: async (_c, id, x, simular) => {
      if (typeof x.nome !== 'string' || !x.nome.trim()) return { ok: false, erro: 'Informe o nome do contato.' };
      const email = typeof x.email === 'string' && x.email.trim() ? x.email.trim().toLowerCase() : null;
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, erro: 'E-mail do contato inválido.' };
      if (!simular) {
        const areas = Array.isArray(x.areas) ? x.areas.filter((a): a is string => typeof a === 'string') : [];
        const fone = typeof x.fone === 'string' ? x.fone.replace(/\D/g, '') || null : null;
        const novo = { id: id ?? `ct-${++n}`, nome: x.nome.trim(), email, fone, areas, ativo: x.ativo !== false };
        d = { ...d, contatos: id ? d.contatos.map((c) => (c.id === id ? novo : c)) : [...d.contatos, novo] };
      }
      return { ok: true, dados: true };
    },
  };
}

/** a bancada de tela (SINTÉTICO): um escritório e três contatos, um inativo e um sem e-mail */
export const CONTABIL_DA_BANCADA = {
  escritorio: { nome: 'Escritório Sintético de Contabilidade Rural Ltda', documento: null, crc: 'MS-000000/O', email: 'contato@escritorio.test', fone: '6733330000', cidade: 'Cidade Sintética', uf: 'MS' },
  areas: AREAS_FICTICIAS,
  contatos: [
    { id: 'c1', nome: 'Fulano de Tal Sobrenome Comprido', email: 'fulano.de.tal@escritorio-de-contabilidade.test', fone: '67999990000', areas: ['rebanho', 'ir'], ativo: true },
    { id: 'c2', nome: 'Beltrano', email: 'beltrano@escritorio.test', fone: null, areas: ['fiscal', 'folha', 'contabil', 'geral'], ativo: true },
    { id: 'c3', nome: 'Sicrano', email: null, fone: '6733331111', areas: ['folha'], ativo: true },
    { id: 'c4', nome: 'Antigo', email: 'antigo@escritorio.test', fone: null, areas: ['rebanho'], ativo: false },
  ],
};
