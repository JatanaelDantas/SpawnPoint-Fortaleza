
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'spawnpoint_estabelecimento_preview';
const EVENT_NAME = 'spawnpoint:estabelecimento-preview';

let snapshotAtual = null;
let valorAnterior = null;

export function carregarEstabelecimentoPreview() {
  try {
    const dados = sessionStorage.getItem(STORAGE_KEY);
    return dados ? JSON.parse(dados) : null;
  } catch (error) {
    console.error(
      'Erro ao carregar prévia do estabelecimento:',
      error
    );
    return null;
  }
}

export function salvarEstabelecimentoPreview(dados) {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(dados)
    );

    window.dispatchEvent(new Event(EVENT_NAME));

    return true;
  } catch (error) {
    console.error(
      'Erro ao salvar prévia do estabelecimento:',
      error
    );
    return false;
  }
}

export function removerEstabelecimentoPreview() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);

    window.dispatchEvent(new Event(EVENT_NAME));

    return true;
  } catch (error) {
    console.error(
      'Erro ao remover prévia do estabelecimento:',
      error
    );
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
  const valor = sessionStorage.getItem(STORAGE_KEY);

  if (valor !== valorAnterior) {
    valorAnterior = valor;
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
