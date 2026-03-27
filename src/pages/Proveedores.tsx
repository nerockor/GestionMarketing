import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { proveedoresService } from '../services/proveedores.service';
import Modal from '../components/Modal';
import { Users, Plus, Search, Edit2, Power, Loader2, AlertCircle } from 'lucide-react';

type Proveedor = {
  id: string;
  nombre: string;
  contacto_nombre: string | null;
  telefono: string | null;
  email: string | null;
  cuit: string | null;
  direccion: string | null;
  notas: string | null;
  activo: boolean;
  creado_en: string;
  actualizado_en: string | null;
};

type ProveedorFormData = Omit<Proveedor, 'id' | 'creado_en' | 'actualizado_en' | 'activo'>;

export default function Proveedores() {
  const { isAdmin, isEditor, isViewer } = useAuth();
  const canEdit = isAdmin || isEditor;

  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [filteredProveedores, setFilteredProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterActivo, setFilterActivo] = useState<boolean | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProveedor, setEditingProveedor] = useState<Proveedor | null>(null);
  const [formData, setFormData] = useState<ProveedorFormData>({
    nombre: '',
    contacto_nombre: '',
    telefono: '',
    email: '',
    cuit: '',
    direccion: '',
    notas: '',
  });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadProveedores();
  }, []);

  useEffect(() => {
    filterProveedores();
  }, [proveedores, searchTerm, filterActivo]);

  const loadProveedores = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await proveedoresService.getAll();
      setProveedores(data);
    } catch (err: any) {
      setError(err.message || 'Error al cargar proveedores');
    } finally {
      setLoading(false);
    }
  };

  const filterProveedores = () => {
    let filtered = [...proveedores];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.nombre.toLowerCase().includes(search) ||
          p.contacto_nombre?.toLowerCase().includes(search) ||
          p.email?.toLowerCase().includes(search) ||
          p.cuit?.toLowerCase().includes(search)
      );
    }

    if (filterActivo !== null) {
      filtered = filtered.filter((p) => p.activo === filterActivo);
    }

    setFilteredProveedores(filtered);
    setCurrentPage(1);
  };

  const handleOpenModal = (proveedor?: Proveedor) => {
    if (proveedor) {
      setEditingProveedor(proveedor);
      setFormData({
        nombre: proveedor.nombre,
        contacto_nombre: proveedor.contacto_nombre || '',
        telefono: proveedor.telefono || '',
        email: proveedor.email || '',
        cuit: proveedor.cuit || '',
        direccion: proveedor.direccion || '',
        notas: proveedor.notas || '',
      });
    } else {
      setEditingProveedor(null);
      setFormData({
        nombre: '',
        contacto_nombre: '',
        telefono: '',
        email: '',
        cuit: '',
        direccion: '',
        notas: '',
      });
    }
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProveedor(null);
    setFormData({
      nombre: '',
      contacto_nombre: '',
      telefono: '',
      email: '',
      cuit: '',
      direccion: '',
      notas: '',
    });
    setFormErrors({});
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};

    if (!formData.nombre.trim()) {
      errors.nombre = 'El nombre es obligatorio';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const dataToSubmit = {
        ...formData,
        contacto_nombre: formData.contacto_nombre || null,
        telefono: formData.telefono || null,
        email: formData.email || null,
        cuit: formData.cuit || null,
        direccion: formData.direccion || null,
        notas: formData.notas || null,
      };

      if (editingProveedor) {
        await proveedoresService.update(editingProveedor.id, dataToSubmit);
      } else {
        await proveedoresService.create(dataToSubmit);
      }

      await loadProveedores();
      handleCloseModal();
    } catch (err: any) {
      setFormErrors({ submit: err.message || 'Error al guardar proveedor' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActivo = async (id: string, activo: boolean) => {
    try {
      await proveedoresService.toggleActivo(id, !activo);
      await loadProveedores();
    } catch (err: any) {
      setError(err.message || 'Error al cambiar estado del proveedor');
    }
  };

  const paginatedProveedores = filteredProveedores.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredProveedores.length / itemsPerPage);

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
          <h1 className="text-2xl font-bold text-slate-900">Proveedores</h1>
          <p className="text-slate-600 mt-1">
            {filteredProveedores.length} proveedor{filteredProveedores.length !== 1 ? 'es' : ''}
          </p>
        </div>
        {canEdit && (
          <button
            onClick={() => handleOpenModal()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium"
          >
            <Plus className="w-5 h-5" />
            Nuevo Proveedor
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, contacto, email o CUIT..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              />
            </div>
            <select
              value={filterActivo === null ? 'all' : filterActivo ? 'true' : 'false'}
              onChange={(e) =>
                setFilterActivo(e.target.value === 'all' ? null : e.target.value === 'true')
              }
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
            >
              <option value="all">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </div>
        </div>

        {paginatedProveedores.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">
              {searchTerm || filterActivo !== null
                ? 'No se encontraron proveedores con los filtros aplicados'
                : 'No hay proveedores registrados'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Nombre
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Contacto
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Teléfono
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      CUIT
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Estado
                    </th>
                    {canEdit && (
                      <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Acciones
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {paginatedProveedores.map((proveedor) => (
                    <tr key={proveedor.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{proveedor.nombre}</div>
                        {proveedor.actualizado_en && (
                          <div className="text-xs text-slate-500 mt-1">
                            Actualizado: {new Date(proveedor.actualizado_en).toLocaleDateString()}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {proveedor.contacto_nombre || '-'}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{proveedor.telefono || '-'}</td>
                      <td className="px-6 py-4 text-slate-600">{proveedor.email || '-'}</td>
                      <td className="px-6 py-4 text-slate-600">{proveedor.cuit || '-'}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            proveedor.activo
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {proveedor.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      {canEdit && (
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenModal(proveedor)}
                              className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                              title="Editar"
                            >
                              <Edit2 className="w-4 h-4 text-slate-600" />
                            </button>
                            {isAdmin && (
                              <button
                                onClick={() => handleToggleActivo(proveedor.id, proveedor.activo)}
                                className={`p-2 rounded-lg transition-colors ${
                                  proveedor.activo
                                    ? 'hover:bg-red-50 text-red-600'
                                    : 'hover:bg-green-50 text-green-600'
                                }`}
                                title={proveedor.activo ? 'Desactivar' : 'Activar'}
                              >
                                <Power className="w-4 h-4" />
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

            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                <div className="text-sm text-slate-600">
                  Mostrando {(currentPage - 1) * itemsPerPage + 1} a{' '}
                  {Math.min(currentPage * itemsPerPage, filteredProveedores.length)} de{' '}
                  {filteredProveedores.length} proveedores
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

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingProveedor ? 'Editar Proveedor' : 'Nuevo Proveedor'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent ${
                formErrors.nombre ? 'border-red-500' : 'border-slate-300'
              }`}
              placeholder="Nombre del proveedor"
            />
            {formErrors.nombre && (
              <p className="mt-1 text-sm text-red-600">{formErrors.nombre}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nombre de Contacto
              </label>
              <input
                type="text"
                value={formData.contacto_nombre}
                onChange={(e) => setFormData({ ...formData, contacto_nombre: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                placeholder="Persona de contacto"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
              <input
                type="text"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                placeholder="+54 11 1234-5678"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                placeholder="email@ejemplo.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CUIT</label>
              <input
                type="text"
                value={formData.cuit}
                onChange={(e) => setFormData({ ...formData, cuit: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                placeholder="20-12345678-9"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Dirección</label>
            <input
              type="text"
              value={formData.direccion}
              onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              placeholder="Calle 123, Ciudad"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notas</label>
            <textarea
              value={formData.notas}
              onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              placeholder="Información adicional..."
            />
          </div>

          {formErrors.submit && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {formErrors.submit}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={handleCloseModal}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingProveedor ? 'Guardar Cambios' : 'Crear Proveedor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
