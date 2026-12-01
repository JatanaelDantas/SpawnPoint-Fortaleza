
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { buscarMeuEstabelecimento } from '../../services/estabelecimentos';
import { listarAvaliacoesMeuEstabelecimento } from '../../services/avaliacoes';
import './Avaliacoes.css';

function formatarData(valor) {
  if (!valor) return 'Data não informada';

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return 'Data não informada';
  }

  return data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function formatarNota(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
}

function Estrelas({ nota, tamanho = 19 }) {
  const valor = Math.max(0, Math.min(5, Number(nota) || 0));

  return (
    <span
      className="av-estrelas"
      role="img"
      aria-label={`${valor} de 5 estrelas`}
    >
      {[1, 2, 3, 4, 5].map((estrela) => (
        <span
          key={estrela}
          style={{
            fontSize: tamanho,
            color: estrela <= valor ? '#ff9a00' : '#514b55'
          }}
        >
          ★
        </span>
      ))}
    </span>
  );
}

function obterLista(dados) {
  if (Array.isArray(dados)) return dados;
  if (Array.isArray(dados?.avaliacoes)) return dados.avaliacoes;
  if (Array.isArray(dados?.content)) return dados.content;

  throw new Error('A API retornou um formato de avaliações inesperado.');
}

function obterDataAvaliacao(avaliacao) {
  return (
    avaliacao.atualizadoEm ||
    avaliacao.dataAtualizacao ||
    avaliacao.criadoEm ||
    avaliacao.dataCriacao ||
    avaliacao.createdAt ||
    null
  );
}

function obterNomeUsuario(avaliacao) {
  const nome = avaliacao.nomeUsuario;

  return typeof nome === 'string' && nome.trim()
    ? nome.trim()
    : 'Jogador';
}

export default function Avaliacoes() {
  const [estabelecimento, setEstabelecimento] = useState(null);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('TODAS');

  const carregarAvaliacoes = useCallback(async () => {
    setCarregando(true);
    setErro('');
    setEstabelecimento(null);
    setAvaliacoes([]);

    try {
      const dadosEstabelecimento = await buscarMeuEstabelecimento();

      if (!dadosEstabelecimento?.id) {
        setEstabelecimento(null);
        return;
      }

      setEstabelecimento(dadosEstabelecimento);

      const dados = await listarAvaliacoesMeuEstabelecimento();
      setAvaliacoes(obterLista(dados));
    } catch (falha) {
      setErro(
        falha.message || 'Não foi possível carregar as avaliações.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarAvaliacoes();
  }, [carregarAvaliacoes]);

  const resumo = useMemo(() => {
    const total = avaliacoes.length;

    const soma = avaliacoes.reduce(
      (acumulado, avaliacao) =>
        acumulado + (Number(avaliacao.nota) || 0),
      0
    );

    const distribuicao = [5, 4, 3, 2, 1].map((nota) => ({
      nota,
      quantidade: avaliacoes.filter(
        (avaliacao) => Number(avaliacao.nota) === nota
      ).length
    }));

    return {
      total,
      media: total > 0 ? soma / total : 0,
      distribuicao
    };
  }, [avaliacoes]);

  const avaliacoesFiltradas = useMemo(() => {
    const lista = filtro === 'TODAS'
      ? avaliacoes
      : avaliacoes.filter(
          (avaliacao) => Number(avaliacao.nota) === Number(filtro)
        );

    return [...lista].sort((a, b) => {
      const dataA = new Date(obterDataAvaliacao(a) || 0).getTime();
      const dataB = new Date(obterDataAvaliacao(b) || 0).getTime();

      return dataB - dataA;
    });
  }, [avaliacoes, filtro]);

  return (
    <div className="av-container">
      <header className="av-header">
        <div>
          <span className="av-eyebrow">
            FEEDBACK DOS JOGADORES
          </span>

          <h1>Avaliações</h1>

          <p>
            Acompanhe as experiências compartilhadas pelos
            jogadores sobre seu estabelecimento.
          </p>
        </div>

        <button
          type="button"
          className="av-atualizar"
          onClick={carregarAvaliacoes}
          disabled={carregando}
        >
          {carregando ? 'Atualizando...' : 'Atualizar avaliações'}
        </button>
      </header>

      {carregando ? (
        <div className="av-estado" role="status">
          <div className="av-spinner" />

          <h2>Carregando avaliações</h2>

          <p>
            Verificando seu estabelecimento e buscando
            as avaliações recebidas.
          </p>
        </div>
      ) : erro ? (
        <div className="av-estado" role="alert">
          <span className="av-estado-icone">!</span>

          <h2>Não foi possível carregar as avaliações</h2>

          <p>{erro}</p>

          <button
            type="button"
            className="av-botao-primario"
            onClick={carregarAvaliacoes}
          >
            Tentar novamente
          </button>
        </div>
      ) : !estabelecimento ? (
        <div className="av-estado av-vazio" role="status">
          <span className="av-vazio-estrela">
            ☆
          </span>

          <h2>Seu estabelecimento ainda não foi cadastrado</h2>

          <p>
            Sua conta comercial já está criada, mas você
            precisa cadastrar seu estabelecimento antes
            de receber avaliações dos jogadores.
          </p>

          <p>
            Informe a categoria, a descrição, os horários
            de funcionamento e o endereço do seu local
            para disponibilizá-lo no radar geek.
          </p>

          <Link
            to="/lojista/meu-estabelecimento"
            className="av-botao-primario"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none'
            }}
          >
            Cadastrar meu estabelecimento
          </Link>
        </div>
      ) : (
        <>
          <section className="av-resumo">
            <div className="av-card av-media-card">
              <span className="av-card-label">
                AVALIAÇÃO GERAL
              </span>

              <div className="av-nota-principal">
                {resumo.total > 0
                  ? formatarNota(resumo.media)
                  : '—'}
                <span>/ 5</span>
              </div>

              <Estrelas
                nota={Math.round(resumo.media)}
                tamanho={25}
              />

              <p>
                {resumo.total === 0
                  ? 'Seu estabelecimento ainda não recebeu avaliações.'
                  : `Baseado em ${resumo.total} ${
                      resumo.total === 1
                        ? 'avaliação'
                        : 'avaliações'
                    }`}
              </p>
            </div>

            <div className="av-card av-total-card">
              <span className="av-card-label">
                TOTAL DE AVALIAÇÕES
              </span>

              <div className="av-total-numero">
                {resumo.total}
              </div>

              <p>
                Opiniões enviadas pelos jogadores.
              </p>
            </div>

            <div className="av-card av-distribuicao-card">
              <span className="av-card-label">
                DISTRIBUIÇÃO DAS NOTAS
              </span>

              <div className="av-distribuicao">
                {resumo.distribuicao.map((item) => {
                  const percentual = resumo.total
                    ? (item.quantidade / resumo.total) * 100
                    : 0;

                  return (
                    <div
                      className="av-distribuicao-linha"
                      key={item.nota}
                    >
                      <span>{item.nota} ★</span>

                      <div className="av-barra">
                        <div
                          className="av-barra-preenchimento"
                          style={{
                            width: `${percentual}%`
                          }}
                        />
                      </div>

                      <strong>{item.quantidade}</strong>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="av-lista-secao">
            <div className="av-lista-topo">
              <div>
                <h2>Comentários recebidos</h2>

                <p>
                  Veja o que os jogadores estão dizendo sobre seu local.
                </p>
              </div>

              <label className="av-filtro">
                <span>Filtrar por nota</span>

                <select
                  value={filtro}
                  onChange={(evento) =>
                    setFiltro(evento.target.value)
                  }
                >
                  <option value="TODAS">
                    Todas as notas
                  </option>

                  <option value="5">
                    5 estrelas
                  </option>

                  <option value="4">
                    4 estrelas
                  </option>

                  <option value="3">
                    3 estrelas
                  </option>

                  <option value="2">
                    2 estrelas
                  </option>

                  <option value="1">
                    1 estrela
                  </option>
                </select>
              </label>
            </div>

            {avaliacoesFiltradas.length === 0 ? (
              <div className="av-estado av-vazio">
                <span className="av-vazio-estrela">
                  ☆
                </span>

                <h3>
                  {resumo.total === 0
                    ? 'Nenhuma avaliação recebida'
                    : 'Nenhuma avaliação com essa nota'}
                </h3>

                <p>
                  {resumo.total === 0
                    ? 'Quando os jogadores avaliarem seu estabelecimento, as avaliações aparecerão aqui.'
                    : 'Experimente selecionar outra nota para visualizar os comentários.'}
                </p>
              </div>
            ) : (
              <div className="av-lista">
                {avaliacoesFiltradas.map((avaliacao, indice) => (
                  <article
                    className="av-avaliacao-card"
                    key={avaliacao.id ?? indice}
                  >
                    <div className="av-avaliacao-topo">
                      <div className="av-avaliacao-identidade">
                        <span className="av-avatar">
                          ★
                        </span>

                        <div>
                          <strong>
                            {obterNomeUsuario(avaliacao)}
                          </strong>

                          <span>
                            {formatarData(
                              obterDataAvaliacao(avaliacao)
                            )}
                          </span>
                        </div>
                      </div>

                      <span className="av-nota-badge">
                        {Number(avaliacao.nota) || 0}/5
                      </span>
                    </div>

                    <Estrelas nota={avaliacao.nota} />

                    {avaliacao.comentario?.trim() ? (
                      <p className="av-comentario">
                        {avaliacao.comentario}
                      </p>
                    ) : (
                      <p className="av-sem-comentario">
                        O jogador enviou apenas uma nota.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <footer className="av-footer">
        SpawnPoint Fortaleza · Avaliações do estabelecimento
      </footer>
    </div>
  );
}
