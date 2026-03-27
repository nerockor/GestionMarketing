import { ClipboardList, Search, PenTool, Package, Send, CheckCircle2, Pill } from 'lucide-react';

export default function KanbanCard({ oferta, viewMode = 'standard' }: { oferta: any, viewMode?: 'standard' | 'compact' | 'expanded' }) {
  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'DRAFT': return <ClipboardList className="w-4 h-4 text-slate-500" />;
      case 'IN_REVIEW': return <Search className="w-4 h-4 text-blue-500" />;
      case 'IN_PROGRESS': return <PenTool className="w-4 h-4 text-cyan-500" />;
      case 'READY_TO_DISTRIBUTE': return <Package className="w-4 h-4 text-amber-500" />;
      case 'DISTRIBUTION_PENDING': return <Send className="w-4 h-4 text-indigo-500" />;
      case 'DISTRIBUTED': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      default: return <ClipboardList className="w-4 h-4 text-slate-500" />;
    }
  };

  if (viewMode === 'compact') {
    return (
      <div className="bg-white p-2 flex flex-col items-center justify-center gap-1 rounded-xl shadow-sm border border-slate-200 cursor-pointer hover:shadow-md hover:border-blue-400 transition-all text-center h-20">
        {getStatusIcon(oferta.estado)}
        <h4 className="font-bold text-slate-900 text-[9px] leading-tight line-clamp-2 mt-1 px-1">
          {oferta.producto_nombre}
        </h4>
        <div className="font-black text-[10px] text-green-600">
          {oferta.descuento_porcentaje}%
        </div>
      </div>
    );
  }

  if (viewMode === 'expanded') {
    return (
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 cursor-pointer hover:shadow-md hover:border-blue-400 transition-all group">
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-50 px-2 py-1 rounded-md">
            <Pill className="w-3.5 h-3.5" />
            {oferta.laboratorio_nombre}
          </div>
          <div className="p-1.5 bg-slate-50 rounded-md">
            {getStatusIcon(oferta.estado)}
          </div>
        </div>
        
        <h4 className="font-bold text-slate-900 mb-2 leading-tight text-lg">
          {oferta.producto_nombre}
        </h4>
        
        <div className="flex justify-between items-center text-sm border-t border-slate-100 pt-3 mt-3">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-slate-400">Descuento</span>
            <span className="font-black text-base text-green-600">{oferta.descuento_porcentaje}%</span>
          </div>
          {oferta.margen_estimado && (
             <div className="flex flex-col text-right">
               <span className="text-[10px] uppercase font-bold text-slate-400">Margen</span>
               <span className="font-black text-base text-slate-700">{oferta.margen_estimado}%</span>
             </div>
          )}
        </div>
        
        {oferta.estado === 'IN_PROGRESS' && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-500 mb-1 font-semibold">
              <span>Progreso</span>
              <span>60%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div className="bg-cyan-500 h-2 rounded-full" style={{ width: '60%' }}></div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // standard viewMode
  return (
    <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 cursor-pointer hover:shadow-md hover:border-blue-400 transition-all group">
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Pill className="w-3.5 h-3.5" />
          {oferta.laboratorio_nombre}
        </div>
        {getStatusIcon(oferta.estado)}
      </div>
      
      <h4 className="font-bold text-slate-900 mb-1 text-sm leading-tight">
        {oferta.producto_nombre}
      </h4>
      
      <div className="flex justify-between items-center text-sm">
        <div className="flex flex-col">
          <span className="text-xs text-slate-500">Descuento</span>
          <span className="font-bold text-green-600">{oferta.descuento_porcentaje}%</span>
        </div>
        {oferta.margen_estimado && (
           <div className="flex flex-col text-right">
             <span className="text-xs text-slate-500">Margen</span>
             <span className="font-bold text-slate-700">{oferta.margen_estimado}%</span>
           </div>
        )}
      </div>
      
      {oferta.estado === 'IN_PROGRESS' && (
        <div className="mt-3">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Progreso</span>
            <span>60%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5">
            <div className="bg-cyan-500 h-1.5 rounded-full" style={{ width: '60%' }}></div>
          </div>
        </div>
      )}
    </div>
  );
}
