import { useState, useRef, useEffect } from 'react';

import { insightsService, ProductSuggestion } from '../../../lib/insightsService';
import { ChevronDown, ChevronUp, Gift, Calendar, Package, TrendingUp, AlertTriangle, Lightbulb, Plus, X } from 'lucide-react';

// Colores y emojis por tipo de oferta
const TIPO_CONFIG: Record<string, { label: string; emoji: string; bg: string; border: string; text: string }> = {
  TRANSFER: { label: 'Transfer', emoji: '📦', bg: 'bg-slate-100', border: 'border-slate-300', text: 'text-slate-700' },
  VERDE:    { label: 'Verde', emoji: '🟢', bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-700' },
  AZUL:     { label: 'Azul', emoji: '🔵', bg: 'bg-blue-50', border: 'border-blue-300', text: 'text-blue-700' },
  REPO:     { label: 'Repo', emoji: '🟣', bg: 'bg-purple-50', border: 'border-purple-300', text: 'text-purple-700' },
  ACUMULAR: { label: 'Acumular', emoji: '🟠', bg: 'bg-orange-50', border: 'border-orange-300', text: 'text-orange-700' },
  OPORTUNIDAD: { label: 'Oportunidad', emoji: '🎯', bg: 'bg-green-100', border: 'border-green-400', text: 'text-green-800' },
};


interface KanbanCardProps {
  oferta: any;
  viewMode?: 'standard' | 'compact' | 'expanded';
  onSelect?: (oferta: any) => void;
  isSelected?: boolean;
}

export default function KanbanCard({ oferta, viewMode = 'standard', onSelect, isSelected = false }: KanbanCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSugerencias, setShowSugerencias] = useState(false);
  const [sugerencias, setSugerencias] = useState<ProductSuggestion[]>([]);
  const floatRef = useRef<HTMLDivElement>(null);

  const tipo = (oferta.tipo_oferta as string) || 'TRANSFER';
  const config = TIPO_CONFIG[tipo] || TIPO_CONFIG.TRANSFER;
  const productoNombre = oferta.producto?.nombre || oferta.nombre_promo || '—';
  const labNombre = oferta.producto?.laboratorio || '—';
  const insight = oferta.insight;

  // Cerrar float al click fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (floatRef.current && !floatRef.current.contains(e.target as Node)) {
        setShowSugerencias(false);
      }
    };
    if (showSugerencias) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showSugerencias]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMode === 'compact') {
      onSelect?.(oferta);
      return;
    }
    setIsExpanded(!isExpanded);
    onSelect?.(oferta);
  };

  const handleSugerenciasClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!showSugerencias) {
      const s = insightsService.getSugerenciasPorOferta(oferta.id);
      setSugerencias(s);
    }
    setShowSugerencias(!showSugerencias);
  };

  // ─── COMPACT ───
  if (viewMode === 'compact') {
    return (
      <div
        onClick={handleClick}
        className={`p-2 rounded-lg border cursor-pointer transition-all hover:shadow-md ${config.bg} ${config.border} ${isSelected ? 'ring-2 ring-indigo-400' : ''}`}
      >
        <div className="flex items-center gap-1 justify-center">
          <span className="text-xs">{config.emoji}</span>
          <span className={`text-[9px] font-bold ${config.text}`}>{config.label}</span>
        </div>
        <p className="text-[9px] text-slate-600 text-center mt-0.5 line-clamp-1 font-medium">{productoNombre}</p>
      </div>
    );
  }

  // Count sugerencias without loading them
  const sugerenciasCount = sugerencias.length;

  // ─── STANDARD / EXPANDED ───
  return (
    <div className="relative">
      <div
        onClick={handleClick}
        className={`rounded-xl cursor-pointer transition-all duration-200 hover:shadow-lg group ${
          tipo === 'OPORTUNIDAD'
            ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-dashed border-green-400'
            : 'bg-white border-2'
        } ${
          isSelected
            ? 'border-indigo-400 shadow-lg ring-1 ring-indigo-200'
            : tipo === 'OPORTUNIDAD' ? '' : `${config.border} hover:border-indigo-300`
        }`}
      >
        {/* Header: Badge tipo + Producto */}
        <div className="p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${config.bg} ${config.text}`}>
              {config.emoji} {config.label}
            </span>
            <div className="flex items-center gap-1">
              {/* StickyCard de Sugerencias */}
              <button
                onClick={handleSugerenciasClick}
                className={`relative flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold transition-all ${
                  showSugerencias
                    ? 'bg-amber-200 text-amber-800 shadow-sm'
                    : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                }`}
                title="Productos sugeridos para añadir"
              >
                <Lightbulb className="w-3 h-3" />
                <span className="hidden sm:inline">Sugeridos</span>
                {showSugerencias && sugerenciasCount > 0 && (
                  <span className="bg-amber-600 text-white text-[8px] px-1 rounded-full">{sugerenciasCount}</span>
                )}
              </button>

              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </div>
          </div>

          <h4 className={`font-bold text-slate-900 leading-tight ${viewMode === 'expanded' ? 'text-sm' : 'text-xs'}`}>
            {productoNombre}
          </h4>
          <p className="text-[10px] text-slate-500 mt-0.5">{labNombre}</p>

          {oferta.nombre_promo && (
            <p className="text-[10px] text-indigo-600 font-semibold mt-1 line-clamp-1">
              {oferta.nombre_promo}
            </p>
          )}

          {/* Quick stats row */}
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {oferta.descuento > 0 && (
              <span className="text-[10px] font-bold bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                -{oferta.descuento}%
              </span>
            )}
            {oferta.obsequio && (
              <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                <Gift className="w-3 h-3" /> Regalo
              </span>
            )}
            {oferta.fecha_transfer && (
              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                <Calendar className="w-3 h-3" /> {oferta.fecha_transfer}
              </span>
            )}
          </div>
        </div>

        {/* Expanded details */}
        {isExpanded && (
          <div className="border-t border-slate-100 p-3 space-y-2 bg-slate-50/50 rounded-b-xl">
            {/* ─── Detalles de Oportunidad (4 condiciones) ─── */}
            {oferta._oportunidad && (
              <div className="space-y-1.5 mb-2">
                <span className="text-[10px] font-bold text-green-700 uppercase">✅ Cumple las 4 Condiciones</span>
                {oferta._oportunidad.razones.map((r: string, i: number) => (
                  <div key={i} className="text-[10px] text-slate-700 bg-white px-2 py-1.5 rounded border border-green-200">
                    {r}
                  </div>
                ))}
              </div>
            )}

            {oferta.obsequio && (
              <div className="flex items-start gap-2">
                <Gift className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Obsequio</span>
                  <p className="text-xs text-slate-800 font-medium">{oferta.obsequio}</p>
                </div>
              </div>
            )}

            {oferta.unidades_promo && (
              <div className="flex items-start gap-2">
                <Package className="w-3.5 h-3.5 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Unidades Promo</span>
                  <p className="text-xs text-slate-800 font-medium">{oferta.unidades_promo} unidades</p>
                </div>
              </div>
            )}

            {tipo === 'ACUMULAR' && oferta.unidades_meta && (
              <div className="flex items-start gap-2">
                <TrendingUp className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Meta para regalo</span>
                  <p className="text-xs text-slate-800 font-medium">{oferta.unidades_meta} unidades ({oferta.familia_acumular})</p>
                </div>
              </div>
            )}

            {insight && (
              <div className="mt-1 pt-2 border-t border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Inventario del Producto</span>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className={`text-center p-1.5 rounded ${insight.es_sobre_stock ? 'bg-amber-100' : insight.es_faltante ? 'bg-red-100' : 'bg-green-50'}`} title="Unidades físicas actualmente en stock">
                    <p className="text-[9px] text-slate-500">Stock</p>
                    <p className={`text-xs font-bold ${insight.es_sobre_stock ? 'text-amber-700' : insight.es_faltante ? 'text-red-700' : 'text-green-700'}`}>
                      {insight.stock_actual}u
                    </p>
                  </div>
                  <div className="text-center p-1.5 rounded bg-slate-100" title="Promedio de unidades vendidas el mes anterior">
                    <p className="text-[9px] text-slate-500">Ventas/Mes</p>
                    <p className="text-xs font-bold text-slate-700">{insight.ventas_mes_anterior}u</p>
                  </div>
                  <div className={`text-center p-1.5 rounded ${insight.es_sobre_stock ? 'bg-amber-100' : 'bg-slate-100'}`} title="Meses de cobertura (estimación de cuánto durará el stock actual)">
                    <p className="text-[9px] text-slate-500">Cobertura</p>
                    <p className="text-xs font-bold text-slate-700">{insight.meses_stock}m</p>
                  </div>
                </div>

                {(insight.es_sobre_stock || insight.es_corto_vencimiento || insight.tiene_aumento_proximo) && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {insight.es_sobre_stock && (
                      <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded flex items-center gap-0.5" title="Exceso de mercadería: tienes stock para cubrir más de 3 meses de venta al ritmo actual">
                        <AlertTriangle className="w-3 h-3" /> Sobre-Stock
                      </span>
                    )}
                    {insight.es_corto_vencimiento && (
                      <span className="text-[9px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded flex items-center gap-0.5" title="Riesgo de pérdida: los productos vencen en menos de 180 días (6 meses)">
                        <AlertTriangle className="w-3 h-3" /> Venc. Próximo
                      </span>
                    )}
                    {insight.tiene_aumento_proximo && (
                      <span className="text-[9px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                        ⚠️ Aumento Próx.
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── LISTA FLOTANTE DE SUGERENCIAS ─── */}
      {showSugerencias && (
        <div
          ref={floatRef}
          className="absolute z-50 top-8 right-0 w-72 bg-white rounded-xl shadow-2xl border border-amber-200 overflow-hidden"
          style={{ maxHeight: '320px' }}
        >
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-white" />
              <span className="text-xs font-bold text-white">Productos Sugeridos</span>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setShowSugerencias(false); }}
              className="text-white/80 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: '260px' }}>
            {sugerencias.length > 0 ? sugerencias.map((s) => (
              <div
                key={s.producto.id}
                className="px-3 py-2.5 border-b border-slate-100 hover:bg-amber-50 transition-colors cursor-pointer group/sug"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 line-clamp-1">{s.producto.nombre}</p>
                    <p className="text-[10px] text-slate-500">{s.producto.laboratorio} · {s.producto.familia}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                      s.prioridad >= 3 ? 'bg-green-100 text-green-700' :
                      s.prioridad >= 2 ? 'bg-amber-100 text-amber-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {s.prioridad}/4
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); }}
                      className="opacity-0 group-hover/sug:opacity-100 transition-opacity bg-indigo-500 text-white rounded-md p-0.5"
                      title="Añadir a oferta"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {s.razones.map((r, i) => (
                    <span key={i} className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            )) : (
              <div className="px-3 py-6 text-center text-xs text-slate-400">
                Sin sugerencias para esta oferta
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
