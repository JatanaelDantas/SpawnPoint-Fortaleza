const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8080'
).replace(/\/$/, '');

const BASE_URL = `${API_URL}/api/avaliacoes`;

async function tratarResposta(res) {
  if (res.ok) {
    if (res.status === 204) return null;
    return res.json();
  }

  let mensagem = 'Não foi possível completar a solicitação.';
  const texto = await res.text();

  if (texto) {
    try {
      const dados = JSON.parse(texto);
      mensagem = dados.message || dados.detail || dados.error || mensagem;
    } catch {
      mensagem = texto;
    }
  }

  const erro = new Error(mensagem);
  erro.status = res.status;

  if (res.status === 401) {
    window.dispatchEvent(
      new Event('spawnpoint:sessao-expirada')
    );
    erro.message = 'Sua sessão expirou. Entre novamente.';
  }

  throw erro;
}

function obterToken() {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Entre na sua conta para continuar.');
  }

  return token;
}

export async function buscarResumoAvaliacoes(estabelecimentoId) {
  const res = await fetch(
    `${BASE_URL}/estabelecimentos/${estabelecimentoId}/resumo`
  );

  return tratarResposta(res);
}

export async function buscarMinhaAvaliacao(estabelecimentoId) {
  const res = await fetch(
    `${BASE_URL}/estabelecimentos/${estabelecimentoId}/minha`,
    {
      headers: {
        Authorization: `Bearer ${obterToken()}`
      }
    }
  );

  return tratarResposta(res);
}

export async function salvarAvaliacao(estabelecimentoId, dados) {
  const res = await fetch(
    `${BASE_URL}/estabelecimentos/${estabelecimentoId}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${obterToken()}`
      },
      body: JSON.stringify({
        nota: dados.nota,
        comentario: dados.comentario
      })
    }
  );

  return tratarResposta(res);
}

export async function listarAvaliacoesMeuEstabelecimento() {
  const res = await fetch(
    `${BASE_URL}/meu-estabelecimento`,
    {
      headers: {
        Authorization: `Bearer ${obterToken()}`
      }
    }
  );

  return tratarResposta(res);
}