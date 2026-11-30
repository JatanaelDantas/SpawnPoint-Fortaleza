
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  buscarResumoAdmin,
  excluirUsuarioAdmin,
  listarUsuariosAdmin,
} from "../../services/admin";
import { listarEventosPublicos } from "../../services/eventos";
import "./Dashboard.css";

export default function Dashboard() {
  const { pathname } = useLocation();

  const modoAtual = useMemo(() => {
    if (pathname.endsWith("/players")) return "PLAYERS";
    if (pathname.endsWith("/companies")) return "COMPANIES";
    return "DASHBOARD";
  }, [pathname]);

  const [resumo, setResumo] = useState({
    totalUsuariosComuns: 0,
    totalLojistas: 0,
    totalEventosAtivos: 0,
  });
  const [usuarios, setUsuarios] = useState([]);
  const [eventos, setEventos] = useState([]);
  const [filtroTipo, setFiltroTipo] = useState("TODOS");
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [erroEventos, setErroEventos] = useState("");
  const [feedback, setFeedback] = useState("");
  const [usuarioParaExcluir, setUsuarioParaExcluir] = useState(null);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    if (modoAtual === "PLAYERS") {
      setFiltroTipo("USER");
    } else if (modoAtual === "COMPANIES") {
      setFiltroTipo("COMPANY");
    } else {
      setFiltroTipo("TODOS");
    }
    setBusca("");
  }, [modoAtual]);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro("");
    setErroEventos("");

    try {
      const [dadosResumo, listaUsuarios] = await Promise.all([
        buscarResumoAdmin(),
        listarUsuariosAdmin(),
      ]);

      const usuariosArray = Array.isArray(listaUsuarios)
        ? listaUsuarios
        : listaUsuarios?.usuarios || [];

      const contagemPlayers = usuariosArray.filter(
        (u) => (u.tipoUsuario || u.role || u.tipo) === "USER"
      ).length;

      const contagemLojistas = usuariosArray.filter(
        (u) => (u.tipoUsuario || u.role || u.tipo) === "COMPANY"
      ).length;

      setResumo({
        totalUsuariosComuns:
          typeof dadosResumo?.totalUsuariosComuns === "number"
            ? dadosResumo.totalUsuariosComuns
            : typeof dadosResumo?.usuariosComuns === "number"
              ? dadosResumo.usuariosComuns
              : contagemPlayers,
        totalLojistas:
          typeof dadosResumo?.totalLojistas === "number"
            ? dadosResumo.totalLojistas
            : typeof dadosResumo?.lojistas === "number"
              ? dadosResumo.lojistas
              : contagemLojistas,
        totalEventosAtivos:
          typeof dadosResumo?.totalEventosAtivos === "number"
            ? dadosResumo.totalEventosAtivos
            : typeof dadosResumo?.eventosAtivos === "number"
              ? dadosResumo.eventosAtivos
              : 0,
      });

      setUsuarios(usuariosArray);
    } catch (err) {
      setErro(err.message || "Erro ao carregar dados do painel administrativo.");
    }

    try {
      const listaEventos = await listarEventosPublicos();
      setEventos(Array.isArray(listaEventos) ? listaEventos : []);
    } catch (err) {
      setEventos([]);
      setErroEventos(err.message || "Não foi possível carregar os eventos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const lojistasCadastrados = useMemo(() => {
    return usuarios.filter(
      (u) => (u.tipoUsuario || u.role || u.tipo) === "COMPANY"
    );
  }, [usuarios]);

  const eventosAtivos = useMemo(() => {
    const agora = new Date();

    return eventos
      .filter((evento) => {
        if (!evento.dataHora) return false;
        const data = new Date(evento.dataHora);
        return !Number.isNaN(data.getTime()) && data > agora;
      })
      .sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora));
  }, [eventos]);

  const usuariosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return usuarios.filter((usuario) => {
      const tipo = usuario.tipoUsuario || usuario.role || usuario.tipo || "";
      const bateTipo = filtroTipo === "TODOS" || tipo === filtroTipo;

      if (!bateTipo) return false;
      if (!termo) return true;

      const nome = (usuario.nome || usuario.nomeCompleto || "").toLowerCase();
      const email = (usuario.email || "").toLowerCase();
      const estabelecimento = (
        usuario.nomeEstabelecimento ||
        usuario.estabelecimento?.nome ||
        ""
      ).toLowerCase();

      return (
        nome.includes(termo) ||
        email.includes(termo) ||
        estabelecimento.includes(termo) ||
        tipo.toLowerCase().includes(termo)
      );
    });
  }, [usuarios, filtroTipo, busca]);

  async function confirmarExclusao() {
    if (!usuarioParaExcluir) return;

    setExcluindo(true);
    setErro("");
    setFeedback("");

    try {
      const id = usuarioParaExcluir.id;
      await excluirUsuarioAdmin(id);

      const tipoRemovido =
        usuarioParaExcluir.tipoUsuario ||
        usuarioParaExcluir.role ||
        usuarioParaExcluir.tipo;

      setUsuarios((prev) => prev.filter((item) => item.id !== id));
      setResumo((prev) => ({
        ...prev,
        totalUsuariosComuns:
          tipoRemovido === "USER"
            ? Math.max(0, prev.totalUsuariosComuns - 1)
            : prev.totalUsuariosComuns,
        totalLojistas:
          tipoRemovido === "COMPANY"
            ? Math.max(0, prev.totalLojistas - 1)
            : prev.totalLojistas,
      }));

      setFeedback(
        `Usuário "${usuarioParaExcluir.nome || usuarioParaExcluir.email}" excluído com sucesso.`
      );
      setUsuarioParaExcluir(null);
    } catch (err) {
      setErro(err.message || "Falha ao excluir o usuário.");
    } finally {
      setExcluindo(false);
    }
  }

  function formatarTipoUsuario(tipo) {
    if (tipo === "COMPANY") return "Lojista";
    if (tipo === "ADMIN") return "Admin";
    return "Player";
  }

  function formatarData(dataHora) {
    if (!dataHora) return "Não informada";

    const data = new Date(dataHora);

    if (Number.isNaN(data.getTime())) {
      return "Data inválida";
    }

    return data.toLocaleDateString("pt-BR");
  }

  function formatarHorario(dataHora) {
    if (!dataHora) return "--:--";

    const data = new Date(dataHora);

    if (Number.isNaN(data.getTime())) {
      return "--:--";
    }

    return data.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const tituloPagina =
    modoAtual === "PLAYERS"
      ? "Jogadores cadastrados"
      : modoAtual === "COMPANIES"
        ? "Lojas e Eventos"
        : "Painel Administrativo";

  const subtituloPagina =
    modoAtual === "PLAYERS"
      ? "Listagem filtrada de jogadores (usuários comuns) da plataforma."
      : modoAtual === "COMPANIES"
        ? "Acompanhe lojistas com presença no mapa e o panorama de eventos ativos."
        : "Visão geral de usuários, lojistas, eventos ativos e gerenciamento de contas.";

  return (
    <section className="admin-dashboard">
      <header className="admin-header">
        <div>
          <h1>{tituloPagina}</h1>
          <p>{subtituloPagina}</p>
        </div>
        <button
          type="button"
          className="admin-btn-atualizar"
          onClick={carregarDados}
          disabled={carregando}
        >
          {carregando ? "Atualizando..." : "Atualizar dados"}
        </button>
      </header>

      {erro && (
        <div className="admin-alerta-erro" role="alert">
          {erro}
        </div>
      )}

      {feedback && (
        <div className="admin-alerta-sucesso" role="status">
          {feedback}
        </div>
      )}

      <div className="admin-metricas">
        <article className="admin-card-metrica">
          <span>Usuários comuns</span>
          <strong>{resumo.totalUsuariosComuns}</strong>
        </article>

        <article className="admin-card-metrica">
          <span>Lojistas</span>
          <strong>{resumo.totalLojistas}</strong>
        </article>

        <article className="admin-card-metrica">
          <span>Eventos ativos</span>
          <strong>{resumo.totalEventosAtivos}</strong>
        </article>
      </div>

      {modoAtual === "COMPANIES" && (
        <section className="admin-usuarios-secao">
          <div className="admin-ferramentas">
            <h2>Lojas (contas de lojista)</h2>
          </div>

          {lojistasCadastrados.length === 0 ? (
            <p className="admin-estado">
              Nenhuma conta de lojista cadastrada no momento.
            </p>
          ) : (
            <div className="admin-tabela-wrapper">
              <table className="admin-tabela">
                <thead>
                  <tr>
                    <th>Lojista / Responsável</th>
                    <th>E-mail</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lojistasCadastrados.map((loja) => (
                    <tr key={loja.id}>
                      <td>{loja.nome || loja.nomeCompleto || "Sem nome"}</td>
                      <td>{loja.email}</td>
                      <td>
                        <button
                          type="button"
                          className="admin-btn-excluir"
                          onClick={() => setUsuarioParaExcluir(loja)}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="admin-ferramentas">
            <h2>Eventos ativos</h2>
          </div>

          {erroEventos && (
            <div className="admin-alerta-erro" role="alert">
              {erroEventos}
            </div>
          )}

          {carregando ? (
            <p className="admin-estado">Carregando eventos...</p>
          ) : eventosAtivos.length === 0 ? (
            <p className="admin-estado">
              Nenhum evento futuro cadastrado no momento.
            </p>
          ) : (
            <div className="admin-tabela-wrapper">
              <table className="admin-tabela">
                <thead>
                  <tr>
                    <th>Evento</th>
                    <th>Data</th>
                    <th>Horário</th>
                    <th>Local</th>
                    <th>Formato</th>
                    <th>Vagas</th>
                  </tr>
                </thead>
                <tbody>
                  {eventosAtivos.map((evento) => (
                    <tr key={evento.id}>
                      <td>{evento.jogo || evento.titulo || "Sem título"}</td>
                      <td>{formatarData(evento.dataHora)}</td>
                      <td>{formatarHorario(evento.dataHora)}</td>
                      <td>{evento.local || "Não informado"}</td>
                      <td>{evento.formato || "Não informado"}</td>
                      <td>
                        {evento.vagas != null
                          ? `${evento.vagasOcupadas ?? 0}/${evento.vagas}`
                          : "Não informado"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="admin-usuarios-secao">
        <div className="admin-ferramentas">
          <h2>
            {modoAtual === "PLAYERS"
              ? "Jogadores (usuários comuns)"
              : modoAtual === "COMPANIES"
                ? "Contas filtradas"
                : "Usuários cadastrados"}
          </h2>

          <div className="admin-filtros">
            <input
              type="search"
              placeholder="Buscar por nome, e-mail ou loja..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar usuário"
            />

            {modoAtual === "DASHBOARD" && (
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                aria-label="Filtrar por tipo de usuário"
              >
                <option value="TODOS">Todos</option>
                <option value="USER">Usuários comuns</option>
                <option value="COMPANY">Lojistas</option>
              </select>
            )}
          </div>
        </div>

        {carregando ? (
          <p className="admin-estado">Carregando usuários...</p>
        ) : usuariosFiltrados.length === 0 ? (
          <p className="admin-estado">
            Nenhum usuário encontrado para o filtro atual.
          </p>
        ) : (
          <div className="admin-tabela-wrapper">
            <table className="admin-tabela">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Tipo</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map((usuario) => {
                  const tipo =
                    usuario.tipoUsuario || usuario.role || usuario.tipo || "USER";

                  return (
                    <tr key={usuario.id}>
                      <td>{usuario.nome || usuario.nomeCompleto || "Sem nome"}</td>
                      <td>{usuario.email}</td>
                      <td>
                        <span className="admin-badge-tipo">
                          {formatarTipoUsuario(tipo)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-btn-excluir"
                          onClick={() => setUsuarioParaExcluir(usuario)}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {usuarioParaExcluir && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal-box">
            <h3>Confirmar exclusão</h3>
            <p>
              Tem certeza de que deseja excluir{" "}
              <strong>
                {usuarioParaExcluir.nome || usuarioParaExcluir.email}
              </strong>
              ? Essa ação removerá o acesso da conta no sistema.
            </p>
            <div className="admin-modal-acoes">
              <button
                type="button"
                className="admin-btn-cancelar"
                onClick={() => setUsuarioParaExcluir(null)}
                disabled={excluindo}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="admin-btn-confirmar"
                onClick={confirmarExclusao}
                disabled={excluindo}
              >
                {excluindo ? "Excluindo..." : "Confirmar exclusão"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
