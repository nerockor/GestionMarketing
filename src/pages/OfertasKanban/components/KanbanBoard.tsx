import { useEffect, useState } from 'react';
import KanbanColumn from './KanbanColumn';
import { insightsService } from '../../../lib/insightsService';

interface KanbanBoardProps {
  activeFilter: string | null;
  categoryFilter: string | null;
  alertTypeFilter: string | null;
  onCardSelect?: (oferta: any) => void;
  selectedOfferId?: string | null;
}

export default function KanbanBoard({ 
  activeFilter, 
  categoryFilter,
  alertTypeFilter,
  onCardSelect, 
  selectedOfferId 
}: KanbanBoardProps) {
  const [ofertas, setOfertas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null);

  useEffect(() => {
    fetchOfertas();
  }, [activeFilter, categoryFilter, alertTypeFilter]);

  const fetchOfertas = async () => {
    setLoading(true);
    try {
      const allInsights = insightsService.getAllInsights();
      const allOffers = (await import('../../../lib/mockInsightsData')).MOCK_OFFERS.getAll();
      
      // Enriquecer todas las ofertas con datos del producto
      let processedOffers = allOffers.map(o => {
        const insight = allInsights.find(i => i.id === o.producto_id);
        return {
          ...o,
          producto: insight ? { nombre: insight.nombre, laboratorio: insight.laboratorio } : { nombre: 'Producto', laboratorio: '—' },
          insight: insight || null,
          familia: insight?.familia || 'Sin Categoría'
        };
      });

      // Aplicar Filtros de Smart Insights (Tipo de Oferta)
      if (activeFilter) {
        processedOffers = processedOffers.filter(o => {
          switch (activeFilter) {
            case 'TRANSFER': return o.tipo_oferta === 'TRANSFER';
            case 'VERDE': return o.tipo_oferta === 'VERDE';
            case 'AZUL': return o.tipo_oferta === 'AZUL';
            case 'REPO': return o.tipo_oferta === 'REPO';
            case 'ACUMULAR': return o.tipo_oferta === 'ACUMULAR';
            case 'SOBRE_STOCK': return o.insight?.es_sobre_stock;
            case 'VENCIMIENTO': return o.insight?.es_corto_vencimiento;
            default: return true;
          }
        });
      }

      // Aplicar Filtro de Categoría (Vademecum)
      if (categoryFilter) {
        processedOffers = processedOffers.filter(o => o.familia === categoryFilter);
      }

      // Aplicar Filtro de Tipo de Alerta (Estado Inventario)
      if (alertTypeFilter) {
        processedOffers = processedOffers.filter(o => {
          if (!o.insight) return false;
          switch (alertTypeFilter) {
            case 'SOBRE_STOCK': return o.insight.es_sobre_stock;
            case 'FALTANTE': return o.insight.es_faltante;
            case 'VENCIMIENTO': return o.insight.es_corto_vencimiento;
            default: return true;
          }
        });
      }

      // ─── Asignar columna basada en el tipo de oferta ───
      const enrichedOffers = processedOffers.map(o => {
        let columna = 'PROMO_CATEGORIA'; // default: va a la última columna

        switch (o.tipo_oferta) {
          case 'TRANSFER':
            columna = 'TRANSFER';
            break;
          case 'VERDE':
            columna = 'VERDE';
            break;
          case 'REPO':
            columna = 'REPO';
            break;
          case 'ACUMULAR':
            columna = 'ACUMULAR';
            break;
          case 'AZUL':
          default:
            columna = 'PROMO_CATEGORIA';
            break;
        }

        return { ...o, columna_estrategica: columna };
      });

      setOfertas(enrichedOffers);
      setErrorStatus(null);
    } catch (err) {
      console.error('Error fetching/filtering ofertas:', err);
      setErrorStatus('Error al procesar los datos de la base local.');
    } finally {
      setLoading(false);
    }
  };

  // Columnas organizadas por tipo de oferta
  const COLUMNS = [
    { id: 'OPORTUNIDADES', title: '🎯 Oportunidades', color: 'bg-gradient-to-b from-green-50 to-emerald-50' },
    { id: 'TRANSFER', title: '📦 Transfer', color: 'bg-gradient-to-b from-slate-50 to-gray-100' },
    { id: 'VERDE', title: '🟢 Oferta Verde', color: 'bg-gradient-to-b from-emerald-50 to-green-100' },
    { id: 'REPO', title: '🟣 Repo', color: 'bg-gradient-to-b from-purple-50 to-violet-100' },
    { id: 'ACUMULAR', title: '🟠 Acumular', color: 'bg-gradient-to-b from-orange-50 to-amber-100' },
    { id: 'PROMO_CATEGORIA', title: '🏷️ Promo x Categoría', color: 'bg-gradient-to-b from-blue-50 to-indigo-100' },
  ];

  const ACCORDION_COLS = ['REPO', 'ACUMULAR', 'PROMO_CATEGORIA'];

  // Generar cards de oportunidades (4 condiciones) automáticamente
  const oportunidadesCards = insightsService.getOportunidades().map(op => ({
    id: `oportunidad_${op.producto.id}`,
    producto_id: op.producto.id,
    tipo_oferta: 'OPORTUNIDAD' as any,
    nombre_promo: `${op.feriado.icono} ${op.feriado.nombre} + Transfer`,
    descuento: 0,
    estado: 'OPORTUNIDAD',
    esta_activa: false,
    producto: { nombre: op.producto.nombre, laboratorio: op.producto.laboratorio },
    insight: op.producto,
    familia: op.producto.familia,
    columna_estrategica: 'OPORTUNIDADES',
    _oportunidad: op,
  }));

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

  // Combinar ofertas reales con oportunidades sugeridas
  const allCards = [...oportunidadesCards, ...ofertas];

  // Para la columna "Promo x Categoría", agrupar por familia
  const promoCategoriaCards = allCards.filter(o => o.columna_estrategica === 'PROMO_CATEGORIA');
  const categorias = [...new Set(promoCategoriaCards.map(o => o.familia))].sort();

  return (
    <div className="flex gap-2 w-full custom-scrollbar pb-4 h-[calc(100vh-420px)] min-h-[400px]">
      {COLUMNS.map((col) => {
        const columnOffers = allCards.filter((o) => o.columna_estrategica === col.id);
        const isAccordion = ACCORDION_COLS.includes(col.id);
        const isActive = activeColumnId === col.id;
        
        let flexClass = 'w-52 shrink-0';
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

        // La columna Promo x Categoría muestra sub-headers por categoría
        const categoryGroups = col.id === 'PROMO_CATEGORIA' ? categorias : undefined;
        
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
            onCardSelect={onCardSelect}
            selectedOfferId={selectedOfferId}
            categoryGroups={categoryGroups}
          />
        );
      })}
    </div>
  );
}

