import { useState, useMemo } from 'react';
import { MOCK_PRODUCTS, MOCK_LABORATORIOS, TipoOferta, OfferInsight } from '../../../lib/mockInsightsData';
import { insightsService, TransferAnalysis } from '../../../lib/insightsService';
import { X, ArrowRight, Sparkles, TrendingUp, Package } from 'lucide-react';

interface TransferFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (offer: OfferInsight) => void;
}

export default function TransferFormModal({ isOpen, onClose, onSave }: TransferFormModalProps) {
  const [labId, setLabId] = useState('');
  const [productoId, setProductoId] = useState('');
  const [unidades, setUnidades] = useState('');
  const [obsequio, setObsequio] = useState('');
  const [fechaVigencia, setFechaVigencia] = useState('');
  const [nombrePromo, setNombrePromo] = useState('');

  // Filtrar productos por laboratorio seleccionado
  const productosFiltrados = useMemo(() => {
    if (!labId) return [];
    return MOCK_PRODUCTS.filter(p => p.laboratorio_id === labId);
  }, [labId]);

  // Análisis automático del producto seleccionado
  const analysis: TransferAnalysis | null = useMemo(() => {
    if (!productoId) return null;
    return insightsService.analyzeTransfer(productoId);
  }, [productoId]);

  const productoSeleccionado = MOCK_PRODUCTS.find(p => p.id === productoId);

  const handleSave = (tipo: TipoOferta) => {
    if (!productoId || !labId) return;

    const newOffer: OfferInsight = {
      id: `o_${Date.now()}`,
      producto_id: productoId,
      tipo_oferta: tipo,
      nombre_promo: nombrePromo || `${tipo === 'TRANSFER' ? 'Transfer' : tipo === 'VERDE' ? 'Oferta Verde' : 'Oferta Azul'} ${productoSeleccionado?.nombre || ''}`,
      descuento: 0,
      estado: 'DRAFT',
      esta_activa: true,
      unidades_promo: parseInt(unidades) || undefined,
      obsequio: obsequio || undefined,
      fecha_transfer: fechaVigencia || undefined,
    };

    onSave(newOffer);
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setLabId(''); setProductoId(''); setUnidades('');
    setObsequio(''); setFechaVigencia(''); setNombrePromo('');
  };

  if (!isOpen) return null;

  const canSave = productoId && labId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-gradient-to-r from-slate-900 to-slate-700 rounded-t-2xl">
          <div>
            <h2 className="text-lg font-bold text-white">Registrar Transfer de Laboratorio</h2>
            <p className="text-slate-300 text-sm">El sistema analizará si puede ser Verde o Azul</p>
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Nombre de la Promo */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Nombre de la Promo</label>
            <input
              type="text"
              value={nombrePromo}
              onChange={(e) => setNombrePromo(e.target.value)}
              placeholder="Ej: Transfer MSD Bravecto Abril"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
            />
          </div>

          {/* Laboratorio + Producto */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Laboratorio</label>
              <select
                value={labId}
                onChange={(e) => { setLabId(e.target.value); setProductoId(''); }}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm bg-white"
              >
                <option value="">Seleccionar lab...</option>
                {MOCK_LABORATORIOS.map(l => (
                  <option key={l.id} value={l.id}>{l.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Producto</label>
              <select
                value={productoId}
                onChange={(e) => setProductoId(e.target.value)}
                disabled={!labId}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">Seleccionar producto...</option>
                {productosFiltrados.map(p => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Unidades + Obsequio + Fecha */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Unidades</label>
              <input
                type="number"
                value={unidades}
                onChange={(e) => setUnidades(e.target.value)}
                placeholder="Ej: 10"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Obsequio</label>
              <input
                type="text"
                value={obsequio}
                onChange={(e) => setObsequio(e.target.value)}
                placeholder="Ej: 2 gratis c/10"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Fecha Vigencia</label>
              <input
                type="date"
                value={fechaVigencia}
                onChange={(e) => setFechaVigencia(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
              />
            </div>
          </div>

          {/* Panel de Análisis Inteligente */}
          {analysis && productoSeleccionado && (
            <div className="bg-gradient-to-br from-slate-50 to-indigo-50 rounded-xl border border-indigo-200 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Análisis Inteligente — {productoSeleccionado.nombre}
                </h3>
              </div>

              {/* Métricas rápidas */}
              <div className="flex gap-3 flex-wrap">
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                  <Package className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-600">Stock:</span>
                  <span className="font-bold text-slate-800">{productoSeleccionado.stock_actual}u</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                  <TrendingUp className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-600">Ventas mes ant.:</span>
                  <span className="font-bold text-slate-800">{analysis.ventas_mes_anterior}u</span>
                </div>
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs ${
                  analysis.es_sobre_stock ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'
                }`}>
                  <span className="text-slate-600">Cobertura:</span>
                  <span className={`font-bold ${analysis.es_sobre_stock ? 'text-amber-700' : 'text-slate-800'}`}>{analysis.meses_stock}m</span>
                </div>
              </div>

              {/* Razones / Recomendaciones */}
              <div className="space-y-1.5">
                {analysis.razones.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-slate-700 bg-white px-3 py-2 rounded-lg border border-slate-100">
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500 mt-0.5 shrink-0" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer con botones de acción */}
        <div className="p-6 border-t border-slate-200 bg-slate-50 rounded-b-2xl">
          <div className="flex flex-wrap gap-2 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors"
            >
              Cancelar
            </button>

            <button
              onClick={() => handleSave('TRANSFER')}
              disabled={!canSave}
              className="px-4 py-2.5 text-sm font-medium bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Guardar Transfer
            </button>

            {analysis?.puede_ser_verde && (
              <button
                onClick={() => handleSave('VERDE')}
                className="px-4 py-2.5 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 transition-all shadow-emerald-200 shadow-md"
              >
                🟢 Crear Oferta Verde
              </button>
            )}

            {analysis?.puede_ser_azul && (
              <button
                onClick={() => handleSave('AZUL')}
                className="px-4 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-all shadow-blue-200 shadow-md"
              >
                🔵 Crear Oferta Azul
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
