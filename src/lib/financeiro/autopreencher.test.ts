/** Chat 29/11 11:09 — o autopreencher do navegador não entra nos filtros (o filtro Produto do NJ abria com um e-mail salvo no Chrome). */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { textoDeFiltroDoOperador } from '@/lib/financeiro/filtrosListaV2';

const ler = (p: string) => readFileSync(p, 'utf8');
describe('autopreencher', () => {
  it('A1 todo campo de SENHA fora da tela de entrar é "new-password" (o "off" o Chrome ignora em senha e trata a página como login)', () => {
    for (const p of ['src/components/financeiro-v2/CaixaDeBoletosDialog.tsx', 'src/components/fiscal/CertificadoDoProdutor.tsx',
      'src/components/MasterUnlockDialog.tsx', 'src/pages/AcessosTab.tsx']) {
      const s = ler(p);
      expect(s, p).not.toMatch(/type="password"[^>]*autoComplete="off"/);
      expect(s, p).toMatch(/autoComplete="new-password"/);
    }
  });
  it('A2 os filtros Produto e Documento têm name próprio e autoComplete off', () => {
    const s = ler('src/pages/FinanceiroV2Tab.tsx');
    expect(s.match(/name="filtro-produto" autoComplete="off"/g)).toHaveLength(2);
    expect(s.match(/name="filtro-documento" autoComplete="off"/g)).toHaveLength(2);
  });
  it('A3 a memória da lista não restaura um e-mail num filtro de texto (o resto volta igual)', () => {
    expect(textoDeFiltroDoOperador('eurico_x@terra.com.br')).toBe('');
    expect(textoDeFiltroDoOperador('ração')).toBe('ração');
    expect(textoDeFiltroDoOperador(undefined)).toBe('');
  });
});
