/**
 * FIN-NFE-PARCELAS-01, PR 1 — a aba Documentos do "Novo lançamento", ANTES de salvar.
 *
 * A lista e o formulário são montados de verdade. A ligação com o salvar do `LancamentoV2Dialog` e
 * com o `FinanceiroV2Tab` é LIDA DA FONTE: os dois não se montam em teste (contexto, supabase,
 * dezenas de hooks) — o mesmo método de `finV2HomologFix01.test.ts`. A cadeia depois do salvar está
 * em `src/lib/financeiro/documentosPendentes.test.ts`.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: vi.fn(), from: vi.fn(), storage: { from: vi.fn() } } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
/* NOTA-NOVA-MODAL-REAL D4 — o visualizador (pdf.js) troca por um marcador: aqui se prova QUAL arquivo abre e ONDE */
vi.mock('@/components/financeiro-v2/VisualizadorDeDocumento', () => ({
  VisualizadorDeDocumento: ({ nome, onNovaAba }: { nome: string; onNovaAba: () => void }) => (
    <div data-testid="visualizador-documento">{nome}<button type="button" onClick={onNovaAba} data-testid="visualizador-nova-aba">nova aba</button></div>),
}));

import { DocumentosPendentes, apiDePendentes } from '@/components/financeiro-v2/DocumentosPendentes';
import { novoPendente, type DocumentoPendente } from '@/lib/financeiro/documentosPendentes';
import { definirFornecedoresDoLeitor } from '@/test/leitorDeFornecedoresFake';
/* FORN-SELETOR-PADRAO-01 fatia 2a — o emitente lê do leitor único (de mentira no teste) */
vi.mock('@/hooks/useFornecedoresDoCliente', async () => (await import('@/test/leitorDeFornecedoresFake')).moduloDoLeitorFake());

definirFornecedoresDoLeitor([{ id: 'f1', nome: 'St Repro' }]);

function Palco({ inicial = [], ligadoA, travado = false }: { inicial?: DocumentoPendente[]; ligadoA?: number; travado?: boolean }) {
  const [lista, setLista] = useState<DocumentoPendente[]>(inicial);
  return (
    <>
      <DocumentosPendentes pendentes={lista} onMudar={setLista} clienteId="cli"
        ligadoA={ligadoA} travado={travado} />
      <output data-testid="n">{lista.length}</output>
    </>
  );
}

describe('pendentes antes de salvar', () => {
  it('a lista A31 mostra o documento como "pendente", com a data dd/mm/aaaa (a regra da casa) e o valor à direita', () => {
    const p = novoPendente({ especie: 'nf', numero: '18112', serie: '2', dataEmissao: '2026-09-24', valorDocumento: 24052, emitenteNome: 'St Repro' },
      new File(['%PDF'], 'nfe_18112.pdf', { type: 'application/pdf' }));
    render(<Palco inicial={[p]} />);
    /* PR 2b — padrão da casa: NF no formato 000.000.000 (contrato novo; antes, "18112" cru). */
    /* NOTA-NOVA-MODAL-REAL — o número numa linha só; a série no `title` (antes "· série 2" quebrava a linha) */
    const numero = screen.getByText('000.018.112');
    expect(numero.getAttribute('title')).toBe('000.018.112 · série 2');
    const linha = numero.closest('tr');
    expect(linha?.textContent).toContain('NF');
    expect(linha?.textContent).toContain('24/09/2026');
    expect(linha?.textContent).toContain('St Repro');
    expect(linha?.textContent).toContain('nfe_18112.pdf');
    expect(linha?.textContent).toContain('pendente');
    expect(screen.getByText('1 documento pendente · gravados ao salvar o lançamento')).toBeTruthy();
    /* cabeçalho navy de 9,5px (A31) */
    expect(screen.getByText('Espécie').className).toContain('text-[9.5px]');
    expect(screen.getByText('Espécie').className).toContain('bg-primary');
  });

  it('o formulário da aba adiciona à lista, sem gravar nada, e o botão diz isso', async () => {
    render(<Palco />);
    fireEvent.click(screen.getByText('Adicionar documento'));
    fireEvent.change(screen.getAllByPlaceholderText('Opcional')[0], { target: { value: '777' } });
    fireEvent.click(screen.getByText('Adicionar à lista'));
    await waitFor(() => expect(screen.getByTestId('n').textContent).toBe('1'));
    /* NF (a espécie padrão do formulário) no formato da casa — PR 2b */
    expect(screen.getByText('000.000.777')).toBeTruthy();
    expect(screen.queryByText('Adicionar à lista')).toBeNull();
  });

  it('tirar da lista remove o pendente; travado (depois do salvar), a lista não se edita', () => {
    const { unmount } = render(<Palco inicial={[novoPendente({ especie: 'recibo' }, null)]} />);
    fireEvent.click(screen.getByLabelText('Tirar da lista'));
    expect(screen.getByTestId('n').textContent).toBe('0');
    unmount();
    render(<Palco inicial={[novoPendente({ especie: 'recibo' }, null)]} travado />);
    expect(screen.queryByLabelText('Tirar da lista')).toBeNull();
    expect(screen.getByText('Adicionar documento').closest('button')?.disabled).toBe(true);
  });

  /* PR 2b — CONTRATO NOVO: a linha âmbar "vão só para a parcela 1" saiu (a NF agora é ligada às N) e no
     lugar dela entra a coluna "Ligado a". O caso afirma as duas coisas, e o à vista sem nenhuma. */
  it('no parcelado a lista diz "Ligado a N de N parcelas" e o aviso da parcela 1 sumiu; à vista, sem a coluna', () => {
    const doc = novoPendente({ especie: 'nf', numero: '18112' }, null);
    const { unmount } = render(<Palco inicial={[doc]} ligadoA={8} />);
    expect(screen.getByTestId('ligado-a').textContent).toBe('8 de 8 parcelas');
    expect(screen.getByText('Ligado a')).toBeTruthy();
    expect(screen.queryByTestId('aviso-parcela-1')).toBeNull();
    unmount();
    render(<Palco inicial={[doc]} />);
    expect(screen.queryByTestId('ligado-a')).toBeNull();
    expect(screen.queryByText('Ligado a')).toBeNull();
  });

  it('arquivo recusado no mesmo clique DESFAZ o registro — o segundo clique não duplica o pendente', async () => {
    let lista: DocumentoPendente[] = [];
    const mudar = (f: (l: DocumentoPendente[]) => DocumentoPendente[]) => { lista = f(lista); };
    const api = apiDePendentes(lista, mudar);
    const criado = await api.registrar({ especie: 'nf' });
    expect(lista).toHaveLength(1);
    await expect(api.anexar(criado!.id, 1, new File(['x'], 'a.txt', { type: 'text/plain' }), { origem: 'lancamento', operacaoId: null }))
      .rejects.toThrow('Formato não aceito');
    expect(lista).toHaveLength(0);
    /* na EDIÇÃO (versão 2) o arquivo recusado não tira o documento da lista */
    const outro = await api.registrar({ especie: 'boleto' });
    await act(async () => {
      await expect(api.anexar(outro!.id, 2, new File(['x'], 'a.txt', { type: 'text/plain' }), { origem: 'lancamento', operacaoId: null }))
        .rejects.toThrow();
    });
    expect(lista).toHaveLength(1);
  });
});

const dialogo = readFileSync(resolve(__dirname, './LancamentoV2Dialog.tsx'), 'utf8');
const tela = readFileSync(resolve(__dirname, '../../pages/FinanceiroV2Tab.tsx'), 'utf8');

describe('ligação com o salvar (lida da fonte)', () => {
  it('à vista: o id que o onSave devolve recebe a cadeia antes de fechar; sem pendentes, fecha como antes', () => {
    const trecho = dialogo.slice(dialogo.indexOf('const ok = await onSave(form, currentEditId || undefined,'));
    expect(trecho).toContain("if (!currentIsEdit && pendentes.length > 0) {");
    expect(trecho).toContain("const idCriado = typeof ok === 'string' ? ok : null;");
    expect(trecho).toContain("const tudo = await gravarPendentesDepoisDoSalvar({ tipo: 'avista', lancamentoId: idCriado });");
    /* LANC-DUPLICATA-01: o "Salvar e juntar" abre o Juntar depois da cadeia (o modal só fecha se não houver par a juntar) */
    expect(trecho).toContain('if (tudo && !(await aposGravarNovoDuplicata(idCriado))) onClose();');
  });

  it('parcelado: o uuid da RPC leva às parcelas gravadas, e só então fecha (PR 2b: todas, não só a 1)', () => {
    /* NOTA-CONTAS-NA-CRIACAO-01 A — a divisao pendente (ou `undefined`) vai na MESMA chamada */
    expect(dialogo).toContain('const financiamentoId = await gravarParcelamento(payload, clienteAtual.id, () => qc.invalidateQueries(), divisaoDoParcelado);');
    expect(dialogo).toContain('const parcelasGravadas = financiamentoId ? await lancamentosDoParcelamento(financiamentoId) : [];');
    expect(dialogo).toContain("if (!(await gravarPendentesDepoisDoSalvar({ tipo: 'parcelado', parcelas: parcelasGravadas }))) return;");
    expect(dialogo).not.toContain('lancamentoDaParcela1');
    expect(dialogo).toContain("return typeof data === 'string' ? data : null;");
  });

  it('falha: a frase fica ao lado do botão, sem toast, e o "Tentar de novo" substitui o salvar', () => {
    const ini = dialogo.indexOf('{posSalvar ? (');
    const rodape = dialogo.slice(ini, dialogo.indexOf(') : (', ini));
    expect(rodape).toContain('data-testid="erro-documentos"');
    expect(rodape).toContain('onClick={tentarDeNovo}');
    expect(rodape).not.toContain('onClick={handleSubmit}');
    const cadeia = dialogo.slice(dialogo.indexOf('const gravarPendentesDepoisDoSalvar'), dialogo.indexOf('const tentarDeNovo'));
    expect(cadeia).not.toContain('toast');
    expect(cadeia).toContain('setPosSalvar({');
  });

  it('só o Financeiro V2 liga a aba antes de salvar, e ele devolve o id do lançamento criado', () => {
    expect(tela).toContain('documentosAntesDeSalvar');
    expect(tela).toContain("const criadoId = id ? null : await hook.criarLancamentoComId(form, { origem: 'manual', onErroDeCampo });");
    expect(tela).toContain('return criadoId ?? true;');
    expect(tela).toContain('if (criadoId && clienteAtual?.id) notificarLancamentosMudaram(clienteAtual.id);');
    /* sem a prop, a aba segue dizendo para salvar antes (os outros 13 chamadores) */
    expect(dialogo).toContain('Salve o lançamento para anexar documentos.');
  });
});

/* NOTA-NOVA-MODAL-REAL D4 (Gabriel 30/10) — o anexo do Novo lançamento é clicável ANTES de salvar */
describe('D4 — o anexo pendente abre antes de salvar', () => {
  /* o jsdom não tem `URL.createObjectURL` nem `File.arrayBuffer` (o navegador tem): aqui, os dois de mentira */
  beforeEach(() => { Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:pendente'), configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true }); });
  const comBytes = (f: File) => { Object.defineProperty(f, 'arrayBuffer', { value: async () => new TextEncoder().encode('%PDF-1.4 x').buffer }); return f; };
  it('o PDF abre no visualizador (tela cheia), com o "Abrir em nova aba" dele; nada vai ao banco', async () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    const pdf = comBytes(new File(['%PDF-1.4 x'], 'nfe_937.pdf', { type: 'application/pdf' }));
    render(<Palco inicial={[novoPendente({ especie: 'nf', numero: '937' }, pdf)]} />);
    fireEvent.click(screen.getByTestId('abrir-pendente'));
    expect((await screen.findByTestId('visualizador-documento')).textContent).toContain('nfe_937.pdf');
    expect(abrir).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('visualizador-nova-aba'));
    expect(abrir).toHaveBeenCalledWith(expect.stringMatching(/^blob:/), '_blank', 'noopener');
    abrir.mockRestore();
  });
  it('o XML abre DIRETO numa aba nova (o pdf.js não o desenha): sem visualizador', () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    const xml = new File(['<nfeProc/>'], 'NFe-937.xml', { type: 'application/xml' });
    render(<Palco inicial={[novoPendente({ especie: 'nf', numero: '937' }, xml)]} />);
    fireEvent.click(screen.getByTestId('abrir-pendente'));
    expect(abrir).toHaveBeenCalledWith(expect.stringMatching(/^blob:/), '_blank', 'noopener');
    expect(screen.queryByTestId('visualizador-documento')).toBeNull();
    abrir.mockRestore();
  });
});
