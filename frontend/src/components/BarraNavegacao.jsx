
import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PREFIXO_PERFIL = 'spawnpoint_perfil';

export default function BarraNavegacao() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    user,
    isAuthenticated,
    logout,
    openAuthModal
  } = useAuth();

  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const [fotoPerfil, setFotoPerfil] = useState('');

  const identificador = user?.id != null
    ? String(user.id)
    : user?.email?.trim().toLowerCase();

  const nomeUsuario =
    user?.nome ||
    user?.nickname ||
    user?.nomeFantasia ||
    'PLAYER';

  const inicialUsuario = nomeUsuario
    .trim()
    .charAt(0)
    .toUpperCase() || 'P';

  useEffect(() => {
    if (!isAuthenticated || !identificador) {
      setFotoPerfil('');
      return;
    }

    const chaveAvatar = `${PREFIXO_PERFIL}_${identificador}_avatar`;

    const atualizarFoto = () => {
      try {
        setFotoPerfil(localStorage.getItem(chaveAvatar) || '');
      } catch {
        setFotoPerfil('');
      }
    };

    atualizarFoto();

    const aoAlterarStorage = (evento) => {
      if (!evento.key || evento.key === chaveAvatar) {
        atualizarFoto();
      }
    };

    window.addEventListener('storage', aoAlterarStorage);
    window.addEventListener('spawnpoint:avatar-atualizado', atualizarFoto);

    return () => {
      window.removeEventListener('storage', aoAlterarStorage);
      window.removeEventListener('spawnpoint:avatar-atualizado', atualizarFoto);
    };
  }, [isAuthenticated, identificador]);

  const isActive = (path) =>
    location.pathname === path ? 'active' : '';

  const handlePerfilClick = () => {
    navigate('/perfil');
  };

  const handleLogout = () => {
    logout();
    setFotoPerfil('');
    setConfirmarSaida(false);
    navigate('/', { replace: true });
  };

  return (
    <>
      <header className="hud-navbar">
        <div
          className="logo-container"
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer' }}
        >
          <span className="logo-text">
            <span className="text-orange">SPAWN</span>POINT
            <br />
            <span className="logo-sub">FORTALEZA</span>
          </span>
        </div>

        <nav className="nav-links">
          <button
            className={isActive('/')}
            onClick={() => navigate('/')}
          >
            SPAWNPOINT
          </button>

          <button
            className={isActive('/mapa')}
            onClick={() => navigate('/mapa')}
          >
            MAPA
          </button>

          <button
            className={isActive('/eventos')}
            onClick={() => navigate('/eventos')}
          >
            EVENTOS
          </button>

          <button
            className={isActive('/perfil')}
            onClick={handlePerfilClick}
          >
            PERFIL
          </button>
        </nav>

        <div
          className="nav-actions"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          {!isAuthenticated ? (
            <button
              type="button"
              onClick={openAuthModal}
              className="btn-outline-orange"
            >
              ENTRAR
            </button>
          ) : (
            <>
              <span style={usuarioStyle} title={nomeUsuario}>
                <span style={avatarStyle}>
                  {fotoPerfil ? (
                    <img
                      src={fotoPerfil}
                      alt={`Foto de perfil de ${nomeUsuario}`}
                      style={avatarImagemStyle}
                    />
                  ) : (
                    inicialUsuario
                  )}
                </span>

                <span style={nomeStyle}>
                  {nomeUsuario}
                </span>
              </span>

              <button
                type="button"
                onClick={() => setConfirmarSaida(true)}
                className="btn-outline-orange"
              >
                SAIR
              </button>
            </>
          )}
        </div>
      </header>

      {confirmarSaida && (
        <div
          style={modalOverlayStyle}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setConfirmarSaida(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-confirmar-saida"
            aria-describedby="descricao-confirmar-saida"
            style={modalStyle}
          >
            <div style={modalIconStyle}>↪</div>

            <h2
              id="titulo-confirmar-saida"
              style={modalTitleStyle}
            >
              Deseja sair da sua conta?
            </h2>

            <p
              id="descricao-confirmar-saida"
              style={modalDescriptionStyle}
            >
              Você poderá continuar explorando Fortaleza
              e acessar o mapa sem estar logado.
            </p>

            <div style={modalActionsStyle}>
              <button
                type="button"
                onClick={() => setConfirmarSaida(false)}
                style={cancelarStyle}
              >
                CANCELAR
              </button>

              <button
                type="button"
                onClick={handleLogout}
                style={confirmarStyle}
              >
                SIM, SAIR
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const usuarioStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '9px',
  minWidth: 0
};

const avatarStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '42px',
  height: '42px',
  minWidth: '42px',
  borderRadius: '50%',
  background: '#ff6b00',
  color: '#ffffff',
  fontSize: '17px',
  fontWeight: '800',
  overflow: 'hidden',
  border: '2px solid #ff6b00'
};

const avatarImagemStyle = {
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover'
};

const nomeStyle = {
  color: '#ffffff',
  fontSize: '0.85rem',
  fontWeight: '700',
  maxWidth: '110px',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
};

const modalOverlayStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 9999,
  backgroundColor: 'rgba(0, 0, 0, 0.78)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px'
};

const modalStyle = {
  width: '100%',
  maxWidth: '430px',
  padding: '32px 26px',
  borderRadius: '12px',
  border: '1px solid #2b2b2b',
  background: '#161616',
  boxShadow: '0 20px 70px rgba(0, 0, 0, 0.6)',
  textAlign: 'center'
};

const modalIconStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '58px',
  height: '58px',
  margin: '0 auto 18px',
  borderRadius: '50%',
  background: 'rgba(255, 107, 0, 0.14)',
  color: '#ff6b00',
  fontSize: '30px',
  fontWeight: '700'
};

const modalTitleStyle = {
  margin: '0 0 12px',
  color: '#ffffff',
  fontSize: '23px',
  fontWeight: '800'
};

const modalDescriptionStyle = {
  margin: '0 0 26px',
  color: '#aaa',
  fontSize: '14px',
  lineHeight: 1.7
};

const modalActionsStyle = {
  display: 'flex',
  gap: '12px',
  justifyContent: 'center'
};

const cancelarStyle = {
  flex: 1,
  padding: '13px 12px',
  border: '1px solid #383838',
  borderRadius: '6px',
  background: 'transparent',
  color: '#ffffff',
  fontWeight: '700',
  cursor: 'pointer'
};

const confirmarStyle = {
  flex: 1,
  padding: '13px 12px',
  border: 'none',
  borderRadius: '6px',
  background: '#ff6b00',
  color: '#ffffff',
  fontWeight: '800',
  cursor: 'pointer'
};
