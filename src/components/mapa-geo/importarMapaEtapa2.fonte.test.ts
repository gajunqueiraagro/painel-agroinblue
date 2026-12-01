/**
 * MAPA-IMPORT-KMZ-01 etapa 2 — a LIGAÇÃO (fonte): o diálogo usa as regras da lib (nome editável, Numerar, o arquivo de talhões, os 3 "novo") e
 * o hook leva o `tipo_uso` do talhão novo ao banco (lote 117610). As regras em si: `destinoDoPoligonoEtapa2.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const fonte = (arq: string) => readFileSync(resolve(__dirname, arq), 'utf8').replace(/\s+/g, ' ');

describe('MAPA-IMPORT-KMZ-01 etapa 2 — a ligação', () => {
  it('o diálogo', () => {
    const d = fonte('./KmlUploadDialog.tsx');
    expect(d).toContain('setLinhas(montarLinhas(poligonos, ativos, fazendaId, arquivoDeTalhoes(file.name)));');
    expect(d).toContain('const numerar = () => { setErroDoBanco(\'\'); setLinhas(ls => numerarLinhas(ls, daFazenda)); };');
    expect(d).toContain('onChange={e => mudarNome(l.i, e.target.value)} data-testid="importar-mapa-nome"');
    expect(d).toContain("{ value: 'talhao:agricultura', label: '+ Novo talhão (lavoura)' }, { value: 'talhao:eucalipto', label: '+ Novo talhão (eucalipto)' },");
    expect(d.match(/\.\.\.OPCOES_DE_NOVO,/g)).toHaveLength(2);
  });
  it('o hook leva o tipo de uso', () => {
    expect(fonte('../../hooks/usePastoGeometrias.ts')).toContain('...(p.tipo_uso ? { tipo_uso: p.tipo_uso } : {}),');
  });
});
