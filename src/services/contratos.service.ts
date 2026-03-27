import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Contrato = Database['public']['Tables']['contratos_servicios']['Row'];
type ContratoInsert = Database['public']['Tables']['contratos_servicios']['Insert'];
type ContratoUpdate = Database['public']['Tables']['contratos_servicios']['Update'];

interface ContratoConRelaciones extends Contrato {
  clientes?: {
    id: string;
    nombre: string;
  };
  servicios?: {
    id: string;
    nombre: string;
  };
}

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

export const contratosService = {
  async getAll() {
    const { data, error } = await supabase
      .from('contratos_servicios')
      .select(`
        *,
        clientes(id, nombre),
        servicios(id, nombre)
      `)
      .order('fecha_inicio', { ascending: false });

    if (error) throw error;
    return data as ContratoConRelaciones[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('contratos_servicios')
      .select(`
        *,
        clientes(id, nombre),
        servicios(id, nombre)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as ContratoConRelaciones | null;
  },

  async getByCliente(clienteId: string) {
    const { data, error } = await supabase
      .from('contratos_servicios')
      .select(`
        *,
        servicios(id, nombre)
      `)
      .eq('cliente_id', clienteId)
      .order('fecha_inicio', { ascending: false });

    if (error) throw error;
    return data as ContratoConRelaciones[];
  },

  async create(contrato: Omit<ContratoInsert, 'id' | 'creado_en' | 'creado_por'>) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('contratos_servicios')
      .insert({
        ...contrato,
        creado_por: user?.id
      })
      .select()
      .single();

    if (error) throw error;

    await logAudit('contratos_servicios', data.id, 'CREATE', contrato);

    return data as Contrato;
  },

  async update(id: string, contrato: ContratoUpdate) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('contratos_servicios')
      .update({
        ...contrato,
        actualizado_por: user?.id,
        actualizado_en: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await logAudit('contratos_servicios', id, 'UPDATE', contrato);

    return data as Contrato;
  },

  async finalize(id: string) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('contratos_servicios')
      .update({
        estado: 'FINALIZADO',
        actualizado_por: user?.id,
        actualizado_en: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Contrato;
  }
};
