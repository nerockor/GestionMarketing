import { useState, useEffect } from 'react';
import { categoriasService } from '../../services/categorias.service';
import Modal from '../Modal';
import {
  Plus,
  Search,
  Edit2,
  Power,
  Loader2,
  AlertCircle,
  Tag,
} from 'lucide-react';

type Categoria = {
  id: string;
  nombre: string;
  activa: boolean;
  creado_en: string;
};

type CategoriaFormData = {
  nombre: string;
};

export default function CategoriasTab() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [filteredCategorias, setFilteredCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterActiva, setFilterActiva] = useState<boolean | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(null);
  const [formData, setFormData] = useState<CategoriaFormData>({ nombre: '' });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadCategorias();
  }, []);

  useEffect(() => {
    filterCategorias();
  }, [categorias, searchTerm, filterActiva]);

  const loadCategorias = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await categoriasService.getAll();
      setCategorias(data);
    } catch (err: any) {
      setError(err.message || 'Error al cargar categorías');
    } finally {
      setLoading(false);
    }
  };

  const filterCategorias = () => {
    let filtered = [...categorias];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter((c) => c.nombre.toLowerCase().includes(search));
    }

    if (filterActiva !== null) {
      filtered = filtered.filter((c) => c.activa === filterActiva);
    }

    setFilteredCategorias(filtered);
  };

  const handleOpenModal = (categoria?: Categoria) => {
    if (categoria) {
      setEditingCategoria(categoria);
      setFormData({ nombre: categoria.nombre });
    } else {
      setEditingCategoria(null);
      setFormData({ nombre: '' });
    }
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCategoria(null);
    setFormData({ nombre: '' });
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
      if (editingCategoria) {
        await categoriasService.update(editingCategoria.id, formData);
      } else {
        await categoriasService.create(formData);
      }

      await loadCategorias();
      handleCloseModal();
    } catch (err: any) {
      if (err.message.includes('duplicate') || err.code === '23505') {
        setFormErrors({ nombre: 'Ya existe una categoría con este nombre' });
      } else {
        setFormErrors({ submit: err.message || 'Error al guardar categoría' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActiva = async (id: string, activa: boolean) => {
    try {
      await categoriasService.toggleActiva(id, !activa);
      await loadCategorias();
    } catch (err: any) {
      setError(err.message || 'Error al cambiar estado de la categoría');
    }
  };

  return (
    <div className="p-6">
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Categorías de Gastos</h2>
          <p className="text-slate-600 text-sm mt-1">
            {filteredCategorias.length} categoría{filteredCategorias.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium"
        >
          <Plus className="w-5 h-5" />
          Nueva Categoría
        </button>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar categorías..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
          />
        </div>
        <select
          value={filterActiva === null ? 'all' : filterActiva ? 'true' : 'false'}
          onChange={(e) =>
            setFilterActiva(e.target.value === 'all' ? null : e.target.value === 'true')
          }
          className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
        >
          <option value="all">Todas</option>
          <option value="true">Activas</option>
          <option value="false">Inactivas</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-slate-600" />
        </div>
      ) : filteredCategorias.length === 0 ? (
        <div className="p-12 text-center">
          <Tag className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">
            {searchTerm || filterActiva !== null
              ? 'No se encontraron categorías con los filtros aplicados'
              : 'No hay categorías registradas'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Nombre
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Fecha de Creación
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCategorias.map((categoria) => (
                <tr key={categoria.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{categoria.nombre}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                        categoria.activa
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {categoria.activa ? 'Activa' : 'Inactiva'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {new Date(categoria.creado_en).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleOpenModal(categoria)}
                        className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4 text-slate-600" />
                      </button>
                      <button
                        onClick={() => handleToggleActiva(categoria.id, categoria.activa)}
                        className={`p-2 rounded-lg transition-colors ${
                          categoria.activa
                            ? 'hover:bg-red-50 text-red-600'
                            : 'hover:bg-green-50 text-green-600'
                        }`}
                        title={categoria.activa ? 'Desactivar' : 'Activar'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingCategoria ? 'Editar Categoría' : 'Nueva Categoría'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ nombre: e.target.value })}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent ${
                formErrors.nombre ? 'border-red-500' : 'border-slate-300'
              }`}
              placeholder="Nombre de la categoría"
              autoFocus
            />
            {formErrors.nombre && (
              <p className="mt-1 text-sm text-red-600">{formErrors.nombre}</p>
            )}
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
              {editingCategoria ? 'Guardar Cambios' : 'Crear Categoría'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
