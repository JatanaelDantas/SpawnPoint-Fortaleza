
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { buscarResumoAvaliacoes } from '../services/avaliacoes';

function formatarData(valor) {
  if (!valor) return '';

  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);

  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function obterHorarios(ponto) {
  if (typeof ponto.horario === 'string' && ponto.horario.trim()) {
    return ponto.horario
      .split('|')
      .map((parte) => parte.trim())
      .filter(Boolean);
  }

  if (!Array.isArray(ponto.horarios)) return [];

  return ponto.horarios.map((item) => {
    if (typeof item === 'string') return item;
    if (!item || typeof item !== 'object') return '';

    const dia = item.diaSemana ?? item.dia ?? '';
    const inicio =
      item.abertura ?? item.horaAbertura ?? item.inicio ?? '';
    const fim =
      item.fechamento ?? item.horaFechamento ?? item.fim ?? '';

    if (item.fechado === true) return `${dia}: Fechado`;
    if (inicio && fim) return `${dia}: ${inicio} às ${fim}`;

    return '';
  }).filter(Boolean);
}

function montarChavePonto(ponto) {
  return String(
    ponto?.id ??
      ponto?.uid ??
      `${ponto?.tipoItem || 'LOCAL'}-${ponto?.nome || ''}`
  );
}

function normalizarFavorito(ponto) {
  const nicho =
    ponto.categoriaDetalhe ||
    String(ponto.categoria || '').replace(/_/g, ' ').trim() ||
    'Ponto Geek';

  return {
    id: montarChavePonto(ponto),
    nome: ponto.nome || 'Local sem nome',
    nicho,
    tipoItem: ponto.tipoItem || 'ESTABELECIMENTO',
    endereco: ponto.endereco || ''
  };
}

function lerFavoritosStorage(chave) {
  if (!chave) return [];

  try {
    const raw = JSON.parse(localStorage.getItem(chave) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function mesmoFavorito(item, ponto, ehEvento) {
  if (ehEvento) {
    const nome = typeof item === 'string'
      ? item
      : item?.nome;

    return nome === ponto.nome;
  }

  if (typeof item === 'string') {
    return item === ponto.nome;
  }

  const chaveAtual = montarChavePonto(ponto);

  return (
    String(item?.id ?? '') === chaveAtual ||
    (item?.nome && item.nome === ponto.nome)
  );
}

function Campo({ titulo, children }) {
  if (children == null || children === '') return null;

  return (
    <div className="meta-item">
      <span className="meta-label">{titulo}</span>
      <span className="meta-valor">{children}</span>
    </div>
  );
}

export default function CardDetalhesPonto({
  ponto,
  pontosAgrupados = [],
  calculandoRota,
  aoFechar,
  aoSelecionarPonto,
  aoTracarRota,
  aoFavoritar,
  aoAvaliar,
  versaoAvaliacoes = 0
}) {
  const { user, isAuthenticated, requireAuth } = useAuth();
  const ehLojista = isAuthenticated && user?.tipo === 'COMPANY';

  const identificador = isAuthenticated
    ? user?.id != null
      ? String(user.id)
      : user?.email?.trim().toLowerCase()
    : null;

  const chaveFavoritos = identificador
    ? `spawnpoint_perfil_${identificador}_favoritos`
    : null;

  const chaveEventos = identificador
    ? `spawnpoint_perfil_${identificador}_eventos`
    : null;

  const ehEvento = ponto?.tipoItem === 'EVENTO';
  const ehEstabelecimento = ponto?.tipoItem === 'ESTABELECIMENTO';

  const chaveStorage = ehEvento
    ? chaveEventos
    : chaveFavoritos;

  const [ehFavorito, setEhFavorito] = useState(false);
  const [resumoAvaliacoes, setResumoAvaliacoes] = useState(null);
  const [carregandoAvaliacoes, setCarregandoAvaliacoes] = useState(false);
  const [erroAvaliacoes, setErroAvaliacoes] = useState(false);

  useEffect(() => {
    if (!ponto || !chaveStorage) {
      setEhFavorito(false);
      return;
    }

    const lista = lerFavoritosStorage(chaveStorage);

    const existe = lista.some((item) =>
      mesmoFavorito(item, ponto, ehEvento)
    );

    setEhFavorito(existe);
  }, [ponto, chaveStorage, ehEvento]);

  useEffect(() => {
    if (!ehEstabelecimento || ponto?.id == null) {
      setResumoAvaliacoes(null);
      setCarregandoAvaliacoes(false);
      setErroAvaliacoes(false);
      return;
    }

    let ativo = true;

    setResumoAvaliacoes(null);
    setCarregandoAvaliacoes(true);
    setErroAvaliacoes(false);

    buscarResumoAvaliacoes(ponto.id)
      .then((resumo) => {
        if (!ativo) return;
        setResumoAvaliacoes(resumo);
      })
      .catch(() => {
        if (!ativo) return;
        setErroAvaliacoes(true);
      })
      .finally(() => {
        if (ativo) setCarregandoAvaliacoes(false);
      });

    return () => {
      ativo = false;
    };
  }, [ehEstabelecimento, ponto?.id, versaoAvaliacoes]);

  if (!ponto) return null;

  const horarios = ehEstabelecimento ? obterHorarios(ponto) : [];

  const totalAvaliacoes = Number(
    resumoAvaliacoes?.totalAvaliacoes ?? 0
  );

  const notaMedia = Number(
    resumoAvaliacoes?.notaMedia ?? 0
  );

  const notaFormatada = notaMedia.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });

  function handleAlternarFavorito() {
    if (ehLojista) return;

    requireAuth(() => {
      if (!chaveStorage) return;

      const lista = lerFavoritosStorage(chaveStorage);

      const jaExiste = lista.some((item) =>
        mesmoFavorito(item, ponto, ehEvento)
      );

      const novaLista = jaExiste
        ? lista.filter((item) =>
            !mesmoFavorito(item, ponto, ehEvento)
          )
        : [
            ...lista,
            ehEvento
              ? ponto.nome
              : normalizarFavorito(ponto)
          ];

      try {
        localStorage.setItem(
          chaveStorage,
          JSON.stringify(novaLista)
        );

        setEhFavorito(!jaExiste);

        if (!jaExiste && typeof aoFavoritar === 'function') {
          aoFavoritar(ponto, true);
        }
      } catch {
        setEhFavorito(jaExiste);
      }
    });
  }

  return (
    <aside className="detalhe-card">
      <div className="detalhe-card-header">
        <span
          className={`detalhe-badge ${
            ehEvento ? 'badge-evento' : 'badge-local'
          }`}
        >
          {ponto.tipoItem}
        </span>

        <button
          type="button"
          className="btn-fechar"
          onClick={aoFechar}
          aria-label="Fechar detalhes"
        >
          ×
        </button>
      </div>

      {pontosAgrupados.length > 1 && (
        <div
          style={{
            marginBottom: 16,
            padding: 12,
            border: '1px solid #48404a',
            borderRadius: 10,
            background: '#17141b'
          }}
        >
          <p style={{ margin: '0 0 10px', fontSize: 13 }}>
            {pontosAgrupados.length} itens neste local
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8
            }}
          >
            {pontosAgrupados.map((item) => (
              <button
                key={item.uid}
                type="button"
                onClick={() => aoSelecionarPonto(item)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: item.uid === ponto.uid
                    ? '1px solid #ff7a00'
                    : '1px solid #514653',
                  background: item.uid === ponto.uid
                    ? '#40250f'
                    : '#242029',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: 12
                }}
              >
                {item.tipoItem === 'EVENTO' ? '🎮' : '🏪'} {item.nome}
              </button>
            ))}
          </div>
        </div>
      )}

      <h3 className="detalhe-titulo">{ponto.nome}</h3>

      {ponto.categoriaDetalhe && (
        <p className="detalhe-descricao">
          {ponto.categoriaDetalhe}
        </p>
      )}

      {ponto.descricao && (
        <p className="detalhe-descricao">
          {ponto.descricao}
        </p>
      )}

      {ehEstabelecimento && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            flexWrap: 'wrap',
            margin: '16px 0',
            padding: '12px 14px',
            borderRadius: 10,
            background: '#17141b',
            border: '1px solid #38313b'
          }}
        >
          {carregandoAvaliacoes ? (
            <span style={{ color: '#a9a4ad', fontSize: 13 }}>
              Carregando avaliações...
            </span>
          ) : erroAvaliacoes ? (
            <span style={{ color: '#a9a4ad', fontSize: 13 }}>
              Avaliações indisponíveis no momento
            </span>
          ) : totalAvaliacoes > 0 ? (
            <>
              <span
                style={{
                  color: '#ff9a00',
                  fontSize: 22,
                  lineHeight: 1
                }}
              >
                ★
              </span>

              <strong
                style={{
                  color: '#fff',
                  fontSize: 18
                }}
              >
                {notaFormatada}
              </strong>

              <span
                style={{
                  color: '#aaa4ad',
                  fontSize: 13
                }}
              >
                ({totalAvaliacoes}{' '}
                {totalAvaliacoes === 1
                  ? 'avaliação'
                  : 'avaliações'})
              </span>
            </>
          ) : (
            <span
              style={{
                color: '#aaa4ad',
                fontSize: 13
              }}
            >
              ☆ Ainda não avaliado
            </span>
          )}
        </div>
      )}

      <div className="detalhe-meta">
        {ehEstabelecimento && (
          <Campo titulo="CATEGORIA">
            {String(ponto.categoria || '').replace(/_/g, ' ')}
          </Campo>
        )}

        {ehEvento && (
          <>
            <Campo titulo="RESPONSÁVEL">
              {ponto.empresaNome}
            </Campo>

            <Campo titulo="DATA E HORÁRIO">
              {formatarData(ponto.dataHora)}
            </Campo>

            <Campo titulo="FORMATO">
              {ponto.formato}
            </Campo>

            {ponto.vagas != null && (
              <Campo titulo="VAGAS">
                {ponto.vagasOcupadas != null
                  ? `${ponto.vagasOcupadas} de ${ponto.vagas} ocupadas`
                  : `${ponto.vagas} vagas`}
              </Campo>
            )}

            <Campo titulo="REGRAS">
              {ponto.regras}
            </Campo>

            <Campo titulo="PREMIAÇÃO">
              {ponto.premiacao}
            </Campo>
          </>
        )}

        <Campo titulo="ENDEREÇO">
          {ponto.endereco}
        </Campo>

        {ehEstabelecimento && horarios.length > 0 && (
          <div className="meta-item">
            <span className="meta-label">
              HORÁRIO DE FUNCIONAMENTO
            </span>

            <div className="meta-valor">
              {horarios.map((horario, indice) => (
                <div key={`${indice}-${horario}`}>
                  {horario}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        className="btn-ver-rota"
        onClick={() => aoTracarRota(ponto)}
        disabled={calculandoRota}
      >
        {calculandoRota
          ? 'CALCULANDO ROTA...'
          : 'VER ROTA ATÉ AQUI'}
      </button>

      {!ehLojista && (
        <div className="detalhe-acoes-secundarias">
          <button
            type="button"
            className="btn-favoritar-card"
            onClick={handleAlternarFavorito}
          >
            {ehFavorito ? 'Favoritado ★' : 'Favoritar'}
          </button>

          {ehEstabelecimento && (
            <button
              type="button"
              className="btn-avaliar-card"
              onClick={() => aoAvaliar(ponto)}
            >
              Avaliar
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
