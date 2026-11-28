import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './PerfilLojista.css';
import { buscarMinhaConta } from '../../services/conta';

function obterCampo(usuario, campos) {
  for (const campo of campos) {
    const valor = usuario?.[campo];

    if (
      valor !== undefined &&
      valor !== null &&
      String(valor).trim()
    ) {
      return String(valor).trim();
    }
  }

  return '';
}

function formatarCNPJ(valor) {
  const numeros = String(valor || '').replace(/\D/g, '');

  if (numeros.length !== 14) {
    return valor || 'Não disponível';
  }

  return numeros.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    '$1.$2.$3/$4-$5'
  );
}

function formatarTelefone(valor) {
  const numeros = String(valor || '').replace(/\D/g, '');

  const telefone = numeros.startsWith('55') && numeros.length > 11
    ? numeros.slice(2)
    : numeros;

  if (telefone.length === 11) {
    return telefone.replace(
      /^(\d{2})(\d{5})(\d{4})$/,
      '($1) $2-$3'
    );
  }

  if (telefone.length === 10) {
    return telefone.replace(
      /^(\d{2})(\d{4})(\d{4})$/,
      '($1) $2-$3'
    );
  }

  return valor || 'Não disponível';
}

function Icone({ tipo, tamanho = 20 }) {
  const icones = {
    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M9 7h2M14 7h2M9 11h2M14 11h2M9 15h2M14 15h2M10 21v-4h4v4" />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
    phone: (
      <path d="M5 3h4l2 5-2 2a16 16 0 0 0 5 5l2-2 5 2v4c0 1-1 2-2 2A16 16 0 0 1 3 5c0-1 1-2 2-2Z" />
    ),
    shield: (
      <>
        <path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6l-8-4Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    )
  };

  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icones[tipo]}
    </svg>
  );
}

function CampoCadastral({ titulo, valor, icone }) {
  return (
    <div className="pl-campo">
      <span className="pl-campo-icone">
        <Icone tipo={icone} tamanho={18} />
      </span>

      <div className="pl-campo-conteudo">
        <span>{titulo}</span>
        <strong>{valor || 'Não disponível'}</strong>
      </div>
    </div>
  );
}

export default function PerfilLojista() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [perfil, setPerfil] = useState(user || null);
  const [erroPerfil, setErroPerfil] = useState('');

  useEffect(() => {
    let ativo = true;

    buscarMinhaConta()
      .then((dados) => {
        if (ativo) setPerfil(dados);
      })
      .catch((erro) => {
        if (ativo) setErroPerfil(erro.message);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const dadosConta = {
    ...user,
    ...perfil
  };

  const nomeFantasia = obterCampo(dadosConta, [
    'nomeFantasia',
    'nome_fantasia',
    'nomefantasia',
    'nome',
    'name'
  ]);

  const cnpj = obterCampo(dadosConta, [
    'cnpj',
    'CNPJ'
  ]);

  const email = obterCampo(dadosConta, [
    'email',
    'e_mail'
  ]);

  const telefone = obterCampo(dadosConta, [
    'telefone',
    'tel',
    'phone',
    'celular'
  ]);

  const iniciais = nomeFantasia
    ? Array.from(nomeFantasia)
        .slice(0, 2)
        .join('')
        .toLocaleUpperCase('pt-BR')
    : '🏪';

  const sairDaConta = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="perfil-page-container">
      <header className="pl-page-header">
        <span className="pl-page-tag">ÁREA DO LOJISTA</span>

        <h1>MEU PERFIL</h1>

        <p>
          Consulte os dados cadastrais e gerencie o acesso
          à sua conta no SpawnPoint Fortaleza.
        </p>
      </header>

      <section className="pl-identidade-card">
        <div className="pl-identidade-info">
          <div className="pl-avatar-grande">
            {iniciais}
          </div>

          <div className="pl-identidade-texto">
            <span>CONTA DE LOJISTA</span>

            <h2>
              {nomeFantasia || 'Nome fantasia não disponível'}
            </h2>

            <p>SpawnPoint Fortaleza</p>
          </div>
        </div>

        <button
          type="button"
          className="pl-btn-sair"
          onClick={sairDaConta}
        >
          <Icone tipo="logout" tamanho={18} />
          SAIR DA CONTA
        </button>
      </section>

      <section className="pl-card">
        <div className="pl-card-header">
          <span className="pl-card-icone">
            <Icone tipo="building" tamanho={21} />
          </span>

          <div>
            <h2>Dados cadastrais</h2>

            <p>
              Informações utilizadas no cadastro da sua conta.
            </p>
          </div>
        </div>

        <div className="pl-dados-grid">
          <CampoCadastral
            titulo="Nome fantasia"
            valor={nomeFantasia}
            icone="building"
          />

          <CampoCadastral
            titulo="CNPJ"
            valor={formatarCNPJ(cnpj)}
            icone="building"
          />

          <CampoCadastral
            titulo="E-mail"
            valor={email}
            icone="mail"
          />

          <CampoCadastral
            titulo="Telefone"
            valor={formatarTelefone(telefone)}
            icone="phone"
          />
        </div>

        {erroPerfil && (
          <div className="pl-info-nota" role="alert">
            <Icone tipo="info" tamanho={18} />
            <p>{erroPerfil}</p>
          </div>
        )}
      </section>

      <section className="pl-card">
        <div className="pl-card-header">
          <span className="pl-card-icone">
            <Icone tipo="shield" tamanho={21} />
          </span>

          <div>
            <h2>Segurança da conta</h2>

            <p>
              Informações relacionadas à proteção do seu acesso.
            </p>
          </div>
        </div>

        <div className="pl-seguranca-item">
          <span className="pl-seguranca-icone">
            <Icone tipo="lock" tamanho={20} />
          </span>

          <div>
            <strong>Senha de acesso</strong>

            <p>
              Sua senha é protegida e nunca será exibida nesta página.
            </p>
          </div>

          <span className="pl-seguranca-status">
            Protegida
          </span>
        </div>

        <div className="pl-info-nota">
          <Icone tipo="info" tamanho={18} />

          <p>
            A alteração de senha será disponibilizada quando
            confirmarmos a integração com o recurso correspondente
            do backend.
          </p>
        </div>
      </section>

      <footer className="pl-footer">
        SpawnPoint Fortaleza · Perfil do lojista
      </footer>
    </div>
  );
}