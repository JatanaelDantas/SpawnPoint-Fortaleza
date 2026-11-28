
import { PIN_ICONS } from '../components/SpawnPin';
import { listarEventos } from './api';
import { buscarEstabelecimentosPublicos } from './estabelecimentos';

const GEO_CACHE_KEY = 'spawnpoint_geo_cache';

const CORES = {
  TCG: '#ff6b00',
  BOARD: '#00cc66',
  BOARDGAMES: '#00cc66',
  LAN: '#0099ff',
  GAMES: '#0099ff',
  ARCADE: '#ff0055',
  LOJA: '#ff6b00',
  RESTAURANTE: '#aa3bff',
  LANCHONETE: '#aa3bff',
  CAFETERIA: '#aa3bff',
  BAR_TEMATICO: '#aa3bff',
  FOOD: '#aa3bff',
  COMIDA: '#aa3bff',
  OUTROS: '#ff6b00'
};

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_')
    .toUpperCase()
    .trim();
}

function obterEstiloPorCategoria(categoriaRaw) {
  const categoria = normalizar(categoriaRaw);
  const cor = CORES[categoria] || '#ff6b00';

  const icone = ['LAN', 'GAMES', 'ARCADE'].includes(categoria)
    ? PIN_ICONS.GAMES
    : [
        'RESTAURANTE',
        'LANCHONETE',
        'CAFETERIA',
        'BAR_TEMATICO',
        'FOOD',
        'COMIDA'
      ].includes(categoria)
      ? PIN_ICONS.FOOD
      : PIN_ICONS.STORE;

  return { cor, icone };
}

function coordenadasValidas(lat, lng) {
  return (
    lat != null &&
    lng != null &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng)) &&
    Number(lat) >= -90 &&
    Number(lat) <= 90 &&
    Number(lng) >= -180 &&
    Number(lng) <= 180
  );
}

export async function geocodificarEndereco(endereco) {
  if (!endereco) return null;

  const chave = String(endereco).trim().toLowerCase();
  let cache = {};

  try {
    cache = JSON.parse(localStorage.getItem(GEO_CACHE_KEY) || '{}');
  } catch {
    cache = {};
  }

  if (cache[chave]) return cache[chave];

  try {
    const query = encodeURIComponent(
      `${endereco}, Fortaleza, CE, Brasil`
    );

    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${query}`
    );

    if (!res.ok) return null;

    const dados = await res.json();

    if (dados?.length > 0) {
      const coords = {
        lat: Number(dados[0].lat),
        lng: Number(dados[0].lon)
      };

      if (!coordenadasValidas(coords.lat, coords.lng)) {
        return null;
      }

      cache[chave] = coords;
      localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache));

      return coords;
    }
  } catch {
    return null;
  }

  return null;
}

async function obterCoordenadas(item, endereco) {
  const lat = item.lat ?? item.latitude;
  const lng = item.lng ?? item.longitude;

  if (coordenadasValidas(lat, lng)) {
    return {
      lat: Number(lat),
      lng: Number(lng)
    };
  }

  return geocodificarEndereco(endereco);
}

function enderecoEstabelecimento(item) {
  if (item.endereco) return item.endereco;

  return [
    item.rua,
    item.numero,
    item.bairro,
    item.cep
  ].filter(Boolean).join(', ');
}

async function prepararEstabelecimento(item) {
  if (item.ativo === false) return null;

  const endereco = enderecoEstabelecimento(item);
  const coords = await obterCoordenadas(item, endereco);

  if (!coords) return null;

  const categoria = normalizar(item.categoria || 'OUTROS');
  const { cor, icone } = obterEstiloPorCategoria(categoria);

  return {
    uid: `estabelecimento-${item.id}`,
    id: item.id,
    tipoItem: 'ESTABELECIMENTO',
    nome: item.nome || item.nomeFantasia || 'Estabelecimento',
    endereco,
    rua: item.rua || '',
    numero: item.numero || '',
    bairro: item.bairro || '',
    cep: item.cep || '',
    complemento: item.complemento || '',
    descricao: item.descricao || '',
    categoria,
    categoriaDetalhe: item.categoriaDetalhe || '',
    empresaNome: item.nomeFantasia || item.nome || '',
    horario: item.horario || '',
    horarios: Array.isArray(item.horarios) ? item.horarios : [],
    ativo: item.ativo,
    dataHora: null,
    lat: coords.lat,
    lng: coords.lng,
    cor,
    icone
  };
}

async function prepararEvento(item) {
  const endereco = item.endereco || item.local || '';
  const coords = await obterCoordenadas(item, endereco);

  if (!coords) return null;

  return {
    uid: `evento-${item.id}`,
    id: item.id,
    tipoItem: 'EVENTO',
    nome: item.titulo || item.jogo || 'Evento',
    endereco,
    bairro: item.bairro || '',
    descricao: item.descricao || '',
    categoria: 'EVENTOS',
    empresaNome: item.empresa?.nomeFantasia || item.empresaNome || '',
    dataHora: item.dataHora || null,
    formato: item.formato || '',
    vagas: item.vagas,
    vagasOcupadas: item.vagasOcupadas,
    regras: item.regras || '',
    premiacao: item.premiacao || '',
    lat: coords.lat,
    lng: coords.lng,
    cor: '#ff6b00',
    icone: PIN_ICONS.EVENT
  };
}

export async function carregarPontosDoMapa() {
  const resultados = await Promise.allSettled([
    buscarEstabelecimentosPublicos(),
    listarEventos()
  ]);

  const fontes = resultados.map((resultado, indice) => {
    if (resultado.status === 'rejected') {
      console.error(
        ['Estabelecimentos', 'Eventos'][indice],
        resultado.reason
      );

      return [];
    }

    return Array.isArray(resultado.value)
      ? resultado.value
      : [];
  });

  if (resultados.every((resultado) => resultado.status === 'rejected')) {
    throw new Error('Não foi possível carregar os pontos do servidor.');
  }

  const [estabelecimentos, eventos] = fontes;

  const [pontosEstabelecimentos, pontosEventos] =
    await Promise.all([
      Promise.all(estabelecimentos.map(prepararEstabelecimento)),
      Promise.all(eventos.map(prepararEvento))
    ]);

  return [
    ...pontosEstabelecimentos,
    ...pontosEventos
  ].filter(Boolean);
}

export async function calcularRotaOSRM(origem, destino) {
  const [userLat, userLng] = origem;

  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${userLng},${userLat};${destino.lng},${destino.lat}` +
    '?overview=full&geometries=geojson';

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error('Não foi possível consultar o serviço de rotas.');
  }

  const data = await res.json();

  if (data.code === 'Ok' && data.routes?.length > 0) {
    const rota = data.routes[0];

    const coordenadas = rota.geometry.coordinates.map(
      ([lng, lat]) => [lat, lng]
    );

    const distanciaKm = (rota.distance / 1000).toFixed(1);
    const tempoCarroMin = Math.max(
      1,
      Math.round(rota.duration / 60)
    );
    const tempoPeMin = Math.max(
      1,
      Math.round((rota.distance / 1000) * 12)
    );

    return {
      coordenadas,
      resumo: {
        destinoNome: destino.nome,
        distanciaKm,
        tempoCarroMin,
        tempoPeMin
      }
    };
  }

  throw new Error('O serviço não encontrou uma rota.');
}
