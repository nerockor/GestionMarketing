import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import KanbanColumn from './KanbanColumn';

const COLUMNS = [
  { id: 'DRAFT', title: 'Borrador', color: 'bg-gray-100' },
  { id: 'IN_REVIEW', title: 'Análisis (Finanzas)', color: 'bg-blue-100' },
  { id: 'IN_PROGRESS', title: 'Contenido (Creativos)', color: 'bg-cyan-100' },
  { id: 'READY_TO_DISTRIBUTE', title: 'Listo p/Distribuir', color: 'bg-amber-100' },
  { id: 'DISTRIBUTION_PENDING', title: 'Distribuyendo', color: 'bg-indigo-100' },
  { id: 'DISTRIBUTED', title: 'Monitoreo en Vivo', color: 'bg-emerald-100' }
];

const ACCORDION_COLS = ['IN_PROGRESS', 'READY_TO_DISTRIBUTE', 'DISTRIBUTION_PENDING', 'DISTRIBUTED'];

export default function KanbanBoard() {
  const [ofertas, setOfertas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null);

  useEffect(() => {
    fetchOfertas();
  }, []);

  const fetchOfertas = async () => {
    try {
      const { data, error } = await supabase
        .from('ofertas')
        .select('*');

      if (error) {
        console.error('Error fetching ofertas:', error);
        setErrorStatus(`No se pudieron cargar las ofertas. Verifica que la tabla 'ofertas' exista.`);
        return;
      }
      setOfertas(data || []);
    } catch (err) {
      console.error('Error fetching ofertas:', err);
      setErrorStatus('Error inesperado al cargar el tablero.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  if (errorStatus) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
        <p className="text-red-500 font-medium">{errorStatus}</p>
        <button 
          onClick={fetchOfertas}
          className="mt-4 text-sm text-slate-600 underline hover:text-slate-900"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2 w-full custom-scrollbar pb-4 h-[calc(100vh-320px)] min-h-[500px]">
      {COLUMNS.map((col) => {
        const columnOffers = ofertas.filter((o) => o.estado === col.id);
        const isAccordion = ACCORDION_COLS.includes(col.id);
        const isActive = activeColumnId === col.id;
        
        let flexClass = 'w-44 shrink-0';
        let viewMode: 'standard' | 'compact' | 'expanded' = 'standard';

        if (isAccordion) {
          if (!activeColumnId) {
            flexClass = 'flex-1 min-w-[160px]';
            viewMode = 'standard';
          } else {
            if (isActive) {
              flexClass = 'flex-[2.5] min-w-[320px]';
              viewMode = 'expanded';
            } else {
              flexClass = 'flex-1 min-w-[90px]';
              viewMode = 'compact';
            }
          }
        }
        
        return (
          <KanbanColumn
            key={col.id}
            title={col.title}
            colorClass={col.color}
            ofertas={columnOffers}
            flexClass={flexClass}
            viewMode={viewMode}
            isInteractive={isAccordion}
            onClick={() => {
              if (isAccordion) {
                setActiveColumnId(isActive ? null : col.id);
              }
            }}
          />
        );
      })}
    </div>
  );
}
