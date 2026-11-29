import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import './AdminLayout.css';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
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