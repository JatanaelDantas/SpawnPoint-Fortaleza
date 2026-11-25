import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './Mapa.css';

import { createSpawnPin } from '../components/SpawnPin';
import PainelPesquisa from '../components/PainelPesquisa';
import BarraNavegacao from '../components/BarraNavegacao';
import Toast from '../components/Toast';
import CardDetalhesPonto from '../components/CardDetalhesPonto';
import ResumoRota from '../components/ResumoRota';
import { MapClickHandler, MapController, iconeUsuario } from '../components/ControlesMapa';
import { carregarPontosDoMapa, calcularRotaOSRM } from '../services/mapaService';
import { useAuth } from '../context/AuthContext';

export default function Mapa() {
  const { isAuthenticated, logout, requireAuth } = useAuth();
  const [textoPesquisa, setTextoPesquisa] = useState('');
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('TODOS');
  const [bairroSelecionado, setBairroSelecionado] = useState('');
  const [pontosMapa, setPontosMapa] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [toast, setToast] = useState({ msg: '', type: '' });

  const [pontoSelecionado, setPontoSelecionado] = useState(null);
  const [centroMapa, setCentroMapa] = useState(null);

  const [posicaoUsuario, setPosicaoUsuario] = useState(null);
  const [rotaCoordenadas, setRotaCoordenadas] = useState([]);
  const [infoRota, setInfoRota] = useState(null);
  const [calculandoRota, setCalculandoRota] = useState(false);

  useEffect(() => {
    carregarPontosDoMapa()
      .then(setPontosMapa)
      .catch((err) => setToast({ msg: err.message || 'Erro ao carregar pontos.', type: 'error' }))
      .finally(() => setCarregando(false));
  }, []);

  const handleFavoritar = (local) => {
    requireAuth(() => {
      console.log(`Ponto ${local.nome} adicionado aos favoritos!`);
      setToast({ msg: `${local.nome} adicionado aos favoritos!`, type: 'success' });
    });
  };

  const handleAvaliar = (local) => {
    requireAuth(() => {
      console.log(`Abrindo formulário de avaliação para ${local.nome}`);
      setToast({ msg: `Avaliação de ${local.nome} em desenvolvimento.`, type: 'success' });
    });
  };

  const limparRota = () => {
    setRotaCoordenadas([]);
    setInfoRota(null);
  };

  const handleTracarRota = (destino) => {
    requireAuth(() => {
      if (!navigator.geolocation) {
        setToast({ msg: 'Seu navegador não suporta geolocalização.', type: 'error' });
        return;
      }

      setCalculandoRota(true);

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const origem = [pos.coords.latitude, pos.coords.longitude];
          setPosicaoUsuario(origem);

          try {
            const { coordenadas, resumo } = await calcularRotaOSRM(origem, destino);
            setRotaCoordenadas(coordenadas);
            setInfoRota({ ...resumo, destinoUid: destino.uid });
          } catch {
            setToast({ msg: 'Não foi possível calcular a rota agora.', type: 'error' });
          } finally {
            setCalculandoRota(false);
          }
        },
        () => {
          setCalculandoRota(false);
          setToast({ msg: 'Permita o acesso à localização para traçar a rota.', type: 'error' });
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  };

  const locaisFiltrados = useMemo(() => {
  const termo = textoPesquisa.trim().toLowerCase();
  const bairroTermo = bairroSelecionado.trim().toLowerCase();

  return pontosMapa.filter((local) => {
    const bateTexto =
      !termo ||
      local.nome.toLowerCase().includes(termo) ||
      local.categoria.toLowerCase().includes(termo) ||
      local.endereco.toLowerCase().includes(termo) ||
      local.empresaNome.toLowerCase().includes(termo);

    const bateCategoria =
      categoriaSelecionada === 'TODOS' ||
      local.categoria.toUpperCase() === categoriaSelecionada ||
      (categoriaSelecionada === 'EVENTOS' && local.tipoItem === 'EVENTO') ||
      (categoriaSelecionada === 'ESTABELECIMENTOS' && local.tipoItem !== 'EVENTO');
      
    const bateBairro =
      !bairroTermo ||
      local.endereco.toLowerCase().includes(bairroTermo);

    return bateTexto && bateCategoria && bateBairro;
  });
}, [pontosMapa, textoPesquisa, categoriaSelecionada, bairroSelecionado]);

  useEffect(() => {
    if (pontoSelecionado && !locaisFiltrados.some((local) => local.uid === pontoSelecionado.uid)) {
      setPontoSelecionado(null);
    }

    if (infoRota?.destinoUid && !locaisFiltrados.some((local) => local.uid === infoRota.destinoUid)) {
      limparRota();
    }
  }, [locaisFiltrados, pontoSelecionado, infoRota]);

  return (
    <div className="mapa-wrapper">
      <Toast message={toast.msg} type={toast.type} onClose={() => setToast({ msg: '' })} />
      <BarraNavegacao logado={isAuthenticated} handleLogout={logout} />
      <PainelPesquisa
        texto={textoPesquisa}
        aoDigitar={setTextoPesquisa}
        categoriaSelecionada={categoriaSelecionada}
        bairroSelecionado={bairroSelecionado}
        aoAplicarFiltros={({ categoria, bairro }) => {
        setCategoriaSelecionada(categoria);
        setBairroSelecionado(bairro);
    }}
  />

      {carregando && (
        <div className="hud-status-banner">Sincronizando pontos com o servidor...</div>
      )}

      <CardDetalhesPonto
        ponto={pontoSelecionado}
        calculandoRota={calculandoRota}
        aoFechar={() => setPontoSelecionado(null)}
        aoTracarRota={handleTracarRota}
        aoFavoritar={handleFavoritar}
        aoAvaliar={handleAvaliar}
      />

      <ResumoRota infoRota={infoRota} aoLimpar={limparRota} />

      <MapContainer
        center={[-3.7327, -38.5270]}
        zoom={13}
        className="map-container custom-map-filter"
        zoomControl={false}
      >
        <TileLayer
          attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler aoClicarFora={() => setPontoSelecionado(null)} />
        <MapController centro={centroMapa} rotaCoordenadas={rotaCoordenadas} />

        {posicaoUsuario && <Marker position={posicaoUsuario} icon={iconeUsuario} />}

        {rotaCoordenadas.length > 0 && (
          <Polyline
            positions={rotaCoordenadas}
            pathOptions={{ color: '#ff6b00', weight: 5, opacity: 0.9 }}
          />
        )}

        {locaisFiltrados.map((local) => (
          <Marker
            key={local.uid}
            position={[local.lat, local.lng]}
            icon={createSpawnPin(local.cor, local.icone)}
            eventHandlers={{
              click: (e) => {
                L.DomEvent.stopPropagation(e);
                if (pontoSelecionado?.uid !== local.uid) {
                  limparRota();
                }
                setPontoSelecionado(local);
                setCentroMapa([local.lat, local.lng]);
              }
            }}
          />
        ))}
      </MapContainer>
    </div>
  );
}