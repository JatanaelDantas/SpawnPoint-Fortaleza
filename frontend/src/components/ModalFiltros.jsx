
import { useState } from 'react';

const CATEGORIAS = [
  ['TODOS', 'TODOS', ''],
  ['TCG', 'TCG', 'dot-orange'],
  ['BOARDGAMES', 'BOARDGAMES', 'dot-green'],
  ['GAMES', 'GAMES', 'dot-blue'],
  ['ARCADE', 'ARCADE', 'dot-red'],
  ['EVENTOS', 'EVENTOS', 'dot-yellow'],
  ['FOOD', 'COMIDA', 'dot-purple'],
  ['ESTABELECIMENTOS', 'ESTABELECIMENTOS', 'dot-blue'],
  ['LOJAS', 'LOJAS', 'dot-orange'],
  ['RESTAURANTES', 'RESTAURANTES', 'dot-purple'],
  ['LANCHONETES', 'LANCHONETES', 'dot-purple'],
  ['CAFETERIAS', 'CAFETERIAS', 'dot-purple'],
  ['BARES TEMÁTICOS', 'BARES TEMÁTICOS', 'dot-purple'],
  ['OUTROS', 'OUTROS', 'dot-orange']
];

const BAIRROS = [
  'Benfica',
  'Aldeota',
  'Meireles',
  'Centro',
  'Cocó',
  'Parangaba',
  'Bela Vista'
];

export default function ModalFiltros({
  categoriaAtual = 'TODOS',
  bairroAtual = '',
  aoAplicarFiltros,
  aoDigitar,
  fecharModal
}) {
  const [categoria, setCategoria] = useState(categoriaAtual);
  const [bairro, setBairro] = useState(bairroAtual);

  const toggleBairro = (nomeBairro) => {
    setBairro((anterior) =>
      anterior === nomeBairro ? '' : nomeBairro
    );
  };

  const handleAplicar = () => {
    if (typeof aoAplicarFiltros === 'function') {
      aoAplicarFiltros({ categoria, bairro });
    } else if (typeof aoDigitar === 'function') {
      aoDigitar(
        bairro || (categoria === 'TODOS' ? '' : categoria)
      );
    }

    fecharModal();
  };

  return (
    <div className="filtros-dropdown-radar">
      <div className="filtros-header">
        <h3>FILTROS DO RADAR</h3>
        <button
          type="button"
          className="btn-fechar"
          onClick={fecharModal}
        >
          ✕
        </button>
      </div>

      <div className="filtros-section">
        <span className="section-title">CATEGORIA</span>
        <div className="tags-grid">
          {CATEGORIAS.map(([nome, valor, cor]) => (
            <button
              type="button"
              key={valor}
              className={categoria === valor ? 'tag active' : 'tag'}
              onClick={() => setCategoria(valor)}
            >
              {cor && <span className={`dot ${cor}`} />}
              {nome}
            </button>
          ))}
        </div>
      </div>

      <div className="filtros-section">
        <span className="section-title">BAIRRO</span>
        <div className="tags-grid">
          {BAIRROS.map((item) => (
            <button
              type="button"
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
        <button
          type="button"
          className="btn-aplicar"
          onClick={handleAplicar}
        >
          ✓ APLICAR
        </button>
      </div>
    </div>
  );
}
