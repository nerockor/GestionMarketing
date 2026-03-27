import { supabase } from '../lib/supabase';

export interface UserProfile {
  id: string;
  nombre: string;
  email: string;
  rol: 'ADMIN' | 'EDITOR' | 'VIEWER';
  profile_id: string | null;
  creado_en: string;
}

export interface UserWithProfile extends UserProfile {
  profile_nombre?: string;
  permissions?: string[];
}

export interface CreateUserRequest {
  email: string;
  password: string;
  nombre: string;
  rol: 'ADMIN' | 'EDITOR' | 'VIEWER';
  profile_id?: string;
}

class UsersService {
  async getAll(): Promise<UserWithProfile[]> {
    const { data, error } = await supabase
      .from('users_profile')
      .select(`
        *,
        profiles:profile_id (
          nombre
        )
      `)
      .order('nombre');

    if (error) throw error;

    return (data || []).map((user: any) => ({
      ...user,
      profile_nombre: user.profiles?.nombre || null,
    }));
  }

  async getById(id: string): Promise<UserWithProfile> {
    const { data, error } = await supabase
      .from('users_profile')
      .select(`
        *,
        profiles:profile_id (
          nombre
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw error;

    if (data.profile_id) {
      const { data: permissions } = await supabase
        .from('profile_permissions')
        .select('permission_key')
        .eq('profile_id', data.profile_id)
        .eq('allowed', true);

      return {
        ...data,
        profile_nombre: data.profiles?.nombre || null,
        permissions: permissions?.map(p => p.permission_key) || [],
      };
    }

    return {
      ...data,
      profile_nombre: data.profiles?.nombre || null,
      permissions: [],
    };
  }

  async create(userData: CreateUserRequest): Promise<any> {
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;

    if (!token) {
      throw new Error('No hay sesión activa');
    }

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/crear-usuario`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Error al crear usuario');
    }

    return result.user;
  }

  async update(id: string, userData: { nombre?: string; rol?: string; profile_id?: string | null }): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('users_profile')
      .update(userData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('users_profile')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  async updateProfile(id: string, profileId: string | null): Promise<void> {
    const { error } = await supabase
      .from('users_profile')
      .update({ profile_id: profileId })
      .eq('id', id);

    if (error) throw error;
  }
}

export const usersService = new UsersService();
