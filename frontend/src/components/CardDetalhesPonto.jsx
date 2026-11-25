export default function CardDetalhesPonto({
  ponto,
  calculandoRota,
  aoFechar,
  aoTracarRota,
  aoFavoritar,
  aoAvaliar
}) {
  if (!ponto) return null;

  const formatarData = (isoString) => {
    if (!isoString) return null;
    const data = new Date(isoString);
    if (Number.isNaN(data.getTime())) return isoString;
    return data.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <aside className="detalhe-card">
      <div className="detalhe-card-header">
        <span className={`detalhe-badge ${ponto.tipoItem === 'EVENTO' ? 'badge-evento' : 'badge-local'}`}>
          {ponto.tipoItem}
        </span>
        <button className="btn-fechar" onClick={aoFechar}>✕</button>
      </div>

      <h3 className="detalhe-titulo">{ponto.nome}</h3>
      <p className="detalhe-descricao">{ponto.descricao}</p>

      <div className="detalhe-meta">
        <div className="meta-item">
          <span className="meta-label">RESPONSÁVEL</span>
          <span className="meta-valor">{ponto.empresaNome}</span>
        </div>

        {ponto.dataHora && (
          <div className="meta-item">
            <span className="meta-label">DATA E HORÁRIO</span>
            <span className="meta-valor">{formatarData(ponto.dataHora)}</span>
          </div>
        )}

        <div className="meta-item">
          <span className="meta-label">ENDEREÇO</span>
          <span className="meta-valor">{ponto.endereco}</span>
        </div>
      </div>

      <button
        className="btn-ver-rota"
        onClick={() => aoTracarRota(ponto)}
        disabled={calculandoRota}
      >
        {calculandoRota ? 'CALCULANDO ROTA...' : 'VER ROTA ATÉ AQUI'}
      </button>

      <div className="detalhe-acoes-secundarias">
        <button
          type="button"
          className="btn-favoritar-card"
          onClick={() => aoFavoritar(ponto)}
        >
          Favoritar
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