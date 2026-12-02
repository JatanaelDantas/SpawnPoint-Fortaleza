
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { carregarPreferenciasLojista, EVENTO_PREFERENCIAS_LOJISTA } from '../../utils/preferenciasLojista';
import { buscarMeuEstabelecimento } from '../../services/estabelecimentos';
import { listarMeusEventos, criarEvento, atualizarEvento, excluirEvento } from '../../services/eventos';
import './MeusEventos.css';

const VAZIO = {
  jogo: '',
  formato: '',
  vagas: '',
  data: '',
  hora: '',
  regras: '',
  premiacao: ''
};

const FORMATOS = ['Presencial', 'Semipresencial'];

const dataBR = (valor) => valor
  ? valor.slice(0, 10).split('-').reverse().join('/')
  : '';

function Icone({ tipo }) {
  const icones = {
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    map: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    edit: <><path d="M12 20h9" /><path d="m16 4 4 4-11 11-5 1 1-5L16 4Z" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 10v7M14 10v7" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="m15 18-6-6 6-6" />,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" /></>
  };

  return (
    <svg
      width="18"
      height="18"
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

function Campo({ label, ...props }) {
  return (
    <label className="me-form-group">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}

function SeletorFormato({ valor, onChange, disabled }) {
  return (
    <div
      className="me-form-group"
      role="group"
      aria-label="Formato do evento"
    >
      <span>Formato do evento *</span>

      <div className="me-formato-opcoes">
        {FORMATOS.map((formato) => {
          const selecionado = valor === formato;

          return (
            <button
              key={formato}
              type="button"
              className={`me-formato-opcao ${selecionado ? 'selecionado' : ''}`}
              aria-pressed={selecionado}
              disabled={disabled}
              onClick={() => onChange(formato)}
            >
              <span className="me-formato-opcao-titulo">
                <span className="me-formato-opcao-indicador" />
                {formato}
              </span>

              <span className="me-formato-opcao-descricao">
                {formato === 'Presencial'
                  ? 'Atividades no estabelecimento'
                  : 'Atividades no local e online'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function MeusEventos() {
  const { user } = useAuth();
  const identificador = user?.id ?? user?.email ?? null;

  const [preferencias, setPreferencias] = useState(
    () => carregarPreferenciasLojista(user)
  );

  const [estabelecimento, setEstabelecimento] = useState(null);
  const [falhaLocal, setFalhaLocal] = useState(false);
  const [eventos, setEventos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [view, setView] = useState('list');
  const [form, setForm] = useState({ ...VAZIO });
  const [editandoId, setEditandoId] = useState(null);
  const [excluindoId, setExcluindoId] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const atualizar = () => {
      setPreferencias(carregarPreferenciasLojista(user));
    };

    atualizar();

    window.addEventListener(EVENTO_PREFERENCIAS_LOJISTA, atualizar);

    return () => {
      window.removeEventListener(EVENTO_PREFERENCIAS_LOJISTA, atualizar);
    };
  }, [identificador]);

  useEffect(() => {
    let ativo = true;

    Promise.allSettled([
      buscarMeuEstabelecimento(),
      listarMeusEventos()
    ])
      .then(([resultadoLocal, resultadoEventos]) => {
        if (!ativo) return;

        if (resultadoLocal.status === 'fulfilled') {
          setEstabelecimento(resultadoLocal.value);
        } else {
          setFalhaLocal(true);
        }

        if (resultadoEventos.status === 'fulfilled') {
          setEventos(resultadoEventos.value);
        }

        const falhas = [resultadoLocal, resultadoEventos]
          .filter((resultado) => resultado.status === 'rejected')
          .map((resultado) => resultado.reason);

        if (falhas.length) {
          const semPermissao = falhas.some((falha) =>
            falha.status === 401 || falha.status === 403
          );

          setErro(
            semPermissao
              ? 'Sua sessão foi recusada pelo servidor. Saia e entre novamente com a conta lojista.'
              : falhas[0].message
          );
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  const atualizarCampo = (evento) => {
    setForm((atual) => ({
      ...atual,
      [evento.target.name]: evento.target.value
    }));

    setErro('');
  };

  const atualizarFormato = (formato) => {
    setForm((atual) => ({
      ...atual,
      formato
    }));

    setErro('');
  };

  const abrirCriacao = () => {
    setForm({ ...VAZIO });
    setEditandoId(null);
    setExcluindoId(null);
    setErro('');
    setAviso('');
    setView('form');
  };

  const abrirEdicao = (evento) => {
    setForm({
      jogo: evento.jogo || '',
      formato: evento.formato || '',
      vagas: String(evento.vagas ?? ''),
      data: evento.dataHora?.slice(0, 10) || '',
      hora: evento.dataHora?.slice(11, 16) || '',
      regras: evento.regras || '',
      premiacao: evento.premiacao || ''
    });

    setEditandoId(evento.id);
    setExcluindoId(null);
    setErro('');
    setAviso('');
    setView('form');
  };

  const voltarParaLista = () => {
    setView('list');
    setEditandoId(null);
    setErro('');
  };

  const salvarEvento = async (evento) => {
    evento.preventDefault();
    setErro('');

    const vagas = Number(form.vagas);

    if (!estabelecimento) {
      return setErro(
        'Cadastre seu estabelecimento antes de criar eventos.'
      );
    }

    if (
      !form.jogo.trim() ||
      !form.formato.trim() ||
      !form.data ||
      !form.hora
    ) {
      return setErro(
        'Preencha jogo ou atividade, formato, data e horário.'
      );
    }

    if (!FORMATOS.includes(form.formato)) {
      return setErro(
        'Selecione Presencial ou Semipresencial.'
      );
    }

    if (!Number.isInteger(vagas) || vagas < 1) {
      return setErro(
        'Informe um total de vagas maior que zero.'
      );
    }

    const dataHora = `${form.data}T${form.hora}:00`;

    if (!editandoId && new Date(dataHora).getTime() <= Date.now()) {
      return setErro(
        'Informe uma data e horário futuros.'
      );
    }

    setSalvando(true);

    try {
      const dados = {
        jogo: form.jogo.trim(),
        formato: form.formato.trim(),
        vagas,
        regras: form.regras.trim(),
        premiacao: form.premiacao.trim(),
        dataHora
      };

      const salvo = editandoId
        ? await atualizarEvento(editandoId, dados)
        : await criarEvento(dados);

      setEventos((lista) =>
        editandoId
          ? lista.map((item) =>
              item.id === salvo.id ? salvo : item
            )
          : [...lista, salvo]
      );

      setView('list');
      setEditandoId(null);
      setForm({ ...VAZIO });

      setAviso(
        editandoId
          ? 'Evento atualizado.'
          : 'Evento publicado com sucesso.'
      );
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = async (id) => {
    setErro('');
    setSalvando(true);

    try {
      await excluirEvento(id);

      setEventos((lista) =>
        lista.filter((item) => item.id !== id)
      );

      setExcluindoId(null);
      setAviso('Evento excluído do banco de dados.');
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="meus-eventos-container">
      <div className="me-page-header">
        <div>
          <h1>Meus eventos</h1>
          <p>Organize os eventos do seu estabelecimento geek.</p>
        </div>

        {view === 'list' && (
          <button
            type="button"
            className="me-btn-criar"
            disabled={!estabelecimento || carregando || falhaLocal}
            onClick={abrirCriacao}
          >
            <Icone tipo="plus" />
            Criar evento
          </button>
        )}
      </div>

      {!carregando && !falhaLocal && !estabelecimento && (
        <div className="me-alerta-local">
          Cadastre primeiro seu estabelecimento em{' '}
          <strong>Meu estabelecimento</strong>.
        </div>
      )}

      {carregando && (
        <p>Carregando eventos...</p>
      )}

      {erro && (
        <p className="me-mensagem-erro" role="alert">
          {erro}
        </p>
      )}

      {aviso && (
        <p className="me-mensagem-sucesso" role="status">
          {aviso}
        </p>
      )}

      {!carregando && (
        view === 'list' ? (
          <div className="me-lista-view">
            <div className="me-lista-cabecalho">
              <div>
                <h2>Eventos cadastrados</h2>
                <p>{eventos.length} evento(s) publicado(s)</p>
              </div>
            </div>

            {eventos.length === 0 ? (
              <div className="me-empty-state">
                <div className="me-empty-icon">
                  <Icone tipo="calendar" />
                </div>

                <h3>Nenhum evento cadastrado</h3>

                <p>
                  Crie seu primeiro torneio, encontro ou atividade geek.
                </p>

                {estabelecimento && (
                  <button
                    type="button"
                    className="me-btn-criar"
                    onClick={abrirCriacao}
                  >
                    Criar primeiro evento
                  </button>
                )}
              </div>
            ) : (
              <div className="me-eventos-list">
                {[...eventos]
                  .sort((a, b) =>
                    (a.dataHora || '').localeCompare(b.dataHora || '')
                  )
                  .map((evento) => {
                    const ocupadas = evento.vagasOcupadas ?? 0;

                    const restantes = Math.max(
                      0,
                      (evento.vagas ?? 0) - ocupadas
                    );

                    return (
                      <article
                        className="me-evento-card"
                        key={evento.id}
                      >
                        <div className="me-evento-topo">
                          <div className="me-evento-titulo-area">
                            <h3>{evento.jogo}</h3>

                            <span className="me-status-badge">
                              <span className="me-status-dot" />
                              {restantes === 0
                                ? 'Vagas esgotadas'
                                : 'Publicado'}
                            </span>
                          </div>

                          <div className="me-evento-acoes">
                            <button
                              type="button"
                              className="me-btn-editar"
                              onClick={() => abrirEdicao(evento)}
                            >
                              <Icone tipo="edit" />
                              Editar
                            </button>

                            <button
                              type="button"
                              className="me-btn-excluir"
                              disabled={salvando}
                              onClick={() =>
                                preferencias.confirmarExclusoes
                                  ? setExcluindoId(evento.id)
                                  : confirmarExclusao(evento.id)
                              }
                              aria-label={`Excluir ${evento.jogo}`}
                            >
                              <Icone tipo="trash" />
                            </button>
                          </div>
                        </div>

                        <div className="me-evento-detalhes">
                          <span>
                            <Icone tipo="calendar" />
                            {dataBR(evento.dataHora)}
                          </span>

                          <span>
                            <Icone tipo="clock" />
                            {evento.dataHora?.slice(11, 16)}
                          </span>

                          <span>
                            <Icone tipo="map" />
                            {evento.local}
                          </span>

                          <span>
                            <Icone tipo="users" />
                            {ocupadas}/{evento.vagas} inscritos
                          </span>
                        </div>

                        <div className="me-evento-rodape">
                          <span className="me-evento-formato">
                            {evento.formato}
                          </span>

                          <span className="me-evento-jogo">
                            {restantes === 0
                              ? 'Não há vagas'
                              : `${restantes} vagas restantes`}
                          </span>
                        </div>

                        {evento.regras && (
                          <p className="me-evento-descricao">
                            Regras: {evento.regras}
                          </p>
                        )}

                        {evento.premiacao && (
                          <p className="me-evento-descricao">
                            Premiação: {evento.premiacao}
                          </p>
                        )}

                        {excluindoId === evento.id && (
                          <div className="me-confirmar-exclusao">
                            <p>
                              Excluir este evento e cancelar todas as
                              inscrições vinculadas?
                            </p>

                            <div>
                              <button
                                type="button"
                                className="me-confirmar-sim"
                                disabled={salvando}
                                onClick={() =>
                                  confirmarExclusao(evento.id)
                                }
                              >
                                Excluir
                              </button>

                              <button
                                type="button"
                                className="me-confirmar-nao"
                                disabled={salvando}
                                onClick={() => setExcluindoId(null)}
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
              </div>
            )}
          </div>
        ) : (
          <div className="me-form-view">
            <button
              type="button"
              className="me-voltar"
              onClick={voltarParaLista}
            >
              <Icone tipo="arrow" />
              Voltar para meus eventos
            </button>

            <div className="me-form-header">
              <h2>
                {editandoId
                  ? 'Editar evento'
                  : 'Criar novo evento'}
              </h2>

              <p>
                Os dados serão publicados na agenda pública.
              </p>
            </div>

            <div className="me-local-vinculado">
              <Icone tipo="map" />

              <div>
                <span>Estabelecimento vinculado</span>

                <strong>
                  {estabelecimento?.nome}
                  {' · '}
                  {estabelecimento?.endereco}
                </strong>
              </div>
            </div>

            <form
              className="me-evento-form"
              onSubmit={salvarEvento}
            >
              <div className="me-form-grid">
                <div className="me-coluna-inteira">
                  <Campo
                    label="Jogo ou atividade *"
                    name="jogo"
                    value={form.jogo}
                    onChange={atualizarCampo}
                    placeholder="Ex.: Pokémon TCG, RPG de mesa"
                    required
                    maxLength={120}
                    disabled={salvando}
                  />
                </div>

                <div className="me-coluna-inteira">
                  <SeletorFormato
                    valor={form.formato}
                    onChange={atualizarFormato}
                    disabled={salvando}
                  />
                </div>

                <Campo
                  label="Data *"
                  type="date"
                  name="data"
                  value={form.data}
                  onChange={atualizarCampo}
                  required
                  disabled={salvando}
                />

                <Campo
                  label="Horário *"
                  type="time"
                  name="hora"
                  value={form.hora}
                  onChange={atualizarCampo}
                  required
                  disabled={salvando}
                />

                <div className="me-coluna-inteira">
                  <Campo
                    label="Total de vagas *"
                    type="number"
                    name="vagas"
                    min="1"
                    step="1"
                    value={form.vagas}
                    onChange={atualizarCampo}
                    required
                    disabled={salvando}
                  />
                </div>

                {editandoId && (
                  <div className="me-coluna-inteira">
                    <div className="me-form-group">
                      <span>Vagas ocupadas</span>

                      <strong>
                        {eventos.find(
                          (evento) => evento.id === editandoId
                        )?.vagasOcupadas ?? 0}
                        {' inscrições confirmadas'}
                      </strong>
                    </div>
                  </div>
                )}

                <label className="me-form-group me-coluna-inteira">
                  <span>Regras (opcional)</span>

                  <textarea
                    name="regras"
                    value={form.regras}
                    onChange={atualizarCampo}
                    rows={4}
                    maxLength={3000}
                    disabled={salvando}
                    placeholder="Informe as regras e orientações para participantes"
                  />
                </label>

                <div className="me-coluna-inteira">
                  <Campo
                    label="Premiação (opcional)"
                    name="premiacao"
                    value={form.premiacao}
                    onChange={atualizarCampo}
                    maxLength={300}
                    disabled={salvando}
                    placeholder="Ex.: Troféu ou brindes"
                  />
                </div>
              </div>

              <div className="me-form-actions">
                <button
                  type="submit"
                  disabled={salvando}
                  className="me-btn-salvar"
                >
                  {salvando
                    ? 'Salvando...'
                    : editandoId
                      ? 'Salvar alterações'
                      : 'Publicar evento'}
                </button>

                <button
                  type="button"
                  className="me-btn-cancelar"
                  disabled={salvando}
                  onClick={voltarParaLista}
                >
                  Cancelar
                </button>
              </div>

              <p className="me-form-nota">
                As vagas ocupadas são atualizadas automaticamente
                pelas inscrições dos jogadores.
              </p>
            </form>
          </div>
        )
      )}
    </div>
  );
}
