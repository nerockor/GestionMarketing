import { useState, useEffect } from 'react';
import { statsService } from '../services/stats.service';
import { TrendingUp, ShoppingCart, DollarSign, Receipt, Loader2 } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { startOfMonth, endOfMonth } from 'date-fns';

const COLORS = ['#0f172a', '#334155', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0', '#f1f5f9'];

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [moneda, setMoneda] = useState<'ARS' | 'USD'>('ARS');

  const [kpis, setKpis] = useState({
    gastoMesActual: 0,
    gastoUltimos30Dias: 0,
    pedidosMes: 0,
    ticketPromedio: 0,
  });

  const [gastoPorMes, setGastoPorMes] = useState<any[]>([]);
  const [gastoPorProveedor, setGastoPorProveedor] = useState<any[]>([]);
  const [gastoPorCategoria, setGastoPorCategoria] = useState<any[]>([]);
  const [gastoPorTipo, setGastoPorTipo] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, [moneda]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [kpisData, mesData, proveedorData, categoriaData, tipoData] = await Promise.all([
        statsService.getKPIs(moneda),
        statsService.getGastoPorMes(12, moneda),
        statsService.getGastoPorProveedor(10, moneda),
        statsService.getGastoPorCategoria(moneda),
        statsService.getGastoPorTipoComprobante(moneda),
      ]);

      setKpis(kpisData);
      setGastoPorMes(mesData);
      setGastoPorProveedor(proveedorData);
      setGastoPorCategoria(categoriaData);
      setGastoPorTipo(tipoData);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: moneda === 'USD' ? 'USD' : 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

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
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-600 mt-1">Resumen de gastos y compras</p>
        </div>
        <select
          value={moneda}
          onChange={(e: any) => setMoneda(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent font-medium"
        >
          <option value="ARS">Pesos (ARS)</option>
          <option value="USD">Dólares (USD)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-xl">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Gasto Mes Actual</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(kpis.gastoMesActual)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-xl">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Últimos 30 días</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(kpis.gastoUltimos30Dias)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-xl">
              <ShoppingCart className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Pedidos del Mes</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{kpis.pedidosMes}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-100 rounded-xl">
              <Receipt className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Ticket Promedio</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(kpis.ticketPromedio)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Gasto por Mes (últimos 12)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={gastoPorMes}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="mes" tick={{ fontSize: 12 }} stroke="#64748b" />
              <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
              <Tooltip
                formatter={(value: any) => formatCurrency(value)}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              />
              <Line type="monotone" dataKey="total" stroke="#0f172a" strokeWidth={2} dot={{ fill: '#0f172a' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Gasto por Proveedor (Top 10)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={gastoPorProveedor} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 12 }} stroke="#64748b" />
              <YAxis dataKey="nombre" type="category" width={120} tick={{ fontSize: 11 }} stroke="#64748b" />
              <Tooltip
                formatter={(value: any) => formatCurrency(value)}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              />
              <Bar dataKey="total" fill="#0f172a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Gasto por Categoría</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={gastoPorCategoria}
                dataKey="total"
                nameKey="nombre"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={({ nombre, percent }: any) => `${nombre} (${(percent * 100).toFixed(0)}%)`}
                labelLine={false}
              >
                {gastoPorCategoria.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: any) => formatCurrency(value)}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Gasto por Tipo de Comprobante</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={gastoPorTipo}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="nombre" tick={{ fontSize: 12 }} stroke="#64748b" />
              <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
              <Tooltip
                formatter={(value: any) => formatCurrency(value)}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              />
              <Bar dataKey="total" fill="#0f172a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
