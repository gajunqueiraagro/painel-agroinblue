/** CONTADOR-CONTATOS-01 — o escritório e os contatos do cliente: ler, e gravar SÓ depois da prévia (simular → gravar); estado só depois que grava. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { contabilApi, type ContabilApi } from '@/lib/contabil/contabilApi';
import type { DadosContabil } from '@/lib/contabil/contabil';

export function useContabilidade(clienteId: string | null, api: ContabilApi = contabilApi) {
  const [dados, setDados] = useState<DadosContabil | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);

  const recarregar = useCallback(async () => {
    if (!clienteId) { setDados(null); return; }
    const r = await api.ler(clienteId);
    if (!vivo.current) return;
    if (r.ok === false) { setErro(r.erro); return; }
    setDados(r.dados); setErro(null);
  }, [clienteId, api]);
  useEffect(() => { setDados(null); setErro(null); void recarregar(); }, [recarregar]);

  /** a prévia (simular) e depois a gravação; devolve a frase de recusa ou null */
  const comPrevia = useCallback(async (f: (simular: boolean) => Promise<{ ok: true } | { ok: false; erro: string }>): Promise<string | null> => {
    if (ocupado) return 'Espere o gesto anterior terminar.';
    setOcupado(true);
    try {
      const p = await f(true);
      if (p.ok === false) return p.erro;
      const g = await f(false);
      if (g.ok === false) return g.erro;
      await recarregar();
      return null;
    } finally { if (vivo.current) setOcupado(false); }
  }, [ocupado, recarregar]);

  const gravarEscritorio = useCallback((campos: Record<string, unknown>) =>
    clienteId ? comPrevia((s) => api.gravarEscritorio(clienteId, campos, s)) : Promise.resolve('Escolha o cliente.'), [clienteId, api, comPrevia]);
  const gravarContato = useCallback((id: string | null, campos: Record<string, unknown>) =>
    clienteId ? comPrevia((s) => api.gravarContato(clienteId, id, campos, s)) : Promise.resolve('Escolha o cliente.'), [clienteId, api, comPrevia]);

  return { dados, erro, ocupado, recarregar, gravarEscritorio, gravarContato };
}
