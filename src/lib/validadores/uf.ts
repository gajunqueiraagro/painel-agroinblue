/** VALIDADORES-UNICOS — as 27 UFs (a lista oficial, a mesma do banco em `fn_fiscal_titular_gravar`). */
export const UFS_OFICIAIS: readonly string[] = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR',
  'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'];
export const ehUfOficial = (uf: string | null | undefined): boolean => UFS_OFICIAIS.includes((uf ?? '').trim().toUpperCase());
