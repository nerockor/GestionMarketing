import { supabase } from '../lib/supabase';

export interface UserProfile {
  id: string;
  nombre: string;
  email: string;
  rol: 'ADMIN' | 'EDITOR' | 'VIEWER';
  profile_id: string | null;
  activo: boolean;
  ultimo_acceso: string | null;
  created_at: string;
  profiles?: {
    id: string;
    nombre: string;
  };
}

export interface CreateUserData {
  email: string;
  password: string;
  nombre: string;
  rol: 'ADMIN' | 'EDITOR' | 'VIEWER';
  profile_id?: string;
}

export interface UpdateUserData {
  nombre?: string;
  rol?: 'ADMIN' | 'EDITOR' | 'VIEWER';
  profile_id?: string | null;
  activo?: boolean;
}

export interface UserPermissions {
  permission_name: string;
  can_read: boolean;
  can_write: boolean;
}

export const adminUsersService = {
  async getAllUsers(): Promise<UserProfile[]> {
    const { data, error } = await supabase
      .from('users_profile')
      .select(`
        id,
        nombre,
        email,
        rol,
        profile_id,
        activo,
        ultimo_acceso,
        created_at,
        profiles:profile_id(id, nombre)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getUserById(userId: string): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('users_profile')
      .select(`
        id,
        nombre,
        email,
        rol,
        profile_id,
        activo,
        ultimo_acceso,
        created_at,
        profiles:profile_id(id, nombre)
      `)
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  },

  async createUser(userData: CreateUserData): Promise<{ success: boolean; user?: any; error?: string }> {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/crear-usuario`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const result = await response.json();

      if (!response.ok) {
        return { success: false, error: result.error || 'Error al crear usuario' };
      }

      return { success: true, user: result.user };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Error desconocido' };
    }
  },

  async updateUser(userId: string, userData: UpdateUserData): Promise<void> {
    const { error } = await supabase
      .from('users_profile')
      .update(userData)
      .eq('id', userId);

    if (error) throw error;
  },

  async toggleUserStatus(userId: string, activo: boolean): Promise<void> {
    const { error } = await supabase
      .from('users_profile')
      .update({ activo })
      .eq('id', userId);

    if (error) throw error;
  },

  async getUserPermissions(userId: string): Promise<UserPermissions[]> {
    const { data: user } = await supabase
      .from('users_profile')
      .select('profile_id')
      .eq('id', userId)
      .single();

    if (!user?.profile_id) {
      return [];
    }

    const { data, error } = await supabase
      .from('profile_permissions')
      .select('permission_name, can_read, can_write')
      .eq('profile_id', user.profile_id)
      .order('permission_name');

    if (error) throw error;
    return data || [];
  },

  async deleteUser(userId: string): Promise<void> {
    const { error } = await supabase
      .from('users_profile')
      .delete()
      .eq('id', userId);

    if (error) throw error;
  },
};
