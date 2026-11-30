
import { useSyncExternalStore } from 'react';

const STORAGE_PREFIX = 'spawnpoint_estabelecimento_preview';
const EVENT_NAME = 'spawnpoint:estabelecimento-preview';

let snapshotAtual = null;
let valorAnterior = null;

function obterIdentificador() {
  try {
    const token = localStorage.getItem('token');
    const usuario = JSON.parse(
      localStorage.getItem('spawnpoint_user') || 'null'
    );

    if (!token || !usuario?.email) {
      return null;
    }

    return usuario.email.trim().toLowerCase();
  } catch {
    return null;
  }
}

function obterChave() {
  const identificador = obterIdentificador();

  return identificador
    ? `${STORAGE_PREFIX}:${identificador}`
    : null;
}

export function carregarEstabelecimentoPreview() {
  try {
    const chave = obterChave();

    if (!chave) return null;

    const dados = sessionStorage.getItem(chave);

    return dados ? JSON.parse(dados) : null;
  } catch {
    return null;
  }
}

export function salvarEstabelecimentoPreview(dados) {
  try {
    const chave = obterChave();

    if (!chave) return false;

    sessionStorage.setItem(chave, JSON.stringify(dados));
    window.dispatchEvent(new Event(EVENT_NAME));

    return true;
  } catch {
    return false;
  }
}

export function removerEstabelecimentoPreview() {
  try {
    const chave = obterChave();

    if (chave) {
      sessionStorage.removeItem(chave);
    }

    sessionStorage.removeItem(STORAGE_PREFIX);
    window.dispatchEvent(new Event(EVENT_NAME));

    return true;
  } catch {
    return false;
  }
}

function inscrever(callback) {
  window.addEventListener(EVENT_NAME, callback);
  window.addEventListener('storage', callback);

  return () => {
    window.removeEventListener(EVENT_NAME, callback);
    window.removeEventListener('storage', callback);
  };
}

function obterSnapshot() {
  const chave = obterChave();
  const valor = chave ? sessionStorage.getItem(chave) : null;
  const identidade = `${chave || ''}:${valor || ''}`;

  if (identidade !== valorAnterior) {
    valorAnterior = identidade;
    snapshotAtual = carregarEstabelecimentoPreview();
  }

  return snapshotAtual;
}

function obterSnapshotServidor() {
  return null;
}

export function useEstabelecimentoPreview() {
  return useSyncExternalStore(
    inscrever,
    obterSnapshot,
    obterSnapshotServidor
  );
}
