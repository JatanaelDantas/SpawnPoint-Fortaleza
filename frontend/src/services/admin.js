const API_URL = `${(import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/api\/?$/, "").replace(/\/$/, "")}/api`;

function getAuthHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse(response, defaultErrorMessage) {
  if (!response.ok) {
    let errorMessage = defaultErrorMessage;
    try {
      const data = await response.json();
      if (data && data.message) {
        errorMessage = data.message;
      }
    } catch {
      // Mantém mensagem padrão caso a resposta não seja JSON
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function buscarResumoAdmin() {
  const response = await fetch(`${API_URL}/admin/resumo`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response, "Não foi possível carregar o resumo administrativo.");
}

export async function listarUsuariosAdmin() {
  const response = await fetch(`${API_URL}/admin/usuarios`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response, "Não foi possível carregar a lista de usuários.");
}

export async function excluirUsuarioAdmin(usuarioId) {
  const response = await fetch(`${API_URL}/admin/usuarios/${usuarioId}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return handleResponse(response, "Não foi possível excluir o usuário.");
}