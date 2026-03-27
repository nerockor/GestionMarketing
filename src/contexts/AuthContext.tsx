import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Rol } from '../lib/database.types';

interface UserProfile {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  profile_id: string | null;
  activo: boolean;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  permissions: Set<string>;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isEditor: boolean;
  isViewer: boolean;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [permissions, setPermissions] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadUserProfile(session.user.id);
        } else {
          setProfile(null);
          setLoading(false);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('users_profile')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;

      if (data && !data.activo) {
        await supabase.auth.signOut();
        setProfile(null);
        setPermissions(new Set());
        throw new Error('Tu cuenta ha sido desactivada. Contacta al administrador.');
      }

      setProfile(data);

      if (data?.rol === 'ADMIN') {
        setPermissions(new Set([
          'proveedores_view', 'proveedores_write',
          'pedidos_view', 'pedidos_write',
          'clientes_view', 'clientes_write',
          'servicios_view', 'servicios_write',
          'contratos_view', 'contratos_write',
          'cobros_view', 'cobros_write',
          'admin_panel'
        ]));
      } else if (data?.profile_id) {
        const { data: profilePermissions } = await supabase
          .from('profile_permissions')
          .select('permission_key')
          .eq('profile_id', data.profile_id)
          .eq('allowed', true);

        setPermissions(new Set(profilePermissions?.map(p => p.permission_key) || []));
      } else {
        setPermissions(new Set());
      }
    } catch (error) {
      console.error('Error al cargar perfil:', error);
      setProfile(null);
      setPermissions(new Set());
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error };
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setPermissions(new Set());
  };

  const hasPermission = (permission: string): boolean => {
    if (profile?.rol === 'ADMIN') return true;
    return permissions.has(permission);
  };

  const value = {
    user,
    profile,
    permissions,
    loading,
    signIn,
    signOut,
    isAdmin: profile?.rol === 'ADMIN',
    isEditor: profile?.rol === 'EDITOR',
    isViewer: profile?.rol === 'VIEWER',
    hasPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
}
