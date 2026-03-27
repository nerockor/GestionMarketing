import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Save, X } from 'lucide-react';
import { profilesService, Profile, AVAILABLE_PERMISSIONS } from '../../services/profiles.service';

export default function ProfilesTab() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ nombre: '', descripcion: '' });
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    try {
      setLoading(true);
      const data = await profilesService.getAll();
      setProfiles(data);
    } catch (error: any) {
      alert(error.message || 'Error al cargar perfiles');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.nombre.trim()) {
      alert('El nombre es requerido');
      return;
    }

    try {
      const newProfile = await profilesService.create(formData);
      await profilesService.updatePermissions(
        newProfile.id,
        Array.from(selectedPermissions).map(key => ({ permission_key: key, allowed: true }))
      );
      await loadProfiles();
      resetForm();
    } catch (error: any) {
      alert(error.message || 'Error al crear perfil');
    }
  };

  const handleEdit = async (profile: Profile) => {
    setEditingId(profile.id);
    setFormData({ nombre: profile.nombre, descripcion: profile.descripcion || '' });
    setShowForm(true);

    try {
      const permissions = await profilesService.getPermissions(profile.id);
      setSelectedPermissions(new Set(permissions.filter(p => p.allowed).map(p => p.permission_key)));
    } catch (error: any) {
      alert(error.message || 'Error al cargar permisos');
    }
  };

  const handleUpdate = async () => {
    if (!editingId || !formData.nombre.trim()) return;

    try {
      await profilesService.update(editingId, formData);
      await profilesService.updatePermissions(
        editingId,
        Array.from(selectedPermissions).map(key => ({ permission_key: key, allowed: true }))
      );
      await loadProfiles();
      resetForm();
    } catch (error: any) {
      alert(error.message || 'Error al actualizar perfil');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este perfil? Los usuarios asignados perderán acceso.')) return;

    try {
      await profilesService.delete(id);
      await loadProfiles();
    } catch (error: any) {
      alert(error.message || 'Error al eliminar perfil');
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ nombre: '', descripcion: '' });
    setSelectedPermissions(new Set());
  };

  const togglePermission = (key: string) => {
    const newPerms = new Set(selectedPermissions);
    if (newPerms.has(key)) {
      newPerms.delete(key);
    } else {
      newPerms.add(key);
    }
    setSelectedPermissions(newPerms);
  };

  const groupedPermissions = AVAILABLE_PERMISSIONS.reduce((acc, perm) => {
    if (!acc[perm.module]) acc[perm.module] = [];
    acc[perm.module].push(perm);
    return acc;
  }, {} as Record<string, typeof AVAILABLE_PERMISSIONS>);

  if (loading) {
    return <div className="p-6 text-center text-gray-500">Cargando perfiles...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-900">Perfiles de Usuario</h2>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo Perfil
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 space-y-4">
          <div className="flex justify-between items-start">
            <h3 className="text-lg font-medium text-gray-900">
              {editingId ? 'Editar Perfil' : 'Nuevo Perfil'}
            </h3>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre del Perfil *
              </label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ej: Administrador de Compras"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descripción
              </label>
              <input
                type="text"
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Descripción breve del perfil"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Permisos del Perfil
            </label>
            <div className="grid grid-cols-2 gap-6">
              {Object.entries(groupedPermissions).map(([module, perms]) => (
                <div key={module} className="space-y-2">
                  <h4 className="font-medium text-gray-900 text-sm">{module}</h4>
                  <div className="space-y-2 pl-4">
                    {perms.map((perm) => (
                      <label key={perm.key} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedPermissions.has(perm.key)}
                          onChange={() => togglePermission(perm.key)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{perm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              onClick={resetForm}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={editingId ? handleUpdate : handleCreate}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Save className="w-4 h-4" />
              {editingId ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
          >
            <div className="flex-1">
              <h3 className="font-medium text-gray-900">{profile.nombre}</h3>
              {profile.descripcion && (
                <p className="text-sm text-gray-500 mt-1">{profile.descripcion}</p>
              )}
              <div className="flex items-center gap-2 mt-2">
                <span className={`px-2 py-1 text-xs rounded-full ${
                  profile.activo
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {profile.activo ? 'Activo' : 'Inactivo'}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(profile)}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Editar"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(profile.id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Eliminar"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {profiles.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No hay perfiles creados. Crea el primero haciendo clic en "Nuevo Perfil".
          </div>
        )}
      </div>
    </div>
  );
}
