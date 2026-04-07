import { useEffect, useState, useCallback } from 'react';
import KanbanBoard from './components/KanbanBoard';
import SmartInsightsPanel from './components/SmartInsightsPanel';
import TransferFormModal from './components/TransferFormModal';
import { Info } from 'lucide-react';
import { insightsService } from '../../lib/insightsService';
import { OfferInsight, MOCK_PRODUCTS } from '../../lib/mockInsightsData';

// ─── Generador de ventas históricas locales ───
// Cada producto tiene una tendencia determinista basada en su ID
// para que siempre genere los mismos datos al seleccionarlo.
interface MockSalesRecord {
  productoId: string;
  month: number; // 1-12
  year: number;  // 2025 o 2026
  ingresos: number;
}

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateLocalSalesData(): MockSalesRecord[] {
  const records: MockSalesRecord[] = [];

  MOCK_PRODUCTS.forEach((prod, idx) => {
    const rng = seededRandom(idx * 1000 + 42);
    // Tendencia: 0=crecimiento, 1=caída, 2=estable (determinista por producto)
    // Forzamos caída (1) para CARDIOLOGICO según pedido del usuario
    const trend = prod.familia === 'CARDIOLOGICO' ? 1 : idx % 3;
    const baseQty = prod.ventas_mes_anterior || 50;

    for (let year = 2025; year <= 2026; year++) {
      const maxMonth = year === 2026 ? 4 : 12; // 2026 solo hasta Abril
      for (let month = 1; month <= maxMonth; month++) {
        let multiplier = 1.0;

        if (trend === 0) { // Crecimiento: 2026 sube vs 2025
          multiplier = year === 2026 ? 1.3 + rng() * 0.4 : 0.8 + rng() * 0.3;
        } else if (trend === 1) { // Caída: 2026 baja vs 2025
          multiplier = year === 2026 ? 0.5 + rng() * 0.3 : 1.0 + rng() * 0.3;
        } else { // Estable: variación mínima
          multiplier = 0.9 + rng() * 0.2;
        }

        // Estacionalidad: pico en Dic, bajón en Feb
        const seasonal = month === 12 ? 1.4 : month === 2 ? 0.7 : 1.0;
        const qty = Math.max(1, Math.floor(baseQty * multiplier * seasonal));
        const ingresos = qty * prod.precio_base;

        records.push({
          productoId: prod.id,
          month,
          year,
          ingresos
        });
      }
    }
  });

  return records;
}

// Generar datos una sola vez al cargar el módulo
const LOCAL_SALES_DATA = generateLocalSalesData();

export default function OfertasKanban() {
  const [heatMapData, setHeatMapData] = useState<any[]>([]);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [alertCategoryFilter, setAlertCategoryFilter] = useState<string | null>(null);
  const [alertTypeFilter, setAlertTypeFilter] = useState<string | null>(null);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedOffer, setSelectedOffer] = useState<any>(null);

  const handleCardSelect = (oferta: any) => {
    setSelectedOffer((prev: any) => prev?.id === oferta.id ? null : oferta);
  };

  const buildHeatMap = useCallback((productId?: string) => {
    // Filtrar registros según selección
    let sales = LOCAL_SALES_DATA;
    if (productId) {
      sales = sales.filter(s => s.productoId === productId);
    }

    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

    const processed = months.map((m, i) => {
      const monthNum = i + 1;

      const v2026 = sales
        .filter(s => s.year === 2026 && s.month === monthNum)
        .reduce((acc, curr) => acc + curr.ingresos, 0);

      const v2025 = sales
        .filter(s => s.year === 2025 && s.month === monthNum)
        .reduce((acc, curr) => acc + curr.ingresos, 0);

      let diff = 0;
      let status: 'up' | 'down' | 'neutral' = 'neutral';

      if (v2025 > 0) {
        diff = Math.round(((v2026 - v2025) / v2025) * 100);
      } else if (v2026 > 0) {
        diff = 100;
      }

      if (diff > 1) status = 'up';
      else if (diff < -1) status = 'down';

      // Para meses futuros de 2026 sin datos, marcar como neutral
      const isFutureMonth = monthNum > 4; // Solo tenemos hasta Abril 2026
      if (isFutureMonth && v2026 === 0 && productId) {
        status = 'neutral';
        diff = 0;
      }

      return {
        m,
        s: status,
        v: `${Math.abs(diff)}%`,
        c: status === 'up' ? 'bg-green-100 text-green-700' : status === 'down' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700',
        future: isFutureMonth && productId ? true : false
      };
    });

    setHeatMapData(processed);
  }, []);

  useEffect(() => {
    buildHeatMap(selectedOffer?.producto_id);
  }, [selectedOffer?.id, selectedOffer?.producto_id, buildHeatMap]);

  const handleNewOffer = (offer: OfferInsight) => {
    insightsService.addOffer(offer);
    setRefreshKey(k => k + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ofertas Activas</h1>
          <p className="text-slate-600">Gestiona el ciclo de vida de las ofertas comerciales</p>
        </div>
        <div className="flex gap-2">
          <button
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            onClick={() => setShowTransferModal(true)}
          >
            + Registrar Transfer
          </button>
        </div>
      </div>

      {/* Smart Insights - Barra horizontal expandible */}
      <SmartInsightsPanel 
        onFilterChange={setActiveFilter}
        activeFilter={activeFilter}
        alertCategoryFilter={alertCategoryFilter}
        setAlertCategoryFilter={setAlertCategoryFilter}
        alertTypeFilter={alertTypeFilter}
        setAlertTypeFilter={setAlertTypeFilter}
      />

      {/* Comparativa Mensual + Contexto de Oferta Seleccionada - Solo se muestra al seleccionar */}
      {selectedOffer && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
              Comparativa — {selectedOffer.producto?.nombre || selectedOffer.nombre_promo}
            </h3>
            <button
              onClick={() => setSelectedOffer(null)}
              className="text-xs text-slate-500 hover:text-slate-700 underline"
            >
              Cerrar detalle
            </button>
          </div>

          {/* Contexto de oferta seleccionada */}
          <>
            <div className="mb-4 p-3 rounded-lg bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 flex flex-wrap gap-4 items-center">
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase">Producto</span>
                <p className="text-sm font-bold text-slate-800">{selectedOffer.producto?.nombre || '—'}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase">Laboratorio</span>
                <p className="text-sm font-medium text-slate-700">{selectedOffer.producto?.laboratorio || '—'}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase">Tipo</span>
                <p className="text-sm font-medium text-slate-700">{selectedOffer.tipo_oferta || '—'}</p>
              </div>
              {selectedOffer.descuento > 0 && (
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Descuento</span>
                  <p className="text-sm font-bold text-green-600">-{selectedOffer.descuento}%</p>
                </div>
              )}
              {selectedOffer.obsequio && (
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Obsequio</span>
                  <p className="text-sm font-medium text-amber-700">{selectedOffer.obsequio}</p>
                </div>
              )}
              {selectedOffer.insight && (
                <>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Stock</span>
                    <p 
                      className={`text-sm font-bold ${selectedOffer.insight.es_sobre_stock ? 'text-amber-600' : selectedOffer.insight.es_faltante ? 'text-red-600' : 'text-slate-700'}`}
                      title={`${selectedOffer.insight.stock_actual} unidades físicas en stock y ${selectedOffer.insight.meses_stock} meses de cobertura estimada`}
                    >
                      {selectedOffer.insight.stock_actual}u ({selectedOffer.insight.meses_stock}m)
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Ventas/Mes</span>
                    <p className="text-sm font-bold text-slate-700" title="Promedio de unidades vendidas el mes anterior">
                      {selectedOffer.insight.ventas_mes_anterior}u
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* 💡 Ayuda Inteligente de Promoción */}
            {(() => {
              if (!selectedOffer?.insight) return null;
              const ins = selectedOffer.insight;
              const prod = selectedOffer.producto;
              
              const scaleUnits = selectedOffer.unidades_promo || 30;
              const totalValue = ins.precio_base * scaleUnits;
              const maxGiftValue = totalValue * 0.05;
              
              const hasAumento = !!ins.proximo_aumento_fecha;
              const isTransfer = selectedOffer.tipo_oferta === 'TRANSFER';

              const pastMonths = heatMapData.filter(m => !m.future);
              const lastMonth = pastMonths.length > 0 ? pastMonths[pastMonths.length - 1] : null;
              const isNegativeTrend = lastMonth && lastMonth.s === 'down';

              return (
                <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-amber-600">💡</span>
                    <h4 className="text-sm font-bold text-amber-900 uppercase tracking-tight">Asistente de Estrategia</h4>
                    <div className="group relative flex items-center cursor-help ml-1">
                      <Info className="w-4 h-4 text-amber-500 hover:text-amber-700 transition-colors" />
                      <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block w-72 p-3 bg-slate-800 text-white text-xs rounded-lg shadow-xl z-50">
                        <p className="font-bold mb-1 text-slate-200">¿Qué calcula este asistente?</p>
                        <ul className="space-y-1 text-slate-300">
                          <li><b>Valor Total:</b> Multiplica el Precio Base del Vademécum x la Escala Promocional ({scaleUnits}u).</li>
                          <li><b>Tope de Regalo:</b> Sugiere un límite estricto del <b className="text-amber-400">5%</b> sobre el total de la compra para proteger la rentabilidad.</li>
                          <li><b>Diagnóstico Clínico:</b> Lee el "Mapa de Calor" de ventas. Si la tendencia es negativa, sugiere la promoción como medida correctiva.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-amber-800 leading-relaxed">
                    <strong className="font-bold text-amber-900">{prod.nombre}</strong> es ideal para potenciar la oferta porque cumple con las condiciones óptimas. 
                    Al crear una escala de <strong>{scaleUnits} unidades</strong>, da un total de <strong>${totalValue.toLocaleString('es-AR')}</strong>. 
                    Podés obsequiar un regalo con un costo tope de <strong>${maxGiftValue.toLocaleString('es-AR')}</strong> (5% del total).
                  </p>
                  <p className="text-sm text-amber-800 mt-2 leading-relaxed">
                    Además, {hasAumento ? "como se viene un aumento de precio, " : ""}{isTransfer ? "y al aprovechar el formato Transfer, " : ""}para potenciar la salida de unidades 
                    podés juntarlo con otras variantes de la misma línea, o colocarlo en promo por categoría con otros <strong>{ins.familia}</strong>.
                    {' '}
                    {isNegativeTrend 
                      ? <em className="text-amber-700 font-medium">(Acción recomendada para revertir la tendencia bajista de los últimos meses).</em>
                      : <em className="text-amber-700 font-medium">(Con esto podemos consolidar la tendencia positiva actual).</em>
                    }
                  </p>
                </div>
              );
            })()}
          </>

          <div className="overflow-x-auto w-full custom-scrollbar pb-2">
            <div className="min-w-[800px] flex justify-between gap-2">
              {heatMapData.length > 0 ? heatMapData.map((mes, idx) => (
                <div key={idx} className={`flex-1 flex flex-col items-center gap-2 p-2 rounded-lg ${mes.future ? 'bg-slate-100/50' : 'bg-slate-50'}`}>
                  <span className={`text-xs font-medium ${mes.future ? 'text-slate-300' : 'text-slate-500'}`}>{mes.m}</span>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${mes.future ? 'bg-slate-100 text-slate-300' : mes.c}`}>
                    {mes.future ? '—' : mes.s === 'up' ? '↗' : mes.s === 'down' ? '↘' : '→'}
                  </div>
                  <span className={`text-xs font-bold ${mes.future ? 'text-slate-300' : mes.c.split(' ')[1]}`}>
                    {mes.future ? '—' : `${mes.s === 'up' ? '+' : ''}${mes.v}`}
                  </span>
                </div>
              )) : (
                <div className="w-full text-center py-4 text-slate-400">Cargando datos históricos...</div>
              )}
            </div>
          </div>
        </div>
      )}

      <KanbanBoard
        activeFilter={activeFilter}
        categoryFilter={alertCategoryFilter}
        alertTypeFilter={alertTypeFilter}
        key={refreshKey}
        onCardSelect={handleCardSelect}
        selectedOfferId={selectedOffer?.id || null}
      />

      {/* Modal de Transfer */}
      <TransferFormModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onSave={handleNewOffer}
      />
    </div>
  );
}
