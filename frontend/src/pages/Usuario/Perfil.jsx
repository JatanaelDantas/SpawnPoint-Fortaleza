
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BarraNavegacao from '../../components/BarraNavegacao';
import { alterarMinhaSenha } from '../../services/conta';
import {
  listarEventosPublicos,
  listarMinhasInscricoes
} from '../../services/eventos';
import './Perfil.css';
import './PerfilSeguranca.css';

const PREFIXO_PERFIL = 'spawnpoint_perfil';

function formatarDataEvento(valor) {
  if (!valor) return '';

  const texto = String(valor);
  const partes = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (partes) {
    return `${partes[3]}/${partes[2]}/${partes[1]}`;
  }

  return texto;
}

function obterTituloEvento(evento) {
  return (
    evento?.jogo ||
    evento?.titulo ||
    evento?.nome ||
    evento?.nomeEvento ||
    evento?.title ||
    `Evento #${evento?.id}`
  );
}

function obterDataEvento(evento) {
  return (
    evento?.dataHora ||
    evento?.data_hora ||
    evento?.data ||
    evento?.inicio ||
    ''
  );
}

function obterLocalEvento(evento) {
  const local =
    evento?.estabelecimento?.nomeFantasia ||
    evento?.estabelecimento?.nome ||
    evento?.local?.nome ||
    evento?.nomeLocal ||
    evento?.local;

  return typeof local === 'string' ? local : '';
}

function SegurancaConta() {
  const [aberto, setAberto] = useState(false);
  const [senhas, setSenhas] = useState({
    senhaAtual: '',
    novaSenha: '',
    confirmarSenha: ''
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  function atualizarSenha(evento) {
    const { name, value } = evento.target;

    setSenhas((anterior) => ({
      ...anterior,
      [name]: value
    }));
    setErro('');
    setSucesso('');
  }

  function alternarFormulario() {
    if (salvando) return;

    setAberto((anterior) => !anterior);
    setSenhas({
      senhaAtual: '',
      novaSenha: '',
      confirmarSenha: ''
    });
    setErro('');
    setSucesso('');
  }

  async function salvarSenha(evento) {
    evento.preventDefault();

    if (salvando) return;

    setErro('');
    setSucesso('');

    if (!senhas.senhaAtual || !senhas.novaSenha || !senhas.confirmarSenha) {
      setErro('Preencha todos os campos de senha.');
      return;
    }

    if (senhas.novaSenha.length < 8) {
      setErro('A nova senha deve conter pelo menos 8 caracteres.');
      return;
    }

    if (senhas.novaSenha !== senhas.confirmarSenha) {
      setErro('A confirmação da nova senha não confere.');
      return;
    }

    if (senhas.novaSenha === senhas.senhaAtual) {
      setErro('A nova senha deve ser diferente da senha atual.');
      return;
    }

    setSalvando(true);

    try {
      await alterarMinhaSenha(senhas);
      setSenhas({
        senhaAtual: '',
        novaSenha: '',
        confirmarSenha: ''
      });
      setAberto(false);
      setSucesso('Sua senha foi alterada com sucesso.');
    } catch (falha) {
      setErro(falha.message || 'Não foi possível alterar a senha.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="perfil-card perfil-seguranca">
      <div className="perfil-seguranca-cabecalho">
        <div>
          <h2>Segurança da conta</h2>
          <p>Atualize sua senha para manter sua conta protegida.</p>
        </div>

        <button
          type="button"
          className="perfil-btn-secundario"
          onClick={alternarFormulario}
          disabled={salvando}
          aria-expanded={aberto}
        >
          {aberto ? 'Cancelar' : 'Alterar senha'}
        </button>
      </div>

      {sucesso && (
        <p className="perfil-seguranca-sucesso" role="status">
          {sucesso}
        </p>
      )}

      {erro && (
        <p className="perfil-seguranca-erro" role="alert">
          {erro}
        </p>
      )}

      {aberto && (
        <form className="perfil-seguranca-form" onSubmit={salvarSenha}>
          <div className="perfil-campo">
            <label htmlFor="player-senha-atual">Senha atual</label>
            <input
              id="player-senha-atual"
              name="senhaAtual"
              type="password"
              autoComplete="current-password"
              value={senhas.senhaAtual}
              onChange={atualizarSenha}
              required
              disabled={salvando}
            />
          </div>

          <div className="perfil-campo">
            <label htmlFor="player-nova-senha">Nova senha</label>
            <input
              id="player-nova-senha"
              name="novaSenha"
              type="password"
              autoComplete="new-password"
              value={senhas.novaSenha}
              onChange={atualizarSenha}
              minLength={8}
              required
              disabled={salvando}
            />
          </div>

          <div className="perfil-campo">
            <label htmlFor="player-confirmar-senha">Confirmar nova senha</label>
            <input
              id="player-confirmar-senha"
              name="confirmarSenha"
              type="password"
              autoComplete="new-password"
              value={senhas.confirmarSenha}
              onChange={atualizarSenha}
              minLength={8}
              required
              disabled={salvando}
            />
          </div>

          <button
            type="submit"
            className="perfil-btn-primario"
            disabled={salvando}
          >
            {salvando ? 'Salvando...' : 'Salvar nova senha'}
          </button>
        </form>
      )}
    </section>
  );
}

export default function Perfil() {
  const { user, isAuthenticated } = useAuth();

  const identificador = user?.id != null
    ? String(user.id)
    : user?.email?.trim().toLowerCase();

  if (!isAuthenticated || !identificador) {
    return (
      <>
        <BarraNavegacao />
        <main className="perfil-page">
          <div className="perfil-container">
            <section className="perfil-card">
              <h2>Entre na sua conta para acessar seu perfil.</h2>
            </section>
          </div>
        </main>
      </>
    );
  }

  return (
    <PerfilConteudo
      key={identificador}
      identificador={identificador}
    />
  );
}

function PerfilConteudo({ identificador }) {
  const STORAGE_KEY_PREFS = `${PREFIXO_PERFIL}_${identificador}_prefs`;
  const STORAGE_KEY_FAVS = `${PREFIXO_PERFIL}_${identificador}_favoritos`;
  const STORAGE_KEY_EVENTS = `${PREFIXO_PERFIL}_${identificador}_eventos`;
  const STORAGE_KEY_AVATAR = `${PREFIXO_PERFIL}_${identificador}_avatar`;

  const navigate = useNavigate();
  const { user } = useAuth();
  const inputFotoRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  const nomeBase =
    user?.nome ||
    user?.nickname ||
    user?.nomeFantasia ||
    'Jogador';

  const [apelido, setApelido] = useState(nomeBase);
  const [focoGeek, setFocoGeek] = useState('TCG & Jogos de Tabuleiro');
  const [zonaFortaleza, setZonaFortaleza] = useState('Aldeota & Meireles');
  const [fotoPerfil, setFotoPerfil] = useState('');
  const [aviso, setAviso] = useState('');
  const [carregado, setCarregado] = useState(false);

  const [novoFavorito, setNovoFavorito] = useState('');
  const [favoritos, setFavoritos] = useState([]);

  const [novoEvento, setNovoEvento] = useState('');
  const [eventosSalvos, setEventosSalvos] = useState([]);

  const [inscricoes, setInscricoes] = useState([]);
  const [eventosPublicos, setEventosPublicos] = useState([]);
  const [carregandoInscricoes, setCarregandoInscricoes] = useState(true);
  const [erroInscricoes, setErroInscricoes] = useState('');

  const carregarInscricoes = useCallback(async () => {
    setCarregandoInscricoes(true);
    setErroInscricoes('');

    try {
      const ids = await listarMinhasInscricoes();

      if (!Array.isArray(ids)) {
        throw new Error('Resposta inválida das inscrições.');
      }

      setInscricoes(ids);

      if (ids.length === 0) {
        setEventosPublicos([]);
        return;
      }

      try {
        const eventos = await listarEventosPublicos();
        setEventosPublicos(Array.isArray(eventos) ? eventos : []);
      } catch {
        setEventosPublicos([]);
        setErroInscricoes(
          'As inscrições foram encontradas, mas não foi possível carregar todos os detalhes dos eventos.'
        );
      }
    } catch {
      setInscricoes([]);
      setEventosPublicos([]);
      setErroInscricoes(
        'Não foi possível consultar suas inscrições. Tente atualizar novamente.'
      );
    } finally {
      setCarregandoInscricoes(false);
    }
  }, []);

  useEffect(() => {
    setCarregado(false);
    setApelido(nomeBase);
    setFocoGeek('TCG & Jogos de Tabuleiro');
    setZonaFortaleza('Aldeota & Meireles');
    setFotoPerfil('');
    setFavoritos([]);
    setEventosSalvos([]);
    setNovoFavorito('');
    setNovoEvento('');
    setAviso('');

    try {
      const prefsSalvas = JSON.parse(
        localStorage.getItem(STORAGE_KEY_PREFS) || 'null'
      );

      if (prefsSalvas) {
        if (prefsSalvas.apelido) {
          setApelido(prefsSalvas.apelido);
        }

        if (prefsSalvas.focoGeek) {
          setFocoGeek(prefsSalvas.focoGeek);
        }

        if (prefsSalvas.zonaFortaleza) {
          setZonaFortaleza(prefsSalvas.zonaFortaleza);
        }
      }

      const fotoSalva = localStorage.getItem(STORAGE_KEY_AVATAR);

      if (fotoSalva) {
        setFotoPerfil(fotoSalva);
      }

      const favsSalvos = JSON.parse(
        localStorage.getItem(STORAGE_KEY_FAVS) || '[]'
      );

      if (Array.isArray(favsSalvos)) {
        setFavoritos(favsSalvos);
      }

      const eventosSalvosStorage = JSON.parse(
        localStorage.getItem(STORAGE_KEY_EVENTS) || '[]'
      );

      if (Array.isArray(eventosSalvosStorage)) {
        setEventosSalvos(eventosSalvosStorage);
      }
    } catch {
      setAviso('Não foi possível carregar todos os dados do perfil.');
    } finally {
      setCarregado(true);
    }
  }, [
    identificador,
    STORAGE_KEY_PREFS,
    STORAGE_KEY_FAVS,
    STORAGE_KEY_EVENTS,
    STORAGE_KEY_AVATAR,
    nomeBase
  ]);

  useEffect(() => {
    carregarInscricoes();
  }, [carregarInscricoes, identificador]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  function mostrarFeedback(texto) {
    setAviso(texto);

    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }

    feedbackTimerRef.current = window.setTimeout(() => {
      setAviso('');
    }, 3500);
  }

  function handleEscolherFoto(e) {
    const arquivo = e.target.files?.[0];

    if (!arquivo || !carregado) return;

    if (!arquivo.type.startsWith('image/')) {
      mostrarFeedback('Selecione um arquivo de imagem válido (PNG, JPG, WEBP).');
      return;
    }

    if (arquivo.size > 2 * 1024 * 1024) {
      mostrarFeedback('Escolha uma imagem de até 2 MB para o perfil.');
      return;
    }

    const leitor = new FileReader();

    leitor.onload = () => {
      const resultado =
        typeof leitor.result === 'string' ? leitor.result : '';

      if (!resultado) return;

      try {
        localStorage.setItem(STORAGE_KEY_AVATAR, resultado);
        setFotoPerfil(resultado);
        window.dispatchEvent(
          new Event('spawnpoint:avatar-atualizado')
        );
        mostrarFeedback('Foto de perfil atualizada.');
      } catch {
        mostrarFeedback('Não foi possível salvar a foto nesse navegador.');
      }
    };

    leitor.readAsDataURL(arquivo);
    e.target.value = '';
  }

  function handleRemoverFoto() {
    if (!carregado) return;

    try {
      localStorage.removeItem(STORAGE_KEY_AVATAR);
      setFotoPerfil('');

      window.dispatchEvent(
        new Event('spawnpoint:avatar-atualizado')
      );

      mostrarFeedback('Foto removida. Voltando para a inicial do jogador.');
    } catch {
      mostrarFeedback('Não foi possível remover a foto.');
    }
  }

  function handleSalvarPerfil(e) {
    e.preventDefault();

    if (!carregado) return;

    const dados = {
      apelido: apelido.trim() || nomeBase,
      focoGeek,
      zonaFortaleza
    };

    try {
      localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(dados));
      setApelido(dados.apelido);
      mostrarFeedback('Preferências do jogador salvas.');
    } catch {
      mostrarFeedback('Não foi possível salvar as preferências.');
    }
  }

  function handleAdicionarFavorito(e) {
    e.preventDefault();

    if (!carregado) return;

    const valor = novoFavorito.trim();

    if (!valor) return;

    const atualizada = [...favoritos, valor];

    try {
      localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(atualizada));
      setFavoritos(atualizada);
      setNovoFavorito('');
      mostrarFeedback('Ponto ou loja adicionado aos favoritos.');
    } catch {
      mostrarFeedback('Não foi possível salvar o favorito.');
    }
  }

  function handleRemoverFavorito(indice) {
    if (!carregado) return;

    const atualizada = favoritos.filter((_, idx) => idx !== indice);

    try {
      localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(atualizada));
      setFavoritos(atualizada);
      mostrarFeedback('Favorito removido.');
    } catch {
      mostrarFeedback('Não foi possível remover o favorito.');
    }
  }

  function handleAdicionarEvento(e) {
    e.preventDefault();

    if (!carregado) return;

    const valor = novoEvento.trim();

    if (!valor) return;

    const atualizada = [...eventosSalvos, valor];

    try {
      localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(atualizada));
      setEventosSalvos(atualizada);
      setNovoEvento('');
      mostrarFeedback('Evento salvo na sua lista.');
    } catch {
      mostrarFeedback('Não foi possível salvar o evento.');
    }
  }

  function handleRemoverEvento(indice) {
    if (!carregado) return;

    const atualizada = eventosSalvos.filter((_, idx) => idx !== indice);

    try {
      localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(atualizada));
      setEventosSalvos(atualizada);
      mostrarFeedback('Evento removido da lista.');
    } catch {
      mostrarFeedback('Não foi possível remover o evento.');
    }
  }

  function handleSolicitarSaida() {
    window.dispatchEvent(
      new Event('spawnpoint:confirmar-saida')
    );
  }

  const inicialAvatar =
    (apelido || nomeBase).trim().charAt(0).toUpperCase() || 'P';

  const eventosInscritos = inscricoes.map((inscricao) => {
    const id = typeof inscricao === 'object'
      ? inscricao?.eventoId ?? inscricao?.id
      : inscricao;

    const evento = eventosPublicos.find(
      (item) => String(item.id) === String(id)
    );

    return { id, evento };
  });

  if (!carregado) {
    return (
      <>
        <BarraNavegacao />
        <main className="perfil-page">
          <div className="perfil-container">
            <p>Carregando perfil...</p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <BarraNavegacao />

      <main className="perfil-page">
        <div className="perfil-container">
          <section className="perfil-hero">
            <div className="perfil-identidade">
              <div className="perfil-avatar-bloco">
                <div className="perfil-avatar-frame">
                  {fotoPerfil ? (
                    <img
                      src={fotoPerfil}
                      alt={`Foto de perfil de ${apelido || nomeBase}`}
                      className="perfil-avatar-img"
                    />
                  ) : (
                    inicialAvatar
                  )}
                </div>

                <input
                  ref={inputFotoRef}
                  type="file"
                  accept="image/*"
                  onChange={handleEscolherFoto}
                  style={{ display: 'none' }}
                />

                <div className="perfil-foto-acoes">
                  <button
                    type="button"
                    className="perfil-btn-foto"
                    onClick={() => inputFotoRef.current?.click()}
                  >
                    {fotoPerfil ? 'Trocar foto' : 'Adicionar foto'}
                  </button>

                  {fotoPerfil && (
                    <button
                      type="button"
                      className="perfil-btn-foto-remover"
                      onClick={handleRemoverFoto}
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="perfil-badge">
                  Jogador · SpawnPoint Fortaleza
                </span>

                <h1>{apelido || nomeBase}</h1>

                <p className="perfil-email">
                  {user?.email || 'Conta ativa no SpawnPoint Fortaleza'}
                </p>

                <div className="perfil-meta-linha">
                  <span className="perfil-tag-foco">{focoGeek}</span>
                  <span className="perfil-tag-zona">{zonaFortaleza}</span>
                </div>
              </div>
            </div>

            <div
              className="perfil-acoes-topo"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: '16px',
                marginLeft: 'auto'
              }}
            >
              <button
                type="button"
                className="perfil-btn-sair-conta"
                onClick={handleSolicitarSaida}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: '44px',
                  padding: '12px 20px',
                  border: '1px solid #ff7a00',
                  borderRadius: '8px',
                  background: 'rgba(255, 122, 0, 0.12)',
                  color: '#ffb278',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                SAIR DA CONTA
              </button>

              <div
                className="perfil-acoes-atalhos"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <button
                  type="button"
                  className="perfil-btn-primario"
                  onClick={() => navigate('/mapa')}
                >
                  Abrir Mapa
                </button>

                <button
                  type="button"
                  className="perfil-btn-secundario"
                  onClick={() => navigate('/eventos')}
                >
                  Ver Eventos
                </button>
              </div>
            </div>
          </section>

          <section className="perfil-resumo-rapido">
            <article className="perfil-mini-card">
              <span>Locais favoritos</span>
              <strong>{favoritos.length}</strong>
            </article>

            <article className="perfil-mini-card">
              <span>Eventos salvos</span>
              <strong>{eventosSalvos.length}</strong>
            </article>

            <article className="perfil-mini-card">
              <span>Eventos inscritos</span>
              <strong>
                {carregandoInscricoes ? '...' : inscricoes.length}
              </strong>
            </article>

            <article className="perfil-mini-card">
              <span>Posto</span>
              <strong>Player</strong>
            </article>
          </section>

          {aviso && (
            <div className="perfil-feedback" role="status">
              {aviso}
            </div>
          )}

          <section className="perfil-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap'
              }}
            >
              <div>
                <h2>Meus Eventos Inscritos</h2>
                <p>
                  Eventos em que você confirmou sua inscrição no SpawnPoint.
                </p>
              </div>

              <button
                type="button"
                className="perfil-btn-secundario"
                onClick={carregarInscricoes}
                disabled={carregandoInscricoes}
              >
                {carregandoInscricoes ? 'Atualizando...' : 'Atualizar inscrições'}
              </button>
            </div>

            {erroInscricoes && (
              <div className="perfil-feedback" role="alert">
                {erroInscricoes}
              </div>
            )}

            {carregandoInscricoes ? (
              <p>Consultando suas inscrições...</p>
            ) : eventosInscritos.length === 0 ? (
              <p>Você ainda não possui inscrições em eventos.</p>
            ) : (
              <ul className="perfil-lista">
                {eventosInscritos.map(({ id, evento }, indice) => {
                  const titulo = evento
                    ? obterTituloEvento(evento)
                    : `Evento #${id}`;

                  const data = evento
                    ? formatarDataEvento(obterDataEvento(evento))
                    : '';

                  const local = evento
                    ? obterLocalEvento(evento)
                    : '';

                  return (
                    <li
                      key={`${id}-${indice}`}
                      className="perfil-lista-item"
                    >
                      <div>
                        <strong>{titulo}</strong>

                        {(data || local) && (
                          <div
                            style={{
                              color: '#aaa',
                              fontSize: '13px',
                              marginTop: '5px'
                            }}
                          >
                            {[data, local].filter(Boolean).join(' · ')}
                          </div>
                        )}

                        {!evento && (
                          <div
                            style={{
                              color: '#aaa',
                              fontSize: '13px',
                              marginTop: '5px'
                            }}
                          >
                            Inscrição confirmada. Detalhes indisponíveis
                            na listagem pública.
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        className="perfil-btn-secundario"
                        onClick={() => navigate('/eventos')}
                      >
                        Ver eventos
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="perfil-grid">
            <form className="perfil-card" onSubmit={handleSalvarPerfil}>
              <h2>Dados e Preferências</h2>

              <p>
                Escolha seu apelido, estilo de jogo e região de Fortaleza
                que você costuma frequentar.
              </p>

              <div className="perfil-campo">
                <label htmlFor="perfil-apelido">
                  Nome de exibição / Nickname
                </label>

                <input
                  id="perfil-apelido"
                  type="text"
                  value={apelido}
                  onChange={(e) => setApelido(e.target.value)}
                  placeholder="Seu nickname ou nome"
                />
              </div>

              <div className="perfil-campo">
                <label htmlFor="perfil-foco">Interesse principal</label>

                <select
                  id="perfil-foco"
                  value={focoGeek}
                  onChange={(e) => setFocoGeek(e.target.value)}
                >
                  <option value="TCG & Jogos de Tabuleiro">
                    TCG & Jogos de Tabuleiro
                  </option>
                  <option value="Console & FGC">
                    Console & FGC
                  </option>
                  <option value="RPG & Cultura Geek">
                    RPG & Cultura Geek
                  </option>
                  <option value="Eventos & Campeonatos">
                    Eventos & Campeonatos
                  </option>
                </select>
              </div>

              <div className="perfil-campo">
                <label htmlFor="perfil-zona">
                  Região de preferência
                </label>

                <select
                  id="perfil-zona"
                  value={zonaFortaleza}
                  onChange={(e) => setZonaFortaleza(e.target.value)}
                >
                  <option value="Aldeota & Meireles">
                    Aldeota & Meireles
                  </option>
                  <option value="Centro & Benfica">
                    Centro & Benfica
                  </option>
                  <option value="Sul & Edson Queiroz">
                    Sul & Edson Queiroz
                  </option>
                  <option value="Toda Fortaleza">
                    Toda Fortaleza
                  </option>
                </select>
              </div>

              <button
                type="submit"
                className="perfil-btn-primario"
              >
                Salvar preferências
              </button>
            </form>

            <div className="perfil-card">
              <h2>Lojas e Pontos Favoritos</h2>

              <p>
                Guarde lugares de Fortaleza que você quer revisitar no mapa.
              </p>

              <form
                className="perfil-campo"
                onSubmit={handleAdicionarFavorito}
              >
                <label htmlFor="novo-favorito">
                  Adicionar loja ou ponto
                </label>

                <input
                  id="novo-favorito"
                  type="text"
                  value={novoFavorito}
                  onChange={(e) => setNovoFavorito(e.target.value)}
                  placeholder="Ex.: Taverna Geek — Aldeota"
                />

                <button
                  type="submit"
                  className="perfil-btn-secundario"
                >
                  Adicionar favorito
                </button>
              </form>

              <ul className="perfil-lista">
                {favoritos.length === 0 ? (
                  <li className="perfil-lista-item">
                    <span>Nenhum favorito salvo ainda.</span>
                  </li>
                ) : (
                  favoritos.map((item, idx) => {
                    const tituloItem =
                      typeof item === 'string'
                        ? item
                        : item?.nome || 'Local favorito';

                    const detalheItem =
                      typeof item === 'object' && item?.nicho
                        ? `${item.nicho}${
                            item.endereco ? ` · ${item.endereco}` : ''
                          }`
                        : '';

                    return (
                      <li
                        key={`${tituloItem}-${idx}`}
                        className="perfil-lista-item"
                      >
                        <div>
                          <strong>{tituloItem}</strong>

                          {detalheItem && (
                            <div
                              style={{
                                fontSize: 13,
                                color: '#aaa',
                                marginTop: 2
                              }}
                            >
                              {detalheItem}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          className="perfil-btn-remover"
                          onClick={() => handleRemoverFavorito(idx)}
                        >
                          Remover
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>

            <div className="perfil-card">
              <h2>Eventos de Interesse</h2>

              <p>
                Anote os campeonatos e encontros que você não quer perder.
              </p>

              <form
                className="perfil-campo"
                onSubmit={handleAdicionarEvento}
              >
                <label htmlFor="novo-evento">
                  Adicionar evento
                </label>

                <input
                  id="novo-evento"
                  type="text"
                  value={novoEvento}
                  onChange={(e) => setNovoEvento(e.target.value)}
                  placeholder="Ex.: Torneio de sábado à tarde"
                />

                <button
                  type="submit"
                  className="perfil-btn-secundario"
                >
                  Salvar evento
                </button>
              </form>

              <ul className="perfil-lista">
                {eventosSalvos.length === 0 ? (
                  <li className="perfil-lista-item">
                    <span>Nenhum evento salvo ainda.</span>
                  </li>
                ) : (
                  eventosSalvos.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="perfil-lista-item"
                    >
                      <span>{item}</span>

                      <button
                        type="button"
                        className="perfil-btn-remover"
                        onClick={() => handleRemoverEvento(idx)}
                      >
                        Remover
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>

          <SegurancaConta />
        </div>
      </main>
    </>
  );
}
