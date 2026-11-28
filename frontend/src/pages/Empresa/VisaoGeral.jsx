
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { buscarMeuEstabelecimento } from "../../services/estabelecimentos";
import { listarMeusEventos } from "../../services/eventos";
import "./VisaoGeral.css";

const DIAS = [
  { id: "segunda", nome: "Segunda-feira", curto: "Seg" },
  { id: "terca", nome: "Terça-feira", curto: "Ter" },
  { id: "quarta", nome: "Quarta-feira", curto: "Qua" },
  { id: "quinta", nome: "Quinta-feira", curto: "Qui" },
  { id: "sexta", nome: "Sexta-feira", curto: "Sex" },
  { id: "sabado", nome: "Sábado", curto: "Sáb" },
  { id: "domingo", nome: "Domingo", curto: "Dom" },
];

const CATEGORIAS = {
  TCG: "TCG / Card Games",
  LAN: "LAN House / Games",
  BOARD: "Board Games",
  LOJA: "Loja geek",
  RESTAURANTE: "Restaurante temático",
  LANCHONETE: "Lanchonete temática",
  CAFETERIA: "Cafeteria temática",
  BAR_TEMATICO: "Bar temático",
  OUTROS: "Outros",
};

function Icone({ tipo, tamanho = 20 }) {
  const propriedades = {
    width: tamanho,
    height: tamanho,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const icones = {
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" />
      </>
    ),
    map: (
      <>
        <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
        <path d="M9 3v15M15 6v15" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    store: (
      <>
        <path d="M3 10h18l-2-6H5l-2 6Z" />
        <path d="M5 10v10h14V10M9 20v-7h6v7" />
      </>
    ),
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="m16 4 4 4-11 11-5 1 1-5L16 4Z" />
      </>
    ),
    instagram: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.7" fill="currentColor" />
      </>
    ),
    phone: (
      <path d="M5 3h4l2 5-2 2a16 16 0 0 0 5 5l2-2 5 2v4c0 1-1 2-2 2A16 16 0 0 1 3 5c0-1 1-2 2-2Z" />
    ),
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18" />
      </>
    ),
    game: (
      <>
        <path d="M6 8h12a4 4 0 0 1 4 4l-1 5a3 3 0 0 1-5 1l-2-2h-4l-2 2a3 3 0 0 1-5-1l-1-5a4 4 0 0 1 4-4Z" />
        <path d="M7 11v5M4.5 13.5h5M16 12h.01M19 14h.01" />
      </>
    ),
  };

  return <svg {...propriedades}>{icones[tipo] || icones.store}</svg>;
}

function HorariosFuncionamento({ estabelecimento }) {
  const horarios = Array.isArray(estabelecimento?.horarios)
    ? estabelecimento.horarios
    : [];

  const diasConfigurados = DIAS.map((dia) => {
    const horario = horarios.find((item) => item.dia === dia.id);

    return {
      ...dia,
      aberto: Boolean(horario?.aberto),
      abertura: horario?.abertura || "",
      fechamento: horario?.fechamento || "",
    };
  });

  if (!horarios.length) {
    return (
      <div className="vg-vazio-interno">
        {estabelecimento?.horario ? (
          <p>{estabelecimento.horario}</p>
        ) : (
          <p>Horário de funcionamento não informado.</p>
        )}
      </div>
    );
  }

  return (
    <div className="vg-horarios-lista">
      {diasConfigurados.map((dia) => (
        <div className="vg-horario-item" key={dia.id}>
          <span className="vg-horario-dia">{dia.nome}</span>

          {dia.aberto ? (
            <span className="vg-horario-aberto">
              {dia.abertura} às {dia.fechamento}
            </span>
          ) : (
            <span className="vg-horario-fechado">Fechado</span>
          )}
        </div>
      ))}
    </div>
  );
}

function normalizarLink(valor, tipo) {
  const texto = String(valor || "").trim();

  if (!texto) return "";

  if (tipo === "instagram") {
    const usuario = texto
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
      .replace(/^@/, "")
      .replace(/\/.*$/, "");

    return usuario
      ? `https://www.instagram.com/${encodeURIComponent(usuario)}`
      : "";
  }

  if (tipo === "whatsapp") {
    const numero = texto.replace(/\D/g, "");
    if (!numero) return "";

    const completo = numero.startsWith("55") ? numero : `55${numero}`;

    return `https://wa.me/${completo}`;
  }

  if (tipo === "site") {
    if (/^https?:\/\//i.test(texto)) return texto;
    return `https://${texto}`;
  }

  return "";
}

function formatarDataEvento(dataHora) {
  if (!dataHora) return "Data não informada";

  const [data, horario = ""] = dataHora.split("T");
  const dataFormatada = data.split("-").reverse().join("/");

  return horario
    ? `${dataFormatada} às ${horario.slice(0, 5)}`
    : dataFormatada;
}

function CartaoEvento({ evento }) {
  const vagas = Math.max(0, Number(evento.vagas) || 0);
  const ocupadas = Math.max(0, Number(evento.vagasOcupadas) || 0);
  const restantes = Math.max(0, vagas - ocupadas);
  const lotado = vagas > 0 && restantes === 0;
  const percentual = vagas > 0
    ? Math.min(100, (ocupadas / vagas) * 100)
    : 0;

  return (
    <article
      className="vg-card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "15px",
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div className="vg-card-header" style={{ marginBottom: 0 }}>
          <span className="vg-card-icon">
            <Icone tipo="calendar" />
          </span>
          <h3>{evento.jogo || "Evento"}</h3>
        </div>

        <span
          className="vg-status-badge"
          style={lotado ? { color: "#ff9b6b" } : undefined}
        >
          <span className="vg-status-dot" />
          {lotado ? "Vagas esgotadas" : "Inscrições abertas"}
        </span>
      </div>

      {evento.formato && (
        <p className="vg-description" style={{ margin: 0 }}>
          {evento.formato}
        </p>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "9px",
          color: "#c5bfca",
          fontSize: "14px",
        }}
      >
        <Icone tipo="clock" tamanho={17} />
        <span>{formatarDataEvento(evento.dataHora)}</span>
      </div>

      {evento.local && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            color: "#c5bfca",
            fontSize: "14px",
          }}
        >
          <Icone tipo="map" tamanho={17} />
          <span>{evento.local}</span>
        </div>
      )}

      <div className="vg-card-divider" style={{ margin: "3px 0" }} />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "#f8f7fa",
            fontWeight: 700,
            fontSize: "14px",
          }}
        >
          <Icone tipo="users" tamanho={17} />
          {ocupadas}/{vagas} inscritos
        </span>

        <span style={{ color: "#aaa3b1", fontSize: "13px" }}>
          {vagas === 0
            ? "Vagas não definidas"
            : lotado
              ? "Lotado"
              : `${restantes} vagas restantes`}
        </span>
      </div>

      <div
        style={{
          width: "100%",
          height: "8px",
          borderRadius: "999px",
          background: "#302a33",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${percentual}%`,
            height: "100%",
            background: "#ff7a00",
            borderRadius: "999px",
          }}
        />
      </div>
    </article>
  );
}

export default function VisaoGeral() {
  const { user } = useAuth();

  const [estabelecimento, setEstabelecimento] = useState(null);
  const [eventos, setEventos] = useState([]);

  const [carregandoEstabelecimento, setCarregandoEstabelecimento] = useState(true);
  const [carregandoEventos, setCarregandoEventos] = useState(true);

  const [erroEstabelecimento, setErroEstabelecimento] = useState("");
  const [erroEventos, setErroEventos] = useState("");

  useEffect(() => {
    let ativo = true;

    buscarMeuEstabelecimento()
      .then((dados) => {
        if (ativo) setEstabelecimento(dados);
      })
      .catch((falha) => {
        if (ativo) {
          setErroEstabelecimento(
            falha.message || "Não foi possível carregar o estabelecimento."
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregandoEstabelecimento(false);
      });

    listarMeusEventos()
      .then((dados) => {
        if (!Array.isArray(dados)) {
          throw new Error("A API retornou uma lista de eventos inválida.");
        }

        if (ativo) setEventos(dados);
      })
      .catch((falha) => {
        if (ativo) {
          setErroEventos(
            falha.message || "Não foi possível carregar os eventos."
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregandoEventos(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const nomeUsuario =
    user?.nome ||
    user?.name ||
    user?.username ||
    "";

  const temEstabelecimento = Boolean(estabelecimento?.nome?.trim());

  const agora = Date.now();

  const eventosAtivos = eventos
    .filter((evento) =>
      evento.dataHora &&
      new Date(evento.dataHora).getTime() > agora
    )
    .sort((a, b) =>
      new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime()
    );

  const enderecoPrincipal = [
    estabelecimento?.rua,
    estabelecimento?.numero
  ].filter(Boolean).join(", ");

  const enderecoSecundario = [
    estabelecimento?.bairro,
    "Fortaleza - CE"
  ].filter(Boolean).join(" · ");

  const categoria = estabelecimento?.categoria
    ? estabelecimento.categoria === "OUTROS" &&
      estabelecimento.categoriaDetalhe
      ? `Outros: ${estabelecimento.categoriaDetalhe}`
      : CATEGORIAS[estabelecimento.categoria] ||
        estabelecimento.categoria
    : "";

  const contatos = [
    {
      tipo: "instagram",
      titulo: "Instagram",
      valor: estabelecimento?.instagram,
    },
    {
      tipo: "phone",
      titulo: "WhatsApp",
      valor: estabelecimento?.whatsapp,
      linkTipo: "whatsapp",
    },
    {
      tipo: "globe",
      titulo: "Site",
      valor: estabelecimento?.site,
      linkTipo: "site",
    },
  ].filter((item) => item.valor?.trim());

  return (
    <div className="visao-geral-container">
      <header className="vg-page-header">
        <div>
          <h1 className="vg-page-title">Visão geral</h1>
          <p className="vg-greeting">
            Olá{nomeUsuario ? `, ${nomeUsuario}` : ""}! Acompanhe as informações
            do seu estabelecimento.
          </p>
        </div>

        <Link
          to="/lojista/meu-estabelecimento"
          className="vg-header-action"
        >
          <Icone
            tipo={temEstabelecimento ? "edit" : "store"}
            tamanho={17}
          />
          {temEstabelecimento
            ? "Editar meu local"
            : "Cadastrar meu local"}
        </Link>
      </header>

      <div className="vg-section-heading">
        <div>
          <h2>Eventos ativos</h2>
          <p>
            Acompanhe seus próximos eventos e as vagas reservadas
            pelos jogadores.
          </p>
        </div>

        <Link to="/lojista/meus-eventos" className="vg-header-action">
          Gerenciar eventos
        </Link>
      </div>

      {carregandoEventos ? (
        <section className="vg-empty-state" role="status">
          <p>Carregando eventos do servidor...</p>
        </section>
      ) : erroEventos ? (
        <section className="vg-empty-state" role="alert">
          <h3>Não foi possível carregar seus eventos</h3>
          <p>{erroEventos}</p>
        </section>
      ) : eventosAtivos.length === 0 ? (
        <section className="vg-empty-state">
          <span className="vg-empty-icon">
            <Icone tipo="calendar" tamanho={32} />
          </span>

          <h3>Nenhum evento ativo</h3>

          <p>
            Você não possui eventos futuros no momento.
            Cadastre um torneio ou encontro para aparecer aqui.
          </p>

          <Link
            to="/lojista/meus-eventos"
            className="vg-primary-button"
          >
            Gerenciar meus eventos
          </Link>
        </section>
      ) : (
        <>
          <p className="vg-metricas-aviso">
            {eventosAtivos.length} evento(s) futuro(s) cadastrado(s).
            As vagas são atualizadas conforme as inscrições no banco.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
              gap: "18px",
              marginBottom: "36px",
            }}
          >
            {eventosAtivos.map((evento) => (
              <CartaoEvento key={evento.id} evento={evento} />
            ))}
          </div>
        </>
      )}

      <div className="vg-section-heading" style={{ marginTop: "32px" }}>
        <div>
          <h2>Meu estabelecimento</h2>
          <p>Informações cadastradas para o seu espaço geek.</p>
        </div>
      </div>

      {carregandoEstabelecimento ? (
        <section className="vg-empty-state" role="status">
          <p>Carregando estabelecimento do servidor...</p>
        </section>
      ) : erroEstabelecimento ? (
        <section className="vg-empty-state" role="alert">
          <h3>Não foi possível carregar seu estabelecimento</h3>
          <p>{erroEstabelecimento}</p>
        </section>
      ) : !temEstabelecimento ? (
        <section className="vg-empty-state">
          <span className="vg-empty-icon">
            <Icone tipo="store" tamanho={32} />
          </span>

          <h3>Nenhum estabelecimento cadastrado</h3>

          <p>
            Preencha os dados da sua loja para visualizar o endereço,
            os horários e os contatos aqui no painel.
          </p>

          <Link
            to="/lojista/meu-estabelecimento"
            className="vg-primary-button"
          >
            Cadastrar estabelecimento
          </Link>
        </section>
      ) : (
        <div className="vg-content-grid">
          <section className="vg-card vg-estabelecimento-card">
            <div className="vg-card-header">
              <span className="vg-card-icon">
                <Icone tipo="store" />
              </span>
              <h3>Informações do local</h3>
            </div>

            <div className="vg-estabelecimento-top">
              <h2>{estabelecimento.nome}</h2>

              <span className="vg-status-badge">
                <span className="vg-status-dot" />
                Publicado
              </span>
            </div>

            <p className="vg-status-description">
              Cadastro ativo, sem necessidade de aprovação administrativa.
            </p>

            {categoria && (
              <span className="vg-category-tag">
                {categoria}
              </span>
            )}

            {estabelecimento.descricao && (
              <p className="vg-description">
                {estabelecimento.descricao}
              </p>
            )}

            <div className="vg-card-divider" />

            <div className="vg-subsection-title">
              <Icone tipo="map" tamanho={18} />
              <h4>Endereço</h4>
            </div>

            <div className="vg-endereco">
              <strong>
                {enderecoPrincipal ||
                  estabelecimento.endereco ||
                  "Endereço não informado"}
              </strong>

              {enderecoPrincipal && (
                <p>{enderecoSecundario}</p>
              )}

              {estabelecimento.complemento && (
                <p>{estabelecimento.complemento}</p>
              )}

              {estabelecimento.cep && (
                <p>CEP: {estabelecimento.cep}</p>
              )}

              {!enderecoPrincipal && estabelecimento.bairro && (
                <p>{estabelecimento.bairro} · Fortaleza - CE</p>
              )}
            </div>

            {estabelecimento.jogos && (
              <>
                <div className="vg-card-divider" />

                <div className="vg-subsection-title">
                  <Icone tipo="game" tamanho={18} />
                  <h4>Jogos suportados</h4>
                </div>

                <p className="vg-description">
                  {estabelecimento.jogos}
                </p>
              </>
            )}

            {contatos.length > 0 && (
              <>
                <div className="vg-card-divider" />

                <div className="vg-subsection-title">
                  <Icone tipo="globe" tamanho={18} />
                  <h4>Contatos e redes</h4>
                </div>

                <div className="vg-contatos">
                  {contatos.map((contato) => {
                    const link = normalizarLink(
                      contato.valor,
                      contato.linkTipo || contato.tipo
                    );

                    return (
                      <div
                        className="vg-contato-item"
                        key={contato.titulo}
                      >
                        <span className="vg-contato-icon">
                          <Icone
                            tipo={contato.tipo}
                            tamanho={17}
                          />
                        </span>

                        <div>
                          <small>{contato.titulo}</small>

                          {link ? (
                            <a
                              href={link}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {contato.valor}
                            </a>
                          ) : (
                            <span>{contato.valor}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <Link
              to="/lojista/meu-estabelecimento"
              className="vg-primary-button vg-edit-button"
            >
              <Icone tipo="edit" tamanho={17} />
              Editar estabelecimento
            </Link>
          </section>

          <div className="vg-side-column">
            <section className="vg-card vg-horarios-card">
              <div className="vg-card-header">
                <span className="vg-card-icon">
                  <Icone tipo="clock" />
                </span>
                <h3>Horário de funcionamento</h3>
              </div>

              <HorariosFuncionamento
                estabelecimento={estabelecimento}
              />
            </section>
          </div>
        </div>
      )}

      <footer className="vg-footer-note">
        SpawnPoint Fortaleza · Painel do lojista
      </footer>
    </div>
  );
}
