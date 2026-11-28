
import { useState } from 'react';

const CATEGORIAS = [
  ['TODOS', ''],
  ['TCG', 'dot-orange'],
  ['BOARDGAMES', 'dot-green'],
  ['GAMES', 'dot-blue'],
  ['ARCADE', 'dot-red'],
  ['EVENTOS', 'dot-yellow'],
  ['FOOD', 'dot-purple'],
  ['LOJAS', 'dot-orange'],
  ['RESTAURANTES', 'dot-purple'],
  ['LANCHONETES', 'dot-purple'],
  ['CAFETERIAS', 'dot-purple'],
  ['BARES TEMÁTICOS', 'dot-purple'],
  ['OUTROS', 'dot-orange']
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

export default function ModalFiltros({ aoDigitar, fecharModal }) {
  const [ativo, setAtivo] = useState('TODOS');

  const handleAplicar = () => {
    aoDigitar(ativo === 'TODOS' ? '' : ativo);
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
          {CATEGORIAS.map(([nome, cor]) => (
            <button
              key={nome}
              className={ativo === nome ? 'tag active' : 'tag'}
              onClick={() => setAtivo(nome)}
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
          {BAIRROS.map((bairro) => (
            <button
              key={bairro}
              className={ativo === bairro ? 'tag active' : 'tag'}
              onClick={() => setAtivo(bairro)}
            >
              {bairro.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="filtros-footer">
        <button className="btn-aplicar" onClick={handleAplicar}>
          ✓ APLICAR
        </button>
      </div>
    </div>
  );
}
