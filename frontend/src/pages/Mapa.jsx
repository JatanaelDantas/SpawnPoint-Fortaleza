
import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './Mapa.css';

import { createSpawnPin } from '../components/SpawnPin';
import PainelPesquisa from '../components/PainelPesquisa';
import BarraNavegacao from '../components/BarraNavegacao';
import Toast from '../components/Toast';
import CardDetalhesPonto from '../components/CardDetalhesPonto';
import ResumoRota from '../components/ResumoRota';
import ModalAvaliacao from '../components/ModalAvaliacao';
import {
  MapClickHandler,
  MapController,
  iconeUsuario
} from '../components/ControlesMapa';
import {
  carregarPontosDoMapa,
  calcularRotaOSRM
} from '../services/mapaService';
import { useAuth } from '../context/AuthContext';

const FILTROS = {
  BOARDGAMES: ['BOARD', 'BOARDGAMES'],
  GAMES: ['LAN', 'GAMES', 'ARCADE'],
  FOOD: ['RESTAURANTE', 'LANCHONETE', 'CAFETERIA', 'BAR_TEMATICO'],
  COMIDA: ['RESTAURANTE', 'LANCHONETE', 'CAFETERIA', 'BAR_TEMATICO'],
  LOJAS: ['LOJA'],
  RESTAURANTES: ['RESTAURANTE'],
  LANCHONETES: ['LANCHONETE'],
  CAFETERIAS: ['CAFETERIA'],
  'BARES TEMATICOS': ['BAR_TEMATICO']
};

const normalizar = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/_/g, ' ')
    .toUpperCase()
    .trim();

function obterLocalizacao(opcoes) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, opcoes);
  });
}

function mensagemErroLocalizacao(erro) {
  if (erro?.code === 1) {
    return 'O acesso à localização foi negado. Confira a permissão deste site no navegador e a localização do sistema.';
  }

  if (erro?.code === 2) {
    return 'Sua localização está indisponível. Verifique se a localização do dispositivo está ativada e tente novamente.';
  }

  if (erro?.code === 3) {
    return 'Não foi possível obter sua localização a tempo. Verifique a localização do dispositivo e tente novamente.';
  }

  return 'Não foi possível obter sua localização. Tente novamente.';
}

function agruparPontos(pontos) {
  const grupos = [];

  const normalizarEndereco = (valor) =>
    String(valor ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/\b(RUA|R\.|AVENIDA|AV\.)\b/g, '')
      .replace(/[^A-Z0-9]/g, '');

  pontos.forEach((ponto) => {
    const latitude = Number(ponto.lat);
    const longitude = Number(ponto.lng);
    const endereco = normalizarEndereco(ponto.endereco);

    let grupo = grupos.find((atual) => {
      const mesmaCoordenada =
        Math.abs(atual.lat - latitude) < 0.00001 &&
        Math.abs(atual.lng - longitude) < 0.00001;

      const mesmoEndereco =
        endereco.length > 8 &&
        atual.endereco === endereco;

      return mesmaCoordenada || mesmoEndereco;
    });

    if (!grupo) {
      grupo = {
        chave: ponto.uid,
        lat: latitude,
        lng: longitude,
        endereco,
        itens: []
      };

      grupos.push(grupo);
    }

    grupo.itens.push(ponto);
  });

  return grupos.map((grupo) => {
    const prioridade = {
      ESTABELECIMENTO: 0,
      LOCAL: 1,
      EVENTO: 2
    };

    const itens = [...grupo.itens].sort(
      (a, b) =>
        (prioridade[a.tipoItem] ?? 3) -
        (prioridade[b.tipoItem] ?? 3)
    );

    const principal = itens[0];

    return {
      ...grupo,
      lat: Number(principal.lat),
      lng: Number(principal.lng),
      itens,
      principal
    };
  });
}

export default function Mapa() {
  const { user, isAuthenticated, logout, requireAuth } = useAuth();

  const ehLojista = isAuthenticated && user?.tipo === 'COMPANY';

  const [textoPesquisa, setTextoPesquisa] = useState('');
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('TODOS');
  const [bairroSelecionado, setBairroSelecionado] = useState('');
  const [pontosMapa, setPontosMapa] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [toast, setToast] = useState({ msg: '', type: '' });

  const [pontoSelecionado, setPontoSelecionado] = useState(null);
  const [centroMapa, setCentroMapa] = useState(null);
  const [estabelecimentoAvaliacao, setEstabelecimentoAvaliacao] = useState(null);
  const [versaoAvaliacoes, setVersaoAvaliacoes] = useState(0);

  const [posicaoUsuario, setPosicaoUsuario] = useState(null);
  const [rotaCoordenadas, setRotaCoordenadas] = useState([]);
  const [infoRota, setInfoRota] = useState(null);
  const [calculandoRota, setCalculandoRota] = useState(false);
  const calculandoRotaRef = useRef(false);

  useEffect(() => {
    let ativo = true;

    carregarPontosDoMapa()
      .then((dados) => {
        if (!ativo) return;

        setPontosMapa(
          (Array.isArray(dados) ? dados : []).filter((local) =>
            local.lat != null &&
            local.lng != null &&
            Number.isFinite(Number(local.lat)) &&
            Number.isFinite(Number(local.lng)) &&
            local.ativo !== false
          )
        );
      })
      .catch((erro) => {
        if (ativo) {
          setToast({
            msg: erro.message || 'Não foi possível carregar os pontos.',
            type: 'error'
          });
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const handleFavoritar = (local) => {
    if (ehLojista) return;

    requireAuth(() => {
      console.log(`Ponto ${local.nome} adicionado aos favoritos!`);
      setToast({
        msg: `${local.nome} adicionado aos favoritos!`,
        type: 'success'
      });
    });
  };

  const handleAvaliar = (local) => {
    if (
      ehLojista ||
      (isAuthenticated && user?.tipo !== 'USER') ||
      local?.tipoItem !== 'ESTABELECIMENTO' ||
      !local?.id
    ) {
      return;
    }

    requireAuth(() => {
      setEstabelecimentoAvaliacao(local);
    });
  };

  const handleAvaliacaoSalva = () => {
    setEstabelecimentoAvaliacao(null);
    setVersaoAvaliacoes((anterior) => anterior + 1);
    setToast({
      msg: 'Avaliação salva com sucesso!',
      type: 'success'
    });
  };

  const limparRota = () => {
    setRotaCoordenadas([]);
    setInfoRota(null);
  };

  const handleTracarRota = (destino) => {
    if (calculandoRotaRef.current) return;

    requireAuth(async () => {
      if (calculandoRotaRef.current) return;

      if (!window.isSecureContext) {
        setToast({
          msg: 'A localização exige uma conexão segura ou localhost.',
          type: 'error'
        });
        return;
      }

      if (!navigator.geolocation) {
        setToast({
          msg: 'Seu navegador não oferece suporte à localização.',
          type: 'error'
        });
        return;
      }

      if (
        !Number.isFinite(Number(destino?.lat)) ||
        !Number.isFinite(Number(destino?.lng))
      ) {
        setToast({
          msg: 'Este local não possui uma posição válida no mapa.',
          type: 'error'
        });
        return;
      }

      calculandoRotaRef.current = true;
      setCalculandoRota(true);
      setToast({ msg: '', type: '' });

      try {
        let posicao;

        try {
          posicao = await obterLocalizacao({
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 60000
          });
        } catch (primeiroErro) {
          if (primeiroErro?.code === 1) throw primeiroErro;

          try {
            posicao = await obterLocalizacao({
              enableHighAccuracy: true,
              timeout: 25000,
              maximumAge: 120000
            });
          } catch (segundoErro) {
            throw segundoErro;
          }
        }

        const origem = [
          posicao.coords.latitude,
          posicao.coords.longitude
        ];

        setPosicaoUsuario(origem);

        try {
          const { coordenadas, resumo } = await calcularRotaOSRM(
            origem,
            destino
          );

          if (!Array.isArray(coordenadas) || coordenadas.length < 2) {
            throw new Error('O serviço de rotas não retornou um trajeto válido.');
          }

          setRotaCoordenadas(coordenadas);
          setInfoRota({
            ...resumo,
            destinoUid: destino.uid
          });
        } catch (erroRota) {
          setToast({
            msg: erroRota?.message || 'Não foi possível calcular a rota agora.',
            type: 'error'
          });
        }
      } catch (erroLocalizacao) {
        setToast({
          msg: mensagemErroLocalizacao(erroLocalizacao),
          type: 'error'
        });
      } finally {
        calculandoRotaRef.current = false;
        setCalculandoRota(false);
      }
    });
  };

  const locaisFiltrados = useMemo(() => {
    const termo = normalizar(textoPesquisa);
    const categoria = normalizar(categoriaSelecionada);
    const bairro = normalizar(bairroSelecionado);

    return pontosMapa.filter((local) => {
      const categoriaLocal = normalizar(local.categoria);
      const tipoItem = normalizar(local.tipoItem);

      const bateTexto =
        !termo ||
        [
          local.nome,
          local.categoria,
          local.categoriaDetalhe,
          local.endereco,
          local.bairro,
          local.descricao,
          local.empresaNome
        ].some((campo) => normalizar(campo).includes(termo));

      let bateCategoria = categoria === 'TODOS';

      if (!bateCategoria) {
        if (categoria === 'EVENTOS') {
          bateCategoria = tipoItem === 'EVENTO';
        } else if (categoria === 'ESTABELECIMENTOS') {
          bateCategoria = tipoItem === 'ESTABELECIMENTO';
        } else {
          const categoriasAceitas = FILTROS[categoria];

          bateCategoria = categoriasAceitas
            ? categoriasAceitas.includes(
                categoriaLocal.replace(/ /g, '_')
              )
            : categoriaLocal === categoria;
        }
      }

      const bateBairro =
        !bairro ||
        normalizar(local.bairro).includes(bairro) ||
        normalizar(local.endereco).includes(bairro);

      return bateTexto && bateCategoria && bateBairro;
    });
  }, [
    pontosMapa,
    textoPesquisa,
    categoriaSelecionada,
    bairroSelecionado
  ]);

  const gruposMapa = useMemo(
    () => agruparPontos(locaisFiltrados),
    [locaisFiltrados]
  );

  const grupoSelecionado = useMemo(() => {
    if (!pontoSelecionado) return null;

    return gruposMapa.find((grupo) =>
      grupo.itens.some(
        (item) => item.uid === pontoSelecionado.uid
      )
    ) || null;
  }, [gruposMapa, pontoSelecionado]);

  useEffect(() => {
    if (
      pontoSelecionado &&
      !locaisFiltrados.some(
        (local) => local.uid === pontoSelecionado.uid
      )
    ) {
      setPontoSelecionado(null);
    }

    if (
      infoRota?.destinoUid &&
      !locaisFiltrados.some(
        (local) => local.uid === infoRota.destinoUid
      )
    ) {
      limparRota();
    }
  }, [locaisFiltrados, pontoSelecionado, infoRota]);

  const selecionarPonto = (ponto) => {
    if (pontoSelecionado?.uid !== ponto.uid) {
      limparRota();
    }

    setPontoSelecionado(ponto);
    setCentroMapa([
      Number(ponto.lat),
      Number(ponto.lng)
    ]);
  };

  return (
    <div className="mapa-wrapper">
      <Toast
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast({ msg: '', type: '' })}
      />

      {ehLojista ? (
        <Link
          to="/lojista/visao-geral"
          className="btn-outline-orange"
          style={popupStyles.voltar}
        >
          ← Voltar ao painel
        </Link>
      ) : (
        <BarraNavegacao
          logado={isAuthenticated}
          handleLogout={logout}
        />
      )}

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
        <div className="hud-status-banner">
          Carregando pontos...
        </div>
      )}

      <CardDetalhesPonto
        ponto={pontoSelecionado}
        pontosAgrupados={grupoSelecionado?.itens || []}
        calculandoRota={calculandoRota}
        aoFechar={() => setPontoSelecionado(null)}
        aoSelecionarPonto={selecionarPonto}
        aoTracarRota={handleTracarRota}
        aoFavoritar={handleFavoritar}
        aoAvaliar={handleAvaliar}
        versaoAvaliacoes={versaoAvaliacoes}
      />

      {estabelecimentoAvaliacao && (
        <ModalAvaliacao
          estabelecimento={estabelecimentoAvaliacao}
          aoFechar={() => setEstabelecimentoAvaliacao(null)}
          aoSalvar={handleAvaliacaoSalva}
        />
      )}

      <ResumoRota
        infoRota={infoRota}
        aoLimpar={limparRota}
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

        <MapClickHandler
          aoClicarFora={() => setPontoSelecionado(null)}
        />

        <MapController
          centro={centroMapa}
          rotaCoordenadas={rotaCoordenadas}
        />

        {posicaoUsuario && (
          <Marker
            position={posicaoUsuario}
            icon={iconeUsuario}
          />
        )}

        {rotaCoordenadas.length > 0 && (
          <Polyline
            positions={rotaCoordenadas}
            pathOptions={{
              color: '#ff6b00',
              weight: 5,
              opacity: 0.9
            }}
          />
        )}

        {gruposMapa.map((grupo) => (
          <Marker
            key={grupo.chave}
            position={[grupo.lat, grupo.lng]}
            icon={createSpawnPin(
              grupo.principal.cor,
              grupo.principal.icone
            )}
            eventHandlers={{
              click: (e) => {
                L.DomEvent.stopPropagation(e);

                const atual = grupo.itens.find(
                  (item) => item.uid === pontoSelecionado?.uid
                );

                selecionarPonto(atual || grupo.principal);
              }
            }}
          />
        ))}
      </MapContainer>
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
  }
};
