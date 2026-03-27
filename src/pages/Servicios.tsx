import { useState, useEffect } from 'react';
import { Package, Plus, Edit2, Power, Search, Filter } from 'lucide-react';
import { serviciosService } from '../services/servicios.service';
import { useAuth } from '../contexts/AuthContext';
import Modal from '../components/Modal';
import type { Database } from '../lib/database.types';

type Servicio = Database['public']['Tables']['servicios']['Row'];

interface ServicioFormData {
  nombre: string;
  descripcion: string;
  tipo: 'MENSUAL' | 'UNICO' | 'POR_PERIODO';
  duracion_meses_default: number;
  precio_referencia: string;
  moneda_default: 'ARS' | 'USD';
}

export default function Servicios() {
  const { isAdmin, profile } = useAuth();
  const canEdit = profile?.rol === 'ADMIN' || profile?.rol === 'EDITOR';

  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactivos, setShowInactivos] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingServicio, setEditingServicio] = useState<Servicio | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState<ServicioFormData>({
    nombre: '',
    descripcion: '',
    tipo: 'MENSUAL',
    duracion_meses_default: 1,
    precio_referencia: '',
    moneda_default: 'ARS'
  });

  const loadServicios = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await serviciosService.getAll(showInactivos);
      setServicios(data);
    } catch (err: any) {
      setError(err.message || 'Error al cargar servicios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServicios();
  }, [showInactivos]);

  const handleNew = () => {
    setEditingServicio(null);
    setFormData({
      nombre: '',
      descripcion: '',
      tipo: 'MENSUAL',
      duracion_meses_default: 1,
      precio_referencia: '',
      moneda_default: 'ARS'
    });
    setShowModal(true);
  };

  const handleEdit = (servicio: Servicio) => {
    setEditingServicio(servicio);
    setFormData({
      nombre: servicio.nombre || '',
      descripcion: servicio.descripcion || '',
      tipo: (servicio.tipo as 'MENSUAL' | 'UNICO' | 'POR_PERIODO') || 'MENSUAL',
      duracion_meses_default: servicio.duracion_meses_default || 1,
      precio_referencia: servicio.precio_referencia?.toString() || '',
      moneda_default: (servicio.moneda_default as 'ARS' | 'USD') || 'ARS'
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.nombre.trim()) {
      alert('El nombre es obligatorio');
      return;
    }

    try {
      setSaving(true);

      const dataToSave = {
        ...formData,
        precio_referencia: formData.precio_referencia ? parseFloat(formData.precio_referencia) : null
      };

      if (editingServicio) {
        await serviciosService.update(editingServicio.id, dataToSave);
      } else {
        await serviciosService.create(dataToSave);
      }

      await loadServicios();
      setShowModal(false);
    } catch (err: any) {
      alert(err.message || 'Error al guardar servicio');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActivo = async (servicio: Servicio) => {
    if (!isAdmin) {
      alert('Solo los administradores pueden activar/desactivar servicios');
      return;
    }

    const confirmMsg = servicio.activo
      ? '¿Desactivar este servicio?'
      : '¿Activar este servicio?';

    if (!confirm(confirmMsg)) return;

    try {
      if (servicio.activo) {
        await serviciosService.deactivate(servicio.id);
      } else {
        await serviciosService.update(servicio.id, { activo: true });
      }
      await loadServicios();
    } catch (err: any) {
      alert(err.message || 'Error al cambiar estado del servicio');
    }
  };

  const filteredServicios = servicios.filter(servicio => {
    const searchLower = searchTerm.toLowerCase();
    return (
      servicio.nombre?.toLowerCase().includes(searchLower) ||
      servicio.descripcion?.toLowerCase().includes(searchLower)
    );
  });

  const getTipoBadge = (tipo: string) => {
    switch (tipo) {
      case 'MENSUAL':
        return 'bg-blue-100 text-blue-800';
      case 'UNICO':
        return 'bg-purple-100 text-purple-800';
      case 'POR_PERIODO':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Package className="h-8 w-8 text-green-600" />
            <h1 className="text-3xl font-bold text-gray-900">Servicios</h1>
          </div>
          {canEdit && (
            <button
              onClick={handleNew}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus className="h-5 w-5" />
              Nuevo Servicio
            </button>
          )}
        </div>
        <p className="text-gray-600">
          Catálogo de servicios de marketing que se ofrecen a los clientes.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar servicios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <button
              onClick={() => setShowInactivos(!showInactivos)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                showInactivos
                  ? 'bg-green-50 border-green-200 text-green-700'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Filter className="h-4 w-4" />
              {showInactivos ? 'Mostrar solo activos' : 'Incluir inactivos'}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">
            Cargando servicios...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">
            {error}
          </div>
        ) : filteredServicios.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            {searchTerm ? 'No se encontraron servicios con ese criterio' : 'No hay servicios registrados'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nombre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Duración Default
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Precio Ref.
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
                {filteredServicios.map((servicio) => (
                  <tr key={servicio.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-gray-900">{servicio.nombre}</div>
                        {servicio.descripcion && (
                          <div className="text-sm text-gray-500">{servicio.descripcion}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getTipoBadge(servicio.tipo || '')}`}>
                        {servicio.tipo}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {servicio.duracion_meses_default} {servicio.duracion_meses_default === 1 ? 'mes' : 'meses'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {servicio.precio_referencia
                        ? `${servicio.moneda_default} ${Number(servicio.precio_referencia).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '-'
                      }
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        servicio.activo
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {servicio.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(servicio)}
                            className="text-green-600 hover:text-green-900"
                            title="Editar"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleToggleActivo(servicio)}
                              className={`${
                                servicio.activo
                                  ? 'text-red-600 hover:text-red-900'
                                  : 'text-green-600 hover:text-green-900'
                              }`}
                              title={servicio.activo ? 'Desactivar' : 'Activar'}
                            >
                              <Power className="h-4 w-4" />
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

      {showModal && (
        <Modal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          title={editingServicio ? 'Editar Servicio' : 'Nuevo Servicio'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descripción
              </label>
              <textarea
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tipo <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.tipo}
                onChange={(e) => setFormData({ ...formData, tipo: e.target.value as 'MENSUAL' | 'UNICO' | 'POR_PERIODO' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              >
                <option value="MENSUAL">MENSUAL</option>
                <option value="UNICO">ÚNICO</option>
                <option value="POR_PERIODO">POR PERÍODO</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duración Default (meses)
              </label>
              <input
                type="number"
                min="1"
                value={formData.duracion_meses_default}
                onChange={(e) => setFormData({ ...formData, duracion_meses_default: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Precio Referencia
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.precio_referencia}
                  onChange={(e) => setFormData({ ...formData, precio_referencia: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Moneda
                </label>
                <select
                  value={formData.moneda_default}
                  onChange={(e) => setFormData({ ...formData, moneda_default: e.target.value as 'ARS' | 'USD' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                >
                  <option value="ARS">ARS</option>
                  <option value="USD">USD</option>
                </select>
              </div>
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
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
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
