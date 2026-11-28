
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { solicitarRecuperacaoSenha } from '../services/recuperacaoSenha';
import './AuthLogin.css';
import './RecuperacaoSenha.css';

export default function EsqueciSenha() {
  const [email, setEmail] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  const enviarSolicitacao = async (evento) => {
    evento.preventDefault();

    if (carregando) return;

    setCarregando(true);
    setMensagem('');
    setErro('');

    try {
      const resultado = await solicitarRecuperacaoSenha(email);

      setMensagem(
        resultado.mensagem ||
        'Se o e-mail estiver cadastrado, você receberá as instruções.'
      );
    } catch (falha) {
      setErro(
        falha.message || 'Não foi possível processar a solicitação.'
      );
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="sp-login-page">
      <header className="sp-login-header">
        <Link to="/" className="sp-login-logo">
          <span className="sp-login-symbol">S</span>
          <span>
            <strong>SPAWNPOINT</strong>
            <small>FORTALEZA</small>
          </span>
        </Link>

        <Link to="/login" className="sp-login-return">
          Voltar ao login
        </Link>
      </header>

      <main className="sp-login-main">
        <section className="sp-login-intro">
          <span className="sp-login-tag">SEGURANÇA DA CONTA</span>

          <h1>
            Recupere seu acesso
            <span> e continue a aventura.</span>
          </h1>

          <p>
            Esqueceu sua senha? Podemos enviar um link seguro
            para o e-mail associado à sua conta.
          </p>

          <div className="sp-login-features">
            <span>✦ Proteção</span>
            <span>✦ Recuperação</span>
            <span>✦ Segurança</span>
          </div>
        </section>

        <section className="sp-login-card sp-recuperacao-card">
          <div className="sp-login-card-header">
            <span className="sp-login-tag">RECUPERAR ACESSO</span>

            <h2>Esqueceu sua senha?</h2>

            <p>
              Informe seu e-mail para solicitar um link de redefinição.
            </p>
          </div>

          <form onSubmit={enviarSolicitacao}>
            <div className="sp-login-field">
              <input
                id="recuperacao-email"
                aria-label="E-mail"
                type="email"
                placeholder="seuemail@exemplo.com"
                autoComplete="email"
                value={email}
                onChange={(evento) => setEmail(evento.target.value)}
                required
                disabled={carregando}
              />
            </div>

            {mensagem && (
              <div
                className="sp-recuperacao-feedback sp-recuperacao-success"
                role="status"
              >
                {mensagem}
              </div>
            )}

            {erro && (
              <div
                className="sp-recuperacao-feedback sp-recuperacao-error"
                role="alert"
              >
                {erro}
              </div>
            )}

            <button
              type="submit"
              className="sp-login-submit"
              disabled={carregando}
            >
              {carregando ? 'Enviando...' : 'Solicitar recuperação'}
            </button>
          </form>

          <div className="sp-recuperacao-help">
            <p>
              Se existir uma conta com esse e-mail, você receberá
              um link válido por 15 minutos.
            </p>
          </div>

          <p className="sp-login-footer">
            Lembrou sua senha?{' '}
            <Link to="/login">Voltar para o login</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
