function formatarDataHora(isoString) {
  if (!isoString) return 'Horário a confirmar';
  const data = new Date(isoString);
  if (Number.isNaN(data.getTime())) return isoString;
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function CardDetalhesPonto({
  ponto,
  calculandoRota,
  aoFechar,
  aoTracarRota
}) {
  if (!ponto) return null;

  return (
    <aside className="detalhe-card" onClick={(e) => e.stopPropagation()}>
      <div className="detalhe-card-header">
        <span
          className={`detalhe-badge ${
            ponto.tipoItem === 'EVENTO' ? 'badge-evento' : 'badge-local'
          }`}
        >
          {ponto.tipoItem}
        </span>
        <button className="btn-fechar" onClick={aoFechar} title="Fechar">
          ✕
        </button>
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
            <span className="meta-valor">{formatarDataHora(ponto.dataHora)}</span>
          </div>
        )}

        <div className="meta-item">
          <span className="meta-label">ENDEREÇO</span>
          <span className="meta-valor">{ponto.endereco}</span>
        </div>
      </div>

      <button
        className="btn-ver-rota"
        disabled={calculandoRota}
        onClick={() => aoTracarRota(ponto)}
      >
        {calculandoRota ? 'CALCULANDO ROTA...' : 'VER ROTA ATÉ AQUI'}
      </button>
    </aside>
  );
}