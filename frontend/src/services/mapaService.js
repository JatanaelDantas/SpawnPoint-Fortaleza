import { PIN_ICONS } from '../components/SpawnPin';
import { listarLocais, listarEventos } from './api';

const GEO_CACHE_KEY = 'spawnpoint_geo_cache';

function obterEstiloPorCategoria(categoriaRaw) {
  const cat = (categoriaRaw || '').toUpperCase();

  if (cat === 'GAMES' || cat === 'ARCADE') {
    return {
      cor: cat === 'ARCADE' ? '#ff0055' : '#0099ff',
      icone: PIN_ICONS.GAMES
    };
  }

  if (cat === 'FOOD' || cat === 'COMIDA') {
    return {
      cor: '#aa3bff',
      icone: PIN_ICONS.FOOD
    };
  }

  return {
    cor: cat === 'BOARDGAMES' ? '#00cc66' : '#0099ff',
    icone: PIN_ICONS.STORE
  };
}

export async function geocodificarEndereco(endereco) {
  if (!endereco) return null;

  const chave = endereco.trim().toLowerCase();
  const cache = JSON.parse(localStorage.getItem(GEO_CACHE_KEY) || '{}');
  if (cache[chave]) return cache[chave];

  try {
    const query = encodeURIComponent(`${endereco}, Fortaleza, CE, Brasil`);
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${query}`);
    const dados = await res.json();

    if (dados && dados.length > 0) {
      const coords = {
        lat: parseFloat(dados[0].lat),
        lng: parseFloat(dados[0].lon)
      };
      cache[chave] = coords;
      localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache));
      return coords;
    }
  } catch {
    // Falha pontual não interrompe os demais pontos
  }

  return null;
}

export async function carregarPontosDoMapa() {
  const [locaisApi, eventosApi] = await Promise.all([
    listarLocais().catch(() => []),
    listarEventos().catch(() => [])
  ]);

  const pontos = [];

  for (const local of locaisApi || []) {
    let { latitude: lat, longitude: lng } = local;

    if (lat == null || lng == null) {
      const coords = await geocodificarEndereco(local.endereco);
      if (coords) {
        lat = coords.lat;
        lng = coords.lng;
      }
    }

    if (lat == null || lng == null) continue;

    const categoriaBase = (local.categoria || 'ESTABELECIMENTO').toUpperCase();
    // Garante compatibilidade tanto com o botão FOOD ("COMIDA") quanto com busca por "FOOD"
    const categoriaPesquisavel =
      categoriaBase === 'FOOD' || categoriaBase === 'COMIDA'
        ? 'COMIDA FOOD'
        : categoriaBase;

    const { cor, icone } = obterEstiloPorCategoria(categoriaBase);

    pontos.push({
      uid: `local-${local.id}`,
      id: local.id,
      tipoItem: categoriaBase,
      nome: local.nome,
      endereco: local.endereco,
      descricao:
        local.descricao ||
        (local.capacidade
          ? `Estabelecimento parceiro • Capacidade para ${local.capacidade} pessoas.`
          : 'Ponto de encontro geek em Fortaleza.'),
      categoria: categoriaPesquisavel,
      empresaNome: local.nome,
      dataHora: null,
      lat,
      lng,
      cor,
      icone
    });
  }

  for (const evento of eventosApi || []) {
    let { latitude: lat, longitude: lng } = evento;

    if (lat == null || lng == null) {
      const coords = await geocodificarEndereco(evento.local);
      if (coords) {
        lat = coords.lat;
        lng = coords.lng;
      }
    }

    if (lat == null || lng == null) continue;

    pontos.push({
      uid: `evento-${evento.id}`,
      id: evento.id,
      tipoItem: 'EVENTO',
      nome: evento.titulo,
      endereco: evento.local,
      descricao: evento.descricao,
      categoria: 'EVENTOS',
      empresaNome: evento.empresa?.nomeFantasia || 'Organização Comunitária',
      dataHora: evento.dataHora,
      lat,
      lng,
      cor: '#ff6b00',
      icone: PIN_ICONS.EVENT
    });
  }

  return pontos;
}

export async function calcularRotaOSRM(origem, destino) {
  const [userLat, userLng] = origem;
  const url = `https://router.project-osrm.org/route/v1/driving/${userLng},${userLat};${destino.lng},${destino.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  const data = await res.json();

  if (data.code === 'Ok' && data.routes?.length > 0) {
    const rota = data.routes[0];
    const coordenadas = rota.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    const distanciaKm = (rota.distance / 1000).toFixed(1);
    const tempoCarroMin = Math.max(1, Math.round(rota.duration / 60));
    const tempoPeMin = Math.max(1, Math.round((rota.distance / 1000) * 12));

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

  return {
    coordenadas: [[userLat, userLng], [destino.lat, destino.lng]],
    resumo: {
      destinoNome: destino.nome,
      distanciaKm: '--',
      tempoCarroMin: '--',
      tempoPeMin: '--'
    }
  };
}