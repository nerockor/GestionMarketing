import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Pedido = Database['public']['Tables']['pedidos']['Row'];
type PedidoInsert = Database['public']['Tables']['pedidos']['Insert'];
type PedidoUpdate = Database['public']['Tables']['pedidos']['Update'];
type PedidoItem = Database['public']['Tables']['pedido_items']['Row'];
type PedidoItemInsert = Database['public']['Tables']['pedido_items']['Insert'];

export interface PedidoConRelaciones extends Pedido {
  proveedor?: { id: string; nombre: string } | null;
  categoria?: { id: string; nombre: string } | null;
  creador?: { id: string; nombre: string } | null;
  items?: PedidoItem[];
  adjuntos?: any[];
  facturas?: any[];
  pagos?: any[];
  has_factura?: boolean;
  has_pago?: boolean;
}

export type EstadoPedido = 'BORRADOR' | 'FACTURADO' | 'PAGADO' | 'ANULADO';
export type EstadoRecepcion = 'NO_RECIBIDO' | 'RECIBIDO';
export type MetodoPago = 'TRANSFERENCIA' | 'EFECTIVO' | 'TARJETA_CREDITO' | 'TARJETA_REGALOS';

export interface PedidoFilters {
  fechaDesde?: string;
  fechaHasta?: string;
  proveedorId?: string;
  categoriaId?: string;
  tipoComprobante?: string;
  estado?: EstadoPedido;
  estadoRecepcion?: EstadoRecepcion;
  moneda?: string;
  conAdjunto?: boolean;
  conFactura?: boolean;
  conPago?: boolean;
}

export const pedidosService = {
  async getAll(filters?: PedidoFilters) {
    let query = supabase
      .from('pedidos_list_view')
      .select(`
        *,
        proveedor:proveedores!inner(id, nombre),
        categoria:categorias!inner(id, nombre),
        creador:users_profile!pedidos_creado_por_profile_fkey(id, nombre)
      `)
      .order('fecha_compra', { ascending: false });

    if (filters?.fechaDesde) {
      query = query.gte('fecha_compra', filters.fechaDesde);
    }

    if (filters?.fechaHasta) {
      query = query.lte('fecha_compra', filters.fechaHasta);
    }

    if (filters?.proveedorId) {
      query = query.eq('proveedor_id', filters.proveedorId);
    }

    if (filters?.categoriaId) {
      query = query.eq('categoria_id', filters.categoriaId);
    }

    if (filters?.tipoComprobante) {
      query = query.eq('tipo_comprobante', filters.tipoComprobante);
    }

    if (filters?.estado) {
      query = query.eq('estado', filters.estado);
    }

    if (filters?.moneda) {
      query = query.eq('moneda', filters.moneda);
    }

    if (filters?.estadoRecepcion) {
      query = query.eq('estado_recepcion', filters.estadoRecepcion);
    }

    if (filters?.conFactura !== undefined) {
      query = query.eq('has_factura', filters.conFactura);
    }

    if (filters?.conPago !== undefined) {
      query = query.eq('has_pago', filters.conPago);
    }

    const { data, error } = await query;

    if (error) throw error;

    if (filters?.conAdjunto !== undefined) {
      const pedidosIds = data.map((p: any) => p.id);
      const { data: adjuntos } = await supabase
        .from('adjuntos')
        .select('pedido_id')
        .in('pedido_id', pedidosIds);

      const pedidosConAdjunto = new Set(adjuntos?.map((a) => a.pedido_id) || []);

      return data.filter((p: any) =>
        filters.conAdjunto ? pedidosConAdjunto.has(p.id) : !pedidosConAdjunto.has(p.id)
      );
    }

    return data as PedidoConRelaciones[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('pedidos')
      .select(`
        *,
        proveedor:proveedores(id, nombre),
        categoria:categorias(id, nombre),
        creador:users_profile!pedidos_creado_por_profile_fkey(id, nombre),
        items:pedido_items(*),
        adjuntos(*),
        facturas:pedido_facturas(*),
        pagos:pedido_pagos(*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as PedidoConRelaciones | null;
  },

  async create(pedido: Omit<PedidoInsert, 'id' | 'creado_en' | 'creado_por' | 'total_calculado'>, items: Omit<PedidoItemInsert, 'id' | 'pedido_id'>[]) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: pedidoData, error: pedidoError } = await supabase
      .from('pedidos')
      .insert({
        ...pedido,
        creado_por: user?.id,
      })
      .select()
      .single();

    if (pedidoError) throw pedidoError;

    if (items.length > 0) {
      const itemsToInsert = items.map(item => ({
        ...item,
        pedido_id: pedidoData.id,
      }));

      const { error: itemsError } = await supabase
        .from('pedido_items')
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;
    }

    await supabase.from('audit_log').insert({
      entidad: 'pedidos',
      entidad_id: pedidoData.id,
      accion: 'CREATE',
      payload: { pedido: pedidoData, items },
      user_id: user?.id,
    });

    return pedidoData as Pedido;
  },

  async update(id: string, pedido: Partial<Omit<PedidoUpdate, 'id' | 'creado_en' | 'creado_por' | 'total_calculado'>>, items?: Omit<PedidoItemInsert, 'id' | 'pedido_id'>[]) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: pedidoData, error: pedidoError } = await supabase
      .from('pedidos')
      .update(pedido)
      .eq('id', id)
      .select()
      .single();

    if (pedidoError) throw pedidoError;

    if (items !== undefined) {
      await supabase.from('pedido_items').delete().eq('pedido_id', id);

      if (items.length > 0) {
        const itemsToInsert = items.map(item => ({
          ...item,
          pedido_id: id,
        }));

        const { error: itemsError } = await supabase
          .from('pedido_items')
          .insert(itemsToInsert);

        if (itemsError) throw itemsError;
      }
    }

    await supabase.from('audit_log').insert({
      entidad: 'pedidos',
      entidad_id: id,
      accion: 'UPDATE',
      payload: { pedido: pedidoData, items },
      user_id: user?.id,
    });

    return pedidoData as Pedido;
  },

  async changeEstado(id: string, estado: EstadoPedido) {
    return this.update(id, { estado });
  },

  async changeEstadoRecepcion(id: string, estadoRecepcion: EstadoRecepcion) {
    return this.update(id, { estado_recepcion: estadoRecepcion });
  },

  async anularPedido(id: string) {
    return this.update(id, { estado: 'ANULADO' });
  },

  async softDelete(id: string) {
    return this.update(id, { eliminado: true });
  },

  async restore(id: string) {
    return this.update(id, { eliminado: false });
  },

  async exportToCSV(filters?: PedidoFilters) {
    const pedidos = await this.getAll(filters);

    const rows = pedidos.map((p: any) => ({
      Fecha: p.fecha_compra,
      Proveedor: p.proveedor?.nombre || '',
      Categoría: p.categoria?.nombre || '',
      'Tipo Comprobante': p.tipo_comprobante,
      'Nro Comprobante': p.nro_comprobante || '',
      'Nro Factura': p.nro_factura || '',
      'Fecha Factura': p.fecha_factura || '',
      'Método de Pago': p.metodo_pago || '',
      'Fecha Pago': p.fecha_pago || '',
      Total: p.total_calculado,
      Moneda: p.moneda,
      Estado: p.estado,
      'Estado Recepción': p.estado_recepcion || '',
      Observaciones: p.observaciones || '',
      'Creado por': p.creador?.nombre || '',
    }));

    const headers = Object.keys(rows[0] || {});
    const csv = [
      headers.join(','),
      ...rows.map(row => headers.map(h => `"${row[h as keyof typeof row] || ''}"`).join(',')),
    ].join('\n');

    return csv;
  },
};
