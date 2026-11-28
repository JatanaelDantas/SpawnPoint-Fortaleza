const URL_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

async function requisitar(caminho, opcoes = {}) {
  const token = localStorage.getItem('token');

  const resposta = await fetch(`${URL_BASE}${caminho}`, {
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
      ? dados
      : dados?.erro || dados?.detail || dados?.message;

    const erro = new Error(
      mensagem || (
        resposta.status === 409
          ? 'Já existe um estabelecimento nesse endereço ou unidade.'
          : `Falha na comunicação com o servidor (${resposta.status}).`
      )
    );

    erro.status = resposta.status;
    throw erro;
  }

  return dados;
}

export async function buscarMeuEstabelecimento() {
  try {
    return await requisitar('/api/estabelecimentos/me');
  } catch (erro) {
    if (erro.status === 404) return null;
    throw erro;
  }
}

export async function salvarMeuEstabelecimento(dados, jaCadastrado) {
  const campos = [
    'descricao',
    'categoria',
    'categoriaDetalhe',
    'rua',
    'numero',
    'bairro',
    'cep',
    'complemento',
    'lat',
    'lng',
    'horarios'
  ];

  const payload = Object.fromEntries(
    campos.map((campo) => [campo, dados[campo]])
  );

  return requisitar(
    jaCadastrado
      ? '/api/estabelecimentos/me'
      : '/api/estabelecimentos',
    {
      method: jaCadastrado ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    }
  );
}

export function buscarEstabelecimentosPublicos() {
  return requisitar('/api/estabelecimentos');
}