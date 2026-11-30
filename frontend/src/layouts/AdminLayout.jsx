import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AdminLayout.css';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const isLinkActive = (path) =>
    location.pathname === path ? 'nav-link active' : 'nav-link';

  return (
    <div className="admin-container">
      <aside className="admin-sidebar">
        <div className="sidebar-logo">
          <strong>SPAWNPOINT</strong>
          <span>ADMIN</span>
        </div>

        <nav className="sidebar-nav">
          <Link to="/admin" className={isLinkActive('/admin')}>
            Dashboard
          </Link>
          <Link
            to="/admin/companies"
            className={isLinkActive('/admin/companies')}
          >
            Lojas e Eventos
          </Link>
          <Link
            to="/admin/players"
            className={isLinkActive('/admin/players')}
          >
            Jogadores
          </Link>
        </nav>

        <button onClick={handleLogout} className="btn-logout">
          Sair do Painel
        </button>
      </aside>

      <main className="admin-content">
        <Outlet />
      </main>
    </div>
  );
}