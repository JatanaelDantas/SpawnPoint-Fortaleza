import React, { useEffect, useState } from 'react';

const STORAGE_KEY_FAVS = 'spawnpoint_perfil_favoritos';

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
    (ponto.tipoItem === 'EVENTO' ? 'Evento' : 'Ponto Geek');

  return {
    id: montarChavePonto(ponto),
    nome: ponto.nome || 'Local sem nome',
    nicho,
    tipoItem: ponto.tipoItem || 'ESTABELECIMENTO',
    endereco: ponto.endereco || ''
  };
}

function lerFavoritosStorage() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_FAVS) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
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
  aoAvaliar
}) {
  const [ehFavorito, setEhFavorito] = useState(false);

  useEffect(() => {
    if (!ponto) {
      setEhFavorito(false);
      return;
    }

    const chaveAtual = montarChavePonto(ponto);
    const lista = lerFavoritosStorage();
    const existe = lista.some((item) => {
      if (typeof item === 'string') {
        return item === ponto.nome;
      }
      return (
        String(item?.id ?? '') === chaveAtual ||
        (item?.nome && item.nome === ponto.nome)
      );
    });

    setEhFavorito(existe);
  }, [ponto]);

  if (!ponto) return null;

  const ehEvento = ponto.tipoItem === 'EVENTO';
  const ehEstabelecimento = ponto.tipoItem === 'ESTABELECIMENTO';
  const horarios = ehEstabelecimento ? obterHorarios(ponto) : [];

  function handleAlternarFavorito() {
    const chaveAtual = montarChavePonto(ponto);
    const lista = lerFavoritosStorage();

    const jaExiste = lista.some((item) => {
      if (typeof item === 'string') {
        return item === ponto.nome;
      }
      return (
        String(item?.id ?? '') === chaveAtual ||
        (item?.nome && item.nome === ponto.nome)
      );
    });

    const novaLista = jaExiste
      ? lista.filter((item) => {
          if (typeof item === 'string') return item !== ponto.nome;
          return (
            String(item?.id ?? '') !== chaveAtual &&
            item?.nome !== ponto.nome
          );
        })
      : [...lista, normalizarFavorito(ponto)];

    localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(novaLista));
    setEhFavorito(!jaExiste);

    if (typeof aoFavoritar === 'function') {
      aoFavoritar(ponto, !jaExiste);
    }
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

      <div className="detalhe-acoes-secundarias">
        <button
          type="button"
          className="btn-favoritar-card"
          onClick={handleAlternarFavorito}
        >
          {ehFavorito ? 'Favoritado ★' : 'Favoritar'}
        </button>

        <button
          type="button"
          className="btn-avaliar-card"
          onClick={() => aoAvaliar(ponto)}
        >
          Avaliar
        </button>
      </div>
    </aside>
  );
}