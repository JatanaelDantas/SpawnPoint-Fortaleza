
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

function obterToken() {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Sessão não encontrada. Entre novamente na sua conta.');
  }

  return token;
}

export async function buscarMinhaConta() {
  const token = obterToken();

  const resposta = await fetch(`${BASE_URL}/api/conta/me`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!resposta.ok) {
    const erro = new Error(
      resposta.status === 401 || resposta.status === 403
        ? 'Sua sessão expirou. Entre novamente.'
        : 'Não foi possível consultar seus dados cadastrais.'
    );

    erro.status = resposta.status;
    throw erro;
  }

  return resposta.json();
}

export async function alterarMinhaSenha({
  senhaAtual,
  novaSenha,
  confirmarSenha
}) {
  const token = obterToken();

  let resposta;

  try {
    resposta = await fetch(`${BASE_URL}/api/conta/alterar-senha`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        senhaAtual,
        novaSenha,
        confirmarSenha
      })
    });
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor. Verifique sua conexão.'
    );
  }

  if (resposta.ok) {
    return true;
  }

  if (resposta.status === 401 || resposta.status === 403) {
    throw new Error('Sua sessão expirou. Entre novamente.');
  }

  let mensagem = '';

  try {
    const dados = await resposta.json();
    mensagem = dados.mensagem || dados.message || '';
  } catch {
    mensagem = '';
  }

  throw new Error(
    mensagem || 'Não foi possível alterar sua senha. Tente novamente.'
  );
}
