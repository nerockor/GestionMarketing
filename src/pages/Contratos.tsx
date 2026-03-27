import { useState, useEffect } from 'react';
import { FileText, Plus, Edit2, Search, Filter } from 'lucide-react';
import { contratosService } from '../services/contratos.service';
import { clientesService } from '../services/clientes.service';
import { serviciosService } from '../services/servicios.service';
import { useAuth } from '../contexts/AuthContext';
import Modal from '../components/Modal';
import type { Database } from '../lib/database.types';
import { format, addMonths } from 'date-fns';

type Contrato = Database['public']['Tables']['contratos_servicios']['Row'];
type Cliente = Database['public']['Tables']['clientes']['Row'];
type Servicio = Database['public']['Tables']['servicios']['Row'];

interface ContratoConRelaciones extends Contrato {
  clientes?: {
    id: string;
    nombre: string;
  };
  servicios?: {
    id: string;
    nombre: string;
  };
}

interface ContratoFormData {
  cliente_id: string;
  servicio_id: string;
  fecha_inicio: string;
  fecha_fin: string;
  duracion_meses: string;
  periodicidad: 'MENSUAL' | 'UNICO';
  precio_acordado: string;
  moneda: 'ARS' | 'USD';
  forma_cobro: 'DINERO' | 'UNIDADES' | 'MIXTO';
  estado: 'ACTIVO' | 'PAUSADO' | 'FINALIZADO';
  notas: string;
}

export default function Contratos() {
  const { isAdmin, profile } = useAuth();
  const canEdit = profile?.rol === 'ADMIN' || profile?.rol === 'EDITOR';

  const [contratos, setContratos] = useState<ContratoConRelaciones[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEstado, setFilterEstado] = useState<string>('');

  const [showModal, setShowModal] = useState(false);
  const [editingContrato, setEditingContrato] = useState<Contrato | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState<ContratoFormData>({
    cliente_id: '',
    servicio_id: '',
    fecha_inicio: '',
    fecha_fin: '',
    duracion_meses: '',
    periodicidad: 'MENSUAL',
    precio_acordado: '',
    moneda: 'ARS',
    forma_cobro: 'DINERO',
    estado: 'ACTIVO',
    notas: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [contratosData, clientesData, serviciosData] = await Promise.all([
        contratosService.getAll(),
        clientesService.getAll(false),
        serviciosService.getAll(false)
      ]);
      setContratos(contratosData);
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
  }, []);

  useEffect(() => {
    if (formData.fecha_inicio && formData.duracion_meses && parseInt(formData.duracion_meses) > 0) {
      const fechaInicio = new Date(formData.fecha_inicio);
      const fechaFin = addMonths(fechaInicio, parseInt(formData.duracion_meses));
      setFormData(prev => ({ ...prev, fecha_fin: format(fechaFin, 'yyyy-MM-dd') }));
    }
  }, [formData.fecha_inicio, formData.duracion_meses]);

  useEffect(() => {
    if (formData.servicio_id) {
      const servicio = servicios.find(s => s.id === formData.servicio_id);
      if (servicio && !editingContrato) {
        setFormData(prev => ({
          ...prev,
          duracion_meses: servicio.duracion_meses_default?.toString() || '1',
          periodicidad: servicio.tipo === 'UNICO' ? 'UNICO' : 'MENSUAL',
          moneda: (servicio.moneda_default as 'ARS' | 'USD') || 'ARS'
        }));
      }
    }
  }, [formData.servicio_id, servicios, editingContrato]);

  const handleNew = () => {
    setEditingContrato(null);
    setFormData({
      cliente_id: '',
      servicio_id: '',
      fecha_inicio: format(new Date(), 'yyyy-MM-dd'),
      fecha_fin: '',
      duracion_meses: '1',
      periodicidad: 'MENSUAL',
      precio_acordado: '',
      moneda: 'ARS',
      forma_cobro: 'DINERO',
      estado: 'ACTIVO',
      notas: ''
    });
    setShowModal(true);
  };

  const handleEdit = (contrato: Contrato) => {
    setEditingContrato(contrato);
    setFormData({
      cliente_id: contrato.cliente_id || '',
      servicio_id: contrato.servicio_id || '',
      fecha_inicio: contrato.fecha_inicio || '',
      fecha_fin: contrato.fecha_fin || '',
      duracion_meses: contrato.duracion_meses?.toString() || '',
      periodicidad: (contrato.periodicidad as 'MENSUAL' | 'UNICO') || 'MENSUAL',
      precio_acordado: contrato.precio_acordado?.toString() || '',
      moneda: (contrato.moneda as 'ARS' | 'USD') || 'ARS',
      forma_cobro: (contrato.forma_cobro as 'DINERO' | 'UNIDADES' | 'MIXTO') || 'DINERO',
      estado: (contrato.estado as 'ACTIVO' | 'PAUSADO' | 'FINALIZADO') || 'ACTIVO',
      notas: contrato.notas || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.cliente_id || !formData.servicio_id || !formData.fecha_inicio) {
      alert('Cliente, Servicio y Fecha de inicio son obligatorios');
      return;
    }

    if (formData.forma_cobro === 'DINERO' && !formData.precio_acordado) {
      alert('Cuando la forma de cobro es DINERO, el precio es obligatorio');
      return;
    }

    try {
      setSaving(true);

      const dataToSave = {
        cliente_id: formData.cliente_id,
        servicio_id: formData.servicio_id,
        fecha_inicio: formData.fecha_inicio,
        fecha_fin: formData.fecha_fin || null,
        duracion_meses: formData.duracion_meses ? parseInt(formData.duracion_meses) : null,
        periodicidad: formData.periodicidad,
        precio_acordado: formData.precio_acordado ? parseFloat(formData.precio_acordado) : null,
        moneda: formData.moneda,
        forma_cobro: formData.forma_cobro,
        estado: formData.estado,
        notas: formData.notas || null
      };

      if (editingContrato) {
        await contratosService.update(editingContrato.id, dataToSave);
      } else {
        await contratosService.create(dataToSave);
      }

      await loadData();
      setShowModal(false);
    } catch (err: any) {
      alert(err.message || 'Error al guardar contrato');
    } finally {
      setSaving(false);
    }
  };

  const filteredContratos = contratos.filter(contrato => {
    const matchesSearch = searchTerm
      ? contrato.clientes?.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contrato.servicios?.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
      : true;

    const matchesEstado = filterEstado
      ? contrato.estado === filterEstado
      : true;

    return matchesSearch && matchesEstado;
  });

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'ACTIVO':
        return 'bg-green-100 text-green-800';
      case 'PAUSADO':
        return 'bg-yellow-100 text-yellow-800';
      case 'FINALIZADO':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <FileText className="h-8 w-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-900">Contratos</h1>
          </div>
          {canEdit && (
            <button
              onClick={handleNew}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Plus className="h-5 w-5" />
              Nuevo Contrato
            </button>
          )}
        </div>
        <p className="text-gray-600">
          Gestión de contratos y suscripciones de servicios con clientes.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por cliente o servicio..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="">Todos los estados</option>
                <option value="ACTIVO">ACTIVO</option>
                <option value="PAUSADO">PAUSADO</option>
                <option value="FINALIZADO">FINALIZADO</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">
            Cargando contratos...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">
            {error}
          </div>
        ) : filteredContratos.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            {searchTerm || filterEstado ? 'No se encontraron contratos con ese criterio' : 'No hay contratos registrados'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Servicio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Inicio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fin / Duración
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Precio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Forma Cobro
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  {canEdit && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredContratos.map((contrato) => (
                  <tr key={contrato.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">
                        {contrato.clientes?.nombre || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {contrato.servicios?.nombre || '-'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {contrato.periodicidad}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {contrato.fecha_inicio ? format(new Date(contrato.fecha_inicio), 'dd/MM/yyyy') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {contrato.fecha_fin ? (
                        <div>
                          <div>{format(new Date(contrato.fecha_fin), 'dd/MM/yyyy')}</div>
                          {contrato.duracion_meses && (
                            <div className="text-xs text-gray-500">{contrato.duracion_meses} meses</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500">Indefinido</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {contrato.precio_acordado
                        ? `${contrato.moneda} ${Number(contrato.precio_acordado).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '-'
                      }
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {contrato.forma_cobro}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getEstadoBadge(contrato.estado || '')}`}>
                        {contrato.estado}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEdit(contrato)}
                          className="text-purple-600 hover:text-purple-900"
                          title="Editar"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          title={editingContrato ? 'Editar Contrato' : 'Nuevo Contrato'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cliente <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.cliente_id}
                onChange={(e) => setFormData({ ...formData, cliente_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                required
              >
                <option value="">Seleccionar cliente...</option>
                {clientes.map(cliente => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Servicio <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.servicio_id}
                onChange={(e) => setFormData({ ...formData, servicio_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                required
              >
                <option value="">Seleccionar servicio...</option>
                {servicios.map(servicio => (
                  <option key={servicio.id} value={servicio.id}>
                    {servicio.nombre} ({servicio.tipo})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fecha Inicio <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.fecha_inicio}
                  onChange={(e) => setFormData({ ...formData, fecha_inicio: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Duración (meses)
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.duracion_meses}
                  onChange={(e) => setFormData({ ...formData, duracion_meses: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fecha Fin
              </label>
              <input
                type="date"
                value={formData.fecha_fin}
                onChange={(e) => setFormData({ ...formData, fecha_fin: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Se calcula automáticamente si defines la duración. Dejar vacío para contrato indefinido.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Periodicidad
              </label>
              <select
                value={formData.periodicidad}
                onChange={(e) => setFormData({ ...formData, periodicidad: e.target.value as 'MENSUAL' | 'UNICO' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="MENSUAL">MENSUAL</option>
                <option value="UNICO">ÚNICO</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Precio Acordado
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.precio_acordado}
                  onChange={(e) => setFormData({ ...formData, precio_acordado: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Moneda
                </label>
                <select
                  value={formData.moneda}
                  onChange={(e) => setFormData({ ...formData, moneda: e.target.value as 'ARS' | 'USD' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                >
                  <option value="ARS">ARS</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Forma de Cobro
              </label>
              <select
                value={formData.forma_cobro}
                onChange={(e) => setFormData({ ...formData, forma_cobro: e.target.value as 'DINERO' | 'UNIDADES' | 'MIXTO' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="DINERO">DINERO</option>
                <option value="UNIDADES">UNIDADES</option>
                <option value="MIXTO">MIXTO</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estado
              </label>
              <select
                value={formData.estado}
                onChange={(e) => setFormData({ ...formData, estado: e.target.value as 'ACTIVO' | 'PAUSADO' | 'FINALIZADO' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="ACTIVO">ACTIVO</option>
                <option value="PAUSADO">PAUSADO</option>
                <option value="FINALIZADO">FINALIZADO</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notas
              </label>
              <textarea
                value={formData.notas}
                onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                disabled={saving}
              >
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
