import { useState } from 'react';
import { insightsService } from '../../../lib/insightsService';
import { LayoutGrid, AlertTriangle, TrendingUp, Tag, CheckCircle2, ChevronDown, ChevronUp, Megaphone, ShieldAlert, Package, Info } from 'lucide-react';

interface SmartInsightsPanelProps {
  onFilterChange: (filter: string | null) => void;
  activeFilter: string | null;
  alertCategoryFilter: string | null;
  setAlertCategoryFilter: (category: string | null) => void;
  alertTypeFilter: string | null;
  setAlertTypeFilter: (type: string | null) => void;
}

export default function SmartInsightsPanel({ 
  onFilterChange, 
  activeFilter,
  alertCategoryFilter,
  setAlertCategoryFilter,
  alertTypeFilter,
  setAlertTypeFilter
}: SmartInsightsPanelProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const opportunities = insightsService.getOpportunities();
  const criticalAlerts = insightsService.getCriticalAlerts();

  const sections = [
    {
      id: 'FILTROS',
      label: 'Smart Insights',
      icon: TrendingUp,
      color: 'from-indigo-500 to-purple-600',
      bgActive: 'bg-indigo-50 border-indigo-300',
      badge: activeFilter ? '1' : null,
      badgeColor: 'bg-indigo-500'
    },
    {
      id: 'OPORTUNIDADES',
      label: 'Oportunidades',
      icon: Megaphone,
      color: 'from-amber-500 to-orange-600',
      bgActive: 'bg-amber-50 border-amber-300',
      badge: opportunities.length > 0 ? String(opportunities.length) : null,
      badgeColor: 'bg-amber-500'
    },
    {
      id: 'ALERTAS',
      label: 'Alertas Inventario',
      icon: ShieldAlert,
      color: 'from-red-500 to-rose-600',
      bgActive: 'bg-red-50 border-red-300',
      badge: criticalAlerts.length > 0 ? String(criticalAlerts.length) : null,
      badgeColor: 'bg-red-500'
    },
    /* {
      id: 'STOCK',
      label: 'Visión de Stock',
      icon: Package,
      color: 'from-emerald-500 to-teal-600',
      bgActive: 'bg-emerald-50 border-emerald-300',
      badge: null,
      badgeColor: 'bg-emerald-500'
    } */
  ];

  const filterButtons = [
    { id: 'TRANSFER', label: 'Transfer', icon: Tag, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-200', activeBg: 'bg-slate-100 border-slate-500 ring-1 ring-slate-500' },
    { id: 'VERDE', label: '🟢 Verde', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', activeBg: 'bg-emerald-100 border-emerald-500 ring-1 ring-emerald-500' },
    { id: 'AZUL', label: '🔵 Azul', icon: Tag, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', activeBg: 'bg-blue-100 border-blue-500 ring-1 ring-blue-500' },
    { id: 'REPO', label: '🟣 Repo', icon: LayoutGrid, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200', activeBg: 'bg-purple-100 border-purple-500 ring-1 ring-purple-500' },
    { id: 'ACUMULAR', label: '🟠 Acumular', icon: Package, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200', activeBg: 'bg-orange-100 border-orange-500 ring-1 ring-orange-500' },
    { id: 'SOBRE_STOCK', label: 'Sobre Stock', icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', activeBg: 'bg-amber-100 border-amber-500 ring-1 ring-amber-500' },
    { id: 'VENCIMIENTO', label: 'Vencimiento', icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', activeBg: 'bg-red-100 border-red-500 ring-1 ring-red-500' },
  ];


  const toggleSection = (id: string) => {
    setExpandedSection(expandedSection === id ? null : id);
  };

  return (
    <div className="space-y-3">
      {/* Botones Horizontales */}
      <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1">
        {sections.map((section) => {
          const isExpanded = expandedSection === section.id;
          return (
            <button
              key={section.id}
              onClick={() => toggleSection(section.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all duration-300 shrink-0 ${
                isExpanded
                  ? `${section.bgActive} shadow-lg`
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
              }`}
            >
              <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${section.color} flex items-center justify-center`}>
                <section.icon className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-sm font-semibold text-slate-700">{section.label}</span>
              {section.badge && (
                <span className={`${section.badgeColor} text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center`}>
                  {section.badge}
                </span>
              )}
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Contenido Expandido */}
      {expandedSection && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm animate-in slide-in-from-top-2 duration-300">
          {/* SMART INSIGHTS - Filtros */}
          {expandedSection === 'FILTROS' && (
            <div className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Filtrar Ofertas por Tipo</h3>
                <div className="group relative flex items-center cursor-help">
                  <Info className="w-4 h-4 text-slate-400 hover:text-indigo-500 transition-colors" />
                  <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block w-72 p-3 bg-slate-800 text-white text-xs rounded-lg shadow-xl z-50">
                    <p className="font-bold mb-1 text-slate-200">Glosario de Smart Insights:</p>
                    <ul className="space-y-1 text-slate-300">
                      <li><b className="text-white">Transfer:</b> Operaciones especiales directas del laboratorio.</li>
                      <li><b className="text-green-400">Verde:</b> Productos top con alta rotación. Promocionar para volumen.</li>
                      <li><b className="text-purple-400">Repo:</b> Productos que requieren reposición urgente.</li>
                      <li><b className="text-orange-400">Acumular:</b> Promociones basadas en escalas de unidades.</li>
                    </ul>
                  </div>
                </div>
                {activeFilter && (
                  <button
                    onClick={() => onFilterChange(null)}
                    className="ml-auto text-xs text-slate-500 hover:text-slate-700 underline"
                  >
                    Limpiar filtro
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.id}
                    onClick={() => onFilterChange(activeFilter === btn.id ? null : btn.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
                      activeFilter === btn.id
                        ? btn.activeBg
                        : `${btn.bg} ${btn.border} hover:shadow-sm`
                    }`}
                  >
                    <btn.icon className={`w-4 h-4 ${btn.color}`} />
                    <span className="text-sm font-medium text-slate-700">{btn.label}</span>
                    {activeFilter === btn.id && <CheckCircle2 className="w-4 h-4 text-indigo-500" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* OPORTUNIDADES */}
          {expandedSection === 'OPORTUNIDADES' && (
            <div className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Megaphone className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Productos sin Oferta Activa</h3>
                <div className="group relative flex items-center cursor-help">
                  <Info className="w-4 h-4 text-slate-400 hover:text-amber-500 transition-colors" />
                  <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block w-72 p-3 bg-slate-800 text-white text-xs rounded-lg shadow-xl z-50">
                    <p className="font-bold mb-1 text-slate-200">¿De dónde salen estos productos?</p>
                    <p className="text-slate-300">
                      El sistema detecta automáticamente productos en el Vademécum que cumplen con al menos una de estas 4 reglas de negocio, pero que <b>no tienen ninguna promoción activa</b> cargada:
                    </p>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-300">
                      <li>Tienen un formato <i>Transfer</i> del laboratorio.</li>
                      <li>Poseen un sobre-stock crítico.</li>
                      <li>Tienen un aumento de precio programado.</li>
                      <li>Se acerca un feriado/temporada relevante para esa categoría.</li>
                    </ul>
                  </div>
                </div>
                <span className="ml-auto text-xs text-slate-500">{opportunities.length} producto(s)</span>
              </div>
              {opportunities.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {opportunities.map((item) => (
                    <div key={item.id} className="bg-gradient-to-br from-amber-50 to-orange-50 p-3 rounded-lg border border-amber-200">
                      <p className="text-xs font-semibold text-slate-800 line-clamp-1">{item.nombre}</p>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-[10px] text-slate-500">{item.laboratorio}</span>
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                          Sin Oferta
                        </span>
                      </div>
                      <div className="mt-2 flex gap-1 flex-wrap">
                        <span className="text-[10px] text-slate-600 bg-white px-1.5 py-0.5 rounded" title="Unidades físicas en stock">
                          Stock: {item.stock_actual}u
                        </span>
                        <span className="text-[10px] text-slate-600 bg-white px-1.5 py-0.5 rounded" title="Meses de cobertura de inventario">
                          {item.meses_stock}m cobertura
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 text-center py-4">Todos los productos tienen oferta activa ✓</p>
              )}
            </div>
          )}

          {/* ALERTAS INVENTARIO */}
          {expandedSection === 'ALERTAS' && (() => {
            // Categorías fijas según requerimiento del usuario
            const allCategories = [
              'ALIMENTO',
              'ANTIARTROSICO',
              'ANTIPARASITARIO EXTERNO',
              'ANTIPARASITARIO INTERNO',
              'BIOLOGICO',
              'CARDIOLOGICO',
              'CLINICO',
              'DESCARTABLES',
              'HIGIENE Y BELLEZA'
            ];
            
            // Filtrar por categoría y tipo
            let filtered = criticalAlerts;
            if (alertCategoryFilter) {
              filtered = filtered.filter(a => a.familia === alertCategoryFilter);
            }
            if (alertTypeFilter === 'SOBRE_STOCK') {
              filtered = filtered.filter(a => a.es_sobre_stock);
            } else if (alertTypeFilter === 'BAJO_STOCK') {
              filtered = filtered.filter(a => a.es_faltante);
            } else if (alertTypeFilter === 'VENCIMIENTO') {
              filtered = filtered.filter(a => a.es_corto_vencimiento);
            }

            return (
            <div className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Alertas Críticas de Inventario</h3>
                <div className="group relative flex items-center cursor-help">
                  <Info className="w-4 h-4 text-slate-400 hover:text-red-500 transition-colors" />
                  <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block w-72 p-3 bg-slate-800 text-white text-xs rounded-lg shadow-xl z-50">
                    <p className="font-bold mb-1 text-slate-200">Lógica de Alertas:</p>
                    <p className="text-slate-300 mb-2">El sistema cruza el stock físico con el promedio de ventas del mes anterior para calcular la "cobertura en meses".</p>
                    <ul className="space-y-1 text-slate-300">
                      <li><b className="text-amber-400">Sobre-Stock:</b> Cobertura {'>'} 3 meses. <i>Ideal para armar combos o liquidar.</i></li>
                      <li><b className="text-orange-400">Stock Bajo:</b> Cobertura {'<'} 1 mes. <i>Frenar promociones.</i></li>
                      <li><b className="text-red-400">Vencimiento:</b> Caduca en {'<'} 6 meses. <i>Acción urgente requerida.</i></li>
                    </ul>
                  </div>
                </div>
                <span className="ml-auto text-xs text-slate-500">
                  {filtered.length} de {criticalAlerts.length} alerta(s)
                </span>
              </div>

              {/* ─── Filtros por Categoría ─── */}
              <div className="mb-3 space-y-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold text-slate-500 uppercase mr-1">Categoría:</span>
                  <button
                    onClick={() => setAlertCategoryFilter(null)}
                    className={`text-[10px] px-2 py-1 rounded-full font-medium transition-all ${
                      !alertCategoryFilter
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Todas
                  </button>
                  {allCategories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setAlertCategoryFilter(alertCategoryFilter === cat ? null : cat)}
                      className={`text-[10px] px-2 py-1 rounded-full font-medium transition-all ${
                        alertCategoryFilter === cat
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* ─── Filtros por Tipo de Alerta ─── */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold text-slate-500 uppercase mr-1">Tipo:</span>
                  <button
                    onClick={() => setAlertTypeFilter(null)}
                    className={`text-[10px] px-2 py-1 rounded-full font-medium transition-all ${
                      !alertTypeFilter
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Todos
                  </button>
                  <button
                    onClick={() => setAlertTypeFilter(alertTypeFilter === 'SOBRE_STOCK' ? null : 'SOBRE_STOCK')}
                    className={`text-[10px] px-2 py-1 rounded-full font-medium transition-all flex items-center gap-1 ${
                      alertTypeFilter === 'SOBRE_STOCK'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                    }`}
                    title="Exceso de mercadería: stock para más de 3 meses"
                  >
                    📦 Sobre-Stock
                  </button>
                  <button
                    onClick={() => setAlertTypeFilter(alertTypeFilter === 'BAJO_STOCK' ? null : 'BAJO_STOCK')}
                    className={`text-[10px] px-2 py-1 rounded-full font-medium transition-all flex items-center gap-1 ${
                      alertTypeFilter === 'BAJO_STOCK'
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200'
                    }`}
                    title="Inventario crítico: menos de 1 mes de venta"
                  >
                    ⚠️ Stock Bajo
                  </button>
                  <button
                    onClick={() => setAlertTypeFilter(alertTypeFilter === 'VENCIMIENTO' ? null : 'VENCIMIENTO')}
                    className={`text-[10px] px-2 py-1 rounded-full font-medium transition-all flex items-center gap-1 ${
                      alertTypeFilter === 'VENCIMIENTO'
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                    }`}
                    title="Riesgo de pérdida: vence en menos de 6 meses"
                  >
                    ⏰ Vencimiento
                  </button>
                  {(alertCategoryFilter || alertTypeFilter) && (
                    <button
                      onClick={() => { setAlertCategoryFilter(null); setAlertTypeFilter(null); }}
                      className="text-[10px] px-2 py-1 rounded-full font-medium text-slate-500 hover:text-slate-700 underline ml-1"
                    >
                      Limpiar filtros
                    </button>
                  )}
                </div>
              </div>

              {/* ─── Resultados ─── */}
              {filtered.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {filtered.map((item) => (
                    <div key={item.id} className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
                      <p className="text-xs font-semibold text-slate-800 line-clamp-1">{item.nombre}</p>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className="text-[10px] text-slate-500">{item.laboratorio}</p>
                        <span className="text-[9px] font-medium bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded-full">{item.familia}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {item.es_sobre_stock && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded flex items-center gap-1" title="Exceso de mercadería: tienes stock para cubrir más de 3 meses de venta al ritmo actual">
                            <AlertTriangle className="w-3 h-3" />
                            Sobre-Stock ({item.meses_stock}m)
                          </span>
                        )}
                        {item.es_corto_vencimiento && (
                          <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded flex items-center gap-1" title="Riesgo de pérdida: los productos vencen en menos de 180 días (6 meses)">
                            <AlertTriangle className="w-3 h-3" />
                            Vencimiento Próximo
                          </span>
                        )}
                        {item.es_faltante && (
                          <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded flex items-center gap-1" title="Inventario crítico: tienes mercadería para menos de 1 mes de venta">
                            <AlertTriangle className="w-3 h-3" />
                            Stock Bajo ({item.stock_actual}u)
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 text-center py-4">
                  {criticalAlerts.length === 0 
                    ? 'Sin alertas críticas ✓' 
                    : 'No hay alertas para los filtros seleccionados'}
                </p>
              )}
            </div>
            );
          })()}

          {/* VISIÓN DE STOCK */}
          {/* VISIÓN DE STOCK - Oculto de momento */}
          {/*
          {expandedSection === 'STOCK' && (
            <div className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Package className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Resumen de Stock por Producto</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-2 px-2 font-semibold text-slate-600">Producto</th>
                      <th className="text-left py-2 px-2 font-semibold text-slate-600">Lab</th>
                      <th className="text-right py-2 px-2 font-semibold text-slate-600">Stock</th>
                      <th className="text-right py-2 px-2 font-semibold text-slate-600">Ventas/Mes</th>
                      <th className="text-right py-2 px-2 font-semibold text-slate-600">Cobertura</th>
                      <th className="text-center py-2 px-2 font-semibold text-slate-600">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allInsights.map((item) => {
                      let statusColor = 'bg-green-100 text-green-700';
                      let statusText = 'OK';
                      if (item.es_sobre_stock) { statusColor = 'bg-amber-100 text-amber-700'; statusText = 'Sobre-Stock'; }
                      else if (item.es_faltante) { statusColor = 'bg-red-100 text-red-700'; statusText = 'Faltante'; }
                      else if (item.es_corto_vencimiento) { statusColor = 'bg-orange-100 text-orange-700'; statusText = 'Venc. Próx.'; }

                      return (
                        <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                          <td className="py-2 px-2 font-medium text-slate-800 max-w-[200px] truncate">{item.nombre}</td>
                          <td className="py-2 px-2 text-slate-500">{item.laboratorio}</td>
                          <td className="py-2 px-2 text-right font-mono text-slate-700" title="Unidades físicas en stock">{item.stock_actual}u</td>
                          <td className="py-2 px-2 text-right font-mono text-slate-700" title="Promedio de ventas del mes anterior">{item.ventas_mes_anterior}u</td>
                          <td className="py-2 px-2 text-right font-mono font-bold text-slate-800" title="Meses de cobertura estimada">{item.meses_stock}m</td>
                          <td className="py-2 px-2 text-center">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${statusColor}`}>
                              {statusText}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          */}
        </div>
      )}
    </div>
  );
}
