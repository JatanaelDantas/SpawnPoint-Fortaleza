const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

export async function buscarMinhaConta() {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Sessão não encontrada. Entre novamente na sua conta.');
  }

  const resposta = await fetch(`${BASE_URL}/api/conta/me`, {
    headers: { Authorization: `Bearer ${token}` }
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