
const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8080'
).replace(/\/$/, '');

const AUTH_URL = `${API_URL}/api/auth`;
const ONBOARDING_URL = `${API_URL}/api/onboarding`;
const API_BASE_URL = `${API_URL}/api`;

async function tratarResposta(res) {
  if (res.ok) {
    if (res.status === 204) return null;
    return res.json();
  }

  let mensagem = 'Ocorreu um erro na comunicação com o servidor.';

  const texto = await res.text();

  if (texto) {
    try {
      const body = JSON.parse(texto);

      if (typeof body === 'string') {
        mensagem = body;
      } else if (body.message) {
        mensagem = body.message;
      } else if (body.detail) {
        mensagem = body.detail;
      } else if (body.error) {
        mensagem = body.error;
      }
    } catch {
      mensagem = texto;
    }
  }

  if (res.status === 401) {
    localStorage.removeItem('token');
  }

  throw new Error(mensagem);
}

export const login = async (dados) => {
  const res = await fetch(`${AUTH_URL}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(dados)
  });

  return tratarResposta(res);
};

export const register = async (dados) => {
  const res = await fetch(`${AUTH_URL}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(dados)
  });

  return tratarResposta(res);
};

export const buscarStatusOnboarding = async () => {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Usuário não autenticado.');
  }

  const res = await fetch(`${ONBOARDING_URL}/status`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  return tratarResposta(res);
};

export const concluirOnboarding = async (dados) => {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Usuário não autenticado.');
  }

  const res = await fetch(`${ONBOARDING_URL}/concluir`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(dados)
  });

  return tratarResposta(res);
};

export const listarLocais = async () => {
  const res = await fetch(`${API_BASE_URL}/locais`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  return tratarResposta(res);
};

export const listarEventos = async () => {
  const res = await fetch(`${API_BASE_URL}/eventos`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  return tratarResposta(res);
};
