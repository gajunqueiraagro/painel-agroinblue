export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      _backup_rebanho_auto_escopo_null_20260515: {
        Row: {
          ano: number | null
          cenario: string | null
          centro_custo: string | null
          cliente_id: string | null
          created_at: string | null
          escopo_antes: string | null
          fazenda_id: string | null
          grupo_custo: string | null
          id: string | null
          macro_custo: string | null
          mes: number | null
          origem: string | null
          snapshot_em: string | null
          subcentro: string | null
          updated_at: string | null
          valor_planejado: number | null
        }
        Insert: {
          ano?: number | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          created_at?: string | null
          escopo_antes?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          macro_custo?: string | null
          mes?: number | null
          origem?: string | null
          snapshot_em?: string | null
          subcentro?: string | null
          updated_at?: string | null
          valor_planejado?: number | null
        }
        Update: {
          ano?: number | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          created_at?: string | null
          escopo_antes?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          macro_custo?: string | null
          mes?: number | null
          origem?: string | null
          snapshot_em?: string | null
          subcentro?: string | null
          updated_at?: string | null
          valor_planejado?: number | null
        }
        Relationships: []
      }
      _backup_venda_amendoim_escopo_20260515: {
        Row: {
          ano: number | null
          cenario: string | null
          centro_custo: string | null
          cliente_id: string | null
          created_at: string | null
          escopo_antes: string | null
          fazenda_id: string | null
          grupo_custo: string | null
          id: string | null
          macro_custo: string | null
          mes: number | null
          origem: string | null
          origem_snapshot: string | null
          snapshot_em: string | null
          subcentro: string | null
          updated_at: string | null
          valor_planejado: number | null
        }
        Insert: {
          ano?: number | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          created_at?: string | null
          escopo_antes?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          macro_custo?: string | null
          mes?: number | null
          origem?: string | null
          origem_snapshot?: string | null
          snapshot_em?: string | null
          subcentro?: string | null
          updated_at?: string | null
          valor_planejado?: number | null
        }
        Update: {
          ano?: number | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          created_at?: string | null
          escopo_antes?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          macro_custo?: string | null
          mes?: number | null
          origem?: string | null
          origem_snapshot?: string | null
          snapshot_em?: string | null
          subcentro?: string | null
          updated_at?: string | null
          valor_planejado?: number | null
        }
        Relationships: []
      }
      _bkp_morte_ident_20260806: {
        Row: {
          abate_fornecedor_id: string | null
          abate_frigorifico: string | null
          acrescimos: number | null
          anexo_acerto_url: string | null
          anexo_nf_url: string | null
          ano_mes: string | null
          arroba: number | null
          boitel_id: string | null
          boitel_lote_id: string | null
          bonus_lista_trace: number | null
          bonus_precoce: number | null
          bonus_qualidade: number | null
          cancelado: boolean | null
          cancelado_em: string | null
          cancelado_por: string | null
          categoria: string | null
          categoria_destino: string | null
          categoria_id: string | null
          categoria_mae_id: string | null
          cenario: string | null
          cliente_id: string | null
          comprador_fornecedor: string | null
          comprador_fornecedor_id: string | null
          created_at: string | null
          created_by: string | null
          data: string | null
          data_abate: string | null
          data_embarque: string | null
          data_venda: string | null
          deducoes: number | null
          desconto_funrural: number | null
          desconto_qualidade: number | null
          destino_final: string | null
          detalhes_snapshot: Json | null
          doc_acerto: string | null
          fazenda_destino: string | null
          fazenda_destino_id: string | null
          fazenda_id: string | null
          fazenda_origem: string | null
          finalidade: string | null
          fornecedor_id: string | null
          fornecedor_nome_snapshot: string | null
          frigorifico: string | null
          hash_linha: string | null
          id: string | null
          instrucao: string | null
          lote: string | null
          lote_importacao_id: string | null
          motivo: string | null
          numero_documento: string | null
          numero_id: string | null
          observacao: string | null
          origem: string | null
          origem_registro: string | null
          outros_descontos: number | null
          pedido: string | null
          peso_carcaca_kg: number | null
          peso_medio_arrobas: number | null
          peso_medio_kg: number | null
          peso_total: number | null
          peso_vivo_total: number | null
          preco_arroba: number | null
          preco_medio_cabeca: number | null
          preco_unitario: number | null
          quantidade: number | null
          rendimento: number | null
          rendimento_carcaca: number | null
          sexo: string | null
          status_operacional: string | null
          tipo: string | null
          tipo_abate: string | null
          tipo_peso: string | null
          tipo_venda: string | null
          transferencia_par_id: string | null
          updated_at: string | null
          updated_by: string | null
          valor_total: number | null
        }
        Insert: {
          abate_fornecedor_id?: string | null
          abate_frigorifico?: string | null
          acrescimos?: number | null
          anexo_acerto_url?: string | null
          anexo_nf_url?: string | null
          ano_mes?: string | null
          arroba?: number | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          bonus_lista_trace?: number | null
          bonus_precoce?: number | null
          bonus_qualidade?: number | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria?: string | null
          categoria_destino?: string | null
          categoria_id?: string | null
          categoria_mae_id?: string | null
          cenario?: string | null
          cliente_id?: string | null
          comprador_fornecedor?: string | null
          comprador_fornecedor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_venda?: string | null
          deducoes?: number | null
          desconto_funrural?: number | null
          desconto_qualidade?: number | null
          destino_final?: string | null
          detalhes_snapshot?: Json | null
          doc_acerto?: string | null
          fazenda_destino?: string | null
          fazenda_destino_id?: string | null
          fazenda_id?: string | null
          fazenda_origem?: string | null
          finalidade?: string | null
          fornecedor_id?: string | null
          fornecedor_nome_snapshot?: string | null
          frigorifico?: string | null
          hash_linha?: string | null
          id?: string | null
          instrucao?: string | null
          lote?: string | null
          lote_importacao_id?: string | null
          motivo?: string | null
          numero_documento?: string | null
          numero_id?: string | null
          observacao?: string | null
          origem?: string | null
          origem_registro?: string | null
          outros_descontos?: number | null
          pedido?: string | null
          peso_carcaca_kg?: number | null
          peso_medio_arrobas?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          peso_vivo_total?: number | null
          preco_arroba?: number | null
          preco_medio_cabeca?: number | null
          preco_unitario?: number | null
          quantidade?: number | null
          rendimento?: number | null
          rendimento_carcaca?: number | null
          sexo?: string | null
          status_operacional?: string | null
          tipo?: string | null
          tipo_abate?: string | null
          tipo_peso?: string | null
          tipo_venda?: string | null
          transferencia_par_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_total?: number | null
        }
        Update: {
          abate_fornecedor_id?: string | null
          abate_frigorifico?: string | null
          acrescimos?: number | null
          anexo_acerto_url?: string | null
          anexo_nf_url?: string | null
          ano_mes?: string | null
          arroba?: number | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          bonus_lista_trace?: number | null
          bonus_precoce?: number | null
          bonus_qualidade?: number | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria?: string | null
          categoria_destino?: string | null
          categoria_id?: string | null
          categoria_mae_id?: string | null
          cenario?: string | null
          cliente_id?: string | null
          comprador_fornecedor?: string | null
          comprador_fornecedor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_venda?: string | null
          deducoes?: number | null
          desconto_funrural?: number | null
          desconto_qualidade?: number | null
          destino_final?: string | null
          detalhes_snapshot?: Json | null
          doc_acerto?: string | null
          fazenda_destino?: string | null
          fazenda_destino_id?: string | null
          fazenda_id?: string | null
          fazenda_origem?: string | null
          finalidade?: string | null
          fornecedor_id?: string | null
          fornecedor_nome_snapshot?: string | null
          frigorifico?: string | null
          hash_linha?: string | null
          id?: string | null
          instrucao?: string | null
          lote?: string | null
          lote_importacao_id?: string | null
          motivo?: string | null
          numero_documento?: string | null
          numero_id?: string | null
          observacao?: string | null
          origem?: string | null
          origem_registro?: string | null
          outros_descontos?: number | null
          pedido?: string | null
          peso_carcaca_kg?: number | null
          peso_medio_arrobas?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          peso_vivo_total?: number | null
          preco_arroba?: number | null
          preco_medio_cabeca?: number | null
          preco_unitario?: number | null
          quantidade?: number | null
          rendimento?: number | null
          rendimento_carcaca?: number | null
          sexo?: string | null
          status_operacional?: string | null
          tipo?: string | null
          tipo_abate?: string | null
          tipo_peso?: string | null
          tipo_venda?: string | null
          transferencia_par_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_total?: number | null
        }
        Relationships: []
      }
      _bkp_ofx_dup_20260804: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cliente_id: string | null
          conta_bancaria_id: string | null
          created_at: string | null
          data_movimento: string | null
          descricao: string | null
          documento: string | null
          flag_suspeita_fornecedor: boolean | null
          flag_suspeita_motivo: string | null
          flag_suspeita_valor: boolean | null
          hash_movimento: string | null
          id: string | null
          ignorado_em: string | null
          ignorado_impacto: number | null
          ignorado_motivo: string | null
          ignorado_por: string | null
          ignorado_ultima_copia: boolean | null
          importacao_id: string | null
          orfao_definitivo: boolean | null
          orfao_definitivo_em: string | null
          orfao_definitivo_motivo: string | null
          orfao_definitivo_por: string | null
          saldo_apos: number | null
          seq_ocorrencia: number | null
          status: string | null
          tipo_movimento: string | null
          updated_at: string | null
          valor: number | null
        }
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          data_movimento?: string | null
          descricao?: string | null
          documento?: string | null
          flag_suspeita_fornecedor?: boolean | null
          flag_suspeita_motivo?: string | null
          flag_suspeita_valor?: boolean | null
          hash_movimento?: string | null
          id?: string | null
          ignorado_em?: string | null
          ignorado_impacto?: number | null
          ignorado_motivo?: string | null
          ignorado_por?: string | null
          ignorado_ultima_copia?: boolean | null
          importacao_id?: string | null
          orfao_definitivo?: boolean | null
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          saldo_apos?: number | null
          seq_ocorrencia?: number | null
          status?: string | null
          tipo_movimento?: string | null
          updated_at?: string | null
          valor?: number | null
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          data_movimento?: string | null
          descricao?: string | null
          documento?: string | null
          flag_suspeita_fornecedor?: boolean | null
          flag_suspeita_motivo?: string | null
          flag_suspeita_valor?: boolean | null
          hash_movimento?: string | null
          id?: string | null
          ignorado_em?: string | null
          ignorado_impacto?: number | null
          ignorado_motivo?: string | null
          ignorado_por?: string | null
          ignorado_ultima_copia?: boolean | null
          importacao_id?: string | null
          orfao_definitivo?: boolean | null
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          saldo_apos?: number | null
          seq_ocorrencia?: number | null
          status?: string | null
          tipo_movimento?: string | null
          updated_at?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      _bkp_p0h_cbi_20260630: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          cliente_id: string | null
          created_at: string | null
          criado_por: string | null
          desfeito_em: string | null
          desfeito_motivo: string | null
          desfeito_por: string | null
          extrato_id: string | null
          id: string | null
          lancamento_id: string | null
          snapshot_extrato_data: string | null
          snapshot_extrato_valor: number | null
          snapshot_favorecido_id: string | null
          snapshot_flags_no_momento: Json | null
          snapshot_historico_banco: string | null
          snapshot_lancamento_data: string | null
          snapshot_lancamento_valor: number | null
          sugestao_score_aprovado: number | null
          tipo_aprovacao: string | null
          valor_aplicado: number | null
        }
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cliente_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          extrato_id?: string | null
          id?: string | null
          lancamento_id?: string | null
          snapshot_extrato_data?: string | null
          snapshot_extrato_valor?: number | null
          snapshot_favorecido_id?: string | null
          snapshot_flags_no_momento?: Json | null
          snapshot_historico_banco?: string | null
          snapshot_lancamento_data?: string | null
          snapshot_lancamento_valor?: number | null
          sugestao_score_aprovado?: number | null
          tipo_aprovacao?: string | null
          valor_aplicado?: number | null
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cliente_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          extrato_id?: string | null
          id?: string | null
          lancamento_id?: string | null
          snapshot_extrato_data?: string | null
          snapshot_extrato_valor?: number | null
          snapshot_favorecido_id?: string | null
          snapshot_flags_no_momento?: Json | null
          snapshot_historico_banco?: string | null
          snapshot_lancamento_data?: string | null
          snapshot_lancamento_valor?: number | null
          sugestao_score_aprovado?: number | null
          tipo_aprovacao?: string | null
          valor_aplicado?: number | null
        }
        Relationships: []
      }
      _bkp_p0h_extrato_20260630: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cliente_id: string | null
          conta_bancaria_id: string | null
          created_at: string | null
          data_movimento: string | null
          descricao: string | null
          documento: string | null
          flag_suspeita_fornecedor: boolean | null
          flag_suspeita_motivo: string | null
          flag_suspeita_valor: boolean | null
          hash_movimento: string | null
          id: string | null
          importacao_id: string | null
          orfao_definitivo: boolean | null
          orfao_definitivo_em: string | null
          orfao_definitivo_motivo: string | null
          orfao_definitivo_por: string | null
          saldo_apos: number | null
          status: string | null
          tipo_movimento: string | null
          updated_at: string | null
          valor: number | null
        }
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          data_movimento?: string | null
          descricao?: string | null
          documento?: string | null
          flag_suspeita_fornecedor?: boolean | null
          flag_suspeita_motivo?: string | null
          flag_suspeita_valor?: boolean | null
          hash_movimento?: string | null
          id?: string | null
          importacao_id?: string | null
          orfao_definitivo?: boolean | null
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          saldo_apos?: number | null
          status?: string | null
          tipo_movimento?: string | null
          updated_at?: string | null
          valor?: number | null
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          data_movimento?: string | null
          descricao?: string | null
          documento?: string | null
          flag_suspeita_fornecedor?: boolean | null
          flag_suspeita_motivo?: string | null
          flag_suspeita_valor?: boolean | null
          hash_movimento?: string | null
          id?: string | null
          importacao_id?: string | null
          orfao_definitivo?: boolean | null
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          saldo_apos?: number | null
          status?: string | null
          tipo_movimento?: string | null
          updated_at?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      _bkp_p0h_lancto_20260630: {
        Row: {
          ano_mes: string | null
          boitel_id: string | null
          boitel_lote_id: string | null
          cancelado: boolean | null
          cancelado_em: string | null
          cancelado_por: string | null
          cenario: string | null
          centro_custo: string | null
          cliente_id: string | null
          conciliado_em: string | null
          conta_bancaria_id: string | null
          conta_destino_id: string | null
          contrato_id: string | null
          created_at: string | null
          created_by: string | null
          dados_pagamento: Json | null
          data_competencia: string | null
          data_pagamento: string | null
          descricao: string | null
          documento: string | null
          duplicado_de_id: string | null
          editado_manual: boolean | null
          escopo_negocio: string | null
          favorecido_id: string | null
          fazenda_id: string | null
          financiamento_id: string | null
          forma_pagamento: string | null
          grupo_custo: string | null
          grupo_geracao_id: string | null
          hash_importacao: string | null
          historico: string | null
          id: string | null
          importado_duplicado: boolean | null
          lote_importacao_id: string | null
          macro_custo: string | null
          movimentacao_rebanho_id: string | null
          nivel_duplicidade: number | null
          numero_documento: string | null
          observacao: string | null
          orfao_definitivo: boolean | null
          orfao_definitivo_em: string | null
          orfao_definitivo_motivo: string | null
          orfao_definitivo_por: string | null
          origem_apontamento:
            | Database["public"]["Enums"]["origem_apontamento_enum"]
            | null
          origem_lancamento: string | null
          origem_tipo: string | null
          plano_conta_id: string | null
          safra_id: string | null
          sem_movimentacao_caixa: boolean | null
          sinal: string | null
          staging_id: string | null
          status_duplicidade: string | null
          status_transacao: string | null
          subcentro: string | null
          tipo_documento: string | null
          tipo_operacao: string | null
          transferencia_grupo_id: string | null
          updated_at: string | null
          updated_by: string | null
          valor: number | null
        }
        Insert: {
          ano_mes?: string | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          conciliado_em?: string | null
          conta_bancaria_id?: string | null
          conta_destino_id?: string | null
          contrato_id?: string | null
          created_at?: string | null
          created_by?: string | null
          dados_pagamento?: Json | null
          data_competencia?: string | null
          data_pagamento?: string | null
          descricao?: string | null
          documento?: string | null
          duplicado_de_id?: string | null
          editado_manual?: boolean | null
          escopo_negocio?: string | null
          favorecido_id?: string | null
          fazenda_id?: string | null
          financiamento_id?: string | null
          forma_pagamento?: string | null
          grupo_custo?: string | null
          grupo_geracao_id?: string | null
          hash_importacao?: string | null
          historico?: string | null
          id?: string | null
          importado_duplicado?: boolean | null
          lote_importacao_id?: string | null
          macro_custo?: string | null
          movimentacao_rebanho_id?: string | null
          nivel_duplicidade?: number | null
          numero_documento?: string | null
          observacao?: string | null
          orfao_definitivo?: boolean | null
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          origem_apontamento?:
            | Database["public"]["Enums"]["origem_apontamento_enum"]
            | null
          origem_lancamento?: string | null
          origem_tipo?: string | null
          plano_conta_id?: string | null
          safra_id?: string | null
          sem_movimentacao_caixa?: boolean | null
          sinal?: string | null
          staging_id?: string | null
          status_duplicidade?: string | null
          status_transacao?: string | null
          subcentro?: string | null
          tipo_documento?: string | null
          tipo_operacao?: string | null
          transferencia_grupo_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor?: number | null
        }
        Update: {
          ano_mes?: string | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          conciliado_em?: string | null
          conta_bancaria_id?: string | null
          conta_destino_id?: string | null
          contrato_id?: string | null
          created_at?: string | null
          created_by?: string | null
          dados_pagamento?: Json | null
          data_competencia?: string | null
          data_pagamento?: string | null
          descricao?: string | null
          documento?: string | null
          duplicado_de_id?: string | null
          editado_manual?: boolean | null
          escopo_negocio?: string | null
          favorecido_id?: string | null
          fazenda_id?: string | null
          financiamento_id?: string | null
          forma_pagamento?: string | null
          grupo_custo?: string | null
          grupo_geracao_id?: string | null
          hash_importacao?: string | null
          historico?: string | null
          id?: string | null
          importado_duplicado?: boolean | null
          lote_importacao_id?: string | null
          macro_custo?: string | null
          movimentacao_rebanho_id?: string | null
          nivel_duplicidade?: number | null
          numero_documento?: string | null
          observacao?: string | null
          orfao_definitivo?: boolean | null
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          origem_apontamento?:
            | Database["public"]["Enums"]["origem_apontamento_enum"]
            | null
          origem_lancamento?: string | null
          origem_tipo?: string | null
          plano_conta_id?: string | null
          safra_id?: string | null
          sem_movimentacao_caixa?: boolean | null
          sinal?: string | null
          staging_id?: string | null
          status_duplicidade?: string | null
          status_transacao?: string | null
          subcentro?: string | null
          tipo_documento?: string | null
          tipo_operacao?: string | null
          transferencia_grupo_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      _bkp_venc_20260823: {
        Row: {
          id: string | null
        }
        Insert: {
          id?: string | null
        }
        Update: {
          id?: string | null
        }
        Relationships: []
      }
      _bkp_venc_b_20260823: {
        Row: {
          data_pagamento: string | null
          id: string | null
        }
        Insert: {
          data_pagamento?: string | null
          id?: string | null
        }
        Update: {
          data_pagamento?: string | null
          id?: string | null
        }
        Relationships: []
      }
      admin_agroinblue: {
        Row: {
          created_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      agri_barter_contratos: {
        Row: {
          ativo: boolean
          cliente_id: string
          conta_permuta_id: string | null
          created_at: string
          created_by: string | null
          cultura: string | null
          data_abertura: string
          data_fechamento: string | null
          descricao: string | null
          fazenda_id: string
          id: string
          nome: string
          observacoes: string | null
          parceiro_fornecedor_id: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          ativo?: boolean
          cliente_id: string
          conta_permuta_id?: string | null
          created_at?: string
          created_by?: string | null
          cultura?: string | null
          data_abertura?: string
          data_fechamento?: string | null
          descricao?: string | null
          fazenda_id: string
          id?: string
          nome: string
          observacoes?: string | null
          parceiro_fornecedor_id: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          cliente_id?: string
          conta_permuta_id?: string | null
          created_at?: string
          created_by?: string | null
          cultura?: string | null
          data_abertura?: string
          data_fechamento?: string | null
          descricao?: string | null
          fazenda_id?: string
          id?: string
          nome?: string
          observacoes?: string | null
          parceiro_fornecedor_id?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      agri_colheita: {
        Row: {
          aflatoxina_ppb: number | null
          ativo: boolean
          cliente_id: string
          created_at: string
          data_colheita: string
          desconto_kg: number | null
          destino: string | null
          filial: string | null
          grao_roca_kg: number | null
          grao_roca_sacas: number | null
          hora_chegada: string | null
          id: string
          industria_id: string | null
          local_estoque_id: string | null
          nf_produtor: string | null
          observacoes: string | null
          peso_bruto_kg: number | null
          peso_fazenda_kg: number | null
          peso_liquido_kg: number | null
          peso_refugo_kg: number | null
          peso_seco_kg: number | null
          peso_verde_kg: number | null
          preco_g: number | null
          renda_liquida_pct: number | null
          rendimento_g: number | null
          romaneio_ref: string | null
          sacas: number | null
          sacas_boas: number | null
          safra_area_id: string
          taxa_secagem: number | null
          ticket_balanca: string | null
          toneladas: number | null
          umidade_pct: number | null
          updated_at: string
          valor_secagem: number | null
        }
        Insert: {
          aflatoxina_ppb?: number | null
          ativo?: boolean
          cliente_id: string
          created_at?: string
          data_colheita: string
          desconto_kg?: number | null
          destino?: string | null
          filial?: string | null
          grao_roca_kg?: number | null
          grao_roca_sacas?: number | null
          hora_chegada?: string | null
          id?: string
          industria_id?: string | null
          local_estoque_id?: string | null
          nf_produtor?: string | null
          observacoes?: string | null
          peso_bruto_kg?: number | null
          peso_fazenda_kg?: number | null
          peso_liquido_kg?: number | null
          peso_refugo_kg?: number | null
          peso_seco_kg?: number | null
          peso_verde_kg?: number | null
          preco_g?: number | null
          renda_liquida_pct?: number | null
          rendimento_g?: number | null
          romaneio_ref?: string | null
          sacas?: number | null
          sacas_boas?: number | null
          safra_area_id: string
          taxa_secagem?: number | null
          ticket_balanca?: string | null
          toneladas?: number | null
          umidade_pct?: number | null
          updated_at?: string
          valor_secagem?: number | null
        }
        Update: {
          aflatoxina_ppb?: number | null
          ativo?: boolean
          cliente_id?: string
          created_at?: string
          data_colheita?: string
          desconto_kg?: number | null
          destino?: string | null
          filial?: string | null
          grao_roca_kg?: number | null
          grao_roca_sacas?: number | null
          hora_chegada?: string | null
          id?: string
          industria_id?: string | null
          local_estoque_id?: string | null
          nf_produtor?: string | null
          observacoes?: string | null
          peso_bruto_kg?: number | null
          peso_fazenda_kg?: number | null
          peso_liquido_kg?: number | null
          peso_refugo_kg?: number | null
          peso_seco_kg?: number | null
          peso_verde_kg?: number | null
          preco_g?: number | null
          renda_liquida_pct?: number | null
          rendimento_g?: number | null
          romaneio_ref?: string | null
          sacas?: number | null
          sacas_boas?: number | null
          safra_area_id?: string
          taxa_secagem?: number | null
          ticket_balanca?: string | null
          toneladas?: number | null
          umidade_pct?: number | null
          updated_at?: string
          valor_secagem?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_colheita_industria_id_fkey"
            columns: ["industria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_colheita_local_estoque_id_fkey"
            columns: ["local_estoque_id"]
            isOneToOne: false
            referencedRelation: "agri_locais_estoque"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_colheita_safra_area_id_fkey"
            columns: ["safra_area_id"]
            isOneToOne: false
            referencedRelation: "agri_safra_area"
            referencedColumns: ["id"]
          },
        ]
      }
      agri_colheita_lancamentos: {
        Row: {
          ativo: boolean
          colheita_id: string
          created_at: string
          lancamento_id: string
          papel: string
        }
        Insert: {
          ativo?: boolean
          colheita_id: string
          created_at?: string
          lancamento_id: string
          papel: string
        }
        Update: {
          ativo?: boolean
          colheita_id?: string
          created_at?: string
          lancamento_id?: string
          papel?: string
        }
        Relationships: [
          {
            foreignKeyName: "agri_colheita_lancamentos_colheita_id_fkey"
            columns: ["colheita_id"]
            isOneToOne: false
            referencedRelation: "agri_colheita"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_colheita_lancamentos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_colheita_lancamentos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "agri_colheita_lancamentos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
        ]
      }
      agri_contratos_armazenagem: {
        Row: {
          ativo: boolean
          cliente_id: string
          created_at: string
          created_by: string | null
          documento_ref: string | null
          id: string
          local_id: string
          observacoes: string | null
          quebra_tecnica_base: string | null
          quebra_tecnica_pct: number | null
          quebra_tecnica_tipo: string
          taxa_armazenagem_unidade: string | null
          taxa_armazenagem_valor: number | null
          updated_at: string
          updated_by: string | null
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        Insert: {
          ativo?: boolean
          cliente_id: string
          created_at?: string
          created_by?: string | null
          documento_ref?: string | null
          id?: string
          local_id: string
          observacoes?: string | null
          quebra_tecnica_base?: string | null
          quebra_tecnica_pct?: number | null
          quebra_tecnica_tipo?: string
          taxa_armazenagem_unidade?: string | null
          taxa_armazenagem_valor?: number | null
          updated_at?: string
          updated_by?: string | null
          vigencia_fim?: string | null
          vigencia_inicio: string
        }
        Update: {
          ativo?: boolean
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          documento_ref?: string | null
          id?: string
          local_id?: string
          observacoes?: string | null
          quebra_tecnica_base?: string | null
          quebra_tecnica_pct?: number | null
          quebra_tecnica_tipo?: string
          taxa_armazenagem_unidade?: string | null
          taxa_armazenagem_valor?: number | null
          updated_at?: string
          updated_by?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "agri_contratos_armazenagem_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_contratos_armazenagem_local_id_fkey"
            columns: ["local_id"]
            isOneToOne: false
            referencedRelation: "agri_locais_estoque"
            referencedColumns: ["id"]
          },
        ]
      }
      agri_cotacao_graos: {
        Row: {
          classe_aflatoxina: string
          cliente_id: string
          created_at: string
          created_by: string | null
          cultura: string
          data_referencia: string
          fonte: string | null
          id: string
          observacoes: string | null
          preco_saca: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          classe_aflatoxina: string
          cliente_id: string
          created_at?: string
          created_by?: string | null
          cultura: string
          data_referencia: string
          fonte?: string | null
          id?: string
          observacoes?: string | null
          preco_saca: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          classe_aflatoxina?: string
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          cultura?: string
          data_referencia?: string
          fonte?: string | null
          id?: string
          observacoes?: string | null
          preco_saca?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      agri_estoque_movimentacoes: {
        Row: {
          ativo: boolean
          cancelado_em: string | null
          cancelado_por: string | null
          classe: string | null
          cliente_id: string
          created_at: string
          created_by: string | null
          cultura: string
          data_movimento: string
          id: string
          local_estoque_id: string
          motivo: string
          motivo_cancelamento: string | null
          observacoes: string | null
          quantidade: number
          safra_id: string
          tipo: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          ativo?: boolean
          cancelado_em?: string | null
          cancelado_por?: string | null
          classe?: string | null
          cliente_id: string
          created_at?: string
          created_by?: string | null
          cultura: string
          data_movimento: string
          id?: string
          local_estoque_id: string
          motivo: string
          motivo_cancelamento?: string | null
          observacoes?: string | null
          quantidade: number
          safra_id: string
          tipo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          cancelado_em?: string | null
          cancelado_por?: string | null
          classe?: string | null
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          cultura?: string
          data_movimento?: string
          id?: string
          local_estoque_id?: string
          motivo?: string
          motivo_cancelamento?: string | null
          observacoes?: string | null
          quantidade?: number
          safra_id?: string
          tipo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_estoque_movimentacoes_local_estoque_id_fkey"
            columns: ["local_estoque_id"]
            isOneToOne: false
            referencedRelation: "agri_locais_estoque"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_estoque_movimentacoes_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "financeiro_safras"
            referencedColumns: ["id"]
          },
        ]
      }
      agri_locais_estoque: {
        Row: {
          aliases: string[] | null
          ativo: boolean
          cliente_id: string
          codigo_externo: string | null
          created_at: string
          created_by: string | null
          fazenda_id: string | null
          fornecedor_id: string | null
          id: string
          nome: string
          observacoes: string | null
          tipo: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          aliases?: string[] | null
          ativo?: boolean
          cliente_id: string
          codigo_externo?: string | null
          created_at?: string
          created_by?: string | null
          fazenda_id?: string | null
          fornecedor_id?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          tipo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          aliases?: string[] | null
          ativo?: boolean
          cliente_id?: string
          codigo_externo?: string | null
          created_at?: string
          created_by?: string | null
          fazenda_id?: string | null
          fornecedor_id?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          tipo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_locais_estoque_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_locais_estoque_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_locais_estoque_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      agri_oc_entregas: {
        Row: {
          classe_aflatoxina: string | null
          cliente_id: string
          colheita_id: string | null
          created_at: string
          created_by: string | null
          id: string
          local_estoque_id: string
          observacoes: string | null
          operacao_id: string
          preco_saca: number | null
          sacas: number | null
          updated_at: string
          updated_by: string | null
          valor: number | null
        }
        Insert: {
          classe_aflatoxina?: string | null
          cliente_id: string
          colheita_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          local_estoque_id: string
          observacoes?: string | null
          operacao_id: string
          preco_saca?: number | null
          sacas?: number | null
          updated_at?: string
          updated_by?: string | null
          valor?: number | null
        }
        Update: {
          classe_aflatoxina?: string | null
          cliente_id?: string
          colheita_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          local_estoque_id?: string
          observacoes?: string | null
          operacao_id?: string
          preco_saca?: number | null
          sacas?: number | null
          updated_at?: string
          updated_by?: string | null
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_oc_entregas_local_estoque_id_fkey"
            columns: ["local_estoque_id"]
            isOneToOne: false
            referencedRelation: "agri_locais_estoque"
            referencedColumns: ["id"]
          },
        ]
      }
      agri_oc_insumos: {
        Row: {
          ativo: boolean
          cliente_id: string
          contrato_barter_id: string
          created_at: string
          created_by: string | null
          data_recebimento: string | null
          financeiro_lancamento_id: string | null
          id: string
          nf_numero: string | null
          observacoes: string | null
          plano_conta_id: string | null
          produto: string
          quantidade: number | null
          safra_id: string | null
          unidade: string | null
          updated_at: string
          updated_by: string | null
          valor: number
        }
        Insert: {
          ativo?: boolean
          cliente_id: string
          contrato_barter_id: string
          created_at?: string
          created_by?: string | null
          data_recebimento?: string | null
          financeiro_lancamento_id?: string | null
          id?: string
          nf_numero?: string | null
          observacoes?: string | null
          plano_conta_id?: string | null
          produto: string
          quantidade?: number | null
          safra_id?: string | null
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
          valor: number
        }
        Update: {
          ativo?: boolean
          cliente_id?: string
          contrato_barter_id?: string
          created_at?: string
          created_by?: string | null
          data_recebimento?: string | null
          financeiro_lancamento_id?: string | null
          id?: string
          nf_numero?: string | null
          observacoes?: string | null
          plano_conta_id?: string | null
          produto?: string
          quantidade?: number | null
          safra_id?: string | null
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
          valor?: number
        }
        Relationships: []
      }
      agri_oc_partes: {
        Row: {
          centro_custo: string | null
          cliente_id: string
          created_at: string
          created_by: string | null
          data_vencimento: string | null
          descricao: string | null
          financeiro_lancamento_id: string | null
          grupo_custo: string | null
          id: string
          incluso_no_total: boolean
          macro_custo: string | null
          natureza: string
          operacao_id: string
          plano_conta_id: string | null
          subcentro: string | null
          updated_at: string
          updated_by: string | null
          valor: number
        }
        Insert: {
          centro_custo?: string | null
          cliente_id: string
          created_at?: string
          created_by?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          financeiro_lancamento_id?: string | null
          grupo_custo?: string | null
          id?: string
          incluso_no_total?: boolean
          macro_custo?: string | null
          natureza: string
          operacao_id: string
          plano_conta_id?: string | null
          subcentro?: string | null
          updated_at?: string
          updated_by?: string | null
          valor: number
        }
        Update: {
          centro_custo?: string | null
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          financeiro_lancamento_id?: string | null
          grupo_custo?: string | null
          id?: string
          incluso_no_total?: boolean
          macro_custo?: string | null
          natureza?: string
          operacao_id?: string
          plano_conta_id?: string | null
          subcentro?: string | null
          updated_at?: string
          updated_by?: string | null
          valor?: number
        }
        Relationships: []
      }
      agri_operacoes_comerciais: {
        Row: {
          ativo: boolean
          cancelado_em: string | null
          cancelado_por: string | null
          cliente_id: string
          condicao_pagamento: string
          contraparte_fornecedor_id: string
          contrato_barter_id: string | null
          created_at: string
          created_by: string | null
          cultura: string
          data_operacao: string
          descontos: number | null
          fazenda_id: string | null
          id: string
          motivo_cancelamento: string | null
          observacoes: string | null
          safra_id: string
          status_comercial: string
          status_financeiro: string
          substitui_operacao_id: string | null
          tipo_operacao: string
          tipo_precificacao: string
          updated_at: string
          updated_by: string | null
          valor_bruto: number | null
          valor_liquido: number | null
        }
        Insert: {
          ativo?: boolean
          cancelado_em?: string | null
          cancelado_por?: string | null
          cliente_id: string
          condicao_pagamento?: string
          contraparte_fornecedor_id: string
          contrato_barter_id?: string | null
          created_at?: string
          created_by?: string | null
          cultura: string
          data_operacao?: string
          descontos?: number | null
          fazenda_id?: string | null
          id?: string
          motivo_cancelamento?: string | null
          observacoes?: string | null
          safra_id: string
          status_comercial?: string
          status_financeiro?: string
          substitui_operacao_id?: string | null
          tipo_operacao?: string
          tipo_precificacao?: string
          updated_at?: string
          updated_by?: string | null
          valor_bruto?: number | null
          valor_liquido?: number | null
        }
        Update: {
          ativo?: boolean
          cancelado_em?: string | null
          cancelado_por?: string | null
          cliente_id?: string
          condicao_pagamento?: string
          contraparte_fornecedor_id?: string
          contrato_barter_id?: string | null
          created_at?: string
          created_by?: string | null
          cultura?: string
          data_operacao?: string
          descontos?: number | null
          fazenda_id?: string | null
          id?: string
          motivo_cancelamento?: string | null
          observacoes?: string | null
          safra_id?: string
          status_comercial?: string
          status_financeiro?: string
          substitui_operacao_id?: string | null
          tipo_operacao?: string
          tipo_precificacao?: string
          updated_at?: string
          updated_by?: string | null
          valor_bruto?: number | null
          valor_liquido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_operacoes_comerciais_substitui_operacao_id_fkey"
            columns: ["substitui_operacao_id"]
            isOneToOne: false
            referencedRelation: "agri_operacoes_comerciais"
            referencedColumns: ["id"]
          },
        ]
      }
      agri_rateio_admin: {
        Row: {
          ano: number
          atividade: string
          cliente_id: string
          created_at: string
          id: string
          percentual: number
          updated_at: string
        }
        Insert: {
          ano: number
          atividade: string
          cliente_id: string
          created_at?: string
          id?: string
          percentual: number
          updated_at?: string
        }
        Update: {
          ano?: number
          atividade?: string
          cliente_id?: string
          created_at?: string
          id?: string
          percentual?: number
          updated_at?: string
        }
        Relationships: []
      }
      agri_safra_area: {
        Row: {
          area_plantada_ha: number
          ativo: boolean
          cliente_id: string
          created_at: string
          cultura: string
          data_colheita_prevista: string | null
          data_colheita_real: string | null
          data_plantio: string | null
          densidade_plantio: string | null
          id: string
          observacoes: string | null
          pasto_id: string
          safra_id: string
          status: string
          updated_at: string
          variedade: string | null
        }
        Insert: {
          area_plantada_ha: number
          ativo?: boolean
          cliente_id: string
          created_at?: string
          cultura: string
          data_colheita_prevista?: string | null
          data_colheita_real?: string | null
          data_plantio?: string | null
          densidade_plantio?: string | null
          id?: string
          observacoes?: string | null
          pasto_id: string
          safra_id: string
          status?: string
          updated_at?: string
          variedade?: string | null
        }
        Update: {
          area_plantada_ha?: number
          ativo?: boolean
          cliente_id?: string
          created_at?: string
          cultura?: string
          data_colheita_prevista?: string | null
          data_colheita_real?: string | null
          data_plantio?: string | null
          densidade_plantio?: string | null
          id?: string
          observacoes?: string | null
          pasto_id?: string
          safra_id?: string
          status?: string
          updated_at?: string
          variedade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agri_safra_area_pasto_id_fkey"
            columns: ["pasto_id"]
            isOneToOne: false
            referencedRelation: "pastos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agri_safra_area_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "financeiro_safras"
            referencedColumns: ["id"]
          },
        ]
      }
      analise_consultor: {
        Row: {
          ano: number
          cliente_id: string
          created_at: string
          data_fechamento: string | null
          data_geracao: string
          fazenda_id: string | null
          id: string
          json_blocos: Json
          mes: number
          observacoes_manuais: string | null
          periodo_texto: string
          status_fechamento: string
          updated_at: string
          usuario_gerador: string | null
          versao: number
        }
        Insert: {
          ano: number
          cliente_id: string
          created_at?: string
          data_fechamento?: string | null
          data_geracao?: string
          fazenda_id?: string | null
          id?: string
          json_blocos?: Json
          mes: number
          observacoes_manuais?: string | null
          periodo_texto?: string
          status_fechamento?: string
          updated_at?: string
          usuario_gerador?: string | null
          versao?: number
        }
        Update: {
          ano?: number
          cliente_id?: string
          created_at?: string
          data_fechamento?: string | null
          data_geracao?: string
          fazenda_id?: string | null
          id?: string
          json_blocos?: Json
          mes?: number
          observacoes_manuais?: string | null
          periodo_texto?: string
          status_fechamento?: string
          updated_at?: string
          usuario_gerador?: string | null
          versao?: number
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          acao: string
          cliente_id: string
          created_at: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          fazenda_id: string | null
          id: string
          modulo: string
          registro_id: string | null
          resumo: string | null
          tabela_origem: string
          usuario_id: string | null
        }
        Insert: {
          acao: string
          cliente_id: string
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          fazenda_id?: string | null
          id?: string
          modulo: string
          registro_id?: string | null
          resumo?: string | null
          tabela_origem: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          cliente_id?: string
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          fazenda_id?: string | null
          id?: string
          modulo?: string
          registro_id?: string | null
          resumo?: string | null
          tabela_origem?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      audit_log_movimentacoes: {
        Row: {
          acao: string
          cliente_id: string | null
          created_at: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          detalhes: Json | null
          fazenda_id: string | null
          financeiro_ids: string[] | null
          id: string
          lancamento_id: string | null
          movimentacao_id: string | null
          usuario_id: string | null
        }
        Insert: {
          acao: string
          cliente_id?: string | null
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          detalhes?: Json | null
          fazenda_id?: string | null
          financeiro_ids?: string[] | null
          id?: string
          lancamento_id?: string | null
          movimentacao_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          cliente_id?: string | null
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          detalhes?: Json | null
          fazenda_id?: string | null
          financeiro_ids?: string[] | null
          id?: string
          lancamento_id?: string | null
          movimentacao_id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      backup_lanc_transferencia_entrada_2020_nj_20260514: {
        Row: {
          abate_fornecedor_id: string | null
          abate_frigorifico: string | null
          acrescimos: number | null
          anexo_acerto_url: string | null
          anexo_nf_url: string | null
          ano_mes: string | null
          arroba: number | null
          boitel_id: string | null
          boitel_lote_id: string | null
          bonus_lista_trace: number | null
          bonus_precoce: number | null
          bonus_qualidade: number | null
          cancelado: boolean | null
          cancelado_em: string | null
          cancelado_por: string | null
          categoria: string | null
          categoria_destino: string | null
          categoria_id: string | null
          categoria_mae_id: string | null
          cenario: string | null
          cliente_id: string | null
          comprador_fornecedor: string | null
          comprador_fornecedor_id: string | null
          created_at: string | null
          created_by: string | null
          data: string | null
          data_abate: string | null
          data_embarque: string | null
          data_venda: string | null
          deducoes: number | null
          desconto_funrural: number | null
          desconto_qualidade: number | null
          destino_final: string | null
          detalhes_snapshot: Json | null
          doc_acerto: string | null
          fazenda_destino: string | null
          fazenda_destino_id: string | null
          fazenda_id: string | null
          fazenda_origem: string | null
          finalidade: string | null
          frigorifico: string | null
          hash_linha: string | null
          id: string | null
          instrucao: string | null
          lote: string | null
          lote_importacao_id: string | null
          motivo: string | null
          numero_documento: string | null
          numero_id: string | null
          observacao: string | null
          origem: string | null
          origem_registro: string | null
          outros_descontos: number | null
          pedido: string | null
          peso_carcaca_kg: number | null
          peso_medio_arrobas: number | null
          peso_medio_kg: number | null
          peso_total: number | null
          peso_vivo_total: number | null
          preco_arroba: number | null
          preco_medio_cabeca: number | null
          preco_unitario: number | null
          quantidade: number | null
          rendimento: number | null
          rendimento_carcaca: number | null
          sexo: string | null
          status_operacional: string | null
          tipo: string | null
          tipo_abate: string | null
          tipo_peso: string | null
          tipo_venda: string | null
          transferencia_par_id: string | null
          updated_at: string | null
          updated_by: string | null
          valor_total: number | null
        }
        Insert: {
          abate_fornecedor_id?: string | null
          abate_frigorifico?: string | null
          acrescimos?: number | null
          anexo_acerto_url?: string | null
          anexo_nf_url?: string | null
          ano_mes?: string | null
          arroba?: number | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          bonus_lista_trace?: number | null
          bonus_precoce?: number | null
          bonus_qualidade?: number | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria?: string | null
          categoria_destino?: string | null
          categoria_id?: string | null
          categoria_mae_id?: string | null
          cenario?: string | null
          cliente_id?: string | null
          comprador_fornecedor?: string | null
          comprador_fornecedor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_venda?: string | null
          deducoes?: number | null
          desconto_funrural?: number | null
          desconto_qualidade?: number | null
          destino_final?: string | null
          detalhes_snapshot?: Json | null
          doc_acerto?: string | null
          fazenda_destino?: string | null
          fazenda_destino_id?: string | null
          fazenda_id?: string | null
          fazenda_origem?: string | null
          finalidade?: string | null
          frigorifico?: string | null
          hash_linha?: string | null
          id?: string | null
          instrucao?: string | null
          lote?: string | null
          lote_importacao_id?: string | null
          motivo?: string | null
          numero_documento?: string | null
          numero_id?: string | null
          observacao?: string | null
          origem?: string | null
          origem_registro?: string | null
          outros_descontos?: number | null
          pedido?: string | null
          peso_carcaca_kg?: number | null
          peso_medio_arrobas?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          peso_vivo_total?: number | null
          preco_arroba?: number | null
          preco_medio_cabeca?: number | null
          preco_unitario?: number | null
          quantidade?: number | null
          rendimento?: number | null
          rendimento_carcaca?: number | null
          sexo?: string | null
          status_operacional?: string | null
          tipo?: string | null
          tipo_abate?: string | null
          tipo_peso?: string | null
          tipo_venda?: string | null
          transferencia_par_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_total?: number | null
        }
        Update: {
          abate_fornecedor_id?: string | null
          abate_frigorifico?: string | null
          acrescimos?: number | null
          anexo_acerto_url?: string | null
          anexo_nf_url?: string | null
          ano_mes?: string | null
          arroba?: number | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          bonus_lista_trace?: number | null
          bonus_precoce?: number | null
          bonus_qualidade?: number | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria?: string | null
          categoria_destino?: string | null
          categoria_id?: string | null
          categoria_mae_id?: string | null
          cenario?: string | null
          cliente_id?: string | null
          comprador_fornecedor?: string | null
          comprador_fornecedor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_venda?: string | null
          deducoes?: number | null
          desconto_funrural?: number | null
          desconto_qualidade?: number | null
          destino_final?: string | null
          detalhes_snapshot?: Json | null
          doc_acerto?: string | null
          fazenda_destino?: string | null
          fazenda_destino_id?: string | null
          fazenda_id?: string | null
          fazenda_origem?: string | null
          finalidade?: string | null
          frigorifico?: string | null
          hash_linha?: string | null
          id?: string | null
          instrucao?: string | null
          lote?: string | null
          lote_importacao_id?: string | null
          motivo?: string | null
          numero_documento?: string | null
          numero_id?: string | null
          observacao?: string | null
          origem?: string | null
          origem_registro?: string | null
          outros_descontos?: number | null
          pedido?: string | null
          peso_carcaca_kg?: number | null
          peso_medio_arrobas?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          peso_vivo_total?: number | null
          preco_arroba?: number | null
          preco_medio_cabeca?: number | null
          preco_unitario?: number | null
          quantidade?: number | null
          rendimento?: number | null
          rendimento_carcaca?: number | null
          sexo?: string | null
          status_operacional?: string | null
          tipo?: string | null
          tipo_abate?: string | null
          tipo_peso?: string | null
          tipo_venda?: string | null
          transferencia_par_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_total?: number | null
        }
        Relationships: []
      }
      bancos_referencia: {
        Row: {
          ativo: boolean
          codigo_banco: string
          created_at: string | null
          id: string
          nome_banco: string
          nome_curto: string
          ordem_exibicao: number
        }
        Insert: {
          ativo?: boolean
          codigo_banco: string
          created_at?: string | null
          id?: string
          nome_banco: string
          nome_curto: string
          ordem_exibicao?: number
        }
        Update: {
          ativo?: boolean
          codigo_banco?: string
          created_at?: string | null
          id?: string
          nome_banco?: string
          nome_curto?: string
          ordem_exibicao?: number
        }
        Relationships: []
      }
      bf_02b_controle: {
        Row: {
          afetadas_pag: number | null
          afetadas_status: number | null
          afetadas_venc: number | null
          aplicado_em: string | null
          cliente_id: string
          elegiveis: number
        }
        Insert: {
          afetadas_pag?: number | null
          afetadas_status?: number | null
          afetadas_venc?: number | null
          aplicado_em?: string | null
          cliente_id: string
          elegiveis: number
        }
        Update: {
          afetadas_pag?: number | null
          afetadas_status?: number | null
          afetadas_venc?: number | null
          aplicado_em?: string | null
          cliente_id?: string
          elegiveis?: number
        }
        Relationships: []
      }
      bkp_amb18: {
        Row: {
          ano_mes: string | null
          capturado_em: string
          cliente_id: string
          data_competencia: string | null
          data_pagamento_antes: string | null
          data_vencimento_antes: string | null
          id: string
          status_transacao: string | null
          updated_at_antes: string
          updated_at_depois: string | null
        }
        Insert: {
          ano_mes?: string | null
          capturado_em?: string
          cliente_id: string
          data_competencia?: string | null
          data_pagamento_antes?: string | null
          data_vencimento_antes?: string | null
          id: string
          status_transacao?: string | null
          updated_at_antes: string
          updated_at_depois?: string | null
        }
        Update: {
          ano_mes?: string | null
          capturado_em?: string
          cliente_id?: string
          data_competencia?: string | null
          data_pagamento_antes?: string | null
          data_vencimento_antes?: string | null
          id?: string
          status_transacao?: string | null
          updated_at_antes?: string
          updated_at_depois?: string | null
        }
        Relationships: []
      }
      bkp_bf_02b: {
        Row: {
          ano_mes: string | null
          capturado_em: string
          cliente_id: string
          data_competencia: string | null
          data_pagamento_antes: string | null
          data_vencimento_antes: string | null
          id: string
          status_transacao_antes: string | null
          updated_at_antes: string | null
          updated_at_depois: string | null
        }
        Insert: {
          ano_mes?: string | null
          capturado_em?: string
          cliente_id: string
          data_competencia?: string | null
          data_pagamento_antes?: string | null
          data_vencimento_antes?: string | null
          id: string
          status_transacao_antes?: string | null
          updated_at_antes?: string | null
          updated_at_depois?: string | null
        }
        Update: {
          ano_mes?: string | null
          capturado_em?: string
          cliente_id?: string
          data_competencia?: string | null
          data_pagamento_antes?: string | null
          data_vencimento_antes?: string | null
          id?: string
          status_transacao_antes?: string | null
          updated_at_antes?: string | null
          updated_at_depois?: string | null
        }
        Relationships: []
      }
      bkp_fin_normalizacao_01_20260829: {
        Row: {
          cliente_id: string | null
          fornecedor_id: string
          gravado_em: string
          nome: string | null
          nome_normalizado_ant: string | null
        }
        Insert: {
          cliente_id?: string | null
          fornecedor_id: string
          gravado_em?: string
          nome?: string | null
          nome_normalizado_ant?: string | null
        }
        Update: {
          cliente_id?: string | null
          fornecedor_id?: string
          gravado_em?: string
          nome?: string | null
          nome_normalizado_ant?: string | null
        }
        Relationships: []
      }
      bkp_lanc_forn_oc_20260828: {
        Row: {
          backup_em: string | null
          fornecedor_id: string | null
          fornecedor_nome_snapshot: string | null
          id: string | null
          operacao_id: string | null
          quantidade: number | null
          valor_total: number | null
        }
        Insert: {
          backup_em?: string | null
          fornecedor_id?: string | null
          fornecedor_nome_snapshot?: string | null
          id?: string | null
          operacao_id?: string | null
          quantidade?: number | null
          valor_total?: number | null
        }
        Update: {
          backup_em?: string | null
          fornecedor_id?: string | null
          fornecedor_nome_snapshot?: string | null
          id?: string | null
          operacao_id?: string | null
          quantidade?: number | null
          valor_total?: number | null
        }
        Relationships: []
      }
      bkp_monterrey_tipouso_20260820: {
        Row: {
          ano_mes: string | null
          id: string | null
          pasto_id: string | null
          tipo_uso_mes: string | null
        }
        Insert: {
          ano_mes?: string | null
          id?: string | null
          pasto_id?: string | null
          tipo_uso_mes?: string | null
        }
        Update: {
          ano_mes?: string | null
          id?: string | null
          pasto_id?: string | null
          tipo_uso_mes?: string | null
        }
        Relationships: []
      }
      bkp_oc_canceladas_20260827: {
        Row: {
          acrescimos: number | null
          backup_em: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          categoria_negociada: string | null
          cenario: string | null
          cliente_id: string | null
          condicao_pagamento: string | null
          contraparte_id: string | null
          created_at: string | null
          created_by: string | null
          data_abate: string | null
          data_embarque: string | null
          data_operacao: string | null
          data_pagamento_prevista: string | null
          descontos: number | null
          entrega_encerrada: boolean | null
          entrega_encerrada_em: string | null
          entrega_encerrada_motivo: string | null
          entrega_encerrada_por: string | null
          erro_sincronizacao: string | null
          fazenda_id: string | null
          hash_financeiro_esperado: string | null
          id: string | null
          is_teste: boolean | null
          modalidade_comercial: string | null
          numero_documento: string | null
          observacoes: string | null
          peso_carcaca_fonte: string | null
          peso_carcaca_kg_total: number | null
          peso_medio_negociado_kg: number | null
          peso_negociado_soberano: string | null
          peso_total_negociado_kg: number | null
          preco_unitario: number | null
          qtd_negociada: number | null
          rascunho: boolean | null
          rendimento_carcaca: number | null
          responsavel: string | null
          responsavel_nome_snapshot: string | null
          sincronizado_em: string | null
          status_comercial: string | null
          status_financeiro: string | null
          tipo_operacao: string | null
          tipo_peso: string | null
          tipo_precificacao: string | null
          ultima_tentativa_em: string | null
          updated_at: string | null
          updated_by: string | null
          valor_acordado: number | null
          valor_bruto: number | null
          valor_estimado: number | null
          valor_total: number | null
          versao: number | null
        }
        Insert: {
          acrescimos?: number | null
          backup_em?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          categoria_negociada?: string | null
          cenario?: string | null
          cliente_id?: string | null
          condicao_pagamento?: string | null
          contraparte_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_operacao?: string | null
          data_pagamento_prevista?: string | null
          descontos?: number | null
          entrega_encerrada?: boolean | null
          entrega_encerrada_em?: string | null
          entrega_encerrada_motivo?: string | null
          entrega_encerrada_por?: string | null
          erro_sincronizacao?: string | null
          fazenda_id?: string | null
          hash_financeiro_esperado?: string | null
          id?: string | null
          is_teste?: boolean | null
          modalidade_comercial?: string | null
          numero_documento?: string | null
          observacoes?: string | null
          peso_carcaca_fonte?: string | null
          peso_carcaca_kg_total?: number | null
          peso_medio_negociado_kg?: number | null
          peso_negociado_soberano?: string | null
          peso_total_negociado_kg?: number | null
          preco_unitario?: number | null
          qtd_negociada?: number | null
          rascunho?: boolean | null
          rendimento_carcaca?: number | null
          responsavel?: string | null
          responsavel_nome_snapshot?: string | null
          sincronizado_em?: string | null
          status_comercial?: string | null
          status_financeiro?: string | null
          tipo_operacao?: string | null
          tipo_peso?: string | null
          tipo_precificacao?: string | null
          ultima_tentativa_em?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_acordado?: number | null
          valor_bruto?: number | null
          valor_estimado?: number | null
          valor_total?: number | null
          versao?: number | null
        }
        Update: {
          acrescimos?: number | null
          backup_em?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          categoria_negociada?: string | null
          cenario?: string | null
          cliente_id?: string | null
          condicao_pagamento?: string | null
          contraparte_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_operacao?: string | null
          data_pagamento_prevista?: string | null
          descontos?: number | null
          entrega_encerrada?: boolean | null
          entrega_encerrada_em?: string | null
          entrega_encerrada_motivo?: string | null
          entrega_encerrada_por?: string | null
          erro_sincronizacao?: string | null
          fazenda_id?: string | null
          hash_financeiro_esperado?: string | null
          id?: string | null
          is_teste?: boolean | null
          modalidade_comercial?: string | null
          numero_documento?: string | null
          observacoes?: string | null
          peso_carcaca_fonte?: string | null
          peso_carcaca_kg_total?: number | null
          peso_medio_negociado_kg?: number | null
          peso_negociado_soberano?: string | null
          peso_total_negociado_kg?: number | null
          preco_unitario?: number | null
          qtd_negociada?: number | null
          rascunho?: boolean | null
          rendimento_carcaca?: number | null
          responsavel?: string | null
          responsavel_nome_snapshot?: string | null
          sincronizado_em?: string | null
          status_comercial?: string | null
          status_financeiro?: string | null
          tipo_operacao?: string | null
          tipo_peso?: string | null
          tipo_precificacao?: string | null
          ultima_tentativa_em?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_acordado?: number | null
          valor_bruto?: number | null
          valor_estimado?: number | null
          valor_total?: number | null
          versao?: number | null
        }
        Relationships: []
      }
      bkp_oc_compromissos_canc_20260827: {
        Row: {
          backup_em: string | null
          centro_custo: string | null
          cliente_id: string | null
          componente: string | null
          created_at: string | null
          descricao: string | null
          favorecido_id: string | null
          grupo_custo: string | null
          id: string | null
          lote_id: string | null
          macro_custo: string | null
          natureza: string | null
          operacao_id: string | null
          plano_conta_id: string | null
          status: string | null
          subcentro: string | null
          updated_at: string | null
          valor_total: number | null
        }
        Insert: {
          backup_em?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          componente?: string | null
          created_at?: string | null
          descricao?: string | null
          favorecido_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          lote_id?: string | null
          macro_custo?: string | null
          natureza?: string | null
          operacao_id?: string | null
          plano_conta_id?: string | null
          status?: string | null
          subcentro?: string | null
          updated_at?: string | null
          valor_total?: number | null
        }
        Update: {
          backup_em?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          componente?: string | null
          created_at?: string | null
          descricao?: string | null
          favorecido_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          lote_id?: string | null
          macro_custo?: string | null
          natureza?: string | null
          operacao_id?: string | null
          plano_conta_id?: string | null
          status?: string | null
          subcentro?: string | null
          updated_at?: string | null
          valor_total?: number | null
        }
        Relationships: []
      }
      bkp_oc_documentos_canc_20260827: {
        Row: {
          backup_em: string | null
          cancelado: boolean | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          chave_acesso: string | null
          cliente_id: string | null
          data_emissao: string | null
          documento_origem_id: string | null
          especie: string | null
          id: string | null
          nome: string | null
          numero: string | null
          observacao: string | null
          operacao_id: string | null
          serie: string | null
          tamanho_bytes: number | null
          tipo: string | null
          updated_at: string | null
          updated_by: string | null
          uploaded_em: string | null
          uploaded_por: string | null
          url: string | null
          versao: number | null
        }
        Insert: {
          backup_em?: string | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          chave_acesso?: string | null
          cliente_id?: string | null
          data_emissao?: string | null
          documento_origem_id?: string | null
          especie?: string | null
          id?: string | null
          nome?: string | null
          numero?: string | null
          observacao?: string | null
          operacao_id?: string | null
          serie?: string | null
          tamanho_bytes?: number | null
          tipo?: string | null
          updated_at?: string | null
          updated_by?: string | null
          uploaded_em?: string | null
          uploaded_por?: string | null
          url?: string | null
          versao?: number | null
        }
        Update: {
          backup_em?: string | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          chave_acesso?: string | null
          cliente_id?: string | null
          data_emissao?: string | null
          documento_origem_id?: string | null
          especie?: string | null
          id?: string | null
          nome?: string | null
          numero?: string | null
          observacao?: string | null
          operacao_id?: string | null
          serie?: string | null
          tamanho_bytes?: number | null
          tipo?: string | null
          updated_at?: string | null
          updated_by?: string | null
          uploaded_em?: string | null
          uploaded_por?: string | null
          url?: string | null
          versao?: number | null
        }
        Relationships: []
      }
      bkp_oc_eventos_canc_20260827: {
        Row: {
          acao: string | null
          backup_em: string | null
          cliente_id: string | null
          created_at: string | null
          dados_anteriores: Json | null
          dados_novos: Json | null
          detalhes: Json | null
          id: string | null
          operacao_id: string | null
          origem: string | null
          usuario_id: string | null
        }
        Insert: {
          acao?: string | null
          backup_em?: string | null
          cliente_id?: string | null
          created_at?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          detalhes?: Json | null
          id?: string | null
          operacao_id?: string | null
          origem?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string | null
          backup_em?: string | null
          cliente_id?: string | null
          created_at?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          detalhes?: Json | null
          id?: string | null
          operacao_id?: string | null
          origem?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      bkp_oc_liquidacoes_canc_20260827: {
        Row: {
          backup_em: string | null
          cliente_id: string | null
          created_at: string | null
          created_by: string | null
          data: string | null
          descricao: string | null
          estornado: boolean | null
          estornado_em: string | null
          estornado_por: string | null
          estorno_motivo: string | null
          financeiro_lancamento_id: string | null
          forma: string | null
          id: string | null
          natureza: string | null
          observacao: string | null
          operacao_id: string | null
          origem: string | null
          permuta_descricao_bem: string | null
          permuta_documento_url: string | null
          permuta_tipo_bem: string | null
          permuta_valor_atribuido: number | null
          updated_at: string | null
          updated_by: string | null
          valor: number | null
        }
        Insert: {
          backup_em?: string | null
          cliente_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string | null
          descricao?: string | null
          estornado?: boolean | null
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          financeiro_lancamento_id?: string | null
          forma?: string | null
          id?: string | null
          natureza?: string | null
          observacao?: string | null
          operacao_id?: string | null
          origem?: string | null
          permuta_descricao_bem?: string | null
          permuta_documento_url?: string | null
          permuta_tipo_bem?: string | null
          permuta_valor_atribuido?: number | null
          updated_at?: string | null
          updated_by?: string | null
          valor?: number | null
        }
        Update: {
          backup_em?: string | null
          cliente_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string | null
          descricao?: string | null
          estornado?: boolean | null
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          financeiro_lancamento_id?: string | null
          forma?: string | null
          id?: string | null
          natureza?: string | null
          observacao?: string | null
          operacao_id?: string | null
          origem?: string | null
          permuta_descricao_bem?: string | null
          permuta_documento_url?: string | null
          permuta_tipo_bem?: string | null
          permuta_valor_atribuido?: number | null
          updated_at?: string | null
          updated_by?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      bkp_oc_lotes_canc_20260827: {
        Row: {
          backup_em: string | null
          categoria_negociada: string | null
          cliente_id: string | null
          created_at: string | null
          created_by: string | null
          criterio_valor: string | null
          id: string | null
          operacao_id: string | null
          ordem: number | null
          peso_medio_negociado_kg: number | null
          qtd_negociada: number | null
          updated_at: string | null
          updated_by: string | null
          valor_informado: number | null
        }
        Insert: {
          backup_em?: string | null
          categoria_negociada?: string | null
          cliente_id?: string | null
          created_at?: string | null
          created_by?: string | null
          criterio_valor?: string | null
          id?: string | null
          operacao_id?: string | null
          ordem?: number | null
          peso_medio_negociado_kg?: number | null
          qtd_negociada?: number | null
          updated_at?: string | null
          updated_by?: string | null
          valor_informado?: number | null
        }
        Update: {
          backup_em?: string | null
          categoria_negociada?: string | null
          cliente_id?: string | null
          created_at?: string | null
          created_by?: string | null
          criterio_valor?: string | null
          id?: string | null
          operacao_id?: string | null
          ordem?: number | null
          peso_medio_negociado_kg?: number | null
          qtd_negociada?: number | null
          updated_at?: string | null
          updated_by?: string | null
          valor_informado?: number | null
        }
        Relationships: []
      }
      bkp_oc_movimentacoes_canc_20260827: {
        Row: {
          backup_em: string | null
          cliente_id: string | null
          created_at: string | null
          created_by: string | null
          id: string | null
          movimentacao_id: string | null
          operacao_id: string | null
          operacao_lote_id: string | null
        }
        Insert: {
          backup_em?: string | null
          cliente_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          movimentacao_id?: string | null
          operacao_id?: string | null
          operacao_lote_id?: string | null
        }
        Update: {
          backup_em?: string | null
          cliente_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          movimentacao_id?: string | null
          operacao_id?: string | null
          operacao_lote_id?: string | null
        }
        Relationships: []
      }
      bkp_oc_parcelas_canc_20260827: {
        Row: {
          backup_em: string | null
          cliente_id: string | null
          conta_bancaria_id: string | null
          created_at: string | null
          forma: string | null
          id: string | null
          programacao_id: string | null
          sequencia: number | null
          status: string | null
          updated_at: string | null
          valor: number | null
          vencimento: string | null
        }
        Insert: {
          backup_em?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          forma?: string | null
          id?: string | null
          programacao_id?: string | null
          sequencia?: number | null
          status?: string | null
          updated_at?: string | null
          valor?: number | null
          vencimento?: string | null
        }
        Update: {
          backup_em?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          forma?: string | null
          id?: string | null
          programacao_id?: string | null
          sequencia?: number | null
          status?: string | null
          updated_at?: string | null
          valor?: number | null
          vencimento?: string | null
        }
        Relationships: []
      }
      bkp_oc_partes_canc_20260827: {
        Row: {
          backup_em: string | null
          cancelada: boolean | null
          cancelada_em: string | null
          cancelada_motivo: string | null
          cancelada_por: string | null
          centro_custo: string | null
          chave_idempotencia: string | null
          cliente_id: string | null
          componente: string | null
          created_at: string | null
          data_vencimento: string | null
          descricao: string | null
          documento_componente_id: string | null
          documento_id: string | null
          favorecido_id: string | null
          financeiro_lancamento_id: string | null
          grupo_custo: string | null
          id: string | null
          incluso_no_total: boolean | null
          lote_id: string | null
          macro_custo: string | null
          natureza: string | null
          operacao_id: string | null
          origem: string | null
          plano_conta_id: string | null
          programacao_parcela_id: string | null
          quantidade_parcelas: number | null
          sem_movimentacao_caixa: boolean | null
          sequencia_parcela: number | null
          subcentro: string | null
          updated_at: string | null
          valor: number | null
        }
        Insert: {
          backup_em?: string | null
          cancelada?: boolean | null
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          centro_custo?: string | null
          chave_idempotencia?: string | null
          cliente_id?: string | null
          componente?: string | null
          created_at?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          documento_componente_id?: string | null
          documento_id?: string | null
          favorecido_id?: string | null
          financeiro_lancamento_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          incluso_no_total?: boolean | null
          lote_id?: string | null
          macro_custo?: string | null
          natureza?: string | null
          operacao_id?: string | null
          origem?: string | null
          plano_conta_id?: string | null
          programacao_parcela_id?: string | null
          quantidade_parcelas?: number | null
          sem_movimentacao_caixa?: boolean | null
          sequencia_parcela?: number | null
          subcentro?: string | null
          updated_at?: string | null
          valor?: number | null
        }
        Update: {
          backup_em?: string | null
          cancelada?: boolean | null
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          centro_custo?: string | null
          chave_idempotencia?: string | null
          cliente_id?: string | null
          componente?: string | null
          created_at?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          documento_componente_id?: string | null
          documento_id?: string | null
          favorecido_id?: string | null
          financeiro_lancamento_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          incluso_no_total?: boolean | null
          lote_id?: string | null
          macro_custo?: string | null
          natureza?: string | null
          operacao_id?: string | null
          origem?: string | null
          plano_conta_id?: string | null
          programacao_parcela_id?: string | null
          quantidade_parcelas?: number | null
          sem_movimentacao_caixa?: boolean | null
          sequencia_parcela?: number | null
          subcentro?: string | null
          updated_at?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      bkp_oc_programacoes_canc_20260827: {
        Row: {
          backup_em: string | null
          cliente_id: string | null
          compromisso_id: string | null
          condicoes: string | null
          created_at: string | null
          id: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          backup_em?: string | null
          cliente_id?: string | null
          compromisso_id?: string | null
          condicoes?: string | null
          created_at?: string | null
          id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          backup_em?: string | null
          cliente_id?: string | null
          compromisso_id?: string | null
          condicoes?: string | null
          created_at?: string | null
          id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      bkp_oc_titulo_conta_20260827: {
        Row: {
          backup_em: string | null
          cliente_id: string | null
          conta_bancaria_id: string | null
          conta_parcela: string | null
          descricao: string | null
          id: string | null
          operacao_id: string | null
          parte_id: string | null
          programacao_parcela_id: string | null
          status_transacao: string | null
          valor: number | null
        }
        Insert: {
          backup_em?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          conta_parcela?: string | null
          descricao?: string | null
          id?: string | null
          operacao_id?: string | null
          parte_id?: string | null
          programacao_parcela_id?: string | null
          status_transacao?: string | null
          valor?: number | null
        }
        Update: {
          backup_em?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          conta_parcela?: string | null
          descricao?: string | null
          id?: string | null
          operacao_id?: string | null
          parte_id?: string | null
          programacao_parcela_id?: string | null
          status_transacao?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      bkp_oc_venda_cutover_20260830: {
        Row: {
          abate_fornecedor_id: string | null
          abate_frigorifico: string | null
          acrescimos: number | null
          anexo_acerto_url: string | null
          anexo_nf_url: string | null
          ano_mes: string | null
          arroba: number | null
          boitel_id: string | null
          boitel_lote_id: string | null
          bonus_lista_trace: number | null
          bonus_precoce: number | null
          bonus_qualidade: number | null
          cancelado: boolean | null
          cancelado_em: string | null
          cancelado_por: string | null
          categoria: string | null
          categoria_destino: string | null
          categoria_id: string | null
          categoria_mae_id: string | null
          cenario: string | null
          cliente_id: string | null
          comprador_fornecedor: string | null
          comprador_fornecedor_id: string | null
          created_at: string | null
          created_by: string | null
          data: string | null
          data_abate: string | null
          data_embarque: string | null
          data_venda: string | null
          deducoes: number | null
          desconto_funrural: number | null
          desconto_qualidade: number | null
          destino_final: string | null
          detalhes_snapshot: Json | null
          doc_acerto: string | null
          fazenda_destino: string | null
          fazenda_destino_id: string | null
          fazenda_id: string | null
          fazenda_origem: string | null
          finalidade: string | null
          fornecedor_id: string | null
          fornecedor_nome_snapshot: string | null
          frigorifico: string | null
          hash_linha: string | null
          id: string | null
          instrucao: string | null
          lote: string | null
          lote_importacao_id: string | null
          motivo: string | null
          numero_documento: string | null
          numero_id: string | null
          observacao: string | null
          origem: string | null
          origem_registro: string | null
          outros_descontos: number | null
          pedido: string | null
          peso_carcaca_kg: number | null
          peso_medio_arrobas: number | null
          peso_medio_kg: number | null
          peso_total: number | null
          peso_vivo_total: number | null
          preco_arroba: number | null
          preco_medio_cabeca: number | null
          preco_unitario: number | null
          quantidade: number | null
          rendimento: number | null
          rendimento_carcaca: number | null
          sexo: string | null
          status_operacional: string | null
          tipo: string | null
          tipo_abate: string | null
          tipo_peso: string | null
          tipo_venda: string | null
          transferencia_par_id: string | null
          updated_at: string | null
          updated_by: string | null
          valor_total: number | null
        }
        Insert: {
          abate_fornecedor_id?: string | null
          abate_frigorifico?: string | null
          acrescimos?: number | null
          anexo_acerto_url?: string | null
          anexo_nf_url?: string | null
          ano_mes?: string | null
          arroba?: number | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          bonus_lista_trace?: number | null
          bonus_precoce?: number | null
          bonus_qualidade?: number | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria?: string | null
          categoria_destino?: string | null
          categoria_id?: string | null
          categoria_mae_id?: string | null
          cenario?: string | null
          cliente_id?: string | null
          comprador_fornecedor?: string | null
          comprador_fornecedor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_venda?: string | null
          deducoes?: number | null
          desconto_funrural?: number | null
          desconto_qualidade?: number | null
          destino_final?: string | null
          detalhes_snapshot?: Json | null
          doc_acerto?: string | null
          fazenda_destino?: string | null
          fazenda_destino_id?: string | null
          fazenda_id?: string | null
          fazenda_origem?: string | null
          finalidade?: string | null
          fornecedor_id?: string | null
          fornecedor_nome_snapshot?: string | null
          frigorifico?: string | null
          hash_linha?: string | null
          id?: string | null
          instrucao?: string | null
          lote?: string | null
          lote_importacao_id?: string | null
          motivo?: string | null
          numero_documento?: string | null
          numero_id?: string | null
          observacao?: string | null
          origem?: string | null
          origem_registro?: string | null
          outros_descontos?: number | null
          pedido?: string | null
          peso_carcaca_kg?: number | null
          peso_medio_arrobas?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          peso_vivo_total?: number | null
          preco_arroba?: number | null
          preco_medio_cabeca?: number | null
          preco_unitario?: number | null
          quantidade?: number | null
          rendimento?: number | null
          rendimento_carcaca?: number | null
          sexo?: string | null
          status_operacional?: string | null
          tipo?: string | null
          tipo_abate?: string | null
          tipo_peso?: string | null
          tipo_venda?: string | null
          transferencia_par_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_total?: number | null
        }
        Update: {
          abate_fornecedor_id?: string | null
          abate_frigorifico?: string | null
          acrescimos?: number | null
          anexo_acerto_url?: string | null
          anexo_nf_url?: string | null
          ano_mes?: string | null
          arroba?: number | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          bonus_lista_trace?: number | null
          bonus_precoce?: number | null
          bonus_qualidade?: number | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria?: string | null
          categoria_destino?: string | null
          categoria_id?: string | null
          categoria_mae_id?: string | null
          cenario?: string | null
          cliente_id?: string | null
          comprador_fornecedor?: string | null
          comprador_fornecedor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_venda?: string | null
          deducoes?: number | null
          desconto_funrural?: number | null
          desconto_qualidade?: number | null
          destino_final?: string | null
          detalhes_snapshot?: Json | null
          doc_acerto?: string | null
          fazenda_destino?: string | null
          fazenda_destino_id?: string | null
          fazenda_id?: string | null
          fazenda_origem?: string | null
          finalidade?: string | null
          fornecedor_id?: string | null
          fornecedor_nome_snapshot?: string | null
          frigorifico?: string | null
          hash_linha?: string | null
          id?: string | null
          instrucao?: string | null
          lote?: string | null
          lote_importacao_id?: string | null
          motivo?: string | null
          numero_documento?: string | null
          numero_id?: string | null
          observacao?: string | null
          origem?: string | null
          origem_registro?: string | null
          outros_descontos?: number | null
          pedido?: string | null
          peso_carcaca_kg?: number | null
          peso_medio_arrobas?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          peso_vivo_total?: number | null
          preco_arroba?: number | null
          preco_medio_cabeca?: number | null
          preco_unitario?: number | null
          quantidade?: number | null
          rendimento?: number | null
          rendimento_carcaca?: number | null
          sexo?: string | null
          status_operacional?: string | null
          tipo?: string | null
          tipo_abate?: string | null
          tipo_peso?: string | null
          tipo_venda?: string | null
          transferencia_par_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_total?: number | null
        }
        Relationships: []
      }
      bkp_si_muchachas_bois_20260820: {
        Row: {
          ano: number | null
          categoria: string | null
          categoria_id: string | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          id: string | null
          mes: number | null
          peso_medio_kg: number | null
          peso_total: number | null
          preco_kg: number | null
          quantidade: number | null
        }
        Insert: {
          ano?: number | null
          categoria?: string | null
          categoria_id?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string | null
          mes?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          preco_kg?: number | null
          quantidade?: number | null
        }
        Update: {
          ano?: number | null
          categoria?: string | null
          categoria_id?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string | null
          mes?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          preco_kg?: number | null
          quantidade?: number | null
        }
        Relationships: []
      }
      boitel_adiantamentos: {
        Row: {
          cliente_id: string
          created_at: string
          data: string
          descricao: string | null
          id: string
          lote_id: string
          valor: number
        }
        Insert: {
          cliente_id: string
          created_at?: string
          data: string
          descricao?: string | null
          id?: string
          lote_id: string
          valor?: number
        }
        Update: {
          cliente_id?: string
          created_at?: string
          data?: string
          descricao?: string | null
          id?: string
          lote_id?: string
          valor?: number
        }
        Relationships: []
      }
      boitel_lotes: {
        Row: {
          cliente_id: string
          created_at: string
          data_entrada: string | null
          data_saida_prevista: string | null
          data_saida_real: string | null
          fazenda_id: string
          id: string
          nome: string
          status: string
          updated_at: string
        }
        Insert: {
          cliente_id: string
          created_at?: string
          data_entrada?: string | null
          data_saida_prevista?: string | null
          data_saida_real?: string | null
          fazenda_id: string
          id?: string
          nome: string
          status?: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          data_entrada?: string | null
          data_saida_prevista?: string | null
          data_saida_real?: string | null
          fazenda_id?: string
          id?: string
          nome?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      boitel_operacoes: {
        Row: {
          cliente_id: string
          created_at: string
          data: string
          id: string
          lote_id: string
          observacoes: string | null
          peso_total_kg: number
          quantidade: number
          tipo: string
          updated_at: string
          valor: number
        }
        Insert: {
          cliente_id: string
          created_at?: string
          data: string
          id?: string
          lote_id: string
          observacoes?: string | null
          peso_total_kg?: number
          quantidade?: number
          tipo: string
          updated_at?: string
          valor?: number
        }
        Update: {
          cliente_id?: string
          created_at?: string
          data?: string
          id?: string
          lote_id?: string
          observacoes?: string | null
          peso_total_kg?: number
          quantidade?: number
          tipo?: string
          updated_at?: string
          valor?: number
        }
        Relationships: []
      }
      boitel_planejamento: {
        Row: {
          ano: number
          cabecas_previstas: number
          cliente_id: string
          created_at: string
          diaria_prevista: number
          fazenda_id: string
          id: string
          mes: number
          receita_prevista: number
          updated_at: string
        }
        Insert: {
          ano: number
          cabecas_previstas?: number
          cliente_id: string
          created_at?: string
          diaria_prevista?: number
          fazenda_id: string
          id?: string
          mes: number
          receita_prevista?: number
          updated_at?: string
        }
        Update: {
          ano?: number
          cabecas_previstas?: number
          cliente_id?: string
          created_at?: string
          diaria_prevista?: number
          fazenda_id?: string
          id?: string
          mes?: number
          receita_prevista?: number
          updated_at?: string
        }
        Relationships: []
      }
      boitel_planejamento_historico: {
        Row: {
          created_at: string
          dados: Json
          id: string
          planejamento_id: string
          versao: number
        }
        Insert: {
          created_at?: string
          dados?: Json
          id?: string
          planejamento_id: string
          versao: number
        }
        Update: {
          created_at?: string
          dados?: Json
          id?: string
          planejamento_id?: string
          versao?: number
        }
        Relationships: []
      }
      categorias: {
        Row: {
          created_at: string | null
          id: string
          nome: string
          ordem: number | null
          tipo: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
          ordem?: number | null
          tipo: string
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          tipo?: string
        }
        Relationships: []
      }
      categorias_rebanho: {
        Row: {
          ativo: boolean | null
          codigo: string | null
          created_at: string | null
          id: string
          nome: string | null
          ordem_exibicao: number | null
        }
        Insert: {
          ativo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          id?: string
          nome?: string | null
          ordem_exibicao?: number | null
        }
        Update: {
          ativo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          id?: string
          nome?: string | null
          ordem_exibicao?: number | null
        }
        Relationships: []
      }
      cfg_categoria_parametros: {
        Row: {
          ativo: boolean | null
          categoria_codigo: string
          categoria_id: string
          categoria_proxima: string | null
          cliente_id: string
          created_at: string
          gmd_meta_kg: number | null
          grupo: string
          id: string
          is_default: boolean | null
          ordem_hierarquia: number
          peso_evolucao_kg: number | null
          peso_max_kg: number
          peso_medio_entrada_kg: number | null
          peso_medio_saida_kg: number | null
          peso_min_kg: number
          updated_at: string
        }
        Insert: {
          ativo?: boolean | null
          categoria_codigo: string
          categoria_id: string
          categoria_proxima?: string | null
          cliente_id: string
          created_at?: string
          gmd_meta_kg?: number | null
          grupo: string
          id?: string
          is_default?: boolean | null
          ordem_hierarquia: number
          peso_evolucao_kg?: number | null
          peso_max_kg: number
          peso_medio_entrada_kg?: number | null
          peso_medio_saida_kg?: number | null
          peso_min_kg: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          categoria_codigo?: string
          categoria_id?: string
          categoria_proxima?: string | null
          cliente_id?: string
          created_at?: string
          gmd_meta_kg?: number | null
          grupo?: string
          id?: string
          is_default?: boolean | null
          ordem_hierarquia?: number
          peso_evolucao_kg?: number | null
          peso_max_kg?: number
          peso_medio_entrada_kg?: number | null
          peso_medio_saida_kg?: number | null
          peso_min_kg?: number
          updated_at?: string
        }
        Relationships: []
      }
      chuvas: {
        Row: {
          cliente_id: string | null
          created_at: string | null
          created_by: string | null
          data: string
          fazenda_id: string
          id: string
          milimetros: number
        }
        Insert: {
          cliente_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data: string
          fazenda_id: string
          id?: string
          milimetros?: number
        }
        Update: {
          cliente_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string
          fazenda_id?: string
          id?: string
          milimetros?: number
        }
        Relationships: [
          {
            foreignKeyName: "chuvas_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      chuvas_backup_20260516: {
        Row: {
          cliente_id: string | null
          created_at: string | null
          data: string | null
          fazenda_id: string | null
          id: string | null
          milimetros: number | null
        }
        Insert: {
          cliente_id?: string | null
          created_at?: string | null
          data?: string | null
          fazenda_id?: string | null
          id?: string | null
          milimetros?: number | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string | null
          data?: string | null
          fazenda_id?: string | null
          id?: string | null
          milimetros?: number | null
        }
        Relationships: []
      }
      classificacao_bloco_itens: {
        Row: {
          bloco_id: string
          id: string
          lancamento_id: string | null
          staging_id: string | null
        }
        Insert: {
          bloco_id: string
          id?: string
          lancamento_id?: string | null
          staging_id?: string | null
        }
        Update: {
          bloco_id?: string
          id?: string
          lancamento_id?: string | null
          staging_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classificacao_bloco_itens_bloco_id_fkey"
            columns: ["bloco_id"]
            isOneToOne: false
            referencedRelation: "classificacao_blocos"
            referencedColumns: ["id"]
          },
        ]
      }
      classificacao_blocos: {
        Row: {
          cliente_id: string
          conta_id: string
          criado_em: string
          criado_por: string | null
          desfeito_em: string | null
          desfeito_motivo: string | null
          desfeito_por: string | null
          estado_anterior: Json
          id: string
          resumo: Json | null
          sessao_id: string
        }
        Insert: {
          cliente_id: string
          conta_id: string
          criado_em?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          estado_anterior: Json
          id?: string
          resumo?: Json | null
          sessao_id: string
        }
        Update: {
          cliente_id?: string
          conta_id?: string
          criado_em?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          estado_anterior?: Json
          id?: string
          resumo?: Json | null
          sessao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classificacao_blocos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classificacao_blocos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      classificacao_sessoes: {
        Row: {
          arquivo: string | null
          cliente_id: string
          concluida_em: string | null
          criado_em: string
          criado_por: string | null
          id: string
          linhas_esperadas: number | null
          status: string
        }
        Insert: {
          arquivo?: string | null
          cliente_id: string
          concluida_em?: string | null
          criado_em?: string
          criado_por?: string | null
          id: string
          linhas_esperadas?: number | null
          status?: string
        }
        Update: {
          arquivo?: string | null
          cliente_id?: string
          concluida_em?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          linhas_esperadas?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "classificacao_sessoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      classificacao_split_itens: {
        Row: {
          filho_id: string
          id: string
          match_lancamento_id_antes: string | null
          match_status_antes: string | null
          par_inferido: boolean
          split_id: string
          staging_id: string
          vinculo_filho_id: string | null
        }
        Insert: {
          filho_id: string
          id?: string
          match_lancamento_id_antes?: string | null
          match_status_antes?: string | null
          par_inferido?: boolean
          split_id: string
          staging_id: string
          vinculo_filho_id?: string | null
        }
        Update: {
          filho_id?: string
          id?: string
          match_lancamento_id_antes?: string | null
          match_status_antes?: string | null
          par_inferido?: boolean
          split_id?: string
          staging_id?: string
          vinculo_filho_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classificacao_split_itens_split_id_fkey"
            columns: ["split_id"]
            isOneToOne: false
            referencedRelation: "classificacao_splits"
            referencedColumns: ["id"]
          },
        ]
      }
      classificacao_splits: {
        Row: {
          cliente_id: string
          consolidado_id: string
          criado_em: string
          criado_por: string | null
          desfeito_em: string | null
          desfeito_motivo: string | null
          desfeito_por: string | null
          extrato_id: string
          grupo_id: string | null
          id: string
          origem: string
          sessao_id: string
          vinculo_original: Json
          vinculo_recriado_id: string | null
        }
        Insert: {
          cliente_id: string
          consolidado_id: string
          criado_em?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          extrato_id: string
          grupo_id?: string | null
          id?: string
          origem: string
          sessao_id: string
          vinculo_original: Json
          vinculo_recriado_id?: string | null
        }
        Update: {
          cliente_id?: string
          consolidado_id?: string
          criado_em?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          extrato_id?: string
          grupo_id?: string | null
          id?: string
          origem?: string
          sessao_id?: string
          vinculo_original?: Json
          vinculo_recriado_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classificacao_splits_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_membros: {
        Row: {
          ativo: boolean
          cliente_id: string
          created_at: string | null
          id: string
          perfil: string
          user_id: string
        }
        Insert: {
          ativo?: boolean
          cliente_id: string
          created_at?: string | null
          id?: string
          perfil?: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          cliente_id?: string
          created_at?: string | null
          id?: string
          perfil?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cliente_membros_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          ativo: boolean | null
          config: Json | null
          created_at: string | null
          email: string | null
          id: string
          nome: string
          slug: string | null
          telefone: string | null
          user_id: string | null
        }
        Insert: {
          ativo?: boolean | null
          config?: Json | null
          created_at?: string | null
          email?: string | null
          id?: string
          nome: string
          slug?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          config?: Json | null
          created_at?: string | null
          email?: string | null
          id?: string
          nome?: string
          slug?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      competencia_fechamento: {
        Row: {
          ano_mes: string
          cliente_id: string
          created_at: string
          fazenda_id: string
          fechado_em: string | null
          fechado_por: string | null
          id: string
          status: string
          updated_at: string
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          created_at?: string
          fazenda_id: string
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          fazenda_id?: string
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      conc_dividendos_plano_01_backfill: {
        Row: {
          aplicado_em: string
          cliente_id: string
          editado_manual_antes: boolean | null
          grupo_custo_antes: string | null
          lancamento_id: string
          plano_conta_id: string
          updated_at_antes: string | null
        }
        Insert: {
          aplicado_em?: string
          cliente_id: string
          editado_manual_antes?: boolean | null
          grupo_custo_antes?: string | null
          lancamento_id: string
          plano_conta_id: string
          updated_at_antes?: string | null
        }
        Update: {
          aplicado_em?: string
          cliente_id?: string
          editado_manual_antes?: boolean | null
          grupo_custo_antes?: string | null
          lancamento_id?: string
          plano_conta_id?: string
          updated_at_antes?: string | null
        }
        Relationships: []
      }
      conc_import_agnaldo_01a_backfill: {
        Row: {
          antes: Json
          campos: string[]
          criado_em: string
          depois: Json | null
          gesto_contrario: string
          id: number
          registro_id: string
          tabela: string
        }
        Insert: {
          antes: Json
          campos: string[]
          criado_em?: string
          depois?: Json | null
          gesto_contrario: string
          id?: number
          registro_id: string
          tabela: string
        }
        Update: {
          antes?: Json
          campos?: string[]
          criado_em?: string
          depois?: Json | null
          gesto_contrario?: string
          id?: number
          registro_id?: string
          tabela?: string
        }
        Relationships: []
      }
      conciliacao_audit_log: {
        Row: {
          acao: string
          actor_user_id: string | null
          ano_mes: string | null
          cliente_id: string
          conciliacao_id: string | null
          created_at: string
          extrato_id: string | null
          id: string
          importacao_id: string | null
          lancamento_id: string | null
          motivo: string | null
          payload_antes: Json | null
          payload_depois: Json | null
        }
        Insert: {
          acao: string
          actor_user_id?: string | null
          ano_mes?: string | null
          cliente_id: string
          conciliacao_id?: string | null
          created_at?: string
          extrato_id?: string | null
          id?: string
          importacao_id?: string | null
          lancamento_id?: string | null
          motivo?: string | null
          payload_antes?: Json | null
          payload_depois?: Json | null
        }
        Update: {
          acao?: string
          actor_user_id?: string | null
          ano_mes?: string | null
          cliente_id?: string
          conciliacao_id?: string | null
          created_at?: string
          extrato_id?: string | null
          id?: string
          importacao_id?: string | null
          lancamento_id?: string | null
          motivo?: string | null
          payload_antes?: Json | null
          payload_depois?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "conciliacao_audit_log_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacao_bancaria_itens: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          cliente_id: string
          created_at: string
          criado_por: string | null
          desfeito_em: string | null
          desfeito_motivo: string | null
          desfeito_por: string | null
          extrato_id: string
          grupo_id: string | null
          id: string
          lancamento_id: string
          snapshot_extrato_data: string | null
          snapshot_extrato_valor: number | null
          snapshot_favorecido_id: string | null
          snapshot_flags_no_momento: Json | null
          snapshot_historico_banco: string | null
          snapshot_lancamento_data: string | null
          snapshot_lancamento_valor: number | null
          sugestao_score_aprovado: number | null
          tipo_aprovacao: string
          valor_aplicado: number
        }
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cliente_id: string
          created_at?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          extrato_id: string
          grupo_id?: string | null
          id?: string
          lancamento_id: string
          snapshot_extrato_data?: string | null
          snapshot_extrato_valor?: number | null
          snapshot_favorecido_id?: string | null
          snapshot_flags_no_momento?: Json | null
          snapshot_historico_banco?: string | null
          snapshot_lancamento_data?: string | null
          snapshot_lancamento_valor?: number | null
          sugestao_score_aprovado?: number | null
          tipo_aprovacao?: string
          valor_aplicado: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cliente_id?: string
          created_at?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          extrato_id?: string
          grupo_id?: string | null
          id?: string
          lancamento_id?: string
          snapshot_extrato_data?: string | null
          snapshot_extrato_valor?: number | null
          snapshot_favorecido_id?: string | null
          snapshot_flags_no_momento?: Json | null
          snapshot_historico_banco?: string | null
          snapshot_lancamento_data?: string | null
          snapshot_lancamento_valor?: number | null
          sugestao_score_aprovado?: number | null
          tipo_aprovacao?: string
          valor_aplicado?: number
        }
        Relationships: [
          {
            foreignKeyName: "conciliacao_bancaria_itens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacao_bancaria_itens_extrato_id_fkey"
            columns: ["extrato_id"]
            isOneToOne: false
            referencedRelation: "extrato_bancario_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacao_bancaria_itens_extrato_id_fkey"
            columns: ["extrato_id"]
            isOneToOne: false
            referencedRelation: "v_extrato_conciliacao"
            referencedColumns: ["extrato_id"]
          },
          {
            foreignKeyName: "conciliacao_bancaria_itens_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacao_bancaria_itens_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "conciliacao_bancaria_itens_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacao_blocos: {
        Row: {
          cliente_id: string
          conta_bancaria_id: string
          criado_em: string
          criado_por: string | null
          desfeito_em: string | null
          desfeito_motivo: string | null
          desfeito_por: string | null
          estado_anterior: Json
          id: string
          regra: string
          resumo: Json | null
        }
        Insert: {
          cliente_id: string
          conta_bancaria_id: string
          criado_em?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          estado_anterior?: Json
          id?: string
          regra: string
          resumo?: Json | null
        }
        Update: {
          cliente_id?: string
          conta_bancaria_id?: string
          criado_em?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          estado_anterior?: Json
          id?: string
          regra?: string
          resumo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "conciliacao_blocos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacao_blocos_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      consultor_pendencias: {
        Row: {
          atualizada_em: string
          atualizada_por: string | null
          cliente_id: string
          cobrar_de: string
          criada_em: string
          criada_por: string | null
          id: string
          o_que: string
          origem_ref: string | null
          origem_tipo: string | null
          prazo: string | null
          resolvida_em: string | null
          status: string
          ultima_cobranca_canal: string | null
          ultima_cobranca_em: string | null
        }
        Insert: {
          atualizada_em?: string
          atualizada_por?: string | null
          cliente_id: string
          cobrar_de: string
          criada_em?: string
          criada_por?: string | null
          id?: string
          o_que: string
          origem_ref?: string | null
          origem_tipo?: string | null
          prazo?: string | null
          resolvida_em?: string | null
          status?: string
          ultima_cobranca_canal?: string | null
          ultima_cobranca_em?: string | null
        }
        Update: {
          atualizada_em?: string
          atualizada_por?: string | null
          cliente_id?: string
          cobrar_de?: string
          criada_em?: string
          criada_por?: string | null
          id?: string
          o_que?: string
          origem_ref?: string | null
          origem_tipo?: string | null
          prazo?: string | null
          resolvida_em?: string | null
          status?: string
          ultima_cobranca_canal?: string | null
          ultima_cobranca_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consultor_pendencias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      excel_linhas_aux: {
        Row: {
          aplicada_em: string | null
          aplicada_extrato_id: string | null
          aplicada_lancamento_id: string | null
          batch_id: string
          centro_texto: string | null
          cliente_id: string
          conta_bancaria_id: string | null
          created_at: string
          data_referencia: string | null
          favorecido_id: string | null
          fazenda_id: string | null
          fazenda_texto: string | null
          fornecedor_texto: string | null
          id: string
          observacao: string | null
          origem: string
          payload_extra: Json | null
          plano_texto: string | null
          produto_texto: string | null
          status: string
          updated_at: string
          valor: number | null
        }
        Insert: {
          aplicada_em?: string | null
          aplicada_extrato_id?: string | null
          aplicada_lancamento_id?: string | null
          batch_id: string
          centro_texto?: string | null
          cliente_id: string
          conta_bancaria_id?: string | null
          created_at?: string
          data_referencia?: string | null
          favorecido_id?: string | null
          fazenda_id?: string | null
          fazenda_texto?: string | null
          fornecedor_texto?: string | null
          id?: string
          observacao?: string | null
          origem?: string
          payload_extra?: Json | null
          plano_texto?: string | null
          produto_texto?: string | null
          status?: string
          updated_at?: string
          valor?: number | null
        }
        Update: {
          aplicada_em?: string | null
          aplicada_extrato_id?: string | null
          aplicada_lancamento_id?: string | null
          batch_id?: string
          centro_texto?: string | null
          cliente_id?: string
          conta_bancaria_id?: string | null
          created_at?: string
          data_referencia?: string | null
          favorecido_id?: string | null
          fazenda_id?: string | null
          fazenda_texto?: string | null
          fornecedor_texto?: string | null
          id?: string
          observacao?: string | null
          origem?: string
          payload_extra?: Json | null
          plano_texto?: string | null
          produto_texto?: string | null
          status?: string
          updated_at?: string
          valor?: number | null
        }
        Relationships: []
      }
      extrato_bancario_staging: {
        Row: {
          cliente_id: string
          confirmado_em: string | null
          conta_bancaria_id: string
          created_at: string
          descartado_em: string | null
          expira_em: string
          hash_arquivo: string
          id: string
          nome_arquivo: string
          owner_user_id: string
          periodo_fim: string
          periodo_inicio: string
          saldo_final_arquivo: number | null
          saldo_inicial_arquivo: number | null
          status: string
          tamanho_bytes: number | null
          total_aguardando: number
          total_ja_importadas: number
          total_linhas: number
          total_novas: number
        }
        Insert: {
          cliente_id: string
          confirmado_em?: string | null
          conta_bancaria_id: string
          created_at?: string
          descartado_em?: string | null
          expira_em?: string
          hash_arquivo: string
          id?: string
          nome_arquivo: string
          owner_user_id: string
          periodo_fim: string
          periodo_inicio: string
          saldo_final_arquivo?: number | null
          saldo_inicial_arquivo?: number | null
          status?: string
          tamanho_bytes?: number | null
          total_aguardando?: number
          total_ja_importadas?: number
          total_linhas?: number
          total_novas?: number
        }
        Update: {
          cliente_id?: string
          confirmado_em?: string | null
          conta_bancaria_id?: string
          created_at?: string
          descartado_em?: string | null
          expira_em?: string
          hash_arquivo?: string
          id?: string
          nome_arquivo?: string
          owner_user_id?: string
          periodo_fim?: string
          periodo_inicio?: string
          saldo_final_arquivo?: number | null
          saldo_inicial_arquivo?: number | null
          status?: string
          tamanho_bytes?: number | null
          total_aguardando?: number
          total_ja_importadas?: number
          total_linhas?: number
          total_novas?: number
        }
        Relationships: [
          {
            foreignKeyName: "extrato_bancario_staging_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extrato_bancario_staging_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      extrato_bancario_staging_itens: {
        Row: {
          conciliacao_final_id: string | null
          created_at: string
          data_movimento: string
          documento_ofx: string | null
          extrato_final_id: string | null
          hash_movimento: string
          historico: string
          id: string
          lancamento_sugerido_id: string | null
          staging_id: string
          status_staging: string
          sugestao_calculada_em: string | null
          sugestao_score: number | null
          valor: number
        }
        Insert: {
          conciliacao_final_id?: string | null
          created_at?: string
          data_movimento: string
          documento_ofx?: string | null
          extrato_final_id?: string | null
          hash_movimento: string
          historico: string
          id?: string
          lancamento_sugerido_id?: string | null
          staging_id: string
          status_staging?: string
          sugestao_calculada_em?: string | null
          sugestao_score?: number | null
          valor: number
        }
        Update: {
          conciliacao_final_id?: string | null
          created_at?: string
          data_movimento?: string
          documento_ofx?: string | null
          extrato_final_id?: string | null
          hash_movimento?: string
          historico?: string
          id?: string
          lancamento_sugerido_id?: string | null
          staging_id?: string
          status_staging?: string
          sugestao_calculada_em?: string | null
          sugestao_score?: number | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "extrato_bancario_staging_itens_conciliacao_final_id_fkey"
            columns: ["conciliacao_final_id"]
            isOneToOne: false
            referencedRelation: "conciliacao_bancaria_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extrato_bancario_staging_itens_extrato_final_id_fkey"
            columns: ["extrato_final_id"]
            isOneToOne: false
            referencedRelation: "extrato_bancario_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extrato_bancario_staging_itens_extrato_final_id_fkey"
            columns: ["extrato_final_id"]
            isOneToOne: false
            referencedRelation: "v_extrato_conciliacao"
            referencedColumns: ["extrato_id"]
          },
          {
            foreignKeyName: "extrato_bancario_staging_itens_lancamento_sugerido_id_fkey"
            columns: ["lancamento_sugerido_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extrato_bancario_staging_itens_lancamento_sugerido_id_fkey"
            columns: ["lancamento_sugerido_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "extrato_bancario_staging_itens_lancamento_sugerido_id_fkey"
            columns: ["lancamento_sugerido_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extrato_bancario_staging_itens_staging_id_fkey"
            columns: ["staging_id"]
            isOneToOne: false
            referencedRelation: "extrato_bancario_staging"
            referencedColumns: ["id"]
          },
        ]
      }
      extrato_bancario_v2: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cliente_id: string
          conta_bancaria_id: string
          created_at: string
          data_movimento: string
          descricao: string | null
          documento: string | null
          flag_suspeita_fornecedor: boolean
          flag_suspeita_motivo: string | null
          flag_suspeita_valor: boolean
          hash_movimento: string
          id: string
          ignorado_em: string | null
          ignorado_impacto: number | null
          ignorado_motivo: string | null
          ignorado_por: string | null
          ignorado_ultima_copia: boolean | null
          importacao_id: string | null
          orfao_definitivo: boolean
          orfao_definitivo_em: string | null
          orfao_definitivo_motivo: string | null
          orfao_definitivo_por: string | null
          saldo_apos: number | null
          seq_ocorrencia: number
          status: string
          tipo_movimento: string
          updated_at: string
          valor: number
        }
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id: string
          conta_bancaria_id: string
          created_at?: string
          data_movimento: string
          descricao?: string | null
          documento?: string | null
          flag_suspeita_fornecedor?: boolean
          flag_suspeita_motivo?: string | null
          flag_suspeita_valor?: boolean
          hash_movimento: string
          id?: string
          ignorado_em?: string | null
          ignorado_impacto?: number | null
          ignorado_motivo?: string | null
          ignorado_por?: string | null
          ignorado_ultima_copia?: boolean | null
          importacao_id?: string | null
          orfao_definitivo?: boolean
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          saldo_apos?: number | null
          seq_ocorrencia?: number
          status?: string
          tipo_movimento: string
          updated_at?: string
          valor: number
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string
          conta_bancaria_id?: string
          created_at?: string
          data_movimento?: string
          descricao?: string | null
          documento?: string | null
          flag_suspeita_fornecedor?: boolean
          flag_suspeita_motivo?: string | null
          flag_suspeita_valor?: boolean
          hash_movimento?: string
          id?: string
          ignorado_em?: string | null
          ignorado_impacto?: number | null
          ignorado_motivo?: string | null
          ignorado_por?: string | null
          ignorado_ultima_copia?: boolean | null
          importacao_id?: string | null
          orfao_definitivo?: boolean
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          saldo_apos?: number | null
          seq_ocorrencia?: number
          status?: string
          tipo_movimento?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "extrato_bancario_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extrato_bancario_v2_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extrato_bancario_v2_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_importacoes_v2"
            referencedColumns: ["id"]
          },
        ]
      }
      fazenda_cadastros: {
        Row: {
          area_agricultura_ha: number | null
          area_app_ha: number | null
          area_benfeitorias_ha: number | null
          area_outras_ha: number | null
          area_pecuaria_ha: number | null
          area_produtiva_ha: number | null
          area_reserva_ha: number | null
          area_total_ha: number | null
          car: string | null
          cliente_id: string
          created_at: string
          estado: string | null
          fazenda_id: string
          id: string
          ie: string | null
          matricula_conferida_em: string | null
          municipio: string | null
          nirf: string | null
          roteiro: string | null
          updated_at: string
        }
        Insert: {
          area_agricultura_ha?: number | null
          area_app_ha?: number | null
          area_benfeitorias_ha?: number | null
          area_outras_ha?: number | null
          area_pecuaria_ha?: number | null
          area_produtiva_ha?: number | null
          area_reserva_ha?: number | null
          area_total_ha?: number | null
          car?: string | null
          cliente_id: string
          created_at?: string
          estado?: string | null
          fazenda_id: string
          id?: string
          ie?: string | null
          matricula_conferida_em?: string | null
          municipio?: string | null
          nirf?: string | null
          roteiro?: string | null
          updated_at?: string
        }
        Update: {
          area_agricultura_ha?: number | null
          area_app_ha?: number | null
          area_benfeitorias_ha?: number | null
          area_outras_ha?: number | null
          area_pecuaria_ha?: number | null
          area_produtiva_ha?: number | null
          area_reserva_ha?: number | null
          area_total_ha?: number | null
          car?: string | null
          cliente_id?: string
          created_at?: string
          estado?: string | null
          fazenda_id?: string
          id?: string
          ie?: string | null
          matricula_conferida_em?: string | null
          municipio?: string | null
          nirf?: string | null
          roteiro?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      fazenda_membros: {
        Row: {
          created_at: string | null
          fazenda_id: string
          id: string
          papel: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          fazenda_id: string
          id?: string
          papel?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          fazenda_id?: string
          id?: string
          papel?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fazenda_membros_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      fazenda_status_mensal: {
        Row: {
          ano_mes: string
          ativa_no_mes: boolean
          cliente_id: string
          created_at: string
          fazenda_id: string
          id: string
        }
        Insert: {
          ano_mes: string
          ativa_no_mes?: boolean
          cliente_id: string
          created_at?: string
          fazenda_id: string
          id?: string
        }
        Update: {
          ano_mes?: string
          ativa_no_mes?: boolean
          cliente_id?: string
          created_at?: string
          fazenda_id?: string
          id?: string
        }
        Relationships: []
      }
      fazendas: {
        Row: {
          aliases: Json
          area_total: number | null
          cidade: string | null
          cliente_id: string
          codigo: string
          codigo_importacao: string | null
          created_at: string | null
          eh_administrativa: boolean
          estado: string | null
          id: string
          nome: string
          owner_id: string | null
          status_operacional: string | null
          tem_pecuaria: boolean | null
        }
        Insert: {
          aliases?: Json
          area_total?: number | null
          cidade?: string | null
          cliente_id: string
          codigo: string
          codigo_importacao?: string | null
          created_at?: string | null
          eh_administrativa?: boolean
          estado?: string | null
          id?: string
          nome: string
          owner_id?: string | null
          status_operacional?: string | null
          tem_pecuaria?: boolean | null
        }
        Update: {
          aliases?: Json
          area_total?: number | null
          cidade?: string | null
          cliente_id?: string
          codigo?: string
          codigo_importacao?: string | null
          created_at?: string | null
          eh_administrativa?: boolean
          estado?: string | null
          id?: string
          nome?: string
          owner_id?: string | null
          status_operacional?: string | null
          tem_pecuaria?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "fazendas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_area_snapshot: {
        Row: {
          ano_mes: string
          area_agricultura_ha: number | null
          area_app_ha: number | null
          area_benfeitorias_ha: number | null
          area_outras_ha: number | null
          area_pecuaria_ha: number | null
          area_produtiva_ha: number
          area_reserva_ha: number | null
          area_silvicultura_ha: number | null
          area_total_ha: number | null
          cliente_id: string
          fazenda_id: string
          fechado_em: string
          fechado_por: string | null
          fechamento_p1_snapshot_id: string | null
          id: string
          origem_area: string
          schema_version: number
          versao: number
        }
        Insert: {
          ano_mes: string
          area_agricultura_ha?: number | null
          area_app_ha?: number | null
          area_benfeitorias_ha?: number | null
          area_outras_ha?: number | null
          area_pecuaria_ha?: number | null
          area_produtiva_ha: number
          area_reserva_ha?: number | null
          area_silvicultura_ha?: number | null
          area_total_ha?: number | null
          cliente_id: string
          fazenda_id: string
          fechado_em?: string
          fechado_por?: string | null
          fechamento_p1_snapshot_id?: string | null
          id?: string
          origem_area?: string
          schema_version?: number
          versao?: number
        }
        Update: {
          ano_mes?: string
          area_agricultura_ha?: number | null
          area_app_ha?: number | null
          area_benfeitorias_ha?: number | null
          area_outras_ha?: number | null
          area_pecuaria_ha?: number | null
          area_produtiva_ha?: number
          area_reserva_ha?: number | null
          area_silvicultura_ha?: number | null
          area_total_ha?: number | null
          cliente_id?: string
          fazenda_id?: string
          fechado_em?: string
          fechado_por?: string | null
          fechamento_p1_snapshot_id?: string | null
          id?: string
          origem_area?: string
          schema_version?: number
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_area_snapshot_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_area_snapshot_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_area_snapshot_fechamento_p1_snapshot_id_fkey"
            columns: ["fechamento_p1_snapshot_id"]
            isOneToOne: false
            referencedRelation: "fechamento_p1_snapshot"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_execucoes: {
        Row: {
          acao: string
          ano_mes: string
          cliente_id: string
          created_at: string
          detalhes: Json | null
          erro: string | null
          executado_em: string | null
          executado_por: string | null
          fazenda_id: string
          fechamento_id: string
          id: string
          pilar: string
          status: string
          usuario_id: string | null
        }
        Insert: {
          acao: string
          ano_mes: string
          cliente_id: string
          created_at?: string
          detalhes?: Json | null
          erro?: string | null
          executado_em?: string | null
          executado_por?: string | null
          fazenda_id: string
          fechamento_id: string
          id?: string
          pilar: string
          status?: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          detalhes?: Json | null
          erro?: string | null
          executado_em?: string | null
          executado_por?: string | null
          fazenda_id?: string
          fechamento_id?: string
          id?: string
          pilar?: string
          status?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      fechamento_executivo: {
        Row: {
          ano_mes: string | null
          cliente_id: string
          created_at: string
          fazenda_id: string | null
          fechado_em: string | null
          fechado_por: string | null
          id: string
          json_data: Json | null
          status: string | null
          updated_at: string
        }
        Insert: {
          ano_mes?: string | null
          cliente_id: string
          created_at?: string
          fazenda_id?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          json_data?: Json | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          ano_mes?: string | null
          cliente_id?: string
          created_at?: string
          fazenda_id?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          json_data?: Json | null
          status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      fechamento_graficos: {
        Row: {
          ano_mes: string
          cliente_id: string
          created_at: string
          dados_json: Json
          fazenda_id: string
          fechamento_id: string
          id: string
          json_config: Json | null
          json_dados: Json | null
          ordem: number | null
          secao: string
          subtitulo: string | null
          tipo: string
          tipo_grafico: string
          titulo: string
          updated_at: string
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          created_at?: string
          dados_json?: Json
          fazenda_id: string
          fechamento_id: string
          id?: string
          json_config?: Json | null
          json_dados?: Json | null
          ordem?: number | null
          secao: string
          subtitulo?: string | null
          tipo: string
          tipo_grafico: string
          titulo: string
          updated_at?: string
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          dados_json?: Json
          fazenda_id?: string
          fechamento_id?: string
          id?: string
          json_config?: Json | null
          json_dados?: Json | null
          ordem?: number | null
          secao?: string
          subtitulo?: string | null
          tipo?: string
          tipo_grafico?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      fechamento_indicadores: {
        Row: {
          ano_mes: string
          chave: string
          cliente_id: string
          created_at: string
          fazenda_id: string
          fechamento_id: string
          formato: string | null
          grupo: string
          id: string
          indicador: string
          json_origem: Json | null
          label: string
          ordem: number | null
          subgrupo: string | null
          unidade: string | null
          valor: number | null
          valor_ano_anterior: number | null
          valor_meta: number | null
          valor_real: number | null
        }
        Insert: {
          ano_mes: string
          chave: string
          cliente_id: string
          created_at?: string
          fazenda_id: string
          fechamento_id: string
          formato?: string | null
          grupo: string
          id?: string
          indicador: string
          json_origem?: Json | null
          label: string
          ordem?: number | null
          subgrupo?: string | null
          unidade?: string | null
          valor?: number | null
          valor_ano_anterior?: number | null
          valor_meta?: number | null
          valor_real?: number | null
        }
        Update: {
          ano_mes?: string
          chave?: string
          cliente_id?: string
          created_at?: string
          fazenda_id?: string
          fechamento_id?: string
          formato?: string | null
          grupo?: string
          id?: string
          indicador?: string
          json_origem?: Json | null
          label?: string
          ordem?: number | null
          subgrupo?: string | null
          unidade?: string | null
          valor?: number | null
          valor_ano_anterior?: number | null
          valor_meta?: number | null
          valor_real?: number | null
        }
        Relationships: []
      }
      fechamento_p1: {
        Row: {
          ano_mes: string
          area_oficializada_payload: Json | null
          area_oficializada_schema_version: number
          area_oficializada_snapshot_id: string | null
          cliente_id: string
          conjunto_oficializado_snapshot_id: string | null
          fazenda_id: string
          id: string
          oficializado_em: string | null
          oficializado_por: string | null
          origem_legado: boolean
          reaberto_em: string | null
          reaberto_por: string | null
          status: string
          versao: number
        }
        Insert: {
          ano_mes: string
          area_oficializada_payload?: Json | null
          area_oficializada_schema_version?: number
          area_oficializada_snapshot_id?: string | null
          cliente_id: string
          conjunto_oficializado_snapshot_id?: string | null
          fazenda_id: string
          id?: string
          oficializado_em?: string | null
          oficializado_por?: string | null
          origem_legado?: boolean
          reaberto_em?: string | null
          reaberto_por?: string | null
          status?: string
          versao?: number
        }
        Update: {
          ano_mes?: string
          area_oficializada_payload?: Json | null
          area_oficializada_schema_version?: number
          area_oficializada_snapshot_id?: string | null
          cliente_id?: string
          conjunto_oficializado_snapshot_id?: string | null
          fazenda_id?: string
          id?: string
          oficializado_em?: string | null
          oficializado_por?: string | null
          origem_legado?: boolean
          reaberto_em?: string | null
          reaberto_por?: string | null
          status?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_p1_area_oficializada_snapshot_id_fkey"
            columns: ["area_oficializada_snapshot_id"]
            isOneToOne: false
            referencedRelation: "fechamento_area_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_p1_conjunto_oficializado_snapshot_id_fkey"
            columns: ["conjunto_oficializado_snapshot_id"]
            isOneToOne: false
            referencedRelation: "fechamento_p1_snapshot"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_p1_snapshot: {
        Row: {
          ano_mes: string
          cliente_id: string
          created_at: string
          created_by: string | null
          fazenda_id: string
          fechamento_p1_id: string
          id: string
          invalidado_em: string | null
          membros_count: number
          motivo_invalidacao: string | null
          schema_version: number
          status: Database["public"]["Enums"]["snapshot_status"]
          substitui_snapshot_id: string | null
          substituido_por: string | null
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          created_at?: string
          created_by?: string | null
          fazenda_id: string
          fechamento_p1_id: string
          id?: string
          invalidado_em?: string | null
          membros_count?: number
          motivo_invalidacao?: string | null
          schema_version?: number
          status?: Database["public"]["Enums"]["snapshot_status"]
          substitui_snapshot_id?: string | null
          substituido_por?: string | null
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          fazenda_id?: string
          fechamento_p1_id?: string
          id?: string
          invalidado_em?: string | null
          membros_count?: number
          motivo_invalidacao?: string | null
          schema_version?: number
          status?: Database["public"]["Enums"]["snapshot_status"]
          substitui_snapshot_id?: string | null
          substituido_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_p1_snapshot_fechamento_p1_id_fkey"
            columns: ["fechamento_p1_id"]
            isOneToOne: false
            referencedRelation: "fechamento_p1"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_p1_snapshot_substitui_snapshot_id_fkey"
            columns: ["substitui_snapshot_id"]
            isOneToOne: false
            referencedRelation: "fechamento_p1_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_p1_snapshot_substituido_por_fkey"
            columns: ["substituido_por"]
            isOneToOne: false
            referencedRelation: "fechamento_p1_snapshot"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_pasto_itens: {
        Row: {
          categoria_id: string
          created_at: string | null
          fechamento_id: string
          id: string
          lote: string | null
          observacoes: string | null
          origem_dado: string | null
          peso_atualizado: boolean
          peso_medio_kg: number | null
          peso_total: number
          quantidade: number
        }
        Insert: {
          categoria_id: string
          created_at?: string | null
          fechamento_id: string
          id?: string
          lote?: string | null
          observacoes?: string | null
          origem_dado?: string | null
          peso_atualizado?: boolean
          peso_medio_kg?: number | null
          peso_total?: number
          quantidade?: number
        }
        Update: {
          categoria_id?: string
          created_at?: string | null
          fechamento_id?: string
          id?: string
          lote?: string | null
          observacoes?: string | null
          origem_dado?: string | null
          peso_atualizado?: boolean
          peso_medio_kg?: number | null
          peso_total?: number
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_pasto_itens_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_pasto_itens_fechamento_pasto_id_fkey"
            columns: ["fechamento_id"]
            isOneToOne: false
            referencedRelation: "fechamento_pastos"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_pastos: {
        Row: {
          ano_mes: string
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string
          id: string
          lote_mes: string | null
          observacao_mes: string | null
          pasto_id: string
          qualidade_mes: number | null
          responsavel_nome: string | null
          status: string
          tipo_uso_mes: string | null
          updated_at: string | null
        }
        Insert: {
          ano_mes?: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id: string
          id?: string
          lote_mes?: string | null
          observacao_mes?: string | null
          pasto_id: string
          qualidade_mes?: number | null
          responsavel_nome?: string | null
          status?: string
          tipo_uso_mes?: string | null
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string
          id?: string
          lote_mes?: string | null
          observacao_mes?: string | null
          pasto_id?: string
          qualidade_mes?: number | null
          responsavel_nome?: string | null
          status?: string
          tipo_uso_mes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_pastos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_pastos_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_pastos_pasto_id_fkey"
            columns: ["pasto_id"]
            isOneToOne: false
            referencedRelation: "pastos"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_pastos_membros: {
        Row: {
          ano_mes: string
          area_considerada_ha: number | null
          ativo_congelado: boolean
          card_fechado: boolean
          cliente_id: string
          congelado_em: string
          congelado_por: string | null
          data_inicio_congelada: string | null
          entra_conciliacao: boolean
          fazenda_id: string
          fechamento_p1_id: string
          fechamento_pasto_id: string | null
          id: string
          nome_exibicao: string
          pasto_id: string
          pasto_versao_id: string | null
          peso_total_congelado: number
          quantidade_total: number
          snapshot_id: string
          tipo_uso: string | null
          vazio_confirmado: boolean
        }
        Insert: {
          ano_mes: string
          area_considerada_ha?: number | null
          ativo_congelado: boolean
          card_fechado?: boolean
          cliente_id: string
          congelado_em?: string
          congelado_por?: string | null
          data_inicio_congelada?: string | null
          entra_conciliacao: boolean
          fazenda_id: string
          fechamento_p1_id: string
          fechamento_pasto_id?: string | null
          id?: string
          nome_exibicao: string
          pasto_id: string
          pasto_versao_id?: string | null
          peso_total_congelado?: number
          quantidade_total?: number
          snapshot_id: string
          tipo_uso?: string | null
          vazio_confirmado?: boolean
        }
        Update: {
          ano_mes?: string
          area_considerada_ha?: number | null
          ativo_congelado?: boolean
          card_fechado?: boolean
          cliente_id?: string
          congelado_em?: string
          congelado_por?: string | null
          data_inicio_congelada?: string | null
          entra_conciliacao?: boolean
          fazenda_id?: string
          fechamento_p1_id?: string
          fechamento_pasto_id?: string | null
          id?: string
          nome_exibicao?: string
          pasto_id?: string
          pasto_versao_id?: string | null
          peso_total_congelado?: number
          quantidade_total?: number
          snapshot_id?: string
          tipo_uso?: string | null
          vazio_confirmado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_pastos_membros_fechamento_p1_id_fkey"
            columns: ["fechamento_p1_id"]
            isOneToOne: false
            referencedRelation: "fechamento_p1"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_pastos_membros_fechamento_pasto_id_fkey"
            columns: ["fechamento_pasto_id"]
            isOneToOne: false
            referencedRelation: "fechamento_pastos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_pastos_membros_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "fechamento_p1_snapshot"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_reaberturas_log: {
        Row: {
          ano_mes: string
          cliente_id: string
          fazenda_id: string
          id: string
          motivo: string | null
          pilar: string
          reaberto_em: string
          reaberto_por: string | null
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          fazenda_id: string
          id?: string
          motivo?: string | null
          pilar: string
          reaberto_em?: string
          reaberto_por?: string | null
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          fazenda_id?: string
          id?: string
          motivo?: string | null
          pilar?: string
          reaberto_em?: string
          reaberto_por?: string | null
        }
        Relationships: []
      }
      fechamento_textos: {
        Row: {
          ano_mes: string
          cliente_id: string
          conteudo: string
          created_at: string
          editado_em: string | null
          fazenda_id: string
          fechamento_id: string
          gerado_em: string | null
          gerado_por_ia: boolean
          id: string
          modelo_ia: string | null
          prompt_usado: string | null
          secao: string
          texto_editado: string | null
          texto_final: string | null
          texto_ia: string | null
          tipo: string
          updated_at: string
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          conteudo?: string
          created_at?: string
          editado_em?: string | null
          fazenda_id: string
          fechamento_id: string
          gerado_em?: string | null
          gerado_por_ia?: boolean
          id?: string
          modelo_ia?: string | null
          prompt_usado?: string | null
          secao: string
          texto_editado?: string | null
          texto_final?: string | null
          texto_ia?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          conteudo?: string
          created_at?: string
          editado_em?: string | null
          fazenda_id?: string
          fechamento_id?: string
          gerado_em?: string | null
          gerado_por_ia?: boolean
          id?: string
          modelo_ia?: string | null
          prompt_usado?: string | null
          secao?: string
          texto_editado?: string | null
          texto_final?: string | null
          texto_ia?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      fechamentos_executivos: {
        Row: {
          ano: number
          ano_mes: string
          cliente_id: string
          created_at: string
          data_fechamento: string | null
          data_geracao: string | null
          fazenda_id: string
          id: string
          mes: number
          observacoes_manuais: string | null
          pdf_url: string | null
          periodo_texto: string | null
          status: string
          status_fechamento: string | null
          updated_at: string
          usuario_gerador: string | null
          versao: number | null
        }
        Insert: {
          ano: number
          ano_mes: string
          cliente_id: string
          created_at?: string
          data_fechamento?: string | null
          data_geracao?: string | null
          fazenda_id: string
          id?: string
          mes: number
          observacoes_manuais?: string | null
          pdf_url?: string | null
          periodo_texto?: string | null
          status?: string
          status_fechamento?: string | null
          updated_at?: string
          usuario_gerador?: string | null
          versao?: number | null
        }
        Update: {
          ano?: number
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          data_fechamento?: string | null
          data_geracao?: string | null
          fazenda_id?: string
          id?: string
          mes?: number
          observacoes_manuais?: string | null
          pdf_url?: string | null
          periodo_texto?: string | null
          status?: string
          status_fechamento?: string | null
          updated_at?: string
          usuario_gerador?: string | null
          versao?: number | null
        }
        Relationships: []
      }
      fin_amort_competencia_venc_01_backfill: {
        Row: {
          ano_mes_antes: string | null
          cliente_id: string
          competencia_antes: string | null
          data_vencimento: string
          gravado_em: string
          lancamento_id: string
          md5_campos_antes: string
        }
        Insert: {
          ano_mes_antes?: string | null
          cliente_id: string
          competencia_antes?: string | null
          data_vencimento: string
          gravado_em?: string
          lancamento_id: string
          md5_campos_antes: string
        }
        Update: {
          ano_mes_antes?: string | null
          cliente_id?: string
          competencia_antes?: string | null
          data_vencimento?: string
          gravado_em?: string
          lancamento_id?: string
          md5_campos_antes?: string
        }
        Relationships: []
      }
      fin_financ_28_p3fix4_quitacao_backfill: {
        Row: {
          cliente_id: string
          em: string
          financiamento_id: string
          natureza: string | null
          status_anterior: string
          status_novo: string
        }
        Insert: {
          cliente_id: string
          em?: string
          financiamento_id: string
          natureza?: string | null
          status_anterior: string
          status_novo: string
        }
        Update: {
          cliente_id?: string
          em?: string
          financiamento_id?: string
          natureza?: string | null
          status_anterior?: string
          status_novo?: string
        }
        Relationships: []
      }
      fin_juros_comp_bkp_20260826: {
        Row: {
          ano_mes: string | null
          cliente_id: string | null
          data_competencia: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          descricao: string | null
          id: string | null
          valor: number | null
        }
        Insert: {
          ano_mes?: string | null
          cliente_id?: string | null
          data_competencia?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          id?: string | null
          valor?: number | null
        }
        Update: {
          ano_mes?: string | null
          cliente_id?: string | null
          data_competencia?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          id?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      fin_lanc_descricao_contrato_backfill: {
        Row: {
          cliente_id: string
          descricao_antiga: string | null
          descricao_nova: string
          em: string
          financiamento_id: string
          lancamento_id: string
          tipo: string
        }
        Insert: {
          cliente_id: string
          descricao_antiga?: string | null
          descricao_nova: string
          em?: string
          financiamento_id: string
          lancamento_id: string
          tipo: string
        }
        Update: {
          cliente_id?: string
          descricao_antiga?: string | null
          descricao_nova?: string
          em?: string
          financiamento_id?: string
          lancamento_id?: string
          tipo?: string
        }
        Relationships: []
      }
      fin_safra_modal_01_backfill: {
        Row: {
          criado_em: string
          evidencia: string
          gesto_contrario: string
          id: number
          lancamento_id: string
          safra_anterior: string
          safra_nova: string
        }
        Insert: {
          criado_em?: string
          evidencia: string
          gesto_contrario: string
          id?: number
          lancamento_id: string
          safra_anterior: string
          safra_nova: string
        }
        Update: {
          criado_em?: string
          evidencia?: string
          gesto_contrario?: string
          id?: number
          lancamento_id?: string
          safra_anterior?: string
          safra_nova?: string
        }
        Relationships: []
      }
      financeiro_centros_custo: {
        Row: {
          ativo: boolean | null
          centro_custo: string | null
          cliente_id: string | null
          created_at: string | null
          escopo_negocio: string | null
          fazenda_id: string | null
          grupo_custo: string | null
          id: string
          macro_custo: string | null
          ordem_exibicao: number | null
          subcentro: string | null
          tipo_operacao: string | null
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean | null
          centro_custo?: string | null
          cliente_id?: string | null
          created_at?: string | null
          escopo_negocio?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          id?: string
          macro_custo?: string | null
          ordem_exibicao?: number | null
          subcentro?: string | null
          tipo_operacao?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          centro_custo?: string | null
          cliente_id?: string | null
          created_at?: string | null
          escopo_negocio?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          id?: string
          macro_custo?: string | null
          ordem_exibicao?: number | null
          subcentro?: string | null
          tipo_operacao?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      financeiro_classificacao_regras: {
        Row: {
          ativo: boolean
          cliente_id: string | null
          cond_conta_destino: string | null
          cond_conta_origem: string | null
          cond_data_ate: string | null
          cond_data_de: string | null
          cond_fazenda: string | null
          cond_fornecedor: string | null
          cond_observacao: string | null
          cond_produto: string | null
          cond_safra: string | null
          cond_subcentro: string | null
          cond_tipo_operacao: string | null
          cond_valor_max: number | null
          cond_valor_min: number | null
          created_at: string
          created_by: string | null
          especificidade: number | null
          id: string
          observacao_regra: string | null
          origem: string
          plano_conta_id: string
          prioridade: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          ativo?: boolean
          cliente_id?: string | null
          cond_conta_destino?: string | null
          cond_conta_origem?: string | null
          cond_data_ate?: string | null
          cond_data_de?: string | null
          cond_fazenda?: string | null
          cond_fornecedor?: string | null
          cond_observacao?: string | null
          cond_produto?: string | null
          cond_safra?: string | null
          cond_subcentro?: string | null
          cond_tipo_operacao?: string | null
          cond_valor_max?: number | null
          cond_valor_min?: number | null
          created_at?: string
          created_by?: string | null
          especificidade?: number | null
          id?: string
          observacao_regra?: string | null
          origem?: string
          plano_conta_id: string
          prioridade?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          cliente_id?: string | null
          cond_conta_destino?: string | null
          cond_conta_origem?: string | null
          cond_data_ate?: string | null
          cond_data_de?: string | null
          cond_fazenda?: string | null
          cond_fornecedor?: string | null
          cond_observacao?: string | null
          cond_produto?: string | null
          cond_safra?: string | null
          cond_subcentro?: string | null
          cond_tipo_operacao?: string | null
          cond_valor_max?: number | null
          cond_valor_min?: number | null
          created_at?: string
          created_by?: string | null
          especificidade?: number | null
          id?: string
          observacao_regra?: string | null
          origem?: string
          plano_conta_id?: string
          prioridade?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_classificacao_regras_plano_conta_id_fkey"
            columns: ["plano_conta_id"]
            isOneToOne: false
            referencedRelation: "financeiro_plano_contas"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_classificacao_staging: {
        Row: {
          alias_id_usado: string | null
          aplicado: boolean
          aplicado_em: string | null
          aplicado_por: string | null
          casamento_meta: Json | null
          cliente_id: string
          conta_destino_id: string | null
          conta_origem_id: string | null
          created_at: string
          erro_apply: string | null
          estado_anterior: Json | null
          excel_ano_mes: string | null
          excel_conta_destino: string | null
          excel_conta_origem: string | null
          excel_data: string | null
          excel_data_pagamento: string | null
          excel_data_vencimento: string | null
          excel_documento: string | null
          excel_fazenda_codigo: string | null
          excel_forma_pagamento: string | null
          excel_fornecedor: string | null
          excel_linha_origem: number | null
          excel_observacao: string | null
          excel_produto: string | null
          excel_safra: string | null
          excel_status: string | null
          excel_subcentro: string | null
          excel_tipo_documento: string | null
          excel_tipo_operacao: string | null
          excel_valor: number | null
          match_lancamento_id: string | null
          match_lancamento_ids: string[] | null
          match_resolvido_em: string | null
          match_resolvido_por: string | null
          match_status: string
          proposto_editado_em: string | null
          proposto_editado_por: string | null
          revisado_em: string | null
          revisado_por: string | null
          sessao_id: string
          staging_id: string
          update_proposto: Json | null
          update_proposto_original: Json | null
          updated_at: string
        }
        Insert: {
          alias_id_usado?: string | null
          aplicado?: boolean
          aplicado_em?: string | null
          aplicado_por?: string | null
          casamento_meta?: Json | null
          cliente_id: string
          conta_destino_id?: string | null
          conta_origem_id?: string | null
          created_at?: string
          erro_apply?: string | null
          estado_anterior?: Json | null
          excel_ano_mes?: string | null
          excel_conta_destino?: string | null
          excel_conta_origem?: string | null
          excel_data?: string | null
          excel_data_pagamento?: string | null
          excel_data_vencimento?: string | null
          excel_documento?: string | null
          excel_fazenda_codigo?: string | null
          excel_forma_pagamento?: string | null
          excel_fornecedor?: string | null
          excel_linha_origem?: number | null
          excel_observacao?: string | null
          excel_produto?: string | null
          excel_safra?: string | null
          excel_status?: string | null
          excel_subcentro?: string | null
          excel_tipo_documento?: string | null
          excel_tipo_operacao?: string | null
          excel_valor?: number | null
          match_lancamento_id?: string | null
          match_lancamento_ids?: string[] | null
          match_resolvido_em?: string | null
          match_resolvido_por?: string | null
          match_status: string
          proposto_editado_em?: string | null
          proposto_editado_por?: string | null
          revisado_em?: string | null
          revisado_por?: string | null
          sessao_id: string
          staging_id?: string
          update_proposto?: Json | null
          update_proposto_original?: Json | null
          updated_at?: string
        }
        Update: {
          alias_id_usado?: string | null
          aplicado?: boolean
          aplicado_em?: string | null
          aplicado_por?: string | null
          casamento_meta?: Json | null
          cliente_id?: string
          conta_destino_id?: string | null
          conta_origem_id?: string | null
          created_at?: string
          erro_apply?: string | null
          estado_anterior?: Json | null
          excel_ano_mes?: string | null
          excel_conta_destino?: string | null
          excel_conta_origem?: string | null
          excel_data?: string | null
          excel_data_pagamento?: string | null
          excel_data_vencimento?: string | null
          excel_documento?: string | null
          excel_fazenda_codigo?: string | null
          excel_forma_pagamento?: string | null
          excel_fornecedor?: string | null
          excel_linha_origem?: number | null
          excel_observacao?: string | null
          excel_produto?: string | null
          excel_safra?: string | null
          excel_status?: string | null
          excel_subcentro?: string | null
          excel_tipo_documento?: string | null
          excel_tipo_operacao?: string | null
          excel_valor?: number | null
          match_lancamento_id?: string | null
          match_lancamento_ids?: string[] | null
          match_resolvido_em?: string | null
          match_resolvido_por?: string | null
          match_status?: string
          proposto_editado_em?: string | null
          proposto_editado_por?: string | null
          revisado_em?: string | null
          revisado_por?: string | null
          sessao_id?: string
          staging_id?: string
          update_proposto?: Json | null
          update_proposto_original?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_classificacao_staging_alias_id_usado_fkey"
            columns: ["alias_id_usado"]
            isOneToOne: false
            referencedRelation: "financeiro_subcentro_aliases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_classificacao_staging_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_classificacao_staging_match_lancamento_id_fkey"
            columns: ["match_lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_classificacao_staging_match_lancamento_id_fkey"
            columns: ["match_lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "financeiro_classificacao_staging_match_lancamento_id_fkey"
            columns: ["match_lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_conciliacoes: {
        Row: {
          ano_mes: string
          cliente_id: string
          conta_bancaria_id: string | null
          created_at: string
          created_by: string | null
          diferenca: number
          extrato_id: string | null
          fazenda_id: string | null
          id: string
          lancamento_id: string | null
          observacao: string | null
          saldo_extrato: number
          saldo_sistema: number
          status: string
          tipo_conciliacao: string | null
          updated_at: string
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string | null
          diferenca?: number
          extrato_id?: string | null
          fazenda_id?: string | null
          id?: string
          lancamento_id?: string | null
          observacao?: string | null
          saldo_extrato?: number
          saldo_sistema?: number
          status?: string
          tipo_conciliacao?: string | null
          updated_at?: string
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string | null
          diferenca?: number
          extrato_id?: string | null
          fazenda_id?: string | null
          id?: string
          lancamento_id?: string | null
          observacao?: string | null
          saldo_extrato?: number
          saldo_sistema?: number
          status?: string
          tipo_conciliacao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      financeiro_contas: {
        Row: {
          ativo: boolean
          cliente_id: string
          created_at: string
          fazenda_id: string | null
          id: string
          nome: string
          tipo: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          cliente_id: string
          created_at?: string
          fazenda_id?: string | null
          id?: string
          nome: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cliente_id?: string
          created_at?: string
          fazenda_id?: string | null
          id?: string
          nome?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      financeiro_contas_bancarias: {
        Row: {
          agencia: string | null
          aliases: Json | null
          apelido: string | null
          ativa: boolean | null
          banco: string | null
          cliente_id: string | null
          codigo_conta: string | null
          consolida_em_conta_id: string | null
          conta_digito: string | null
          created_at: string | null
          fazenda_id: string | null
          id: string
          mes_inicio: string | null
          nome_conta: string | null
          nome_exibicao: string | null
          numero_conta: string | null
          ordem_exibicao: number | null
          saldo_inicial_oficial: number | null
          sem_extrato_bancario: boolean
          tipo_conta: string | null
          updated_at: string | null
        }
        Insert: {
          agencia?: string | null
          aliases?: Json | null
          apelido?: string | null
          ativa?: boolean | null
          banco?: string | null
          cliente_id?: string | null
          codigo_conta?: string | null
          consolida_em_conta_id?: string | null
          conta_digito?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          mes_inicio?: string | null
          nome_conta?: string | null
          nome_exibicao?: string | null
          numero_conta?: string | null
          ordem_exibicao?: number | null
          saldo_inicial_oficial?: number | null
          sem_extrato_bancario?: boolean
          tipo_conta?: string | null
          updated_at?: string | null
        }
        Update: {
          agencia?: string | null
          aliases?: Json | null
          apelido?: string | null
          ativa?: boolean | null
          banco?: string | null
          cliente_id?: string | null
          codigo_conta?: string | null
          consolida_em_conta_id?: string | null
          conta_digito?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          mes_inicio?: string | null
          nome_conta?: string | null
          nome_exibicao?: string | null
          numero_conta?: string | null
          ordem_exibicao?: number | null
          saldo_inicial_oficial?: number | null
          sem_extrato_bancario?: boolean
          tipo_conta?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_contas_bancarias_consolida_em_conta_id_fkey"
            columns: ["consolida_em_conta_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_contratos: {
        Row: {
          centro_custo: string | null
          cliente_id: string
          conta_bancaria_id: string | null
          created_at: string
          created_by: string | null
          dados_pagamento: string | null
          data_fim: string | null
          data_inicio: string | null
          dia_pagamento: number | null
          fazenda_id: string | null
          forma_pagamento: string | null
          fornecedor_id: string | null
          frequencia: string | null
          id: string
          macro_custo: string | null
          nome: string | null
          observacao: string | null
          produto: string | null
          status: string | null
          subcentro: string | null
          tipo: string | null
          updated_at: string
          valor: number | null
          valor_total: number | null
        }
        Insert: {
          centro_custo?: string | null
          cliente_id: string
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string | null
          dados_pagamento?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          dia_pagamento?: number | null
          fazenda_id?: string | null
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          frequencia?: string | null
          id?: string
          macro_custo?: string | null
          nome?: string | null
          observacao?: string | null
          produto?: string | null
          status?: string | null
          subcentro?: string | null
          tipo?: string | null
          updated_at?: string
          valor?: number | null
          valor_total?: number | null
        }
        Update: {
          centro_custo?: string | null
          cliente_id?: string
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string | null
          dados_pagamento?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          dia_pagamento?: number | null
          fazenda_id?: string | null
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          frequencia?: string | null
          id?: string
          macro_custo?: string | null
          nome?: string | null
          observacao?: string | null
          produto?: string | null
          status?: string | null
          subcentro?: string | null
          tipo?: string | null
          updated_at?: string
          valor?: number | null
          valor_total?: number | null
        }
        Relationships: []
      }
      financeiro_dividendos: {
        Row: {
          ativo: boolean | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          id: string
          nome: string | null
          ordem_exibicao: number | null
          percentual: number | null
        }
        Insert: {
          ativo?: boolean | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          nome?: string | null
          ordem_exibicao?: number | null
          percentual?: number | null
        }
        Update: {
          ativo?: boolean | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          nome?: string | null
          ordem_exibicao?: number | null
          percentual?: number | null
        }
        Relationships: []
      }
      financeiro_documento_vinculos: {
        Row: {
          cliente_id: string
          criado_em: string
          criado_por: string | null
          documento_id: string
          documento_lancamento_id: string
          lancamento_id: string
        }
        Insert: {
          cliente_id: string
          criado_em?: string
          criado_por?: string | null
          documento_id: string
          documento_lancamento_id: string
          lancamento_id: string
        }
        Update: {
          cliente_id?: string
          criado_em?: string
          criado_por?: string | null
          documento_id?: string
          documento_lancamento_id?: string
          lancamento_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fin_doc_vinc_documento_fk"
            columns: ["documento_id", "documento_lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamento_documentos"
            referencedColumns: ["id", "lancamento_id", "cliente_id"]
          },
          {
            foreignKeyName: "fin_doc_vinc_lancamento_fk"
            columns: ["lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "fin_doc_vinc_lancamento_fk"
            columns: ["lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      financeiro_duplicidade_log: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          lancamento_duplicado_id: string | null
          lancamento_id: string | null
          resolvido: boolean
          score_similaridade: number | null
        }
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          lancamento_duplicado_id?: string | null
          lancamento_id?: string | null
          resolvido?: boolean
          score_similaridade?: number | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          lancamento_duplicado_id?: string | null
          lancamento_id?: string | null
          resolvido?: boolean
          score_similaridade?: number | null
        }
        Relationships: []
      }
      financeiro_extrato_bancario: {
        Row: {
          cliente_id: string
          conciliado: boolean
          conta_bancaria_id: string
          created_at: string
          data: string
          data_movimento: string | null
          descricao: string
          hash_conciliacao: string | null
          id: string
          lancamento_id: string | null
          tipo: string
          valor: number
        }
        Insert: {
          cliente_id: string
          conciliado?: boolean
          conta_bancaria_id: string
          created_at?: string
          data: string
          data_movimento?: string | null
          descricao: string
          hash_conciliacao?: string | null
          id?: string
          lancamento_id?: string | null
          tipo: string
          valor: number
        }
        Update: {
          cliente_id?: string
          conciliado?: boolean
          conta_bancaria_id?: string
          created_at?: string
          data?: string
          data_movimento?: string | null
          descricao?: string
          hash_conciliacao?: string | null
          id?: string
          lancamento_id?: string | null
          tipo?: string
          valor?: number
        }
        Relationships: []
      }
      financeiro_fechamentos: {
        Row: {
          ano_mes: string | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          fechado_em: string | null
          fechado_por: string | null
          id: string
          observacao: string | null
          reaberto_em: string | null
          reaberto_por: string | null
          status_fechamento: string | null
          updated_at: string | null
        }
        Insert: {
          ano_mes?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          observacao?: string | null
          reaberto_em?: string | null
          reaberto_por?: string | null
          status_fechamento?: string | null
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          observacao?: string | null
          reaberto_em?: string | null
          reaberto_por?: string | null
          status_fechamento?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_fechamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_fechamentos_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_fornecedores: {
        Row: {
          agencia: string | null
          aliases: Json | null
          aliases_norm: string[]
          ativo: boolean | null
          bairro: string | null
          banco: string | null
          celular: string | null
          cep: string | null
          cliente_id: string | null
          complemento: string | null
          conta: string | null
          contato_nome: string | null
          cpf_cnpj: string | null
          cpf_cnpj_pagamento: string | null
          created_at: string | null
          documento: string | null
          email: string | null
          escopo: string | null
          fazenda_id: string | null
          fundido_em: string | null
          fundido_em_id: string | null
          fundido_motivo: string | null
          fundido_por: string | null
          id: string
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          logradouro: string | null
          municipio: string | null
          nome: string
          nome_fantasia: string | null
          nome_favorecido: string | null
          nome_norm: string | null
          nome_normalizado: string | null
          numero: string | null
          observacao: string | null
          observacao_pagamento: string | null
          pix_chave: string | null
          pix_tipo_chave: string | null
          plano_padrao_id: string | null
          telefone: string | null
          tipo: string | null
          tipo_conta: string | null
          tipo_pessoa: string | null
          tipo_recebimento: string | null
          uf: string | null
          updated_at: string | null
        }
        Insert: {
          agencia?: string | null
          aliases?: Json | null
          aliases_norm?: string[]
          ativo?: boolean | null
          bairro?: string | null
          banco?: string | null
          celular?: string | null
          cep?: string | null
          cliente_id?: string | null
          complemento?: string | null
          conta?: string | null
          contato_nome?: string | null
          cpf_cnpj?: string | null
          cpf_cnpj_pagamento?: string | null
          created_at?: string | null
          documento?: string | null
          email?: string | null
          escopo?: string | null
          fazenda_id?: string | null
          fundido_em?: string | null
          fundido_em_id?: string | null
          fundido_motivo?: string | null
          fundido_por?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          logradouro?: string | null
          municipio?: string | null
          nome: string
          nome_fantasia?: string | null
          nome_favorecido?: string | null
          nome_norm?: string | null
          nome_normalizado?: string | null
          numero?: string | null
          observacao?: string | null
          observacao_pagamento?: string | null
          pix_chave?: string | null
          pix_tipo_chave?: string | null
          plano_padrao_id?: string | null
          telefone?: string | null
          tipo?: string | null
          tipo_conta?: string | null
          tipo_pessoa?: string | null
          tipo_recebimento?: string | null
          uf?: string | null
          updated_at?: string | null
        }
        Update: {
          agencia?: string | null
          aliases?: Json | null
          aliases_norm?: string[]
          ativo?: boolean | null
          bairro?: string | null
          banco?: string | null
          celular?: string | null
          cep?: string | null
          cliente_id?: string | null
          complemento?: string | null
          conta?: string | null
          contato_nome?: string | null
          cpf_cnpj?: string | null
          cpf_cnpj_pagamento?: string | null
          created_at?: string | null
          documento?: string | null
          email?: string | null
          escopo?: string | null
          fazenda_id?: string | null
          fundido_em?: string | null
          fundido_em_id?: string | null
          fundido_motivo?: string | null
          fundido_por?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          logradouro?: string | null
          municipio?: string | null
          nome?: string
          nome_fantasia?: string | null
          nome_favorecido?: string | null
          nome_norm?: string | null
          nome_normalizado?: string | null
          numero?: string | null
          observacao?: string | null
          observacao_pagamento?: string | null
          pix_chave?: string | null
          pix_tipo_chave?: string | null
          plano_padrao_id?: string | null
          telefone?: string | null
          tipo?: string | null
          tipo_conta?: string | null
          tipo_pessoa?: string | null
          tipo_recebimento?: string | null
          uf?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_fornecedores_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_fornecedores_fundido_em_id_fkey"
            columns: ["fundido_em_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_fornecedores_plano_padrao_fkey"
            columns: ["plano_padrao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_plano_contas"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_importacoes: {
        Row: {
          cliente_id: string
          created_at: string
          fazenda_id: string | null
          id: string
          nome_arquivo: string
          status: string
          total_erros: number
          total_linhas: number
          total_validas: number
        }
        Insert: {
          cliente_id: string
          created_at?: string
          fazenda_id?: string | null
          id?: string
          nome_arquivo: string
          status?: string
          total_erros?: number
          total_linhas?: number
          total_validas?: number
        }
        Update: {
          cliente_id?: string
          created_at?: string
          fazenda_id?: string | null
          id?: string
          nome_arquivo?: string
          status?: string
          total_erros?: number
          total_linhas?: number
          total_validas?: number
        }
        Relationships: []
      }
      financeiro_importacoes_v2: {
        Row: {
          arquivo_caminho: string | null
          cancelada_em: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cliente_id: string | null
          conta_bancaria_id: string | null
          created_at: string | null
          created_by: string | null
          data_importacao: string | null
          erros: Json | null
          fazenda_id: string | null
          hash_arquivo: string | null
          id: string
          nome_arquivo: string | null
          owner_user_id: string | null
          saldo_declarado: number | null
          saldo_declarado_data: string | null
          status: string | null
          tipo_arquivo: string | null
          total_com_erro: number | null
          total_linhas: number | null
          total_validas: number | null
          updated_at: string | null
        }
        Insert: {
          arquivo_caminho?: string | null
          cancelada_em?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data_importacao?: string | null
          erros?: Json | null
          fazenda_id?: string | null
          hash_arquivo?: string | null
          id?: string
          nome_arquivo?: string | null
          owner_user_id?: string | null
          saldo_declarado?: number | null
          saldo_declarado_data?: string | null
          status?: string | null
          tipo_arquivo?: string | null
          total_com_erro?: number | null
          total_linhas?: number | null
          total_validas?: number | null
          updated_at?: string | null
        }
        Update: {
          arquivo_caminho?: string | null
          cancelada_em?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data_importacao?: string | null
          erros?: Json | null
          fazenda_id?: string | null
          hash_arquivo?: string | null
          id?: string
          nome_arquivo?: string | null
          owner_user_id?: string | null
          saldo_declarado?: number | null
          saldo_declarado_data?: string | null
          status?: string | null
          tipo_arquivo?: string | null
          total_com_erro?: number | null
          total_linhas?: number | null
          total_validas?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_importacoes_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_importacoes_v2_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_importacoes_v2_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lancamento_documentos: {
        Row: {
          cancelado: boolean
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          chave_acesso: string | null
          cliente_id: string
          data_emissao: string | null
          emitente_documento: string | null
          emitente_id: string | null
          emitente_nome: string | null
          especie: string
          id: string
          lancamento_id: string
          nome: string
          numero: string | null
          observacao: string | null
          serie: string | null
          tamanho_bytes: number | null
          tipo: string | null
          updated_at: string | null
          updated_by: string | null
          uploaded_em: string
          uploaded_por: string | null
          url: string | null
          valor_documento: number | null
          versao: number
        }
        Insert: {
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          chave_acesso?: string | null
          cliente_id: string
          data_emissao?: string | null
          emitente_documento?: string | null
          emitente_id?: string | null
          emitente_nome?: string | null
          especie: string
          id?: string
          lancamento_id: string
          nome: string
          numero?: string | null
          observacao?: string | null
          serie?: string | null
          tamanho_bytes?: number | null
          tipo?: string | null
          updated_at?: string | null
          updated_by?: string | null
          uploaded_em?: string
          uploaded_por?: string | null
          url?: string | null
          valor_documento?: number | null
          versao?: number
        }
        Update: {
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          chave_acesso?: string | null
          cliente_id?: string
          data_emissao?: string | null
          emitente_documento?: string | null
          emitente_id?: string | null
          emitente_nome?: string | null
          especie?: string
          id?: string
          lancamento_id?: string
          nome?: string
          numero?: string | null
          observacao?: string | null
          serie?: string | null
          tamanho_bytes?: number | null
          tipo?: string | null
          updated_at?: string | null
          updated_by?: string | null
          uploaded_em?: string
          uploaded_por?: string | null
          url?: string | null
          valor_documento?: number | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "fin_lanc_doc_lanc_fk"
            columns: ["lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "fin_lanc_doc_lanc_fk"
            columns: ["lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "financeiro_lancamento_documentos_emitente_id_fkey"
            columns: ["emitente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lancamentos: {
        Row: {
          ano_mes: string
          cancelado: boolean | null
          categoria: string | null
          centro_custo: string | null
          cliente_id: string
          conta_destino: string | null
          conta_id: string | null
          conta_origem: string | null
          cpf_cnpj: string | null
          created_at: string
          data: string
          data_pagamento: string | null
          data_realizacao: string
          descricao: string
          editado_manual: boolean | null
          escopo_negocio: string | null
          fazenda_id: string
          forma_pagamento: string | null
          fornecedor: string | null
          grupo_custo: string | null
          hash_importacao: string | null
          id: string
          importacao_id: string | null
          macro_custo: string | null
          nota_fiscal: string | null
          obs: string | null
          origem_dado: string | null
          produto: string | null
          recorrencia: string | null
          status_transacao: string | null
          subcategoria: string | null
          subcentro: string | null
          tipo: string
          tipo_operacao: string | null
          updated_at: string
          valor: number
        }
        Insert: {
          ano_mes: string
          cancelado?: boolean | null
          categoria?: string | null
          centro_custo?: string | null
          cliente_id: string
          conta_destino?: string | null
          conta_id?: string | null
          conta_origem?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          data: string
          data_pagamento?: string | null
          data_realizacao: string
          descricao: string
          editado_manual?: boolean | null
          escopo_negocio?: string | null
          fazenda_id: string
          forma_pagamento?: string | null
          fornecedor?: string | null
          grupo_custo?: string | null
          hash_importacao?: string | null
          id?: string
          importacao_id?: string | null
          macro_custo?: string | null
          nota_fiscal?: string | null
          obs?: string | null
          origem_dado?: string | null
          produto?: string | null
          recorrencia?: string | null
          status_transacao?: string | null
          subcategoria?: string | null
          subcentro?: string | null
          tipo: string
          tipo_operacao?: string | null
          updated_at?: string
          valor: number
        }
        Update: {
          ano_mes?: string
          cancelado?: boolean | null
          categoria?: string | null
          centro_custo?: string | null
          cliente_id?: string
          conta_destino?: string | null
          conta_id?: string | null
          conta_origem?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          data?: string
          data_pagamento?: string | null
          data_realizacao?: string
          descricao?: string
          editado_manual?: boolean | null
          escopo_negocio?: string | null
          fazenda_id?: string
          forma_pagamento?: string | null
          fornecedor?: string | null
          grupo_custo?: string | null
          hash_importacao?: string | null
          id?: string
          importacao_id?: string | null
          macro_custo?: string | null
          nota_fiscal?: string | null
          obs?: string | null
          origem_dado?: string | null
          produto?: string | null
          recorrencia?: string | null
          status_transacao?: string | null
          subcategoria?: string | null
          subcentro?: string | null
          tipo?: string
          tipo_operacao?: string | null
          updated_at?: string
          valor?: number
        }
        Relationships: []
      }
      financeiro_lancamentos_v2: {
        Row: {
          ano_mes: string | null
          boitel_id: string | null
          boitel_lote_id: string | null
          cancelado: boolean | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cenario: string | null
          centro_custo: string | null
          cliente_id: string | null
          compoe_dre: boolean | null
          conciliado_em: string | null
          conta_bancaria_id: string | null
          conta_destino_id: string | null
          conta_efetiva_id: string | null
          contrato_id: string | null
          created_at: string | null
          created_by: string | null
          cultura: string | null
          dados_pagamento: Json | null
          data_competencia: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          descricao: string | null
          documento: string | null
          duplicado_de_id: string | null
          editado_manual: boolean | null
          escopo_negocio: string | null
          fase: string | null
          favorecido_id: string | null
          fazenda_id: string | null
          financiamento_id: string | null
          forma_pagamento: string | null
          gera_lcdpr: boolean | null
          grupo_custo: string | null
          grupo_geracao_id: string | null
          hash_importacao: string | null
          historico: string | null
          id: string
          importado_duplicado: boolean | null
          lote_importacao_id: string | null
          macro_custo: string | null
          movimentacao_rebanho_id: string | null
          nivel_duplicidade: string | null
          numero_documento: string | null
          observacao: string | null
          orfao_definitivo: boolean
          orfao_definitivo_em: string | null
          orfao_definitivo_motivo: string | null
          orfao_definitivo_por: string | null
          origem_apontamento:
            | Database["public"]["Enums"]["origem_apontamento_enum"]
            | null
          origem_lancamento: string | null
          origem_tipo: string | null
          plano_conta_id: string | null
          recorrencia_id: string | null
          safra_id: string | null
          sem_movimentacao_caixa: boolean | null
          sinal: string | null
          staging_id: string | null
          status_duplicidade: string | null
          status_transacao: string | null
          subcentro: string | null
          tipo_documento: string | null
          tipo_operacao: string | null
          transferencia_grupo_id: string | null
          updated_at: string | null
          updated_by: string | null
          valor: number
          valor_do_mes_em: string | null
          valor_do_mes_origem: string | null
        }
        Insert: {
          ano_mes?: string | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          compoe_dre?: boolean | null
          conciliado_em?: string | null
          conta_bancaria_id?: string | null
          conta_destino_id?: string | null
          conta_efetiva_id?: string | null
          contrato_id?: string | null
          created_at?: string | null
          created_by?: string | null
          cultura?: string | null
          dados_pagamento?: Json | null
          data_competencia?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          documento?: string | null
          duplicado_de_id?: string | null
          editado_manual?: boolean | null
          escopo_negocio?: string | null
          fase?: string | null
          favorecido_id?: string | null
          fazenda_id?: string | null
          financiamento_id?: string | null
          forma_pagamento?: string | null
          gera_lcdpr?: boolean | null
          grupo_custo?: string | null
          grupo_geracao_id?: string | null
          hash_importacao?: string | null
          historico?: string | null
          id?: string
          importado_duplicado?: boolean | null
          lote_importacao_id?: string | null
          macro_custo?: string | null
          movimentacao_rebanho_id?: string | null
          nivel_duplicidade?: string | null
          numero_documento?: string | null
          observacao?: string | null
          orfao_definitivo?: boolean
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          origem_apontamento?:
            | Database["public"]["Enums"]["origem_apontamento_enum"]
            | null
          origem_lancamento?: string | null
          origem_tipo?: string | null
          plano_conta_id?: string | null
          recorrencia_id?: string | null
          safra_id?: string | null
          sem_movimentacao_caixa?: boolean | null
          sinal?: string | null
          staging_id?: string | null
          status_duplicidade?: string | null
          status_transacao?: string | null
          subcentro?: string | null
          tipo_documento?: string | null
          tipo_operacao?: string | null
          transferencia_grupo_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor?: number
          valor_do_mes_em?: string | null
          valor_do_mes_origem?: string | null
        }
        Update: {
          ano_mes?: string | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          cancelado?: boolean | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          compoe_dre?: boolean | null
          conciliado_em?: string | null
          conta_bancaria_id?: string | null
          conta_destino_id?: string | null
          conta_efetiva_id?: string | null
          contrato_id?: string | null
          created_at?: string | null
          created_by?: string | null
          cultura?: string | null
          dados_pagamento?: Json | null
          data_competencia?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          documento?: string | null
          duplicado_de_id?: string | null
          editado_manual?: boolean | null
          escopo_negocio?: string | null
          fase?: string | null
          favorecido_id?: string | null
          fazenda_id?: string | null
          financiamento_id?: string | null
          forma_pagamento?: string | null
          gera_lcdpr?: boolean | null
          grupo_custo?: string | null
          grupo_geracao_id?: string | null
          hash_importacao?: string | null
          historico?: string | null
          id?: string
          importado_duplicado?: boolean | null
          lote_importacao_id?: string | null
          macro_custo?: string | null
          movimentacao_rebanho_id?: string | null
          nivel_duplicidade?: string | null
          numero_documento?: string | null
          observacao?: string | null
          orfao_definitivo?: boolean
          orfao_definitivo_em?: string | null
          orfao_definitivo_motivo?: string | null
          orfao_definitivo_por?: string | null
          origem_apontamento?:
            | Database["public"]["Enums"]["origem_apontamento_enum"]
            | null
          origem_lancamento?: string | null
          origem_tipo?: string | null
          plano_conta_id?: string | null
          recorrencia_id?: string | null
          safra_id?: string | null
          sem_movimentacao_caixa?: boolean | null
          sinal?: string | null
          staging_id?: string | null
          status_duplicidade?: string | null
          status_transacao?: string | null
          subcentro?: string | null
          tipo_documento?: string | null
          tipo_operacao?: string | null
          transferencia_grupo_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor?: number
          valor_do_mes_em?: string | null
          valor_do_mes_origem?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_recorrencia_id_fkey"
            columns: ["recorrencia_id"]
            isOneToOne: false
            referencedRelation: "financeiro_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "financeiro_safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_staging_id_fkey"
            columns: ["staging_id"]
            isOneToOne: false
            referencedRelation: "mesa_lancamento_staging"
            referencedColumns: ["staging_id"]
          },
          {
            foreignKeyName: "fk_flv2_favorecido_tenant"
            columns: ["favorecido_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "fk_flv2_lote_importacao"
            columns: ["lote_importacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_importacoes_v2"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_mapa_classificacao: {
        Row: {
          centro_custo_mapeado: string | null
          cliente_id: string
          confirmado: boolean
          created_at: string
          descricao_original: string
          id: string
          macro_custo: string | null
          subcentro_mapeado: string | null
          tipo_operacao: string | null
        }
        Insert: {
          centro_custo_mapeado?: string | null
          cliente_id: string
          confirmado?: boolean
          created_at?: string
          descricao_original: string
          id?: string
          macro_custo?: string | null
          subcentro_mapeado?: string | null
          tipo_operacao?: string | null
        }
        Update: {
          centro_custo_mapeado?: string | null
          cliente_id?: string
          confirmado?: boolean
          created_at?: string
          descricao_original?: string
          id?: string
          macro_custo?: string | null
          subcentro_mapeado?: string | null
          tipo_operacao?: string | null
        }
        Relationships: []
      }
      financeiro_plano_contas: {
        Row: {
          ativo: boolean | null
          bloco_dre: string | null
          centro_custo: string | null
          cliente_id: string | null
          compoe_dre: boolean | null
          created_at: string | null
          escopo_negocio: string | null
          gera_lcdpr: boolean | null
          grupo_custo: string | null
          grupo_fluxo: string | null
          id: string
          macro_custo: string | null
          ordem_exibicao: number | null
          subcentro: string | null
          tipo_operacao: string | null
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean | null
          bloco_dre?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          compoe_dre?: boolean | null
          created_at?: string | null
          escopo_negocio?: string | null
          gera_lcdpr?: boolean | null
          grupo_custo?: string | null
          grupo_fluxo?: string | null
          id?: string
          macro_custo?: string | null
          ordem_exibicao?: number | null
          subcentro?: string | null
          tipo_operacao?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          bloco_dre?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          compoe_dre?: boolean | null
          created_at?: string | null
          escopo_negocio?: string | null
          gera_lcdpr?: boolean | null
          grupo_custo?: string | null
          grupo_fluxo?: string | null
          id?: string
          macro_custo?: string | null
          ordem_exibicao?: number | null
          subcentro?: string | null
          tipo_operacao?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      financeiro_rateio_adm: {
        Row: {
          ano_mes: string
          cliente_id: string
          created_at: string
          created_by: string | null
          criterio_rateio: string | null
          id: string
          observacao: string | null
          status: string
          updated_at: string
          valor_total: number
          valor_total_rateado: number | null
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          created_at?: string
          created_by?: string | null
          criterio_rateio?: string | null
          id?: string
          observacao?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
          valor_total_rateado?: number | null
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          criterio_rateio?: string | null
          id?: string
          observacao?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
          valor_total_rateado?: number | null
        }
        Relationships: []
      }
      financeiro_rateio_adm_itens: {
        Row: {
          base_rateio: string | null
          cliente_id: string
          created_at: string
          fazenda_id: string
          id: string
          percentual: number
          percentual_rateio: number | null
          rateio_id: string
          valor: number
          valor_rateado: number | null
        }
        Insert: {
          base_rateio?: string | null
          cliente_id: string
          created_at?: string
          fazenda_id: string
          id?: string
          percentual?: number
          percentual_rateio?: number | null
          rateio_id: string
          valor?: number
          valor_rateado?: number | null
        }
        Update: {
          base_rateio?: string | null
          cliente_id?: string
          created_at?: string
          fazenda_id?: string
          id?: string
          percentual?: number
          percentual_rateio?: number | null
          rateio_id?: string
          valor?: number
          valor_rateado?: number | null
        }
        Relationships: []
      }
      financeiro_recorrencias: {
        Row: {
          ativo: boolean
          cliente_id: string
          conta_bancaria_id: string
          created_at: string
          created_by: string | null
          data_fim: string
          data_inicio: string
          descricao: string
          dia_vencimento: number
          favorecido_id: string | null
          fazenda_id: string
          folha: boolean
          forma_pagamento: string | null
          id: string
          observacao: string | null
          periodicidade: string
          primeiro_vencimento: string
          safra_id: string | null
          subcentro: string
          tipo_operacao: string | null
          tipo_valor: string
          ultimo_lancamento_gerado: string | null
          updated_at: string
          updated_by: string | null
          valor_base: number
        }
        Insert: {
          ativo?: boolean
          cliente_id: string
          conta_bancaria_id: string
          created_at?: string
          created_by?: string | null
          data_fim: string
          data_inicio: string
          descricao: string
          dia_vencimento: number
          favorecido_id?: string | null
          fazenda_id: string
          folha?: boolean
          forma_pagamento?: string | null
          id?: string
          observacao?: string | null
          periodicidade?: string
          primeiro_vencimento: string
          safra_id?: string | null
          subcentro: string
          tipo_operacao?: string | null
          tipo_valor?: string
          ultimo_lancamento_gerado?: string | null
          updated_at?: string
          updated_by?: string | null
          valor_base: number
        }
        Update: {
          ativo?: boolean
          cliente_id?: string
          conta_bancaria_id?: string
          created_at?: string
          created_by?: string | null
          data_fim?: string
          data_inicio?: string
          descricao?: string
          dia_vencimento?: number
          favorecido_id?: string | null
          fazenda_id?: string
          folha?: boolean
          forma_pagamento?: string | null
          id?: string
          observacao?: string | null
          periodicidade?: string
          primeiro_vencimento?: string
          safra_id?: string | null
          subcentro?: string
          tipo_operacao?: string | null
          tipo_valor?: string
          ultimo_lancamento_gerado?: string | null
          updated_at?: string
          updated_by?: string | null
          valor_base?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_recorrencias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_favorecido_id_fkey"
            columns: ["favorecido_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "financeiro_safras"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_resumo_caixa: {
        Row: {
          ano_mes: string
          cliente_id: string
          created_at: string
          entradas: number
          fazenda_id: string
          id: string
          saidas: number
          saldo_final: number
          saldo_inicial: number
          updated_at: string
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          created_at?: string
          entradas?: number
          fazenda_id: string
          id?: string
          saidas?: number
          saldo_final?: number
          saldo_inicial?: number
          updated_at?: string
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          entradas?: number
          fazenda_id?: string
          id?: string
          saidas?: number
          saldo_final?: number
          saldo_inicial?: number
          updated_at?: string
        }
        Relationships: []
      }
      financeiro_safras: {
        Row: {
          aliases: Json
          ativa: boolean
          ciclo: string
          cliente_id: string
          codigo: string | null
          created_at: string
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          escopo_negocio: string | null
          id: string
          nome: string
          observacoes: string | null
          ordem_exibicao: number
          updated_at: string
        }
        Insert: {
          aliases?: Json
          ativa?: boolean
          ciclo?: string
          cliente_id: string
          codigo?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          escopo_negocio?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          ordem_exibicao?: number
          updated_at?: string
        }
        Update: {
          aliases?: Json
          ativa?: boolean
          ciclo?: string
          cliente_id?: string
          codigo?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          escopo_negocio?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          ordem_exibicao?: number
          updated_at?: string
        }
        Relationships: []
      }
      financeiro_saldo_documentos: {
        Row: {
          ano_mes: string
          cancelado: boolean
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cliente_id: string
          conta_bancaria_id: string
          id: string
          nome: string
          tamanho_bytes: number | null
          tipo: string | null
          updated_at: string
          updated_by: string | null
          uploaded_em: string
          uploaded_por: string | null
          url: string | null
          versao: number
        }
        Insert: {
          ano_mes: string
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id: string
          conta_bancaria_id: string
          id?: string
          nome: string
          tamanho_bytes?: number | null
          tipo?: string | null
          updated_at?: string
          updated_by?: string | null
          uploaded_em?: string
          uploaded_por?: string | null
          url?: string | null
          versao?: number
        }
        Update: {
          ano_mes?: string
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string
          conta_bancaria_id?: string
          id?: string
          nome?: string
          tamanho_bytes?: number | null
          tipo?: string | null
          updated_at?: string
          updated_by?: string | null
          uploaded_em?: string
          uploaded_por?: string | null
          url?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_saldo_documentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_saldo_documentos_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_saldos_audit: {
        Row: {
          acao: string | null
          campo_alterado: string | null
          cliente_id: string | null
          created_at: string | null
          id: string
          saldo_id: string | null
          usuario_id: string | null
          valor_anterior: string | null
          valor_novo: string | null
        }
        Insert: {
          acao?: string | null
          campo_alterado?: string | null
          cliente_id?: string | null
          created_at?: string | null
          id?: string
          saldo_id?: string | null
          usuario_id?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          acao?: string | null
          campo_alterado?: string | null
          cliente_id?: string | null
          created_at?: string | null
          id?: string
          saldo_id?: string | null
          usuario_id?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: []
      }
      financeiro_saldos_bancarios: {
        Row: {
          ano_mes: string
          cliente_id: string
          conta_banco: string
          created_at: string
          fazenda_id: string
          id: string
          importacao_id: string | null
          saldo_final: number
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          conta_banco: string
          created_at?: string
          fazenda_id: string
          id?: string
          importacao_id?: string | null
          saldo_final?: number
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          conta_banco?: string
          created_at?: string
          fazenda_id?: string
          id?: string
          importacao_id?: string | null
          saldo_final?: number
        }
        Relationships: []
      }
      financeiro_saldos_bancarios_v2: {
        Row: {
          ano_mes: string | null
          cliente_id: string | null
          conta_bancaria_id: string | null
          created_at: string | null
          created_by: string | null
          fazenda_id: string | null
          fechado: boolean | null
          id: string
          observacao: string | null
          origem_saldo: string | null
          origem_saldo_inicial: string | null
          saldo_data: string | null
          saldo_final: number | null
          saldo_inicial: number | null
          status_mes: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          ano_mes?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          created_by?: string | null
          fazenda_id?: string | null
          fechado?: boolean | null
          id?: string
          observacao?: string | null
          origem_saldo?: string | null
          origem_saldo_inicial?: string | null
          saldo_data?: string | null
          saldo_final?: number | null
          saldo_inicial?: number | null
          status_mes?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          ano_mes?: string | null
          cliente_id?: string | null
          conta_bancaria_id?: string | null
          created_at?: string | null
          created_by?: string | null
          fazenda_id?: string | null
          fechado?: boolean | null
          id?: string
          observacao?: string | null
          origem_saldo?: string | null
          origem_saldo_inicial?: string | null
          saldo_data?: string | null
          saldo_final?: number | null
          saldo_inicial?: number | null
          status_mes?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_saldos_bancarios_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_subcentro_aliases: {
        Row: {
          alias_text: string
          ativo: boolean
          cliente_id: string | null
          created_at: string
          created_by: string | null
          id: string
          observacao: string | null
          origem: string
          plano_conta_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          alias_text: string
          ativo?: boolean
          cliente_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          observacao?: string | null
          origem?: string
          plano_conta_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          alias_text?: string
          ativo?: boolean
          cliente_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          observacao?: string | null
          origem?: string
          plano_conta_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_subcentro_aliases_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_subcentro_aliases_plano_conta_id_fkey"
            columns: ["plano_conta_id"]
            isOneToOne: false
            referencedRelation: "financeiro_plano_contas"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiros: {
        Row: {
          cliente_id: string | null
          created_at: string | null
          id: string
          nome: string | null
        }
        Insert: {
          cliente_id?: string | null
          created_at?: string | null
          id?: string
          nome?: string | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string | null
          id?: string
          nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiros_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_baixas: {
        Row: {
          antes: Json
          cliente_id: string
          data: string
          desfeita_em: string | null
          desfeita_motivo: string | null
          desfeita_por: string | null
          detalhe: Json
          feita_em: string
          feita_por: string | null
          financiamento_id: string
          id: string
          motivo: string
          tipo: string
        }
        Insert: {
          antes: Json
          cliente_id: string
          data: string
          desfeita_em?: string | null
          desfeita_motivo?: string | null
          desfeita_por?: string | null
          detalhe?: Json
          feita_em?: string
          feita_por?: string | null
          financiamento_id: string
          id?: string
          motivo: string
          tipo: string
        }
        Update: {
          antes?: Json
          cliente_id?: string
          data?: string
          desfeita_em?: string | null
          desfeita_motivo?: string | null
          desfeita_por?: string | null
          detalhe?: Json
          feita_em?: string
          feita_por?: string | null
          financiamento_id?: string
          id?: string
          motivo?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_baixas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_baixas_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_consorcio: {
        Row: {
          cliente_id: string
          contemplado: boolean
          cota: string | null
          created_at: string
          data_contemplacao: string | null
          financiamento_id: string
          forma_contemplacao: string | null
          fundo_reserva_pct: number
          grupo: string | null
          lance_valor: number | null
          reajuste: string | null
          seguro_pct_mes: number
          taxa_adm_pct: number
        }
        Insert: {
          cliente_id: string
          contemplado?: boolean
          cota?: string | null
          created_at?: string
          data_contemplacao?: string | null
          financiamento_id: string
          forma_contemplacao?: string | null
          fundo_reserva_pct?: number
          grupo?: string | null
          lance_valor?: number | null
          reajuste?: string | null
          seguro_pct_mes?: number
          taxa_adm_pct?: number
        }
        Update: {
          cliente_id?: string
          contemplado?: boolean
          cota?: string | null
          created_at?: string
          data_contemplacao?: string | null
          financiamento_id?: string
          forma_contemplacao?: string | null
          fundo_reserva_pct?: number
          grupo?: string | null
          lance_valor?: number | null
          reajuste?: string | null
          seguro_pct_mes?: number
          taxa_adm_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_consorcio_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_consorcio_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: true
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_destinacoes: {
        Row: {
          cliente_id: string
          created_at: string
          descricao: string
          financiamento_id: string
          fornecedor_id: string | null
          id: string
          tipo: string | null
          valor: number
          valor_orcado: number | null
        }
        Insert: {
          cliente_id: string
          created_at?: string
          descricao: string
          financiamento_id: string
          fornecedor_id?: string | null
          id?: string
          tipo?: string | null
          valor?: number
          valor_orcado?: number | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          descricao?: string
          financiamento_id?: string
          fornecedor_id?: string | null
          id?: string
          tipo?: string | null
          valor?: number
          valor_orcado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_destinacoes_cliente_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_destinacoes_financiamento_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_destinacoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_documentos: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cliente_id: string
          criado_em: string
          enviado_por: string | null
          especie: string
          financiamento_id: string
          id: string
          nome: string
          storage_path: string | null
          tamanho_bytes: number | null
          tipo: string | null
        }
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id: string
          criado_em?: string
          enviado_por?: string | null
          especie: string
          financiamento_id: string
          id?: string
          nome: string
          storage_path?: string | null
          tamanho_bytes?: number | null
          tipo?: string | null
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string
          criado_em?: string
          enviado_por?: string | null
          especie?: string
          financiamento_id?: string
          id?: string
          nome?: string
          storage_path?: string | null
          tamanho_bytes?: number | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_documentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_documentos_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_encargos: {
        Row: {
          cliente_id: string
          desfeito_em: string | null
          desfeito_motivo: string | null
          desfeito_por: string | null
          financiamento_id: string
          id: string
          lancamento_id: string
          papel: string
          vinculado_em: string
          vinculado_por: string | null
        }
        Insert: {
          cliente_id: string
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          financiamento_id: string
          id?: string
          lancamento_id: string
          papel: string
          vinculado_em?: string
          vinculado_por?: string | null
        }
        Update: {
          cliente_id?: string
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          financiamento_id?: string
          id?: string
          lancamento_id?: string
          papel?: string
          vinculado_em?: string
          vinculado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_encargos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_encargos_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_encargos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_encargos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "financiamento_encargos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_juncoes: {
        Row: {
          absorvido_id: string
          antes: Json
          cliente_id: string
          depois: Json
          desfeita_em: string | null
          desfeita_por: string | null
          feita_em: string
          feita_por: string | null
          id: string
          mantido_id: string
        }
        Insert: {
          absorvido_id: string
          antes: Json
          cliente_id: string
          depois: Json
          desfeita_em?: string | null
          desfeita_por?: string | null
          feita_em?: string
          feita_por?: string | null
          id?: string
          mantido_id: string
        }
        Update: {
          absorvido_id?: string
          antes?: Json
          cliente_id?: string
          depois?: Json
          desfeita_em?: string | null
          desfeita_por?: string | null
          feita_em?: string
          feita_por?: string | null
          id?: string
          mantido_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_juncoes_absorvido_id_fkey"
            columns: ["absorvido_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_juncoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_juncoes_mantido_id_fkey"
            columns: ["mantido_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_liberacoes: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cliente_id: string
          contrato_liquidado_id: string | null
          created_at: string
          created_by: string | null
          data: string
          destinacao_id: string | null
          financiamento_id: string
          forma: string
          fornecedor_id: string | null
          id: string
          lancamento_id: string | null
          observacao: string | null
          valor: number
        }
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id: string
          contrato_liquidado_id?: string | null
          created_at?: string
          created_by?: string | null
          data: string
          destinacao_id?: string | null
          financiamento_id: string
          forma: string
          fornecedor_id?: string | null
          id?: string
          lancamento_id?: string | null
          observacao?: string | null
          valor: number
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string
          contrato_liquidado_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          destinacao_id?: string | null
          financiamento_id?: string
          forma?: string
          fornecedor_id?: string | null
          id?: string
          lancamento_id?: string | null
          observacao?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_liberacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_liberacoes_contrato_liquidado_id_fkey"
            columns: ["contrato_liquidado_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_liberacoes_destinacao_id_fkey"
            columns: ["destinacao_id"]
            isOneToOne: false
            referencedRelation: "financiamento_destinacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_liberacoes_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_liberacoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_liberacoes_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_liberacoes_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "financiamento_liberacoes_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_linhas_credito: {
        Row: {
          cliente_id: string
          created_at: string
          created_by: string | null
          credor_id: string | null
          descricao: string | null
          id: string
          limite: number | null
          programa: string | null
          updated_at: string
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        Insert: {
          cliente_id: string
          created_at?: string
          created_by?: string | null
          credor_id?: string | null
          descricao?: string | null
          id?: string
          limite?: number | null
          programa?: string | null
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          credor_id?: string | null
          descricao?: string | null
          id?: string
          limite?: number | null
          programa?: string | null
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_linhas_credito_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_linhas_credito_credor_id_fkey"
            columns: ["credor_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_parcela_vinculos: {
        Row: {
          antes: Json
          cliente_id: string
          desfeito_em: string | null
          desfeito_motivo: string | null
          desfeito_por: string | null
          financiamento_id: string
          id: string
          lancamento_id: string
          papel: string
          parcela_id: string
          vinculado_em: string
          vinculado_por: string | null
        }
        Insert: {
          antes: Json
          cliente_id: string
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          financiamento_id: string
          id?: string
          lancamento_id: string
          papel: string
          parcela_id: string
          vinculado_em?: string
          vinculado_por?: string | null
        }
        Update: {
          antes?: Json
          cliente_id?: string
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          financiamento_id?: string
          id?: string
          lancamento_id?: string
          papel?: string
          parcela_id?: string
          vinculado_em?: string
          vinculado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_parcela_vinculos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcela_vinculos_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcela_vinculos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcela_vinculos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "financiamento_parcela_vinculos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcela_vinculos_parcela_id_fkey"
            columns: ["parcela_id"]
            isOneToOne: false
            referencedRelation: "financiamento_parcelas"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_parcelas: {
        Row: {
          ajustada: boolean
          cliente_id: string | null
          created_at: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          financiamento_id: string
          id: string
          lancamento_id: string | null
          lancamento_juros_id: string | null
          numero_parcela: number | null
          observacao: string | null
          status: string | null
          tipo: string | null
          updated_at: string | null
          valor_encargos: number | null
          valor_juros: number | null
          valor_principal: number | null
          valor_total: number | null
          vencimento_original: string | null
        }
        Insert: {
          ajustada?: boolean
          cliente_id?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          financiamento_id: string
          id?: string
          lancamento_id?: string | null
          lancamento_juros_id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_encargos?: number | null
          valor_juros?: number | null
          valor_principal?: number | null
          valor_total?: number | null
          vencimento_original?: string | null
        }
        Update: {
          ajustada?: boolean
          cliente_id?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          financiamento_id?: string
          id?: string
          lancamento_id?: string | null
          lancamento_juros_id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_encargos?: number | null
          valor_juros?: number | null
          valor_principal?: number | null
          valor_total?: number | null
          vencimento_original?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_parcelas_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcelas_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcelas_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "financiamento_parcelas_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcelas_lancamento_juros_id_fkey"
            columns: ["lancamento_juros_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcelas_lancamento_juros_id_fkey"
            columns: ["lancamento_juros_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "financiamento_parcelas_lancamento_juros_id_fkey"
            columns: ["lancamento_juros_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamento_parcelas_operacoes: {
        Row: {
          antes: Json
          cliente_id: string
          depois: Json
          desfeita_em: string | null
          desfeita_por: string | null
          desfeito_motivo: string | null
          feita_em: string
          feita_por: string | null
          financiamento_id: string
          id: string
          modo: string | null
          tipo: string
        }
        Insert: {
          antes: Json
          cliente_id: string
          depois: Json
          desfeita_em?: string | null
          desfeita_por?: string | null
          desfeito_motivo?: string | null
          feita_em?: string
          feita_por?: string | null
          financiamento_id: string
          id?: string
          modo?: string | null
          tipo: string
        }
        Update: {
          antes?: Json
          cliente_id?: string
          depois?: Json
          desfeita_em?: string | null
          desfeita_por?: string | null
          desfeito_motivo?: string | null
          feita_em?: string
          feita_por?: string | null
          financiamento_id?: string
          id?: string
          modo?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "financiamento_parcelas_operacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamento_parcelas_operacoes_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      financiamentos: {
        Row: {
          baixa_em: string | null
          baixa_motivo: string | null
          baixa_por: string | null
          carencia_ate: string | null
          cliente_id: string
          conta_bancaria_id: string | null
          contrato_sucessor_id: string | null
          created_at: string | null
          created_by: string | null
          credor_id: string | null
          data_contrato: string | null
          data_inicio: string | null
          data_primeira_parcela: string | null
          descricao: string | null
          fazenda_id: string | null
          finalidade: string | null
          garantias: string | null
          gerar_lancamento_captacao: boolean | null
          id: string
          lancamento_captacao_id: string | null
          linha_credito_id: string | null
          natureza: string
          numero_contrato: string | null
          observacao: string | null
          periodicidade: string | null
          plano_conta_captacao_id: string | null
          plano_conta_parcela_id: string | null
          plano_juros_id: string | null
          plano_principal_id: string | null
          sistema_amortizacao: string | null
          status: string | null
          taxa_juros: number | null
          taxa_juros_mensal: number | null
          tipo_financiamento: string | null
          tipo_taxa: string | null
          total_parcelas: number | null
          updated_at: string | null
          valor_entrada: number | null
          valor_total: number | null
          vencimento_final: string | null
        }
        Insert: {
          baixa_em?: string | null
          baixa_motivo?: string | null
          baixa_por?: string | null
          carencia_ate?: string | null
          cliente_id: string
          conta_bancaria_id?: string | null
          contrato_sucessor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          credor_id?: string | null
          data_contrato?: string | null
          data_inicio?: string | null
          data_primeira_parcela?: string | null
          descricao?: string | null
          fazenda_id?: string | null
          finalidade?: string | null
          garantias?: string | null
          gerar_lancamento_captacao?: boolean | null
          id?: string
          lancamento_captacao_id?: string | null
          linha_credito_id?: string | null
          natureza?: string
          numero_contrato?: string | null
          observacao?: string | null
          periodicidade?: string | null
          plano_conta_captacao_id?: string | null
          plano_conta_parcela_id?: string | null
          plano_juros_id?: string | null
          plano_principal_id?: string | null
          sistema_amortizacao?: string | null
          status?: string | null
          taxa_juros?: number | null
          taxa_juros_mensal?: number | null
          tipo_financiamento?: string | null
          tipo_taxa?: string | null
          total_parcelas?: number | null
          updated_at?: string | null
          valor_entrada?: number | null
          valor_total?: number | null
          vencimento_final?: string | null
        }
        Update: {
          baixa_em?: string | null
          baixa_motivo?: string | null
          baixa_por?: string | null
          carencia_ate?: string | null
          cliente_id?: string
          conta_bancaria_id?: string | null
          contrato_sucessor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          credor_id?: string | null
          data_contrato?: string | null
          data_inicio?: string | null
          data_primeira_parcela?: string | null
          descricao?: string | null
          fazenda_id?: string | null
          finalidade?: string | null
          garantias?: string | null
          gerar_lancamento_captacao?: boolean | null
          id?: string
          lancamento_captacao_id?: string | null
          linha_credito_id?: string | null
          natureza?: string
          numero_contrato?: string | null
          observacao?: string | null
          periodicidade?: string | null
          plano_conta_captacao_id?: string | null
          plano_conta_parcela_id?: string | null
          plano_juros_id?: string | null
          plano_principal_id?: string | null
          sistema_amortizacao?: string | null
          status?: string | null
          taxa_juros?: number | null
          taxa_juros_mensal?: number | null
          tipo_financiamento?: string | null
          tipo_taxa?: string | null
          total_parcelas?: number | null
          updated_at?: string | null
          valor_entrada?: number | null
          valor_total?: number | null
          vencimento_final?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financiamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_contrato_sucessor_id_fkey"
            columns: ["contrato_sucessor_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_credor_id_fkey"
            columns: ["credor_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_lancamento_captacao_id_fkey"
            columns: ["lancamento_captacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_lancamento_captacao_id_fkey"
            columns: ["lancamento_captacao_id"]
            isOneToOne: false
            referencedRelation: "vw_classificacao_staging_preview"
            referencedColumns: ["lanc_id"]
          },
          {
            foreignKeyName: "financiamentos_lancamento_captacao_id_fkey"
            columns: ["lancamento_captacao_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_linha_credito_id_fkey"
            columns: ["linha_credito_id"]
            isOneToOne: false
            referencedRelation: "financiamento_linhas_credito"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_plano_conta_captacao_id_fkey"
            columns: ["plano_conta_captacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_plano_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_plano_conta_parcela_id_fkey"
            columns: ["plano_conta_parcela_id"]
            isOneToOne: false
            referencedRelation: "financeiro_plano_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_plano_juros_id_fkey"
            columns: ["plano_juros_id"]
            isOneToOne: false
            referencedRelation: "financeiro_plano_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financiamentos_plano_principal_id_fkey"
            columns: ["plano_principal_id"]
            isOneToOne: false
            referencedRelation: "financeiro_plano_contas"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedor_mesclagem_log: {
        Row: {
          absorvidos: string[]
          antes: Json
          cliente_id: string
          criado_em: string
          criado_por: string | null
          desfeito_em: string | null
          desfeito_motivo: string | null
          desfeito_por: string | null
          desfeito_resumo: Json | null
          id: string
          mantido_id: string
          movidos: Json
          resumo: Json
        }
        Insert: {
          absorvidos: string[]
          antes: Json
          cliente_id: string
          criado_em?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          desfeito_resumo?: Json | null
          id?: string
          mantido_id: string
          movidos?: Json
          resumo: Json
        }
        Update: {
          absorvidos?: string[]
          antes?: Json
          cliente_id?: string
          criado_em?: string
          criado_por?: string | null
          desfeito_em?: string | null
          desfeito_motivo?: string | null
          desfeito_por?: string | null
          desfeito_resumo?: Json | null
          id?: string
          mantido_id?: string
          movidos?: Json
          resumo?: Json
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_mesclagem_log_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fornecedor_mesclagem_log_mantido_id_fkey"
            columns: ["mantido_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      lancamentos: {
        Row: {
          abate_fornecedor_id: string | null
          abate_frigorifico: string | null
          acrescimos: number | null
          anexo_acerto_url: string | null
          anexo_nf_url: string | null
          ano_mes: string | null
          arroba: number | null
          boitel_id: string | null
          boitel_lote_id: string | null
          bonus_lista_trace: number | null
          bonus_precoce: number | null
          bonus_qualidade: number | null
          cancelado: boolean
          cancelado_em: string | null
          cancelado_por: string | null
          categoria: string | null
          categoria_destino: string | null
          categoria_id: string | null
          categoria_mae_id: string | null
          cenario: string
          cliente_id: string | null
          comprador_fornecedor: string | null
          comprador_fornecedor_id: string | null
          created_at: string | null
          created_by: string | null
          data: string
          data_abate: string | null
          data_embarque: string | null
          data_venda: string | null
          deducoes: number | null
          desconto_funrural: number | null
          desconto_qualidade: number | null
          destino_final: string | null
          detalhes_snapshot: Json | null
          doc_acerto: string | null
          fazenda_destino: string | null
          fazenda_destino_id: string | null
          fazenda_id: string | null
          fazenda_origem: string | null
          finalidade: string | null
          fornecedor_id: string | null
          fornecedor_nome_snapshot: string
          frigorifico: string | null
          hash_linha: string | null
          id: string
          instrucao: string | null
          lote: string | null
          lote_importacao_id: string | null
          motivo: string | null
          numero_documento: string | null
          numero_id: string | null
          observacao: string | null
          origem: string | null
          origem_registro: string | null
          outros_descontos: number | null
          pedido: string | null
          peso_carcaca_kg: number | null
          peso_medio_arrobas: number | null
          peso_medio_kg: number | null
          peso_total: number | null
          peso_vivo_total: number | null
          preco_arroba: number | null
          preco_medio_cabeca: number | null
          preco_unitario: number | null
          quantidade: number
          rendimento: number | null
          rendimento_carcaca: number | null
          sexo: string | null
          status_operacional: string | null
          tipo: string
          tipo_abate: string | null
          tipo_peso: string | null
          tipo_venda: string | null
          transferencia_par_id: string | null
          updated_at: string | null
          updated_by: string | null
          valor_total: number | null
        }
        Insert: {
          abate_fornecedor_id?: string | null
          abate_frigorifico?: string | null
          acrescimos?: number | null
          anexo_acerto_url?: string | null
          anexo_nf_url?: string | null
          ano_mes?: string | null
          arroba?: number | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          bonus_lista_trace?: number | null
          bonus_precoce?: number | null
          bonus_qualidade?: number | null
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria?: string | null
          categoria_destino?: string | null
          categoria_id?: string | null
          categoria_mae_id?: string | null
          cenario?: string
          cliente_id?: string | null
          comprador_fornecedor?: string | null
          comprador_fornecedor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data: string
          data_abate?: string | null
          data_embarque?: string | null
          data_venda?: string | null
          deducoes?: number | null
          desconto_funrural?: number | null
          desconto_qualidade?: number | null
          destino_final?: string | null
          detalhes_snapshot?: Json | null
          doc_acerto?: string | null
          fazenda_destino?: string | null
          fazenda_destino_id?: string | null
          fazenda_id?: string | null
          fazenda_origem?: string | null
          finalidade?: string | null
          fornecedor_id?: string | null
          fornecedor_nome_snapshot?: string
          frigorifico?: string | null
          hash_linha?: string | null
          id?: string
          instrucao?: string | null
          lote?: string | null
          lote_importacao_id?: string | null
          motivo?: string | null
          numero_documento?: string | null
          numero_id?: string | null
          observacao?: string | null
          origem?: string | null
          origem_registro?: string | null
          outros_descontos?: number | null
          pedido?: string | null
          peso_carcaca_kg?: number | null
          peso_medio_arrobas?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          peso_vivo_total?: number | null
          preco_arroba?: number | null
          preco_medio_cabeca?: number | null
          preco_unitario?: number | null
          quantidade?: number
          rendimento?: number | null
          rendimento_carcaca?: number | null
          sexo?: string | null
          status_operacional?: string | null
          tipo: string
          tipo_abate?: string | null
          tipo_peso?: string | null
          tipo_venda?: string | null
          transferencia_par_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_total?: number | null
        }
        Update: {
          abate_fornecedor_id?: string | null
          abate_frigorifico?: string | null
          acrescimos?: number | null
          anexo_acerto_url?: string | null
          anexo_nf_url?: string | null
          ano_mes?: string | null
          arroba?: number | null
          boitel_id?: string | null
          boitel_lote_id?: string | null
          bonus_lista_trace?: number | null
          bonus_precoce?: number | null
          bonus_qualidade?: number | null
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria?: string | null
          categoria_destino?: string | null
          categoria_id?: string | null
          categoria_mae_id?: string | null
          cenario?: string
          cliente_id?: string | null
          comprador_fornecedor?: string | null
          comprador_fornecedor_id?: string | null
          created_at?: string | null
          created_by?: string | null
          data?: string
          data_abate?: string | null
          data_embarque?: string | null
          data_venda?: string | null
          deducoes?: number | null
          desconto_funrural?: number | null
          desconto_qualidade?: number | null
          destino_final?: string | null
          detalhes_snapshot?: Json | null
          doc_acerto?: string | null
          fazenda_destino?: string | null
          fazenda_destino_id?: string | null
          fazenda_id?: string | null
          fazenda_origem?: string | null
          finalidade?: string | null
          fornecedor_id?: string | null
          fornecedor_nome_snapshot?: string
          frigorifico?: string | null
          hash_linha?: string | null
          id?: string
          instrucao?: string | null
          lote?: string | null
          lote_importacao_id?: string | null
          motivo?: string | null
          numero_documento?: string | null
          numero_id?: string | null
          observacao?: string | null
          origem?: string | null
          origem_registro?: string | null
          outros_descontos?: number | null
          pedido?: string | null
          peso_carcaca_kg?: number | null
          peso_medio_arrobas?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          peso_vivo_total?: number | null
          preco_arroba?: number | null
          preco_medio_cabeca?: number | null
          preco_unitario?: number | null
          quantidade?: number
          rendimento?: number | null
          rendimento_carcaca?: number | null
          sexo?: string | null
          status_operacional?: string | null
          tipo?: string
          tipo_abate?: string | null
          tipo_peso?: string | null
          tipo_venda?: string | null
          transferencia_par_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_categoria_mae_id_fkey"
            columns: ["categoria_mae_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_sync_aplicacao_itens: {
        Row: {
          acao: string
          antes: Json | null
          aplicacao_id: string
          chave: string | null
          depois: Json | null
          id: string
          lancamento_id: string | null
          motivo: string | null
          seq: number
          status: string
          vinculo_antes: Json | null
          vinculo_tocado: boolean
        }
        Insert: {
          acao: string
          antes?: Json | null
          aplicacao_id: string
          chave?: string | null
          depois?: Json | null
          id?: string
          lancamento_id?: string | null
          motivo?: string | null
          seq: number
          status: string
          vinculo_antes?: Json | null
          vinculo_tocado?: boolean
        }
        Update: {
          acao?: string
          antes?: Json | null
          aplicacao_id?: string
          chave?: string | null
          depois?: Json | null
          id?: string
          lancamento_id?: string | null
          motivo?: string | null
          seq?: number
          status?: string
          vinculo_antes?: Json | null
          vinculo_tocado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "lr_sync_aplicacao_itens_aplicacao_id_fkey"
            columns: ["aplicacao_id"]
            isOneToOne: false
            referencedRelation: "lr_sync_aplicacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_sync_aplicacoes: {
        Row: {
          aplicada_em: string
          aplicada_por: string | null
          cliente_id: string
          desfeita_em: string | null
          desfeita_por: string | null
          id: string
          resumo: Json | null
          resumo_desfazer: Json | null
          sessao_id: string
        }
        Insert: {
          aplicada_em?: string
          aplicada_por?: string | null
          cliente_id: string
          desfeita_em?: string | null
          desfeita_por?: string | null
          id?: string
          resumo?: Json | null
          resumo_desfazer?: Json | null
          sessao_id: string
        }
        Update: {
          aplicada_em?: string
          aplicada_por?: string | null
          cliente_id?: string
          desfeita_em?: string | null
          desfeita_por?: string | null
          id?: string
          resumo?: Json | null
          resumo_desfazer?: Json | null
          sessao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_sync_aplicacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lr_sync_aplicacoes_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "lr_sync_sessoes"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_sync_sessoes: {
        Row: {
          arquivos: Json
          cliente_id: string
          criado_em: string
          criado_por: string | null
          id: string
          linhas: Json | null
          resumo: Json | null
          status: string
        }
        Insert: {
          arquivos?: Json
          cliente_id: string
          criado_em?: string
          criado_por?: string | null
          id: string
          linhas?: Json | null
          resumo?: Json | null
          status?: string
        }
        Update: {
          arquivos?: Json
          cliente_id?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          linhas?: Json | null
          resumo?: Json | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "lr_sync_sessoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      lr_vinculos: {
        Row: {
          atualizado_em: string
          chave: string
          cliente_id: string
          criado_em: string
          criado_por: string | null
          foto: Json | null
          id: string
          ignorar: boolean
          lancamento_id: string | null
          pago_no_lr_em: string | null
        }
        Insert: {
          atualizado_em?: string
          chave: string
          cliente_id: string
          criado_em?: string
          criado_por?: string | null
          foto?: Json | null
          id?: string
          ignorar?: boolean
          lancamento_id?: string | null
          pago_no_lr_em?: string | null
        }
        Update: {
          atualizado_em?: string
          chave?: string
          cliente_id?: string
          criado_em?: string
          criado_por?: string | null
          foto?: Json | null
          id?: string
          ignorar?: boolean
          lancamento_id?: string | null
          pago_no_lr_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lr_vinculos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      mandioca_frete_silvio_01_backfill: {
        Row: {
          criado_em: string
          favorecido_anterior: string
          gesto_contrario: string
          lancamento_id: string
          observacao_anterior: string | null
        }
        Insert: {
          criado_em?: string
          favorecido_anterior: string
          gesto_contrario: string
          lancamento_id: string
          observacao_anterior?: string | null
        }
        Update: {
          criado_em?: string
          favorecido_anterior?: string
          gesto_contrario?: string
          lancamento_id?: string
          observacao_anterior?: string | null
        }
        Relationships: []
      }
      mandioca_icms_repasse_01_backfill: {
        Row: {
          alvo_id: string
          alvo_tabela: string
          campo: string
          criado_em: string
          gesto_contrario: string
          id: number
          nf: string | null
          passo: string
          valor_anterior: string | null
          valor_novo: string | null
        }
        Insert: {
          alvo_id: string
          alvo_tabela: string
          campo: string
          criado_em?: string
          gesto_contrario: string
          id?: number
          nf?: string | null
          passo: string
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          alvo_id?: string
          alvo_tabela?: string
          campo?: string
          criado_em?: string
          gesto_contrario?: string
          id?: number
          nf?: string | null
          passo?: string
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: []
      }
      mandioca_retencao_nf_01_backfill: {
        Row: {
          criado_em: string
          gesto_contrario: string
          id: number
          lancamento_id: string
          nf: string
          nfe: string
          rotulo: string
          valor: number
          valor_anterior: string | null
        }
        Insert: {
          criado_em?: string
          gesto_contrario: string
          id?: number
          lancamento_id: string
          nf: string
          nfe: string
          rotulo: string
          valor: number
          valor_anterior?: string | null
        }
        Update: {
          criado_em?: string
          gesto_contrario?: string
          id?: number
          lancamento_id?: string
          nf?: string
          nfe?: string
          rotulo?: string
          valor?: number
          valor_anterior?: string | null
        }
        Relationships: []
      }
      mesa_lancamento_staging: {
        Row: {
          ano_mes: string
          centro_custo: string | null
          cliente_id: string
          conta_bancaria_id: string | null
          conta_resolvida_estrategia: string | null
          conta_resolvida_id: string | null
          conta_resolvida_score: number | null
          conta_texto_excel: string | null
          created_at: string
          data_competencia: string | null
          data_pagamento: string
          descricao: string | null
          erro_promocao: string | null
          escopo_negocio: string | null
          excel_key: string
          favorecido_id: string | null
          favorecido_nome_marcado_novo: string | null
          fazenda_id: string | null
          grupo_custo: string | null
          lancamento_v2_id: string | null
          macro_custo: string | null
          motivo_pendencia: string | null
          observacao: string | null
          ofx_extrato_id: string | null
          origem_aprovacao: string
          produto: string | null
          promovido_em: string | null
          promovido_por: string | null
          sessao_id: string
          sinal: string | null
          staging_id: string
          status_promocao: string
          subcentro: string | null
          tipo_operacao: string | null
          updated_at: string
          valor: number
        }
        Insert: {
          ano_mes: string
          centro_custo?: string | null
          cliente_id: string
          conta_bancaria_id?: string | null
          conta_resolvida_estrategia?: string | null
          conta_resolvida_id?: string | null
          conta_resolvida_score?: number | null
          conta_texto_excel?: string | null
          created_at?: string
          data_competencia?: string | null
          data_pagamento: string
          descricao?: string | null
          erro_promocao?: string | null
          escopo_negocio?: string | null
          excel_key: string
          favorecido_id?: string | null
          favorecido_nome_marcado_novo?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          lancamento_v2_id?: string | null
          macro_custo?: string | null
          motivo_pendencia?: string | null
          observacao?: string | null
          ofx_extrato_id?: string | null
          origem_aprovacao: string
          produto?: string | null
          promovido_em?: string | null
          promovido_por?: string | null
          sessao_id: string
          sinal?: string | null
          staging_id?: string
          status_promocao?: string
          subcentro?: string | null
          tipo_operacao?: string | null
          updated_at?: string
          valor: number
        }
        Update: {
          ano_mes?: string
          centro_custo?: string | null
          cliente_id?: string
          conta_bancaria_id?: string | null
          conta_resolvida_estrategia?: string | null
          conta_resolvida_id?: string | null
          conta_resolvida_score?: number | null
          conta_texto_excel?: string | null
          created_at?: string
          data_competencia?: string | null
          data_pagamento?: string
          descricao?: string | null
          erro_promocao?: string | null
          escopo_negocio?: string | null
          excel_key?: string
          favorecido_id?: string | null
          favorecido_nome_marcado_novo?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          lancamento_v2_id?: string | null
          macro_custo?: string | null
          motivo_pendencia?: string | null
          observacao?: string | null
          ofx_extrato_id?: string | null
          origem_aprovacao?: string
          produto?: string | null
          promovido_em?: string | null
          promovido_por?: string | null
          sessao_id?: string
          sinal?: string | null
          staging_id?: string
          status_promocao?: string
          subcentro?: string | null
          tipo_operacao?: string | null
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "mesa_lancamento_staging_conta_resolvida_id_fkey"
            columns: ["conta_resolvida_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mesa_lancamento_staging_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "mesa_sessao"
            referencedColumns: ["id"]
          },
        ]
      }
      mesa_ofx_validacao: {
        Row: {
          id: string
          ofx_id: string
          sessao_id: string
          status: string
          updated_at: string
        }
        Insert: {
          id?: string
          ofx_id: string
          sessao_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          id?: string
          ofx_id?: string
          sessao_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mesa_ofx_validacao_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "mesa_sessao"
            referencedColumns: ["id"]
          },
        ]
      }
      mesa_par: {
        Row: {
          aprovacao_json: Json | null
          correcao_json: Json | null
          decisao: string
          excel_key: string
          id: string
          ofx_id_ativo: string | null
          ofx_id_sugerido_original: string | null
          sessao_id: string
          updated_at: string
        }
        Insert: {
          aprovacao_json?: Json | null
          correcao_json?: Json | null
          decisao?: string
          excel_key: string
          id?: string
          ofx_id_ativo?: string | null
          ofx_id_sugerido_original?: string | null
          sessao_id: string
          updated_at?: string
        }
        Update: {
          aprovacao_json?: Json | null
          correcao_json?: Json | null
          decisao?: string
          excel_key?: string
          id?: string
          ofx_id_ativo?: string | null
          ofx_id_sugerido_original?: string | null
          sessao_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mesa_par_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "mesa_sessao"
            referencedColumns: ["id"]
          },
        ]
      }
      mesa_par_backup_pr6_1b_20260524: {
        Row: {
          aprovacao_json: Json | null
          correcao_json: Json | null
          decisao: string | null
          excel_key: string | null
          id: string | null
          ofx_id_ativo: string | null
          ofx_id_sugerido_original: string | null
          sessao_id: string | null
          updated_at: string | null
        }
        Insert: {
          aprovacao_json?: Json | null
          correcao_json?: Json | null
          decisao?: string | null
          excel_key?: string | null
          id?: string | null
          ofx_id_ativo?: string | null
          ofx_id_sugerido_original?: string | null
          sessao_id?: string | null
          updated_at?: string | null
        }
        Update: {
          aprovacao_json?: Json | null
          correcao_json?: Json | null
          decisao?: string | null
          excel_key?: string | null
          id?: string | null
          ofx_id_ativo?: string | null
          ofx_id_sugerido_original?: string | null
          sessao_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mesa_par_backup_pr6_1c_20260525: {
        Row: {
          aprovacao_json: Json | null
          correcao_json: Json | null
          decisao: string | null
          excel_key: string | null
          id: string | null
          ofx_id_ativo: string | null
          ofx_id_sugerido_original: string | null
          sessao_id: string | null
          updated_at: string | null
        }
        Insert: {
          aprovacao_json?: Json | null
          correcao_json?: Json | null
          decisao?: string | null
          excel_key?: string | null
          id?: string | null
          ofx_id_ativo?: string | null
          ofx_id_sugerido_original?: string | null
          sessao_id?: string | null
          updated_at?: string | null
        }
        Update: {
          aprovacao_json?: Json | null
          correcao_json?: Json | null
          decisao?: string | null
          excel_key?: string | null
          id?: string | null
          ofx_id_ativo?: string | null
          ofx_id_sugerido_original?: string | null
          sessao_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mesa_sessao: {
        Row: {
          ano_mes: string
          cliente_id: string
          conta_bancaria_id: string | null
          created_at: string
          created_by: string | null
          excel_lotes_json: Json
          id: string
          ofx_extratos_ids: string[] | null
          status: string
          tipo: string
          updated_at: string
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string | null
          excel_lotes_json?: Json
          id?: string
          ofx_extratos_ids?: string[] | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          conta_bancaria_id?: string | null
          created_at?: string
          created_by?: string | null
          excel_lotes_json?: Json
          id?: string
          ofx_extratos_ids?: string[] | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      meta_aprovacoes: {
        Row: {
          ano: number
          aprovado_em: string | null
          aprovado_email: string | null
          aprovado_por: string | null
          cliente_id: string
          created_at: string | null
          fazenda_id: string
          id: string
          observacao: string | null
          status: string
          updated_at: string | null
          versao_id: string
        }
        Insert: {
          ano: number
          aprovado_em?: string | null
          aprovado_email?: string | null
          aprovado_por?: string | null
          cliente_id: string
          created_at?: string | null
          fazenda_id: string
          id?: string
          observacao?: string | null
          status?: string
          updated_at?: string | null
          versao_id: string
        }
        Update: {
          ano?: number
          aprovado_em?: string | null
          aprovado_email?: string | null
          aprovado_por?: string | null
          cliente_id?: string
          created_at?: string | null
          fazenda_id?: string
          id?: string
          observacao?: string | null
          status?: string
          updated_at?: string | null
          versao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_aprovacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_aprovacoes_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_aprovacoes_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "meta_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_gmd_mensal: {
        Row: {
          ano_mes: string | null
          categoria: string | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          gmd_previsto: number | null
          id: string
          updated_at: string | null
        }
        Insert: {
          ano_mes?: string | null
          categoria?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          gmd_previsto?: number | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string | null
          categoria?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          gmd_previsto?: number | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      meta_parametros_nutricao: {
        Row: {
          ano: number
          cliente_id: string | null
          comercial_custo_cab: number | null
          created_at: string | null
          cria_custo_cab_mes: number | null
          engorda_consumo_kg_ms: number | null
          engorda_custo_kg_ms: number | null
          engorda_periodo_dias: number | null
          fazenda_id: string
          frete_custo_cab: number | null
          id: string
          recria_custo_cab_mes: number | null
          updated_at: string | null
          versao_id: string | null
        }
        Insert: {
          ano: number
          cliente_id?: string | null
          comercial_custo_cab?: number | null
          created_at?: string | null
          cria_custo_cab_mes?: number | null
          engorda_consumo_kg_ms?: number | null
          engorda_custo_kg_ms?: number | null
          engorda_periodo_dias?: number | null
          fazenda_id: string
          frete_custo_cab?: number | null
          id?: string
          recria_custo_cab_mes?: number | null
          updated_at?: string | null
          versao_id?: string | null
        }
        Update: {
          ano?: number
          cliente_id?: string | null
          comercial_custo_cab?: number | null
          created_at?: string | null
          cria_custo_cab_mes?: number | null
          engorda_consumo_kg_ms?: number | null
          engorda_custo_kg_ms?: number | null
          engorda_periodo_dias?: number | null
          fazenda_id?: string
          frete_custo_cab?: number | null
          id?: string
          recria_custo_cab_mes?: number | null
          updated_at?: string | null
          versao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_parametros_nutricao_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_preco_mercado: {
        Row: {
          ano: number
          categoria: string
          cliente_id: string
          created_at: string
          fazenda_id: string | null
          id: string
          mes: number
          preco_arroba: number
          updated_at: string
        }
        Insert: {
          ano: number
          categoria: string
          cliente_id: string
          created_at?: string
          fazenda_id?: string | null
          id?: string
          mes: number
          preco_arroba?: number
          updated_at?: string
        }
        Update: {
          ano?: number
          categoria?: string
          cliente_id?: string
          created_at?: string
          fazenda_id?: string | null
          id?: string
          mes?: number
          preco_arroba?: number
          updated_at?: string
        }
        Relationships: []
      }
      meta_preco_mercado_status: {
        Row: {
          ano_mes: string
          cliente_id: string
          created_at: string
          fazenda_id: string | null
          id: string
          status: string
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          created_at?: string
          fazenda_id?: string | null
          id?: string
          status?: string
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          fazenda_id?: string | null
          id?: string
          status?: string
        }
        Relationships: []
      }
      meta_projetos_investimento: {
        Row: {
          abr: number | null
          ago: number | null
          ano: number
          centro_custo: string | null
          cliente_id: string
          created_at: string | null
          dez: number | null
          fazenda_id: string | null
          fev: number | null
          grupo_custo: string | null
          id: string
          jan: number | null
          jul: number | null
          jun: number | null
          macro_custo: string | null
          mai: number | null
          mar: number | null
          nome: string | null
          nov: number | null
          observacao: string | null
          orcamento_total: number | null
          out: number | null
          responsavel: string | null
          set: number | null
          status: string | null
          subcentro: string
        }
        Insert: {
          abr?: number | null
          ago?: number | null
          ano: number
          centro_custo?: string | null
          cliente_id: string
          created_at?: string | null
          dez?: number | null
          fazenda_id?: string | null
          fev?: number | null
          grupo_custo?: string | null
          id?: string
          jan?: number | null
          jul?: number | null
          jun?: number | null
          macro_custo?: string | null
          mai?: number | null
          mar?: number | null
          nome?: string | null
          nov?: number | null
          observacao?: string | null
          orcamento_total?: number | null
          out?: number | null
          responsavel?: string | null
          set?: number | null
          status?: string | null
          subcentro: string
        }
        Update: {
          abr?: number | null
          ago?: number | null
          ano?: number
          centro_custo?: string | null
          cliente_id?: string
          created_at?: string | null
          dez?: number | null
          fazenda_id?: string | null
          fev?: number | null
          grupo_custo?: string | null
          id?: string
          jan?: number | null
          jul?: number | null
          jun?: number | null
          macro_custo?: string | null
          mai?: number | null
          mar?: number | null
          nome?: string | null
          nov?: number | null
          observacao?: string | null
          orcamento_total?: number | null
          out?: number | null
          responsavel?: string | null
          set?: number | null
          status?: string | null
          subcentro?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_projetos_investimento_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_projetos_investimento_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_valor_rebanho_precos: {
        Row: {
          ano_mes: string
          categoria: string
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          id: string
          preco_arroba: number | null
          preco_kg: number | null
          updated_at: string | null
        }
        Insert: {
          ano_mes: string
          categoria: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          preco_arroba?: number | null
          preco_kg?: number | null
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string
          categoria?: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          preco_arroba?: number | null
          preco_kg?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      meta_valor_rebanho_status: {
        Row: {
          ano_mes: string
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string
          id: string
          status: string
          updated_at: string | null
          validado_em: string | null
          validado_por: string | null
        }
        Insert: {
          ano_mes: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id: string
          id?: string
          status?: string
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Update: {
          ano_mes?: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string
          id?: string
          status?: string
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_valor_rebanho_status_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_valor_rebanho_status_bkp_20260825: {
        Row: {
          ano_mes: string | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          id: string | null
          status: string | null
          updated_at: string | null
          validado_em: string | null
          validado_por: string | null
        }
        Insert: {
          ano_mes?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string | null
          status?: string | null
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Update: {
          ano_mes?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string | null
          status?: string | null
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Relationships: []
      }
      meta_versoes: {
        Row: {
          ano: number
          cliente_id: string
          created_at: string | null
          dados: Json | null
          fazenda_id: string | null
          id: string
          nome: string
          status: string
          user_id: string | null
          usuario_email: string | null
        }
        Insert: {
          ano: number
          cliente_id: string
          created_at?: string | null
          dados?: Json | null
          fazenda_id?: string | null
          id?: string
          nome: string
          status?: string
          user_id?: string | null
          usuario_email?: string | null
        }
        Update: {
          ano?: number
          cliente_id?: string
          created_at?: string | null
          dados?: Json | null
          fazenda_id?: string | null
          id?: string
          nome?: string
          status?: string
          user_id?: string | null
          usuario_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_versoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_versoes_backup_20260516: {
        Row: {
          ano: number | null
          cliente_id: string | null
          created_at: string | null
          dados: Json | null
          fazenda_id: string | null
          id: string | null
          nome: string | null
          status: string | null
          user_id: string | null
          usuario_email: string | null
        }
        Insert: {
          ano?: number | null
          cliente_id?: string | null
          created_at?: string | null
          dados?: Json | null
          fazenda_id?: string | null
          id?: string | null
          nome?: string | null
          status?: string | null
          user_id?: string | null
          usuario_email?: string | null
        }
        Update: {
          ano?: number | null
          cliente_id?: string | null
          created_at?: string | null
          dados?: Json | null
          fazenda_id?: string | null
          id?: string | null
          nome?: string | null
          status?: string | null
          user_id?: string | null
          usuario_email?: string | null
        }
        Relationships: []
      }
      pasto_condicoes: {
        Row: {
          condicao: string
          created_at: string
          data_avaliacao: string
          id: string
          observacoes: string | null
          pasto_id: string
        }
        Insert: {
          condicao: string
          created_at?: string
          data_avaliacao: string
          id?: string
          observacoes?: string | null
          pasto_id: string
        }
        Update: {
          condicao?: string
          created_at?: string
          data_avaliacao?: string
          id?: string
          observacoes?: string | null
          pasto_id?: string
        }
        Relationships: []
      }
      fazenda_geometrias: {
        Row: {
          cliente_id: string
          cor: string | null
          created_at: string
          fazenda_id: string
          geojson: Json
          id: string
          nome_original: string
          pasto_id: string | null
          tipo: string
          updated_at: string
        }
        Insert: {
          cliente_id: string
          cor?: string | null
          created_at?: string
          fazenda_id: string
          geojson?: Json
          id?: string
          nome_original: string
          pasto_id?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          cor?: string | null
          created_at?: string
          fazenda_id?: string
          geojson?: Json
          id?: string
          nome_original?: string
          pasto_id?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fazenda_geometrias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fazenda_geometrias_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fazenda_geometrias_pasto_id_fkey"
            columns: ["pasto_id"]
            isOneToOne: false
            referencedRelation: "pastos"
            referencedColumns: ["id"]
          },
        ]
      }
      pasto_movimentacoes: {
        Row: {
          categoria: string | null
          cliente_id: string
          created_at: string
          data: string
          fazenda_id: string
          id: string
          lote_id: string | null
          observacoes: string | null
          pasto_destino_id: string | null
          pasto_id: string
          pasto_origem_id: string | null
          peso_medio_kg: number | null
          quantidade: number
          referencia_rebanho: string | null
          registrado_por: string | null
          tipo: string
        }
        Insert: {
          categoria?: string | null
          cliente_id: string
          created_at?: string
          data: string
          fazenda_id: string
          id?: string
          lote_id?: string | null
          observacoes?: string | null
          pasto_destino_id?: string | null
          pasto_id: string
          pasto_origem_id?: string | null
          peso_medio_kg?: number | null
          quantidade?: number
          referencia_rebanho?: string | null
          registrado_por?: string | null
          tipo: string
        }
        Update: {
          categoria?: string | null
          cliente_id?: string
          created_at?: string
          data?: string
          fazenda_id?: string
          id?: string
          lote_id?: string | null
          observacoes?: string | null
          pasto_destino_id?: string | null
          pasto_id?: string
          pasto_origem_id?: string | null
          peso_medio_kg?: number | null
          quantidade?: number
          referencia_rebanho?: string | null
          registrado_por?: string | null
          tipo?: string
        }
        Relationships: []
      }
      pastos: {
        Row: {
          area: number | null
          area_produtiva_ha: number | null
          ativo: boolean
          cliente_id: string | null
          created_at: string | null
          data_fim: string | null
          data_inicio: string | null
          entra_conciliacao: boolean
          fazenda_id: string
          id: string
          lote_padrao: string | null
          nome: string
          observacoes: string | null
          ordem_exibicao: number | null
          qualidade: number | null
          referencia_rebanho: string | null
          situacao: string | null
          tipo_uso: string | null
          updated_at: string | null
        }
        Insert: {
          area?: number | null
          area_produtiva_ha?: number | null
          ativo?: boolean
          cliente_id?: string | null
          created_at?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          entra_conciliacao?: boolean
          fazenda_id: string
          id?: string
          lote_padrao?: string | null
          nome: string
          observacoes?: string | null
          ordem_exibicao?: number | null
          qualidade?: number | null
          referencia_rebanho?: string | null
          situacao?: string | null
          tipo_uso?: string | null
          updated_at?: string | null
        }
        Update: {
          area?: number | null
          area_produtiva_ha?: number | null
          ativo?: boolean
          cliente_id?: string | null
          created_at?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          entra_conciliacao?: boolean
          fazenda_id?: string
          id?: string
          lote_padrao?: string | null
          nome?: string
          observacoes?: string | null
          ordem_exibicao?: number | null
          qualidade?: number | null
          referencia_rebanho?: string | null
          situacao?: string | null
          tipo_uso?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pastos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pastos_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      pecuaria_fechamento_documentos: {
        Row: {
          ano_mes: string
          cancelado: boolean
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cliente_id: string
          especie: string
          fazenda_id: string
          id: string
          nome: string
          tamanho_bytes: number | null
          uploaded_em: string
          uploaded_por: string | null
          url: string | null
          versao: number
        }
        Insert: {
          ano_mes: string
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id: string
          especie?: string
          fazenda_id: string
          id?: string
          nome: string
          tamanho_bytes?: number | null
          uploaded_em?: string
          uploaded_por?: string | null
          url?: string | null
          versao?: number
        }
        Update: {
          ano_mes?: string
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cliente_id?: string
          especie?: string
          fazenda_id?: string
          id?: string
          nome?: string
          tamanho_bytes?: number | null
          uploaded_em?: string
          uploaded_por?: string | null
          url?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "pecuaria_fechamento_documentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pecuaria_fechamento_documentos_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      planejamento_area_meta: {
        Row: {
          ano: number
          area_agricultura_ha: number | null
          area_app_ha: number | null
          area_benfeitorias_ha: number | null
          area_outras_ha: number | null
          area_pecuaria_ha: number | null
          area_reserva_ha: number | null
          area_silvicultura_ha: number | null
          area_total_ha: number | null
          cliente_id: string
          created_at: string
          created_by: string | null
          fazenda_id: string
          id: string
          mes: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          ano: number
          area_agricultura_ha?: number | null
          area_app_ha?: number | null
          area_benfeitorias_ha?: number | null
          area_outras_ha?: number | null
          area_pecuaria_ha?: number | null
          area_reserva_ha?: number | null
          area_silvicultura_ha?: number | null
          area_total_ha?: number | null
          cliente_id: string
          created_at?: string
          created_by?: string | null
          fazenda_id: string
          id?: string
          mes: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ano?: number
          area_agricultura_ha?: number | null
          area_app_ha?: number | null
          area_benfeitorias_ha?: number | null
          area_outras_ha?: number | null
          area_pecuaria_ha?: number | null
          area_reserva_ha?: number | null
          area_silvicultura_ha?: number | null
          area_total_ha?: number | null
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          fazenda_id?: string
          id?: string
          mes?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "planejamento_area_meta_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planejamento_area_meta_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      planejamento_financeiro: {
        Row: {
          ano: number
          cenario: string
          centro_custo: string
          cliente_id: string
          created_at: string | null
          driver: string | null
          escopo_negocio: string | null
          fazenda_id: string
          grupo_custo: string | null
          id: string
          macro_custo: string | null
          mes: number
          observacao: string | null
          origem: string
          quantidade_driver: number
          subcentro: string | null
          tipo_custo: string
          unidade_driver: string | null
          updated_at: string | null
          valor_base: number
          valor_planejado: number
        }
        Insert: {
          ano: number
          cenario?: string
          centro_custo: string
          cliente_id: string
          created_at?: string | null
          driver?: string | null
          escopo_negocio?: string | null
          fazenda_id: string
          grupo_custo?: string | null
          id?: string
          macro_custo?: string | null
          mes: number
          observacao?: string | null
          origem?: string
          quantidade_driver?: number
          subcentro?: string | null
          tipo_custo?: string
          unidade_driver?: string | null
          updated_at?: string | null
          valor_base?: number
          valor_planejado?: number
        }
        Update: {
          ano?: number
          cenario?: string
          centro_custo?: string
          cliente_id?: string
          created_at?: string | null
          driver?: string | null
          escopo_negocio?: string | null
          fazenda_id?: string
          grupo_custo?: string | null
          id?: string
          macro_custo?: string | null
          mes?: number
          observacao?: string | null
          origem?: string
          quantidade_driver?: number
          subcentro?: string | null
          tipo_custo?: string
          unidade_driver?: string | null
          updated_at?: string | null
          valor_base?: number
          valor_planejado?: number
        }
        Relationships: [
          {
            foreignKeyName: "planejamento_financeiro_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planejamento_financeiro_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      planejamento_financeiro_backup_20260516: {
        Row: {
          ano: number | null
          cenario: string | null
          centro_custo: string | null
          cliente_id: string | null
          created_at: string | null
          driver: string | null
          escopo_negocio: string | null
          fazenda_id: string | null
          grupo_custo: string | null
          id: string | null
          macro_custo: string | null
          mes: number | null
          observacao: string | null
          origem: string | null
          quantidade_driver: number | null
          subcentro: string | null
          tipo_custo: string | null
          unidade_driver: string | null
          updated_at: string | null
          valor_base: number | null
          valor_planejado: number | null
        }
        Insert: {
          ano?: number | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          created_at?: string | null
          driver?: string | null
          escopo_negocio?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          macro_custo?: string | null
          mes?: number | null
          observacao?: string | null
          origem?: string | null
          quantidade_driver?: number | null
          subcentro?: string | null
          tipo_custo?: string | null
          unidade_driver?: string | null
          updated_at?: string | null
          valor_base?: number | null
          valor_planejado?: number | null
        }
        Update: {
          ano?: number | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          created_at?: string | null
          driver?: string | null
          escopo_negocio?: string | null
          fazenda_id?: string | null
          grupo_custo?: string | null
          id?: string | null
          macro_custo?: string | null
          mes?: number | null
          observacao?: string | null
          origem?: string | null
          quantidade_driver?: number | null
          subcentro?: string | null
          tipo_custo?: string | null
          unidade_driver?: string | null
          updated_at?: string | null
          valor_base?: number | null
          valor_planejado?: number | null
        }
        Relationships: []
      }
      preco_mercado: {
        Row: {
          agio_perc: number | null
          ano_mes: string
          bloco: string
          categoria: string
          cliente_id: string
          created_at: string
          data_referencia: string
          fonte: string | null
          id: string
          preco_arroba: number
          unidade: string | null
          updated_at: string
          valor: number | null
        }
        Insert: {
          agio_perc?: number | null
          ano_mes: string
          bloco: string
          categoria: string
          cliente_id: string
          created_at?: string
          data_referencia: string
          fonte?: string | null
          id?: string
          preco_arroba?: number
          unidade?: string | null
          updated_at?: string
          valor?: number | null
        }
        Update: {
          agio_perc?: number | null
          ano_mes?: string
          bloco?: string
          categoria?: string
          cliente_id?: string
          created_at?: string
          data_referencia?: string
          fonte?: string | null
          id?: string
          preco_arroba?: number
          unidade?: string | null
          updated_at?: string
          valor?: number | null
        }
        Relationships: []
      }
      preco_mercado_ajuste: {
        Row: {
          ajustado_por: string | null
          created_at: string
          fator_ajuste: number
          id: string
          motivo: string | null
          preco_id: string
        }
        Insert: {
          ajustado_por?: string | null
          created_at?: string
          fator_ajuste?: number
          id?: string
          motivo?: string | null
          preco_id: string
        }
        Update: {
          ajustado_por?: string | null
          created_at?: string
          fator_ajuste?: number
          id?: string
          motivo?: string | null
          preco_id?: string
        }
        Relationships: []
      }
      preco_mercado_status: {
        Row: {
          ano_mes: string
          cliente_id: string
          created_at: string
          fechado_em: string | null
          id: string
          status: string
          updated_at: string | null
          validado_em: string | null
          validado_por: string | null
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          created_at?: string
          fechado_em?: string | null
          id?: string
          status?: string
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          created_at?: string
          fechado_em?: string | null
          id?: string
          status?: string
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          id: string
          nome: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reclassificacoes: {
        Row: {
          ano: number
          categoria_destino_id: string
          categoria_origem_id: string
          created_at: string | null
          fazenda_id: string
          id: string
          mes: number
          observacao: string | null
          quantidade: number
        }
        Insert: {
          ano: number
          categoria_destino_id: string
          categoria_origem_id: string
          created_at?: string | null
          fazenda_id: string
          id?: string
          mes: number
          observacao?: string | null
          quantidade?: number
        }
        Update: {
          ano?: number
          categoria_destino_id?: string
          categoria_origem_id?: string
          created_at?: string | null
          fazenda_id?: string
          id?: string
          mes?: number
          observacao?: string | null
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "reclassificacoes_categoria_destino_id_fkey"
            columns: ["categoria_destino_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reclassificacoes_categoria_origem_id_fkey"
            columns: ["categoria_origem_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reclassificacoes_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      saldos_iniciais: {
        Row: {
          ano: number
          categoria: string | null
          categoria_id: string | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string
          id: string
          mes: number | null
          peso_medio_kg: number | null
          peso_total: number | null
          preco_kg: number | null
          quantidade: number
        }
        Insert: {
          ano: number
          categoria?: string | null
          categoria_id?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id: string
          id?: string
          mes?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          preco_kg?: number | null
          quantidade?: number
        }
        Update: {
          ano?: number
          categoria?: string | null
          categoria_id?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string
          id?: string
          mes?: number | null
          peso_medio_kg?: number | null
          peso_total?: number | null
          preco_kg?: number | null
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "saldos_iniciais_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saldos_iniciais_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saldos_iniciais_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      transferencia_ofx_pares: {
        Row: {
          ano_mes: string
          cliente_id: string
          confianca: string
          conta_destino_id: string
          conta_origem_id: string
          created_at: string
          data_entrada: string
          data_saida: string
          decidido_em: string | null
          decidido_por: string | null
          detectado_em: string
          id: string
          motivo_rejeicao: string | null
          ofx_entrada_id: string
          ofx_saida_id: string
          status: string
          updated_at: string
          valor: number
        }
        Insert: {
          ano_mes: string
          cliente_id: string
          confianca: string
          conta_destino_id: string
          conta_origem_id: string
          created_at?: string
          data_entrada: string
          data_saida: string
          decidido_em?: string | null
          decidido_por?: string | null
          detectado_em?: string
          id?: string
          motivo_rejeicao?: string | null
          ofx_entrada_id: string
          ofx_saida_id: string
          status: string
          updated_at?: string
          valor: number
        }
        Update: {
          ano_mes?: string
          cliente_id?: string
          confianca?: string
          conta_destino_id?: string
          conta_origem_id?: string
          created_at?: string
          data_entrada?: string
          data_saida?: string
          decidido_em?: string | null
          decidido_por?: string | null
          detectado_em?: string
          id?: string
          motivo_rejeicao?: string | null
          ofx_entrada_id?: string
          ofx_saida_id?: string
          status?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "transferencia_ofx_pares_ofx_entrada_id_fkey"
            columns: ["ofx_entrada_id"]
            isOneToOne: false
            referencedRelation: "extrato_bancario_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencia_ofx_pares_ofx_entrada_id_fkey"
            columns: ["ofx_entrada_id"]
            isOneToOne: false
            referencedRelation: "v_extrato_conciliacao"
            referencedColumns: ["extrato_id"]
          },
          {
            foreignKeyName: "transferencia_ofx_pares_ofx_saida_id_fkey"
            columns: ["ofx_saida_id"]
            isOneToOne: false
            referencedRelation: "extrato_bancario_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencia_ofx_pares_ofx_saida_id_fkey"
            columns: ["ofx_saida_id"]
            isOneToOne: false
            referencedRelation: "v_extrato_conciliacao"
            referencedColumns: ["extrato_id"]
          },
        ]
      }
      valor_rebanho_fechamento: {
        Row: {
          ano_mes: string
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          fechado_em: string | null
          fechado_por: string | null
          id: string
          peso_total_kg: number | null
          reaberto_em: string | null
          reaberto_por: string | null
          status: string
          updated_at: string | null
          valor_total: number | null
        }
        Insert: {
          ano_mes?: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          peso_total_kg?: number | null
          reaberto_em?: string | null
          reaberto_por?: string | null
          status?: string
          updated_at?: string | null
          valor_total?: number | null
        }
        Update: {
          ano_mes?: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          peso_total_kg?: number | null
          reaberto_em?: string | null
          reaberto_por?: string | null
          status?: string
          updated_at?: string | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "valor_rebanho_fechamento_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valor_rebanho_fechamento_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      valor_rebanho_fechamento_itens: {
        Row: {
          ano_mes: string | null
          categoria: string | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          fechado_em: string | null
          fechado_por: string | null
          id: string
          peso_medio_kg: number | null
          preco_kg: number | null
          quantidade: number | null
          updated_at: string | null
          valor_total_categoria: number | null
        }
        Insert: {
          ano_mes?: string | null
          categoria?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          peso_medio_kg?: number | null
          preco_kg?: number | null
          quantidade?: number | null
          updated_at?: string | null
          valor_total_categoria?: number | null
        }
        Update: {
          ano_mes?: string | null
          categoria?: string | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          peso_medio_kg?: number | null
          preco_kg?: number | null
          quantidade?: number | null
          updated_at?: string | null
          valor_total_categoria?: number | null
        }
        Relationships: []
      }
      valor_rebanho_mensal: {
        Row: {
          ano_mes: string
          categoria: string
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string
          id: string
          preco_kg: number
          updated_at: string | null
        }
        Insert: {
          ano_mes?: string
          categoria?: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id: string
          id?: string
          preco_kg?: number
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string
          categoria?: string
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string
          id?: string
          preco_kg?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "valor_rebanho_mensal_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valor_rebanho_mensal_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      valor_rebanho_meta: {
        Row: {
          ano_mes: string
          arrobas_total: number | null
          cabecas: number | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          id: string
          peso_medio_kg: number | null
          peso_total_kg: number | null
          preco_arroba_medio: number | null
          status: string
          updated_at: string | null
          validado_em: string | null
          validado_por: string | null
          valor_cabeca_medio: number | null
          valor_total: number | null
        }
        Insert: {
          ano_mes: string
          arrobas_total?: number | null
          cabecas?: number | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          peso_medio_kg?: number | null
          peso_total_kg?: number | null
          preco_arroba_medio?: number | null
          status?: string
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
          valor_cabeca_medio?: number | null
          valor_total?: number | null
        }
        Update: {
          ano_mes?: string
          arrobas_total?: number | null
          cabecas?: number | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          peso_medio_kg?: number | null
          peso_total_kg?: number | null
          preco_arroba_medio?: number | null
          status?: string
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
          valor_cabeca_medio?: number | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "valor_rebanho_meta_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valor_rebanho_meta_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      valor_rebanho_meta_itens: {
        Row: {
          categoria: string
          created_at: string | null
          id: string
          meta_id: string | null
          peso_medio_kg: number | null
          preco_arroba: number | null
          preco_kg: number | null
          quantidade: number | null
          updated_at: string | null
          valor_cabeca: number | null
          valor_total_categoria: number | null
        }
        Insert: {
          categoria: string
          created_at?: string | null
          id?: string
          meta_id?: string | null
          peso_medio_kg?: number | null
          preco_arroba?: number | null
          preco_kg?: number | null
          quantidade?: number | null
          updated_at?: string | null
          valor_cabeca?: number | null
          valor_total_categoria?: number | null
        }
        Update: {
          categoria?: string
          created_at?: string | null
          id?: string
          meta_id?: string | null
          peso_medio_kg?: number | null
          preco_arroba?: number | null
          preco_kg?: number | null
          quantidade?: number | null
          updated_at?: string | null
          valor_cabeca?: number | null
          valor_total_categoria?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "valor_rebanho_meta_itens_meta_id_fkey"
            columns: ["meta_id"]
            isOneToOne: false
            referencedRelation: "valor_rebanho_meta"
            referencedColumns: ["id"]
          },
        ]
      }
      valor_rebanho_meta_validada: {
        Row: {
          ano_mes: string
          arrobas_total: number | null
          cabecas: number | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          id: string
          peso_medio_kg: number | null
          preco_arroba_medio: number | null
          status: string | null
          updated_at: string | null
          validado_em: string | null
          validado_por: string | null
          valor_cabeca_medio: number | null
          valor_total: number | null
        }
        Insert: {
          ano_mes: string
          arrobas_total?: number | null
          cabecas?: number | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          peso_medio_kg?: number | null
          preco_arroba_medio?: number | null
          status?: string | null
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
          valor_cabeca_medio?: number | null
          valor_total?: number | null
        }
        Update: {
          ano_mes?: string
          arrobas_total?: number | null
          cabecas?: number | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string
          peso_medio_kg?: number | null
          preco_arroba_medio?: number | null
          status?: string | null
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
          valor_cabeca_medio?: number | null
          valor_total?: number | null
        }
        Relationships: []
      }
      valor_rebanho_meta_validada_backup_20260516: {
        Row: {
          ano_mes: string | null
          arrobas_total: number | null
          cabecas: number | null
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string | null
          id: string | null
          peso_medio_kg: number | null
          preco_arroba_medio: number | null
          status: string | null
          updated_at: string | null
          validado_em: string | null
          validado_por: string | null
          valor_cabeca_medio: number | null
          valor_total: number | null
        }
        Insert: {
          ano_mes?: string | null
          arrobas_total?: number | null
          cabecas?: number | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string | null
          peso_medio_kg?: number | null
          preco_arroba_medio?: number | null
          status?: string | null
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
          valor_cabeca_medio?: number | null
          valor_total?: number | null
        }
        Update: {
          ano_mes?: string | null
          arrobas_total?: number | null
          cabecas?: number | null
          cliente_id?: string | null
          created_at?: string | null
          fazenda_id?: string | null
          id?: string | null
          peso_medio_kg?: number | null
          preco_arroba_medio?: number | null
          status?: string | null
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
          valor_cabeca_medio?: number | null
          valor_total?: number | null
        }
        Relationships: []
      }
      valor_rebanho_realizado_validado: {
        Row: {
          ano_mes: string
          arrobas_total: number
          cabecas: number
          cliente_id: string
          created_at: string | null
          fazenda_id: string
          id: string
          peso_medio_kg: number
          preco_arroba_medio: number
          status: string
          updated_at: string | null
          validado_em: string | null
          validado_por: string | null
          valor_cabeca_medio: number
          valor_total: number
        }
        Insert: {
          ano_mes: string
          arrobas_total?: number
          cabecas?: number
          cliente_id: string
          created_at?: string | null
          fazenda_id: string
          id?: string
          peso_medio_kg?: number
          preco_arroba_medio?: number
          status?: string
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
          valor_cabeca_medio?: number
          valor_total?: number
        }
        Update: {
          ano_mes?: string
          arrobas_total?: number
          cabecas?: number
          cliente_id?: string
          created_at?: string | null
          fazenda_id?: string
          id?: string
          peso_medio_kg?: number
          preco_arroba_medio?: number
          status?: string
          updated_at?: string | null
          validado_em?: string | null
          validado_por?: string | null
          valor_cabeca_medio?: number
          valor_total?: number
        }
        Relationships: []
      }
      zoo_componentes_financeiros: {
        Row: {
          ativo: boolean
          categoria: string
          codigo: string
          created_at: string
          id: string
          natureza: string
          nome: string
          ordem_exibicao: number
          sistemico: boolean
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          categoria: string
          codigo: string
          created_at?: string
          id?: string
          natureza: string
          nome: string
          ordem_exibicao?: number
          sistemico?: boolean
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          codigo?: string
          created_at?: string
          id?: string
          natureza?: string
          nome?: string
          ordem_exibicao?: number
          sistemico?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      zoo_operacao_abate: {
        Row: {
          bonus_lista_trace_fonte: string | null
          bonus_lista_trace_valor: number | null
          bonus_precoce_fonte: string | null
          bonus_precoce_valor: number | null
          bonus_qualidade_fonte: string | null
          bonus_qualidade_valor: number | null
          cenario: string
          cliente_id: string
          created_at: string
          created_by: string | null
          desconto_qualidade_fonte: string | null
          desconto_qualidade_valor: number | null
          funrural_fonte: string | null
          funrural_valor: number | null
          id: string
          operacao_id: string
          operacao_lote_id: string
          outros_descontos_fonte: string | null
          outros_descontos_valor: number | null
          peso_carcaca_fonte: string | null
          peso_carcaca_kg: number | null
          peso_total_kg_nf: number | null
          preco_arroba: number | null
          preco_fonte: string | null
          rendimento_carcaca_pct: number | null
          updated_at: string
          updated_by: string | null
          valor_base_override: number | null
          valor_liquido: number | null
        }
        Insert: {
          bonus_lista_trace_fonte?: string | null
          bonus_lista_trace_valor?: number | null
          bonus_precoce_fonte?: string | null
          bonus_precoce_valor?: number | null
          bonus_qualidade_fonte?: string | null
          bonus_qualidade_valor?: number | null
          cenario: string
          cliente_id: string
          created_at?: string
          created_by?: string | null
          desconto_qualidade_fonte?: string | null
          desconto_qualidade_valor?: number | null
          funrural_fonte?: string | null
          funrural_valor?: number | null
          id?: string
          operacao_id: string
          operacao_lote_id: string
          outros_descontos_fonte?: string | null
          outros_descontos_valor?: number | null
          peso_carcaca_fonte?: string | null
          peso_carcaca_kg?: number | null
          peso_total_kg_nf?: number | null
          preco_arroba?: number | null
          preco_fonte?: string | null
          rendimento_carcaca_pct?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_base_override?: number | null
          valor_liquido?: number | null
        }
        Update: {
          bonus_lista_trace_fonte?: string | null
          bonus_lista_trace_valor?: number | null
          bonus_precoce_fonte?: string | null
          bonus_precoce_valor?: number | null
          bonus_qualidade_fonte?: string | null
          bonus_qualidade_valor?: number | null
          cenario?: string
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          desconto_qualidade_fonte?: string | null
          desconto_qualidade_valor?: number | null
          funrural_fonte?: string | null
          funrural_valor?: number | null
          id?: string
          operacao_id?: string
          operacao_lote_id?: string
          outros_descontos_fonte?: string | null
          outros_descontos_valor?: number | null
          peso_carcaca_fonte?: string | null
          peso_carcaca_kg?: number | null
          peso_total_kg_nf?: number | null
          preco_arroba?: number | null
          preco_fonte?: string | null
          rendimento_carcaca_pct?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_base_override?: number | null
          valor_liquido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_abate_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_abate_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_abate_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "zoo_operacao_abate_operacao_lote_id_fkey"
            columns: ["operacao_lote_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_lotes_recebimento"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "zoo_operacao_abate_operacao_lote_id_fkey"
            columns: ["operacao_lote_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_lotes"
            referencedColumns: ["id"]
          },
        ]
      }
      zoo_operacao_boitel: {
        Row: {
          acerto_papel: number | null
          adiantamento_observacao: string | null
          arrobas_totais_abate: number | null
          cenario: string
          cliente_id: string
          created_at: string
          created_by: string | null
          custo_diaria: number | null
          custo_frete: number | null
          custo_frete_no_boitel: boolean
          custo_notas_envio: number
          custo_nutricao: number | null
          custo_oportunidade: number | null
          custo_sanidade: number | null
          data_abate: string | null
          data_adiantamento: string | null
          data_envio: string | null
          despesas_abate: number | null
          despesas_abate_no_boitel: boolean
          dias: number | null
          frigorifico_id: string | null
          gmd: number | null
          id: string
          lote_codigo: string | null
          modalidade_custo: string
          morte_quantidade: number | null
          morte_valor_indenizacao: number | null
          nome_boitel: string | null
          notas_envio_no_boitel: boolean
          numero_contrato: string | null
          operacao_id: string
          outros_custos: number | null
          outros_no_boitel: boolean
          peso_saida_fazenda_kg: number | null
          peso_vivo_total_abate: number | null
          possui_adiantamento: boolean
          preco_venda_arroba: number | null
          qtd_abatida: number | null
          quebra_viagem_pct: number | null
          quem_abate: string
          rendimento_entrada_pct: number | null
          rendimento_saida_pct: number | null
          updated_at: string
          updated_by: string | null
          valor_adiantamento_diarias: number | null
          valor_adiantamento_outros: number | null
          valor_adiantamento_sanitario: number | null
          valor_total_abate: number | null
          valor_total_diarias: number | null
        }
        Insert: {
          acerto_papel?: number | null
          adiantamento_observacao?: string | null
          arrobas_totais_abate?: number | null
          cenario: string
          cliente_id: string
          created_at?: string
          created_by?: string | null
          custo_diaria?: number | null
          custo_frete?: number | null
          custo_frete_no_boitel?: boolean
          custo_notas_envio?: number
          custo_nutricao?: number | null
          custo_oportunidade?: number | null
          custo_sanidade?: number | null
          data_abate?: string | null
          data_adiantamento?: string | null
          data_envio?: string | null
          despesas_abate?: number | null
          despesas_abate_no_boitel?: boolean
          dias?: number | null
          frigorifico_id?: string | null
          gmd?: number | null
          id?: string
          lote_codigo?: string | null
          modalidade_custo?: string
          morte_quantidade?: number | null
          morte_valor_indenizacao?: number | null
          nome_boitel?: string | null
          notas_envio_no_boitel?: boolean
          numero_contrato?: string | null
          operacao_id: string
          outros_custos?: number | null
          outros_no_boitel?: boolean
          peso_saida_fazenda_kg?: number | null
          peso_vivo_total_abate?: number | null
          possui_adiantamento?: boolean
          preco_venda_arroba?: number | null
          qtd_abatida?: number | null
          quebra_viagem_pct?: number | null
          quem_abate?: string
          rendimento_entrada_pct?: number | null
          rendimento_saida_pct?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_adiantamento_diarias?: number | null
          valor_adiantamento_outros?: number | null
          valor_adiantamento_sanitario?: number | null
          valor_total_abate?: number | null
          valor_total_diarias?: number | null
        }
        Update: {
          acerto_papel?: number | null
          adiantamento_observacao?: string | null
          arrobas_totais_abate?: number | null
          cenario?: string
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          custo_diaria?: number | null
          custo_frete?: number | null
          custo_frete_no_boitel?: boolean
          custo_notas_envio?: number
          custo_nutricao?: number | null
          custo_oportunidade?: number | null
          custo_sanidade?: number | null
          data_abate?: string | null
          data_adiantamento?: string | null
          data_envio?: string | null
          despesas_abate?: number | null
          despesas_abate_no_boitel?: boolean
          dias?: number | null
          frigorifico_id?: string | null
          gmd?: number | null
          id?: string
          lote_codigo?: string | null
          modalidade_custo?: string
          morte_quantidade?: number | null
          morte_valor_indenizacao?: number | null
          nome_boitel?: string | null
          notas_envio_no_boitel?: boolean
          numero_contrato?: string | null
          operacao_id?: string
          outros_custos?: number | null
          outros_no_boitel?: boolean
          peso_saida_fazenda_kg?: number | null
          peso_vivo_total_abate?: number | null
          possui_adiantamento?: boolean
          preco_venda_arroba?: number | null
          qtd_abatida?: number | null
          quebra_viagem_pct?: number | null
          quem_abate?: string
          rendimento_entrada_pct?: number | null
          rendimento_saida_pct?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_adiantamento_diarias?: number | null
          valor_adiantamento_outros?: number | null
          valor_adiantamento_sanitario?: number | null
          valor_total_abate?: number | null
          valor_total_diarias?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_boitel_frigorifico_id_fkey"
            columns: ["frigorifico_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "zoo_operacao_boitel_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_boitel_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_boitel_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id"]
          },
        ]
      }
      zoo_operacao_compromissos: {
        Row: {
          centro_custo: string | null
          cliente_id: string
          componente: string
          created_at: string
          descricao: string | null
          favorecido_id: string | null
          grupo_custo: string | null
          id: string
          lote_id: string | null
          macro_custo: string | null
          natureza: string
          operacao_id: string
          plano_conta_id: string | null
          status: string
          subcentro: string | null
          updated_at: string
          valor_total: number
        }
        Insert: {
          centro_custo?: string | null
          cliente_id: string
          componente: string
          created_at?: string
          descricao?: string | null
          favorecido_id?: string | null
          grupo_custo?: string | null
          id?: string
          lote_id?: string | null
          macro_custo?: string | null
          natureza: string
          operacao_id: string
          plano_conta_id?: string | null
          status?: string
          subcentro?: string | null
          updated_at?: string
          valor_total: number
        }
        Update: {
          centro_custo?: string | null
          cliente_id?: string
          componente?: string
          created_at?: string
          descricao?: string | null
          favorecido_id?: string | null
          grupo_custo?: string | null
          id?: string
          lote_id?: string | null
          macro_custo?: string | null
          natureza?: string
          operacao_id?: string
          plano_conta_id?: string | null
          status?: string
          subcentro?: string | null
          updated_at?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_compromissos_componente_fk"
            columns: ["natureza", "componente"]
            isOneToOne: false
            referencedRelation: "zoo_componentes_financeiros"
            referencedColumns: ["natureza", "codigo"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_lote_fk"
            columns: ["lote_id", "operacao_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_lotes_recebimento"
            referencedColumns: ["lote_id", "operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_lote_fk"
            columns: ["lote_id", "operacao_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_lotes"
            referencedColumns: ["id", "operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_documento_componentes: {
        Row: {
          cancelado: boolean
          cliente_id: string
          created_at: string
          created_by: string | null
          descricao: string | null
          documento_id: string
          id: string
          natureza: string
          operacao_id: string
          ordem: number
          tipo: string
          updated_at: string | null
          updated_by: string | null
          valor: number
        }
        Insert: {
          cancelado?: boolean
          cliente_id: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          documento_id: string
          id?: string
          natureza: string
          operacao_id: string
          ordem: number
          tipo: string
          updated_at?: string | null
          updated_by?: string | null
          valor: number
        }
        Update: {
          cancelado?: boolean
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          documento_id?: string
          id?: string
          natureza?: string
          operacao_id?: string
          ordem?: number
          tipo?: string
          updated_at?: string | null
          updated_by?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "zoo_oc_doc_comp_documento_fk"
            columns: ["documento_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_documentos"
            referencedColumns: ["documento_id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_oc_doc_comp_documento_fk"
            columns: ["documento_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_documentos"
            referencedColumns: ["id", "operacao_id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_documento_lotes: {
        Row: {
          cliente_id: string
          created_at: string
          created_by: string | null
          documento_id: string
          id: string
          operacao_id: string
          operacao_lote_id: string
        }
        Insert: {
          cliente_id: string
          created_at?: string
          created_by?: string | null
          documento_id: string
          id?: string
          operacao_id: string
          operacao_lote_id: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          documento_id?: string
          id?: string
          operacao_id?: string
          operacao_lote_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "zoo_oc_doc_lote_documento_fk"
            columns: ["documento_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_documentos"
            referencedColumns: ["documento_id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_oc_doc_lote_documento_fk"
            columns: ["documento_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_documentos"
            referencedColumns: ["id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_oc_doc_lote_lote_fk"
            columns: ["operacao_lote_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_lotes_recebimento"
            referencedColumns: ["lote_id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_oc_doc_lote_lote_fk"
            columns: ["operacao_lote_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_lotes"
            referencedColumns: ["id", "operacao_id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_documentos: {
        Row: {
          cab: number | null
          cancelado: boolean
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          chave_acesso: string | null
          cliente_id: string
          dados: Json | null
          data_abate: string | null
          data_emissao: string | null
          documento_origem_id: string | null
          emitente_documento: string | null
          emitente_id: string | null
          emitente_nome: string | null
          especie: string
          id: string
          nome: string
          numero: string | null
          observacao: string | null
          operacao_id: string
          peso_kg: number | null
          serie: string | null
          tamanho_bytes: number | null
          tipo: string | null
          updated_at: string | null
          updated_by: string | null
          uploaded_em: string
          uploaded_por: string | null
          url: string | null
          vencimento: string | null
          versao: number
        }
        Insert: {
          cab?: number | null
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          chave_acesso?: string | null
          cliente_id: string
          dados?: Json | null
          data_abate?: string | null
          data_emissao?: string | null
          documento_origem_id?: string | null
          emitente_documento?: string | null
          emitente_id?: string | null
          emitente_nome?: string | null
          especie?: string
          id?: string
          nome: string
          numero?: string | null
          observacao?: string | null
          operacao_id: string
          peso_kg?: number | null
          serie?: string | null
          tamanho_bytes?: number | null
          tipo?: string | null
          updated_at?: string | null
          updated_by?: string | null
          uploaded_em?: string
          uploaded_por?: string | null
          url?: string | null
          vencimento?: string | null
          versao?: number
        }
        Update: {
          cab?: number | null
          cancelado?: boolean
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          chave_acesso?: string | null
          cliente_id?: string
          dados?: Json | null
          data_abate?: string | null
          data_emissao?: string | null
          documento_origem_id?: string | null
          emitente_documento?: string | null
          emitente_id?: string | null
          emitente_nome?: string | null
          especie?: string
          id?: string
          nome?: string
          numero?: string | null
          observacao?: string | null
          operacao_id?: string
          peso_kg?: number | null
          serie?: string | null
          tamanho_bytes?: number | null
          tipo?: string | null
          updated_at?: string | null
          updated_by?: string | null
          uploaded_em?: string
          uploaded_por?: string | null
          url?: string | null
          vencimento?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_doc_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_doc_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_doc_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_doc_origem_fk"
            columns: ["documento_origem_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_documentos"
            referencedColumns: ["documento_id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_doc_origem_fk"
            columns: ["documento_origem_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_documentos"
            referencedColumns: ["id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_documentos_emitente_id_fkey"
            columns: ["emitente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      zoo_operacao_eventos: {
        Row: {
          acao: string
          cliente_id: string
          created_at: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          detalhes: Json | null
          id: string
          operacao_id: string
          origem: string | null
          usuario_id: string | null
        }
        Insert: {
          acao: string
          cliente_id: string
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          detalhes?: Json | null
          id?: string
          operacao_id: string
          origem?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          cliente_id?: string
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          detalhes?: Json | null
          id?: string
          operacao_id?: string
          origem?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_evt_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_evt_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_evt_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_exclusoes_teste: {
        Row: {
          cliente_id: string
          contagens_por_tabela: Json
          data_exclusao: string
          id: string
          motivo: string
          operacao_id: string
          snapshot: Json
          usuario_executor: string | null
        }
        Insert: {
          cliente_id: string
          contagens_por_tabela: Json
          data_exclusao?: string
          id?: string
          motivo: string
          operacao_id: string
          snapshot: Json
          usuario_executor?: string | null
        }
        Update: {
          cliente_id?: string
          contagens_por_tabela?: Json
          data_exclusao?: string
          id?: string
          motivo?: string
          operacao_id?: string
          snapshot?: Json
          usuario_executor?: string | null
        }
        Relationships: []
      }
      zoo_operacao_liquidacoes: {
        Row: {
          cliente_id: string
          created_at: string
          created_by: string | null
          data: string
          descricao: string | null
          estornado: boolean
          estornado_em: string | null
          estornado_por: string | null
          estorno_motivo: string | null
          financeiro_lancamento_id: string | null
          forma: string
          id: string
          natureza: string
          observacao: string | null
          operacao_id: string
          origem: string
          permuta_descricao_bem: string | null
          permuta_documento_url: string | null
          permuta_tipo_bem: string | null
          permuta_valor_atribuido: number | null
          updated_at: string
          updated_by: string | null
          valor: number
        }
        Insert: {
          cliente_id: string
          created_at?: string
          created_by?: string | null
          data: string
          descricao?: string | null
          estornado?: boolean
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          financeiro_lancamento_id?: string | null
          forma: string
          id?: string
          natureza: string
          observacao?: string | null
          operacao_id: string
          origem?: string
          permuta_descricao_bem?: string | null
          permuta_documento_url?: string | null
          permuta_tipo_bem?: string | null
          permuta_valor_atribuido?: number | null
          updated_at?: string
          updated_by?: string | null
          valor: number
        }
        Update: {
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          data?: string
          descricao?: string | null
          estornado?: boolean
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          financeiro_lancamento_id?: string | null
          forma?: string
          id?: string
          natureza?: string
          observacao?: string | null
          operacao_id?: string
          origem?: string
          permuta_descricao_bem?: string | null
          permuta_documento_url?: string | null
          permuta_tipo_bem?: string | null
          permuta_valor_atribuido?: number | null
          updated_at?: string
          updated_by?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "zoo_oc_liq_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_oc_liq_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_oc_liq_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_oc_liq_titulo_fk"
            columns: ["financeiro_lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_oc_liq_titulo_fk"
            columns: ["financeiro_lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_lotes: {
        Row: {
          categoria_negociada: string | null
          cliente_id: string
          created_at: string
          created_by: string | null
          criterio_valor: string | null
          id: string
          observacao: string | null
          operacao_id: string
          ordem: number
          peso_medio_negociado_kg: number | null
          qtd_negociada: number | null
          updated_at: string
          updated_by: string | null
          valor_informado: number | null
        }
        Insert: {
          categoria_negociada?: string | null
          cliente_id: string
          created_at?: string
          created_by?: string | null
          criterio_valor?: string | null
          id?: string
          observacao?: string | null
          operacao_id: string
          ordem: number
          peso_medio_negociado_kg?: number | null
          qtd_negociada?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_informado?: number | null
        }
        Update: {
          categoria_negociada?: string | null
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          criterio_valor?: string | null
          id?: string
          observacao?: string | null
          operacao_id?: string
          ordem?: number
          peso_medio_negociado_kg?: number | null
          qtd_negociada?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_informado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_lotes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_lotes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_lotes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_movimentacoes: {
        Row: {
          cliente_id: string
          created_at: string
          created_by: string | null
          id: string
          movimentacao_id: string
          operacao_id: string
          operacao_lote_id: string
          origem: string
        }
        Insert: {
          cliente_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          movimentacao_id: string
          operacao_id: string
          operacao_lote_id: string
          origem?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          movimentacao_id?: string
          operacao_id?: string
          operacao_lote_id?: string
          origem?: string
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_mov_lote_fk"
            columns: ["operacao_lote_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_lotes_recebimento"
            referencedColumns: ["lote_id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_mov_lote_fk"
            columns: ["operacao_lote_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_lotes"
            referencedColumns: ["id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_mov_movimentacao_fk"
            columns: ["movimentacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "lancamentos"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_mov_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_mov_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_mov_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_parcelas_programacao: {
        Row: {
          cliente_id: string
          conta_bancaria_id: string | null
          created_at: string
          forma: string | null
          id: string
          programacao_id: string
          sequencia: number
          status: string
          updated_at: string
          valor: number
          vencimento: string | null
        }
        Insert: {
          cliente_id: string
          conta_bancaria_id?: string | null
          created_at?: string
          forma?: string | null
          id?: string
          programacao_id: string
          sequencia: number
          status?: string
          updated_at?: string
          valor: number
          vencimento?: string | null
        }
        Update: {
          cliente_id?: string
          conta_bancaria_id?: string | null
          created_at?: string
          forma?: string | null
          id?: string
          programacao_id?: string
          sequencia?: number
          status?: string
          updated_at?: string
          valor?: number
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_parcelas_programacao_prog_fk"
            columns: ["programacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_programacoes"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_partes: {
        Row: {
          cancelada: boolean
          cancelada_em: string | null
          cancelada_motivo: string | null
          cancelada_por: string | null
          centro_custo: string | null
          chave_idempotencia: string | null
          cliente_id: string
          componente: string
          created_at: string
          data_vencimento: string | null
          descricao: string | null
          documento_componente_id: string | null
          documento_id: string | null
          entrega_movimentacao_id: string | null
          favorecido_id: string | null
          financeiro_lancamento_id: string | null
          grupo_custo: string | null
          id: string
          incluso_no_total: boolean
          lote_id: string | null
          macro_custo: string | null
          natureza: string
          operacao_id: string
          origem: string
          plano_conta_id: string | null
          programacao_parcela_id: string | null
          quantidade_parcelas: number
          sem_movimentacao_caixa: boolean
          sequencia_parcela: number
          subcentro: string | null
          updated_at: string
          valor: number
        }
        Insert: {
          cancelada?: boolean
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          centro_custo?: string | null
          chave_idempotencia?: string | null
          cliente_id: string
          componente?: string
          created_at?: string
          data_vencimento?: string | null
          descricao?: string | null
          documento_componente_id?: string | null
          documento_id?: string | null
          entrega_movimentacao_id?: string | null
          favorecido_id?: string | null
          financeiro_lancamento_id?: string | null
          grupo_custo?: string | null
          id?: string
          incluso_no_total?: boolean
          lote_id?: string | null
          macro_custo?: string | null
          natureza: string
          operacao_id: string
          origem?: string
          plano_conta_id?: string | null
          programacao_parcela_id?: string | null
          quantidade_parcelas?: number
          sem_movimentacao_caixa?: boolean
          sequencia_parcela?: number
          subcentro?: string | null
          updated_at?: string
          valor: number
        }
        Update: {
          cancelada?: boolean
          cancelada_em?: string | null
          cancelada_motivo?: string | null
          cancelada_por?: string | null
          centro_custo?: string | null
          chave_idempotencia?: string | null
          cliente_id?: string
          componente?: string
          created_at?: string
          data_vencimento?: string | null
          descricao?: string | null
          documento_componente_id?: string | null
          documento_id?: string | null
          entrega_movimentacao_id?: string | null
          favorecido_id?: string | null
          financeiro_lancamento_id?: string | null
          grupo_custo?: string | null
          id?: string
          incluso_no_total?: boolean
          lote_id?: string | null
          macro_custo?: string | null
          natureza?: string
          operacao_id?: string
          origem?: string
          plano_conta_id?: string | null
          programacao_parcela_id?: string | null
          quantidade_parcelas?: number
          sem_movimentacao_caixa?: boolean
          sequencia_parcela?: number
          subcentro?: string | null
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_partes_componente_fk"
            columns: ["natureza", "componente"]
            isOneToOne: false
            referencedRelation: "zoo_componentes_financeiros"
            referencedColumns: ["natureza", "codigo"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_documento_fk"
            columns: ["documento_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_documentos"
            referencedColumns: ["documento_id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_documento_fk"
            columns: ["documento_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_documentos"
            referencedColumns: ["id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_entrega_movimentacao_id_fkey"
            columns: ["entrega_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_lote_fk"
            columns: ["lote_id", "operacao_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_lotes_recebimento"
            referencedColumns: ["lote_id", "operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_lote_fk"
            columns: ["lote_id", "operacao_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_lotes"
            referencedColumns: ["id", "operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_parcela_prog_fk"
            columns: ["programacao_parcela_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_parcelas_materializacao"
            referencedColumns: ["parcela_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_parcela_prog_fk"
            columns: ["programacao_parcela_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_parcelas_programacao"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_titulo_fk"
            columns: ["financeiro_lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_titulo_fk"
            columns: ["financeiro_lancamento_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoo_operacao_programacoes: {
        Row: {
          cliente_id: string
          compromisso_id: string
          condicoes: string | null
          created_at: string
          id: string
          status: string
          updated_at: string
        }
        Insert: {
          cliente_id: string
          compromisso_id: string
          condicoes?: string | null
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          compromisso_id?: string
          condicoes?: string | null
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_programacoes_compromisso_fk"
            columns: ["compromisso_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_compromissos_resumo"
            referencedColumns: ["compromisso_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_programacoes_compromisso_fk"
            columns: ["compromisso_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_compromissos"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoo_operacoes_comerciais: {
        Row: {
          acrescimos: number
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          categoria_negociada: string | null
          cenario: string
          cliente_id: string
          condicao_pagamento: string | null
          contraparte_id: string | null
          created_at: string
          created_by: string | null
          data_abate: string | null
          data_embarque: string | null
          data_operacao: string
          data_pagamento_prevista: string | null
          descontos: number
          entrega_encerrada: boolean
          entrega_encerrada_em: string | null
          entrega_encerrada_motivo: string | null
          entrega_encerrada_por: string | null
          erro_sincronizacao: string | null
          fazenda_id: string | null
          hash_financeiro_esperado: string | null
          id: string
          is_teste: boolean
          modalidade_comercial: string | null
          modelo_financeiro: string
          numero_documento: string | null
          observacoes: string | null
          peso_carcaca_fonte: string | null
          peso_carcaca_kg_total: number | null
          peso_medio_negociado_kg: number | null
          peso_negociado_soberano: string | null
          peso_total_negociado_kg: number | null
          preco_unitario: number | null
          qtd_negociada: number | null
          rascunho: boolean
          rendimento_carcaca: number | null
          responsavel: string | null
          responsavel_nome_snapshot: string | null
          sincronizado_em: string | null
          status_comercial: string
          status_financeiro: string
          tipo_operacao: string
          tipo_peso: string | null
          tipo_precificacao: string | null
          ultima_tentativa_em: string | null
          updated_at: string
          updated_by: string | null
          valor_acordado: number | null
          valor_bruto: number | null
          valor_estimado: number | null
          valor_total: number | null
          versao: number
        }
        Insert: {
          acrescimos?: number
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          categoria_negociada?: string | null
          cenario?: string
          cliente_id: string
          condicao_pagamento?: string | null
          contraparte_id?: string | null
          created_at?: string
          created_by?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_operacao: string
          data_pagamento_prevista?: string | null
          descontos?: number
          entrega_encerrada?: boolean
          entrega_encerrada_em?: string | null
          entrega_encerrada_motivo?: string | null
          entrega_encerrada_por?: string | null
          erro_sincronizacao?: string | null
          fazenda_id?: string | null
          hash_financeiro_esperado?: string | null
          id?: string
          is_teste?: boolean
          modalidade_comercial?: string | null
          modelo_financeiro?: string
          numero_documento?: string | null
          observacoes?: string | null
          peso_carcaca_fonte?: string | null
          peso_carcaca_kg_total?: number | null
          peso_medio_negociado_kg?: number | null
          peso_negociado_soberano?: string | null
          peso_total_negociado_kg?: number | null
          preco_unitario?: number | null
          qtd_negociada?: number | null
          rascunho?: boolean
          rendimento_carcaca?: number | null
          responsavel?: string | null
          responsavel_nome_snapshot?: string | null
          sincronizado_em?: string | null
          status_comercial?: string
          status_financeiro?: string
          tipo_operacao: string
          tipo_peso?: string | null
          tipo_precificacao?: string | null
          ultima_tentativa_em?: string | null
          updated_at?: string
          updated_by?: string | null
          valor_acordado?: number | null
          valor_bruto?: number | null
          valor_estimado?: number | null
          valor_total?: number | null
          versao?: number
        }
        Update: {
          acrescimos?: number
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          categoria_negociada?: string | null
          cenario?: string
          cliente_id?: string
          condicao_pagamento?: string | null
          contraparte_id?: string | null
          created_at?: string
          created_by?: string | null
          data_abate?: string | null
          data_embarque?: string | null
          data_operacao?: string
          data_pagamento_prevista?: string | null
          descontos?: number
          entrega_encerrada?: boolean
          entrega_encerrada_em?: string | null
          entrega_encerrada_motivo?: string | null
          entrega_encerrada_por?: string | null
          erro_sincronizacao?: string | null
          fazenda_id?: string | null
          hash_financeiro_esperado?: string | null
          id?: string
          is_teste?: boolean
          modalidade_comercial?: string | null
          modelo_financeiro?: string
          numero_documento?: string | null
          observacoes?: string | null
          peso_carcaca_fonte?: string | null
          peso_carcaca_kg_total?: number | null
          peso_medio_negociado_kg?: number | null
          peso_negociado_soberano?: string | null
          peso_total_negociado_kg?: number | null
          preco_unitario?: number | null
          qtd_negociada?: number | null
          rascunho?: boolean
          rendimento_carcaca?: number | null
          responsavel?: string | null
          responsavel_nome_snapshot?: string | null
          sincronizado_em?: string | null
          status_comercial?: string
          status_financeiro?: string
          tipo_operacao?: string
          tipo_peso?: string | null
          tipo_precificacao?: string | null
          ultima_tentativa_em?: string | null
          updated_at?: string
          updated_by?: string | null
          valor_acordado?: number | null
          valor_bruto?: number | null
          valor_estimado?: number | null
          valor_total?: number | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacoes_comerciais_contraparte_fk"
            columns: ["contraparte_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacoes_comerciais_fazenda_fk"
            columns: ["fazenda_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      zoot_cache_sujo: {
        Row: {
          ano: number
          fazenda_id: string
          marcado_em: string
        }
        Insert: {
          ano: number
          fazenda_id: string
          marcado_em?: string
        }
        Update: {
          ano?: number
          fazenda_id?: string
          marcado_em?: string
        }
        Relationships: []
      }
      zoot_importacoes: {
        Row: {
          cancelada_em: string | null
          cancelada_por: string | null
          cliente_id: string
          created_at: string
          fazenda_id: string
          hash_arquivo: string | null
          id: string
          linhas_erro: number | null
          linhas_validas: number | null
          nome_arquivo: string
          status: string
          total_erros: number
          total_linhas: number
          total_validas: number
          usuario_id: string | null
        }
        Insert: {
          cancelada_em?: string | null
          cancelada_por?: string | null
          cliente_id: string
          created_at?: string
          fazenda_id: string
          hash_arquivo?: string | null
          id?: string
          linhas_erro?: number | null
          linhas_validas?: number | null
          nome_arquivo: string
          status?: string
          total_erros?: number
          total_linhas?: number
          total_validas?: number
          usuario_id?: string | null
        }
        Update: {
          cancelada_em?: string | null
          cancelada_por?: string | null
          cliente_id?: string
          created_at?: string
          fazenda_id?: string
          hash_arquivo?: string | null
          id?: string
          linhas_erro?: number | null
          linhas_validas?: number | null
          nome_arquivo?: string
          status?: string
          total_erros?: number
          total_linhas?: number
          total_validas?: number
          usuario_id?: string | null
        }
        Relationships: []
      }
      zoot_importacoes_staging: {
        Row: {
          created_at: string
          dados_raw: Json
          erro: string | null
          id: string
          importacao_id: string
          linha_numero: number
          status: string
        }
        Insert: {
          created_at?: string
          dados_raw?: Json
          erro?: string | null
          id?: string
          importacao_id: string
          linha_numero: number
          status?: string
        }
        Update: {
          created_at?: string
          dados_raw?: Json
          erro?: string | null
          id?: string
          importacao_id?: string
          linha_numero?: number
          status?: string
        }
        Relationships: []
      }
      zoot_mensal_cache: {
        Row: {
          ano: number | null
          ano_mes: string | null
          cab_abate: number | null
          cab_compra: number | null
          cab_consumo: number | null
          cab_morte: number | null
          cab_nascimento: number | null
          cab_transf_entrada: number | null
          cab_transf_saida: number | null
          cab_venda: number | null
          cab_venda_pe: number | null
          categoria_codigo: string | null
          categoria_id: string | null
          categoria_nome: string | null
          cenario: string | null
          cliente_id: string | null
          dias_mes: number | null
          entradas_externas: number | null
          evol_cat_entrada: number | null
          evol_cat_saida: number | null
          fazenda_id: string | null
          fonte_oficial_mes: string | null
          gmd: number | null
          mes: number | null
          ordem_exibicao: number | null
          peso_abate: number | null
          peso_carcaca_abate: number | null
          peso_compra: number | null
          peso_consumo: number | null
          peso_entradas_externas: number | null
          peso_evol_cat_entrada: number | null
          peso_evol_cat_saida: number | null
          peso_medio_final: number | null
          peso_medio_inicial: number | null
          peso_morte: number | null
          peso_nascimento: number | null
          peso_saidas_externas: number | null
          peso_total_final: number | null
          peso_total_inicial: number | null
          peso_transf_entrada: number | null
          peso_transf_saida: number | null
          peso_venda: number | null
          peso_venda_pe: number | null
          producao_biologica: number | null
          saidas_externas: number | null
          saldo_final: number | null
          saldo_inicial: number | null
          saldo_p1: number | null
          saldo_sistema: number | null
          updated_at: string
        }
        Insert: {
          ano?: number | null
          ano_mes?: string | null
          cab_abate?: number | null
          cab_compra?: number | null
          cab_consumo?: number | null
          cab_morte?: number | null
          cab_nascimento?: number | null
          cab_transf_entrada?: number | null
          cab_transf_saida?: number | null
          cab_venda?: number | null
          cab_venda_pe?: number | null
          categoria_codigo?: string | null
          categoria_id?: string | null
          categoria_nome?: string | null
          cenario?: string | null
          cliente_id?: string | null
          dias_mes?: number | null
          entradas_externas?: number | null
          evol_cat_entrada?: number | null
          evol_cat_saida?: number | null
          fazenda_id?: string | null
          fonte_oficial_mes?: string | null
          gmd?: number | null
          mes?: number | null
          ordem_exibicao?: number | null
          peso_abate?: number | null
          peso_carcaca_abate?: number | null
          peso_compra?: number | null
          peso_consumo?: number | null
          peso_entradas_externas?: number | null
          peso_evol_cat_entrada?: number | null
          peso_evol_cat_saida?: number | null
          peso_medio_final?: number | null
          peso_medio_inicial?: number | null
          peso_morte?: number | null
          peso_nascimento?: number | null
          peso_saidas_externas?: number | null
          peso_total_final?: number | null
          peso_total_inicial?: number | null
          peso_transf_entrada?: number | null
          peso_transf_saida?: number | null
          peso_venda?: number | null
          peso_venda_pe?: number | null
          producao_biologica?: number | null
          saidas_externas?: number | null
          saldo_final?: number | null
          saldo_inicial?: number | null
          saldo_p1?: number | null
          saldo_sistema?: number | null
          updated_at?: string
        }
        Update: {
          ano?: number | null
          ano_mes?: string | null
          cab_abate?: number | null
          cab_compra?: number | null
          cab_consumo?: number | null
          cab_morte?: number | null
          cab_nascimento?: number | null
          cab_transf_entrada?: number | null
          cab_transf_saida?: number | null
          cab_venda?: number | null
          cab_venda_pe?: number | null
          categoria_codigo?: string | null
          categoria_id?: string | null
          categoria_nome?: string | null
          cenario?: string | null
          cliente_id?: string | null
          dias_mes?: number | null
          entradas_externas?: number | null
          evol_cat_entrada?: number | null
          evol_cat_saida?: number | null
          fazenda_id?: string | null
          fonte_oficial_mes?: string | null
          gmd?: number | null
          mes?: number | null
          ordem_exibicao?: number | null
          peso_abate?: number | null
          peso_carcaca_abate?: number | null
          peso_compra?: number | null
          peso_consumo?: number | null
          peso_entradas_externas?: number | null
          peso_evol_cat_entrada?: number | null
          peso_evol_cat_saida?: number | null
          peso_medio_final?: number | null
          peso_medio_inicial?: number | null
          peso_morte?: number | null
          peso_nascimento?: number | null
          peso_saidas_externas?: number | null
          peso_total_final?: number | null
          peso_total_inicial?: number | null
          peso_transf_entrada?: number | null
          peso_transf_saida?: number | null
          peso_venda?: number | null
          peso_venda_pe?: number | null
          producao_biologica?: number | null
          saidas_externas?: number | null
          saldo_final?: number | null
          saldo_inicial?: number | null
          saldo_p1?: number | null
          saldo_sistema?: number | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_extrato_conciliacao: {
        Row: {
          cancelado_em: string | null
          cliente_id: string | null
          conta_bancaria_id: string | null
          data_movimento: string | null
          descricao: string | null
          documento: string | null
          extrato_id: string | null
          ignorado_em: string | null
          situacao: string | null
          valor: number | null
          valor_aberto: number | null
          valor_conciliado: number | null
        }
        Relationships: [
          {
            foreignKeyName: "extrato_bancario_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extrato_bancario_v2_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_classificacao_sessoes: {
        Row: {
          arquivo: string | null
          cliente_id: string | null
          concluida_em: string | null
          criado_em: string | null
          criado_por: string | null
          linhas_esperadas: number | null
          linhas_recebidas: number | null
          sessao_id: string | null
          status: string | null
          status_gravado: string | null
          ultima_linha_em: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classificacao_sessoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_classificacao_staging_preview: {
        Row: {
          aplicado: boolean | null
          aplicado_em: string | null
          aplicado_por: string | null
          casamento_meta: Json | null
          cliente_id: string | null
          conflito_subcentro: boolean | null
          conta_filtro_id: string | null
          conta_filtro_nome: string | null
          created_at: string | null
          erro_apply: string | null
          excel_conta_destino: string | null
          excel_conta_origem: string | null
          excel_data: string | null
          excel_data_pagamento: string | null
          excel_data_vencimento: string | null
          excel_documento: string | null
          excel_fazenda_codigo: string | null
          excel_forma_pagamento: string | null
          excel_fornecedor: string | null
          excel_linha_origem: number | null
          excel_observacao: string | null
          excel_produto: string | null
          excel_safra: string | null
          excel_status: string | null
          excel_subcentro: string | null
          excel_tipo_documento: string | null
          excel_tipo_operacao: string | null
          excel_valor: number | null
          lanc_cancelado: boolean | null
          lanc_centro_atual: string | null
          lanc_conta_bancaria_id: string | null
          lanc_conta_bancaria_nome: string | null
          lanc_conta_destino_id: string | null
          lanc_conta_destino_nome: string | null
          lanc_cultura: string | null
          lanc_data_competencia: string | null
          lanc_data_pagamento: string | null
          lanc_data_vencimento: string | null
          lanc_descricao: string | null
          lanc_fase: string | null
          lanc_favorecido_id_atual: string | null
          lanc_favorecido_nome_atual: string | null
          lanc_fazenda_id: string | null
          lanc_fazenda_nome: string | null
          lanc_forma_pagamento: string | null
          lanc_grupo_atual: string | null
          lanc_id: string | null
          lanc_macro_atual: string | null
          lanc_numero_documento: string | null
          lanc_observacao: string | null
          lanc_origem_lancamento: string | null
          lanc_plano_conta_id_atual: string | null
          lanc_safra_codigo: string | null
          lanc_safra_id: string | null
          lanc_sinal: string | null
          lanc_status: string | null
          lanc_subcentro_atual: string | null
          lanc_tipo_documento: string | null
          lanc_tipo_operacao: string | null
          lanc_valor: number | null
          linha_livre: boolean | null
          lote_aplicavel: boolean | null
          match_lancamento_ids: string[] | null
          match_status: string | null
          motor_version: number | null
          planilha_cultura: string | null
          planilha_favorecido_id: string | null
          planilha_favorecido_nome: string | null
          planilha_fazenda_id: string | null
          planilha_fazenda_nome: string | null
          planilha_forma_pagamento: string | null
          planilha_safra_id: string | null
          planilha_subcentro: string | null
          planilha_tipo_documento: string | null
          proposto_alias_id: string | null
          proposto_categoria: string | null
          proposto_conta_bancaria_id: string | null
          proposto_conta_destino_id: string | null
          proposto_cultura: string | null
          proposto_data_competencia: string | null
          proposto_data_pagamento: string | null
          proposto_data_vencimento: string | null
          proposto_editado_em: string | null
          proposto_fase: string | null
          proposto_favorecido_id: string | null
          proposto_favorecido_nome: string | null
          proposto_fazenda_id: string | null
          proposto_fazenda_nome: string | null
          proposto_forma_pagamento: string | null
          proposto_macro: string | null
          proposto_numero_documento: string | null
          proposto_observacao: string | null
          proposto_origem_resolucao: string | null
          proposto_produto: string | null
          proposto_regra_id: string | null
          proposto_safra: string | null
          proposto_safra_codigo: string | null
          proposto_safra_id: string | null
          proposto_subcentro: string | null
          proposto_subcentro_existe_no_plano: boolean | null
          proposto_tier: string | null
          proposto_tipo_documento: string | null
          proposto_tipo_operacao: string | null
          revisado_em: string | null
          revisado_por: string | null
          safra_da_competencia_id: string | null
          safra_fora_do_periodo: boolean | null
          sessao_id: string | null
          split_desfeito: boolean | null
          split_id: string | null
          staging_id: string | null
          tem_estado_anterior: boolean | null
          updated_at: string | null
          will_change_anything: boolean | null
          will_create_subcentro_orfao: boolean | null
          will_set_favorecido: boolean | null
          will_set_fazenda: boolean | null
          will_set_subcentro: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_classificacao_staging_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_fazenda_id_fkey"
            columns: ["lanc_fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_safra_id_fkey"
            columns: ["lanc_safra_id"]
            isOneToOne: false
            referencedRelation: "financeiro_safras"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_financeiro_auditoria_competencia_caixa: {
        Row: {
          centro_custo: string | null
          cliente_id: string | null
          fazenda_id: string | null
          macro_custo: string | null
          mes_caixa: string | null
          mes_competencia: string | null
          qtd_divergente: number | null
          qtd_lancamentos: number | null
          subcentro: string | null
          tipo_operacao: string | null
          valor_total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_financeiro_dashboard_mensal: {
        Row: {
          amortizacoes: number | null
          ano_mes: string | null
          aportes: number | null
          captacao_financeira: number | null
          cliente_id: string | null
          deducao_receitas: number | null
          desembolso_produtivo_agri: number | null
          desembolso_produtivo_pec: number | null
          dividendos: number | null
          fazenda_id: string | null
          outras_receitas: number | null
          receitas_agricultura: number | null
          receitas_pecuaria: number | null
          reposicao_bovinos: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_financeiro_desembolso_centro: {
        Row: {
          ano_mes: string | null
          centro_custo: string | null
          cliente_id: string | null
          fazenda_id: string | null
          macro_custo: string | null
          percentual: number | null
          qtd_lancamentos: number | null
          subcentro: string | null
          valor_total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_financeiro_fluxo_caixa_mensal: {
        Row: {
          ano_mes: string | null
          cliente_id: string | null
          fazenda_id: string | null
          saldo_mes: number | null
          total_entradas: number | null
          total_saidas: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_financeiro_lancamentos_v2_doc: {
        Row: {
          ano_mes: string | null
          cancelado: boolean | null
          cenario: string | null
          centro_custo: string | null
          cliente_id: string | null
          compoe_dre: boolean | null
          conciliado_em: string | null
          conta_bancaria_id: string | null
          conta_destino_id: string | null
          created_at: string | null
          dados_pagamento: Json | null
          data_competencia: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          descricao: string | null
          documento: string | null
          documento_formatado: string | null
          editado_manual: boolean | null
          escopo_negocio: string | null
          favorecido_id: string | null
          fazenda_id: string | null
          financiamento_id: string | null
          forma_pagamento: string | null
          grupo_custo: string | null
          historico: string | null
          id: string | null
          lote_importacao_id: string | null
          macro_custo: string | null
          mes_competencia: number | null
          mes_financeira: number | null
          mes_pagamento: number | null
          mes_vencimento: number | null
          movimentacao_rebanho_id: string | null
          numero_documento: string | null
          observacao: string | null
          origem_lancamento: string | null
          origem_tipo: string | null
          safra_id: string | null
          sem_movimentacao_caixa: boolean | null
          sinal: string | null
          status_transacao: string | null
          subcentro: string | null
          tipo_documento: string | null
          tipo_operacao: string | null
          updated_at: string | null
          valor: number | null
        }
        Insert: {
          ano_mes?: string | null
          cancelado?: boolean | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          compoe_dre?: boolean | null
          conciliado_em?: string | null
          conta_bancaria_id?: string | null
          conta_destino_id?: string | null
          created_at?: string | null
          dados_pagamento?: Json | null
          data_competencia?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          documento?: string | null
          documento_formatado?: never
          editado_manual?: boolean | null
          escopo_negocio?: string | null
          favorecido_id?: string | null
          fazenda_id?: string | null
          financiamento_id?: string | null
          forma_pagamento?: string | null
          grupo_custo?: string | null
          historico?: string | null
          id?: string | null
          lote_importacao_id?: string | null
          macro_custo?: string | null
          mes_competencia?: never
          mes_financeira?: never
          mes_pagamento?: never
          mes_vencimento?: never
          movimentacao_rebanho_id?: string | null
          numero_documento?: string | null
          observacao?: string | null
          origem_lancamento?: string | null
          origem_tipo?: string | null
          safra_id?: string | null
          sem_movimentacao_caixa?: boolean | null
          sinal?: string | null
          status_transacao?: string | null
          subcentro?: string | null
          tipo_documento?: string | null
          tipo_operacao?: string | null
          updated_at?: string | null
          valor?: number | null
        }
        Update: {
          ano_mes?: string | null
          cancelado?: boolean | null
          cenario?: string | null
          centro_custo?: string | null
          cliente_id?: string | null
          compoe_dre?: boolean | null
          conciliado_em?: string | null
          conta_bancaria_id?: string | null
          conta_destino_id?: string | null
          created_at?: string | null
          dados_pagamento?: Json | null
          data_competencia?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          documento?: string | null
          documento_formatado?: never
          editado_manual?: boolean | null
          escopo_negocio?: string | null
          favorecido_id?: string | null
          fazenda_id?: string | null
          financiamento_id?: string | null
          forma_pagamento?: string | null
          grupo_custo?: string | null
          historico?: string | null
          id?: string | null
          lote_importacao_id?: string | null
          macro_custo?: string | null
          mes_competencia?: never
          mes_financeira?: never
          mes_pagamento?: never
          mes_vencimento?: never
          movimentacao_rebanho_id?: string | null
          numero_documento?: string | null
          observacao?: string | null
          origem_lancamento?: string | null
          origem_tipo?: string | null
          safra_id?: string | null
          sem_movimentacao_caixa?: boolean | null
          sinal?: string | null
          status_transacao?: string | null
          subcentro?: string | null
          tipo_documento?: string | null
          tipo_operacao?: string | null
          updated_at?: string | null
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_v2_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_fazenda_id_fkey"
            columns: ["fazenda_id"]
            isOneToOne: false
            referencedRelation: "fazendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_financiamento_id_fkey"
            columns: ["financiamento_id"]
            isOneToOne: false
            referencedRelation: "financiamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_v2_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "financeiro_safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_flv2_favorecido_tenant"
            columns: ["favorecido_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "fk_flv2_lote_importacao"
            columns: ["lote_importacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_importacoes_v2"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_lancamento_documentos: {
        Row: {
          cancelado: boolean | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          chave_acesso: string | null
          cliente_id: string | null
          data_emissao: string | null
          documento_id: string | null
          emitente_documento: string | null
          emitente_id: string | null
          emitente_nome: string | null
          especie: string | null
          lancamento_id: string | null
          ligado_a_qtd: number | null
          nome: string | null
          numero: string | null
          observacao: string | null
          operacao_id: string | null
          origem: string | null
          serie: string | null
          tamanho_bytes: number | null
          tipo: string | null
          uploaded_em: string | null
          uploaded_por: string | null
          url: string | null
          valor_documento: number | null
          versao: number | null
        }
        Relationships: []
      }
      vw_oc_compromissos_resumo: {
        Row: {
          cliente_id: string | null
          componente: string | null
          compromisso_id: string | null
          descricao: string | null
          favorecido_id: string | null
          lote_id: string | null
          natureza: string | null
          operacao_id: string | null
          plano_conta_id: string | null
          programacao_ativa_id: string | null
          saldo_a_materializar: number | null
          saldo_a_programar: number | null
          saldo_financeiro: number | null
          status: string | null
          tem_divergencia: boolean | null
          tem_programacao_ativa: boolean | null
          total_liquidado: number | null
          total_liquidado_monetario: number | null
          total_liquidado_nao_monetario: number | null
          total_materializado: number | null
          total_programado: number | null
          valor_compromisso: number | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_compromissos_componente_fk"
            columns: ["natureza", "componente"]
            isOneToOne: false
            referencedRelation: "zoo_componentes_financeiros"
            referencedColumns: ["natureza", "codigo"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_lote_fk"
            columns: ["lote_id", "operacao_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_lotes_recebimento"
            referencedColumns: ["lote_id", "operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_lote_fk"
            columns: ["lote_id", "operacao_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_lotes"
            referencedColumns: ["id", "operacao_id"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_compromissos_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      vw_oc_documentos: {
        Row: {
          cab: number | null
          cancelado: boolean | null
          chave_acesso: string | null
          cliente_id: string | null
          dados: Json | null
          data_abate: string | null
          data_emissao: string | null
          documento_id: string | null
          documento_origem_id: string | null
          emitente_documento: string | null
          emitente_id: string | null
          emitente_nome: string | null
          especie: string | null
          liquido_proprio: number | null
          numero: string | null
          observacao: string | null
          operacao_id: string | null
          peso_kg: number | null
          qtd_componentes: number | null
          qtd_lotes: number | null
          serie: string | null
          situacao: string | null
          soma_no_valor: boolean | null
          total_acrescimos: number | null
          total_descontos_comerciais: number | null
          total_despesas_desembolso: number | null
          total_retencoes_sem_caixa: number | null
          url: string | null
          valor_liquido: number | null
          vencimento: string | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_doc_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_doc_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_doc_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_doc_origem_fk"
            columns: ["documento_origem_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_documentos"
            referencedColumns: ["documento_id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_doc_origem_fk"
            columns: ["documento_origem_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_documentos"
            referencedColumns: ["id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_documentos_emitente_id_fkey"
            columns: ["emitente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_oc_lotes_recebimento: {
        Row: {
          categoria_negociada: string | null
          cliente_id: string | null
          diferenca: number | null
          estado_recebimento: string | null
          lote_id: string | null
          operacao_id: string | null
          ordem: number | null
          peso_medio_negociado_kg: number | null
          qtd_negociada: number | null
          qtd_recebida: number | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_lotes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_lotes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_lotes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      vw_oc_obrigacoes: {
        Row: {
          cancelada: boolean | null
          cliente_id: string | null
          componente: string | null
          data_vencimento: string | null
          documento_id: string | null
          estado: string | null
          favorecido_id: string | null
          natureza: string | null
          obrigacao_id: string | null
          operacao_id: string | null
          origem: string | null
          quantidade_parcelas: number | null
          saldo_aberto: number | null
          sem_movimentacao_caixa: boolean | null
          sequencia_parcela: number | null
          titulo_id: string | null
          total_liquidado: number | null
          total_liquidado_monetario: number | null
          total_liquidado_nao_monetario: number | null
          valor_nominal: number | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_partes_componente_fk"
            columns: ["natureza", "componente"]
            isOneToOne: false
            referencedRelation: "zoo_componentes_financeiros"
            referencedColumns: ["natureza", "codigo"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_documento_fk"
            columns: ["documento_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_documentos"
            referencedColumns: ["documento_id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_documento_fk"
            columns: ["documento_id", "operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacao_documentos"
            referencedColumns: ["id", "operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_titulo_fk"
            columns: ["titulo_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_titulo_fk"
            columns: ["titulo_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      vw_oc_operacao_compromissos_resumo: {
        Row: {
          cliente_id: string | null
          entrada_liquidado: number | null
          entrada_materializado: number | null
          entrada_obrigacao: number | null
          entrada_programado: number | null
          modo: string | null
          n_compromissos: number | null
          obrigacao_total: number | null
          operacao_id: string | null
          saida_liquidado: number | null
          saida_materializado: number | null
          saida_obrigacao: number | null
          saida_programado: number | null
          saldo_financeiro: number | null
          tem_compromissos: boolean | null
          tem_divergencia: boolean | null
          tem_partes_legadas: boolean | null
          total_liquidado: number | null
          total_materializado: number | null
          total_programado: number | null
        }
        Relationships: []
      }
      vw_oc_operacao_liquidacao: {
        Row: {
          base: number | null
          base_origem: string | null
          cliente_id: string | null
          despesas_liquidado: number | null
          despesas_obrigacao: number | null
          despesas_pendentes: number | null
          estado_liquidacao: string | null
          operacao_id: string | null
          saldo_operacao: number | null
          total_liquidado_monetario: number | null
          total_liquidado_nao_monetario: number | null
          total_liquidado_valido: number | null
          valor_total: number | null
        }
        Relationships: []
      }
      vw_oc_parcelas_materializacao: {
        Row: {
          cliente_id: string | null
          compromisso_id: string | null
          compromisso_status: string | null
          conta_bancaria_id: string | null
          forma: string | null
          materializada: boolean | null
          operacao_id: string | null
          parcela_id: string | null
          parte_id: string | null
          programacao_id: string | null
          programacao_status: string | null
          saldo_titulo: number | null
          sequencia: number | null
          status: string | null
          tem_divergencia: boolean | null
          titulo_id: string | null
          titulo_status_transacao: string | null
          titulo_valor: number | null
          total_liquidado_titulo: number | null
          valor: number | null
          vencimento: string | null
          vinculo_integro: boolean | null
        }
        Relationships: []
      }
      vw_oc_titulos_liquidacao: {
        Row: {
          cliente_id: string | null
          estado: string | null
          operacao_id: string | null
          saldo_titulo: number | null
          titulo_cancelado: boolean | null
          titulo_id: string | null
          total_liquidado_monetario: number | null
          total_liquidado_nao_monetario: number | null
          total_liquidado_valido: number | null
          valor_titulo: number | null
        }
        Relationships: [
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_compromissos_resumo"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_oc_operacao_liquidacao"
            referencedColumns: ["operacao_id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_operacao_fk"
            columns: ["operacao_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "zoo_operacoes_comerciais"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_titulo_fk"
            columns: ["titulo_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos_v2"
            referencedColumns: ["id", "cliente_id"]
          },
          {
            foreignKeyName: "zoo_operacao_partes_titulo_fk"
            columns: ["titulo_id", "cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_financeiro_lancamentos_v2_doc"
            referencedColumns: ["id", "cliente_id"]
          },
        ]
      }
      vw_valor_rebanho_realizado_global_mensal: {
        Row: {
          ano_mes: string | null
          arrobas_total: number | null
          cabecas: number | null
          cliente_id: string | null
          peso_medio_kg: number | null
          preco_arroba_medio: number | null
          qtd_fazendas: number | null
          valor_cabeca_medio: number | null
          valor_total: number | null
        }
        Relationships: []
      }
      vw_zoot_categoria_mensal: {
        Row: {
          ano: number | null
          ano_mes: string | null
          categoria_codigo: string | null
          categoria_id: string | null
          categoria_nome: string | null
          cenario: string | null
          cliente_id: string | null
          dias_mes: number | null
          entradas_externas: number | null
          evol_cat_entrada: number | null
          evol_cat_saida: number | null
          fazenda_id: string | null
          fonte_oficial_mes: string | null
          gmd: number | null
          mes: number | null
          ordem_exibicao: number | null
          peso_entradas_externas: number | null
          peso_evol_cat_entrada: number | null
          peso_evol_cat_saida: number | null
          peso_medio_final: number | null
          peso_medio_inicial: number | null
          peso_saidas_externas: number | null
          peso_total_final: number | null
          peso_total_inicial: number | null
          producao_biologica: number | null
          saidas_externas: number | null
          saldo_final: number | null
          saldo_inicial: number | null
        }
        Relationships: []
      }
      vw_zoot_fazenda_mensal: {
        Row: {
          ano: number | null
          ano_mes: string | null
          area_produtiva_ha: number | null
          cabecas_final: number | null
          cabecas_inicio: number | null
          cenario: string | null
          cliente_id: string | null
          dias_mes: number | null
          entradas: number | null
          fazenda_id: string | null
          fonte_oficial_mes: string | null
          gmd_kg_cab_dia: number | null
          gmd_numerador_kg: number | null
          lotacao_ua_ha: number | null
          mes: number | null
          mes_key: string | null
          peso_entradas_kg: number | null
          peso_inicio_kg: number | null
          peso_medio_final_kg: number | null
          peso_saidas_kg: number | null
          peso_total_final_kg: number | null
          saidas: number | null
          ua_media: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      _agri_carga_inserir_papel: {
        Args: {
          p_cliente: string
          p_colheita: string
          p_compoe_dre: boolean
          p_conta: string
          p_data: string
          p_descricao: string
          p_entrada: boolean
          p_favorecido: string
          p_fazenda: string
          p_nf: string
          p_papel: string
          p_plano: string
          p_safra: string
          p_uid: string
          p_valor: number
        }
        Returns: string
      }
      _agri_carga_papel_na_nf: {
        Args: {
          p_cliente: string
          p_excluir_colheita: string
          p_nf: string
          p_papel: string
          p_safra: string
        }
        Returns: boolean
      }
      _fin_lancamento_casado_com_extrato: {
        Args: { p_lancamento_id: string }
        Returns: boolean
      }
      _fn_avisos_sem_classificacao: {
        Args: {
          p_entradas: number
          p_qtde: number
          p_saidas: number
          p_sem_fornecedor: number
        }
        Returns: Json
      }
      _fn_baixa_encerrar_em_aberto: {
        Args: { p_fin: string; p_motivo: string }
        Returns: Json
      }
      _fn_can_close_valor_rebanho: {
        Args: { _ano_mes: string; _fazenda_id: string }
        Returns: Json
      }
      _fn_classificacao_alinhar_ao_lancamento: {
        Args: { p_lancamento_id: string; p_prop: Json }
        Returns: Json
      }
      _fn_classificacao_cultura_da_planilha: {
        Args: { p_safra_id: string; p_texto: string }
        Returns: string
      }
      _fn_classificacao_forma_pagamento: {
        Args: { p_texto: string }
        Returns: string
      }
      _fn_classificacao_linha_livre: {
        Args: {
          s: Database["public"]["Tables"]["financeiro_classificacao_staging"]["Row"]
        }
        Returns: boolean
      }
      _fn_classificacao_par_herdado_valido: {
        Args: {
          p_conta_linha: string
          p_data_pagamento: string
          p_lancamento_id: string
          p_mes_ate?: string
          p_mes_de?: string
        }
        Returns: boolean
      }
      _fn_classificacao_precedencia_cru:
        | { Args: { p_sessao_id: string }; Returns: number }
        | {
            Args: { p_sessao_id: string; p_staging_ids: string[] }
            Returns: number
          }
      _fn_classificacao_resolver_fazenda: {
        Args: { p_cliente_id: string; p_texto: string }
        Returns: string
      }
      _fn_classificacao_resolver_fazenda_det: {
        Args: { p_cliente_id: string; p_texto: string }
        Returns: {
          id: string
          origem: string
        }[]
      }
      _fn_classificacao_resolver_fornecedor: {
        Args: { p_cliente_id: string; p_texto: string }
        Returns: string
      }
      _fn_classificacao_resolver_fornecedor_det: {
        Args: { p_cliente_id: string; p_texto: string }
        Returns: {
          id: string
          origem: string
        }[]
      }
      _fn_classificacao_resolver_safra: {
        Args: { p_cliente_id: string; p_texto: string }
        Returns: string
      }
      _fn_classificacao_resolver_safra_det: {
        Args: { p_cliente_id: string; p_texto: string }
        Returns: {
          id: string
          origem: string
        }[]
      }
      _fn_classificacao_tipo_documento: {
        Args: { p_texto: string }
        Returns: string
      }
      _fn_conciliacao_dias_conta: {
        Args: {
          p_ate: string
          p_cliente: string
          p_conta: string
          p_de: string
          p_detalhe?: boolean
          p_posicao?: string
          p_saldo_inicial?: number
        }
        Returns: Json
      }
      _fn_conciliacao_resumo: {
        Args: {
          p_ano_mes: string
          p_cliente_id: string
          p_conta_ids: string[]
          p_detalhe: boolean
          p_sem_conta: boolean
        }
        Returns: {
          avisos: Json
          banco: Json
          consolida_em_conta_id: string
          conta_id: string
          conta_nome: string
          dias: Json
          dias_com_diferenca: Json
          diferenca: number
          diferenca_entradas: number
          diferenca_saidas: number
          entradas: number
          entradas_terceiros: number
          entradas_transferencias: number
          extratos_sem_par: Json
          internas: Json
          lancamentos_sem_par: Json
          legado: Json
          linhas_sistema: Json
          motivos: Json
          nivel: string
          par_conta_id: string
          par_status: string
          posicao: Json
          proprio: Json
          retido_em_depositos: Json
          saidas: number
          saidas_terceiros: number
          saidas_transferencias: number
          saldo_extrato: number
          saldo_extrato_data: string
          saldo_inicial: number
          saldo_inicial_origem: string
          saldo_sistema: number
          sem_conta: Json
          status: string
          tem_extrato: boolean
          tipo_conta: string
        }[]
      }
      _fn_conciliacao_sem_classificacao_mes: {
        Args: { p_ate: string; p_cliente_id: string; p_de: string }
        Returns: Json
      }
      _fn_conta_do_lancamento: {
        Args: {
          p_conta_bancaria_id: string
          p_conta_destino_id: string
          p_tipo_operacao: string
        }
        Returns: string
      }
      _fn_contrato_credito_vigente: {
        Args: { p_fin: string }
        Returns: {
          baixa_em: string | null
          baixa_motivo: string | null
          baixa_por: string | null
          carencia_ate: string | null
          cliente_id: string
          conta_bancaria_id: string | null
          contrato_sucessor_id: string | null
          created_at: string | null
          created_by: string | null
          credor_id: string | null
          data_contrato: string | null
          data_inicio: string | null
          data_primeira_parcela: string | null
          descricao: string | null
          fazenda_id: string | null
          finalidade: string | null
          garantias: string | null
          gerar_lancamento_captacao: boolean | null
          id: string
          lancamento_captacao_id: string | null
          linha_credito_id: string | null
          natureza: string
          numero_contrato: string | null
          observacao: string | null
          periodicidade: string | null
          plano_conta_captacao_id: string | null
          plano_conta_parcela_id: string | null
          plano_juros_id: string | null
          plano_principal_id: string | null
          sistema_amortizacao: string | null
          status: string | null
          taxa_juros: number | null
          taxa_juros_mensal: number | null
          tipo_financiamento: string | null
          tipo_taxa: string | null
          total_parcelas: number | null
          updated_at: string | null
          valor_entrada: number | null
          valor_total: number | null
          vencimento_final: string | null
        }
        SetofOptions: {
          from: "*"
          to: "financiamentos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _fn_contrato_do_usuario: {
        Args: { p_financiamento_id: string }
        Returns: {
          baixa_em: string | null
          baixa_motivo: string | null
          baixa_por: string | null
          carencia_ate: string | null
          cliente_id: string
          conta_bancaria_id: string | null
          contrato_sucessor_id: string | null
          created_at: string | null
          created_by: string | null
          credor_id: string | null
          data_contrato: string | null
          data_inicio: string | null
          data_primeira_parcela: string | null
          descricao: string | null
          fazenda_id: string | null
          finalidade: string | null
          garantias: string | null
          gerar_lancamento_captacao: boolean | null
          id: string
          lancamento_captacao_id: string | null
          linha_credito_id: string | null
          natureza: string
          numero_contrato: string | null
          observacao: string | null
          periodicidade: string | null
          plano_conta_captacao_id: string | null
          plano_conta_parcela_id: string | null
          plano_juros_id: string | null
          plano_principal_id: string | null
          sistema_amortizacao: string | null
          status: string | null
          taxa_juros: number | null
          taxa_juros_mensal: number | null
          tipo_financiamento: string | null
          tipo_taxa: string | null
          total_parcelas: number | null
          updated_at: string | null
          valor_entrada: number | null
          valor_total: number | null
          vencimento_final: string | null
        }
        SetofOptions: {
          from: "*"
          to: "financiamentos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _fn_credor_na_descricao: {
        Args: { p_credor: string; p_descricao: string }
        Returns: boolean
      }
      _fn_culturas_lancamento: { Args: never; Returns: string[] }
      _fn_dividendo_conta_atual: {
        Args: { p_cliente: string; p_sub: string }
        Returns: string
      }
      _fn_dividendo_executar: {
        Args: { p_a: Json; p_op: string }
        Returns: Json
      }
      _fn_dividendo_foto: { Args: { p_id: string }; Returns: Json }
      _fn_dividendo_garantir_conta: {
        Args: { p_cliente: string; p_sub: string }
        Returns: string
      }
      _fn_dividendo_recusar: {
        Args: { p_antes?: Json; p_frase: string; p_motivo: string }
        Returns: undefined
      }
      _fn_dividendo_rodar: {
        Args: { p_a: Json; p_cliente: string; p_op: string; p_simular: boolean }
        Returns: Json
      }
      _fn_dividendo_subcentro: { Args: { p_nome: string }; Returns: string }
      _fn_encargo_papel_sugerido: {
        Args: { p_descricao: string }
        Returns: string
      }
      _fn_exigir_tenant: { Args: { p_cliente: string }; Returns: undefined }
      _fn_exigir_tenant_das_linhas: {
        Args: { p_clientes: string[] }
        Returns: undefined
      }
      _fn_fechamento_p2_travado: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: boolean
      }
      _fn_financiamento_baixa_desfazer_exec: {
        Args: { p_baixa_id: string; p_motivo: string }
        Returns: Json
      }
      _fn_financiamento_baixa_exec: {
        Args: { p_dados: Json; p_financiamento_id: string; p_tipo: string }
        Returns: Json
      }
      _fn_financiamento_criar_exec: { Args: { p: Json }; Returns: Json }
      _fn_financiamento_descricao_lancamento: {
        Args: {
          p_descricao: string
          p_grupo_cota?: string
          p_i: number
          p_n: number
          p_natureza: string
          p_numero: string
          p_tipo: string
        }
        Returns: string
      }
      _fn_financiamento_juntar_desfazer_exec: {
        Args: { p_juncao: string }
        Returns: Json
      }
      _fn_financiamento_juntar_exec: {
        Args: { p_absorver: string; p_manter: string }
        Returns: Json
      }
      _fn_financiamento_parcela_desvincular_exec: {
        Args: { p_motivo: string; p_vinculo_id: string }
        Returns: Json
      }
      _fn_financiamento_parcela_vincular_exec: {
        Args: {
          p_atualizar_valor?: boolean
          p_lancamento_id: string
          p_mover: boolean
          p_papel: string
          p_parcela_id: string
        }
        Returns: Json
      }
      _fn_financiamento_parcelas_desfazer_exec: {
        Args: { p_motivo: string; p_operacao_id: string }
        Returns: Json
      }
      _fn_financiamento_parcelas_editar_exec: {
        Args: { p_id: string; p_mudancas: Json }
        Returns: Json
      }
      _fn_financiamento_parcelas_regerar_exec: {
        Args: { p_id: string; p_modo: string }
        Returns: Json
      }
      _fn_financiamento_redescrever: {
        Args: { p_financiamento_id: string }
        Returns: number
      }
      _fn_financiamento_saldo: {
        Args: { p_data: string; p_financiamento_id: string }
        Returns: Json
      }
      _fn_financiamento_salvar_cabecalho_exec: {
        Args: { p_dados: Json; p_id: string }
        Returns: Json
      }
      _fn_financiamento_status_pelas_parcelas: {
        Args: { p_financiamento_id: string }
        Returns: string
      }
      _fn_financiamento_vivo: { Args: { p_status: string }; Returns: boolean }
      _fn_fornecedor_aliases_norm: {
        Args: { p_aliases: Json }
        Returns: string[]
      }
      _fn_fornecedor_chave_documento: { Args: { p: string }; Returns: string }
      _fn_fornecedor_mesclagem_desfazer_exec: {
        Args: { p_mesclagem_id: string; p_motivo: string }
        Returns: Json
      }
      _fn_fornecedor_mesclar_alvos: {
        Args: never
        Returns: {
          coluna: string
          modulo: string
          tabela: string
        }[]
      }
      _fn_fornecedor_mesclar_exec: {
        Args: { p_absorver: string[]; p_manter: string }
        Returns: Json
      }
      _fn_fornecedor_mesclar_recusa: {
        Args: { p_absorver: string[]; p_manter: string }
        Returns: Json
      }
      _fn_fornecedor_norm_divergentes: { Args: never; Returns: number }
      _fn_fornecedor_norm_reconstruir: { Args: never; Returns: number }
      _fn_juncao_foto: { Args: { p_fin: string }; Returns: Json }
      _fn_juncao_resumo: { Args: { p_fin: string }; Returns: Json }
      _fn_juncao_soltar_lancamentos: {
        Args: { p_motivo: string; p_parcela: string }
        Returns: number
      }
      _fn_lancamento_aplicado_vivo: {
        Args: { p_lancamento_id: string }
        Returns: number
      }
      _fn_lancamento_elegivel_a_encargo: {
        Args: { p_lancamento_id: string }
        Returns: {
          frase: string
          motivo: string
          ok: boolean
        }[]
      }
      _fn_lancamento_programado_gravar: {
        Args: { p_campos: Json; p_id: string; p_op: string }
        Returns: string
      }
      _fn_lancamento_sem_fornecedor: {
        Args: {
          p_cancelado: boolean
          p_favorecido_id: string
          p_plano_conta_id: string
          p_tipo_operacao: string
        }
        Returns: boolean
      }
      _fn_lancamento_sem_plano: {
        Args: {
          p_cancelado: boolean
          p_plano_conta_id: string
          p_tipo_operacao: string
        }
        Returns: boolean
      }
      _fn_lr_alvo_motivo: {
        Args: {
          p_chave: string
          p_cliente: string
          p_id: string
          p_tipo: string
        }
        Returns: string
      }
      _fn_lr_centavos: { Args: { p: Json }; Returns: number }
      _fn_lr_conta: {
        Args: { p_cliente: string; p_texto: string }
        Returns: {
          cartao: boolean
          id: string
          origem: string
        }[]
      }
      _fn_lr_data: { Args: { p: Json }; Returns: string }
      _fn_lr_foto_lancamento: { Args: { p_id: string }; Returns: Json }
      _fn_lr_mes_fechado: {
        Args: { p_ano_mes: string; p_cliente: string; p_fazenda: string }
        Returns: boolean
      }
      _fn_lr_nomes_parecidos: {
        Args: { a: string; b: string }
        Returns: boolean
      }
      _fn_lr_sync_aplicar_exec: {
        Args: { p_cliente: string; p_decisoes: Json; p_sessao: string }
        Returns: Json
      }
      _fn_lr_sync_desfazer_exec: {
        Args: { p_aplicacao: string; p_cliente: string }
        Returns: Json
      }
      _fn_lr_trava_edicao: { Args: { p_id: string }; Returns: string }
      _fn_lr_vinculo_gravar: {
        Args: {
          p_chave: string
          p_cliente: string
          p_foto: Json
          p_ignorar: boolean
          p_lanc: string
          p_pago: string
        }
        Returns: undefined
      }
      _fn_lr_vinculo_voltar: {
        Args: { p_antes: Json; p_chave: string; p_cliente: string }
        Returns: undefined
      }
      _fn_meia_ponta_compativel: {
        Args: { p_extrato: string }
        Returns: string
      }
      _fn_normalizar_texto: { Args: { p_texto: string }; Returns: string }
      _fn_numero_na_descricao: {
        Args: { p_digitos_da_descricao: string; p_numero: string }
        Returns: boolean
      }
      _fn_parcela_acompanha_lancamento: {
        Args: { p_lancamento: string }
        Returns: number
      }
      _fn_parcela_credito_retirar: {
        Args: { p_motivo: string; p_parcela_id: string }
        Returns: undefined
      }
      _fn_parcela_credito_trava: {
        Args: { p_parcela_id: string }
        Returns: string
      }
      _fn_parcela_de_parcelamento_paga: {
        Args: { p_lancamento_id: string; p_status: string }
        Returns: boolean
      }
      _fn_parcela_descricao: {
        Args: { p_descricao: string; p_numero: number; p_total: number }
        Returns: string
      }
      _fn_parcela_esta_paga: {
        Args: { p_parcela_id: string }
        Returns: boolean
      }
      _fn_parcela_renumerar: {
        Args: {
          p_nome: string
          p_numero: number
          p_numero_antes: number
          p_total: number
          p_total_antes: number
        }
        Returns: string
      }
      _fn_parcelamento_frase_do_erro: {
        Args: { p_erro: string }
        Returns: string
      }
      _fn_parcelamento_lancamento_novo: {
        Args: {
          p_financiamento_id: string
          p_molde_id: string
          p_numero: number
          p_total: number
          p_valor: number
          p_vencimento: string
        }
        Returns: string
      }
      _fn_parcelas_credito_fechar: { Args: { p_fin: string }; Returns: Json }
      _fn_parcelas_diferenca_do_saldo: {
        Args: { p_fin: string }
        Returns: number
      }
      _fn_parcelas_foto: { Args: { p_fin: string }; Returns: Json }
      _fn_parcelas_operacao_registrar: {
        Args: { p_antes: Json; p_fin: string; p_modo: string; p_tipo: string }
        Returns: string
      }
      _fn_recorrencia_vagas: {
        Args: {
          p_ate?: string
          p_com_fechados?: boolean
          p_marca?: string
          p_ocupadas: string[]
          p_r: Database["public"]["Tables"]["financeiro_recorrencias"]["Row"]
        }
        Returns: {
          competencia: string
          motivo: string
          vencimento: string
        }[]
      }
      _fn_recorrencia_vencimento: {
        Args: {
          p_comp: string
          p_r: Database["public"]["Tables"]["financeiro_recorrencias"]["Row"]
        }
        Returns: string
      }
      _fn_refresh_zoot_cache:
        | { Args: { p_ano: number; p_fazenda_id: string }; Returns: undefined }
        | {
            Args: { p_ano: number; p_cenario: string; p_fazenda_id: string }
            Returns: undefined
          }
        | {
            Args: { p_ano: number; p_fazenda_id: string; p_mes: number }
            Returns: undefined
          }
      _fn_safra_da_competencia: {
        Args: { p_cliente_id: string; p_data: string; p_escopo: string }
        Returns: string
      }
      _fn_split_vivo_do_lancamento: {
        Args: { p_lancamento_id: string }
        Returns: {
          extrato_id: string
          split_id: string
          staging_id: string
        }[]
      }
      _fn_status_pilares_fechamento: {
        Args: { _ano_mes: string; _fazenda_id: string }
        Returns: Json
      }
      _fn_transferencia_existente: {
        Args: {
          p_cliente: string
          p_conta_entrada: string
          p_conta_saida: string
          p_dia_entrada: string
          p_dia_saida: string
          p_valor: number
        }
        Returns: string
      }
      _fn_zoot_categoria_mensal: {
        Args: { p_ano: number; p_cenario?: string; p_fazenda_id: string }
        Returns: {
          ano: number
          ano_mes: string
          cab_abate: number
          cab_compra: number
          cab_consumo: number
          cab_morte: number
          cab_nascimento: number
          cab_transf_entrada: number
          cab_transf_saida: number
          cab_venda: number
          cab_venda_pe: number
          categoria_codigo: string
          categoria_id: string
          categoria_nome: string
          cenario: string
          cliente_id: string
          dias_mes: number
          entradas_externas: number
          evol_cat_entrada: number
          evol_cat_saida: number
          fazenda_id: string
          fonte_oficial_mes: string
          gmd: number
          mes: number
          ordem_exibicao: number
          peso_abate: number
          peso_carcaca_abate: number
          peso_compra: number
          peso_consumo: number
          peso_entradas_externas: number
          peso_evol_cat_entrada: number
          peso_evol_cat_saida: number
          peso_medio_final: number
          peso_medio_inicial: number
          peso_morte: number
          peso_nascimento: number
          peso_saidas_externas: number
          peso_total_final: number
          peso_total_inicial: number
          peso_transf_entrada: number
          peso_transf_saida: number
          peso_venda: number
          peso_venda_pe: number
          producao_biologica: number
          saidas_externas: number
          saldo_final: number
          saldo_inicial: number
          saldo_p1: number
          saldo_sistema: number
        }[]
      }
      _oc_acertos_boitel_produtor: {
        Args: { p_operacao_id: string }
        Returns: number
      }
      _oc_aplicar_partes: {
        Args: { p_cliente_id: string; p_operacao_id: string; p_parcelas: Json }
        Returns: undefined
      }
      _oc_base_divida_operacao: {
        Args: { p_operacao_id: string }
        Returns: {
          base: number
          base_origem: string
        }[]
      }
      _oc_base_saldo_operacao: {
        Args: { p_operacao_id: string }
        Returns: {
          base: number
          base_origem: string
        }[]
      }
      _oc_cancelar_conta_corrente: {
        Args: { p_motivo: string; p_operacao_id: string; p_simular: boolean }
        Returns: Json
      }
      _oc_cc_conta_entrega: {
        Args: { p_categoria: string; p_tipo: string }
        Returns: string
      }
      _oc_cc_conta_principal: {
        Args: { p_operacao_id: string }
        Returns: string
      }
      _oc_cc_deducao_sincronizar: {
        Args: {
          p_actor: string
          p_componente: string
          p_data: string
          p_descricao_entrega: string
          p_fazenda_id: string
          p_lote_id: string
          p_movimentacao_id: string
          p_operacao_id: string
          p_valor: number
        }
        Returns: Json
      }
      _oc_cc_direcao: { Args: { p_tipo: string }; Returns: string }
      _oc_cc_fora_do_dre: {
        Args: { p_lancamento_id: string }
        Returns: boolean
      }
      _oc_cc_gancho_entregas: { Args: { p_operacao_id: string }; Returns: Json }
      _oc_cc_recebimento_previsto: {
        Args: { p_operacao_id: string }
        Returns: boolean
      }
      _oc_cc_valor_entrega_do_lote: {
        Args: { p_lote_id: string }
        Returns: Json
      }
      _oc_cc_verbo: { Args: { p_tipo: string }; Returns: string }
      _oc_competencia_pela_saida: {
        Args: { p_operacao_id: string }
        Returns: {
          data_competencia: string
          safra_id: string
        }[]
      }
      _oc_conciliar_peso: {
        Args: { p_medio: number; p_qtd: number; p_total: number }
        Returns: Json
      }
      _oc_conta_corrente_base: {
        Args: { p_operacao_id: string }
        Returns: {
          base: number
          liquidado: number
        }[]
      }
      _oc_documento_aplicar: {
        Args: {
          p_actor: string
          p_cliente_id: string
          p_componentes: Json
          p_documento_id: string
          p_lotes: Json
          p_operacao_id: string
        }
        Returns: undefined
      }
      _oc_documento_soma_no_valor: {
        Args: { p_especie: string; p_tipo_operacao: string }
        Returns: boolean
      }
      _oc_entregas_snapshot: { Args: { p_operacao_id: string }; Returns: Json }
      _oc_estado_liquidacao: {
        Args: { p_base: number; p_liquidado: number }
        Returns: string
      }
      _oc_estorno_mov: {
        Args: {
          p_actor: string
          p_cliente_id: string
          p_estorno_id: string
          p_link_id: string
          p_motivo: string
        }
        Returns: Json
      }
      _oc_estorno_reabrir_entrega: {
        Args: {
          p_actor: string
          p_cliente_id: string
          p_estorno_id: string
          p_motivo: string
          p_operacao_id: string
        }
        Returns: boolean
      }
      _oc_fechar_casca_titulo: {
        Args: { p_estorno_id: string; p_motivo: string; p_operacao_id: string }
        Returns: Json
      }
      _oc_legado_motivo_recebimento: {
        Args: { p_lado?: string; p_lancamento_id: string }
        Returns: string
      }
      _oc_modelo_ao_nascer: {
        Args: { p_boitel: boolean; p_tipo: string }
        Returns: string
      }
      _oc_motivo_nao_adotavel: {
        Args: {
          p_lancamento_id: string
          p_lote_id: string
          p_operacao_id: string
        }
        Returns: string
      }
      _oc_ratear_por_kg: {
        Args: { p_itens: Json; p_total: number }
        Returns: Json
      }
      _oc_renumerar_parcelas_do_grupo: {
        Args: { p_parte_id: string }
        Returns: number
      }
      _oc_restaurar_competencia: {
        Args: { p_evento_id: string; p_lancamento_id: string }
        Returns: Json
      }
      _oc_rotulo_categoria: { Args: { p_categoria: string }; Returns: string }
      _oc_saidas_ativas_do_lote: {
        Args: { p_lote_id: string }
        Returns: string
      }
      _oc_sigla_categoria: { Args: { p_categoria: string }; Returns: string }
      _oc_subcentro_abate: { Args: { p_categoria: string }; Returns: string }
      _oc_subcentro_compra: { Args: { p_categoria: string }; Returns: string }
      _oc_subcentro_venda: {
        Args: { p_categoria: string; p_tem_boitel: boolean }
        Returns: string
      }
      _oc_sync_abate_lancamento: {
        Args: { p_operacao_id: string }
        Returns: number
      }
      _oc_titulo_em_aberto: {
        Args: { p_lancamento_id: string }
        Returns: boolean
      }
      _oc_ultima_entrega: { Args: { p_operacao_id: string }; Returns: string }
      _oc_valor_do_lote: { Args: { p_lote_id: string }; Returns: Json }
      _oc_vincular_recebimento: {
        Args: {
          p_lancamento_id: string
          p_motivo: string
          p_operacao_id: string
          p_simular: boolean
          p_versao_esperada: number
        }
        Returns: Json
      }
      _oc_vinculo_compromisso_liquidado: {
        Args: { p_compromisso_id: string }
        Returns: boolean
      }
      _oc_vinculo_diferenca_parcelas: {
        Args: { p_compromisso_id: string }
        Returns: number
      }
      _oc_vinculo_direcao_compromisso: {
        Args: { p_plano_conta_id: string; p_subcentro: string }
        Returns: string
      }
      _oc_vinculo_dist_janela: {
        Args: { p_data: string; p_fim: string; p_ini: string }
        Returns: number
      }
      _oc_vinculo_mapa: {
        Args: never
        Returns: {
          componentes: string[]
          natureza: string
          subcentro: string
          tipo_operacao: string
          tipos_oc: string[]
        }[]
      }
      _oc_vinculo_pista: {
        Args: { p_descricao: string; p_eh_boitel: boolean; p_qtd: number }
        Returns: number
      }
      _oc_vinculo_sugerir_componente: {
        Args: { p_descricao: string; p_subcentro: string }
        Returns: Json
      }
      _zoot_cache_marcar: {
        Args: { p_ano: number; p_fazenda_id: string }
        Returns: undefined
      }
      agri_barter_abrir_contrato: {
        Args: {
          p_cultura?: string
          p_descricao?: string
          p_fazenda_id?: string
          p_nome: string
          p_parceiro_fornecedor_id: string
        }
        Returns: Json
      }
      agri_barter_estornar_contrato: {
        Args: { p_contrato_id: string }
        Returns: Json
      }
      agri_barter_materializar_contrato: {
        Args: { p_contrato_id: string }
        Returns: Json
      }
      agri_carga_mandioca_cancelar: {
        Args: { p_colheita_id: string; p_motivo: string }
        Returns: Json
      }
      agri_carga_mandioca_completar: {
        Args: {
          p_colheita_id: string
          p_conta_id?: string
          p_nfe?: string
          p_papel: string
          p_rotulo?: string
          p_valor?: number
        }
        Returns: Json
      }
      agri_carga_mandioca_corrigir: {
        Args: {
          p_colheita_id: string
          p_conta_id?: string
          p_data: string
          p_desconto_kg: number
          p_funrural: number
          p_icms: number
          p_icms_transporte?: number
          p_industria_id: string
          p_inss?: number
          p_nf: string
          p_observacao?: string
          p_peso_bruto_kg: number
          p_preco_g: number
          p_rendimento_g: number
          p_safra_area_id: string
          p_servicos: Json
          p_ticket: string
        }
        Returns: Json
      }
      agri_carga_mandioca_registrar: {
        Args: {
          p_cliente: string
          p_conta_id?: string
          p_data: string
          p_desconto_kg: number
          p_funrural: number
          p_icms: number
          p_icms_transporte?: number
          p_industria_id: string
          p_inss?: number
          p_nf: string
          p_observacao?: string
          p_peso_bruto_kg: number
          p_preco_g: number
          p_rendimento_g: number
          p_safra_area_id: string
          p_servicos: Json
          p_ticket: string
        }
        Returns: Json
      }
      agri_compromisso_alterar_programacao: {
        Args: {
          p_cliente_id: string
          p_conta_id?: string
          p_lancamento_id: string
          p_vencimento?: string
        }
        Returns: Json
      }
      agri_contrato_armazenagem_salvar: {
        Args: {
          p_ativo?: boolean
          p_cliente: string
          p_documento_ref: string
          p_id: string
          p_local_id: string
          p_observacoes: string
          p_quebra_tecnica_base: string
          p_quebra_tecnica_pct: number
          p_quebra_tecnica_tipo: string
          p_taxa_unidade: string
          p_taxa_valor: number
          p_vigencia_fim: string
          p_vigencia_inicio: string
        }
        Returns: string
      }
      agri_cotacao_graos_registrar: {
        Args: {
          p_cliente: string
          p_cultura: string
          p_data: string
          p_fonte: string
          p_itens: Json
        }
        Returns: Json
      }
      agri_local_estoque_resolver: {
        Args: { p_cliente: string; p_local_id: string }
        Returns: string
      }
      agri_local_estoque_salvar: {
        Args: {
          p_aliases: string[]
          p_ativo?: boolean
          p_cliente: string
          p_codigo_externo: string
          p_fazenda_id: string
          p_fornecedor_id: string
          p_id: string
          p_nome: string
          p_observacoes: string
          p_tipo: string
        }
        Returns: string
      }
      agri_quebra_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      agri_quebra_editar: {
        Args: {
          p_data: string
          p_id: string
          p_motivo: string
          p_observacoes: string
        }
        Returns: undefined
      }
      agri_quebra_registrar: {
        Args: {
          p_classe: string
          p_cliente: string
          p_cultura: string
          p_data: string
          p_local_id?: string
          p_motivo: string
          p_observacoes?: string
          p_quantidade: number
          p_safra_id: string
        }
        Returns: string
      }
      agri_venda_avulsa_cancelar: {
        Args: { p_motivo: string; p_op_id: string }
        Returns: undefined
      }
      agri_venda_avulsa_editar: {
        Args: {
          p_comprador_id: string
          p_data: string
          p_observacoes: string
          p_op_id: string
        }
        Returns: undefined
      }
      agri_venda_avulsa_registrar: {
        Args: {
          p_cliente: string
          p_comprador_id: string
          p_condicao: string
          p_conta_id: string
          p_cultura: string
          p_data: string
          p_fazenda_id: string
          p_itens: Json
          p_safra_id: string
          p_vencimento: string
        }
        Returns: Json
      }
      agri_venda_graos_corrigir: {
        Args: {
          p_cliente: string
          p_comprador_id: string
          p_cultura: string
          p_data: string
          p_descontos: Json
          p_documento?: string
          p_fazenda_id: string
          p_itens: Json
          p_local_id?: string
          p_motivo: string
          p_observacoes: string
          p_parcelas: Json
          p_safra_id: string
          p_senar: number
          p_substituir?: string[]
          p_tipo_documento?: string
          p_valor_bruto: number
          p_venda_id: string
        }
        Returns: Json
      }
      agri_venda_graos_registrar: {
        Args: {
          p_cliente: string
          p_comprador_id: string
          p_cultura: string
          p_data: string
          p_descontos: Json
          p_documento?: string
          p_fazenda_id: string
          p_itens: Json
          p_local_id?: string
          p_observacoes: string
          p_parcelas: Json
          p_safra_id: string
          p_senar: number
          p_substituir?: string[]
          p_tipo_documento?: string
          p_valor_bruto: number
        }
        Returns: Json
      }
      audit_modulo_from_lancamento_tipo: {
        Args: { p_tipo: string }
        Returns: string
      }
      audit_resumo_lancamento: {
        Args: { r: Database["public"]["Tables"]["lancamentos"]["Row"] }
        Returns: string
      }
      auditar_integridade_classificacao: {
        Args: { _cliente_id: string }
        Returns: {
          campo_divergente: string
          lancamento_id: string
          subcentro: string
          valor_lancamento: string
          valor_plano: string
        }[]
      }
      buscar_duplicados_retroativo: {
        Args: { _ano_mes?: string; _cliente_id: string }
        Returns: {
          ano_mes: string
          conta_bancaria_id: string
          created_at: string
          data_pagamento: string
          descricao: string
          fazenda_id: string
          fornecedor_nome: string
          grupo_hash: string
          lancamento_id: string
          lote_importacao_id: string
          numero_documento: string
          observacao: string
          status_duplicidade: string
          subcentro: string
          tipo_operacao: string
          valor: number
        }[]
      }
      can_close_valor_rebanho: {
        Args: { _ano_mes: string; _fazenda_id: string }
        Returns: Json
      }
      can_manage_financeiro_importacao_v2: {
        Args: { _cliente_id: string }
        Returns: boolean
      }
      can_manage_financeiro_lancamento_v2: {
        Args: { _cliente_id: string; _origem_lancamento: string }
        Returns: boolean
      }
      cancel_financeiro_importacao_v2: {
        Args: { _importacao_id: string }
        Returns: Json
      }
      cancel_zoot_importacao: {
        Args: { _importacao_id: string }
        Returns: Json
      }
      classificar_nivel_duplicidade: {
        Args: {
          _existing_conta_bancaria_id: string
          _existing_data_pagamento: string
          _existing_descricao: string
          _existing_favorecido_id: string
          _existing_numero_documento: string
          _existing_subcentro: string
          _existing_tipo_operacao: string
          _existing_valor: number
          _new_conta_bancaria_id: string
          _new_data_pagamento: string
          _new_descricao: string
          _new_favorecido_id: string
          _new_numero_documento: string
          _new_subcentro: string
          _new_tipo_operacao: string
          _new_valor: number
        }
        Returns: string
      }
      compute_financeiro_lancamento_v2_hash: {
        Args: {
          _cliente_id: string
          _conta_bancaria_id: string
          _data_competencia: string
          _data_pagamento: string
          _descricao: string
          _documento: string
          _favorecido_id: string
          _fazenda_id: string
          _numero_documento: string
          _tipo_operacao: string
          _valor: number
        }
        Returns: string
      }
      exec_query: { Args: { sql: string }; Returns: Json }
      exec_sql: { Args: { sql: string }; Returns: Json }
      fin_documento_cancelar: {
        Args: { p_cliente_id: string; p_documento_id: string; p_motivo: string }
        Returns: Json
      }
      fin_documento_confronto: {
        Args: { p_cliente_id: string; p_lancamento_id: string }
        Returns: Json
      }
      fin_documento_editar: {
        Args: {
          p_cliente_id: string
          p_documento_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      fin_documento_registrar: {
        Args: { p_cliente_id: string; p_lancamento_id: string; p_payload: Json }
        Returns: Json
      }
      fin_documento_vincular: {
        Args: {
          p_cliente: string
          p_documento: string
          p_lancamentos: string[]
        }
        Returns: Json
      }
      fn_ajustes_sugeridos_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: {
          ano_mes: string
          cliente_id: string
          data_inicio: string
          eh_ajuste: boolean
          entra_conciliacao: boolean
          fazenda_id: string
          natureza_patrimonial: string
          nome_exibicao: string
          pasto_id: string
          sugerir_no_fechamento: boolean
          tipo_entidade: string
          tipo_uso: string
        }[]
      }
      fn_area_vigente_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: {
          ano_mes: string
          area_agricultura_ha: number | null
          area_app_ha: number | null
          area_benfeitorias_ha: number | null
          area_outras_ha: number | null
          area_pecuaria_ha: number | null
          area_produtiva_ha: number
          area_reserva_ha: number | null
          area_silvicultura_ha: number | null
          area_total_ha: number | null
          cliente_id: string
          fazenda_id: string
          fechado_em: string
          fechado_por: string | null
          fechamento_p1_snapshot_id: string | null
          id: string
          origem_area: string
          schema_version: number
          versao: number
        }[]
        SetofOptions: {
          from: "*"
          to: "fechamento_area_snapshot"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_auditoria_consistencia_zoot: {
        Args: { p_fazenda_id?: string }
        Returns: {
          ano: number
          cat_peso_total_final: number
          cat_saldo_final: number
          cenario: string
          diff_peso_total_final: number
          diff_saldo_final: number
          faz_peso_total_final: number
          faz_saldo_final: number
          fazenda_id: string
          mes: number
        }[]
      }
      fn_caixa_sistema_pontas: {
        Args: {
          p_ate: string
          p_cliente: string
          p_conta: string
          p_de: string
          p_detalhe?: boolean
        }
        Returns: {
          aplicado_no_periodo: number
          data: string
          extrato_id: string
          extrato_valor: number
          falta: number
          interna: boolean
          lancamento_id: string
          no_lv2: boolean
          origem: string
          parcial: boolean
          sinal_lancamento: number
          tipo_linha: string
          valor: number
          vinculo_fora: boolean
        }[]
      }
      fn_cancelar_lancamento_auditoria: {
        Args: { p_lancamento_id: string; p_motivo?: string }
        Returns: Json
      }
      fn_cancelar_movimento_extrato: {
        Args: { p_extrato_id: string; p_motivo: string }
        Returns: Json
      }
      fn_candidatos_conciliacao: {
        Args: { p_cliente_id: string; p_extrato_id: string; p_limite?: number }
        Returns: {
          ambiguo: boolean
          competencia: string
          contraparte_nome: string
          data_referencia: string
          delta_dias: number
          delta_valor: string
          descricao: string
          dias_atraso: number
          favorecido: string
          id: string
          indisponivel: boolean
          ja_conciliado: string
          motivo_indisponivel: string
          numero_documento: string
          pagamento: string
          pre_marcado: boolean
          saldo: string
          score: number
          status: string
          transferencia_id: string
          valor: string
          vencido: boolean
          vencimento: string
        }[]
      }
      fn_cards_componentes_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: {
          ano_mes: string
          cliente_id: string
          eh_ajuste: boolean
          fazenda_id: string
          fechamento_pasto_id: string
          natureza_patrimonial: string
          nome_exibicao: string
          pasto_id: string
          peso_total_kg: number
          possui_itens: boolean
          quantidade_total: number
          status: string
          tipo_entidade: string
          tipo_uso_mes: string
          uso_operacional: string
          uso_operacional_origem: string
        }[]
      }
      fn_classificacao_apply: { Args: { p_sessao_id: string }; Returns: Json }
      fn_classificacao_apply_row: {
        Args: { p_overwrite?: boolean; p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_candidatos_ambiguo: {
        Args: { p_staging_id: string }
        Returns: {
          conta_bancaria_nome: string
          conta_destino_nome: string
          data_pagamento: string
          descricao: string
          favorecido_id: string
          favorecido_nome: string
          grupo_atual: string
          lanc_id: string
          macro_atual: string
          observacao: string
          subcentro_atual: string
          tipo_operacao: string
          valor: number
        }[]
      }
      fn_classificacao_candidatos_grupo: {
        Args: { p_staging_id: string }
        Returns: {
          conta_bancaria_nome: string
          conta_destino_nome: string
          data_pagamento: string
          descricao: string
          distancia_dias: number
          documento: string
          favorecido_id: string
          favorecido_nome: string
          grupo_atual: string
          lanc_id: string
          macro_atual: string
          observacao: string
          subcentro_atual: string
          tipo_operacao: string
          valor: number
        }[]
      }
      fn_classificacao_candidatos_proximos: {
        Args: { p_staging_id: string }
        Returns: {
          conta_bancaria_nome: string
          conta_destino_nome: string
          data_pagamento: string
          descricao: string
          distancia_dias: number
          documento: string
          favorecido_id: string
          favorecido_nome: string
          grupo_atual: string
          lanc_id: string
          macro_atual: string
          observacao: string
          subcentro_atual: string
          tipo_operacao: string
          valor: number
        }[]
      }
      fn_classificacao_casar_manual: {
        Args: {
          p_lancamento_id: string
          p_simular?: boolean
          p_staging_id: string
        }
        Returns: Json
      }
      fn_classificacao_casar_sessao: {
        Args: { p_ano_mes: string; p_sessao_id: string }
        Returns: Json
      }
      fn_classificacao_composicao_sugerida: {
        Args: { p_lancamento_id: string; p_sessao_id: string }
        Returns: {
          composicao_n: number
          diferenca: number
          linhas: number[]
          soma: number
          staging_ids: string[]
        }[]
      }
      fn_classificacao_conferir_bloco: {
        Args: {
          p_lancamento_ids: string[]
          p_sessao_id: string
          p_simular?: boolean
          p_staging_ids: string[]
        }
        Returns: Json
      }
      fn_classificacao_depara_resolver: {
        Args: { p_cliente_id: string; p_textos: Json }
        Returns: Json
      }
      fn_classificacao_desfazer_ambiguo: {
        Args: { p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_desfazer_bloco: {
        Args: { p_bloco_id: string; p_motivo: string }
        Returns: Json
      }
      fn_classificacao_desfazer_grupo: {
        Args: { p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_desfazer_proximos: {
        Args: { p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_desfazer_split: {
        Args: { p_motivo: string; p_simular?: boolean; p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_editar_proposto: {
        Args: { p_patch: Json; p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_excluir_sessao: {
        Args: { p_sessao_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_classificacao_marcar_revisada: {
        Args: { p_revisada?: boolean; p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_meta: { Args: { p_motor: Json }; Returns: Json }
      fn_classificacao_populate_staging: {
        Args: { p_cliente_id: string; p_rows: Json; p_sessao_id: string }
        Returns: Json
      }
      fn_classificacao_reresolver_match_sessao: {
        Args: { p_sessao_id: string }
        Returns: Json
      }
      fn_classificacao_reresolver_sessao: {
        Args: { p_sessao_id: string }
        Returns: Json
      }
      fn_classificacao_resetar_proposto: {
        Args: { p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_resolver_ambiguo: {
        Args: { p_lanc_id: string; p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_resolver_conta: {
        Args: { p_cliente_id: string; p_texto: string }
        Returns: string
      }
      fn_classificacao_resolver_contexto: {
        Args: { p_cliente_id: string; p_ctx: Json; p_skip_guard?: boolean }
        Returns: Json
      }
      fn_classificacao_resolver_grupo: {
        Args: { p_lancamento_ids: string[]; p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_resolver_proximos: {
        Args: { p_lancamento_id: string; p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_resolver_subcentro: {
        Args: { p_cliente_id: string; p_subcentro: string }
        Returns: Json
      }
      fn_classificacao_reverter_row: {
        Args: { p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_sessao_abrir: {
        Args: {
          p_arquivo?: string
          p_cliente_id: string
          p_linhas_esperadas: number
          p_sessao_id: string
        }
        Returns: Json
      }
      fn_classificacao_sessao_concluir: {
        Args: { p_sessao_id: string }
        Returns: Json
      }
      fn_classificacao_sistema_nao_explicado: {
        Args: { p_ano_mes?: string; p_conta_id?: string; p_sessao_id: string }
        Returns: {
          conta_bancaria_id: string
          conta_nome: string
          data_pagamento: string
          descricao: string
          documento: string
          favorecido_nome: string
          lanc_id: string
          subcentro: string
          tipo_operacao: string
          valor: number
        }[]
      }
      fn_classificacao_soltar_par: {
        Args: { p_simular?: boolean; p_staging_id: string }
        Returns: Json
      }
      fn_classificacao_split_substituir: {
        Args: {
          p_lancamento_id: string
          p_sessao_id: string
          p_staging_ids: string[]
        }
        Returns: Json
      }
      fn_compoe_dre_por_macro: {
        Args: { p_macro: string; p_tipo: string }
        Returns: boolean
      }
      fn_composicao_componentes_categoria_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: {
          ano_mes: string
          categoria_codigo: string
          categoria_id: string
          cliente_id: string
          eh_ajuste: boolean
          fazenda_id: string
          fechamento_pasto_id: string
          natureza_patrimonial: string
          nome_exibicao: string
          pasto_id: string
          peso_medio_kg: number
          peso_total_kg: number
          quantidade: number
          status: string
          tipo_entidade: string
          tipo_uso_mes: string
          uso_operacional: string
          uso_operacional_origem: string
        }[]
      }
      fn_conciliacao_cartoes: {
        Args: { p_ano: number; p_cliente_id: string }
        Returns: {
          ano_mes: string
          conta_id: string
          diferenca: number
          diferenca_posicao: number
          entradas_terceiros: number
          estado: string
          estado_posicao: string
          qtd_lancamentos: number
          saidas_terceiros: number
          saldo_calculado: number
          saldo_data: string
          saldo_extrato: number
          saldo_inicial: number
          saldo_sistema_ate: number
          sem_conta_entradas: number
          sem_conta_qtd: number
          sem_conta_saidas: number
          sem_conta_valor: number
          total_entradas: number
          total_saidas: number
          transferencias_enviadas: number
          transferencias_recebidas: number
          visivel_no_mes: boolean
        }[]
      }
      fn_conciliacao_resumo_mes: {
        Args: {
          p_ano_mes: string
          p_cliente_id: string
          p_conta_ids?: string[]
        }
        Returns: {
          avisos: Json
          banco: Json
          consolida_em_conta_id: string
          conta_id: string
          conta_nome: string
          dias: Json
          dias_com_diferenca: Json
          diferenca: number
          diferenca_entradas: number
          diferenca_saidas: number
          entradas: number
          entradas_terceiros: number
          entradas_transferencias: number
          extratos_sem_par: Json
          internas: Json
          lancamentos_sem_par: Json
          legado: Json
          linhas_sistema: Json
          motivos: Json
          nivel: string
          par_conta_id: string
          par_status: string
          posicao: Json
          proprio: Json
          retido_em_depositos: Json
          saidas: number
          saidas_terceiros: number
          saidas_transferencias: number
          saldo_extrato: number
          saldo_extrato_data: string
          saldo_inicial: number
          saldo_inicial_origem: string
          saldo_sistema: number
          sem_conta: Json
          status: string
          tem_extrato: boolean
          tipo_conta: string
        }[]
      }
      fn_conciliacao_sem_classificacao_lista: {
        Args: { p_ano_mes: string; p_cliente_id: string; p_conta_id?: string }
        Returns: Json
      }
      fn_conciliacao_soberana: {
        Args: { p_cliente: string; p_conta: string; p_mes: string }
        Returns: Json
      }
      fn_conciliacao_status_ano: {
        Args: { p_ano: number; p_cliente_id: string }
        Returns: {
          ano_mes: string
          avisos: Json
          conta_id: string
          conta_nome: string
          motivos: Json
          nivel: string
          status: string
          tipo_conta: string
        }[]
      }
      fn_conciliar_bloco: {
        Args: {
          p_extratos: string[]
          p_lancamentos: string[]
          p_regra: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_contrato_criar_e_gerar: {
        Args: {
          p_centro_custo: string
          p_conta_bancaria_id: string
          p_dados_pagamento: string
          p_data_fim: string
          p_data_inicio: string
          p_dia_pagamento: number
          p_fazenda_id: string
          p_forma_pagamento: string
          p_fornecedor_id: string
          p_frequencia: string
          p_macro_custo: string
          p_observacao: string
          p_produto: string
          p_status: string
          p_subcentro: string
          p_valor: number
        }
        Returns: Json
      }
      fn_contrato_editar_e_regenerar: {
        Args: {
          p_a_partir_de: string
          p_centro_custo: string
          p_conta_bancaria_id: string
          p_contrato_id: string
          p_dados_pagamento: string
          p_data_fim: string
          p_data_inicio: string
          p_dia_pagamento: number
          p_fazenda_id: string
          p_forma_pagamento: string
          p_fornecedor_id: string
          p_frequencia: string
          p_macro_custo: string
          p_observacao: string
          p_produto: string
          p_status: string
          p_subcentro: string
          p_valor: number
          p_versao: string
        }
        Returns: Json
      }
      fn_contrato_encargo_candidatas: {
        Args: { p_lancamento_id: string }
        Returns: Json
      }
      fn_contrato_encargo_desvincular: {
        Args: { p_encargo_id: string; p_motivo: string; p_simular?: boolean }
        Returns: Json
      }
      fn_contrato_encargo_vincular: {
        Args: { p_financiamento_id: string; p_itens: Json; p_simular?: boolean }
        Returns: Json
      }
      fn_contrato_encargos_vinculaveis: {
        Args: { p_ate?: string; p_de?: string; p_financiamento_id: string }
        Returns: Json
      }
      fn_contrato_tela: {
        Args: { p_financiamento_id: string; p_hoje?: string }
        Returns: Json
      }
      fn_criar_lancamento_de_extrato: {
        Args: {
          p_dados_pagamento?: Json
          p_data_competencia?: string
          p_data_vencimento?: string
          p_descricao?: string
          p_extrato_id: string
          p_favorecido_id?: string
          p_fazenda_id: string
          p_forma_pagamento?: string
          p_numero_documento?: string
          p_observacao?: string
          p_outra_conta?: string
          p_safra_id?: string
          p_subcentro?: string
          p_tipo_documento?: string
          p_tipo_operacao?: string
        }
        Returns: Json
      }
      fn_desfazer_bloco: {
        Args: { p_bloco: string; p_motivo: string }
        Returns: Json
      }
      fn_desfazer_grupo_conciliacao: {
        Args: { p_grupo_id: string; p_motivo?: string }
        Returns: Json
      }
      fn_desfazer_vinculo_extrato: {
        Args: { p_extrato_id: string; p_motivo?: string }
        Returns: string
      }
      fn_diag_fechamento_sessao: {
        Args: { p_sessao_id: string }
        Returns: Json
      }
      fn_dividendo_criar: {
        Args: { p_cliente_id: string; p_nome: string; p_simular?: boolean }
        Returns: Json
      }
      fn_dividendo_inativar: {
        Args: { p_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_dividendo_reativar: {
        Args: { p_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_dividendo_renomear: {
        Args: { p_id: string; p_nome: string; p_simular?: boolean }
        Returns: Json
      }
      fn_dividendo_reordenar: {
        Args: { p_cliente_id: string; p_ids: string[]; p_simular?: boolean }
        Returns: Json
      }
      fn_documento_chave_ja_registrada: {
        Args: {
          p_chave: string
          p_cliente: string
          p_ignorar_documento?: string
        }
        Returns: {
          data: string
          descricao: string
          documento_id: string
          lancamento_id: string
          numero: string
          operacao_id: string
          operacao_tipo: string
          origem: string
          serie: string
          valor: number
        }[]
      }
      fn_dre_agricola_por_safra: {
        Args: { p_cliente_id: string; p_safra_id: string }
        Returns: {
          area_cadastrada: boolean
          area_ha: number
          cultura: string
          linha: string
          ordem: number
          rateio_admin_declarado: boolean
          rotulo: string
          valor: number
        }[]
      }
      fn_dre_lavoura: {
        Args: { p_cliente_id: string; p_safra_id: string }
        Returns: Json
      }
      fn_dre_lavoura_historico: {
        Args: { p_cliente_id: string; p_cultura: string }
        Returns: Json
      }
      fn_dre_pecuaria: {
        Args: {
          p_ate: string
          p_cenario?: string
          p_cliente: string
          p_de: string
        }
        Returns: Json
      }
      fn_dre_pecuaria_lancamentos: {
        Args: {
          p_ate: string
          p_bloco: string
          p_cenario?: string
          p_centro: string
          p_cliente: string
          p_de: string
          p_fazenda: string
        }
        Returns: Json
      }
      fn_dre_pecuaria_patrimonio: {
        Args: {
          p_ate: string
          p_cliente: string
          p_de: string
          p_fazenda: string
        }
        Returns: Json
      }
      fn_dre_sem_classificacao: {
        Args: {
          p_ate?: string
          p_cenario?: string
          p_cliente_id: string
          p_de?: string
          p_fazenda_id?: string
          p_safra_id?: string
        }
        Returns: Json
      }
      fn_encargos_dos_lancamentos: {
        Args: { p_cliente: string }
        Returns: Json
      }
      fn_endividamento_mensal: {
        Args: { p_ano: number; p_cliente_id: string }
        Returns: {
          amortizacao_agri: number
          amortizacao_pec: number
          captacao_agri: number
          captacao_pec: number
          divida_final_agri: number
          divida_final_pec: number
          divida_inicial_agri: number
          divida_inicial_pec: number
          juros_agri: number
          juros_pec: number
          mes: number
        }[]
      }
      fn_espelho_casar: {
        Args: {
          p_extrato_id: string
          p_itens: Json
          p_motivo?: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_espelho_casar_n1: {
        Args: {
          p_extratos: string[]
          p_lancamento_id: string
          p_motivo?: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_estoque_graos: {
        Args: {
          p_cliente: string
          p_cultura: string
          p_local_id?: string
          p_safra_id: string
        }
        Returns: Json
      }
      fn_estoque_graos_balanco: {
        Args: { p_cliente: string; p_cultura: string; p_local_id?: string }
        Returns: Json
      }
      fn_estoque_graos_por_local: {
        Args: { p_cliente: string; p_cultura: string; p_safra_id: string }
        Returns: Json
      }
      fn_estoque_graos_resumo: {
        Args: { p_cliente: string; p_local_id?: string; p_safra_id: string }
        Returns: Json
      }
      fn_estoque_movimentacoes: {
        Args: { p_cliente: string; p_cultura: string; p_safra_id: string }
        Returns: Json
      }
      fn_estorno_aplicar: {
        Args: { p_entrada_id: string; p_saida_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_estornos_espelhados: {
        Args: { p_ano_mes: string; p_cliente_id: string }
        Returns: Json
      }
      fn_expirar_stagings_antigos: { Args: never; Returns: number }
      fn_extrato_chave_doc: { Args: { p_doc: string }; Returns: string }
      fn_extrato_conciliar_mes: {
        Args: {
          p_ano_mes: string
          p_cliente_id: string
          p_conta_bancaria_id: string
          p_extratos?: string[]
          p_limite?: number
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_extrato_desfazer_arquivo: {
        Args: {
          p_importacao_id: string
          p_motivo?: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_extrato_importar_arquivo: {
        Args: {
          p_cliente_id: string
          p_conta_bancaria_id: string
          p_movimentos: Json
          p_nome_arquivo: string
          p_saldo_declarado: number
          p_saldo_declarado_data: string
          p_tipo_arquivo: string
          p_total_com_erro: number
          p_total_linhas: number
        }
        Returns: Json
      }
      fn_extratos_espelhados: {
        Args: { p_cliente: string; p_conta: string; p_mes: string }
        Returns: Json
      }
      fn_fatura_aplicar: {
        Args: { p_cartao_id: string; p_saida_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_faturas_cartao: {
        Args: { p_ano_mes: string; p_cliente_id: string }
        Returns: Json
      }
      fn_fechamento_pasto_reabrir: {
        Args: { p_fechamento_id: string; p_motivo: string }
        Returns: Json
      }
      fn_fechamento_pasto_salvar: {
        Args: { p_campos: Json; p_fechamento_id: string; p_itens: Json }
        Returns: Json
      }
      fn_financeiro_anos_realizado: {
        Args: { p_cliente: string; p_fazenda_ids: string[] }
        Returns: number[]
      }
      fn_financiamento_baixa: {
        Args: {
          p_dados: Json
          p_financiamento_id: string
          p_simular?: boolean
          p_tipo: string
        }
        Returns: Json
      }
      fn_financiamento_baixa_desfazer: {
        Args: { p_baixa_id: string; p_motivo: string; p_simular?: boolean }
        Returns: Json
      }
      fn_financiamento_candidatas: {
        Args: {
          p_alvo: string
          p_financiamento_id: string
          p_opcoes?: Json
          p_parcela_id?: string
        }
        Returns: Json
      }
      fn_financiamento_captacoes_livres: {
        Args: { p_financiamento_id: string }
        Returns: Json
      }
      fn_financiamento_criar: {
        Args: { p_dados: Json; p_simular?: boolean }
        Returns: Json
      }
      fn_financiamento_cronograma: { Args: { p: Json }; Returns: Json }
      fn_financiamento_destinacao_remover: {
        Args: { p_id: string }
        Returns: Json
      }
      fn_financiamento_destinacao_salvar: {
        Args: {
          p_descricao: string
          p_financiamento_id: string
          p_fornecedor_id?: string
          p_id: string
          p_valor_orcado: number
        }
        Returns: Json
      }
      fn_financiamento_documento_registrar: {
        Args: {
          p_especie: string
          p_extensao: string
          p_financiamento_id: string
          p_nome: string
          p_tamanho?: number
          p_tipo?: string
        }
        Returns: Json
      }
      fn_financiamento_documento_remover: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      fn_financiamento_juntar: {
        Args: { p_absorver: string; p_manter: string; p_simular?: boolean }
        Returns: Json
      }
      fn_financiamento_juntar_desfazer: {
        Args: { p_juncao_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_financiamento_liberacao_remover: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      fn_financiamento_liberacao_salvar: {
        Args: {
          p_contrato_liquidado_id?: string
          p_data: string
          p_destinacao_id?: string
          p_financiamento_id: string
          p_forma: string
          p_fornecedor_id?: string
          p_id: string
          p_lancamento_id?: string
          p_observacao?: string
          p_valor: number
        }
        Returns: Json
      }
      fn_financiamento_pagar_pelo_extrato: {
        Args: {
          p_lancamento_cru_id: string
          p_parcela_id: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_financiamento_parcela_desvincular: {
        Args: { p_motivo: string; p_simular?: boolean; p_vinculo_id: string }
        Returns: Json
      }
      fn_financiamento_parcela_vincular: {
        Args: {
          p_atualizar_valor?: boolean
          p_lancamento_id: string
          p_mover?: boolean
          p_papel: string
          p_parcela_id: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_financiamento_parcelas_desfazer: {
        Args: { p_motivo: string; p_operacao_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_financiamento_parcelas_editar: {
        Args: { p_id: string; p_mudancas: Json; p_simular?: boolean }
        Returns: Json
      }
      fn_financiamento_parcelas_regerar: {
        Args: { p_id: string; p_modo: string; p_simular?: boolean }
        Returns: Json
      }
      fn_financiamento_saldo: {
        Args: { p_data?: string; p_financiamento_id: string }
        Returns: Json
      }
      fn_financiamento_salvar_cabecalho: {
        Args: { p_dados: Json; p_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_financiamento_sincronizar_status: {
        Args: { p_financiamento_id: string }
        Returns: undefined
      }
      fn_financiamento_situacao: {
        Args: {
          p_detalhe?: boolean
          p_financiamento_id: string
          p_hoje?: string
        }
        Returns: Json
      }
      fn_financiamentos_situacao_lote: {
        Args: { p_cliente_id: string; p_hoje?: string }
        Returns: Json
      }
      fn_fornecedor_mesclagem_desfazer: {
        Args: { p_mesclagem_id: string; p_motivo: string; p_simular?: boolean }
        Returns: Json
      }
      fn_fornecedor_mesclar: {
        Args: { p_absorver: string[]; p_manter: string; p_simular?: boolean }
        Returns: Json
      }
      fn_fornecedor_repetidos: { Args: { p_cliente: string }; Returns: Json }
      fn_fornecedor_uso: { Args: { p_fornecedor: string }; Returns: Json }
      fn_fornecedores_com_uso: {
        Args: { p_cliente_id: string }
        Returns: {
          ativo: boolean
          fundido_em_id: string
          id: string
          nome: string
          nome_normalizado: string
          ultimo_uso: string
          usos: number
        }[]
      }
      fn_gerar_area_de_snapshot: {
        Args: { p_fechamento_p1_snapshot_id: string }
        Returns: Json
      }
      fn_gerar_codigo_conta: {
        Args: { p_cliente_id: string; p_tipo_conta: string }
        Returns: string
      }
      fn_get_mesa_v2_mode: { Args: never; Returns: string }
      fn_invalidar_origem_extrato: {
        Args: { p_decisoes?: Json; p_extrato_id: string; p_motivo: string }
        Returns: Json
      }
      fn_lancamento_casado_com_extrato: {
        Args: { p_lancamento_id: string }
        Returns: boolean
      }
      fn_lancamento_financiamento: {
        Args: { p_lancamento_id: string }
        Returns: Json
      }
      fn_lancamentos_parciais: {
        Args: { p_cliente: string }
        Returns: {
          aplicado: number
          lancamento_id: string
          partes: Json
          saldo: number
          valor: number
        }[]
      }
      fn_locais_estoque: { Args: { p_cliente: string }; Returns: Json }
      fn_locais_sugeridos_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: {
          ano_mes: string
          cliente_id: string
          data_inicio: string
          entra_conciliacao: boolean
          fazenda_id: string
          natureza_patrimonial: string
          nome_exibicao: string
          pasto_id: string
          sugerir_no_fechamento: boolean
          tipo_uso: string
        }[]
      }
      fn_lock_p1: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: undefined
      }
      fn_lr_sync_aplicar: {
        Args: {
          p_cliente: string
          p_decisoes: Json
          p_sessao: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_lr_sync_comparar: {
        Args: { p_cliente: string; p_linhas: Json; p_sessao: string }
        Returns: Json
      }
      fn_lr_sync_desfazer: {
        Args: { p_aplicacao?: string; p_cliente: string; p_simular?: boolean }
        Returns: Json
      }
      fn_mapa_fazenda_substituir: {
        Args: { p_fazenda_id: string; p_poligonos: Json }
        Returns: Json
      }
      fn_materializar_conjunto_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: Json
      }
      fn_meta_calculada_pecuaria: {
        Args: { p_ano: number; p_cliente: string }
        Returns: {
          fazenda_id: string
          mes: number
          ordem: number
          valor: number
        }[]
      }
      fn_natureza_patrimonial_fazenda: {
        Args: { p_fazenda_id: string }
        Returns: {
          natureza_patrimonial: string
          pasto_id: string
        }[]
      }
      fn_obter_ou_criar_fechamento_pasto: {
        Args: {
          p_ano_mes: string
          p_fazenda_id: string
          p_pasto_id: string
          p_responsavel_nome?: string
          p_status_inicial?: string
          p_tipo_uso_mes?: string
        }
        Returns: {
          ano_mes: string
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string
          id: string
          lote_mes: string | null
          observacao_mes: string | null
          pasto_id: string
          qualidade_mes: number | null
          responsavel_nome: string | null
          status: string
          tipo_uso_mes: string | null
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "fechamento_pastos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_obter_ou_criar_fechamentos_lote: {
        Args: {
          p_ano_mes: string
          p_fazenda_id: string
          p_pasto_ids: string[]
          p_responsavel_nome?: string
          p_status_inicial?: string
        }
        Returns: {
          ano_mes: string
          cliente_id: string | null
          created_at: string | null
          fazenda_id: string
          id: string
          lote_mes: string | null
          observacao_mes: string | null
          pasto_id: string
          qualidade_mes: number | null
          responsavel_nome: string | null
          status: string
          tipo_uso_mes: string | null
          updated_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "fechamento_pastos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_oficializar_p1: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: Json
      }
      fn_painel_rateio_detalhe: {
        Args: {
          p_ate?: string
          p_atividade?: string
          p_cenario?: string
          p_chave: string
          p_cliente: string
          p_cultura: string
          p_de?: string
          p_safra_id: string
          p_tipo: string
        }
        Returns: Json
      }
      fn_painel_safra: {
        Args: { p_cliente: string; p_cultura: string; p_safra_id: string }
        Returns: Json
      }
      fn_painel_safra_comparativo: {
        Args: { p_cliente: string; p_cultura: string }
        Returns: Json
      }
      fn_painel_safra_entrega: {
        Args: { p_cliente: string; p_cultura: string; p_safra_id: string }
        Returns: Json
      }
      fn_parcelamento_cadastrar: { Args: { p_payload: Json }; Returns: string }
      fn_parcelamento_cancelar_parcela: {
        Args: {
          p_escopo: string
          p_lancamento_id: string
          p_motivo: string
          p_parcela_id?: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_parcelamento_editar_parcelas: {
        Args: {
          p_financiamento_id: string
          p_parcelas: Json
          p_valor_total: number
        }
        Returns: Json
      }
      fn_parcelamento_excluir: {
        Args: {
          p_financiamento_id: string
          p_motivo: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_parcelamento_propagar: {
        Args: {
          p_campos: Json
          p_escopo: string
          p_financiamento_id: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_parcelamento_recriar_lancamento: {
        Args: { p_parcela_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_parcelas_dos_lancamentos: {
        Args: { p_cliente_id: string }
        Returns: Json
      }
      fn_pasto_vigente_no_mes: {
        Args: {
          p_ano_mes: string
          p_ativo: boolean
          p_data_fim: string
          p_data_inicio: string
        }
        Returns: boolean
      }
      fn_pastos_aplicaveis_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: {
          area_considerada_ha: number
          ativo: boolean
          data_inicio: string
          entra_conciliacao: boolean
          nome: string
          pasto_id: string
          tipo_uso: string
        }[]
      }
      fn_pendencias_fechamento_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: {
          ano_mes: string
          cliente_id: string
          eh_ajuste: boolean
          fazenda_id: string
          fechamento_pasto_id: string
          natureza_patrimonial: string
          nome_exibicao: string
          pasto_id: string
          status: string
          tipo_entidade: string
          tipo_uso_mes: string
          uso_operacional: string
          uso_operacional_origem: string
        }[]
      }
      fn_plano_conta_do_texto: {
        Args: { p_cliente: string; p_subcentro: string; p_tipo: string }
        Returns: string
      }
      fn_promover_staging: { Args: { p_sessao_id: string }; Returns: Json }
      fn_rateio_admin_mes: {
        Args: {
          p_ate: string
          p_cenario?: string
          p_cliente: string
          p_de: string
          p_safra?: string
        }
        Returns: {
          ano_mes: string
          data_competencia: string
          data_pagamento: string
          descricao: string
          existe_agricultura: boolean
          existe_pecuaria: boolean
          existe_silvicultura: boolean
          favorecido_id: string
          fazenda_id: string
          grupo: string
          lancamento_id: string
          motivo: string
          origem: string
          peso_agricultura: number
          peso_agricultura_mes: number
          peso_nao_alocado: number
          peso_pecuaria: number
          peso_silvicultura: number
          status_transacao: string
          subcentro: string
          tem_chave: boolean
          valor: number
        }[]
      }
      fn_reabrir_p1_operacional: {
        Args: { p_ano_mes: string; p_fazenda_id: string; p_motivo: string }
        Returns: Json
      }
      fn_reativar_vinculo_extrato: {
        Args: { p_extrato_id: string }
        Returns: string
      }
      fn_rebaixar_p1_oficial: {
        Args: { p_fechamento_p1_id: string; p_motivo: string }
        Returns: Json
      }
      fn_reconciliar_financiamento: {
        Args: {
          p_dry_run?: boolean
          p_financiamento_id: string
          p_recalcula_vt?: boolean
        }
        Returns: Json
      }
      fn_reconciliar_parcela_financiamento: {
        Args: {
          p_conta_bancaria_id?: string
          p_dry_run?: boolean
          p_parcela_id: string
          p_recalcula_vt?: boolean
        }
        Returns: Json
      }
      fn_reconciliar_todos_financiamentos: {
        Args: {
          p_cliente_id?: string
          p_dry_run?: boolean
          p_recalcula_vt?: boolean
        }
        Returns: Json
      }
      fn_recorrencia_cancelar: {
        Args: { p_recorrencia_id: string }
        Returns: Json
      }
      fn_recorrencia_gerar: {
        Args: { p_ate?: string; p_recorrencia_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_recorrencia_propagar: {
        Args: {
          p_escopo?: string
          p_recorrencia_id: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_recorrencias_a_gerar: {
        Args: { p_cliente_id: string; p_hoje?: string }
        Returns: {
          a_gerar: number
          fechados: number
          passados: number
          primeira: string
          recorrencia_id: string
          ultima: string
        }[]
      }
      fn_regenerar_area_do_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: Json
      }
      fn_reverter_cancelamento_extrato: {
        Args: { p_extrato_id: string }
        Returns: Json
      }
      fn_reverter_desconsideracao_extrato: {
        Args: { p_extrato_id: string }
        Returns: string
      }
      fn_safra_sugerida: {
        Args: { p_cliente_id: string; p_competencia: string; p_escopo: string }
        Returns: string
      }
      fn_saldo_inicial_pasto: {
        Args: {
          p_ano: number
          p_categoria_codigo: string
          p_fazenda_id: string
          p_mes: number
        }
        Returns: {
          peso_medio_kg: number
          quantidade: number
        }[]
      }
      fn_split_do_lancamento: {
        Args: { p_lancamento_id: string }
        Returns: Json
      }
      fn_sugestoes_extrato: {
        Args: {
          p_ate: string
          p_cliente_id: string
          p_conta_bancaria_id: string
          p_de: string
        }
        Returns: {
          ambiguo: boolean
          data_movimento: string
          descricao: string
          documento: string
          estado: string
          extrato_id: string
          pre_marcado: boolean
          score: number
          situacao: string
          sugestao_delta_dias: number
          sugestao_delta_valor: string
          sugestao_descricao: string
          sugestao_favorecido: string
          sugestao_id: string
          sugestao_status: string
          sugestao_valor: string
          valor: string
          valor_aberto: string
          valor_conciliado: string
        }[]
      }
      fn_transferencia_aplicar: {
        Args: {
          p_conta_outra_id: string
          p_lancamento_id: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_transferencia_de_extratos: {
        Args: { p_entrada: string; p_saida: string; p_simular?: boolean }
        Returns: Json
      }
      fn_transferencia_segunda_ponta: {
        Args: { p_extrato: string; p_lancamento: string; p_simular?: boolean }
        Returns: Json
      }
      fn_transferencia_unir: {
        Args: { p_entrada_id: string; p_saida_id: string; p_simular?: boolean }
        Returns: Json
      }
      fn_transferencias_espelhadas: {
        Args: { p_ano_mes: string; p_cliente_id: string }
        Returns: Json
      }
      fn_transferencias_meia_ponta: {
        Args: { p_ano_mes: string; p_cliente_id: string }
        Returns: Json
      }
      fn_transferencias_sugeridas: {
        Args: { p_ano_mes: string; p_cliente_id: string }
        Returns: Json
      }
      fn_transferir_vinculo_extrato: {
        Args: {
          p_extrato_destino: string
          p_extrato_origem: string
          p_lancamento_id: string
          p_valor_aplicado?: number
        }
        Returns: Json
      }
      fn_uso_operacional_mes: {
        Args: { p_ano_mes: string; p_fazenda_id: string }
        Returns: {
          fechamento_pasto_id: string
          pasto_id: string
          uso_operacional: string
          uso_operacional_origem: string
        }[]
      }
      fn_vendas_graos: {
        Args: { p_cliente: string; p_cultura: string; p_safra_id: string }
        Returns: Json
      }
      fn_vincular_exatos_mes: {
        Args: {
          p_ate: string
          p_cliente_id: string
          p_conta_bancaria_id: string
          p_de: string
          p_simular?: boolean
        }
        Returns: Json
      }
      fn_vincular_extrato_lancamento: {
        Args: {
          p_dupla_ponta?: boolean
          p_extrato_id: string
          p_lancamento_id: string
          p_valor_aplicado?: number
        }
        Returns: Json
      }
      fn_vincular_grupo_conciliacao: {
        Args: {
          p_extrato_id: string
          p_lancamentos: string[]
          p_motivo?: string
          p_valores?: number[]
        }
        Returns: Json
      }
      fn_ws_candidatos_financeiros: {
        Args: { p_extrato_id: string }
        Returns: Json
      }
      fn_ws_conciliacao: {
        Args: { p_id: string; p_tipo: string }
        Returns: Json
      }
      fn_zoot_cache_buracos: {
        Args: { p_cliente: string }
        Returns: {
          ano: number
          fazenda: string
          fazenda_id: string
          meses: string
          tipo: string
        }[]
      }
      fn_zoot_cache_ensure: {
        Args: { p_ano: number; p_cliente_id: string }
        Returns: undefined
      }
      fn_zoot_cache_has_gap: {
        Args: { p_ano: number; p_cliente_id: string }
        Returns: boolean
      }
      fn_zoot_cache_rebuild: {
        Args: { p_ano: number; p_cliente_id: string }
        Returns: undefined
      }
      fn_zoot_cache_reconstruir_sujos: { Args: never; Returns: number }
      fn_zoot_categoria_mensal: {
        Args: { p_ano: number; p_cenario?: string; p_fazenda_id: string }
        Returns: {
          ano: number
          ano_mes: string
          cab_abate: number
          cab_compra: number
          cab_consumo: number
          cab_morte: number
          cab_nascimento: number
          cab_transf_entrada: number
          cab_transf_saida: number
          cab_venda: number
          cab_venda_pe: number
          categoria_codigo: string
          categoria_id: string
          categoria_nome: string
          cenario: string
          cliente_id: string
          dias_mes: number
          entradas_externas: number
          evol_cat_entrada: number
          evol_cat_saida: number
          fazenda_id: string
          fonte_oficial_mes: string
          gmd: number
          mes: number
          ordem_exibicao: number
          peso_abate: number
          peso_carcaca_abate: number
          peso_compra: number
          peso_consumo: number
          peso_entradas_externas: number
          peso_evol_cat_entrada: number
          peso_evol_cat_saida: number
          peso_medio_final: number
          peso_medio_inicial: number
          peso_morte: number
          peso_nascimento: number
          peso_saidas_externas: number
          peso_total_final: number
          peso_total_inicial: number
          peso_transf_entrada: number
          peso_transf_saida: number
          peso_venda: number
          peso_venda_pe: number
          producao_biologica: number
          saidas_externas: number
          saldo_final: number
          saldo_inicial: number
          saldo_p1: number
          saldo_sistema: number
        }[]
      }
      gerar_snapshot_area: {
        Args: {
          p_ano_mes: string
          p_fazenda_id: string
          p_fechado_por?: string
        }
        Returns: string
      }
      get_anos_financeiro_v2: {
        Args: { p_cliente_id: string }
        Returns: {
          ano: number
        }[]
      }
      get_anos_lancamentos: {
        Args: { p_cliente_id: string }
        Returns: {
          ano: number
        }[]
      }
      get_status_pilares_ano: {
        Args: { p_ano: number; p_cliente_id: string }
        Returns: {
          ano_mes: string
          fazenda_id: string
          fazenda_nome: string
          p1: string
          p2: string
        }[]
      }
      get_status_pilares_fechamento: {
        Args: { _ano_mes: string; _fazenda_id: string }
        Returns: Json
      }
      get_user_cliente_id: { Args: { _user_id?: string }; Returns: string }
      get_user_cliente_ids: { Args: { _user_id?: string }; Returns: string[] }
      get_user_perfil: {
        Args: { _cliente_id: string; _user_id: string }
        Returns: Database["public"]["Enums"]["perfil_acesso"]
      }
      is_admin_agroinblue: { Args: { _user_id?: string }; Returns: boolean }
      is_cliente_member: {
        Args: { _cliente_id: string; _user_id: string }
        Returns: boolean
      }
      is_fazenda_member: {
        Args: { _fazenda_id: string; _user_id: string }
        Returns: boolean
      }
      oc_acrescentar_parcelas: {
        Args: {
          p_compromisso_id: string
          p_operacao_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_adotar_movimentacao: {
        Args: {
          p_cliente_id: string
          p_lancamento_id: string
          p_lote_id: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_adotar_titulo_financeiro: {
        Args: {
          p_componente?: string
          p_descricao?: string
          p_financeiro_lancamento_id: string
          p_motivo?: string
          p_natureza?: string
          p_operacao_id: string
          p_quantidade_parcelas?: number
          p_sequencia_parcela?: number
        }
        Returns: Json
      }
      oc_ajustar_valor_compromisso: {
        Args: {
          p_cliente_id: string
          p_compromisso_id: string
          p_motivo: string
          p_novo_valor: number
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_alterar_parcela_programacao: {
        Args: {
          p_cliente_id: string
          p_conta_bancaria_id?: string
          p_forma?: string
          p_operacao_id: string
          p_parcela_id: string
          p_vencimento?: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_alterar_parcelas: {
        Args: {
          p_cliente_id: string
          p_operacao_id: string
          p_parcelas: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_cancelar: {
        Args: {
          p_cliente_id: string
          p_motivo: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_cancelar_compromisso: {
        Args: {
          p_cliente_id: string
          p_compromisso_id: string
          p_estorno_id?: string
          p_motivo: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_cancelar_obrigacao: {
        Args: { p_cliente_id: string; p_motivo: string; p_parte_id: string }
        Returns: Json
      }
      oc_cancelar_programacao: {
        Args: {
          p_cliente_id: string
          p_estorno_id?: string
          p_motivo: string
          p_operacao_id: string
          p_programacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_cancelar_rol: { Args: { p_operacao_id: string }; Returns: Json }
      oc_candidatas_vinculo: {
        Args: { p_janela_dias?: number; p_lancamento_id: string }
        Returns: Json
      }
      oc_confirmar: {
        Args: {
          p_cliente_id: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_conta_corrente: { Args: { p_operacao_id: string }; Returns: Json }
      oc_conta_corrente_lote: {
        Args: { p_cliente_id: string; p_operacao_ids: string[] }
        Returns: Json
      }
      oc_criar_compromisso: {
        Args: {
          p_operacao_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_criar_do_legado: {
        Args: {
          p_cliente_id: string
          p_criterio_valor: string
          p_dados: Json
          p_recebimentos: string[]
          p_saidas: Json
          p_simular?: boolean
          p_valor_outro: number
        }
        Returns: Json
      }
      oc_criar_do_legado_sugestoes: {
        Args: { p_recebimentos: string[] }
        Returns: Json
      }
      oc_criar_rascunho: {
        Args: { p_cliente_id: string; p_payload: Json }
        Returns: Json
      }
      oc_derivar_status: {
        Args: { p_cliente_id: string; p_operacao_id: string }
        Returns: Json
      }
      oc_desfazer_compromisso: {
        Args: {
          p_compromisso_id: string
          p_motivo: string
          p_operacao_id: string
          p_simular?: boolean
          p_versao: number
        }
        Returns: Json
      }
      oc_desfazer_explicacao: {
        Args: {
          p_motivo: string
          p_operacao_id: string
          p_parte_id: string
          p_simular?: boolean
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_desvincular_lancamento: {
        Args: {
          p_lancamento_id: string
          p_motivo: string
          p_operacao_id: string
          p_plano_conta_id?: string
          p_simular?: boolean
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_desvincular_movimentacao: {
        Args: {
          p_cliente_id: string
          p_motivo?: string
          p_movimentacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_documento_cancelar: {
        Args: { p_cliente_id: string; p_documento_id: string; p_motivo: string }
        Returns: Json
      }
      oc_documento_editar: {
        Args: {
          p_cliente_id: string
          p_documento_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_documento_registrar: {
        Args: { p_cliente_id: string; p_operacao_id: string; p_payload: Json }
        Returns: Json
      }
      oc_editar_dados_operacao: {
        Args: {
          p_cliente_id: string
          p_operacao_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_editar_negociacao: {
        Args: {
          p_cliente_id: string
          p_operacao_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_encerrar_entrega: {
        Args: {
          p_cliente_id: string
          p_motivo: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_estornar_liquidacao: {
        Args: {
          p_cliente_id: string
          p_liquidacao_id: string
          p_motivo: string
        }
        Returns: Json
      }
      oc_estornar_materializacao: {
        Args: {
          p_cliente_id: string
          p_estorno_id?: string
          p_motivo: string
          p_operacao_id: string
          p_parcela_id: string
          p_programacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_estornar_movimentacao: {
        Args: {
          p_cliente_id: string
          p_motivo: string
          p_movimentacao_id: string
        }
        Returns: Json
      }
      oc_estornar_recebimento: {
        Args: {
          p_cliente_id: string
          p_estorno_id?: string
          p_motivo: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_excluir_definitivamente: {
        Args: { p_cliente_id: string; p_motivo: string; p_operacao_id: string }
        Returns: Json
      }
      oc_excluir_lote: {
        Args: {
          p_cliente_id: string
          p_lote_id: string
          p_motivo: string
          p_operacao_id: string
          p_simular?: boolean
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_explicar_saldo: {
        Args: {
          p_lote_id: string
          p_motivo: string
          p_operacao_id: string
          p_plano_conta_id: string
          p_simular?: boolean
          p_tipo: string
          p_valor: number
          p_vencimento?: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_gerar_obrigacoes: {
        Args: {
          p_cliente_id: string
          p_operacao_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_lancar_pelo_modal: {
        Args: {
          p_componente: string
          p_dados_pagamento: string
          p_descricao: string
          p_documento: string
          p_favorecido_id: string
          p_forma: string
          p_natureza: string
          p_observacao: string
          p_operacao_id: string
          p_parcelas: Json
          p_plano_conta_id: string
          p_simular?: boolean
          p_versao: number
        }
        Returns: Json
      }
      oc_limpar_operacao_teste: {
        Args: { p_confirmacao: string; p_motivo: string; p_operacao_id: string }
        Returns: Json
      }
      oc_materializar_programacao: {
        Args: {
          p_operacao_id: string
          p_parcela_id: string
          p_programacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_migrar_para_conta_corrente: {
        Args: { p_operacao_id: string; p_simular?: boolean }
        Returns: Json
      }
      oc_programar_compromisso: {
        Args: {
          p_compromisso_id: string
          p_operacao_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_programar_recebimento: {
        Args: {
          p_conta_bancaria_id?: string
          p_operacao_id: string
          p_simular?: boolean
          p_valor: number
          p_vencimento: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_reabrir: {
        Args: {
          p_cliente_id: string
          p_motivo: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_reabrir_entrega: {
        Args: {
          p_cliente_id: string
          p_motivo: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_reabrir_para_estorno: {
        Args: {
          p_cliente_id: string
          p_motivo: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_reabrir_para_reconciliacao: {
        Args: {
          p_cliente_id: string
          p_motivo: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_receber_lotes: {
        Args: {
          p_cliente_id: string
          p_operacao_id: string
          p_recebimentos: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_recebimentos_vinculaveis: {
        Args: { p_operacao_id: string }
        Returns: {
          conciliado: boolean
          conta_bancaria_id: string
          data: string
          descricao: string
          favorecido_id: string
          lancamento_id: string
          mesmo_favorecido: boolean
          status_transacao: string
          subcentro: string
          valor: number
        }[]
      }
      oc_reclassificar_item: {
        Args: {
          p_componente?: string
          p_compromisso_id: string
          p_motivo?: string
          p_plano_conta_id: string
          p_simular?: boolean
        }
        Returns: Json
      }
      oc_registrar_liquidacao: {
        Args: { p_cliente_id: string; p_operacao_id: string; p_payload: Json }
        Returns: Json
      }
      oc_registrar_movimentacao: {
        Args: {
          p_categoria: string
          p_cliente_id: string
          p_data: string
          p_lote_id: string
          p_observacao: string
          p_operacao_id: string
          p_peso_medio_kg: number
          p_peso_total_kg: number
          p_quantidade: number
        }
        Returns: Json
      }
      oc_reprogramar_compromisso_do_lote: {
        Args: {
          p_cliente_id: string
          p_lote_id: string
          p_motivo: string
          p_operacao_id: string
          p_simular?: boolean
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_revalorar_lote: {
        Args: {
          p_cliente_id: string
          p_lote_id: string
          p_motivo: string
          p_novo_valor: number
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_saidas_adotaveis: {
        Args: { p_lote_id: string; p_operacao_id: string }
        Returns: {
          categoria: string
          created_at: string
          data: string
          lancamento_id: string
          origem_registro: string
          peso_medio_kg: number
          quantidade: number
          valor_total: number
        }[]
      }
      oc_salvar_abate: {
        Args: {
          p_cenario: string
          p_cliente_id: string
          p_lotes: Json
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_salvar_boitel: {
        Args: {
          p_cenario: string
          p_cliente_id: string
          p_operacao_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_salvar_lotes: {
        Args: {
          p_cliente_id: string
          p_lotes: Json
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_salvar_rascunho: {
        Args: {
          p_cliente_id: string
          p_operacao_id: string
          p_payload: Json
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_sincronizar: {
        Args: {
          p_cliente_id: string
          p_operacao_id: string
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_sincronizar_entregas: {
        Args: {
          p_operacao_id: string
          p_simular?: boolean
          p_versao_esperada: number
        }
        Returns: Json
      }
      oc_sincronizar_liquidacao_de_financeiro: {
        Args: { p_financeiro_lancamento_id: string }
        Returns: undefined
      }
      oc_vincular_lancamento: {
        Args: {
          p_componente: string
          p_compromisso_id?: string
          p_criar_novo?: boolean
          p_lancamento_id: string
          p_motivo: string
          p_operacao_id: string
          p_parcela_id?: string
          p_simular?: boolean
          p_versao_esperada: number
        }
        Returns: Json
      }
      provisionar_cliente: {
        Args: { p_nome: string; p_slug: string }
        Returns: {
          cliente_id: string
          fazenda_id: string
          membro_id: string
        }[]
      }
      reabrir_pilar_fechamento: {
        Args: {
          _ano_mes: string
          _fazenda_id: string
          _motivo?: string
          _pilar: string
          _usuario_id?: string
        }
        Returns: Json
      }
      refresh_zoot_cache:
        | { Args: { p_ano: number; p_fazenda_id: string }; Returns: undefined }
        | {
            Args: { p_ano: number; p_cenario: string; p_fazenda_id: string }
            Returns: undefined
          }
        | {
            Args: { p_ano: number; p_fazenda_id: string; p_mes: number }
            Returns: undefined
          }
      resolve_transfer_destination_fazenda: {
        Args: { _destino_nome: string; _origem_fazenda_id: string }
        Returns: string
      }
      resolver_nome_usuario: { Args: { p_user_id: string }; Returns: string }
      shares_fazenda: {
        Args: { _target_user_id: string; _viewer_id: string }
        Returns: boolean
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      tenant_ok: { Args: { _cliente: string }; Returns: boolean }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      origem_apontamento_enum:
        | "excel_historico"
        | "excel_operacional"
        | "manual"
        | "ajuste_operacional"
        | "programado"
        | "ofx_direto"
        | "financiamento"
        | "zoot"
      perfil_acesso:
        | "admin_agroinblue"
        | "gestor_cliente"
        | "financeiro"
        | "campo"
        | "leitura"
      snapshot_status: "vigente" | "substituido" | "invalidado"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      origem_apontamento_enum: [
        "excel_historico",
        "excel_operacional",
        "manual",
        "ajuste_operacional",
        "programado",
        "ofx_direto",
        "financiamento",
        "zoot",
      ],
      perfil_acesso: [
        "admin_agroinblue",
        "gestor_cliente",
        "financeiro",
        "campo",
        "leitura",
      ],
      snapshot_status: ["vigente", "substituido", "invalidado"],
    },
  },
} as const
