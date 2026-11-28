
const API = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

async function requisitar(caminho = '', opcoes = {}) {
  const token = localStorage.getItem('token');
  const resposta = await fetch(`${API}/api/eventos${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opcoes.headers
    }
  });

  const texto = await resposta.text();
  let dados;

  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = texto;
  }

  if (!resposta.ok) {
    const mensagem = typeof dados === 'string'
      ? dados : dados?.detail || dados?.message || dados?.erro;

    const erro = new Error(
      mensagem || (resposta.status === 401 || resposta.status === 403
        ? 'Sessão inválida ou sem permissão. Entre novamente na sua conta.'
        : `Falha na API de eventos (${resposta.status}).`)
    );
    erro.status = resposta.status;
    throw erro;
  }

  return dados;
}

export const listarEventosPublicos = () => requisitar();
export const listarMeusEventos = () => requisitar('/me');
export const listarMinhasInscricoes = () => requisitar('/minhas-inscricoes');

export const criarEvento = (dados) => requisitar('', {
  method: 'POST',
  body: JSON.stringify(dados)
});

export const atualizarEvento = (id, dados) => requisitar(`/${id}`, {
  method: 'PUT',
  body: JSON.stringify(dados)
});

export const excluirEvento = (id) => requisitar(`/${id}`, {
  method: 'DELETE'
});

export const inscreverEvento = (id) => requisitar(`/${id}/inscricoes`, {
  method: 'POST'
});

export const cancelarInscricao = (id) => requisitar(`/${id}/inscricoes/me`, {
  method: 'DELETE'
});
