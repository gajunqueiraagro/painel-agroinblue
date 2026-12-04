/**
 * VALIDADORES-UNICOS — CEP: máscara 00000-000, 8 dígitos, e a CONSULTA que preenche município/UF (BrasilAPI, o mesmo serviço da consulta de
 * CNPJ do Fornecedor). Falhou, demorou ou não achou = nulo e o campo segue MANUAL (nunca trava o cadastro).
 */
import { ehUfOficial } from './uf';

const so = (t: string | null | undefined) => (t ?? '').replace(/\D/g, '');
export const mascararCep = (texto: string): string => { const d = so(texto).slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; };
export const fraseDoCep = (texto: string | null | undefined): string | null => {
  const d = so(texto);
  return !d ? null : d.length !== 8 ? 'CEP tem 8 dígitos (00000-000)' : null;
};

export interface CepAchado { municipio: string; uf: string; bairro: string | null; logradouro: string | null }
type Busca = (url: string, init: { signal: AbortSignal }) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export async function consultarCep(texto: string, busca: Busca = (u, i) => fetch(u, i), tempoMs = 4000): Promise<CepAchado | null> {
  const d = so(texto);
  if (d.length !== 8) return null;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), tempoMs);
  try {
    const r = await busca(`https://brasilapi.com.br/api/cep/v2/${d}`, { signal: ctl.signal });
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || typeof j !== 'object') return null;
    const txt = (k: string) => { const v: unknown = Reflect.get(j, k); return typeof v === 'string' && v.trim() ? v.trim() : null; };
    const municipio = txt('city'); const uf = (txt('state') ?? '').toUpperCase();
    if (!municipio || !ehUfOficial(uf)) return null;
    return { municipio, uf, bairro: txt('neighborhood'), logradouro: txt('street') };
  } catch { return null; } finally { clearTimeout(t); }
}
