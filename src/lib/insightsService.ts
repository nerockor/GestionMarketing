import { MOCK_PRODUCTS, MOCK_OFFERS, MOCK_FERIADOS, MOCK_AUMENTOS_LAB, ProductInsight, OfferInsight } from './mockInsightsData';

export interface CalculatedInsight extends ProductInsight {
  meses_stock: number;
  es_sobre_stock: boolean;
  es_faltante: boolean;
  es_corto_vencimiento: boolean;
  tiene_aumento_proximo: boolean;
  buenas_ventas: boolean;
  oferta_activa?: OfferInsight;
}

export interface TransferAnalysis {
  puede_ser_verde: boolean;
  puede_ser_azul: boolean;
  tiene_aumento_proximo: boolean;
  es_sobre_stock: boolean;
  es_corto_vencimiento: boolean;
  meses_stock: number;
  ventas_mes_anterior: number;
  razones: string[];
}

// ─── Sugerencia de producto para añadir a una oferta ───
export interface ProductSuggestion {
  producto: CalculatedInsight;
  razones: string[];
  prioridad: number; // 1-4, cuántas condiciones cumple
  condiciones: {
    tiene_transfer: boolean;
    feriado_proximo: string | null;
    aumento_lab: { fecha: string; porcentaje: number } | null;
    tiene_stock: boolean;
  };
}

// ─── Oportunidad (requiere 4 condiciones) ───
export interface Oportunidad {
  producto: CalculatedInsight;
  transfer: OfferInsight;
  feriado: { nombre: string; fecha: string; icono: string };
  aumento: { fecha: string; porcentaje: number };
  stock_disponible: number;
  razones: string[];
}

export const insightsService = {
  calcularMetricas: (p: ProductInsight) => {
    const promedioMensual = p.ventas_mes_anterior > 0 ? p.ventas_mes_anterior : 1;
    const mesesStock = parseFloat((p.stock_actual / promedioMensual).toFixed(1));
    const esSobreStock = mesesStock > 3;
    const esFaltante = mesesStock < 1;

    const hoy = new Date();
    const vencimiento = new Date(p.fecha_vencimiento);
    const diffDias = Math.ceil(Math.max(0, vencimiento.getTime() - hoy.getTime()) / (1000 * 3600 * 24));
    const esCortoVencimiento = diffDias < 180;

    let tieneAumentoProximo = false;
    if (p.proximo_aumento_fecha) {
      const aumento = new Date(p.proximo_aumento_fecha);
      const diffAumento = Math.ceil((aumento.getTime() - hoy.getTime()) / (1000 * 3600 * 24));
      tieneAumentoProximo = diffAumento > 0 && diffAumento < 60;
    }

    const buenasVentas = p.ventas_mes_anterior > 50;

    return { mesesStock, esSobreStock, esFaltante, esCortoVencimiento, tieneAumentoProximo, buenasVentas };
  },

  getAllInsights: (): CalculatedInsight[] => {
    return MOCK_PRODUCTS.map(p => {
      const m = insightsService.calcularMetricas(p);
      const oferta = MOCK_OFFERS.getAll().find(o => o.producto_id === p.id);

      return {
        ...p,
        meses_stock: m.mesesStock,
        es_sobre_stock: m.esSobreStock,
        es_faltante: m.esFaltante,
        es_corto_vencimiento: m.esCortoVencimiento,
        tiene_aumento_proximo: m.tieneAumentoProximo,
        buenas_ventas: m.buenasVentas,
        oferta_activa: oferta
      };
    });
  },

  // ─── Feriados próximos (dentro de 60 días) ───
  getProximosFeriados: () => {
    const hoy = new Date();
    return MOCK_FERIADOS.filter(f => {
      const fecha = new Date(f.fecha);
      const diff = Math.ceil((fecha.getTime() - hoy.getTime()) / (1000 * 3600 * 24));
      return diff > 0 && diff <= 60;
    });
  },

  // ─── Aumentos próximos por laboratorio ───
  getAumentoLab: (labId: string) => {
    const hoy = new Date();
    return MOCK_AUMENTOS_LAB.find(a => {
      if (a.laboratorio_id !== labId) return false;
      const fecha = new Date(a.fecha_aumento);
      const diff = Math.ceil((fecha.getTime() - hoy.getTime()) / (1000 * 3600 * 24));
      return diff > 0 && diff <= 60;
    }) || null;
  },

  /**
   * OPORTUNIDADES: Productos que cumplen las 4 condiciones simultáneas.
   * 1. Tiene transfer registrado con ese producto
   * 2. Hay un feriado/evento próximo relevante a la familia
   * 3. Hay aumento de precio próximo en ese laboratorio
   * 4. Tiene stock disponible (> 0)
   */
  getOportunidades: (): Oportunidad[] => {
    const insights = insightsService.getAllInsights();
    const allOffers = MOCK_OFFERS.getAll();
    const feriadosProximos = insightsService.getProximosFeriados();
    const oportunidades: Oportunidad[] = [];

    for (const insight of insights) {
      // Condición 1: ¿Tiene un Transfer?
      const transfer = allOffers.find(o => o.producto_id === insight.id && o.tipo_oferta === 'TRANSFER');
      if (!transfer) continue;

      // Condición 2: ¿Hay feriado próximo relevante a la familia del producto?
      const feriadoRelevante = feriadosProximos.find(f => f.familias_relevantes.includes(insight.familia));
      if (!feriadoRelevante) continue;

      // Condición 3: ¿Hay aumento próximo en ese laboratorio?
      const aumento = insightsService.getAumentoLab(insight.laboratorio_id);
      if (!aumento) continue;

      // Condición 4: ¿Tiene stock disponible?
      if (insight.stock_actual <= 0) continue;

      // ¡Cumple las 4 condiciones!
      const razones: string[] = [
        `📦 Transfer activo: ${transfer.nombre_promo}`,
        `${feriadoRelevante.icono} Feriado: ${feriadoRelevante.nombre} (${feriadoRelevante.fecha})`,
        `📈 Aumento ${aumento.porcentaje_estimado}% de ${insight.laboratorio} el ${aumento.fecha_aumento}`,
        `✅ Stock disponible: ${insight.stock_actual}u (${insight.meses_stock}m cobertura)`
      ];

      oportunidades.push({
        producto: insight,
        transfer,
        feriado: { nombre: feriadoRelevante.nombre, fecha: feriadoRelevante.fecha, icono: feriadoRelevante.icono },
        aumento: { fecha: aumento.fecha_aumento, porcentaje: aumento.porcentaje_estimado },
        stock_disponible: insight.stock_actual,
        razones
      });
    }

    return oportunidades;
  },

  /**
   * SUGERENCIAS POR OFERTA: Otros productos del mismo laboratorio o familia
   * que podrían añadirse a esta oferta, basándose en condiciones parciales.
   */
  getSugerenciasPorOferta: (ofertaId: string): ProductSuggestion[] => {
    const allOffers = MOCK_OFFERS.getAll();
    const oferta = allOffers.find(o => o.id === ofertaId);
    if (!oferta) return [];

    const productoOferta = MOCK_PRODUCTS.find(p => p.id === oferta.producto_id);
    if (!productoOferta) return [];

    const insights = insightsService.getAllInsights();
    const feriadosProximos = insightsService.getProximosFeriados();

    // Buscar productos del mismo laboratorio o familia que no están ya en esta oferta
    const productosRelacionados = insights.filter(i =>
      i.id !== productoOferta.id &&
      (i.laboratorio_id === productoOferta.laboratorio_id || i.familia === productoOferta.familia)
    );

    const sugerencias: ProductSuggestion[] = [];

    for (const prod of productosRelacionados) {
      // Ya tiene oferta propia? No sugerir
      const yaConOferta = allOffers.some(o => o.producto_id === prod.id && o.esta_activa);
      if (yaConOferta) continue;

      // Evaluar condiciones
      const tieneTransfer = allOffers.some(o => o.producto_id === prod.id && o.tipo_oferta === 'TRANSFER');
      const feriadoProximo = feriadosProximos.find(f => f.familias_relevantes.includes(prod.familia));
      const aumentoLab = insightsService.getAumentoLab(prod.laboratorio_id);
      const tieneStock = prod.stock_actual > 0;

      // Al menos 1 condición debe cumplirse para sugerir
      let prioridad = 0;
      const razones: string[] = [];

      if (tieneTransfer) { prioridad++; razones.push('Transfer activo'); }
      if (feriadoProximo) { prioridad++; razones.push(`${feriadoProximo.icono} ${feriadoProximo.nombre}`); }
      if (aumentoLab) { prioridad++; razones.push(`Aumento ${aumentoLab.porcentaje_estimado}%`); }
      if (tieneStock) { prioridad++; razones.push(`Stock: ${prod.stock_actual}u`); }

      if (prioridad === 0) continue;

      // Más razones de contexto
      if (prod.es_sobre_stock) razones.push(`⚠️ Sobre-stock (${prod.meses_stock}m)`);
      if (prod.es_corto_vencimiento) razones.push(`⏰ Vencimiento próximo`);
      if (prod.buenas_ventas) razones.push(`🔥 Alta rotación`);

      sugerencias.push({
        producto: prod,
        razones,
        prioridad,
        condiciones: {
          tiene_transfer: tieneTransfer,
          feriado_proximo: feriadoProximo ? feriadoProximo.nombre : null,
          aumento_lab: aumentoLab ? { fecha: aumentoLab.fecha_aumento, porcentaje: aumentoLab.porcentaje_estimado } : null,
          tiene_stock: tieneStock,
        }
      });
    }

    // Ordenar por prioridad descendente
    return sugerencias.sort((a, b) => b.prioridad - a.prioridad);
  },

  analyzeTransfer: (productoId: string): TransferAnalysis => {
    const producto = MOCK_PRODUCTS.find(p => p.id === productoId);
    if (!producto) {
      return {
        puede_ser_verde: false, puede_ser_azul: false,
        tiene_aumento_proximo: false, es_sobre_stock: false, es_corto_vencimiento: false,
        meses_stock: 0, ventas_mes_anterior: 0, razones: ['Producto no encontrado']
      };
    }

    const m = insightsService.calcularMetricas(producto);
    const razones: string[] = [];

    const puedeSerVerde = m.buenasVentas && !m.esSobreStock;
    if (puedeSerVerde) {
      razones.push(`🟢 Vendió ${producto.ventas_mes_anterior}u el mes pasado — buen candidato para Oferta Verde propia`);
    }

    const puedeSerAzul = m.esSobreStock || m.esCortoVencimiento;
    if (m.esSobreStock) {
      razones.push(`🔵 Sobre-stock (${m.mesesStock} meses) — podrías mejorarlo como Oferta Azul con regalos extra`);
    }
    if (m.esCortoVencimiento) {
      razones.push(`🔵 Vencimiento próximo — Oferta Azul para acelerar la rotación`);
    }

    if (m.tieneAumentoProximo) {
      razones.push(`⚠️ Aumento próximo el ${producto.proximo_aumento_fecha} — comunicar urgente`);
    }

    if (m.esFaltante) {
      razones.push(`📦 Stock bajo (${producto.stock_actual}u, ${m.mesesStock}m) — evaluar si conviene ofertar`);
    }

    if (razones.length === 0) {
      razones.push('✅ Sin alertas especiales — se puede registrar como Transfer estándar');
    }

    return {
      puede_ser_verde: puedeSerVerde,
      puede_ser_azul: puedeSerAzul,
      tiene_aumento_proximo: m.tieneAumentoProximo,
      es_sobre_stock: m.esSobreStock,
      es_corto_vencimiento: m.esCortoVencimiento,
      meses_stock: m.mesesStock,
      ventas_mes_anterior: producto.ventas_mes_anterior,
      razones
    };
  },

  getOpportunities: () => {
    return insightsService.getAllInsights().filter(i => !i.oferta_activa || !i.oferta_activa.esta_activa);
  },

  getCriticalAlerts: () => {
    return insightsService.getAllInsights().filter(i => i.es_sobre_stock || i.es_corto_vencimiento);
  },

  addOffer: (offer: OfferInsight) => {
    MOCK_OFFERS.add(offer);
  }
};
