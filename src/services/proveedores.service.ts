import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Proveedor = Database['public']['Tables']['proveedores']['Row'];
type ProveedorInsert = Database['public']['Tables']['proveedores']['Insert'];
type ProveedorUpdate = Database['public']['Tables']['proveedores']['Update'];

export const proveedoresService = {
  async getAll(filters?: { search?: string; activo?: boolean | null }) {
    let query = supabase
      .from('proveedores')
      .select('*')
      .order('creado_en', { ascending: false });

    if (filters?.search) {
      query = query.or(
        `nombre.ilike.%${filters.search}%,contacto_nombre.ilike.%${filters.search}%,email.ilike.%${filters.search}%,cuit.ilike.%${filters.search}%`
      );
    }

    if (filters?.activo !== undefined && filters?.activo !== null) {
      query = query.eq('activo', filters.activo);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data as Proveedor[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('proveedores')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as Proveedor | null;
  },

  async create(proveedor: Omit<ProveedorInsert, 'id' | 'creado_en' | 'creado_por' | 'actualizado_en' | 'actualizado_por'>) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('proveedores')
      .insert({
        ...proveedor,
        creado_por: user?.id,
      })
      .select()
      .single();

    if (error) throw error;

    await supabase.from('audit_log').insert({
      entidad: 'proveedores',
      entidad_id: data.id,
      accion: 'CREATE',
      payload: data,
      user_id: user?.id,
    });

    return data as Proveedor;
  },

  async update(id: string, proveedor: Partial<Omit<ProveedorUpdate, 'id' | 'creado_en' | 'creado_por' | 'actualizado_en' | 'actualizado_por'>>) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('proveedores')
      .update({
        ...proveedor,
        actualizado_en: new Date().toISOString(),
        actualizado_por: user?.id,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await supabase.from('audit_log').insert({
      entidad: 'proveedores',
      entidad_id: id,
      accion: 'UPDATE',
      payload: data,
      user_id: user?.id,
    });

    return data as Proveedor;
  },

  async toggleActivo(id: string, activo: boolean) {
    return this.update(id, { activo });
  },
};
