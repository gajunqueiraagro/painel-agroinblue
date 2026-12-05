/**
 * OF-OAUTH-01 · o botão "Testar conexão" da saída com IP fixo (Gabriel 19:27) — SÓ o admin. Chama a borda `openfinance-saida-sonda` com
 * { modo: "conectividade" } (a Lambda chama o /oauth/token da TecnoSpeed SEM credencial e devolve só o status) e mostra o resultado em UMA linha
 * de 26 px: Conectado / Bloqueado / Sem resposta + a data/hora; a frase da borda no title. Nada se desloca (larguras reservadas).
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { quandoDoTeste, resultadoDoTeste, type ResultadoDoTeste } from '@/lib/openfinance/testarConexao';

export function TestarConexaoSaida() {
  const [testando, setTestando] = useState(false);
  const [r, setR] = useState<{ res: ResultadoDoTeste; quando: string } | null>(null);
  const testar = async () => {
    if (testando) return;
    setTestando(true);
    try {
      const { data, error } = await supabase.functions.invoke('openfinance-saida-sonda', { body: { modo: 'conectividade' } });
      setR({ res: resultadoDoTeste(error ? null : data), quando: quandoDoTeste(new Date()) });
    } catch {
      setR({ res: resultadoDoTeste(null), quando: quandoDoTeste(new Date()) });
    } finally { setTestando(false); }
  };
  return (
    <div className="flex h-[26px] flex-none items-center gap-2 rounded-md border px-2 text-[10px]" data-testid="of-testar-conexao">
      <span className="w-[150px] flex-none font-medium">Saída com IP fixo</span>
      <Button size="sm" variant="outline" className="h-[22px] w-[112px] flex-none px-2 text-[10px]" disabled={testando} onClick={() => void testar()}
        data-testid="of-testar-conexao-botao">{testando ? 'Testando…' : 'Testar conexão'}</Button>
      <span className={`min-w-0 flex-1 truncate font-semibold ${r ? r.res.classe : 'text-muted-foreground'}`} title={r?.res.frase ?? ''} data-testid="of-testar-conexao-resultado">
        {r ? `● ${r.res.rotulo}` : '—'}
      </span>
      <span className="w-[112px] flex-none text-right text-[10px] tabular-nums text-muted-foreground" data-testid="of-testar-conexao-quando">{r?.quando ?? ''}</span>
    </div>
  );
}
