import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { marcarAtividadeAgora, useSaidaPorInatividade } from '@/hooks/useSaidaPorInatividade';
import { AvisoDeInatividade } from '@/components/auth/AvisoDeInatividade';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  /** SEGURANCA-02 S2 (D4): encerra a sessão em TODOS os aparelhos (`scope: 'global'`). */
  signOutTodos: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  /* ACESSO-CONVITE-01 (D1): o `signUp` público saiu — o sistema é só por convite (o acesso nasce em Configurações › Acessos). */

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    /* SEGURANCA-02 S2: o login renova a atividade (a guardada pode ser de uma sessão parada há horas) */
    if (!error) marcarAtividadeAgora();
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const signOutTodos = async () => {
    await supabase.auth.signOut({ scope: 'global' });
  };

  /* SEGURANCA-02 S2 — a saída por inatividade e o teto de 12 h: ligados UMA vez, aqui (nenhuma tela decide sozinha) */
  const inatividade = useSaidaPorInatividade(session);

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signOut, signOutTodos }}>
      {children}
      <AvisoDeInatividade restanteMs={inatividade.avisoRestanteMs} onContinuar={inatividade.continuar} onSairAgora={inatividade.sairAgora} />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
