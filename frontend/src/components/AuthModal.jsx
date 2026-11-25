import React from 'react';
import { useAuth } from '../context/AuthContext';
import './AuthModal.css';

export const AuthModal = () => {
  const { isAuthModalOpen, closeAuthModal } = useAuth();

  if (!isAuthModalOpen) return null;

  return (
    <div className="auth-modal-overlay" onClick={closeAuthModal}>
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="auth-modal-top">
          <span className="auth-modal-badge">SPAWNPOINT</span>
          <button
            type="button"
            onClick={closeAuthModal}
            className="auth-modal-close-x"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        <h2 className="auth-modal-title">Entre no SpawnPoint</h2>
        <p className="auth-modal-description">
          Você precisa estar logado para realizar esta ação e explorar Fortaleza ao máximo!
        </p>

        <div className="auth-modal-actions">
          <a href="/login" className="auth-modal-btn-login">
            Entrar
          </a>
          <a href="/register" className="auth-modal-btn-register">
            Criar Conta
          </a>
        </div>

        <button
          type="button"
          onClick={closeAuthModal}
          className="auth-modal-btn-visitor"
        >
          Continuar navegando como visitante
        </button>
      </div>
    </div>
  );
};