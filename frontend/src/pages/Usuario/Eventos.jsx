
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import BarraNavegacao from '../../components/BarraNavegacao';
import {
  listarEventosPublicos,
  listarMinhasInscricoes,
  inscreverEvento,
  cancelarInscricao
} from '../../services/eventos';
import './Eventos.css';

function formatarData(dataHora) {
  if (!dataHora) return 'Data a confirmar';
  const [data, hora] = dataHora.split('T');
  return `${data.split('-').reverse().join('/')} às ${hora.slice(0, 5)}`;
}

export default function Eventos() {
  const [eventos, setEventos] = useState([]);
  const [inscricoes, setInscricoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [verificando, setVerificando] = useState(false);
  const [processandoId, setProcessandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const { user, isAuthenticated, logout, requireAuth } = useAuth();

  useEffect(() => {
    let ativo = true;

    listarEventosPublicos()
      .then((dados) => {
        if (ativo) setEventos(dados);
      })
      .catch((falha) => {
        if (ativo) setErro(falha.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    let ativo = true;

    if (!isAuthenticated || user?.tipo !== 'USER') {
      setInscricoes([]);
      setVerificando(false);
      return;
    }

    setVerificando(true);

    listarMinhasInscricoes()
      .then((ids) => {
        if (ativo) setInscricoes(ids);
      })
      .catch((falha) => {
        if (ativo) setErro(falha.message);
      })
      .finally(() => {
        if (ativo) setVerificando(false);
      });

    return () => { ativo = false; };
  }, [isAuthenticated, user?.tipo]);

  const alterarInscricao = async (evento) => {
    if (!isAuthenticated) {
      requireAuth(() => {});
      return;
    }

    if (user?.tipo !== 'USER') {
      setErro('Apenas contas de jogador podem se inscrever em eventos.');
      return;
    }

    const inscrito = inscricoes.includes(evento.id);
    setProcessandoId(evento.id);
    setErro('');
    setAviso('');

    try {
      const atualizado = inscrito
        ? await cancelarInscricao(evento.id)
        : await inscreverEvento(evento.id);

      setEventos((lista) => lista.map((item) =>
        item.id === evento.id ? atualizado : item
      ));

      setInscricoes((lista) => inscrito
        ? lista.filter((id) => id !== evento.id)
        : [...lista, evento.id]
      );

      setAviso(inscrito
        ? `Sua inscrição em ${evento.jogo} foi cancelada.`
        : `Sua vaga em ${evento.jogo} foi reservada com sucesso!`);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setProcessandoId(null);
    }
  };

  return (
    <div style={{ backgroundColor: '#121212', minHeight: '100vh' }}>
      <BarraNavegacao logado={isAuthenticated} handleLogout={logout} />

      <div className="page-container">
        <header className="page-header">
          <span className="subtitle">AGENDA DA COMUNIDADE</span>
          <h1 className="title">EVENTOS</h1>
          <p className="description">
            Encontros, torneios e campeonatos da comunidade geek de Fortaleza.
          </p>
        </header>

        {erro && <p role="alert" style={{ color: '#ff6b6b' }}>{erro}</p>}
        {aviso && <p role="status" style={{ color: '#1dd1a1' }}>{aviso}</p>}

        {carregando ? (
          <div className="empty-state">Carregando eventos...</div>
        ) : eventos.length === 0 ? (
          <div className="empty-state">Nenhum evento programado no momento.</div>
        ) : (
          <div className="eventos-grid">
            {eventos.map((evento) => {
              const ocupadas = evento.vagasOcupadas ?? 0;
              const restantes = Math.max(0, (evento.vagas ?? 0) - ocupadas);
              const inscrito = inscricoes.includes(evento.id);
              const iniciado = !evento.dataHora ||
                new Date(evento.dataHora).getTime() <= Date.now();
              const lotado = restantes === 0;

              return (
                <div
                  key={evento.id}
                  className="evento-card"
                  style={{ borderLeftColor: '#ff6b00' }}
                >
                  <div className="evento-info">
                    <span
                      className="evento-categoria"
                      style={{ color: inscrito ? '#1dd1a1' : lotado ? '#ff6b6b' : '#ff9f43' }}
                    >
                      {inscrito ? 'VOCÊ ESTÁ INSCRITO' : lotado ? 'VAGAS ESGOTADAS' : 'INSCRIÇÕES ABERTAS'}
                    </span>

                    <h2 className="evento-titulo">{evento.jogo}</h2>
                    <h3 className="evento-subtitulo">{evento.formato}</h3>

                    <div className="evento-detalhes" style={{ flexWrap: 'wrap' }}>
                      <span>🕒 {formatarData(evento.dataHora)}</span>
                      <span>📍 {evento.local}</span>
                      <span>👥 {ocupadas}/{evento.vagas} vagas ocupadas</span>
                    </div>

                    {evento.endereco && (
                      <p><strong>Endereço:</strong> {evento.endereco}</p>
                    )}

                    {evento.regras && (
                      <p style={{ whiteSpace: 'pre-wrap' }}>
                        <strong>Regras:</strong> {evento.regras}
                      </p>
                    )}

                    {evento.premiacao && (
                      <p><strong>Premiação:</strong> {evento.premiacao}</p>
                    )}

                    {lotado && !inscrito && (
                      <p style={{ color: '#ff9f43' }}>
                        Não há vagas para participantes. O evento continua visível para quem quiser acompanhar.
                      </p>
                    )}
                  </div>

                  <div className="evento-footer">
                    <span className="evento-preco" style={{ fontSize: '0.9rem' }}>
                      {iniciado ? 'EVENTO INICIADO' :
                        lotado ? 'NÃO HÁ VAGAS' : `${restantes} VAGAS RESTANTES`}
                    </span>

                    <div className="evento-acoes">
                      <button
                        type="button"
                        className={inscrito ? 'btn-interesse' : 'btn-participar'}
                        onClick={() => alterarInscricao(evento)}
                        disabled={
                          verificando ||
                          processandoId === evento.id ||
                          iniciado ||
                          (lotado && !inscrito)
                        }
                      >
                        {processandoId === evento.id
                          ? 'Processando...'
                          : inscrito
                            ? iniciado ? 'Inscrição confirmada' : 'Cancelar participação'
                            : iniciado ? 'Inscrições encerradas'
                              : lotado ? 'Não há vagas'
                                : 'Confirmar participação'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
