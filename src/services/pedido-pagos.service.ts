import { supabase } from '../lib/supabase';

export type MetodoPago = 'TRANSFERENCIA' | 'EFECTIVO' | 'TARJETA_CREDITO' | 'TARJETA_REGALOS' | 'MERCADOPAGO' | 'OTRO';
export type Moneda = 'ARS' | 'USD';

export interface PedidoPago {
  id: string;
  pedido_id: string;
  metodo_pago: MetodoPago;
  fecha_pago: string;
  importe: number | null;
  moneda: Moneda;
  comprobante_url: string | null;
  notas: string | null;
  creado_en: string;
  creado_por: string | null;
}

export interface CreatePedidoPagoRequest {
  pedido_id: string;
  metodo_pago: MetodoPago;
  fecha_pago: string;
  importe?: number;
  moneda?: Moneda;
  comprobante?: File;
  notas?: string;
}

class PedidoPagosService {
  async getByPedidoId(pedidoId: string): Promise<PedidoPago[]> {
    const { data, error } = await supabase
      .from('pedido_pagos')
      .select('*')
      .eq('pedido_id', pedidoId)
      .order('fecha_pago', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async create(request: CreatePedidoPagoRequest): Promise<PedidoPago> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuario no autenticado');

    let comprobanteUrl: string | null = null;

    if (request.comprobante) {
      const fileExt = request.comprobante.name.split('.').pop();
      const fileName = `${request.pedido_id}_pago_${Date.now()}.${fileExt}`;
      const filePath = `pagos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('comprobantes')
        .upload(filePath, request.comprobante);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('comprobantes')
        .getPublicUrl(filePath);

      comprobanteUrl = publicUrl;
    }

    const { data, error } = await supabase
      .from('pedido_pagos')
      .insert({
        pedido_id: request.pedido_id,
        metodo_pago: request.metodo_pago,
        fecha_pago: request.fecha_pago,
        importe: request.importe || null,
        moneda: request.moneda || 'ARS',
        comprobante_url: comprobanteUrl,
        notas: request.notas || null,
        creado_por: user.id,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async update(id: string, updates: Partial<CreatePedidoPagoRequest>): Promise<PedidoPago> {
    const { data, error } = await supabase
      .from('pedido_pagos')
      .update({
        metodo_pago: updates.metodo_pago,
        fecha_pago: updates.fecha_pago,
        importe: updates.importe,
        moneda: updates.moneda,
        notas: updates.notas,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<void> {
    const { data: pago } = await supabase
      .from('pedido_pagos')
      .select('comprobante_url')
      .eq('id', id)
      .single();

    if (pago?.comprobante_url) {
      const path = pago.comprobante_url.split('/').slice(-2).join('/');
      await supabase.storage.from('comprobantes').remove([path]);
    }

    const { error } = await supabase
      .from('pedido_pagos')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  async getSignedUrl(comprobanteUrl: string): Promise<string> {
    const path = comprobanteUrl.split('/').slice(-2).join('/');

    const { data, error } = await supabase.storage
      .from('comprobantes')
      .createSignedUrl(path, 3600);

    if (error) throw error;
    return data.signedUrl;
  }
}

export const pedidoPagosService = new PedidoPagosService();
