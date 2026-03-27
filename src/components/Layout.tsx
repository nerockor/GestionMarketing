import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Upload,
  LogOut,
  Menu,
  X,
  Package,
  FileText,
  DollarSign,
  Megaphone,
  Shield
} from 'lucide-react';
import { useState } from 'react';

interface LayoutProps {
  children: ReactNode;
}

interface NavItem {
  name: string;
  path: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
  permission?: string;
}

const navItems: NavItem[] = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Proveedores', path: '/proveedores', icon: Users, permission: 'proveedores_view' },
  { name: 'Pedidos', path: '/pedidos', icon: ShoppingCart, permission: 'pedidos_view' },
  { name: 'Importar', path: '/importar', icon: Upload, permission: 'pedidos_write' },
  { name: 'Clientes', path: '/clientes', icon: Users, permission: 'clientes_view' },
  { name: 'Servicios', path: '/servicios', icon: Package, permission: 'servicios_view' },
  { name: 'Contratos', path: '/contratos', icon: FileText, permission: 'contratos_view' },
  { name: 'Cobros', path: '/cobros', icon: DollarSign, permission: 'cobros_view' },
  { name: 'Ofertas Activas', path: '/ofertas', icon: Megaphone },
  { name: 'Panel Admin', path: '/admin', icon: Shield, adminOnly: true },
];

export default function Layout({ children }: LayoutProps) {
  const { profile, signOut, isAdmin, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const getRoleBadgeColor = (rol: string) => {
    switch (rol) {
      case 'ADMIN':
        return 'bg-red-100 text-red-800';
      case 'EDITOR':
        return 'bg-blue-100 text-blue-800';
      case 'VIEWER':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredNavItems = navItems.filter(item => {
    if (item.adminOnly && !isAdmin) return false;
    if (item.permission && !hasPermission(item.permission)) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white border-b border-slate-200 z-50">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-3">
            <div className="bg-slate-900 p-2 rounded-lg">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-slate-900">Gastos Marketing</span>
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-slate-100"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden transition-opacity ${sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white border-r border-slate-200 z-50 transform transition-transform lg:transform-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="bg-slate-900 p-2.5 rounded-xl">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-slate-900 text-lg">Gastos</h1>
                <p className="text-xs text-slate-600">Marketing</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                    }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200">
            <div className="bg-slate-50 rounded-lg p-4 mb-3">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {profile?.nombre}
                  </p>
                  <p className="text-sm text-slate-600 truncate">
                    {profile?.email}
                  </p>
                </div>
              </div>
              <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${getRoleBadgeColor(profile?.rol || '')}`}>
                {profile?.rol}
              </span>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
            >
              <LogOut className="w-5 h-5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:ml-64 overflow-x-hidden min-h-screen">
        <header className="hidden lg:block bg-white border-b border-slate-200">
          <div className="px-8 py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">
                {navItems.find(item => item.path === location.pathname)?.name || 'Dashboard'}
              </h2>
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1.5 rounded-full text-sm font-semibold ${getRoleBadgeColor(profile?.rol || '')}`}>
                  {profile?.rol}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="pt-16 lg:pt-0 p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
