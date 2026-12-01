/**
 * ANEXO-DUPLICATA-01 (Gabriel 30/11 11:11) — dados SINTÉTICOS:
 *   E1 a espécie sugerida pelo nome: só a cobrança ("duplicata"/"boleto" = Boleto); recibo e comprovante NUNCA sem leitura; o resto "Outro"
 *   E2 o gravador da Caixa AVISA a lista com o id do lançamento depois de gravar (o clipe relê); 'já estava' e erro não avisam
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';

const B = vi.hoisted(() => ({ notificar: vi.fn(), erro: null as null | { code: string; message: string } }));
vi.mock('@/hooks/useFinanceiroV2', () => ({ notificarLancamentosMudaram: B.notificar }));
vi.mock('@/integrations/supabase/client', () => {
  const cadeia: Record<string, unknown> = {};
  for (const m of ['select', 'eq']) cadeia[m] = () => cadeia;
  cadeia.then = (ok: (x: { count: number; error: null }) => unknown) => Promise.resolve({ count: 0, error: null }).then(ok);
  return { supabase: { from: () => cadeia, rpc: async () => ({ data: null, error: B.erro }) } };
});

import { especieSugeridaPeloNome } from './especiePeloNome';
import { caixaApiDoBanco } from './caixaApi';

beforeEach(() => { B.notificar.mockReset(); B.erro = null; });

describe('ANEXO-DUPLICATA-01', () => {
  it('E1 a espécie pelo nome', () => {
    expect(especieSugeridaPeloNome('Duplicata101 - 787184-2 - 01 Empresa 3.pdf')).toBe('boleto');
    expect(especieSugeridaPeloNome('Boleto787184.pdf')).toBe('boleto');
    expect(especieSugeridaPeloNome('Recibo de pagamento.pdf')).toBe('outro');
    expect(especieSugeridaPeloNome('Comprovante PIX.pdf')).toBe('outro');
    expect(especieSugeridaPeloNome(null)).toBe('outro');
  });
  it('E2 gravou = avisa a lista com o id; recusou = não avisa', async () => {
    const doc = { especie: 'boleto' as const, nome: 'b.pdf', url: 'c/b.pdf', tamanhoBytes: 10 };
    expect((await caixaApiDoBanco.registrarDocumento('cli', 'lanc-1', doc)).ok).toBe(true);
    expect(B.notificar).toHaveBeenCalledWith('cli', null, ['lanc-1']);
    B.notificar.mockReset(); B.erro = { code: 'P0001', message: 'recusado' };
    expect((await caixaApiDoBanco.registrarDocumento('cli', 'lanc-1', { ...doc, especie: 'outro' })).ok).toBe(false);
    expect(B.notificar).not.toHaveBeenCalled();
  });
});
