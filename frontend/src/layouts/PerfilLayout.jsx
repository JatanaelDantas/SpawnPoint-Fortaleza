
import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEstabelecimentoPreview } from '../utils/estabelecimentoPreview';
import './LojistaLayout.css';
import './PerfilLayout.css';
import './EmpresaRefinada.css';

export default function PerfilLayout() {
  const { user } = useAuth();
  const estabelecimento = useEstabelecimentoPreview();

  const nomeLoja = [
    estabelecimento?.nome,
    user?.nomeFantasia,
    user?.nome_fantasia
  ].find((valor) => typeof valor === 'string' && valor.trim())?.trim() || '';

  const iniciais = nomeLoja
    ? Array.from(nomeLoja).slice(0, 2).join('').toLocaleUpperCase('pt-BR')
    : '🏪';

  return (
    <div className="spm-shell spm-profile-shell">
      <header className="spm-header">
        <Link to="/lojista/visao-geral" className="spm-brand">
          <span className="spm-brand-symbol">S</span>
          <span className="spm-brand-names">
            <strong>SPAWNPOINT</strong>
            <small>FORTALEZA</small>
          </span>
        </Link>

        <nav className="spm-top-nav" aria-label="Navegação principal">
          <Link to="/lojista/visao-geral" className="spm-nav-link">
            DASHBOARD
          </Link>
          <Link to="/lojista/meu-estabelecimento" className="spm-nav-link">
            MEU LOCAL
          </Link>
          <Link to="/lojista/meus-eventos" className="spm-nav-link">
            EVENTOS
          </Link>
        </nav>

        <div className="spm-header-actions">
          <Link
            to="/lojista/perfil"
            className="spm-avatar-link spm-avatar-current"
            title={nomeLoja || 'Perfil do lojista'}
            aria-label="Perfil do lojista"
            aria-current="page"
          >
            <span className="spm-avatar">{iniciais}</span>
          </Link>
        </div>
      </header>

      <main className="spm-main perfil-main-content">
        <Outlet />
      </main>
    </div>
  );
}
