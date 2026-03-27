import { useState } from 'react';
import { Users, Shield, Tag } from 'lucide-react';
import ProfilesTab from '../components/admin/ProfilesTab';
import UsersTab from '../components/admin/UsersTab';
import CategoriasTab from '../components/admin/CategoriasTab';

export default function Admin() {
  const [activeTab, setActiveTab] = useState<'perfiles' | 'usuarios' | 'categorias'>('perfiles');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Panel de Administración</h1>
        <p className="text-gray-600 mt-1">Gestiona perfiles de usuario y permisos del sistema</p>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('perfiles')}
            className={`
              flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors
              ${activeTab === 'perfiles'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }
            `}
          >
            <Shield className="w-5 h-5" />
            Perfiles
          </button>
          <button
            onClick={() => setActiveTab('usuarios')}
            className={`
              flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors
              ${activeTab === 'usuarios'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }
            `}
          >
            <Users className="w-5 h-5" />
            Usuarios
          </button>
          <button
            onClick={() => setActiveTab('categorias')}
            className={`
              flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors
              ${activeTab === 'categorias'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }
            `}
          >
            <Tag className="w-5 h-5" />
            Categorías
          </button>
        </nav>
      </div>

      <div className="bg-white rounded-lg shadow">
        {activeTab === 'perfiles' && <ProfilesTab />}
        {activeTab === 'usuarios' && <UsersTab />}
        {activeTab === 'categorias' && <CategoriasTab />}
      </div>
    </div>
  );
}
