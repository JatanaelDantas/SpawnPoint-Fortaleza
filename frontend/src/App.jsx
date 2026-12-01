
import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import Entrada from './pages/Usuario/Entrada';
import Mapa from './pages/Mapa';
import Eventos from './pages/Usuario/Eventos';
import Perfil from './pages/Usuario/Perfil';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import EsqueciSenha from './pages/EsqueciSenha';
import RedefinirSenha from './pages/RedefinirSenha';

import AdminLayout from './layouts/AdminLayout';
import Dashboard from './pages/Admin/Dashboard';

import LojistaLayout from './layouts/LojistaLayout';
import VisaoGeral from './pages/Empresa/VisaoGeral';
import MeuEstabelecimento from './pages/Empresa/MeuEstabelecimento';
import MeusEventos from './pages/Empresa/MeusEventos';
import Avaliacoes from './pages/Empresa/Avaliacoes';

import PerfilLayout from './layouts/PerfilLayout';
import PerfilLojista from './pages/Empresa/PerfilLojista';

import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';

import './App.css';
import 'leaflet/dist/leaflet.css';

function RotaAdmin({ children }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.tipo !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return children;
}

function RotaLojista({ children }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.tipo !== 'COMPANY') {
    return <Navigate to="/" replace />;
  }

  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Entrada />} />

          <Route path="/mapa" element={<Mapa />} />

          <Route path="/eventos" element={<Eventos />} />

          <Route path="/perfil" element={<Perfil />} />

          <Route path="/login" element={<Login />} />

          <Route path="/register" element={<Register />} />

          <Route path="/esqueci-senha" element={<EsqueciSenha />} />

          <Route path="/redefinir-senha" element={<RedefinirSenha />} />

          <Route path="/onboarding" element={<Onboarding />} />

          <Route
            path="/admin"
            element={
              <RotaAdmin>
                <AdminLayout />
              </RotaAdmin>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="companies" element={<Dashboard />} />
            <Route path="players" element={<Dashboard />} />
          </Route>

          <Route
            path="/lojista"
            element={
              <RotaLojista>
                <LojistaLayout />
              </RotaLojista>
            }
          >
            <Route index element={<VisaoGeral />} />

            <Route
              path="visao-geral"
              element={<VisaoGeral />}
            />

            <Route
              path="meu-estabelecimento"
              element={<MeuEstabelecimento />}
            />

            <Route
              path="meus-eventos"
              element={<MeusEventos />}
            />

            <Route
              path="avaliacoes"
              element={<Avaliacoes />}
            />

            <Route
              path="estatisticas"
              element={<Navigate to="/lojista/visao-geral" replace />}
            />

            <Route
              path="configuracoes"
              element={<Navigate to="/lojista/visao-geral" replace />}
            />
          </Route>

          <Route
            path="/lojista/perfil"
            element={
              <RotaLojista>
                <PerfilLayout />
              </RotaLojista>
            }
          >
            <Route index element={<PerfilLojista />} />
          </Route>

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>

        <AuthModal />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
