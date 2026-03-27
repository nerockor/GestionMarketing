import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { pedidosService, type PedidoFilters, type PedidoConRelaciones } from '../services/pedidos.service';
import { proveedoresService } from '../services/proveedores.service';
import { categoriasService } from '../services/categorias.service';
import {
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Ban,
  RotateCcw,
  Trash2,
  Loader2,
  AlertCircle,
  ShoppingCart,
  FileText,
  CreditCard,
  Package,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { format } from 'date-fns';

export default function Pedidos() {
  const navigate = useNavigate();
  const { isAdmin, isEditor } = useAuth();
  const canEdit = isAdmin || isEditor;

  const [pedidos, setPedidos] = useState<PedidoConRelaciones[]>([]);
  const [proveedores, setProveedores] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [filters, setFilters] = useState<PedidoFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [pedidosData, proveedoresData, categoriasData] = await Promise.all([
        pedidosService.getAll(filters),
        proveedoresService.getAll({ activo: true }),
        categoriasService.getAll({ activa: true }),
      ]);
      setPedidos(pedidosData as any);
      setProveedores(proveedoresData);
      setCategorias(categoriasData);
    } catch (err: any) {
      setError(err.message || 'Error al cargar pedidos');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const csv = await pedidosService.exportToCSV(filters);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pedidos_${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.message || 'Error al exportar');
    } finally {
      setExporting(false);
    }
  };

  const handleAnular = async (id: string) => {
    if (!confirm('¿Estás seguro de anular este pedido?')) return;
    try {
      await pedidosService.changeEstado(id, 'ANULADO');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Error al anular pedido');
    }
  };

  const handleSoftDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este pedido?')) return;
    try {
      await pedidosService.softDelete(id);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Error al eliminar pedido');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await pedidosService.restore(id);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Error al restaurar pedido');
    }
  };

  const filteredPedidos = pedidos.filter((p: any) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      p.proveedor?.nombre.toLowerCase().includes(search) ||
      p.categoria?.nombre.toLowerCase().includes(search) ||
      p.nro_comprobante?.toLowerCase().includes(search) ||
      p.observaciones?.toLowerCase().includes(search)
    );
  });

  const paginatedPedidos = filteredPedidos.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredPedidos.length / itemsPerPage);

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency === 'USD' ? 'USD' : 'ARS',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-slate-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pedidos</h1>
          <p className="text-slate-600 mt-1">
            {filteredPedidos.length} pedido{filteredPedidos.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleExport}
            disabled={exporting || pedidos.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {exporting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Download className="w-5 h-5" />
            )}
            Exportar CSV
          </button>
          {canEdit && (
            <button
              onClick={() => navigate('/pedidos/nuevo')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium"
            >
              <Plus className="w-5 h-5" />
              Nuevo Pedido
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por proveedor, categoría, número..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors font-medium ${
                showFilters
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-5 h-5" />
              Filtros
            </button>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Fecha desde
                </label>
                <input
                  type="date"
                  value={filters.fechaDesde || ''}
                  onChange={(e) => setFilters({ ...filters, fechaDesde: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Fecha hasta
                </label>
                <input
                  type="date"
                  value={filters.fechaHasta || ''}
                  onChange={(e) => setFilters({ ...filters, fechaHasta: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Proveedor</label>
                <select
                  value={filters.proveedorId || ''}
                  onChange={(e) =>
                    setFilters({ ...filters, proveedorId: e.target.value || undefined })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todos</option>
                  {proveedores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
                <select
                  value={filters.categoriaId || ''}
                  onChange={(e) =>
                    setFilters({ ...filters, categoriaId: e.target.value || undefined })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todas</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tipo Comprobante
                </label>
                <select
                  value={filters.tipoComprobante || ''}
                  onChange={(e) =>
                    setFilters({ ...filters, tipoComprobante: e.target.value || undefined })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todos</option>
                  <option value="FACTURA_A">Factura A</option>
                  <option value="FACTURA_B">Factura B</option>
                  <option value="REMITO">Remito</option>
                  <option value="EFECTIVO">Efectivo</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                <select
                  value={filters.estado || ''}
                  onChange={(e) => setFilters({ ...filters, estado: e.target.value || undefined })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todos</option>
                  <option value="BORRADOR">Borrador</option>
                  <option value="CONFIRMADO">Confirmado</option>
                  <option value="ANULADO">Anulado</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Moneda</label>
                <select
                  value={filters.moneda || ''}
                  onChange={(e) => setFilters({ ...filters, moneda: e.target.value || undefined })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todas</option>
                  <option value="ARS">ARS</option>
                  <option value="USD">USD</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Adjuntos</label>
                <select
                  value={
                    filters.conAdjunto === undefined ? '' : filters.conAdjunto ? 'true' : 'false'
                  }
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      conAdjunto: e.target.value === '' ? undefined : e.target.value === 'true',
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todos</option>
                  <option value="true">Con adjunto</option>
                  <option value="false">Sin adjunto</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Factura</label>
                <select
                  value={
                    filters.conFactura === undefined ? '' : filters.conFactura ? 'true' : 'false'
                  }
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      conFactura: e.target.value === '' ? undefined : e.target.value === 'true',
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todos</option>
                  <option value="true">Con factura</option>
                  <option value="false">Sin factura</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Pago</label>
                <select
                  value={
                    filters.conPago === undefined ? '' : filters.conPago ? 'true' : 'false'
                  }
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      conPago: e.target.value === '' ? undefined : e.target.value === 'true',
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todos</option>
                  <option value="true">Con pago</option>
                  <option value="false">Sin pago</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Recepción</label>
                <select
                  value={filters.estadoRecepcion || ''}
                  onChange={(e) => setFilters({ ...filters, estadoRecepcion: e.target.value || undefined })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent text-sm"
                >
                  <option value="">Todos</option>
                  <option value="RECIBIDO">Recibido</option>
                  <option value="NO_RECIBIDO">No Recibido</option>
                </select>
              </div>

              <div className="lg:col-span-4 flex justify-end">
                <button
                  onClick={() => {
                    setFilters({});
                    setSearchTerm('');
                  }}
                  className="px-4 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Limpiar filtros
                </button>
              </div>
            </div>
          )}
        </div>

        {paginatedPedidos.length === 0 ? (
          <div className="p-12 text-center">
            <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">
              {searchTerm || Object.keys(filters).length > 0
                ? 'No se encontraron pedidos con los filtros aplicados'
                : 'No hay pedidos registrados'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Fecha
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Proveedor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Categoría
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Checks
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {paginatedPedidos.map((pedido: any) => (
                    <tr key={pedido.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-slate-900">
                        {format(new Date(pedido.fecha_compra), 'dd/MM/yyyy')}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">
                          {pedido.proveedor?.nombre || '-'}
                        </div>
                        {pedido.nro_comprobante && (
                          <div className="text-xs text-slate-500 mt-1">
                            Nro: {pedido.nro_comprobante}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {pedido.categoria?.nombre || '-'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="font-semibold text-slate-900">
                          {formatCurrency(pedido.total_calculado || 0, pedido.moneda)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <div className="flex items-center gap-1" title={pedido.has_factura ? 'Con factura' : 'Sin factura'}>
                            {pedido.has_factura ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-slate-300" />
                            )}
                            <FileText className="w-4 h-4 text-slate-400" />
                          </div>
                          <div className="flex items-center gap-1" title={pedido.has_pago ? 'Con pago' : 'Sin pago'}>
                            {pedido.has_pago ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-slate-300" />
                            )}
                            <CreditCard className="w-4 h-4 text-slate-400" />
                          </div>
                          <div className="flex items-center gap-1" title={pedido.estado_recepcion === 'RECIBIDO' ? 'Recibido' : 'No recibido'}>
                            {pedido.estado_recepcion === 'RECIBIDO' ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-slate-300" />
                            )}
                            <Package className="w-4 h-4 text-slate-400" />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                              pedido.estado === 'PAGADO'
                                ? 'bg-green-100 text-green-800'
                              : pedido.estado === 'FACTURADO'
                                ? 'bg-blue-100 text-blue-800'
                              : pedido.estado === 'ANULADO'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {pedido.estado}
                          </span>
                          {pedido.estado === 'FACTURADO' && !pedido.has_pago && (
                            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
                              Pend. Pago
                            </span>
                          )}
                          {!pedido.has_factura && pedido.estado !== 'BORRADOR' && (
                            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                              Sin factura
                            </span>
                          )}
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                              pedido.estado_recepcion === 'RECIBIDO'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {pedido.estado_recepcion === 'RECIBIDO' ? 'Recibido' : 'No recibido'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/pedidos/${pedido.id}`)}
                            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                            title="Ver/Editar"
                          >
                            <Eye className="w-4 h-4 text-slate-600" />
                          </button>
                          {isAdmin && pedido.estado !== 'ANULADO' && (
                            <button
                              onClick={() => handleAnular(pedido.id)}
                              className="p-2 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
                              title="Anular"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                          {isAdmin && pedido.eliminado && (
                            <button
                              onClick={() => handleRestore(pedido.id)}
                              className="p-2 rounded-lg hover:bg-green-50 text-green-600 transition-colors"
                              title="Restaurar"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
                          {isAdmin && !pedido.eliminado && (
                            <button
                              onClick={() => handleSoftDelete(pedido.id)}
                              className="p-2 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
                              title="Eliminar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                <div className="text-sm text-slate-600">
                  Mostrando {(currentPage - 1) * itemsPerPage + 1} a{' '}
                  {Math.min(currentPage * itemsPerPage, filteredPedidos.length)} de{' '}
                  {filteredPedidos.length} pedidos
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Anterior
                  </button>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
