import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Factura = Database['public']['Tables']['facturas_cliente']['Row'];
type FacturaInsert = Database['public']['Tables']['facturas_cliente']['Insert'];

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

export const facturasService = {
  async create(factura: Omit<FacturaInsert, 'id' | 'creado_en' | 'creado_por'>) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('facturas_cliente')
      .insert({
        ...factura,
        creado_por: user?.id
      })
      .select()
      .single();

    if (error) throw error;

    await logAudit('facturas_cliente', data.id, 'CREATE', factura);

    return data as Factura;
  },

  async getByCliente(clienteId: string) {
    const { data, error } = await supabase
      .from('facturas_cliente')
      .select('*')
      .eq('cliente_id', clienteId)
      .order('fecha_emision', { ascending: false });

    if (error) throw error;
    return data as Factura[];
  },

  async uploadArchivo(file: File): Promise<string> {
    const { storageService } = await import('./storage.service');
    return storageService.uploadFile('comprobantes', 'facturas', file);
  }
};
