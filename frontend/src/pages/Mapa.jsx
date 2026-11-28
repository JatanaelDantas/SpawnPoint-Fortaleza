
import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import './Mapa.css';
import { createSpawnPin, PIN_ICONS } from '../components/SpawnPin';
import PainelPesquisa from '../components/PainelPesquisa';
import BarraNavegacao from '../components/BarraNavegacao';
import { useAuth } from '../context/AuthContext';
import { buscarEstabelecimentosPublicos } from '../services/estabelecimentos';

const CATEGORIAS = {
  TCG: ['#ff6b00', PIN_ICONS.STORE],
  BOARD: ['#00cc66', PIN_ICONS.STORE],
  LAN: ['#0099ff', PIN_ICONS.GAMES],
  LOJA: ['#ff6b00', PIN_ICONS.STORE],
  RESTAURANTE: ['#aa3bff', PIN_ICONS.FOOD],
  LANCHONETE: ['#aa3bff', PIN_ICONS.FOOD],
  CAFETERIA: ['#aa3bff', PIN_ICONS.FOOD],
  BAR_TEMATICO: ['#aa3bff', PIN_ICONS.FOOD],
  OUTROS: ['#ff6b00', PIN_ICONS.STORE]
};

const FILTROS = {
  BOARDGAMES: ['BOARD'],
  GAMES: ['LAN'],
  FOOD: ['RESTAURANTE', 'LANCHONETE', 'CAFETERIA', 'BAR_TEMATICO'],
  LOJAS: ['LOJA'],
  RESTAURANTES: ['RESTAURANTE'],
  LANCHONETES: ['LANCHONETE'],
  CAFETERIAS: ['CAFETERIA'],
  'BARES TEMATICOS': ['BAR_TEMATICO']
};

const normalizar = (valor) => String(valor ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/_/g, ' ')
  .toUpperCase()
  .trim();

export default function Mapa() {
  const [textoPesquisa, setTextoPesquisa] = useState('');
  const [locais, setLocais] = useState([]);
  const [erro, setErro] = useState('');
  const { user, isAuthenticated, logout, requireAuth } = useAuth();
  const ehLojista = isAuthenticated && user?.tipo === 'COMPANY';

  useEffect(() => {
    let ativo = true;

    buscarEstabelecimentosPublicos()
      .then((dados) => {
        if (!ativo) return;

        setLocais(dados.filter((local) =>
          local.ativo !== false &&
          local.lat != null &&
          local.lng != null &&
          Number.isFinite(Number(local.lat)) &&
          Number.isFinite(Number(local.lng))
        ));
      })
      .catch(() => {
        if (ativo) setErro('Não foi possível carregar os estabelecimentos.');
      });

    return () => {
      ativo = false;
    };
  }, []);

  const handleFavoritar = (local) => {
    requireAuth(() => {
      console.log(`Ponto ${local.nome} adicionado aos favoritos!`);
    });
  };

  const handleAvaliar = (local) => {
    requireAuth(() => {
      console.log(`Abrindo formulário de avaliação para ${local.nome}`);
    });
  };

  const locaisFiltrados = locais.filter((local) => {
    const termo = normalizar(textoPesquisa);
    if (!termo) return true;

    if (FILTROS[termo]) {
      return FILTROS[termo].includes(local.categoria);
    }

    return [
      local.nome,
      local.categoria,
      local.categoriaDetalhe,
      local.endereco,
      local.bairro,
      local.descricao
    ].some((campo) => normalizar(campo).includes(termo));
  });

  return (
    <div className="mapa-wrapper">
      {ehLojista ? (
        <Link
          to="/lojista/visao-geral"
          className="btn-outline-orange"
          style={popupStyles.voltar}
        >
          ← Voltar ao painel
        </Link>
      ) : (
        <BarraNavegacao logado={isAuthenticated} handleLogout={logout} />
      )}

      <PainelPesquisa
        texto={textoPesquisa}
        aoDigitar={setTextoPesquisa}
      />

      <MapContainer
        center={[-3.7327, -38.5270]}
        zoom={13}
        className="map-container custom-map-filter"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {locaisFiltrados.map((local) => {
          const [cor, icone] = CATEGORIAS[local.categoria] || CATEGORIAS.OUTROS;

          return (
            <Marker
              key={local.id}
              position={[Number(local.lat), Number(local.lng)]}
              icon={createSpawnPin(cor, icone)}
            >
              <Popup className="custom-popup">
                <div className="popup-content">
                  <b>{local.nome}</b><br />
                  <span>{local.endereco}</span><br />
                  <i>{local.descricao}</i>

                  {local.categoriaDetalhe && (
                    <p>{local.categoriaDetalhe}</p>
                  )}

                  {local.horario && (
                    <p style={{ fontSize: '12px' }}>
                      <strong>Horários:</strong> {local.horario}
                    </p>
                  )}

                  {!ehLojista && (
                    <div style={popupStyles.actions}>
                      <button
                        onClick={() => handleFavoritar(local)}
                        style={popupStyles.btnFavoritar}
                      >
                        ❤️ Favoritar
                      </button>
                      <button
                        onClick={() => handleAvaliar(local)}
                        style={popupStyles.btnAvaliar}
                      >
                        ⭐ Avaliar
                      </button>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {erro && <div style={popupStyles.erro}>{erro}</div>}
    </div>
  );
}

const popupStyles = {
  voltar: {
    position: 'absolute',
    top: '20px',
    right: '40px',
    zIndex: 1100,
    backgroundColor: '#121212',
    textDecoration: 'none'
  },
  actions: {
    display: 'flex',
    gap: '0.5rem',
    marginTop: '0.8rem'
  },
  btnFavoritar: {
    backgroundColor: '#6C5CE7',
    color: '#FFF',
    border: 'none',
    borderRadius: '4px',
    padding: '0.4rem 0.6rem',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: 'bold'
  },
  btnAvaliar: {
    backgroundColor: '#2D3436',
    color: '#FFF',
    border: 'none',
    borderRadius: '4px',
    padding: '0.4rem 0.6rem',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: 'bold'
  },
  erro: {
    position: 'absolute',
    bottom: 25,
    right: 25,
    zIndex: 1100,
    padding: '12px',
    background: '#121212',
    color: '#ff6b00',
    borderRadius: '8px'
  }
};
