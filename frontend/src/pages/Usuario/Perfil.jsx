import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BarraNavegacao from '../../components/BarraNavegacao';
import './Perfil.css';

const STORAGE_KEY_PREFS = 'spawnpoint_perfil_prefs';
const STORAGE_KEY_FAVS = 'spawnpoint_perfil_favoritos';
const STORAGE_KEY_EVENTS = 'spawnpoint_perfil_eventos';
const STORAGE_KEY_AVATAR = 'spawnpoint_perfil_avatar';

export default function Perfil() {
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const inputFotoRef = useRef(null);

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

  const [novoFavorito, setNovoFavorito] = useState('');
  const [favoritos, setFavoritos] = useState([]);

  const [novoEvento, setNovoEvento] = useState('');
  const [eventosSalvos, setEventosSalvos] = useState([]);

  useEffect(() => {
    setApelido(nomeBase);
  }, [nomeBase]);

  useEffect(() => {
    try {
      const prefsSalvas = JSON.parse(localStorage.getItem(STORAGE_KEY_PREFS) || 'null');
      if (prefsSalvas) {
        if (prefsSalvas.apelido) setApelido(prefsSalvas.apelido);
        if (prefsSalvas.focoGeek) setFocoGeek(prefsSalvas.focoGeek);
        if (prefsSalvas.zonaFortaleza) setZonaFortaleza(prefsSalvas.zonaFortaleza);
      }

      const fotoSalva = localStorage.getItem(STORAGE_KEY_AVATAR);
      if (fotoSalva) setFotoPerfil(fotoSalva);

      const favsSalvos = JSON.parse(localStorage.getItem(STORAGE_KEY_FAVS) || '[]');
      if (Array.isArray(favsSalvos)) setFavoritos(favsSalvos);

      const evSalvos = JSON.parse(localStorage.getItem(STORAGE_KEY_EVENTS) || '[]');
      if (Array.isArray(evSalvos)) setEventosSalvos(evSalvos);
    } catch {
      // Ignora erro de leitura do localStorage
    }
  }, []);

  function mostrarFeedback(texto) {
    setAviso(texto);
    window.clearTimeout(window.__perfilFeedbackTimer);
    window.__perfilFeedbackTimer = window.setTimeout(() => {
      setAviso('');
    }, 3500);
  }

  function handleEscolherFoto(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;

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
      const resultado = typeof leitor.result === 'string' ? leitor.result : '';
      if (!resultado) return;
      try {
        localStorage.setItem(STORAGE_KEY_AVATAR, resultado);
        setFotoPerfil(resultado);
        mostrarFeedback('Foto de perfil atualizada.');
      } catch {
        mostrarFeedback('Não foi possível salvar a foto nesse navegador.');
      }
    };
    leitor.readAsDataURL(arquivo);
    e.target.value = '';
  }

  function handleRemoverFoto() {
    localStorage.removeItem(STORAGE_KEY_AVATAR);
    setFotoPerfil('');
    mostrarFeedback('Foto removida. Voltando para a inicial do jogador.');
  }

  function handleSalvarPerfil(e) {
    e.preventDefault();
    const dados = {
      apelido: apelido.trim() || nomeBase,
      focoGeek,
      zonaFortaleza,
    };
    localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(dados));
    mostrarFeedback('Preferências do jogador salvas.');
  }

  function handleAdicionarFavorito(e) {
    e.preventDefault();
    const valor = novoFavorito.trim();
    if (!valor) return;
    const atualizada = [...favoritos, valor];
    setFavoritos(atualizada);
    localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(atualizada));
    setNovoFavorito('');
    mostrarFeedback('Ponto ou loja adicionado aos favoritos.');
  }

  function handleRemoverFavorito(indice) {
    const atualizada = favoritos.filter((_, idx) => idx !== indice);
    setFavoritos(atualizada);
    localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(atualizada));
  }

  function handleAdicionarEvento(e) {
    e.preventDefault();
    const valor = novoEvento.trim();
    if (!valor) return;
    const atualizada = [...eventosSalvos, valor];
    setEventosSalvos(atualizada);
    localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(atualizada));
    setNovoEvento('');
    mostrarFeedback('Evento salvo na sua lista.');
  }

  function handleRemoverEvento(indice) {
    const atualizada = eventosSalvos.filter((_, idx) => idx !== indice);
    setEventosSalvos(atualizada);
    localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(atualizada));
  }

  const inicialAvatar = (apelido || nomeBase).trim().charAt(0).toUpperCase() || 'P';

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
                <span className="perfil-badge">Jogador · SpawnPoint Fortaleza</span>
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

            <div className="perfil-acoes-topo">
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
              {!isAuthenticated && (
                <button
                  type="button"
                  className="perfil-btn-secundario"
                  onClick={openAuthModal}
                >
                  Entrar na conta
                </button>
              )}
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
              <span>Posto</span>
              <strong>Player</strong>
            </article>
          </section>

          {aviso && (
            <div className="perfil-feedback" role="status">
              {aviso}
            </div>
          )}

          <div className="perfil-grid">
            <form className="perfil-card" onSubmit={handleSalvarPerfil}>
              <h2>Dados e Preferências</h2>
              <p>Escolha seu apelido, estilo de jogo e região de Fortaleza que você costuma frequentar.</p>

              <div className="perfil-campo">
                <label htmlFor="perfil-apelido">Nome de exibição / Nickname</label>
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
                  <option value="TCG & Jogos de Tabuleiro">TCG & Jogos de Tabuleiro</option>
                  <option value="Console & FGC">Console & FGC</option>
                  <option value="RPG & Cultura Geek">RPG & Cultura Geek</option>
                  <option value="Eventos & Campeonatos">Eventos & Campeonatos</option>
                </select>
              </div>

              <div className="perfil-campo">
                <label htmlFor="perfil-zona">Região de preferência</label>
                <select
                  id="perfil-zona"
                  value={zonaFortaleza}
                  onChange={(e) => setZonaFortaleza(e.target.value)}
                >
                  <option value="Aldeota & Meireles">Aldeota & Meireles</option>
                  <option value="Centro & Benfica">Centro & Benfica</option>
                  <option value="Sul & Edson Queiroz">Sul & Edson Queiroz</option>
                  <option value="Toda Fortaleza">Toda Fortaleza</option>
                </select>
              </div>

              <button type="submit" className="perfil-btn-primario">
                Salvar preferências
              </button>
            </form>

            <div className="perfil-card">
              <h2>Lojas e Pontos Favoritos</h2>
              <p>Guarde lugares de Fortaleza que você quer revisitar no mapa.</p>

              <form className="perfil-campo" onSubmit={handleAdicionarFavorito}>
                <label htmlFor="novo-favorito">Adicionar loja ou ponto</label>
                <input
                  id="novo-favorito"
                  type="text"
                  value={novoFavorito}
                  onChange={(e) => setNovoFavorito(e.target.value)}
                  placeholder="Ex.: Taverna Geek — Aldeota"
                />
                <button type="submit" className="perfil-btn-secundario">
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
                      typeof item === 'string' ? item : item?.nome || 'Local favorito';
                    const detalheItem =
                      typeof item === 'object' && item?.nicho
                        ? `${item.nicho}${item.endereco ? ` · ${item.endereco}` : ''}`
                        : '';

                    return (
                      <li key={`${tituloItem}-${idx}`} className="perfil-lista-item">
                        <div>
                          <strong>{tituloItem}</strong>
                          {detalheItem && (
                            <div style={{ fontSize: 13, color: '#aaa', marginTop: 2 }}>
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
              <p>Anote os campeonatos e encontros que você não quer perder.</p>

              <form className="perfil-campo" onSubmit={handleAdicionarEvento}>
                <label htmlFor="novo-evento">Adicionar evento</label>
                <input
                  id="novo-evento"
                  type="text"
                  value={novoEvento}
                  onChange={(e) => setNovoEvento(e.target.value)}
                  placeholder="Ex.: Torneio de sábado à tarde"
                />
                <button type="submit" className="perfil-btn-secundario">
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
                    <li key={`${item}-${idx}`} className="perfil-lista-item">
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
        </div>
      </main>
    </>
  );
}