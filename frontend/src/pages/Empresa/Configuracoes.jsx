import React, { useState } from "react";
import { useEstabelecimentoPreview } from "../../utils/estabelecimentoPreview";
import "./Configuracoes.css";

const CHAVE_PREFERENCIAS = "spawnpoint_lojista_preferencias_preview";

const PREFERENCIAS_INICIAIS = {
  avisosInscricoes: true,
  avisosEventos: true,
  avisosNovidades: false,
  mostrarResumoEventos: true,
  confirmarExclusoes: true,
};

function carregarPreferencias() {
  try {
    const dados = sessionStorage.getItem(CHAVE_PREFERENCIAS);

    if (!dados) {
      return { ...PREFERENCIAS_INICIAIS };
    }

    const preferencias = JSON.parse(dados);

    if (!preferencias || typeof preferencias !== "object") {
      return { ...PREFERENCIAS_INICIAIS };
    }

    return {
      ...PREFERENCIAS_INICIAIS,
      ...Object.fromEntries(
        Object.keys(PREFERENCIAS_INICIAIS)
          .filter((chave) => typeof preferencias[chave] === "boolean")
          .map((chave) => [chave, preferencias[chave]]),
      ),
    };
  } catch {
    return { ...PREFERENCIAS_INICIAIS };
  }
}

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
  const estabelecimento = useEstabelecimentoPreview();

  const [preferencias, setPreferencias] = useState(carregarPreferencias);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [alterado, setAlterado] = useState(false);

  const atualizarPreferencia = (chave, valor) => {
    setPreferencias((anterior) => ({
      ...anterior,
      [chave]: valor,
    }));

    setAlterado(true);
    setMensagem("");
    setErro("");
  };

  const salvarPreferencias = () => {
    setMensagem("");
    setErro("");

    try {
      sessionStorage.setItem(CHAVE_PREFERENCIAS, JSON.stringify(preferencias));

      setAlterado(false);
      setMensagem("Preferências salvas nesta aba do navegador.");
    } catch {
      setErro("Não foi possível salvar as preferências nesta aba.");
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
            <span className="cfg-card-icon">
              <Icone tipo="bell" />
            </span>

            <div>
              <h2>Notificações</h2>
              <p>Escolha quais avisos deseja receber futuramente.</p>
            </div>
          </div>

          <div className="cfg-opcoes">
            <OpcaoConfiguracao
              titulo="Avisos de inscrições"
              descricao="Preferência para notificações de novas inscrições nos seus eventos."
              checked={preferencias.avisosInscricoes}
              onChange={(valor) =>
                atualizarPreferencia("avisosInscricoes", valor)
              }
            />

            <OpcaoConfiguracao
              titulo="Atualizações dos eventos"
              descricao="Preferência para avisos sobre mudanças de status dos eventos."
              checked={preferencias.avisosEventos}
              onChange={(valor) => atualizarPreferencia("avisosEventos", valor)}
            />

            <OpcaoConfiguracao
              titulo="Novidades do SpawnPoint"
              descricao="Preferência para comunicados e novidades da plataforma."
              checked={preferencias.avisosNovidades}
              onChange={(valor) =>
                atualizarPreferencia("avisosNovidades", valor)
              }
            />
          </div>

          <div className="cfg-card-nota">
            <Icone tipo="info" tamanho={17} />

            <span>
              Essas opções registram somente suas preferências locais. O envio
              de notificações será implementado com o backend.
            </span>
          </div>
        </section>

        <section className="cfg-card">
          <div className="cfg-card-header">
            <span className="cfg-card-icon">
              <Icone tipo="settings" />
            </span>

            <div>
              <h2>Preferências do painel</h2>
              <p>Defina como deseja utilizar a área do lojista.</p>
            </div>
          </div>

          <div className="cfg-opcoes">
            <OpcaoConfiguracao
              titulo="Mostrar resumo dos eventos"
              descricao="Preferência de exibição para o resumo de eventos no painel."
              checked={preferencias.mostrarResumoEventos}
              onChange={(valor) =>
                atualizarPreferencia("mostrarResumoEventos", valor)
              }
            />

            <OpcaoConfiguracao
              titulo="Confirmar exclusões"
              descricao="Preferência para solicitar confirmação antes de excluir rascunhos."
              checked={preferencias.confirmarExclusoes}
              onChange={(valor) =>
                atualizarPreferencia("confirmarExclusoes", valor)
              }
            />
          </div>

          <div className="cfg-card-nota">
            <Icone tipo="info" tamanho={17} />

            <span>
              As preferências ficam registradas, mas ainda não modificam o
              comportamento das outras páginas.
            </span>
          </div>
        </section>

        <section className="cfg-card">
          <div className="cfg-card-header">
            <span className="cfg-card-icon">
              <Icone tipo="store" />
            </span>

            <div>
              <h2>Estabelecimento vinculado</h2>
              <p>Informações da prévia local do seu estabelecimento.</p>
            </div>
          </div>

          <div className="cfg-estabelecimento-info">
            <div>
              <span>Nome do estabelecimento</span>
              <strong>{estabelecimento?.nome || "Não cadastrado"}</strong>
            </div>

            <div>
              <span>Situação</span>
              <strong className="cfg-status-local">
                {estabelecimento?.nome
                  ? "Prévia local"
                  : "Sem prévia cadastrada"}
              </strong>
            </div>
          </div>
        </section>

        <section className="cfg-card cfg-seguranca-card">
          <div className="cfg-card-header">
            <span className="cfg-card-icon">
              <Icone tipo="shield" />
            </span>

            <div>
              <h2>Dados e privacidade</h2>
              <p>Entenda como suas preferências estão armazenadas.</p>
            </div>
          </div>

          <p className="cfg-privacidade-texto">
            As preferências desta página são armazenadas temporariamente na
            sessão desta aba do navegador. Elas não são enviadas para a sua
            conta e podem ser perdidas ao encerrar a sessão.
          </p>
        </section>
      </div>

      <div className="cfg-actions">
        <button
          type="button"
          className="cfg-btn-salvar"
          onClick={salvarPreferencias}
          disabled={!alterado}
        >
          <Icone tipo="check" tamanho={18} />
          Salvar preferências
        </button>

        <button
          type="button"
          className="cfg-btn-restaurar"
          onClick={restaurarPreferencias}
        >
          <Icone tipo="reset" tamanho={17} />
          Restaurar padrões
        </button>
      </div>

      {mensagem && (
        <p className="cfg-mensagem-sucesso" role="status">
          {mensagem}
        </p>
      )}

      {erro && (
        <p className="cfg-mensagem-erro" role="alert">
          {erro}
        </p>
      )}

      <footer className="cfg-footer">
        SpawnPoint Fortaleza · Configurações do lojista
      </footer>
    </div>
  );
}
