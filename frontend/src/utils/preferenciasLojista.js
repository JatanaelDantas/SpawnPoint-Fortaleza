export const PREFERENCIAS_INICIAIS = {
  mostrarResumoEventos: true,
  confirmarExclusoes: true
};

export const EVENTO_PREFERENCIAS_LOJISTA = 'spawnpoint:preferencias-lojista';

function chaveDaConta(usuario) {
  const identificador = usuario?.id ?? usuario?.email;
  if (identificador === undefined || identificador === null || !String(identificador).trim()) return null;
  return `spawnpoint:lojista:preferencias:${encodeURIComponent(String(identificador).trim().toLowerCase())}`;
}

export function carregarPreferenciasLojista(usuario) {
  const chave = chaveDaConta(usuario);
  if (!chave) return { ...PREFERENCIAS_INICIAIS };

  try {
    const salvo = JSON.parse(localStorage.getItem(chave) || 'null');

    if (!salvo || typeof salvo !== 'object') {
      return { ...PREFERENCIAS_INICIAIS };
    }

    return Object.fromEntries(
      Object.entries(PREFERENCIAS_INICIAIS).map(([campo, padrao]) => [
        campo,
        typeof salvo[campo] === 'boolean' ? salvo[campo] : padrao
      ])
    );
  } catch {
    return { ...PREFERENCIAS_INICIAIS };
  }
}

export function salvarPreferenciasLojista(usuario, preferencias) {
  const chave = chaveDaConta(usuario);

  if (!chave) {
    throw new Error('Não foi possível identificar a conta do lojista. Entre novamente.');
  }

  const dados = Object.fromEntries(
    Object.keys(PREFERENCIAS_INICIAIS).map((campo) => [
      campo,
      Boolean(preferencias[campo])
    ])
  );

  localStorage.setItem(chave, JSON.stringify(dados));
  window.dispatchEvent(new Event(EVENTO_PREFERENCIAS_LOJISTA));

  return dados;
}