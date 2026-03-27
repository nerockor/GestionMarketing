import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Save, X, Eye, Power, PowerOff } from 'lucide-react';
import { adminUsersService, UserProfile, CreateUserData, UserPermissions } from '../../services/admin-users.service';
import { profilesService, Profile } from '../../services/profiles.service';
import { format } from 'date-fns';

export default function UsersTab() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingPermissions, setViewingPermissions] = useState<{ user: UserProfile; permissions: UserPermissions[] } | null>(null);
  const [formData, setFormData] = useState<CreateUserData>({
    email: '',
    password: '',
    nombre: '',
    rol: 'EDITOR',
    profile_id: undefined,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, profilesData] = await Promise.all([
        adminUsersService.getAllUsers(),
        profilesService.getAll(),
      ]);
      setUsers(usersData);
      setProfiles(profilesData);
    } catch (error: any) {
      alert(error.message || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.email.trim() || !formData.password.trim() || !formData.nombre.trim()) {
      alert('Email, contraseña y nombre son requeridos');
      return;
    }

    try {
      const result = await adminUsersService.createUser(formData);
      if (result.success) {
        await loadData();
        resetForm();
        alert('Usuario creado exitosamente');
      } else {
        alert(result.error || 'Error al crear usuario');
      }
    } catch (error: any) {
      alert(error.message || 'Error al crear usuario');
    }
  };

  const handleEdit = (user: UserProfile) => {
    setEditingId(user.id);
    setFormData({
      email: user.email,
      password: '',
      nombre: user.nombre,
      rol: user.rol,
      profile_id: user.profile_id || undefined,
    });
    setShowForm(true);
  };

  const handleUpdate = async () => {
    if (!editingId || !formData.nombre.trim()) return;

    try {
      await adminUsersService.updateUser(editingId, {
        nombre: formData.nombre,
        rol: formData.rol,
        profile_id: formData.profile_id || null,
      });
      await loadData();
      resetForm();
      alert('Usuario actualizado exitosamente');
    } catch (error: any) {
      alert(error.message || 'Error al actualizar usuario');
    }
  };

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    try {
      await adminUsersService.toggleUserStatus(userId, !currentStatus);
      await loadData();
      alert(`Usuario ${!currentStatus ? 'activado' : 'desactivado'} exitosamente`);
    } catch (error: any) {
      alert(error.message || 'Error al cambiar estado del usuario');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este usuario? Esta acción no se puede deshacer.')) return;

    try {
      await adminUsersService.deleteUser(id);
      await loadData();
      alert('Usuario eliminado exitosamente');
    } catch (error: any) {
      alert(error.message || 'Error al eliminar usuario');
    }
  };

  const handleViewPermissions = async (user: UserProfile) => {
    try {
      const permissions = await adminUsersService.getUserPermissions(user.id);
      setViewingPermissions({ user, permissions });
    } catch (error: any) {
      alert(error.message || 'Error al cargar permisos');
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      email: '',
      password: '',
      nombre: '',
      rol: 'EDITOR',
      profile_id: undefined,
    });
  };

  if (loading) {
    return <div className="p-6 text-center text-gray-500">Cargando usuarios...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-900">Usuarios del Sistema</h2>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo Usuario
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 space-y-4">
          <div className="flex justify-between items-start">
            <h3 className="text-lg font-medium text-gray-900">
              {editingId ? 'Editar Usuario' : 'Nuevo Usuario'}
            </h3>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                disabled={!!editingId}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
                placeholder="usuario@ejemplo.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre *
              </label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nombre completo"
              />
            </div>
            {!editingId && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contraseña *
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Contraseña temporal"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rol *
              </label>
              <select
                value={formData.rol}
                onChange={(e) => setFormData({ ...formData, rol: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="ADMIN">Administrador</option>
                <option value="EDITOR">Editor</option>
                <option value="VIEWER">Visor</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Perfil de Permisos
              </label>
              <select
                value={formData.profile_id || ''}
                onChange={(e) => setFormData({ ...formData, profile_id: e.target.value || undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Sin perfil asignado</option>
                {profiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.nombre}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Los usuarios con rol ADMIN tienen acceso total independientemente del perfil.
              </p>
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

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Usuario
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Perfil
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rol
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estado
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Último acceso
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="font-medium text-gray-900">{user.nombre}</div>
                    <div className="text-sm text-gray-500">{user.email}</div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {user.profiles ? (
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                      {user.profiles.nombre}
                    </span>
                  ) : (
                    <span className="text-sm text-gray-400">Sin perfil</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    user.rol === 'ADMIN'
                      ? 'bg-red-100 text-red-800'
                      : user.rol === 'EDITOR'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {user.rol}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    user.activo
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {user.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {user.ultimo_acceso ? format(new Date(user.ultimo_acceso), 'dd/MM/yyyy HH:mm') : 'Nunca'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => handleViewPermissions(user)}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Ver permisos"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleStatus(user.id, user.activo)}
                      className={`p-2 rounded-lg transition-colors ${
                        user.activo
                          ? 'text-orange-600 hover:bg-orange-50'
                          : 'text-green-600 hover:bg-green-50'
                      }`}
                      title={user.activo ? 'Desactivar' : 'Activar'}
                    >
                      {user.activo ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => handleEdit(user)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Editar"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(user.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No hay usuarios registrados. Crea el primero haciendo clic en "Nuevo Usuario".
          </div>
        )}
      </div>

      {viewingPermissions && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{viewingPermissions.user.nombre}</h3>
                <p className="text-sm text-gray-500">{viewingPermissions.user.email}</p>
                <div className="flex gap-2 mt-2">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    viewingPermissions.user.rol === 'ADMIN'
                      ? 'bg-red-100 text-red-800'
                      : viewingPermissions.user.rol === 'EDITOR'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {viewingPermissions.user.rol}
                  </span>
                  {viewingPermissions.user.profiles && (
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                      {viewingPermissions.user.profiles.nombre}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setViewingPermissions(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Permisos Efectivos</h4>
              {viewingPermissions.user.rol === 'ADMIN' ? (
                <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                  <p className="text-sm text-red-800 font-medium">
                    Este usuario es ADMINISTRADOR y tiene acceso total al sistema.
                  </p>
                </div>
              ) : viewingPermissions.permissions.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 gap-2">
                    {viewingPermissions.permissions.map((perm) => (
                      <div key={perm.permission_name} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900">{perm.permission_name}</span>
                          <div className="flex gap-2">
                            {perm.can_read && (
                              <span className="px-2 py-1 text-xs font-medium rounded bg-green-100 text-green-800">
                                Lectura
                              </span>
                            )}
                            {perm.can_write && (
                              <span className="px-2 py-1 text-xs font-medium rounded bg-blue-100 text-blue-800">
                                Escritura
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    Este usuario no tiene permisos asignados. Asigna un perfil para otorgar acceso.
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => setViewingPermissions(null)}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
