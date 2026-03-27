import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Cliente = Database['public']['Tables']['clientes']['Row'];
type ClienteInsert = Database['public']['Tables']['clientes']['Insert'];
type ClienteUpdate = Database['public']['Tables']['clientes']['Update'];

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

export const clientesService = {
  async getAll(incluirInactivos = false) {
    let query = supabase
      .from('clientes')
      .select('*')
      .order('nombre', { ascending: true });

    if (!incluirInactivos) {
      query = query.eq('activo', true);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data as Cliente[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as Cliente | null;
  },

  async create(cliente: Omit<ClienteInsert, 'id' | 'creado_en' | 'creado_por'>) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('clientes')
      .insert({
        ...cliente,
        creado_por: user?.id
      })
      .select()
      .single();

    if (error) throw error;

    await logAudit('clientes', data.id, 'CREATE', cliente);

    return data as Cliente;
  },

  async update(id: string, cliente: ClienteUpdate) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('clientes')
      .update({
        ...cliente,
        actualizado_por: user?.id,
        actualizado_en: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await logAudit('clientes', id, 'UPDATE', cliente);

    return data as Cliente;
  },

  async deactivate(id: string) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('clientes')
      .update({
        activo: false,
        actualizado_por: user?.id,
        actualizado_en: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Cliente;
  }
};
