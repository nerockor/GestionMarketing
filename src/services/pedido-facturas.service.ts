import { supabase } from '../lib/supabase';

export type TipoFactura = 'FACTURA' | 'REMITO' | 'OTRO';

export interface PedidoFactura {
  id: string;
  pedido_id: string;
  tipo: TipoFactura;
  archivo_url: string;
  nombre_archivo: string | null;
  fecha_factura: string | null;
  nro_factura: string | null;
  creado_en: string;
  creado_por: string | null;
}

export interface CreatePedidoFacturaRequest {
  pedido_id: string;
  tipo?: TipoFactura;
  archivo: File;
  fecha_factura?: string;
  nro_factura?: string;
}

class PedidoFacturasService {
  async getByPedidoId(pedidoId: string): Promise<PedidoFactura[]> {
    const { data, error } = await supabase
      .from('pedido_facturas')
      .select('*')
      .eq('pedido_id', pedidoId)
      .order('creado_en', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async uploadFactura(request: CreatePedidoFacturaRequest): Promise<PedidoFactura> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuario no autenticado');

    const fileExt = request.archivo.name.split('.').pop();
    const fileName = `${request.pedido_id}_${Date.now()}.${fileExt}`;
    const filePath = `facturas/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('comprobantes')
      .upload(filePath, request.archivo);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('comprobantes')
      .getPublicUrl(filePath);

    const { data, error } = await supabase
      .from('pedido_facturas')
      .insert({
        pedido_id: request.pedido_id,
        tipo: request.tipo || 'FACTURA',
        archivo_url: publicUrl,
        nombre_archivo: request.archivo.name,
        fecha_factura: request.fecha_factura || null,
        nro_factura: request.nro_factura || null,
        creado_por: user.id,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<void> {
    const { data: factura } = await supabase
      .from('pedido_facturas')
      .select('archivo_url')
      .eq('id', id)
      .single();

    if (factura?.archivo_url) {
      const path = factura.archivo_url.split('/').slice(-2).join('/');
      await supabase.storage.from('comprobantes').remove([path]);
    }

    const { error } = await supabase
      .from('pedido_facturas')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  async getSignedUrl(archivoUrl: string): Promise<string> {
    const path = archivoUrl.split('/').slice(-2).join('/');

    const { data, error } = await supabase.storage
      .from('comprobantes')
      .createSignedUrl(path, 3600);

    if (error) throw error;
    return data.signedUrl;
  }
}

export const pedidoFacturasService = new PedidoFacturasService();
