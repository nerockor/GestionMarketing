import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { pedidosService } from '../services/pedidos.service';
import { proveedoresService } from '../services/proveedores.service';
import { categoriasService } from '../services/categorias.service';
import { pedidoFacturasService } from '../services/pedido-facturas.service';
import { pedidoPagosService, type MetodoPago } from '../services/pedido-pagos.service';
import FileUpload from '../components/FileUpload';
import Modal from '../components/Modal';
import { Plus, Trash2, Save, ArrowLeft, Loader2, AlertCircle, FileText, ExternalLink, Package } from 'lucide-react';
import { format } from 'date-fns';

type Item = {
  producto: string;
  cantidad: number;
  precio_unitario: number | null;
  notas_item: string;
};

export default function PedidoForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { isAdmin, isEditor } = useAuth();
  const canEdit = isAdmin || isEditor;

  const [loading, setLoading] = useState(!!id);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [proveedores, setProveedores] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [facturas, setFacturas] = useState<any[]>([]);
  const [pagos, setPagos] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    fecha_compra: format(new Date(), 'yyyy-MM-dd'),
    proveedor_id: '',
    categoria_id: '',
    tipo_comprobante: 'FACTURA_B' as const,
    nro_comprobante: '',
    forma_pago: 'TRANSFERENCIA' as const,
    moneda: 'ARS' as const,
    observaciones: '',
    estado: 'BORRADOR' as const,
    estado_recepcion: 'NO_RECIBIDO' as const,
  });

  const [items, setItems] = useState<Item[]>([
    { producto: '', cantidad: 1, precio_unitario: null, notas_item: '' },
  ]);

  const [showNewProveedorModal, setShowNewProveedorModal] = useState(false);
  const [newProveedorNombre, setNewProveedorNombre] = useState('');
  const [showFacturaModal, setShowFacturaModal] = useState(false);
  const [facturaTipo, setFacturaTipo] = useState<'FACTURA' | 'REMITO' | 'OTRO'>('FACTURA');
  const [showPagoModal, setShowPagoModal] = useState(false);
  const [pagoForm, setPagoForm] = useState({
    metodo_pago: 'TRANSFERENCIA' as MetodoPago,
    fecha_pago: format(new Date(), 'yyyy-MM-dd'),
    importe: '',
    moneda: 'ARS' as const,
    notas: '',
  });
  const [pagoFile, setPagoFile] = useState<File | null>(null);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [proveedoresData, categoriasData] = await Promise.all([
        proveedoresService.getAll({ activo: true }),
        categoriasService.getAll({ activa: true }),
      ]);
      setProveedores(proveedoresData);
      setCategorias(categoriasData);

      if (id) {
        const pedido = await pedidosService.getById(id);
        if (pedido) {
          setFormData({
            fecha_compra: pedido.fecha_compra,
            proveedor_id: pedido.proveedor_id,
            categoria_id: pedido.categoria_id,
            tipo_comprobante: pedido.tipo_comprobante,
            nro_comprobante: pedido.nro_comprobante || '',
            forma_pago: pedido.forma_pago,
            moneda: pedido.moneda,
            observaciones: pedido.observaciones || '',
            estado: pedido.estado,
            estado_recepcion: pedido.estado_recepcion || 'NO_RECIBIDO',
          });

          if (pedido.items && pedido.items.length > 0) {
            setItems(
              pedido.items.map((item: any) => ({
                producto: item.producto,
                cantidad: item.cantidad,
                precio_unitario: item.precio_unitario,
                notas_item: item.notas_item || '',
              }))
            );
          }

          const [facturasData, pagosData] = await Promise.all([
            pedidoFacturasService.getByPedidoId(id),
            pedidoPagosService.getByPedidoId(id),
          ]);
          setFacturas(facturasData);
          setPagos(pagosData);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = () => {
    setItems([...items, { producto: '', cantidad: 1, precio_unitario: null, notas_item: '' }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof Item, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => {
      const subtotal = item.cantidad * (item.precio_unitario || 0);
      return sum + subtotal;
    }, 0);
  };

  const hasIncompleteItems = () => {
    return items.some((item) => !item.producto.trim() || item.precio_unitario === null);
  };

  const handleCreateProveedor = async () => {
    if (!newProveedorNombre.trim()) return;
    try {
      const nuevoProveedor = await proveedoresService.create({
        nombre: newProveedorNombre,
        contacto_nombre: null,
        telefono: null,
        email: null,
        cuit: null,
        direccion: null,
        notas: 'Creado desde pedido',
      });
      setProveedores([...proveedores, nuevoProveedor]);
      setFormData({ ...formData, proveedor_id: nuevoProveedor.id });
      setNewProveedorNombre('');
      setShowNewProveedorModal(false);
    } catch (err: any) {
      setError(err.message || 'Error al crear proveedor');
    }
  };

  const handleUploadFactura = async (file: File) => {
    if (!id) {
      setError('Debes guardar el pedido antes de subir facturas');
      return;
    }
    try {
      const factura = await pedidoFacturasService.uploadFactura({
        pedido_id: id,
        tipo: facturaTipo,
        archivo: file,
      });
      setFacturas([...facturas, factura]);
    } catch (err: any) {
      throw err;
    }
  };

  const handleDeleteFactura = async (facturaId: string) => {
    if (!confirm('¿Eliminar esta factura?')) return;
    try {
      await pedidoFacturasService.delete(facturaId);
      setFacturas(facturas.filter((f) => f.id !== facturaId));
    } catch (err: any) {
      setError(err.message || 'Error al eliminar factura');
    }
  };

  const handleRegistrarPago = async () => {
    if (!id) {
      setError('Debes guardar el pedido antes de registrar pagos');
      return;
    }
    try {
      setSubmitting(true);
      const pago = await pedidoPagosService.create({
        pedido_id: id,
        metodo_pago: pagoForm.metodo_pago,
        fecha_pago: pagoForm.fecha_pago,
        importe: pagoForm.importe ? parseFloat(pagoForm.importe) : undefined,
        moneda: pagoForm.moneda,
        comprobante: pagoFile || undefined,
        notas: pagoForm.notas || undefined,
      });
      setPagos([...pagos, pago]);
      setShowPagoModal(false);
      setPagoForm({
        metodo_pago: 'TRANSFERENCIA',
        fecha_pago: format(new Date(), 'yyyy-MM-dd'),
        importe: '',
        moneda: 'ARS',
        notas: '',
      });
      setPagoFile(null);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Error al registrar pago');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePago = async (pagoId: string) => {
    if (!confirm('¿Eliminar este pago?')) return;
    try {
      await pedidoPagosService.delete(pagoId);
      setPagos(pagos.filter((p) => p.id !== pagoId));
    } catch (err: any) {
      setError(err.message || 'Error al eliminar pago');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    if (!formData.proveedor_id || !formData.categoria_id) {
      setError('Debes seleccionar proveedor y categoría');
      return;
    }

    if (items.length === 0 || items.every((i) => !i.producto.trim())) {
      setError('Debes agregar al menos un item');
      return;
    }

    setSubmitting(true);
    try {
      const itemsData = items
        .filter((i) => i.producto.trim())
        .map((i) => ({
          producto: i.producto,
          cantidad: i.cantidad,
          precio_unitario: i.precio_unitario || null,
          notas_item: i.notas_item || null,
        }));

      if (id) {
        await pedidosService.update(id, formData, itemsData);
      } else {
        const newPedido = await pedidosService.create(formData, itemsData);
        navigate(`/pedidos/${newPedido.id}`);
        return;
      }

      navigate('/pedidos');
    } catch (err: any) {
      setError(err.message || 'Error al guardar pedido');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-slate-600" />
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: formData.moneda === 'USD' ? 'USD' : 'ARS',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/pedidos')}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {id ? 'Editar Pedido' : 'Nuevo Pedido'}
            </h1>
          </div>
        </div>
        {id && (
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold ${
                formData.estado === 'PAGADO'
                  ? 'bg-green-100 text-green-800'
                : formData.estado === 'FACTURADO'
                  ? 'bg-blue-100 text-blue-800'
                : formData.estado === 'ANULADO'
                ? 'bg-red-100 text-red-800'
                : 'bg-slate-100 text-slate-800'
              }`}
            >
              {formData.estado}
            </span>
            <span
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold ${
                formData.estado_recepcion === 'RECIBIDO'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Package className="w-4 h-4" />
              {formData.estado_recepcion === 'RECIBIDO' ? 'Recibido' : 'No Recibido'}
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {hasIncompleteItems() && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
          Algunos items no tienen precio unitario. El pedido está incompleto.
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Información del Pedido</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Fecha de Compra <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.fecha_compra}
                onChange={(e) => setFormData({ ...formData, fecha_compra: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Proveedor <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  value={formData.proveedor_id}
                  onChange={(e) => setFormData({ ...formData, proveedor_id: e.target.value })}
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                  required
                >
                  <option value="">Seleccionar...</option>
                  {proveedores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowNewProveedorModal(true)}
                  className="px-3 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  title="Crear proveedor rápido"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Categoría <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.categoria_id}
                onChange={(e) => setFormData({ ...formData, categoria_id: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                required
              >
                <option value="">Seleccionar...</option>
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
                value={formData.tipo_comprobante}
                onChange={(e: any) => setFormData({ ...formData, tipo_comprobante: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              >
                <option value="FACTURA_A">Factura A</option>
                <option value="FACTURA_B">Factura B</option>
                <option value="REMITO">Remito</option>
                <option value="EFECTIVO">Efectivo</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nro Comprobante
              </label>
              <input
                type="text"
                value={formData.nro_comprobante}
                onChange={(e) => setFormData({ ...formData, nro_comprobante: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                placeholder="0001-00001234"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Forma de Pago</label>
              <select
                value={formData.forma_pago}
                onChange={(e: any) => setFormData({ ...formData, forma_pago: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              >
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TARJETA_CREDITO">Tarjeta Crédito</option>
                <option value="TARJETA_REGALOS">Tarjeta Regalos</option>
                <option value="MERCADOPAGO">MercadoPago</option>
                <option value="OTRO">Otro</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Moneda</label>
              <select
                value={formData.moneda}
                onChange={(e: any) => setFormData({ ...formData, moneda: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              >
                <option value="ARS">ARS (Pesos)</option>
                <option value="USD">USD (Dólares)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
              <select
                value={formData.estado}
                onChange={(e: any) => setFormData({ ...formData, estado: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              >
                <option value="BORRADOR">Borrador</option>
                <option value="FACTURADO">Facturado</option>
                {isAdmin && <option value="PAGADO">Pagado</option>}
                {isAdmin && <option value="ANULADO">Anulado</option>}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                <Package className="w-4 h-4" />
                Estado de Recepción
              </label>
              <select
                value={formData.estado_recepcion}
                onChange={(e: any) => setFormData({ ...formData, estado_recepcion: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              >
                <option value="NO_RECIBIDO">No Recibido</option>
                <option value="RECIBIDO">Recibido</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Observaciones</label>
              <textarea
                value={formData.observaciones}
                onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                rows={2}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                placeholder="Notas adicionales..."
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Items del Pedido</h2>
            <button
              type="button"
              onClick={handleAddItem}
              className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Agregar Item
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold text-slate-700">Producto</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-700">Cantidad</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-700">Precio Unit.</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-700">Subtotal</th>
                  <th className="px-4 py-2 text-left font-semibold text-slate-700">Notas</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((item, index) => {
                  const subtotal = item.cantidad * (item.precio_unitario || 0);
                  return (
                    <tr key={index}>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={item.producto}
                          onChange={(e) => handleItemChange(index, 'producto', e.target.value)}
                          className="w-full px-2 py-1 border border-slate-300 rounded focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                          placeholder="Nombre del producto"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          value={item.cantidad}
                          onChange={(e) =>
                            handleItemChange(index, 'cantidad', parseInt(e.target.value) || 1)
                          }
                          min="1"
                          className="w-20 px-2 py-1 border border-slate-300 rounded focus:ring-2 focus:ring-slate-500 focus:border-transparent text-right"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          value={item.precio_unitario || ''}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              'precio_unitario',
                              e.target.value ? parseFloat(e.target.value) : null
                            )
                          }
                          step="0.01"
                          className="w-28 px-2 py-1 border border-slate-300 rounded focus:ring-2 focus:ring-slate-500 focus:border-transparent text-right"
                          placeholder="0.00"
                        />
                      </td>
                      <td className="px-4 py-2 text-right font-medium text-slate-900">
                        {formatCurrency(subtotal)}
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={item.notas_item}
                          onChange={(e) => handleItemChange(index, 'notas_item', e.target.value)}
                          className="w-full px-2 py-1 border border-slate-300 rounded focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                          placeholder="Notas..."
                        />
                      </td>
                      <td className="px-4 py-2">
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(index)}
                            className="p-1 rounded hover:bg-red-50 text-red-600 transition-colors"
                            title="Eliminar item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 border-t-2 border-slate-300">
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-right font-bold text-slate-900">
                    Total:
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900 text-lg">
                    {formatCurrency(calculateTotal())}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {id && (
          <>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900">Facturas/Remitos del Proveedor</h2>
                <button
                  type="button"
                  onClick={() => setShowFacturaModal(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Subir Factura/Remito
                </button>
              </div>

              {facturas.length === 0 ? (
                <p className="text-slate-600 text-sm">No hay facturas cargadas</p>
              ) : (
                <div className="space-y-2">
                  {facturas.map((fact) => (
                    <div
                      key={fact.id}
                      className="flex items-center justify-between p-3 border border-slate-200 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-slate-400" />
                        <div>
                          <div className="font-medium text-slate-900">{fact.nombre_archivo}</div>
                          <div className="text-xs text-slate-500">
                            {fact.tipo} - {format(new Date(fact.creado_en), 'dd/MM/yyyy HH:mm')}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const url = await pedidoFacturasService.getSignedUrl(fact.archivo_url);
                            window.open(url, '_blank');
                          }}
                          className="p-2 rounded hover:bg-slate-100 transition-colors"
                          title="Ver archivo"
                        >
                          <ExternalLink className="w-4 h-4 text-slate-600" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleDeleteFactura(fact.id)}
                            className="p-2 rounded hover:bg-red-50 text-red-600 transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Pago</h2>
                  {pagos.length === 0 && (
                    <p className="text-sm text-orange-600 mt-1">Pendiente de pago</p>
                  )}
                  {pagos.length > 0 && (
                    <p className="text-sm text-green-600 mt-1">Pagado</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowPagoModal(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Registrar Pago
                </button>
              </div>

              {pagos.length === 0 ? (
                <p className="text-slate-600 text-sm">No hay pagos registrados</p>
              ) : (
                <div className="space-y-2">
                  {pagos.map((pago) => (
                    <div
                      key={pago.id}
                      className="flex items-center justify-between p-3 border border-slate-200 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-green-600" />
                        <div>
                          <div className="font-medium text-slate-900">
                            {pago.metodo_pago.replace(/_/g, ' ')}
                            {pago.importe && ` - ${formatCurrency(pago.importe)}`}
                          </div>
                          <div className="text-xs text-slate-500">
                            {format(new Date(pago.fecha_pago), 'dd/MM/yyyy')}
                            {pago.notas && ` - ${pago.notas}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {pago.comprobante_url && (
                          <button
                            type="button"
                            onClick={async () => {
                              const url = await pedidoPagosService.getSignedUrl(pago.comprobante_url);
                              window.open(url, '_blank');
                            }}
                            className="p-2 rounded hover:bg-slate-100 transition-colors"
                            title="Ver comprobante"
                          >
                            <ExternalLink className="w-4 h-4 text-slate-600" />
                          </button>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleDeletePago(pago.id)}
                            className="p-2 rounded hover:bg-red-50 text-red-600 transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate('/pedidos')}
            className="flex-1 px-4 py-3 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-medium"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting || !canEdit}
            className="flex-1 px-4 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Guardar Pedido
              </>
            )}
          </button>
        </div>
      </form>

      <Modal
        isOpen={showNewProveedorModal}
        onClose={() => setShowNewProveedorModal(false)}
        title="Crear Proveedor Rápido"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nombre del Proveedor
            </label>
            <input
              type="text"
              value={newProveedorNombre}
              onChange={(e) => setNewProveedorNombre(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              placeholder="Ej: Proveedor XYZ"
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowNewProveedorModal(false)}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleCreateProveedor}
              disabled={!newProveedorNombre.trim()}
              className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Crear
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showFacturaModal}
        onClose={() => setShowFacturaModal(false)}
        title="Subir Factura/Remito"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de Comprobante</label>
            <select
              value={facturaTipo}
              onChange={(e: any) => setFacturaTipo(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
            >
              <option value="FACTURA">Factura</option>
              <option value="REMITO">Remito</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>
          <FileUpload
            onUpload={async (file) => {
              await handleUploadFactura(file);
              setShowFacturaModal(false);
            }}
          />
        </div>
      </Modal>

      <Modal
        isOpen={showPagoModal}
        onClose={() => setShowPagoModal(false)}
        title="Registrar Pago"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Método de Pago <span className="text-red-500">*</span>
            </label>
            <select
              value={pagoForm.metodo_pago}
              onChange={(e: any) => setPagoForm({ ...pagoForm, metodo_pago: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
            >
              <option value="TRANSFERENCIA">Transferencia</option>
              <option value="EFECTIVO">Efectivo</option>
              <option value="TARJETA_CREDITO">Tarjeta Crédito</option>
              <option value="TARJETA_REGALOS">Tarjeta Regalos</option>
              <option value="MERCADOPAGO">MercadoPago</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Fecha de Pago <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={pagoForm.fecha_pago}
              onChange={(e) => setPagoForm({ ...pagoForm, fecha_pago: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Importe</label>
              <input
                type="number"
                value={pagoForm.importe}
                onChange={(e) => setPagoForm({ ...pagoForm, importe: e.target.value })}
                step="0.01"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Moneda</label>
              <select
                value={pagoForm.moneda}
                onChange={(e: any) => setPagoForm({ ...pagoForm, moneda: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              >
                <option value="ARS">ARS</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notas</label>
            <textarea
              value={pagoForm.notas}
              onChange={(e) => setPagoForm({ ...pagoForm, notas: e.target.value })}
              rows={2}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              placeholder="Notas adicionales sobre el pago..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Comprobante de Pago
            </label>
            <input
              type="file"
              onChange={(e) => setPagoFile(e.target.files?.[0] || null)}
              accept="application/pdf,image/*"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
            />
            {pagoFile && (
              <p className="text-xs text-slate-600 mt-1">Archivo: {pagoFile.name}</p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowPagoModal(false);
                setPagoForm({
                  metodo_pago: 'TRANSFERENCIA',
                  fecha_pago: format(new Date(), 'yyyy-MM-dd'),
                  importe: '',
                  moneda: 'ARS',
                  notas: '',
                });
                setPagoFile(null);
              }}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleRegistrarPago}
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                'Registrar Pago'
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
