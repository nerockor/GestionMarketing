import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Pago = Database['public']['Tables']['pagos_cliente']['Row'];
type PagoInsert = Database['public']['Tables']['pagos_cliente']['Insert'];
type PagoUnidadDetalle = Database['public']['Tables']['pagos_unidades_detalle']['Row'];
type PagoUnidadDetalleInsert = Database['public']['Tables']['pagos_unidades_detalle']['Insert'];

interface PagoConDetalles extends Pago {
  pagos_unidades_detalle?: PagoUnidadDetalle[];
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

export const pagosService = {
  async create(pago: Omit<PagoInsert, 'id' | 'creado_en' | 'creado_por'>) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('pagos_cliente')
      .insert({
        ...pago,
        creado_por: user?.id
      })
      .select()
      .single();

    if (error) throw error;

    await logAudit('pagos_cliente', data.id, 'CREATE', pago);

    return data as Pago;
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('pagos_cliente')
      .select(`
        *,
        pagos_unidades_detalle(*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as PagoConDetalles | null;
  },

  async getByCliente(clienteId: string) {
    const { data, error } = await supabase
      .from('pagos_cliente')
      .select(`
        *,
        pagos_unidades_detalle(*)
      `)
      .eq('cliente_id', clienteId)
      .order('fecha_pago', { ascending: false });

    if (error) throw error;
    return data as PagoConDetalles[];
  },

  async createUnidadDetalle(detalle: Omit<PagoUnidadDetalleInsert, 'id'>) {
    const { data, error } = await supabase
      .from('pagos_unidades_detalle')
      .insert(detalle)
      .select()
      .single();

    if (error) throw error;
    return data as PagoUnidadDetalle;
  },

  async createUnidadesDetalles(pagoId: string, detalles: Array<Omit<PagoUnidadDetalleInsert, 'id' | 'pago_id'>>) {
    const detallesConPagoId = detalles.map(d => ({
      ...d,
      pago_id: pagoId
    }));

    const { data, error } = await supabase
      .from('pagos_unidades_detalle')
      .insert(detallesConPagoId)
      .select();

    if (error) throw error;
    return data as PagoUnidadDetalle[];
  },

  async uploadComprobante(file: File): Promise<string> {
    const { storageService } = await import('./storage.service');
    return storageService.uploadFile('comprobantes', 'pagos', file);
  }
};
