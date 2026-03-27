import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import SetupAdmin from './pages/SetupAdmin';
import Dashboard from './pages/Dashboard';
import Proveedores from './pages/Proveedores';
import Pedidos from './pages/Pedidos';
import PedidoForm from './pages/PedidoForm';
import Importar from './pages/Importar';
import Clientes from './pages/Clientes';
import Servicios from './pages/Servicios';
import Contratos from './pages/Contratos';
import Cobros from './pages/Cobros';
import OfertasKanban from './pages/OfertasKanban';
import Admin from './pages/Admin';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/setup" element={<SetupAdmin />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/proveedores"
            element={
              <ProtectedRoute>
                <Layout>
                  <Proveedores />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/pedidos"
            element={
              <ProtectedRoute>
                <Layout>
                  <Pedidos />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/pedidos/nuevo"
            element={
              <ProtectedRoute>
                <Layout>
                  <PedidoForm />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/pedidos/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <PedidoForm />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/importar"
            element={
              <ProtectedRoute>
                <Layout>
                  <Importar />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/clientes"
            element={
              <ProtectedRoute>
                <Layout>
                  <Clientes />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/servicios"
            element={
              <ProtectedRoute>
                <Layout>
                  <Servicios />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/contratos"
            element={
              <ProtectedRoute>
                <Layout>
                  <Contratos />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/cobros"
            element={
              <ProtectedRoute>
                <Layout>
                  <Cobros />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/ofertas"
            element={
              <ProtectedRoute>
                <Layout>
                  <OfertasKanban />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <Layout>
                  <Admin />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
