import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Servicio = Database['public']['Tables']['servicios']['Row'];
type ServicioInsert = Database['public']['Tables']['servicios']['Insert'];
type ServicioUpdate = Database['public']['Tables']['servicios']['Update'];

async function logAudit(entidad: string, entidad_id: string, accion: 'CREATE' | 'UPDATE' | 'DELETE', payload: any) {
  const { data: { user } } = await supabase.auth.getUser();

  await supabase.from('audit_log').insert({
    entidad,
    entidad_id,
    accion,
    payload,
    user_id: user?.id
  });
}

export const serviciosService = {
  async getAll(incluirInactivos = false) {
    let query = supabase
      .from('servicios')
      .select('*')
      .order('nombre', { ascending: true });

    if (!incluirInactivos) {
      query = query.eq('activo', true);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data as Servicio[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('servicios')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as Servicio | null;
  },

  async create(servicio: Omit<ServicioInsert, 'id' | 'creado_en'>) {
    const { data, error } = await supabase
      .from('servicios')
      .insert(servicio)
      .select()
      .single();

    if (error) throw error;

    await logAudit('servicios', data.id, 'CREATE', servicio);

    return data as Servicio;
  },

  async update(id: string, servicio: ServicioUpdate) {
    const { data, error } = await supabase
      .from('servicios')
      .update(servicio)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await logAudit('servicios', id, 'UPDATE', servicio);

    return data as Servicio;
  },

  async deactivate(id: string) {
    const { data, error } = await supabase
      .from('servicios')
      .update({ activo: false })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Servicio;
  }
};
