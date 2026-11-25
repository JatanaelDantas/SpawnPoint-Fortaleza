import { useState } from 'react';

export default function ModalFiltros({
  categoriaAtual = 'TODOS',
  bairroAtual = '',
  aoAplicarFiltros,
  fecharModal
}) {
  const [categoria, setCategoria] = useState(categoriaAtual);
  const [bairro, setBairro] = useState(bairroAtual);

  const toggleBairro = (nomeBairro) => {
    setBairro((anterior) => (anterior === nomeBairro ? '' : nomeBairro));
  };

  const handleAplicar = () => {
    aoAplicarFiltros({ categoria, bairro });
    fecharModal();
  };

  return (
    <div className="filtros-dropdown-radar">
      <div className="filtros-header">
        <h3>FILTROS DO RADAR</h3>
        <button className="btn-fechar" onClick={fecharModal}>✕</button>
      </div>

      <div className="filtros-section">
        <span className="section-title">CATEGORIA</span>
        <div className="tags-grid">
          <button
            className={categoria === 'TODOS' ? 'tag active' : 'tag'}
            onClick={() => setCategoria('TODOS')}
          >
            TODOS
          </button>
          <button
            className={categoria === 'TCG' ? 'tag active' : 'tag'}
            onClick={() => setCategoria('TCG')}
          >
            <span className="dot dot-orange"></span> TCG
          </button>
          <button
            className={categoria === 'BOARDGAMES' ? 'tag active' : 'tag'}
            onClick={() => setCategoria('BOARDGAMES')}
          >
            <span className="dot dot-green"></span> BOARDGAMES
          </button>
          <button
            className={categoria === 'GAMES' ? 'tag active' : 'tag'}
            onClick={() => setCategoria('GAMES')}
          >
            <span className="dot dot-blue"></span> GAMES
          </button>
          <button
            className={categoria === 'ARCADE' ? 'tag active' : 'tag'}
            onClick={() => setCategoria('ARCADE')}
          >
            <span className="dot dot-red"></span> ARCADE
          </button>
          <button
            className={categoria === 'EVENTOS' ? 'tag active' : 'tag'}
            onClick={() => setCategoria('EVENTOS')}
          >
            <span className="dot dot-yellow"></span> EVENTOS
          </button>
          <button
            className={categoria === 'COMIDA' ? 'tag active' : 'tag'}
            onClick={() => setCategoria('COMIDA')}
          >
            <span className="dot dot-purple"></span> FOOD
          </button>
          <button
            className={categoria === 'ESTABELECIMENTOS' ? 'tag active' : 'tag'}
            onClick={() => setCategoria('ESTABELECIMENTOS')}
          >
            <span className="dot dot-blue"></span> ESTABELECIMENTOS
          </button>
        </div>
      </div>

      <div className="filtros-section">
        <span className="section-title">BAIRRO</span>
        <div className="tags-grid">
          {['Benfica', 'Aldeota', 'Meireles', 'Centro', 'Cocó', 'Parangaba'].map((item) => (
            <button
              key={item}
              className={bairro === item ? 'tag active' : 'tag'}
              onClick={() => toggleBairro(item)}
            >
              {item.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="filtros-footer">
        <button className="btn-aplicar" onClick={handleAplicar}>
          APLICAR
        </button>
      </div>
    </div>
  );
}