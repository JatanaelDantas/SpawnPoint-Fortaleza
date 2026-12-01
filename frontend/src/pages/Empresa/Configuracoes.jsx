import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { buscarMeuEstabelecimento } from "../../services/estabelecimentos";
import { PREFERENCIAS_INICIAIS, carregarPreferenciasLojista, salvarPreferenciasLojista } from "../../utils/preferenciasLojista";
import "./Configuracoes.css";

function Icone({ tipo, tamanho = 20 }) {
  const icones = {
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" />
        <path d="M10 21h4" />
      </>
    ),
    settings: (
      <>
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
        <circle cx="12" cy="12" r="4" />
      </>
    ),
    store: (
      <>
        <path d="M3 10h18l-2-6H5l-2 6Z" />
        <path d="M5 10v10h14V10M9 20v-7h6v7" />
      </>
    ),
    shield: (
      <>
        <path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6l-8-4Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    reset: (
      <>
        <path d="M3 11a9 9 0 1 1 2.6 6.4" />
        <path d="M3 4v7h7" />
      </>
    ),
  };

  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icones[tipo]}
    </svg>
  );
}

function OpcaoConfiguracao({
  titulo,
  descricao,
  checked,
  onChange,
  disabled = false,
}) {
  return (
    <label className={`cfg-opcao ${disabled ? "cfg-opcao-desabilitada" : ""}`}>
      <div className="cfg-opcao-texto">
        <strong>{titulo}</strong>
        <span>{descricao}</span>
      </div>

      <span className="cfg-switch">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          disabled={disabled}
        />
        <span className="cfg-switch-trilho" />
      </span>
    </label>
  );
}

export default function Configuracoes() {
  const { user } = useAuth();
  const identificador = user?.id ?? user?.email ?? null;
  const [preferencias, setPreferencias] = useState(() => carregarPreferenciasLojista(user));
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [alterado, setAlterado] = useState(false);
  const [estabelecimento, setEstabelecimento] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erroEstabelecimento, setErroEstabelecimento] = useState("");

  useEffect(() => {
    setPreferencias(carregarPreferenciasLojista(user));
    setAlterado(false);
    setMensagem("");
    setErro("");
  }, [identificador]);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErroEstabelecimento("");
    setEstabelecimento(null);
    buscarMeuEstabelecimento()
      .then((dados) => { if (ativo) setEstabelecimento(dados); })
      .catch((falha) => { if (ativo) setErroEstabelecimento(falha?.message || "Não foi possível consultar o estabelecimento."); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [identificador]);

  const atualizarPreferencia = (chave, valor) => {
    setPreferencias((anterior) => ({ ...anterior, [chave]: valor }));
    setAlterado(true);
    setMensagem("");
    setErro("");
  };

  const salvarPreferencias = () => {
    setMensagem("");
    setErro("");
    try {
      salvarPreferenciasLojista(user, preferencias);
      setAlterado(false);
      setMensagem("Preferências salvas neste navegador para sua conta.");
    } catch (falha) {
      setErro(falha?.message || "Não foi possível salvar as preferências.");
    }
  };

  const restaurarPreferencias = () => {
    setPreferencias({ ...PREFERENCIAS_INICIAIS });
    setAlterado(true);
    setMensagem("");
    setErro("");
  };

  return (
    <div className="configuracoes-container">
      <header className="cfg-page-header">
        <h1>Configurações</h1>
        <p>Personalize suas preferências no painel do lojista.</p>
      </header>

      <div className="cfg-content">
        <section className="cfg-card">
          <div className="cfg-card-header">
            <span className="cfg-card-icon"><Icone tipo="settings" /></span>
            <div>
              <h2>Preferências do painel</h2>
              <p>Escolha como deseja utilizar a área do lojista.</p>
            </div>
          </div>
          <div className="cfg-opcoes">
            <OpcaoConfiguracao
              titulo="Mostrar resumo dos eventos"
              descricao="Exibir os próximos eventos na Visão Geral."
              checked={preferencias.mostrarResumoEventos}
              onChange={(valor) => atualizarPreferencia("mostrarResumoEventos", valor)}
            />
            <OpcaoConfiguracao
              titulo="Confirmar exclusões"
              descricao="Solicitar confirmação antes de excluir um evento."
              checked={preferencias.confirmarExclusoes}
              onChange={(valor) => atualizarPreferencia("confirmarExclusoes", valor)}
            />
          </div>
        </section>

        <section className="cfg-card">
          <div className="cfg-card-header">
            <span className="cfg-card-icon"><Icone tipo="store" /></span>
            <div>
              <h2>Estabelecimento vinculado</h2>
              <p>Informações cadastradas no SpawnPoint.</p>
            </div>
          </div>
          {carregando ? (
            <p className="cfg-privacidade-texto" role="status">Carregando estabelecimento...</p>
          ) : erroEstabelecimento ? (
            <p className="cfg-mensagem-erro" role="alert">{erroEstabelecimento}</p>
          ) : (
            <div className="cfg-estabelecimento-info">
              <div>
                <span>Nome do estabelecimento</span>
                <strong>{estabelecimento?.nome || "Não cadastrado"}</strong>
              </div>
              <div>
                <span>Situação</span>
                <strong className="cfg-status-local">{estabelecimento?.nome ? "Cadastrado" : "Sem estabelecimento cadastrado"}</strong>
              </div>
            </div>
          )}
          <p className="cfg-privacidade-texto">
            <Link to="/lojista/meu-estabelecimento">Gerenciar meu estabelecimento</Link>
          </p>
        </section>

        <section className="cfg-card cfg-seguranca-card">
          <div className="cfg-card-header">
            <span className="cfg-card-icon"><Icone tipo="shield" /></span>
            <div>
              <h2>Conta e privacidade</h2>
              <p>Informações sobre sua conta e preferências.</p>
            </div>
          </div>
          <div className="cfg-estabelecimento-info">
            <div>
              <span>E-mail da conta</span>
              <strong>{user?.email || "Não informado"}</strong>
            </div>
          </div>
          <p className="cfg-privacidade-texto">As preferências são armazenadas neste navegador, separadamente por conta. Elas não são sincronizadas entre dispositivos.</p>
        </section>
      </div>

      <div className="cfg-actions">
        <button type="button" className="cfg-btn-salvar" onClick={salvarPreferencias} disabled={!alterado}>
          <Icone tipo="check" tamanho={18} />
          Salvar preferências
        </button>
        <button type="button" className="cfg-btn-restaurar" onClick={restaurarPreferencias}>
          <Icone tipo="reset" tamanho={17} />
          Restaurar padrões
        </button>
      </div>
      {mensagem && <p className="cfg-mensagem-sucesso" role="status">{mensagem}</p>}
      {erro && <p className="cfg-mensagem-erro" role="alert">{erro}</p>}
      <footer className="cfg-footer">SpawnPoint Fortaleza · Configurações do lojista</footer>
    </div>
  );
}
