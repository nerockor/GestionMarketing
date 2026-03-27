import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type CuentaPorCobrar = Database['public']['Tables']['cuentas_por_cobrar']['Row'];
type CuentaPorCobrarInsert = Database['public']['Tables']['cuentas_por_cobrar']['Insert'];
type CuentaPorCobrarUpdate = Database['public']['Tables']['cuentas_por_cobrar']['Update'];

interface CuentaConRelaciones extends CuentaPorCobrar {
  clientes?: {
    id: string;
    nombre: string;
  };
  servicios?: {
    id: string;
    nombre: string;
  };
  contratos_servicios?: {
    id: string;
    forma_cobro: string;
  };
  facturas_cliente?: {
    id: string;
    nro_factura: string | null;
    fecha_emision: string;
  } | null;
  pagos_cliente?: {
    id: string;
    fecha_pago: string;
    metodo: string;
  } | null;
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

export const cobrosService = {
  async getAll(filters?: {
    anio?: number;
    mes?: number;
    cliente_id?: string;
    servicio_id?: string;
    estado?: string;
  }) {
    let query = supabase
      .from('cuentas_por_cobrar')
      .select(`
        *,
        clientes(id, nombre),
        servicios(id, nombre),
        contratos_servicios(id, forma_cobro),
        facturas_cliente(id, nro_factura, fecha_emision),
        pagos_cliente(id, fecha_pago, metodo)
      `)
      .order('periodo_anio', { ascending: false })
      .order('periodo_mes', { ascending: false });

    if (filters?.anio) {
      query = query.eq('periodo_anio', filters.anio);
    }

    if (filters?.mes) {
      query = query.eq('periodo_mes', filters.mes);
    }

    if (filters?.cliente_id) {
      query = query.eq('cliente_id', filters.cliente_id);
    }

    if (filters?.servicio_id) {
      query = query.eq('servicio_id', filters.servicio_id);
    }

    if (filters?.estado) {
      query = query.eq('estado', filters.estado);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data as CuentaConRelaciones[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('cuentas_por_cobrar')
      .select(`
        *,
        clientes(id, nombre),
        servicios(id, nombre),
        contratos_servicios(id, forma_cobro),
        facturas_cliente(id, nro_factura, fecha_emision),
        pagos_cliente(id, fecha_pago, metodo)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as CuentaConRelaciones | null;
  },

  async update(id: string, cuenta: CuentaPorCobrarUpdate) {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('cuentas_por_cobrar')
      .update({
        ...cuenta,
        actualizado_por: user?.id,
        actualizado_en: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await logAudit('cuentas_por_cobrar', id, 'UPDATE', cuenta);

    return data as CuentaPorCobrar;
  },

  async vincularFactura(cuentaId: string, facturaId: string) {
    return this.update(cuentaId, {
      factura_id: facturaId,
      estado: 'FACTURADO'
    });
  },

  async vincularPago(cuentaId: string, pagoId: string) {
    return this.update(cuentaId, {
      pago_id: pagoId,
      estado: 'COBRADO'
    });
  },

  async anular(id: string, notas?: string) {
    return this.update(id, {
      estado: 'ANULADO',
      notas: notas || null
    });
  },

  async generarCuotas(anio: number, mes: number, mesesAdelante: number = 0) {
    const { data, error } = await supabase.rpc('generar_cuotas_contratos', {
      p_anio: anio,
      p_mes: mes,
      p_meses_adelante: mesesAdelante
    });

    if (error) throw error;

    await logAudit('cuentas_por_cobrar', 'bulk', 'CREATE', {
      anio,
      mes,
      meses_adelante: mesesAdelante,
      resultado: data
    });

    return data;
  },

  async marcarVencidas() {
    const hoy = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('cuentas_por_cobrar')
      .update({ estado: 'VENCIDO' })
      .eq('estado', 'PENDIENTE')
      .lt('fecha_vencimiento', hoy)
      .select();

    if (error) throw error;
    return data;
  }
};
