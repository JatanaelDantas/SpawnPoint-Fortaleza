
import React, { useEffect, useRef, useState } from 'react';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents
} from 'react-leaflet';
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import {
  removerEstabelecimentoPreview,
  salvarEstabelecimentoPreview
} from '../../utils/estabelecimentoPreview';
import {
  buscarMeuEstabelecimento,
  salvarMeuEstabelecimento
} from '../../services/estabelecimentos';
import './MeuEstabelecimento.css';

const ICONE_MARCADOR = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});

const CENTRO_FORTALEZA = [-3.7319, -38.5267];

const DIAS = [
  { id: 'segunda', nome: 'Segunda-feira' },
  { id: 'terca', nome: 'Terça-feira' },
  { id: 'quarta', nome: 'Quarta-feira' },
  { id: 'quinta', nome: 'Quinta-feira' },
  { id: 'sexta', nome: 'Sexta-feira' },
  { id: 'sabado', nome: 'Sábado' },
  { id: 'domingo', nome: 'Domingo' }
];

const HORARIOS_INICIAIS = DIAS.map((dia) => ({
  dia: dia.id,
  aberto: false,
  abertura: '09:00',
  fechamento: '18:00'
}));

const FORMULARIO_VAZIO = {
  nome: '',
  categoriaDetalhe: '',
  descricao: '',
  endereco: '',
  rua: '',
  numero: '',
  bairro: '',
  cep: '',
  complemento: '',
  lat: null,
  lng: null,
  horario: '',
  horarios: HORARIOS_INICIAIS,
  instagram: '',
  whatsapp: '',
  site: '',
  jogos: '',
  categoria: ''
};

function criarFormularioVazio() {
  return {
    ...FORMULARIO_VAZIO,
    horarios: HORARIOS_INICIAIS.map((item) => ({ ...item }))
  };
}

function formatarCEP(valor) {
  const numeros = String(valor || '')
    .replace(/\D/g, '')
    .slice(0, 8);

  return numeros.length > 5
    ? `${numeros.slice(0, 5)}-${numeros.slice(5)}`
    : numeros;
}

function montarEndereco(dados) {
  const partes = [
    [dados.rua, dados.numero].filter(Boolean).join(', '),
    dados.complemento,
    dados.bairro,
    dados.cep ? `CEP ${dados.cep}` : '',
    'Fortaleza - CE'
  ];

  return partes.filter(Boolean).join(' - ');
}

function resumirHorarios(horarios) {
  return horarios
    .filter((item) => item.aberto)
    .map((item) => {
      const dia = DIAS.find((d) => d.id === item.dia);
      return `${dia?.nome || item.dia}: ${item.abertura} às ${item.fechamento}`;
    })
    .join(' | ') || 'Fechado';
}

function extrairEndereco(resultado) {
  const detalhes = resultado.address || {};

  return {
    rua:
      detalhes.road ||
      detalhes.pedestrian ||
      detalhes.residential ||
      detalhes.street ||
      '',
    numero: detalhes.house_number || '',
    bairro:
      detalhes.suburb ||
      detalhes.neighbourhood ||
      detalhes.quarter ||
      detalhes.city_district ||
      '',
    cep: formatarCEP(detalhes.postcode || '')
  };
}

function AtualizarCentro({ posicao }) {
  const map = useMap();

  useEffect(() => {
    if (posicao) {
      map.flyTo(posicao, 17);
    }
  }, [map, posicao?.[0], posicao?.[1]]);

  return null;
}

function SelecionarPosicao({ onSelecionar }) {
  useMapEvents({
    click(event) {
      onSelecionar(event.latlng.lat, event.latlng.lng);
    }
  });

  return null;
}

function MarcadorAjustavel({ posicao, nome, onSelecionar }) {
  const marcadorRef = useRef(null);

  return (
    <Marker
      ref={marcadorRef}
      position={posicao}
      icon={ICONE_MARCADOR}
      draggable
      eventHandlers={{
        dragend() {
          const marcador = marcadorRef.current;
          if (!marcador) return;

          const local = marcador.getLatLng();
          onSelecionar(local.lat, local.lng);
        }
      }}
    >
      <Popup>{nome || 'Seu estabelecimento'}</Popup>
    </Marker>
  );
}

function Campo({
  label,
  name,
  value,
  onChange,
  required = false,
  ...props
}) {
  return (
    <label className="form-group">
      <span>{label}{required ? ' *' : ''}</span>
      <input
        name={name}
        value={value ?? ''}
        onChange={onChange}
        required={required}
        {...props}
      />
    </label>
  );
}

export default function MeuEstabelecimento() {
  const [form, setForm] = useState(criarFormularioVazio);
  const [buscando, setBuscando] = useState(false);
  const [buscandoCEP, setBuscandoCEP] = useState(false);
  const [identificando, setIdentificando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [localEncontrado, setLocalEncontrado] = useState('');
  const [resultados, setResultados] = useState([]);
  const [modoManual, setModoManual] = useState(false);
  const [grupoInicio, setGrupoInicio] = useState('segunda');
  const [grupoFim, setGrupoFim] = useState('sexta');
  const [grupoAbertura, setGrupoAbertura] = useState('09:00');
  const [grupoFechamento, setGrupoFechamento] = useState('18:00');
  const [intervaloAplicado, setIntervaloAplicado] = useState(null);
  const [carregandoServidor, setCarregandoServidor] = useState(true);
  const [falhaConsulta, setFalhaConsulta] = useState(false);
  const [salvandoServidor, setSalvandoServidor] = useState(false);
  const [cadastroExistente, setCadastroExistente] = useState(false);
  const requisicaoRef = useRef(0);

  const carregarEstabelecimento = async () => {
    setCarregandoServidor(true);
    setFalhaConsulta(false);
    setErro('');

    try {
      const dados = await buscarMeuEstabelecimento();

      setCadastroExistente(Boolean(dados?.id));

      if (dados?.id) {
        setForm({
          ...FORMULARIO_VAZIO,
          ...dados,
          horarios: DIAS.map((dia, indice) => ({
            ...HORARIOS_INICIAIS[indice],
            ...(Array.isArray(dados.horarios)
              ? dados.horarios.find((item) => item.dia === dia.id) || {}
              : {})
          }))
        });

        setModoManual(true);
        setLocalEncontrado(dados.endereco || '');
        setIntervaloAplicado(null);
        salvarEstabelecimentoPreview(dados);
      } else {
        setForm(criarFormularioVazio());
        setModoManual(false);
        setLocalEncontrado('');
        setResultados([]);
        setIntervaloAplicado(null);
        removerEstabelecimentoPreview();
      }
    } catch (erroConsulta) {
      setFalhaConsulta(true);
      setErro(
        `Não foi possível consultar seu cadastro: ${erroConsulta.message}`
      );
    } finally {
      setCarregandoServidor(false);
    }
  };

  useEffect(() => {
    let ativo = true;

    buscarMeuEstabelecimento()
      .then((dados) => {
        if (!ativo) return;

        setCadastroExistente(Boolean(dados?.id));

        if (dados?.id) {
          setForm({
            ...FORMULARIO_VAZIO,
            ...dados,
            horarios: DIAS.map((dia, indice) => ({
              ...HORARIOS_INICIAIS[indice],
              ...(Array.isArray(dados.horarios)
                ? dados.horarios.find((item) =>
                    item.dia === dia.id
                  ) || {}
                : {})
            }))
          });

          setModoManual(true);
          setLocalEncontrado(dados.endereco || '');
          salvarEstabelecimentoPreview(dados);
        } else {
          setForm(criarFormularioVazio());
          setModoManual(false);
          setLocalEncontrado('');
          setResultados([]);
          setIntervaloAplicado(null);
          removerEstabelecimentoPreview();
        }
      })
      .catch((erroConsulta) => {
        if (!ativo) return;

        setFalhaConsulta(true);
        setErro(
          `Não foi possível consultar seu cadastro: ${erroConsulta.message}`
        );
      })
      .finally(() => {
        if (ativo) setCarregandoServidor(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const atualizarCampo = (event) => {
    const { name, value } = event.target;

    setErro('');
    setAviso('');

    setForm((anterior) => {
      if (name === 'endereco') {
        requisicaoRef.current += 1;

        return {
          ...anterior,
          endereco: value,
          rua: '',
          numero: '',
          bairro: '',
          cep: '',
          complemento: '',
          lat: null,
          lng: null
        };
      }

      if (['rua', 'numero', 'bairro', 'cep'].includes(name)) {
        return {
          ...anterior,
          [name]: name === 'cep' ? formatarCEP(value) : value
        };
      }

      return {
        ...anterior,
        [name]: value
      };
    });

    if (name === 'endereco') {
      setResultados([]);
      setLocalEncontrado('');
    }
  };

  const atualizarHorario = (dia, campo, valor) => {
    setForm((anterior) => ({
      ...anterior,
      horarios: anterior.horarios.map((item) =>
        item.dia === dia
          ? { ...item, [campo]: valor }
          : item
      )
    }));

    setAviso('');
  };

  const aplicarHorarioGrupo = () => {
    const inicio = DIAS.findIndex(
      (dia) => dia.id === grupoInicio
    );
    const fim = DIAS.findIndex(
      (dia) => dia.id === grupoFim
    );

    if (inicio > fim) {
      setErro('O dia inicial precisa vir antes do dia final.');
      return;
    }

    if (
      !grupoAbertura ||
      !grupoFechamento ||
      grupoAbertura === grupoFechamento
    ) {
      setErro(
        'Informe horários de abertura e fechamento diferentes.'
      );
      return;
    }

    setForm((anterior) => ({
      ...anterior,
      horarios: anterior.horarios.map((item, indice) => ({
        ...item,
        aberto: indice >= inicio && indice <= fim,
        abertura:
          indice >= inicio && indice <= fim
            ? grupoAbertura
            : item.abertura,
        fechamento:
          indice >= inicio && indice <= fim
            ? grupoFechamento
            : item.fechamento
      }))
    }));

    setIntervaloAplicado({ inicio, fim });
    setErro('');
    setAviso('Intervalo de funcionamento atualizado.');
  };

  const mostrarTodosDias = () => {
    setIntervaloAplicado(null);
    setAviso('');
  };

  const aplicarResultado = (resultado) => {
    const latitude = Number(resultado.lat);
    const longitude = Number(resultado.lon);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      setErro(
        'O endereço selecionado não possui localização válida.'
      );
      return;
    }

    requisicaoRef.current += 1;

    const endereco = extrairEndereco(resultado);

    setForm((anterior) => ({
      ...anterior,
      ...endereco,
      numero: endereco.numero || anterior.numero,
      endereco: resultado.display_name || anterior.endereco,
      lat: latitude,
      lng: longitude
    }));

    setResultados([]);
    setModoManual(true);
    setLocalEncontrado(
      resultado.display_name || 'Localização selecionada'
    );
    setErro('');
    setAviso(
      'Confira rua, número, bairro e CEP antes de salvar.'
    );
  };

  const buscarNoMapa = async () => {
    const consulta = modoManual && form.rua.trim()
      ? [
          form.rua,
          form.numero,
          form.bairro
        ].filter(Boolean).join(', ')
      : form.endereco.trim();

    if (!consulta) {
      setErro(
        'Informe um endereço para realizar a busca.'
      );
      return;
    }

    const requisicao = ++requisicaoRef.current;

    setBuscando(true);
    setErro('');
    setAviso('');
    setResultados([]);

    try {
      const parametros = new URLSearchParams({
        format: 'json',
        addressdetails: '1',
        limit: '5',
        countrycodes: 'br',
        q: `${consulta}, Fortaleza, Ceará, Brasil`
      });

      const resposta = await fetch(
        `https://nominatim.openstreetmap.org/search?${parametros}`,
        {
          headers: {
            Accept: 'application/json'
          }
        }
      );

      if (!resposta.ok) {
        throw new Error(
          'O serviço de mapas está indisponível.'
        );
      }

      const dados = await resposta.json();

      if (requisicao !== requisicaoRef.current) return;

      const encontrados = Array.isArray(dados)
        ? dados.filter((item) => {
            const endereco = item.address || {};

            return /fortaleza/i.test(
              [
                endereco.city,
                endereco.town,
                endereco.municipality,
                item.display_name
              ].filter(Boolean).join(' ')
            );
          })
        : [];

      if (!encontrados.length) {
        setModoManual(true);
        setErro(
          'Endereço não encontrado. Preencha os dados manualmente e marque a posição no mapa.'
        );
        return;
      }

      setResultados(encontrados);
      setAviso(
        'Selecione o resultado correspondente à sua loja.'
      );
    } catch (error) {
      if (requisicao !== requisicaoRef.current) return;

      setModoManual(true);
      setErro(
        error.message ||
        'Não foi possível buscar o endereço.'
      );
    } finally {
      if (requisicao === requisicaoRef.current) {
        setBuscando(false);
      }
    }
  };

  const selecionarPosicao = async (latitude, longitude) => {
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      setErro('Posição inválida.');
      return;
    }

    const requisicao = ++requisicaoRef.current;

    setForm((anterior) => ({
      ...anterior,
      lat: latitude,
      lng: longitude
    }));

    setModoManual(true);
    setResultados([]);
    setIdentificando(true);
    setErro('');
    setAviso(
      'Consultando os dados da posição selecionada...'
    );
    setLocalEncontrado(
      'Posição selecionada no mapa'
    );

    try {
      const parametros = new URLSearchParams({
        format: 'json',
        addressdetails: '1',
        zoom: '18',
        lat: String(latitude),
        lon: String(longitude)
      });

      const resposta = await fetch(
        `https://nominatim.openstreetmap.org/reverse?${parametros}`,
        {
          headers: {
            Accept: 'application/json'
          }
        }
      );

      if (!resposta.ok) {
        throw new Error(
          'Não foi possível consultar os dados do local.'
        );
      }

      const resultado = await resposta.json();

      if (requisicao !== requisicaoRef.current) return;

      if (resultado.error) {
        throw new Error(
          'O mapa não possui detalhes desse endereço.'
        );
      }

      const endereco = extrairEndereco(resultado);

      setForm((anterior) => ({
        ...anterior,
        rua: endereco.rua || anterior.rua,
        numero: endereco.numero || anterior.numero,
        bairro: endereco.bairro || anterior.bairro,
        cep: endereco.cep || anterior.cep,
        endereco: resultado.display_name || anterior.endereco,
        lat: latitude,
        lng: longitude
      }));

      setLocalEncontrado(
        resultado.display_name ||
        'Posição selecionada no mapa'
      );

      setAviso(
        'Dados encontrados para essa posição. Confira e complete o endereço antes de salvar.'
      );
    } catch (error) {
      if (requisicao !== requisicaoRef.current) return;

      setAviso(
        'Posição marcada no mapa. Complete manualmente os dados do endereço.'
      );
    } finally {
      if (requisicao === requisicaoRef.current) {
        setIdentificando(false);
      }
    }
  };

  const consultarCEP = async () => {
    const cep = String(form.cep).replace(/\D/g, '');

    if (cep.length !== 8) {
      setErro(
        'Informe um CEP válido com 8 números.'
      );
      return;
    }

    setBuscandoCEP(true);
    setErro('');
    setAviso('');

    try {
      const resposta = await fetch(
        `https://viacep.com.br/ws/${cep}/json/`
      );

      if (!resposta.ok) {
        throw new Error(
          'Não foi possível consultar o CEP.'
        );
      }

      const dados = await resposta.json();

      if (dados.erro) {
        throw new Error('CEP não encontrado.');
      }

      if (
        dados.uf !== 'CE' ||
        !/fortaleza/i.test(dados.localidade || '')
      ) {
        throw new Error(
          'Informe um CEP de Fortaleza/CE.'
        );
      }

      setForm((anterior) => ({
        ...anterior,
        rua: dados.logradouro || anterior.rua,
        bairro: dados.bairro || anterior.bairro,
        cep: formatarCEP(cep)
      }));

      setAviso(
        'CEP consultado. Confira os dados e confirme a posição no mapa.'
      );
    } catch (error) {
      setErro(
        error.message || 'Erro ao consultar o CEP.'
      );
    } finally {
      setBuscandoCEP(false);
    }
  };

  const salvarPrevia = async (event) => {
    event.preventDefault();

    setErro('');
    setAviso('');

    if (
      carregandoServidor ||
      falhaConsulta ||
      salvandoServidor
    ) {
      setErro(
        'Aguarde a consulta ao servidor ou recarregue a página para tentar novamente.'
      );
      return;
    }

    const horariosAbertos = form.horarios.filter(
      (item) => item.aberto
    );

    if (!horariosAbertos.length) {
      setErro(
        'Selecione pelo menos um dia de funcionamento.'
      );
      return;
    }

    if (
      horariosAbertos.some((item) =>
        !item.abertura ||
        !item.fechamento ||
        item.abertura === item.fechamento
      )
    ) {
      setErro(
        'Confira os horários de abertura e fechamento.'
      );
      return;
    }

    if (
      !form.rua.trim() ||
      !form.numero.trim() ||
      !form.bairro.trim()
    ) {
      setModoManual(true);
      setErro(
        'Preencha rua, número e bairro do estabelecimento.'
      );
      return;
    }

    if (
      !Number.isFinite(form.lat) ||
      !Number.isFinite(form.lng)
    ) {
      setErro(
        'Confirme a localização no mapa antes de salvar.'
      );
      return;
    }

    if (identificando) {
      setErro(
        'Aguarde a consulta do endereço terminar.'
      );
      return;
    }

    const dados = {
      ...form,
      categoriaDetalhe:
        form.categoria === 'OUTROS'
          ? form.categoriaDetalhe.trim()
          : '',
      rua: form.rua.trim(),
      numero: form.numero.trim(),
      bairro: form.bairro.trim(),
      complemento: form.complemento.trim(),
      endereco: montarEndereco(form),
      horario: resumirHorarios(form.horarios)
    };

    if (
      form.categoria === 'OUTROS' &&
      !form.categoriaDetalhe.trim()
    ) {
      setErro(
        'Especifique a categoria do estabelecimento.'
      );
      return;
    }

    setSalvandoServidor(true);

    try {
      const salvo = await salvarMeuEstabelecimento(
        dados,
        cadastroExistente
      );

      setForm((anterior) => ({
        ...anterior,
        ...salvo
      }));

      setCadastroExistente(true);
      salvarEstabelecimentoPreview(salvo);
      setFalhaConsulta(false);

      setAviso(
        'Estabelecimento salvo com sucesso. Suas informações já estão disponíveis para consulta.'
      );
    } catch (erroSalvar) {
      setErro(
        erroSalvar.message ||
        'Não foi possível salvar o estabelecimento.'
      );
    } finally {
      setSalvandoServidor(false);
    }
  };

  const posicao =
    Number.isFinite(form.lat) &&
    Number.isFinite(form.lng)
      ? [form.lat, form.lng]
      : null;

  const horariosVisiveis = intervaloAplicado
    ? form.horarios.filter(
        (item, indice) =>
          indice >= intervaloAplicado.inicio &&
          indice <= intervaloAplicado.fim
      )
    : form.horarios;

  return (
    <div className="estabelecimento-container">
      <div className="estabelecimento-intro">
        <h1>Meu estabelecimento</h1>
        <p>
          O nome público é o nome fantasia do cadastro.
          Complete as informações que aparecerão no radar
          geek de Fortaleza.
        </p>
      </div>

      <div className="status-badge status-rascunho">
        <span className="dot-orange" />
        {carregandoServidor
          ? 'Consultando cadastro...'
          : falhaConsulta
            ? 'Erro ao consultar cadastro'
            : cadastroExistente
              ? 'Estabelecimento publicado'
              : 'Estabelecimento não configurado'}
      </div>

      {!carregandoServidor && !falhaConsulta && !cadastroExistente && (
        <div
          role="status"
          style={{
            marginBottom: '24px',
            padding: '22px 24px',
            background: 'rgba(255, 122, 0, 0.07)',
            border: '1px solid rgba(255, 122, 0, 0.3)',
            borderRadius: '12px',
            color: '#f4f0eb'
          }}
        >
          <h2
            style={{
              margin: '0 0 10px',
              fontSize: '20px',
              fontWeight: 800,
              color: '#ff994d'
            }}
          >
            Seu estabelecimento ainda não foi cadastrado
          </h2>

          <p
            style={{
              margin: 0,
              fontSize: '14px',
              lineHeight: 1.7,
              color: '#c7bec5'
            }}
          >
            Sua conta comercial foi criada, mas você ainda
            precisa configurar o estabelecimento. Escolha a
            categoria, informe a descrição, defina os horários
            de funcionamento e marque o endereço no mapa.
            Depois, clique em Cadastrar estabelecimento para
            salvar tudo no sistema.
          </p>
        </div>
      )}

      {!carregandoServidor && falhaConsulta && (
        <div
          role="alert"
          style={{
            marginBottom: '24px',
            padding: '22px',
            border: '1px solid rgba(255, 100, 100, 0.4)',
            borderRadius: '12px',
            background: 'rgba(255, 100, 100, 0.06)'
          }}
        >
          <h2 style={{ margin: '0 0 10px', fontSize: '19px' }}>
            Não foi possível consultar seu estabelecimento
          </h2>

          <p style={{ color: '#ccc', marginBottom: '16px' }}>
            {erro}
          </p>

          <button
            type="button"
            className="btn-buscar-mapa"
            onClick={carregarEstabelecimento}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <form
        onSubmit={salvarPrevia}
        className="estabelecimento-form"
      >
        <div className="form-grid">
          <label className="form-group">
            <span>Categoria *</span>
            <select
              name="categoria"
              value={form.categoria}
              onChange={atualizarCampo}
              required
            >
              <option value="">
                Selecione uma categoria
              </option>
              <option value="TCG">
                TCG / Card Games
              </option>
              <option value="LAN">
                LAN House / Games
              </option>
              <option value="BOARD">
                Board Games
              </option>
              <option value="LOJA">
                Loja geek
              </option>
              <option value="RESTAURANTE">
                Restaurante temático
              </option>
              <option value="LANCHONETE">
                Lanchonete temática
              </option>
              <option value="CAFETERIA">
                Cafeteria temática
              </option>
              <option value="BAR_TEMATICO">
                Bar temático
              </option>
              <option value="OUTROS">
                Outros
              </option>
            </select>
          </label>

          {form.categoria === 'OUTROS' && (
            <Campo
              label="Qual tipo de estabelecimento?"
              name="categoriaDetalhe"
              value={form.categoriaDetalhe}
              onChange={atualizarCampo}
              required
              maxLength={100}
              placeholder="Ex.: livraria geek, estúdio de RPG"
            />
          )}

          <label className="form-group coluna-inteira">
            <span>Descrição *</span>
            <textarea
              name="descricao"
              value={form.descricao}
              onChange={atualizarCampo}
              required
              rows={3}
              placeholder="Conte o que seu estabelecimento oferece"
            />
          </label>
        </div>

        <section className="horarios-section">
          <div className="secao-cabecalho">
            <h2>Horário de funcionamento</h2>
            <p>
              Escolha um intervalo de dias e configure
              o horário da loja.
            </p>
          </div>

          <div className="horario-grupo">
            <h3>Definir dias de funcionamento</h3>

            <div className="horario-grupo-grid">
              <label className="form-group">
                <span>De</span>
                <select
                  value={grupoInicio}
                  onChange={(e) =>
                    setGrupoInicio(e.target.value)
                  }
                >
                  {DIAS.map((dia) => (
                    <option key={dia.id} value={dia.id}>
                      {dia.nome}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-group">
                <span>Até</span>
                <select
                  value={grupoFim}
                  onChange={(e) =>
                    setGrupoFim(e.target.value)
                  }
                >
                  {DIAS.map((dia) => (
                    <option key={dia.id} value={dia.id}>
                      {dia.nome}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-group">
                <span>Abre</span>
                <input
                  type="time"
                  value={grupoAbertura}
                  onChange={(e) =>
                    setGrupoAbertura(e.target.value)
                  }
                />
              </label>

              <label className="form-group">
                <span>Fecha</span>
                <input
                  type="time"
                  value={grupoFechamento}
                  onChange={(e) =>
                    setGrupoFechamento(e.target.value)
                  }
                />
              </label>
            </div>

            <button
              type="button"
              className="btn-aplicar-horario"
              onClick={aplicarHorarioGrupo}
            >
              Aplicar intervalo
            </button>
          </div>

          <div className="horarios-lista">
            {horariosVisiveis.map((horario) => {
              const dia = DIAS.find(
                (item) => item.id === horario.dia
              );

              return (
                <div
                  className={`horario-linha ${
                    !horario.aberto
                      ? 'horario-fechado'
                      : ''
                  }`}
                  key={horario.dia}
                >
                  <label className="horario-dia">
                    <input
                      type="checkbox"
                      checked={horario.aberto}
                      onChange={(e) =>
                        atualizarHorario(
                          horario.dia,
                          'aberto',
                          e.target.checked
                        )
                      }
                    />

                    <span>{dia?.nome}</span>
                  </label>

                  {horario.aberto ? (
                    <div className="horario-campos">
                      <label>
                        <span>Abertura</span>
                        <input
                          type="time"
                          value={horario.abertura}
                          onChange={(e) =>
                            atualizarHorario(
                              horario.dia,
                              'abertura',
                              e.target.value
                            )
                          }
                        />
                      </label>

                      <span className="horario-separador">
                        até
                      </span>

                      <label>
                        <span>Fechamento</span>
                        <input
                          type="time"
                          value={horario.fechamento}
                          onChange={(e) =>
                            atualizarHorario(
                              horario.dia,
                              'fechamento',
                              e.target.value
                            )
                          }
                        />
                      </label>
                    </div>
                  ) : (
                    <span className="horario-status-fechado">
                      Fechado
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {intervaloAplicado && (
            <button
              type="button"
              onClick={mostrarTodosDias}
              style={{
                alignSelf: 'flex-start',
                marginTop: '12px',
                padding: '10px 14px',
                background: '#21142c',
                color: '#d8a2ff',
                border: '1px solid #a633f5',
                borderRadius: '7px',
                cursor: 'pointer'
              }}
            >
              Mostrar todos os dias
            </button>
          )}

          <p className="horario-observacao">
            Os dias fora do intervalo aplicado ficam
            fechados e ocultos. Use "Mostrar todos os dias"
            para configurar exceções.
          </p>
        </section>

        <section className="endereco-section">
          <div className="secao-cabecalho">
            <h2>Endereço do estabelecimento</h2>
            <p>
              Busque seu endereço ou selecione a posição
              diretamente no mapa.
            </p>
          </div>

          <div className="endereco-modos">
            <button
              type="button"
              className={!modoManual ? 'ativo' : ''}
              onClick={() => {
                setModoManual(false);
                setErro('');
              }}
            >
              Buscar endereço
            </button>

            <button
              type="button"
              className={modoManual ? 'ativo' : ''}
              onClick={() => {
                setModoManual(true);
                setErro('');
              }}
            >
              Dados do endereço
            </button>
          </div>

          {!modoManual ? (
            <div className="form-group">
              <label htmlFor="endereco-loja">
                Endereço em Fortaleza/CE
              </label>

              <div className="endereco-busca">
                <input
                  id="endereco-loja"
                  name="endereco"
                  value={form.endereco}
                  onChange={atualizarCampo}
                  placeholder="Rua, número, bairro"
                />

                <button
                  type="button"
                  className="btn-buscar-mapa"
                  onClick={buscarNoMapa}
                  disabled={buscando}
                >
                  {buscando
                    ? 'Buscando...'
                    : 'Buscar no mapa'}
                </button>
              </div>

              <small>
                Você também pode clicar no mapa para
                localizar sua loja.
              </small>
            </div>
          ) : (
            <div className="endereco-manual">
              <div className="form-grid">
                <Campo
                  label="Rua ou avenida"
                  name="rua"
                  value={form.rua}
                  onChange={atualizarCampo}
                  required
                  placeholder="Nome da rua"
                />

                <Campo
                  label="Número"
                  name="numero"
                  value={form.numero}
                  onChange={atualizarCampo}
                  required
                  placeholder="Número do imóvel"
                />

                <Campo
                  label="Bairro"
                  name="bairro"
                  value={form.bairro}
                  onChange={atualizarCampo}
                  required
                  placeholder="Bairro"
                />

                <div className="form-group">
                  <label htmlFor="cep-loja">
                    CEP
                  </label>

                  <div className="cep-busca">
                    <input
                      id="cep-loja"
                      name="cep"
                      value={form.cep}
                      onChange={atualizarCampo}
                      placeholder="60000-000"
                      inputMode="numeric"
                      maxLength={9}
                    />

                    <button
                      type="button"
                      onClick={consultarCEP}
                      disabled={buscandoCEP}
                    >
                      {buscandoCEP
                        ? 'Consultando...'
                        : 'Consultar'}
                    </button>
                  </div>
                </div>

                <Campo
                  label="Complemento"
                  name="complemento"
                  value={form.complemento}
                  onChange={atualizarCampo}
                  placeholder="Sala, loja ou referência"
                />
              </div>

              <button
                type="button"
                className="btn-buscar-mapa buscar-manual"
                onClick={buscarNoMapa}
                disabled={buscando}
              >
                {buscando
                  ? 'Buscando...'
                  : 'Localizar endereço no mapa'}
              </button>

              <p className="endereco-manual-ajuda">
                Os campos são preenchidos automaticamente
                quando o mapa encontra os dados. Confira
                principalmente o número, que pode não estar
                disponível no OpenStreetMap.
              </p>
            </div>
          )}

          {resultados.length > 0 && (
            <div className="resultados-endereco">
              <h3>
                Selecione o endereço encontrado
              </h3>

              {resultados.map((resultado, indice) => (
                <button
                  type="button"
                  key={resultado.place_id || indice}
                  onClick={() =>
                    aplicarResultado(resultado)
                  }
                >
                  <span className="resultado-icone">
                    ⌖
                  </span>
                  <span>
                    {resultado.display_name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="mapa-section">
          <h2>Localização no mapa</h2>

          <p className="mapa-ajuda">
            Clique no local da loja ou arraste o
            marcador para ajustar sua posição.
            Os dados do endereço serão consultados
            automaticamente.
          </p>

          {identificando && (
            <p className="mapa-ajuda">
              Identificando endereço selecionado...
            </p>
          )}

          {localEncontrado && (
            <p className="local-encontrado">
              ✓ {localEncontrado}
            </p>
          )}

          <div className="mapa-estabelecimento">
            <MapContainer
              center={posicao || CENTRO_FORTALEZA}
              zoom={posicao ? 17 : 12}
              style={{
                height: '100%',
                width: '100%'
              }}
            >
              <AtualizarCentro posicao={posicao} />

              <SelecionarPosicao
                onSelecionar={selecionarPosicao}
              />

              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {posicao && (
                <MarcadorAjustavel
                  posicao={posicao}
                  nome={form.nome.trim()}
                  onSelecionar={selecionarPosicao}
                />
              )}
            </MapContainer>
          </div>

          <div className="mapa-legenda">
            <span
              className={
                posicao ? 'confirmado' : ''
              }
            >
              {posicao
                ? '✓ Posição definida no mapa'
                : 'Nenhuma posição selecionada'}
            </span>

            <span>Fortaleza - CE</span>
          </div>
        </section>

        {erro && !falhaConsulta && (
          <p
            className="mensagem-erro"
            role="alert"
          >
            {erro}
          </p>
        )}

        {aviso && (
          <p
            className="mensagem-sucesso"
            role="status"
          >
            {aviso}
          </p>
        )}

        <button
          type="submit"
          className="btn-salvar"
          disabled={
            carregandoServidor ||
            falhaConsulta ||
            salvandoServidor
          }
        >
          {salvandoServidor
            ? 'Salvando no servidor...'
            : cadastroExistente
              ? 'Salvar alterações'
              : 'Cadastrar estabelecimento'}
        </button>
      </form>
    </div>
  );
}
