export default function ResumoRota({ infoRota, aoLimpar }) {
  if (!infoRota) return null;

  return (
    <div className="rota-resumo-card" onClick={(e) => e.stopPropagation()}>
      <div>
        <span className="city-tag">ROTA PARA {infoRota.destinoNome.toUpperCase()}</span>
        <p className="rota-dados">
          <strong>{infoRota.distanciaKm} km</strong> • Carro: ~{infoRota.tempoCarroMin} min • A pé: ~{infoRota.tempoPeMin} min
        </p>
      </div>
      <button className="btn-limpar-rota" onClick={aoLimpar}>
        Limpar rota
      </button>
    </div>
  );
}