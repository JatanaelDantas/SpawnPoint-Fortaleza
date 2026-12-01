import React from 'react';
import { useAvatarLojista } from '../utils/avatarLojista';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEstabelecimentoPreview } from '../utils/estabelecimentoPreview';
import './LojistaLayout.css';
import './EmpresaRefinada.css';

export default function LojistaLayout() {
  const location = useLocation();
  const { user } = useAuth();
  const estabelecimento = useEstabelecimentoPreview();
  const { foto } = useAvatarLojista(user);

  const nomeLoja = [
    user?.nomeFantasia,
    user?.nome_fantasia,
    estabelecimento?.nome
  ].find(
    (valor) => typeof valor === 'string' && valor.trim()
  )?.trim() || '';

  const iniciais = nomeLoja
    ? Array.from(nomeLoja)
        .slice(0, 2)
        .join('')
        .toLocaleUpperCase('pt-BR')
    : '🏪';

  const dashboardAtivo = [
    '/lojista',
    '/lojista/visao-geral'
  ].includes(location.pathname);

  const estaAtivo = (caminho) =>
    location.pathname === caminho ||
    location.pathname.startsWith(`${caminho}/`);

  return (
    <div className="spm-shell spm-dashboard-shell">
      <header className="spm-header">
        <Link to="/lojista/visao-geral" className="spm-brand">
          <span className="spm-brand-symbol">S</span>
          <span className="spm-brand-names">
            <strong>SPAWNPOINT</strong>
            <small>FORTALEZA</small>
          </span>
        </Link>

        <nav className="spm-top-nav" aria-label="Navegação principal">
          <Link
            to="/lojista/visao-geral"
            className={`spm-nav-link ${dashboardAtivo ? 'is-active' : ''}`}
            aria-current={dashboardAtivo ? 'page' : undefined}
          >
            DASHBOARD
          </Link>

          <Link
            to="/lojista/meu-estabelecimento"
            className={`spm-nav-link ${estaAtivo('/lojista/meu-estabelecimento') ? 'is-active' : ''}`}
            aria-current={estaAtivo('/lojista/meu-estabelecimento') ? 'page' : undefined}
          >
            MEU LOCAL
          </Link>

          <Link
            to="/lojista/meus-eventos"
            className={`spm-nav-link ${estaAtivo('/lojista/meus-eventos') ? 'is-active' : ''}`}
            aria-current={estaAtivo('/lojista/meus-eventos') ? 'page' : undefined}
          >
            EVENTOS
          </Link>
        </nav>

        <div className="spm-header-actions">
          <Link
            to="/lojista/perfil"
            className="spm-avatar-link"
            title={nomeLoja || 'Perfil do lojista'}
            aria-label="Abrir perfil do lojista"
          >
            <span className="spm-avatar">{foto ? <img src={foto} alt="Foto do estabelecimento" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : iniciais}</span>
          </Link>
        </div>
      </header>

      <div className="spm-body">
        <aside className="spm-sidebar">
          <span className="spm-sidebar-label">ÁREA DO LOJISTA</span>

          <nav className="spm-side-nav" aria-label="Painel do lojista">
            <Link
              to="/lojista/visao-geral"
              className={`spm-side-link ${dashboardAtivo ? 'is-active' : ''}`}
              aria-current={dashboardAtivo ? 'page' : undefined}
            >
              Visão geral
            </Link>

            <Link
              to="/lojista/meu-estabelecimento"
              className={`spm-side-link ${estaAtivo('/lojista/meu-estabelecimento') ? 'is-active' : ''}`}
              aria-current={estaAtivo('/lojista/meu-estabelecimento') ? 'page' : undefined}
            >
              Meu estabelecimento
            </Link>

            <Link
              to="/lojista/meus-eventos"
              className={`spm-side-link ${estaAtivo('/lojista/meus-eventos') ? 'is-active' : ''}`}
              aria-current={estaAtivo('/lojista/meus-eventos') ? 'page' : undefined}
            >
              Meus eventos
            </Link>

            <Link
              to="/lojista/avaliacoes"
              className={`spm-side-link ${estaAtivo('/lojista/avaliacoes') ? 'is-active' : ''}`}
              aria-current={estaAtivo('/lojista/avaliacoes') ? 'page' : undefined}
            >
              Avaliações
            </Link>
          </nav>

          <Link to="/mapa" className="spm-map-link">
            Ver mapa público
            <span aria-hidden="true">↗</span>
          </Link>
        </aside>

        <main className="spm-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
