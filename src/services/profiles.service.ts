import { supabase } from '../lib/supabase';

export interface Profile {
  id: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  creado_en: string;
}

export interface ProfilePermission {
  profile_id: string;
  permission_key: string;
  allowed: boolean;
}

export interface ProfileWithPermissions extends Profile {
  permissions: ProfilePermission[];
}

export const AVAILABLE_PERMISSIONS = [
  { key: 'proveedores_view', label: 'Proveedores - Ver', module: 'Compras' },
  { key: 'proveedores_write', label: 'Proveedores - Editar', module: 'Compras' },
  { key: 'pedidos_view', label: 'Pedidos - Ver', module: 'Compras' },
  { key: 'pedidos_write', label: 'Pedidos - Editar', module: 'Compras' },
  { key: 'clientes_view', label: 'Clientes - Ver', module: 'Clientes' },
  { key: 'clientes_write', label: 'Clientes - Editar', module: 'Clientes' },
  { key: 'servicios_view', label: 'Servicios - Ver', module: 'Clientes' },
  { key: 'servicios_write', label: 'Servicios - Editar', module: 'Clientes' },
  { key: 'contratos_view', label: 'Contratos - Ver', module: 'Clientes' },
  { key: 'contratos_write', label: 'Contratos - Editar', module: 'Clientes' },
  { key: 'cobros_view', label: 'Cobros - Ver', module: 'Cobros' },
  { key: 'cobros_write', label: 'Cobros - Editar', module: 'Cobros' },
  { key: 'admin_panel', label: 'Panel Admin - Acceso', module: 'Admin' },
];

class ProfilesService {
  async getAll(): Promise<Profile[]> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('nombre');

    if (error) throw error;
    return data || [];
  }

  async getById(id: string): Promise<ProfileWithPermissions> {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (profileError) throw profileError;

    const { data: permissions, error: permissionsError } = await supabase
      .from('profile_permissions')
      .select('*')
      .eq('profile_id', id);

    if (permissionsError) throw permissionsError;

    return {
      ...profile,
      permissions: permissions || [],
    };
  }

  async create(profileData: { nombre: string; descripcion?: string; activo?: boolean }): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        nombre: profileData.nombre,
        descripcion: profileData.descripcion || null,
        activo: profileData.activo !== undefined ? profileData.activo : true,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async update(id: string, profileData: { nombre?: string; descripcion?: string; activo?: boolean }): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .update(profileData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  async updatePermissions(profileId: string, permissions: { permission_key: string; allowed: boolean }[]): Promise<void> {
    const { error: deleteError } = await supabase
      .from('profile_permissions')
      .delete()
      .eq('profile_id', profileId);

    if (deleteError) throw deleteError;

    const permissionsToInsert = permissions.filter(p => p.allowed);

    if (permissionsToInsert.length > 0) {
      const { error: insertError } = await supabase
        .from('profile_permissions')
        .insert(
          permissionsToInsert.map(p => ({
            profile_id: profileId,
            permission_key: p.permission_key,
            allowed: true,
          }))
        );

      if (insertError) throw insertError;
    }
  }

  async getPermissions(profileId: string): Promise<ProfilePermission[]> {
    const { data, error } = await supabase
      .from('profile_permissions')
      .select('*')
      .eq('profile_id', profileId);

    if (error) throw error;
    return data || [];
  }
}

export const profilesService = new ProfilesService();
