import React, { useEffect, useRef, useState } from 'react';
import { useAvatarLojista } from '../../utils/avatarLojista';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { buscarMinhaConta, alterarMinhaSenha } from '../../services/conta';
import './PerfilLojista.css';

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
  const { foto, chave } = useAvatarLojista(user);
  const inputFotoRef = useRef(null);
  const [erroFoto, setErroFoto] = useState('');

  const [perfil, setPerfil] = useState(user || null);
  const [erroPerfil, setErroPerfil] = useState('');

  const [formularioAberto, setFormularioAberto] = useState(false);
  const [senhas, setSenhas] = useState({
    senhaAtual: '',
    novaSenha: '',
    confirmarSenha: ''
  });

  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [erroSenha, setErroSenha] = useState('');
  const [sucessoSenha, setSucessoSenha] = useState('');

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

  const escolherFoto = (evento) => {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo || !chave) return;
    setErroFoto('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      setErroFoto('Selecione uma imagem JPG, PNG ou WEBP.');
      return;
    }
    if (arquivo.size > 2 * 1024 * 1024) {
      setErroFoto('A foto deve ter no máximo 2 MB.');
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      if (typeof leitor.result !== 'string') return;
      try {
        localStorage.setItem(chave, leitor.result);
        window.dispatchEvent(new Event('spawnpoint:lojista-avatar-atualizado'));
      } catch {
        setErroFoto('Não foi possível salvar a foto neste navegador.');
      }
    };
    leitor.onerror = () => setErroFoto('Não foi possível ler a imagem.');
    leitor.readAsDataURL(arquivo);
  };

  const removerFoto = () => {
    if (!chave) return;
    localStorage.removeItem(chave);
    setErroFoto('');
    window.dispatchEvent(new Event('spawnpoint:lojista-avatar-atualizado'));
  };

  const sairDaConta = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const limparCamposSenha = () => {
    setSenhas({
      senhaAtual: '',
      novaSenha: '',
      confirmarSenha: ''
    });
  };

  const alternarFormularioSenha = () => {
    if (salvandoSenha) return;

    setFormularioAberto((anterior) => !anterior);
    limparCamposSenha();
    setErroSenha('');
    setSucessoSenha('');
  };

  const atualizarCampoSenha = (campo, valor) => {
    setSenhas((anteriores) => ({
      ...anteriores,
      [campo]: valor
    }));

    setErroSenha('');
    setSucessoSenha('');
  };

  const salvarNovaSenha = async (evento) => {
    evento.preventDefault();

    if (salvandoSenha) return;

    setErroSenha('');
    setSucessoSenha('');

    if (
      !senhas.senhaAtual ||
      !senhas.novaSenha ||
      !senhas.confirmarSenha
    ) {
      setErroSenha('Preencha todos os campos de senha.');
      return;
    }

    if (senhas.novaSenha.length < 8) {
      setErroSenha(
        'A nova senha deve conter pelo menos 8 caracteres.'
      );
      return;
    }

    if (senhas.novaSenha !== senhas.confirmarSenha) {
      setErroSenha('A confirmação da nova senha não confere.');
      return;
    }

    if (senhas.novaSenha === senhas.senhaAtual) {
      setErroSenha(
        'A nova senha deve ser diferente da senha atual.'
      );
      return;
    }

    setSalvandoSenha(true);

    try {
      await alterarMinhaSenha(senhas);

      limparCamposSenha();
      setFormularioAberto(false);
      setSucessoSenha('Sua senha foi alterada com sucesso.');
    } catch (erro) {
      setErroSenha(
        erro.message || 'Não foi possível alterar a senha.'
      );
    } finally {
      setSalvandoSenha(false);
    }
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
          <div className="pl-avatar-controles">
            <div className="pl-avatar-grande">
              {foto ? <img src={foto} alt={`Foto de ${nomeFantasia}`} className="pl-avatar-imagem" /> : iniciais}
            </div>
            <input ref={inputFotoRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={escolherFoto} hidden />
            <div className="pl-avatar-acoes">
              <button type="button" onClick={() => inputFotoRef.current?.click()} disabled={!chave}>
                {foto ? 'Trocar foto' : 'Adicionar foto'}
              </button>
              {foto && <button type="button" onClick={removerFoto}>Remover</button>}
            </div>
            {erroFoto && <span className="pl-avatar-erro" role="alert">{erroFoto}</span>}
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

          <div className="pl-seguranca-acoes">
            <span className="pl-seguranca-status">
              Protegida
            </span>

            <button
              type="button"
              className="pl-btn-alterar"
              onClick={alternarFormularioSenha}
              disabled={salvandoSenha}
              aria-expanded={formularioAberto}
              aria-controls="pl-formulario-senha"
            >
              {formularioAberto ? 'Cancelar' : 'Alterar senha'}
            </button>
          </div>
        </div>

        {sucessoSenha && (
          <div
            className="pl-senha-feedback pl-senha-sucesso"
            role="status"
          >
            {sucessoSenha}
          </div>
        )}

        {formularioAberto && (
          <form
            id="pl-formulario-senha"
            className="pl-senha-form"
            onSubmit={salvarNovaSenha}
            noValidate
          >
            <div className="pl-senha-form-header">
              <h3>Alterar minha senha</h3>
              <p>
                Confirme sua identidade informando a senha atual.
                A nova senha deve conter pelo menos 8 caracteres.
              </p>
            </div>

            <div className="pl-senha-campos">
              <div className="pl-senha-campo">
                <label htmlFor="pl-senha-atual">
                  Senha atual
                </label>

                <input
                  id="pl-senha-atual"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Digite sua senha atual"
                  value={senhas.senhaAtual}
                  onChange={(evento) =>
                    atualizarCampoSenha(
                      'senhaAtual',
                      evento.target.value
                    )
                  }
                  disabled={salvandoSenha}
                  required
                />
              </div>

              <div className="pl-senha-campo">
                <label htmlFor="pl-nova-senha">
                  Nova senha
                </label>

                <input
                  id="pl-nova-senha"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Digite sua nova senha"
                  value={senhas.novaSenha}
                  onChange={(evento) =>
                    atualizarCampoSenha(
                      'novaSenha',
                      evento.target.value
                    )
                  }
                  disabled={salvandoSenha}
                  required
                  minLength={8}
                  maxLength={72}
                />
              </div>

              <div className="pl-senha-campo">
                <label htmlFor="pl-confirmar-senha">
                  Confirmar nova senha
                </label>

                <input
                  id="pl-confirmar-senha"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirme a nova senha"
                  value={senhas.confirmarSenha}
                  onChange={(evento) =>
                    atualizarCampoSenha(
                      'confirmarSenha',
                      evento.target.value
                    )
                  }
                  disabled={salvandoSenha}
                  required
                  maxLength={72}
                />
              </div>
            </div>

            {erroSenha && (
              <div
                className="pl-senha-feedback pl-senha-erro"
                role="alert"
              >
                {erroSenha}
              </div>
            )}

            <div className="pl-senha-form-acoes">
              <button
                type="button"
                className="pl-btn-cancelar-senha"
                onClick={alternarFormularioSenha}
                disabled={salvandoSenha}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="pl-btn-salvar-senha"
                disabled={salvandoSenha}
              >
                {salvandoSenha
                  ? 'Salvando...'
                  : 'Salvar nova senha'}
              </button>
            </div>
          </form>
        )}

        <div className="pl-info-nota">
          <Icone tipo="info" tamanho={18} />

          <p>
            Por segurança, nunca compartilhe sua senha.
            Para alterá-la, você precisa informar a senha atual.
          </p>
        </div>
      </section>

      <footer className="pl-footer">
        SpawnPoint Fortaleza · Perfil do lojista
      </footer>
    </div>
  );
}