/**
 * ACESSOS-OC-02 — A OPERAÇÃO COMERCIAL TEM TELA PRÓPRIA (`operacao-comercial`): o mesmo hospedeiro (`LancamentosTab`), em modo
 * "somente operação"; a lista cria OC; "Excluir definitivamente" é só do admin e "Reabrir mês…" só de quem tem o fechamento.
 * ⚠ O `V2Index` e o `LancamentosTab` não se montam em teste (o método do ACESSOS-02a): a rota e o modo são lidos da FONTE; as
 *   peças que se montam (a lista, o "Reabrir mês…", os atalhos) são exercitadas. O acesso em si está em `acessoTelas.test.tsx`.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';

const quem = vi.hoisted(() => ({ isAdmin: false, perfil: 'gestor_cliente' as string | null }));
/* OC-LISTA-LAYOUT-01 — o Período da caixa de filtros (SeletorDePeriodo) lê as safras do cadastro; aqui sem banco: nenhuma safra */
vi.mock('@/hooks/useSafrasDoCliente', () => ({ useSafrasDoCliente: () => ({ safras: [] }) }));
vi.mock('@/contexts/ClienteContext', () => ({
  useCliente: () => ({ isAdmin: quem.isAdmin, clienteAtual: quem.perfil === null ? null : { id: 'cli-1', nome: 'Cliente', perfil: quem.perfil } }),
}));
const como = (perfil: string | null, isAdmin = false) => { quem.perfil = perfil; quem.isAdmin = isAdmin; };
beforeEach(() => como('gestor_cliente'));

function construtor() {
  const resposta = { data: [], error: null };
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'in', 'order', 'limit']) b[m] = () => b;
  b.then = (ok: (v: typeof resposta) => unknown) => Promise.resolve(resposta).then(ok);
  return b;
}
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => construtor(), rpc: vi.fn() } }));
vi.mock('@/contexts/FazendaContext', () => ({ useFazenda: () => ({ fazendaAtual: { id: '__global__', nome: 'Global' }, isGlobal: true }) }));
vi.mock('@/hooks/useOperacaoComercial', () => ({ useOperacaoComercial: () => ({}) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/components/operacao-comercial/central/ResumoOperacoesModal', () => ({ ResumoOperacoesModal: () => null }));

import { CentralOperacoesComerciais, MOTIVO_EXCLUIR_SO_ADMIN } from '@/components/operacao-comercial/central/CentralOperacoesComerciais';
import { ReabrirMesNaOC, MOTIVO_REABRIR_SEM_FECHAMENTO } from '@/components/operacao-comercial/ReabrirMesNaOC';
import { OPCOES_ATALHO_PRODUCAO, opcoesDoAtalho, saiDoLancarComOC } from '@/v2/lib/atalhosProducao';
import { nivelDaTela } from '@/v2/lib/acessoTelas';
import { podeNaOperacao } from '@/v2/lib/acessoOperacao';
import { TELA_OPERACAO_COMERCIAL, rotuloDaSecao } from '@/v2/lib/navGrupos';

const fonte = (arq: string) => readFileSync(arq, 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s+/g, ' ');

describe('a rota (V2Index, lida da FONTE): toda OC abre na tela própria dela', () => {
  const rota = fonte('src/v2/V2Index.tsx');
  it('a seção tem nome na barra e não é a de lançamentos do rebanho', () => {
    expect(TELA_OPERACAO_COMERCIAL).toBe('operacao-comercial');
    expect(rotuloDaSecao(TELA_OPERACAO_COMERCIAL)).toEqual({ area: 'Produção', secao: 'Operação Comercial' });
  });
  it('abrir uma OC existente (lista, ícone e menu de Lançamentos, modal do lançamento, drill): `abrirOperacaoOC` troca para a tela da operação', () => {
    expect(rota).toMatch(/retorno: retorno \?\? sectionRef\.current \?\? undefined, sub, \}\); setSearchParams\(p, \{ replace: true \}\); setSection\(TELA_OPERACAO_COMERCIAL\); \}, \[setSearchParams\]\);/);
    /* nenhuma abertura de OC troca mais para a tela do rebanho por conta própria */
    expect(rota.match(/setSection\(TELA_OPERACAO_COMERCIAL\)/g)).toHaveLength(1);
  });
  it('a URL `?oc_compra=1` abre nela; `?oc_id` segue pela lista, que abre pela mesma função', () => {
    expect(rota).toContain("if (qs.get('oc_compra') === '1') return TELA_OPERACAO_COMERCIAL;");
    expect(rota).toContain("if (qs.get('oc_id')) return 'operacoes-comerciais';");
    expect(rota).toContain("onAbrirOperacao={(ocId, tipo) => abrirOperacaoOC(ocId, undefined, tipo, 'operacoes-comerciais')}");
  });
  it('a seção monta o MESMO hospedeiro em modo "somente operação", com o fecho que devolve à origem', () => {
    expect(rota).toContain("if (section === TELA_OPERACAO_COMERCIAL) return ( <V2LancamentosWrapper somenteOperacao cenariosPermitidos={['realizado']} onFecharOperacaoOC={fecharOperacaoOC} /> );");
    expect(rota).toContain('somenteOperacao={somenteOperacao}');
    /* o fechar não mudou: origem conhecida, senão a lista */
    expect(rota).toContain("setSection(ehSectionConhecida(retorno) ? retorno : 'operacoes-comerciais');");
  });
  /* OC-LISTA-LAYOUT-01 — a lista deixou de criar OC: as tres funcoes ficam so' nos cards de "Lançar movimentação". */
  it('OC NOVA: as três funções de sempre; pedida dos cards do rebanho fica lá; a lista não as recebe mais', () => {
    expect(rota).toContain("function telaDaOCNova(origem: V2Section): V2Section { return origem === 'lancamentos-zoot' ? 'lancamentos-zoot' : TELA_OPERACAO_COMERCIAL; }");
    expect(rota.match(/setSection\(telaDaOCNova\(origem\)\);/g)).toHaveLength(3);
    expect(rota).not.toContain('onNovaCompra={abrirNovaCompraOC}');
    expect(rota).not.toContain('onNovoAbate={abrirNovoAbateOC}');
  });
  it('em `lancamentos-zoot` nada mudou: o hospedeiro sem o modo, com os três cards ligados às mesmas funções', () => {
    expect(rota).toContain("if (section === 'lancamentos-zoot') return ( <V2LancamentosWrapper abateParaEditar={abateParaEditar}");
    expect(rota).toContain('onNovaCompraOC={abrirNovaCompraOC} onNovaVendaOC={abrirNovaVendaOC} onNovoAbateOC={abrirNovoAbateOC}');
  });
  it('o cabeçalho "Lançar movimentação" e os atalhos de importação por foto não são desenhados no modo', () => {
    expect(rota).toContain("{!somenteOperacao && ( <div className=\"px-4 pt-3 pb-[2px]\">");
    expect(rota).toContain('{mostrarCardsIA && !somenteOperacao && (');
  });
});

describe('o modo "somente operação" (LancamentosTab, lido da FONTE): montar e esconder', () => {
  const tab = fonte('src/pages/LancamentosTab.tsx');
  it('os cards de lançamento, o banner do master lock, o aviso de fazenda sem pecuária e o voltar da conciliação não são desenhados', () => {
    expect(tab).toContain('{!somenteOperacao && renderTipoCards()}');
    expect(tab).toContain('{!somenteOperacao && data && <MasterLockBanner');
    expect(tab).toContain("if ( !somenteOperacao && isAdministrativo && (aba === 'entrada' || aba === 'saida' || aba === 'reclassificacao') ) {");
    expect(tab).toContain("{!somenteOperacao && onBackToConciliacao && aba !== 'reclassificacao' && (");
    /* a busca sabe achar: os cards continuam sendo desenhados no retorno bloqueado da tela do rebanho */
    expect(tab.match(/renderTipoCards\(\)/g)?.length).toBeGreaterThanOrEqual(2);
  });
  it('os três modais são os de sempre, no mesmo arquivo — nada foi extraído', () => {
    for (const m of ['<AbateModalShell', '<VendaModalShell', '<CompraModalShell {...compraFormApi} />']) expect(tab).toContain(m);
    expect(tab).toContain('somenteOperacao = false }: Props) {');
  });
  it('OC nova: UMA função para os três cards e para a abertura pela URL — nenhuma lógica duplicada', () => {
    expect(tab).toContain("const abrirOCNova = useCallback((tipoDaOC: 'compra' | 'venda' | 'abate') => { resetContextoOC(); setTipo(tipoDaOC); setLancModalOpen(true); }, [resetContextoOC]);");
    for (const t of ['venda', 'abate', 'compra']) expect(tab).toContain(`abrirOCNova('${t}'); return;`);
    expect(tab.match(/resetContextoOC\(\); setTipo\(/g)).toHaveLength(1);
    expect(tab).toContain('if (!somenteOperacao || !tipoDaOCNaUrl || ocIdParam || ocNovaAbertaRef.current) return; ocNovaAbertaRef.current = true; abrirOCNova(tipoDaOCNaUrl);');
  });
  it('a tela nunca fica vazia: sem OC na URL ao montar, ou com a OC recusada na hidratação, o fecho devolve o usuário', () => {
    expect(tab).toContain('const semOCNaMontagemRef = useRef(somenteOperacao && !tipoDaOCNaUrl);');
    expect(tab).toContain('if (semOCNaMontagemRef.current) { semOCNaMontagemRef.current = false; onFecharOperacaoOC?.(); }');
    expect(tab).toContain('if (somenteOperacao && onFecharOperacaoOC) { ocHidratadoRef.current = null; ocHidratandoRef.current = false; onFecharOperacaoOC(); return; }');
    expect(tab).toContain('{somenteOperacao && !lancModalOpen && ( <div className="flex items-center gap-3 py-6 text-[12px] text-muted-foreground" data-testid="operacao-abrindo">');
  });
});

describe('a faixa de atalhos de Produção (M7): atalho para tela sem acesso não é oferecido', () => {
  const pode = (perfil: string | null, isAdmin: boolean) => opcoesDoAtalho((s) => nivelDaTela(perfil, isAdmin, s) !== 'nao').map((o) => o.valor);
  it('admin: as três de sempre, na ordem', () => {
    expect(pode('admin_agroinblue', true)).toEqual(OPCOES_ATALHO_PRODUCAO.map((o) => o.valor));
  });
  it('gestor e financeiro: as QUATRO abas (a "Evolução no ano" liberada a cliente, Gabriel 05/11); leitura e campo, nenhuma — e com menos de duas a faixa some (a rota exige mais de uma)', () => {
    /* PEC-ABAS-01 — a aba segue o acesso da tela; o acesso é do dono (`nivelDaTela`) */
    const todas = OPCOES_ATALHO_PRODUCAO.map((o) => o.valor);
    expect(pode('gestor_cliente', false)).toEqual(todas);
    expect(pode('financeiro', false)).toEqual(todas);
    expect(pode('leitura', false)).toEqual([]);
    expect(pode('campo', false)).toEqual([]);
    expect(fonte('src/v2/V2Index.tsx')).toContain("const opcoes = opcoesDoAtalho((s) => nivelDaTela(perfilAcesso, isAdmin, s, { bpoAtivo }) !== 'nao'); return ativa && opcoes.length > 1 ? (");
  });
  it('sair da tela da operação com uma OC na URL limpa os `oc_*`, como já era em "Lançar movimentação"', () => {
    expect(saiDoLancarComOC(TELA_OPERACAO_COMERCIAL, 'financeiro-lanc', '?oc_venda=1&oc_id=x')).toBe(true);
    expect(saiDoLancarComOC('lancamentos-zoot', 'operacoes-comerciais', '?oc_compra=1')).toBe(true);
    expect(saiDoLancarComOC(TELA_OPERACAO_COMERCIAL, TELA_OPERACAO_COMERCIAL, '?oc_venda=1')).toBe(false);
    expect(saiDoLancarComOC('operacoes-comerciais', TELA_OPERACAO_COMERCIAL, '?oc_venda=1&oc_id=x')).toBe(false);
    expect(saiDoLancarComOC(TELA_OPERACAO_COMERCIAL, 'financeiro-lanc', '?fano=2026')).toBe(false);
  });
});

describe('a lista de Operações Comerciais: criar OC e excluir', () => {
  const montar = (props: Parameters<typeof CentralOperacoesComerciais>[0] = {}) => {
    window.history.replaceState(null, '', '/');
    return render(<BrowserRouter><CentralOperacoesComerciais {...props} /></BrowserRouter>);
  };
  /* OC-LISTA-LAYOUT-01 (Gabriel, 14/10): a lista NAO cria OC — os botoes sairam (com eles, os testes M6 e os dois do 03a que os
     liam). Gestor e financeiro criam pelos tres cards de "Lançar movimentação", com as MESMAS `abrirNova*OC` do V2Index. */
  it('OC-LISTA-LAYOUT-01 — nenhum perfil ve botao de criar na lista; o caminho segue em "Lançar movimentação"', async () => {
    for (const [p, adm] of [['gestor_cliente', false], ['financeiro', false], ['admin_agroinblue', true]] as const) {
      como(p, adm);
      const r = montar();
      await waitFor(() => expect(screen.getByText('Operações Comerciais')).toBeInTheDocument());
      for (const t of ['nova-compra', 'nova-venda', 'novo-abate', 'motivo-nova-oc']) expect(screen.queryByTestId(t)).toBeNull();
      r.unmount();
    }
    const v2 = fonte('src/v2/V2Index.tsx');
    expect(v2.match(/onNovaCompraOC=\{abrirNovaCompraOC\}/g)).toHaveLength(1);
    expect(v2).toContain('onNovaVendaOC={abrirNovaVendaOC}');
    expect(v2).toContain('onNovoAbateOC={abrirNovoAbateOC}');
    expect(v2).not.toMatch(/onNovaCompra=\{abrirNovaCompraOC\}/);
    expect(nivelDaTela('financeiro', false, 'lancamentos-zoot')).toBe('editar');
    expect(nivelDaTela('gestor_cliente', false, 'lancamentos-zoot')).toBe('editar');
  });
  it('M8 — "Excluir definitivamente": habilitado só para o admin; para os demais, apagado com o motivo exato (fonte)', () => {
    const lista = fonte('src/components/operacao-comercial/central/CentralOperacoesComerciais.tsx');
    expect(MOTIVO_EXCLUIR_SO_ADMIN).toBe('só o administrador exclui definitivamente');
    expect(lista).toContain("{r.status_comercial === 'cancelada' && (acessoOC.excluir_definitivo ? ( <DropdownMenuItem className=\"text-destructive focus:text-destructive\" data-testid=\"excluir-definitivamente\" onSelect={() => { setExcluirMotivo(''); setExcluirEtapa(1); setExcluirAlvo(r); }}>");
    expect(lista).toContain(') : ( <ItemDeMenuOC testid="excluir-definitivamente" texto="Excluir definitivamente" motivo={MOTIVO_EXCLUIR_SO_ADMIN} /> ))}');
    /* o único caminho que arma a exclusão é o do admin */
    expect(lista.match(/setExcluirAlvo\(r\)/g)).toHaveLength(1);
  });
});

describe('M9 — "Reabrir mês…" de dentro da OC', () => {
  for (const forma of ['botao', 'link'] as const) {
    it(`${forma} · admin (tem o fechamento): habilitado, sem motivo, e o clique abre`, () => {
      como('admin_agroinblue', true);
      const abrir = vi.fn();
      render(<ReabrirMesNaOC forma={forma} onAbrir={abrir} />);
      const b = screen.getByTestId('reabrir-mes');
      expect(b).toHaveProperty('disabled', false);
      expect(b.getAttribute('title')).toBeNull();
      expect(screen.queryByTestId('reabrir-mes-motivo')).toBeNull();
      fireEvent.click(b);
      expect(abrir).toHaveBeenCalledTimes(1);
    });
    /* ACESSOS-FIN-02 — o gesto deixou de perguntar a' TELA (`usePodeAbrir('fechamento')`, que o financeiro ganhou no
       ACESSOS-FIN-01) e passou a ser CAPACIDADE do dono da OC, `reabrir_mes`: gestor sim, financeiro nao. */
    for (const perfil of ['gestor_cliente'] as const) {
      it(`${forma} · ${perfil} (tem a capacidade reabrir_mes): habilitado, sem motivo, e o clique abre`, () => {
        como(perfil);
        expect(podeNaOperacao(perfil, false, 'reabrir_mes')).toBe(true);
        const abrir = vi.fn();
        render(<ReabrirMesNaOC forma={forma} onAbrir={abrir} />);
        const b = screen.getByTestId('reabrir-mes');
        expect(b).toHaveProperty('disabled', false);
        expect(b.getAttribute('title')).toBeNull();
        expect(screen.queryByTestId('reabrir-mes-motivo')).toBeNull();
        fireEvent.click(b);
        expect(abrir).toHaveBeenCalledTimes(1);
      });
    }
    it(`${forma} · financeiro (TEM a tela do Fechamento Área, NAO tem a capacidade): apagado com o motivo exato, e o clique não abre`, () => {
      como('financeiro');
      /* a busca sabe achar: a tela ele tem — e' a capacidade que decide, nao a tela */
      expect(nivelDaTela('financeiro', false, 'fechamento')).toBe('editar');
      expect(podeNaOperacao('financeiro', false, 'reabrir_mes')).toBe(false);
      const abrir = vi.fn();
      render(<ReabrirMesNaOC forma={forma} onAbrir={abrir} />);
      const b = screen.getByTestId('reabrir-mes');
      expect(b).toHaveProperty('disabled', true);
      expect(b.getAttribute('title')).toBe('só quem fecha o mês pode reabrir');
      expect(screen.getByTestId('reabrir-mes-motivo').textContent).toContain(MOTIVO_REABRIR_SEM_FECHAMENTO);
      fireEvent.click(b);
      expect(abrir).not.toHaveBeenCalled();
    });
  }
  it('os três modais usam a mesma peça, e é ela quem arma o diálogo', () => {
    /* ZOOT-MES-FECHADO-MODAL-01: os três passaram à faixa comum acima dos botões, todos na forma "link" (cabe na linha de 18px) */
    for (const f of ['src/components/abate/AbateModalShell.tsx', 'src/components/venda/VendaModalShell.tsx', 'src/components/compra/CompraModalShell.tsx']) {
      const s = fonte(f);
      expect(s).toContain('<ReabrirMesNaOC forma="link" onAbrir={() => setReabrirP1Aberto(true)} />');
      expect(s.match(/setReabrirP1Aberto\(true\)/g)).toHaveLength(1);
    }
  });
});
