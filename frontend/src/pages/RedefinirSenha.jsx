
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { redefinirSenha } from '../services/recuperacaoSenha';
import './AuthLogin.css';
import './RecuperacaoSenha.css';

export default function RedefinirSenha() {
  const navigate = useNavigate();
  const [parametros] = useSearchParams();

  const token = parametros.get('token') || '';

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [finalizado, setFinalizado] = useState(false);
  const [erro, setErro] = useState('');

  const salvarSenha = async (evento) => {
    evento.preventDefault();

    if (carregando || finalizado) return;

    setErro('');

    if (!token) {
      setErro('Link inválido. Solicite uma nova recuperação.');
      return;
    }

    if (novaSenha.length < 8) {
      setErro('A nova senha deve conter pelo menos 8 caracteres.');
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErro('As senhas informadas não conferem.');
      return;
    }

    setCarregando(true);

    try {
      await redefinirSenha({
        token,
        novaSenha,
        confirmarSenha
      });

      setNovaSenha('');
      setConfirmarSenha('');
      setFinalizado(true);
      navigate('/redefinir-senha', { replace: true });
    } catch (falha) {
      setErro(
        falha.message || 'Não foi possível redefinir a senha.'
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
          <span className="sp-login-tag">NOVA SENHA</span>

          <h1>
            Um novo começo
            <span> para sua jornada.</span>
          </h1>

          <p>
            Escolha uma nova senha para voltar a explorar
            o universo geek de Fortaleza.
          </p>

          <div className="sp-login-features">
            <span>✦ Conta segura</span>
            <span>✦ Novo acesso</span>
            <span>✦ SpawnPoint</span>
          </div>
        </section>

        <section className="sp-login-card sp-recuperacao-card">
          <div className="sp-login-card-header">
            <span className="sp-login-tag">REDEFINIÇÃO DE SENHA</span>

            <h2>
              {finalizado ? 'Senha atualizada!' : 'Crie sua nova senha'}
            </h2>

            <p>
              {finalizado
                ? 'Sua senha foi redefinida com sucesso.'
                : 'Informe sua nova senha para recuperar o acesso.'}
            </p>
          </div>

          {finalizado ? (
            <div className="sp-recuperacao-finalizado">
              <div
                className="sp-recuperacao-feedback sp-recuperacao-success"
                role="status"
              >
                Agora você pode acessar sua conta usando a nova senha.
              </div>

              <Link
                to="/login"
                className="sp-login-submit sp-recuperacao-botao-link"
              >
                Ir para o login
              </Link>
            </div>
          ) : !token ? (
            <div className="sp-recuperacao-finalizado">
              <div
                className="sp-recuperacao-feedback sp-recuperacao-error"
                role="alert"
              >
                O link de recuperação não contém um token válido.
              </div>

              <Link
                to="/esqueci-senha"
                className="sp-login-submit sp-recuperacao-botao-link"
              >
                Solicitar outro link
              </Link>
            </div>
          ) : (
            <form onSubmit={salvarSenha}>
              <div className="sp-login-field">
                <label htmlFor="recuperacao-nova-senha">
                  Nova senha
                </label>

                <div className="sp-login-password">
                  <input
                    id="recuperacao-nova-senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    placeholder="Digite sua nova senha"
                    autoComplete="new-password"
                    value={novaSenha}
                    onChange={(evento) =>
                      setNovaSenha(evento.target.value)
                    }
                    minLength={8}
                    disabled={carregando}
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setMostrarSenha(!mostrarSenha)}
                    disabled={carregando}
                  >
                    {mostrarSenha ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>

              <div className="sp-login-field">
                <label htmlFor="recuperacao-confirmar-senha">
                  Confirmar nova senha
                </label>

                <input
                  id="recuperacao-confirmar-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  placeholder="Confirme sua nova senha"
                  autoComplete="new-password"
                  value={confirmarSenha}
                  onChange={(evento) =>
                    setConfirmarSenha(evento.target.value)
                  }
                  disabled={carregando}
                  required
                />
              </div>

              <p className="sp-recuperacao-orientacao">
                Utilize pelo menos 8 caracteres e evite reutilizar
                senhas antigas.
              </p>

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
                {carregando
                  ? 'Salvando...'
                  : 'Salvar nova senha'}
              </button>
            </form>
          )}

          <p className="sp-login-footer">
            <Link to="/login">Voltar para o login</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
