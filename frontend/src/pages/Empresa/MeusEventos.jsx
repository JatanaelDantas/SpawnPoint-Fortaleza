
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { buscarMeuEstabelecimento } from '../../services/estabelecimentos';
import {
  listarMeusEventos,
  criarEvento,
  atualizarEvento,
  excluirEvento
} from '../../services/eventos';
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

function obterEndereco(estabelecimento) {
  if (!estabelecimento) return '';

  const principal = [
    estabelecimento.rua,
    estabelecimento.numero
  ].filter(Boolean).join(', ');

  const secundario = [
    estabelecimento.bairro,
    estabelecimento.cep
      ? `CEP ${estabelecimento.cep}`
      : ''
  ].filter(Boolean).join(' · ');

  return [
    principal || estabelecimento.endereco,
    secundario
  ].filter(Boolean).join(' · ');
}

export default function MeusEventos() {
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
  const [erroLocal, setErroLocal] = useState('');
  const [erroEventos, setErroEventos] = useState('');
  const [aviso, setAviso] = useState('');
  const [tentativa, setTentativa] = useState(0);

  const tentarNovamente = useCallback(() => {
    setTentativa((atual) => atual + 1);
  }, []);

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      setCarregando(true);
      setFalhaLocal(false);
      setErroLocal('');
      setErroEventos('');
      setErro('');
      setEstabelecimento(null);

      const resultados = await Promise.allSettled([
        buscarMeuEstabelecimento(),
        listarMeusEventos()
      ]);

      if (!ativo) return;

      const [resultadoLocal, resultadoEventos] = resultados;

      if (resultadoLocal.status === 'fulfilled') {
        setEstabelecimento(resultadoLocal.value);
      } else {
        setFalhaLocal(true);
        setErroLocal(
          resultadoLocal.reason?.message ||
          'Não foi possível consultar seu estabelecimento.'
        );
      }

      if (resultadoEventos.status === 'fulfilled') {
        if (Array.isArray(resultadoEventos.value)) {
          setEventos(resultadoEventos.value);
        } else {
          setErroEventos(
            'A API retornou uma lista de eventos inválida.'
          );
        }
      } else {
        setErroEventos(
          resultadoEventos.reason?.message ||
          'Não foi possível carregar seus eventos.'
        );
      }

      setCarregando(false);
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  const atualizarCampo = (evento) => {
    const { name, value } = evento.target;

    setForm((atual) => ({
      ...atual,
      [name]: value
    }));

    setErro('');
  };

  const abrirCriacao = () => {
    if (!estabelecimento || falhaLocal) return;

    setForm({ ...VAZIO });
    setEditandoId(null);
    setErro('');
    setAviso('');
    setView('form');
  };

  const abrirEdicao = (evento) => {
    if (!estabelecimento || falhaLocal) return;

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
    setErro('');
    setAviso('');
    setView('form');
  };

  const salvarEvento = async (evento) => {
    evento.preventDefault();
    setErro('');

    if (salvando) return;

    if (!estabelecimento || falhaLocal) {
      setErro(
        'Cadastre seu estabelecimento antes de criar eventos.'
      );
      return;
    }

    const vagas = Number(form.vagas);

    if (
      !form.jogo.trim() ||
      !form.formato.trim() ||
      !form.data ||
      !form.hora
    ) {
      setErro(
        'Preencha jogo ou atividade, formato, data e horário.'
      );
      return;
    }

    if (!Number.isInteger(vagas) || vagas < 1) {
      setErro(
        'Informe um total de vagas maior que zero.'
      );
      return;
    }

    const eventoAtual = editandoId
      ? eventos.find((item) => item.id === editandoId)
      : null;

    const vagasOcupadas = Number(
      eventoAtual?.vagasOcupadas ?? 0
    );

    if (eventoAtual && vagas < vagasOcupadas) {
      setErro(
        `Este evento já possui ${vagasOcupadas} inscrições confirmadas. O total de vagas não pode ser menor que esse número.`
      );
      return;
    }

    const dataHora = `${form.data}T${form.hora}:00`;
    const horarioEvento = new Date(dataHora).getTime();

    if (Number.isNaN(horarioEvento)) {
      setErro('Informe uma data e horário válidos.');
      return;
    }

    if (!editandoId && horarioEvento <= Date.now()) {
      setErro('Informe uma data e horário futuros.');
      return;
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

      if (salvo?.id) {
        setEventos((lista) => editandoId
          ? lista.map((item) =>
              item.id === editandoId ? salvo : item
            )
          : [...lista, salvo]
        );
      } else {
        const atualizados = await listarMeusEventos();

        if (!Array.isArray(atualizados)) {
          throw new Error(
            'O evento foi salvo, mas não foi possível atualizar a lista.'
          );
        }

        setEventos(atualizados);
      }

      setView('list');
      setEditandoId(null);
      setForm({ ...VAZIO });

      setAviso(editandoId
        ? 'Evento atualizado no banco de dados.'
        : 'Evento publicado com sucesso.'
      );
    } catch (falha) {
      setErro(
        falha.message || 'Não foi possível salvar o evento.'
      );
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = async (id) => {
    if (salvando) return;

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
      setErro(
        falha.message || 'Não foi possível excluir o evento.'
      );
    } finally {
      setSalvando(false);
    }
  };

  const temEstabelecimento = Boolean(estabelecimento?.id);
  const enderecoEstabelecimento = obterEndereco(estabelecimento);

  return (
    <div className="meus-eventos-container">
      <div className="me-page-header">
        <div>
          <h1>Meus eventos</h1>
          <p>
            Organize os eventos do seu estabelecimento geek.
          </p>
        </div>

        {view === 'list' && (
          <button
            type="button"
            className="me-btn-criar"
            disabled={
              !temEstabelecimento ||
              carregando ||
              falhaLocal ||
              salvando
            }
            onClick={abrirCriacao}
          >
            <Icone tipo="plus" />
            Criar evento
          </button>
        )}
      </div>

      {!carregando && !falhaLocal && !temEstabelecimento && (
        <div
          className="me-empty-state"
          style={{
            marginBottom: '28px',
            border: '1px solid rgba(255, 122, 0, 0.3)'
          }}
        >
          <div className="me-empty-icon">
            <Icone tipo="map" />
          </div>

          <h3>Seu estabelecimento ainda não foi cadastrado</h3>

          <p>
            Sua conta comercial já está criada, mas você precisa
            configurar seu estabelecimento antes de publicar eventos.
            Cadastre o endereço, a categoria, a descrição e os horários
            de funcionamento para começar.
          </p>

          <Link
            to="/lojista/meu-estabelecimento"
            className="me-btn-criar"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
              marginTop: '14px'
            }}
          >
            <Icone tipo="plus" />
            Cadastrar estabelecimento
          </Link>
        </div>
      )}

      {carregando && (
        <p role="status">
          Carregando eventos e verificando estabelecimento...
        </p>
      )}

      {!carregando && falhaLocal && (
        <div className="me-empty-state" role="alert">
          <div className="me-empty-icon">
            <Icone tipo="map" />
          </div>

          <h3>Não foi possível verificar seu estabelecimento</h3>

          <p>{erroLocal}</p>

          <button
            type="button"
            className="me-btn-criar"
            onClick={tentarNovamente}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!carregando && erroEventos && (
        <div className="me-empty-state" role="alert">
          <h3>Não foi possível carregar seus eventos</h3>

          <p>{erroEventos}</p>

          <button
            type="button"
            className="me-btn-criar"
            onClick={tentarNovamente}
          >
            Tentar novamente
          </button>
        </div>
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

      {!carregando && !erroEventos && (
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
                  {temEstabelecimento
                    ? 'Crie seu primeiro torneio, encontro ou atividade geek.'
                    : 'Depois de cadastrar seu estabelecimento, você poderá criar torneios, encontros e outras atividades.'}
                </p>

                {temEstabelecimento && !falhaLocal && (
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
                    const ocupadas = Number(
                      evento.vagasOcupadas ?? 0
                    );

                    const restantes = Math.max(
                      0,
                      Number(evento.vagas ?? 0) - ocupadas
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
                              disabled={
                                !temEstabelecimento ||
                                falhaLocal ||
                                salvando
                              }
                              onClick={() => abrirEdicao(evento)}
                            >
                              <Icone tipo="edit" />
                              Editar
                            </button>

                            <button
                              type="button"
                              className="me-btn-excluir"
                              disabled={
                                !temEstabelecimento ||
                                falhaLocal ||
                                salvando
                              }
                              onClick={() =>
                                setExcluindoId(evento.id)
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
                            {evento.dataHora?.slice(11, 16) ||
                              'Horário não informado'}
                          </span>

                          <span>
                            <Icone tipo="map" />
                            {evento.local ||
                              estabelecimento?.nome ||
                              'Local não informado'}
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
                              Excluir este evento e cancelar todas
                              as inscrições vinculadas?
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
                                onClick={() =>
                                  setExcluindoId(null)
                                }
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
              disabled={salvando}
              onClick={() => {
                setView('list');
                setErro('');
              }}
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
                  {estabelecimento?.nome ||
                    'Estabelecimento'}
                  {enderecoEstabelecimento
                    ? ` · ${enderecoEstabelecimento}`
                    : ''}
                </strong>
              </div>
            </div>

            <form
              className="me-evento-form"
              onSubmit={salvarEvento}
            >
              <div className="me-form-grid">
                <Campo
                  label="Jogo ou atividade *"
                  name="jogo"
                  value={form.jogo}
                  onChange={atualizarCampo}
                  placeholder="Ex.: Pokémon TCG, RPG de mesa"
                  required
                  maxLength={120}
                />

                <Campo
                  label="Formato *"
                  name="formato"
                  value={form.formato}
                  onChange={atualizarCampo}
                  placeholder="Ex.: Suíço, eliminatória, encontro casual"
                  required
                  maxLength={100}
                />

                <Campo
                  label="Data *"
                  type="date"
                  name="data"
                  value={form.data}
                  onChange={atualizarCampo}
                  required
                />

                <Campo
                  label="Horário *"
                  type="time"
                  name="hora"
                  value={form.hora}
                  onChange={atualizarCampo}
                  required
                />

                <Campo
                  label="Total de vagas *"
                  type="number"
                  name="vagas"
                  min="1"
                  step="1"
                  value={form.vagas}
                  onChange={atualizarCampo}
                  required
                />

                {editandoId && (
                  <div className="me-form-group">
                    <span>Vagas ocupadas</span>

                    <strong>
                      {eventos.find(
                        (evento) => evento.id === editandoId
                      )?.vagasOcupadas ?? 0} inscrições confirmadas
                    </strong>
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
                    placeholder="Informe as regras e orientações para participantes"
                  />
                </label>

                <Campo
                  label="Premiação (opcional)"
                  name="premiacao"
                  value={form.premiacao}
                  onChange={atualizarCampo}
                  maxLength={300}
                  placeholder="Ex.: Troféu ou brindes"
                />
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
                  onClick={() => {
                    setView('list');
                    setErro('');
                  }}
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
