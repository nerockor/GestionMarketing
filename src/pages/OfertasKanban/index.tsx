import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import KanbanBoard from './components/KanbanBoard';

interface SalesData {
  fecha: string;
  ingresos_totales: number;
}

export default function OfertasKanban() {
  const [heatMapData, setHeatMapData] = useState<any[]>([]);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);

  useEffect(() => {
    fetchHeatMap();
  }, []);

  const fetchHeatMap = async () => {
    try {
      const { data, error } = await supabase
        .from('ventas_historico')
        .select('fecha, ingresos_totales');

      if (error) {
        console.error('Error de Supabase:', error);
        setErrorStatus(`Error al conectar con la tabla 'ventas_historico'. ¿Ejecutaste el SQL?`);
        return;
      }

      const sales = (data as unknown as SalesData[]) || [];
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      
      const processed = months.map((m, i) => {
        const monthNum = i + 1;
        
        const v2026 = sales.filter(s => s.fecha.startsWith('2026-') && new Date(s.fecha).getUTCMonth() + 1 === monthNum)
          .reduce((acc, curr) => acc + (Number(curr.ingresos_totales) || 0), 0) || 0;
          
        const v2025 = sales.filter(s => s.fecha.startsWith('2025-') && new Date(s.fecha).getUTCMonth() + 1 === monthNum)
          .reduce((acc, curr) => acc + (Number(curr.ingresos_totales) || 0), 0) || 0;

        let diff = 0;
        let status: 'up' | 'down' | 'neutral' = 'neutral';
        
        if (v2025 > 0) {
          diff = Math.round(((v2026 - v2025) / v2025) * 100);
        } else if (v2026 > 0) {
          diff = 100;
        }

        if (diff > 1) status = 'up';
        else if (diff < -1) status = 'down';

        return {
          m,
          s: status,
          v: `${Math.abs(diff)}%`,
          c: status === 'up' ? 'bg-green-100 text-green-700' : status === 'down' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
        };
      });
      setHeatMapData(processed);
    } catch (err) {
      console.error('Error general fetchHeatMap:', err);
      setErrorStatus('Error inesperado al cargar datos históricos.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ofertas Activas</h1>
          <p className="text-slate-600">Gestiona el ciclo de vida de las ofertas comerciales</p>
        </div>
        <button
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          onClick={() => alert('Abrir DraftModal')}
        >
          Crear Oferta Exclusiva
        </button>
      </div>

      {/* Heat Map Mensual (conectado a BD) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-sm font-semibold text-slate-900 mb-4 uppercase tracking-wider">
          Comparativa mensual: Este año vs el año pasado
        </h3>
        
        {errorStatus && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
            {errorStatus}
          </div>
        )}

        <div className="overflow-x-auto w-full custom-scrollbar pb-2">
          <div className="min-w-[800px] flex justify-between gap-2">
            {heatMapData.length > 0 ? heatMapData.map((mes, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2 p-2 rounded-lg bg-slate-50">
                <span className="text-xs font-medium text-slate-500">{mes.m}</span>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${mes.c}`}>
                  {mes.s === 'up' ? '↗' : mes.s === 'down' ? '↘' : '→'}
                </div>
                <span className={`text-xs font-bold ${mes.c.split(' ')[1]}`}>
                  {mes.s === 'up' && '+'}{mes.v}
                </span>
              </div>
            )) : (
              <div className="w-full text-center py-4 text-slate-400">Cargando datos históricos...</div>
            )}
          </div>
        </div>
      </div>

      <KanbanBoard />
    </div>
  );
}
