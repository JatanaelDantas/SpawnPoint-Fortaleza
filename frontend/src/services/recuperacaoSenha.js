
const BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8080'
).replace(/\/$/, '');

async function enviarRequisicao(caminho, dados) {
  let resposta;

  try {
    resposta = await fetch(`${BASE_URL}${caminho}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dados)
    });
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor. Verifique sua conexão.'
    );
  }

  let resultado = {};

  try {
    resultado = await resposta.json();
  } catch {
    resultado = {};
  }

  if (!resposta.ok) {
    throw new Error(
      resultado.mensagem ||
      resultado.message ||
      'Não foi possível concluir a solicitação.'
    );
  }

  return resultado;
}

export function solicitarRecuperacaoSenha(email) {
  return enviarRequisicao(
    '/api/auth/solicitar-recuperacao',
    { email: email.trim() }
  );
}

export function redefinirSenha({
  token,
  novaSenha,
  confirmarSenha
}) {
  return enviarRequisicao(
    '/api/auth/redefinir-senha',
    {
      token,
      novaSenha,
      confirmarSenha
    }
  );
}
