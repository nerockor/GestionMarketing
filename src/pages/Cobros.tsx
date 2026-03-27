import { useState, useEffect } from 'react';
import { DollarSign, Plus, FileText, CreditCard, Download } from 'lucide-react';
import { cobrosService } from '../services/cobros.service';
import { clientesService } from '../services/clientes.service';
import { serviciosService } from '../services/servicios.service';
import { useAuth } from '../contexts/AuthContext';
import Modal from '../components/Modal';
import { format } from 'date-fns';

interface CuentaConRelaciones {
  id: string;
  contrato_id: string;
  cliente_id: string;
  servicio_id: string;
  periodo_anio: number;
  periodo_mes: number;
  fecha_vencimiento: string | null;
  importe: number | null;
  moneda: string | null;
  estado: string | null;
  factura_id: string | null;
  pago_id: string | null;
  notas: string | null;
  clientes?: { id: string; nombre: string };
  servicios?: { id: string; nombre: string };
  contratos_servicios?: { id: string; forma_cobro: string };
  facturas_cliente?: { id: string; nro_factura: string | null; fecha_emision: string } | null;
  pagos_cliente?: { id: string; fecha_pago: string; metodo: string } | null;
}

export default function Cobros() {
  const { isAdmin, profile } = useAuth();
  const canEdit = profile?.rol === 'ADMIN' || profile?.rol === 'EDITOR';

  const [cuentas, setCuentas] = useState<CuentaConRelaciones[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [servicios, setServicios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [filterAnio, setFilterAnio] = useState<number>(currentYear);
  const [filterMes, setFilterMes] = useState<number | ''>('');
  const [filterCliente, setFilterCliente] = useState<string>('');
  const [filterServicio, setFilterServicio] = useState<string>('');
  const [filterEstado, setFilterEstado] = useState<string>('');

  const [showFacturaModal, setShowFacturaModal] = useState(false);
  const [showPagoModal, setShowPagoModal] = useState(false);
  const [selectedCuenta, setSelectedCuenta] = useState<CuentaConRelaciones | null>(null);
  const [generando, setGenerando] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const filters: any = {
        anio: filterAnio
      };

      if (filterMes !== '') filters.mes = filterMes;
      if (filterCliente) filters.cliente_id = filterCliente;
      if (filterServicio) filters.servicio_id = filterServicio;
      if (filterEstado) filters.estado = filterEstado;

      const [cuentasData, clientesData, serviciosData] = await Promise.all([
        cobrosService.getAll(filters),
        clientesService.getAll(false),
        serviciosService.getAll(false)
      ]);

      setCuentas(cuentasData);
      setClientes(clientesData);
      setServicios(serviciosData);
    } catch (err: any) {
      setError(err.message || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterAnio, filterMes, filterCliente, filterServicio, filterEstado]);

  const handleGenerarCuotas = async (meses: number = 0) => {
    if (!confirm(`¿Generar cuotas para ${meses === 0 ? 'el mes actual' : `los próximos ${meses + 1} meses`}?`)) {
      return;
    }

    try {
      setGenerando(true);
      const mesBase = filterMes || currentMonth;
      const resultado = await cobrosService.generarCuotas(filterAnio, mesBase, meses);

      alert(`Proceso completado:\n- Contratos procesados: ${resultado[0].contratos_procesados}\n- Cuotas generadas: ${resultado[0].cuotas_generadas}\n- Cuotas ya existentes: ${resultado[0].cuotas_existentes}`);

      await loadData();
    } catch (err: any) {
      alert(err.message || 'Error al generar cuotas');
    } finally {
      setGenerando(false);
    }
  };

  const handleEmitirFactura = (cuenta: CuentaConRelaciones) => {
    setSelectedCuenta(cuenta);
    setShowFacturaModal(true);
  };

  const handleRegistrarPago = (cuenta: CuentaConRelaciones) => {
    setSelectedCuenta(cuenta);
    setShowPagoModal(true);
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'PENDIENTE':
        return 'bg-yellow-100 text-yellow-800';
      case 'FACTURADO':
        return 'bg-blue-100 text-blue-800';
      case 'COBRADO':
        return 'bg-green-100 text-green-800';
      case 'VENCIDO':
        return 'bg-red-100 text-red-800';
      case 'ANULADO':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getMeses = () => {
    return [
      { value: 1, label: 'Enero' },
      { value: 2, label: 'Febrero' },
      { value: 3, label: 'Marzo' },
      { value: 4, label: 'Abril' },
      { value: 5, label: 'Mayo' },
      { value: 6, label: 'Junio' },
      { value: 7, label: 'Julio' },
      { value: 8, label: 'Agosto' },
      { value: 9, label: 'Septiembre' },
      { value: 10, label: 'Octubre' },
      { value: 11, label: 'Noviembre' },
      { value: 12, label: 'Diciembre' }
    ];
  };

  const exportToCSV = () => {
    const headers = ['Mes', 'Año', 'Cliente', 'Servicio', 'Importe', 'Moneda', 'Estado', 'Vencimiento', 'Factura', 'Pago'];

    const rows = cuentas.map(c => [
      c.periodo_mes,
      c.periodo_anio,
      c.clientes?.nombre || '',
      c.servicios?.nombre || '',
      c.importe || 'N/A',
      c.moneda || '',
      c.estado || '',
      c.fecha_vencimiento || '',
      c.facturas_cliente?.nro_factura || '',
      c.pagos_cliente?.metodo || ''
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `cobros-${filterAnio}-${filterMes || 'all'}.csv`;
    link.click();
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <DollarSign className="h-8 w-8 text-emerald-600" />
            <h1 className="text-3xl font-bold text-gray-900">Cobros</h1>
          </div>
          {canEdit && (
            <div className="flex gap-2">
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <Download className="h-4 w-4" />
                Exportar CSV
              </button>
              <button
                onClick={() => handleGenerarCuotas(0)}
                disabled={generando}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                <Plus className="h-5 w-5" />
                Generar Mes Actual
              </button>
              <button
                onClick={() => handleGenerarCuotas(2)}
                disabled={generando}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                <Plus className="h-5 w-5" />
                Generar 3 Meses
              </button>
            </div>
          )}
        </div>
        <p className="text-gray-600">
          Gestión de cuentas por cobrar, facturación y pagos de clientes.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Año</label>
              <input
                type="number"
                value={filterAnio}
                onChange={(e) => setFilterAnio(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Mes</label>
              <select
                value={filterMes}
                onChange={(e) => setFilterMes(e.target.value === '' ? '' : parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="">Todos</option>
                {getMeses().map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Cliente</label>
              <select
                value={filterCliente}
                onChange={(e) => setFilterCliente(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="">Todos</option>
                {clientes.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Servicio</label>
              <select
                value={filterServicio}
                onChange={(e) => setFilterServicio(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="">Todos</option>
                {servicios.map(s => (
                  <option key={s.id} value={s.id}>{s.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Estado</label>
              <select
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="">Todos</option>
                <option value="PENDIENTE">PENDIENTE</option>
                <option value="FACTURADO">FACTURADO</option>
                <option value="COBRADO">COBRADO</option>
                <option value="VENCIDO">VENCIDO</option>
                <option value="ANULADO">ANULADO</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setFilterAnio(currentYear);
                  setFilterMes('');
                  setFilterCliente('');
                  setFilterServicio('');
                  setFilterEstado('');
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
              >
                Limpiar filtros
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">
            Cargando cuentas por cobrar...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">
            {error}
          </div>
        ) : cuentas.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No hay cuentas por cobrar con los filtros aplicados
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Período
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Servicio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Importe
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vencimiento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Factura
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pago
                  </th>
                  {canEdit && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {cuentas.map((cuenta) => (
                  <tr key={cuenta.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {getMeses().find(m => m.value === cuenta.periodo_mes)?.label} {cuenta.periodo_anio}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {cuenta.clientes?.nombre || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{cuenta.servicios?.nombre || '-'}</div>
                      <div className="text-xs text-gray-500">{cuenta.contratos_servicios?.forma_cobro}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {cuenta.importe
                          ? `${cuenta.moneda} ${Number(cuenta.importe).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : 'Unidades'
                        }
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getEstadoBadge(cuenta.estado || '')}`}>
                        {cuenta.estado}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {cuenta.fecha_vencimiento ? format(new Date(cuenta.fecha_vencimiento), 'dd/MM/yyyy') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {cuenta.facturas_cliente ? (
                        <div>
                          <div>{cuenta.facturas_cliente.nro_factura || 'S/N'}</div>
                          <div className="text-xs">{format(new Date(cuenta.facturas_cliente.fecha_emision), 'dd/MM/yyyy')}</div>
                        </div>
                      ) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {cuenta.pagos_cliente ? (
                        <div>
                          <div>{cuenta.pagos_cliente.metodo}</div>
                          <div className="text-xs">{format(new Date(cuenta.pagos_cliente.fecha_pago), 'dd/MM/yyyy')}</div>
                        </div>
                      ) : '-'}
                    </td>
                    {canEdit && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          {cuenta.estado === 'PENDIENTE' && (
                            <button
                              onClick={() => handleEmitirFactura(cuenta)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Emitir Factura"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                          )}
                          {cuenta.estado === 'FACTURADO' && (
                            <button
                              onClick={() => handleRegistrarPago(cuenta)}
                              className="text-green-600 hover:text-green-900"
                              title="Registrar Pago"
                            >
                              <CreditCard className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showFacturaModal && selectedCuenta && (
        <FacturaModal
          cuenta={selectedCuenta}
          onClose={() => {
            setShowFacturaModal(false);
            setSelectedCuenta(null);
          }}
          onSuccess={() => {
            setShowFacturaModal(false);
            setSelectedCuenta(null);
            loadData();
          }}
        />
      )}

      {showPagoModal && selectedCuenta && (
        <PagoModal
          cuenta={selectedCuenta}
          onClose={() => {
            setShowPagoModal(false);
            setSelectedCuenta(null);
          }}
          onSuccess={() => {
            setShowPagoModal(false);
            setSelectedCuenta(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}

function FacturaModal({ cuenta, onClose, onSuccess }: {
  cuenta: CuentaConRelaciones;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    fecha_emision: format(new Date(), 'yyyy-MM-dd'),
    tipo: 'A' as 'A' | 'B',
    nro_factura: '',
    importe: cuenta.importe?.toString() || '',
    moneda: (cuenta.moneda as 'ARS' | 'USD') || 'ARS',
    notas: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);

      let archivoUrl: string | null = null;
      if (archivo) {
        const { facturasService } = await import('../services/facturas.service');
        archivoUrl = await facturasService.uploadArchivo(archivo);
      }

      const { facturasService } = await import('../services/facturas.service');
      const factura = await facturasService.create({
        cliente_id: cuenta.cliente_id,
        fecha_emision: formData.fecha_emision,
        tipo: formData.tipo,
        nro_factura: formData.nro_factura || null,
        importe: formData.importe ? parseFloat(formData.importe) : null,
        moneda: formData.moneda,
        archivo_url: archivoUrl,
        notas: formData.notas || null
      });

      await cobrosService.vincularFactura(cuenta.id, factura.id);

      alert('Factura emitida correctamente');
      onSuccess();
    } catch (err: any) {
      alert(err.message || 'Error al emitir factura');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Emitir Factura">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm text-gray-600">Cliente: <span className="font-medium text-gray-900">{cuenta.clientes?.nombre}</span></div>
          <div className="text-sm text-gray-600">Servicio: <span className="font-medium text-gray-900">{cuenta.servicios?.nombre}</span></div>
          <div className="text-sm text-gray-600">Período: <span className="font-medium text-gray-900">{cuenta.periodo_mes}/{cuenta.periodo_anio}</span></div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Fecha Emisión <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData.fecha_emision}
              onChange={(e) => setFormData({ ...formData, fecha_emision: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tipo
            </label>
            <select
              value={formData.tipo}
              onChange={(e) => setFormData({ ...formData, tipo: e.target.value as 'A' | 'B' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="A">A</option>
              <option value="B">B</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nro. Factura
          </label>
          <input
            type="text"
            value={formData.nro_factura}
            onChange={(e) => setFormData({ ...formData, nro_factura: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="0001-00000001"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Importe
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.importe}
              onChange={(e) => setFormData({ ...formData, importe: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Moneda
            </label>
            <select
              value={formData.moneda}
              onChange={(e) => setFormData({ ...formData, moneda: e.target.value as 'ARS' | 'USD' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="ARS">ARS</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Adjuntar PDF
          </label>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setArchivo(e.target.files?.[0] || null)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notas
          </label>
          <textarea
            value={formData.notas}
            onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            disabled={saving}
          >
            {saving ? 'Guardando...' : 'Emitir Factura'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PagoModal({ cuenta, onClose, onSuccess }: {
  cuenta: CuentaConRelaciones;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [comprobante, setComprobante] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    fecha_pago: format(new Date(), 'yyyy-MM-dd'),
    metodo: 'TRANSFERENCIA' as string,
    importe_dinero: cuenta.importe?.toString() || '',
    moneda: (cuenta.moneda as 'ARS' | 'USD') || 'ARS',
    notas: ''
  });

  const [unidades, setUnidades] = useState<Array<{ producto: string; cantidad: string; valor_ref: string }>>([
    { producto: '', cantidad: '', valor_ref: '' }
  ]);

  const formaCobro = cuenta.contratos_servicios?.forma_cobro || 'DINERO';

  const handleAddUnidad = () => {
    setUnidades([...unidades, { producto: '', cantidad: '', valor_ref: '' }]);
  };

  const handleRemoveUnidad = (index: number) => {
    setUnidades(unidades.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);

      let comprobanteUrl: string | null = null;
      if (comprobante) {
        const { pagosService } = await import('../services/pagos.service');
        comprobanteUrl = await pagosService.uploadComprobante(comprobante);
      }

      const { pagosService } = await import('../services/pagos.service');
      const pago = await pagosService.create({
        cliente_id: cuenta.cliente_id,
        fecha_pago: formData.fecha_pago,
        metodo: formData.metodo,
        importe_dinero: formData.importe_dinero ? parseFloat(formData.importe_dinero) : null,
        moneda: formData.moneda,
        comprobante_url: comprobanteUrl,
        notas: formData.notas || null
      });

      if (formaCobro === 'UNIDADES' || formaCobro === 'MIXTO') {
        const detallesValidos = unidades.filter(u => u.producto && u.cantidad);
        if (detallesValidos.length > 0) {
          await pagosService.createUnidadesDetalles(
            pago.id,
            detallesValidos.map(u => ({
              producto: u.producto,
              cantidad_unidades: parseFloat(u.cantidad),
              valor_referencia_unitario: u.valor_ref ? parseFloat(u.valor_ref) : null,
              notas: null
            }))
          );
        }
      }

      await cobrosService.vincularPago(cuenta.id, pago.id);

      alert('Pago registrado correctamente');
      onSuccess();
    } catch (err: any) {
      alert(err.message || 'Error al registrar pago');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Registrar Pago">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm text-gray-600">Cliente: <span className="font-medium text-gray-900">{cuenta.clientes?.nombre}</span></div>
          <div className="text-sm text-gray-600">Servicio: <span className="font-medium text-gray-900">{cuenta.servicios?.nombre}</span></div>
          <div className="text-sm text-gray-600">Período: <span className="font-medium text-gray-900">{cuenta.periodo_mes}/{cuenta.periodo_anio}</span></div>
          <div className="text-sm text-gray-600">Forma de cobro: <span className="font-medium text-gray-900">{formaCobro}</span></div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Fecha Pago <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData.fecha_pago}
              onChange={(e) => setFormData({ ...formData, fecha_pago: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Método
            </label>
            <select
              value={formData.metodo}
              onChange={(e) => setFormData({ ...formData, metodo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
            >
              <option value="TRANSFERENCIA">TRANSFERENCIA</option>
              <option value="EFECTIVO">EFECTIVO</option>
              <option value="TARJETA">TARJETA</option>
              <option value="MERCADOPAGO">MERCADOPAGO</option>
              <option value="UNIDADES">UNIDADES</option>
              <option value="MIXTO">MIXTO</option>
              <option value="OTRO">OTRO</option>
            </select>
          </div>
        </div>

        {(formaCobro === 'DINERO' || formaCobro === 'MIXTO') && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Importe {formaCobro === 'DINERO' && <span className="text-red-500">*</span>}
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.importe_dinero}
                onChange={(e) => setFormData({ ...formData, importe_dinero: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required={formaCobro === 'DINERO'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Moneda
              </label>
              <select
                value={formData.moneda}
                onChange={(e) => setFormData({ ...formData, moneda: e.target.value as 'ARS' | 'USD' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="ARS">ARS</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
        )}

        {(formaCobro === 'UNIDADES' || formaCobro === 'MIXTO') && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Unidades Entregadas
              </label>
              <button
                type="button"
                onClick={handleAddUnidad}
                className="text-sm text-green-600 hover:text-green-700"
              >
                + Agregar línea
              </button>
            </div>
            {unidades.map((unidad, index) => (
              <div key={index} className="grid grid-cols-4 gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Producto"
                  value={unidad.producto}
                  onChange={(e) => {
                    const newUnidades = [...unidades];
                    newUnidades[index].producto = e.target.value;
                    setUnidades(newUnidades);
                  }}
                  className="col-span-2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
                <input
                  type="number"
                  placeholder="Cantidad"
                  value={unidad.cantidad}
                  onChange={(e) => {
                    const newUnidades = [...unidades];
                    newUnidades[index].cantidad = e.target.value;
                    setUnidades(newUnidades);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
                <div className="flex gap-1">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Valor ref."
                    value={unidad.valor_ref}
                    onChange={(e) => {
                      const newUnidades = [...unidades];
                      newUnidades[index].valor_ref = e.target.value;
                      setUnidades(newUnidades);
                    }}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                  {unidades.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveUnidad(index)}
                      className="px-2 text-red-600 hover:text-red-700"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Adjuntar Comprobante
          </label>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setComprobante(e.target.files?.[0] || null)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notas
          </label>
          <textarea
            value={formData.notas}
            onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
            disabled={saving}
          >
            {saving ? 'Guardando...' : 'Registrar Pago'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
