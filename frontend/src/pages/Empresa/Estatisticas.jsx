import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useEstabelecimentoPreview } from "../../utils/estabelecimentoPreview";
import "./Estatisticas.css";

const CHAVE_EVENTOS = "spawnpoint_eventos_preview";
const EVENTO_ATUALIZADO = "spawnpoint:eventos-preview";

function carregarEventos() {
  try {
    const dados = sessionStorage.getItem(CHAVE_EVENTOS);
    const eventos = dados ? JSON.parse(dados) : [];

    return Array.isArray(eventos) ? eventos : [];
  } catch {
    return [];
  }
}

function formatarData(data) {
  if (!data) return "Data não informada";

  const partes = data.split("-");

  if (partes.length !== 3) return data;

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function obterDataEvento(evento) {
  if (!evento?.data || !evento?.hora) return null;

  const data = new Date(`${evento.data}T${evento.hora}:00`);

  return Number.isNaN(data.getTime()) ? null : data;
}

function Icone({ tipo, tamanho = 20 }) {
  const icones = {
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    checkin: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    heart: (
      <path d="M20.8 8.6c0 4.5-8.8 10-8.8 10s-8.8-5.5-8.8-10a5 5 0 0 1 8.8-3.2 5 5 0 0 1 8.8 3.2Z" />
    ),
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    chart: (
      <>
        <path d="M4 20V12M10 20V7M16 20V4M22 20V10" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" />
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

function CardEstatistica({ titulo, valor, icone, descricao }) {
  return (
    <div className="est-card">
      <div className="est-card-top">
        <span className="est-card-icon">
          <Icone tipo={icone} tamanho={20} />
        </span>
      </div>

      <strong className="est-card-valor">{valor}</strong>

      <span className="est-card-titulo">{titulo}</span>

      <small className="est-card-descricao">{descricao}</small>
    </div>
  );
}

export default function Estatisticas() {
  const estabelecimento = useEstabelecimentoPreview();
  const [eventos, setEventos] = useState(carregarEventos);

  useEffect(() => {
    const atualizar = () => {
      setEventos(carregarEventos());
    };

    window.addEventListener(EVENTO_ATUALIZADO, atualizar);
    window.addEventListener("storage", atualizar);

    return () => {
      window.removeEventListener(EVENTO_ATUALIZADO, atualizar);
      window.removeEventListener("storage", atualizar);
    };
  }, []);

  const agora = new Date();

  const eventosFuturos = eventos
    .filter((evento) => {
      const data = obterDataEvento(evento);
      return data !== null && data.getTime() >= agora.getTime();
    })
    .sort((a, b) => {
      const dataA = obterDataEvento(a);
      const dataB = obterDataEvento(b);

      return dataA.getTime() - dataB.getTime();
    });

  const metricas = [
    {
      titulo: "Rascunhos de eventos",
      valor: eventos.length,
      icone: "calendar",
      descricao: "Salvos nesta aba",
    },
    {
      titulo: "Próximos eventos",
      valor: eventosFuturos.length,
      icone: "clock",
      descricao: "Rascunhos com datas futuras",
    },
    {
      titulo: "Check-ins hoje",
      valor: "—",
      icone: "checkin",
      descricao: "Aguardando integração",
    },
    {
      titulo: "Seguidores/favoritos",
      valor: "—",
      icone: "heart",
      descricao: "Aguardando integração",
    },
  ];

  return (
    <div className="estatisticas-container">
      <header className="est-page-header">
        <div>
          <h1>Estatísticas</h1>
          <p>Acompanhe as informações disponíveis do seu estabelecimento.</p>
        </div>

        <Link to="/lojista/meus-eventos" className="est-header-button">
          Ver meus eventos
          <Icone tipo="arrow" tamanho={17} />
        </Link>
      </header>

      <div className="est-stats-grid">
        {metricas.map((metrica) => (
          <CardEstatistica key={metrica.titulo} {...metrica} />
        ))}
      </div>

      <div className="est-info-banner">
        <Icone tipo="info" tamanho={19} />

        <p>
          Os números de eventos representam apenas os rascunhos criados nesta
          aba do navegador. Check-ins, visualizações e favoritos dependerão da
          integração com o backend.
        </p>
      </div>

      <div className="est-content-grid">
        <section className="est-panel">
          <div className="est-panel-header">
            <div>
              <h2>Próximos eventos</h2>
              <p>Rascunhos com datas futuras.</p>
            </div>

            <span className="est-panel-icon">
              <Icone tipo="calendar" tamanho={20} />
            </span>
          </div>

          {eventosFuturos.length === 0 ? (
            <div className="est-empty-state">
              <span className="est-empty-icon">
                <Icone tipo="calendar" tamanho={28} />
              </span>

              <h3>Nenhum próximo evento</h3>

              <p>
                Quando você criar um evento com data futura, ele aparecerá aqui.
              </p>

              <Link to="/lojista/meus-eventos" className="est-empty-link">
                Ir para meus eventos
                <Icone tipo="arrow" tamanho={16} />
              </Link>
            </div>
          ) : (
            <div className="est-eventos-list">
              {eventosFuturos.map((evento) => (
                <div className="est-evento-item" key={evento.id}>
                  <div className="est-evento-data">
                    <strong>{evento.data?.split("-")[2] || "--"}</strong>

                    <span>
                      {new Date(`${evento.data}T12:00:00`)
                        .toLocaleDateString("pt-BR", {
                          month: "short",
                        })
                        .replace(".", "")}
                    </span>
                  </div>

                  <div className="est-evento-info">
                    <h3>{evento.titulo}</h3>

                    <p>
                      {formatarData(evento.data)}
                      {" · "}
                      {evento.hora}
                    </p>

                    <span>{evento.jogo}</span>
                  </div>

                  <span className="est-evento-status">Rascunho</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="est-panel est-resumo-panel">
          <div className="est-panel-header">
            <div>
              <h2>Resumo do estabelecimento</h2>
              <p>Informações da prévia local.</p>
            </div>

            <span className="est-panel-icon">
              <Icone tipo="chart" tamanho={20} />
            </span>
          </div>

          <div className="est-resumo-list">
            <div className="est-resumo-item">
              <span>Estabelecimento</span>

              <strong>{estabelecimento?.nome || "Não cadastrado"}</strong>
            </div>

            <div className="est-resumo-item">
              <span>Eventos em rascunho</span>
              <strong>{eventos.length}</strong>
            </div>

            <div className="est-resumo-item">
              <span>Eventos com data futura</span>
              <strong>{eventosFuturos.length}</strong>
            </div>

            <div className="est-resumo-item">
              <span>Eventos publicados</span>
              <strong className="est-indisponivel">Não disponível</strong>
            </div>

            <div className="est-resumo-item">
              <span>Visualizações do local</span>
              <strong className="est-indisponivel">Não disponível</strong>
            </div>

            <div className="est-resumo-item">
              <span>Check-ins registrados</span>
              <strong className="est-indisponivel">Não disponível</strong>
            </div>
          </div>

          <div className="est-resumo-nota">
            <Icone tipo="info" tamanho={17} />

            <span>
              Os indicadores de desempenho serão disponibilizados quando houver
              dados reais do sistema.
            </span>
          </div>
        </section>
      </div>

      <footer className="est-footer">
        SpawnPoint Fortaleza · Estatísticas do lojista
      </footer>
    </div>
  );
}
