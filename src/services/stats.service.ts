import { supabase } from '../lib/supabase';
import { startOfMonth, endOfMonth, subDays, subMonths, format } from 'date-fns';

export const statsService = {
  async getKPIs(moneda: 'ARS' | 'USD' = 'ARS') {
    const now = new Date();
    const mesActualInicio = startOfMonth(now).toISOString();
    const mesActualFin = endOfMonth(now).toISOString();
    const ultimos30Dias = subDays(now, 30).toISOString();

    const { data: totalMes } = await supabase
      .from('pedidos')
      .select('total_calculado')
      .eq('moneda', moneda)
      .eq('eliminado', false)
      .neq('estado', 'ANULADO')
      .gte('fecha_compra', mesActualInicio)
      .lte('fecha_compra', mesActualFin);

    const { data: total30Dias } = await supabase
      .from('pedidos')
      .select('total_calculado')
      .eq('moneda', moneda)
      .eq('eliminado', false)
      .neq('estado', 'ANULADO')
      .gte('fecha_compra', ultimos30Dias);

    const { data: pedidosMes, count: countPedidosMes } = await supabase
      .from('pedidos')
      .select('*', { count: 'exact', head: true })
      .eq('eliminado', false)
      .neq('estado', 'ANULADO')
      .gte('fecha_compra', mesActualInicio)
      .lte('fecha_compra', mesActualFin);

    const gastoMes = totalMes?.reduce((sum, p) => sum + (p.total_calculado || 0), 0) || 0;
    const gasto30Dias = total30Dias?.reduce((sum, p) => sum + (p.total_calculado || 0), 0) || 0;
    const numPedidosMes = countPedidosMes || 0;
    const ticketPromedio = numPedidosMes > 0 ? gastoMes / numPedidosMes : 0;

    return {
      gastoMesActual: gastoMes,
      gastoUltimos30Dias: gasto30Dias,
      pedidosMes: numPedidosMes,
      ticketPromedio,
    };
  },

  async getGastoPorMes(meses: number = 12, moneda: 'ARS' | 'USD' = 'ARS') {
    const now = new Date();
    const datos = [];

    for (let i = meses - 1; i >= 0; i--) {
      const fecha = subMonths(now, i);
      const inicio = startOfMonth(fecha).toISOString();
      const fin = endOfMonth(fecha).toISOString();

      const { data } = await supabase
        .from('pedidos')
        .select('total_calculado')
        .eq('moneda', moneda)
        .eq('eliminado', false)
        .neq('estado', 'ANULADO')
        .gte('fecha_compra', inicio)
        .lte('fecha_compra', fin);

      const total = data?.reduce((sum, p) => sum + (p.total_calculado || 0), 0) || 0;

      datos.push({
        mes: format(fecha, 'MMM yyyy'),
        total,
      });
    }

    return datos;
  },

  async getGastoPorProveedor(limit: number = 10, moneda: 'ARS' | 'USD' = 'ARS') {
    const { data } = await supabase
      .from('pedidos')
      .select(`
        total_calculado,
        proveedor:proveedores(nombre)
      `)
      .eq('moneda', moneda)
      .eq('eliminado', false)
      .neq('estado', 'ANULADO');

    if (!data) return [];

    const gastoPorProveedor = data.reduce((acc: any, p: any) => {
      const nombre = p.proveedor?.nombre || 'Sin proveedor';
      if (!acc[nombre]) {
        acc[nombre] = 0;
      }
      acc[nombre] += p.total_calculado || 0;
      return acc;
    }, {});

    return Object.entries(gastoPorProveedor)
      .map(([nombre, total]) => ({ nombre, total }))
      .sort((a: any, b: any) => b.total - a.total)
      .slice(0, limit);
  },

  async getGastoPorCategoria(moneda: 'ARS' | 'USD' = 'ARS') {
    const { data } = await supabase
      .from('pedidos')
      .select(`
        total_calculado,
        categoria:categorias(nombre)
      `)
      .eq('moneda', moneda)
      .eq('eliminado', false)
      .neq('estado', 'ANULADO');

    if (!data) return [];

    const gastoPorCategoria = data.reduce((acc: any, p: any) => {
      const nombre = p.categoria?.nombre || 'Sin categoría';
      if (!acc[nombre]) {
        acc[nombre] = 0;
      }
      acc[nombre] += p.total_calculado || 0;
      return acc;
    }, {});

    return Object.entries(gastoPorCategoria)
      .map(([nombre, total]) => ({ nombre, total }))
      .sort((a: any, b: any) => b.total - a.total);
  },

  async getGastoPorTipoComprobante(moneda: 'ARS' | 'USD' = 'ARS') {
    const { data } = await supabase
      .from('pedidos')
      .select('total_calculado, tipo_comprobante')
      .eq('moneda', moneda)
      .eq('eliminado', false)
      .neq('estado', 'ANULADO');

    if (!data) return [];

    const gastoPorTipo = data.reduce((acc: any, p: any) => {
      const tipo = p.tipo_comprobante || 'Sin tipo';
      if (!acc[tipo]) {
        acc[tipo] = 0;
      }
      acc[tipo] += p.total_calculado || 0;
      return acc;
    }, {});

    return Object.entries(gastoPorTipo)
      .map(([nombre, total]) => ({ nombre, total }))
      .sort((a: any, b: any) => b.total - a.total);
  },
};
