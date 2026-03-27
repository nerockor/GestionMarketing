import KanbanCard from './KanbanCard';

interface KanbanColumnProps {
  title: string;
  colorClass: string;
  ofertas: any[];
  flexClass?: string; 
  viewMode?: 'standard' | 'compact' | 'expanded';
  onClick?: () => void;
  isInteractive?: boolean;
}

export default function KanbanColumn({ title, colorClass, ofertas, flexClass = "w-44 shrink-0", viewMode = 'standard', onClick, isInteractive = false }: KanbanColumnProps) {
  
  const cursorClass = isInteractive ? 'cursor-pointer hover:border-blue-400' : '';

  return (
    <div 
      onClick={isInteractive ? onClick : undefined}
      className={`flex flex-col rounded-xl ${colorClass} bg-opacity-40 border border-slate-200 transition-all duration-500 ease-in-out overflow-hidden ${flexClass} ${cursorClass}`}
    >
      <div className={`p-3 border-b border-white/40 flex justify-between items-center transition-all duration-300 ${viewMode === 'compact' ? 'flex-col gap-2' : ''}`}>
        <h3 className={`font-bold text-slate-800 uppercase tracking-tight transition-all duration-300 ${viewMode === 'compact' ? 'text-[10px] text-center opacity-80' : 'text-xs'}`}>
          {viewMode === 'compact' ? title.substring(0, 4) + '.' : title}
        </h3>
        
        <span className={`bg-white text-slate-600 font-bold shadow-sm shrink-0 transition-all duration-300 ${viewMode === 'compact' ? 'px-1 py-0.5 rounded-full text-[9px]' : 'px-1.5 py-0.5 rounded-full text-[10px]'}`}>
          {ofertas.length}
        </span>
      </div>
      
      <div className={`flex-1 p-2 space-y-2 overflow-y-auto custom-scrollbar ${viewMode === 'compact' ? 'opacity-80' : 'opacity-100'}`}>
        {ofertas.map(oferta => (
          <KanbanCard key={oferta.id} oferta={oferta} viewMode={viewMode} />
        ))}
        {ofertas.length === 0 && viewMode !== 'compact' && (
          <div className="text-center p-2 border-2 border-dashed border-slate-300 rounded-lg text-slate-400 text-[10px]">
            Vacío
          </div>
        )}
      </div>
    </div>
  );
}
