import { useEffect, useState } from 'react';
import {
  buscarMinhaAvaliacao,
  salvarAvaliacao
} from '../services/avaliacoes';

const estilos = {
  fundo: {
    position: 'fixed',
    inset: 0,
    zIndex: 3000,
    background: 'rgba(0, 0, 0, 0.78)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modal: {
    width: '100%',
    maxWidth: 460,
    background: '#1c1921',
    border: '1px solid #393039',
    borderRadius: 18,
    padding: 26,
    color: '#fff',
    boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
  },
  topo: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12
  },
  titulo: {
    margin: 0,
    fontSize: 22,
    fontWeight: 700
  },
  subtitulo: {
    color: '#a9a4ad',
    fontSize: 14,
    marginTop: 8
  },
  fechar: {
    border: 0,
    background: 'transparent',
    color: '#aaa',
    fontSize: 26,
    cursor: 'pointer'
  },
  estrelas: {
    display: 'flex',
    justifyContent: 'center',
    gap: 8,
    margin: '25px 0 10px'
  },
  estrela: {
    border: 0,
    background: 'transparent',
    fontSize: 39,
    cursor: 'pointer',
    padding: 2
  },
  nota: {
    textAlign: 'center',
    color: '#ff9a3d',
    fontSize: 14,
    minHeight: 22
  },
  label: {
    display: 'block',
    fontSize: 14,
    fontWeight: 600,
    marginTop: 24,
    marginBottom: 10
  },
  textarea: {
    width: '100%',
    minHeight: 125,
    resize: 'vertical',
    boxSizing: 'border-box',
    borderRadius: 10,
    padding: 13,
    background: '#101014',
    border: '1px solid #403741',
    color: '#fff',
    fontSize: 14,
    fontFamily: 'inherit',
    outlineColor: '#ff7a00'
  },
  contador: {
    textAlign: 'right',
    color: '#aaa',
    fontSize: 12,
    marginTop: 6
  },
  erro: {
    color: '#ff7777',
    fontSize: 13,
    marginTop: 12
  },
  botao: {
    width: '100%',
    marginTop: 20,
    padding: 14,
    border: 0,
    borderRadius: 10,
    background: '#ff7a00',
    color: '#111',
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer'
  }
};

const textosNotas = [
  '',
  'Muito ruim',
  'Ruim',
  'Regular',
  'Bom',
  'Excelente'
];

export default function ModalAvaliacao({
  estabelecimento,
  aoFechar,
  aoSalvar
}) {
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState(false);

  useEffect(() => {
    if (!estabelecimento?.id) return;

    let ativo = true;

    buscarMinhaAvaliacao(estabelecimento.id)
      .then((avaliacao) => {
        if (!ativo) return;

        setNota(avaliacao.nota);
        setComentario(avaliacao.comentario || '');
        setEditando(true);
      })
      .catch((falha) => {
        if (!ativo) return;

        if (falha.status !== 404) {
          setErro(
            falha.message || 'Não foi possível carregar sua avaliação.'
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [estabelecimento?.id]);

  useEffect(() => {
    const aoPressionarTecla = (evento) => {
      if (evento.key === 'Escape' && !salvando) {
        aoFechar();
      }
    };

    window.addEventListener('keydown', aoPressionarTecla);

    return () => {
      window.removeEventListener('keydown', aoPressionarTecla);
    };
  }, [aoFechar, salvando]);

  const enviar = async (evento) => {
    evento.preventDefault();

    if (nota < 1 || nota > 5) {
      setErro('Selecione uma nota de 1 a 5 estrelas.');
      return;
    }

    setSalvando(true);
    setErro('');

    try {
      const avaliacao = await salvarAvaliacao(
        estabelecimento.id,
        {
          nota,
          comentario: comentario.trim()
        }
      );

      aoSalvar(avaliacao);
    } catch (falha) {
      setErro(falha.message || 'Não foi possível salvar a avaliação.');
    } finally {
      setSalvando(false);
    }
  };

  if (!estabelecimento) return null;

  return (
    <div
      style={estilos.fundo}
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !salvando) {
          aoFechar();
        }
      }}
    >
      <div
        style={estilos.modal}
        role="dialog"
        aria-modal="true"
        aria-label={`Avaliar ${estabelecimento.nome}`}
      >
        <div style={estilos.topo}>
          <div>
            <h2 style={estilos.titulo}>
              {editando ? 'Editar avaliação' : 'Avaliar estabelecimento'}
            </h2>
            <p style={estilos.subtitulo}>
              {estabelecimento.nome}
            </p>
          </div>

          <button
            type="button"
            style={estilos.fechar}
            onClick={aoFechar}
            disabled={salvando}
            aria-label="Fechar avaliação"
          >
            ×
          </button>
        </div>

        {carregando ? (
          <p style={estilos.subtitulo}>
            Carregando avaliação...
          </p>
        ) : (
          <form onSubmit={enviar}>
            <div style={estilos.estrelas}>
              {[1, 2, 3, 4, 5].map((valor) => (
                <button
                  key={valor}
                  type="button"
                  style={{
                    ...estilos.estrela,
                    color: valor <= nota ? '#ff9a00' : '#55515b'
                  }}
                  onClick={() => setNota(valor)}
                  aria-label={`${valor} estrela${valor > 1 ? 's' : ''}`}
                  aria-pressed={nota === valor}
                >
                  ★
                </button>
              ))}
            </div>

            <div style={estilos.nota}>
              {textosNotas[nota] || 'Selecione sua nota'}
            </div>

            <label htmlFor="comentario-avaliacao" style={estilos.label}>
              Conte como foi sua experiência
            </label>

            <textarea
              id="comentario-avaliacao"
              style={estilos.textarea}
              value={comentario}
              onChange={(evento) => setComentario(evento.target.value)}
              maxLength={1000}
              placeholder="O que você achou do estabelecimento?"
              disabled={salvando}
            />

            <div style={estilos.contador}>
              {comentario.length}/1000
            </div>

            {erro && (
              <p role="alert" style={estilos.erro}>
                {erro}
              </p>
            )}

            <button
              type="submit"
              style={{
                ...estilos.botao,
                opacity: salvando ? 0.65 : 1
              }}
              disabled={salvando}
            >
              {salvando
                ? 'Salvando...'
                : editando
                  ? 'Atualizar avaliação'
                  : 'Publicar avaliação'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}