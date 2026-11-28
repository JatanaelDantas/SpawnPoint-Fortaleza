package com.fortalgeek.backend.service;

import java.text.Normalizer;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fortalgeek.backend.dto.EstabelecimentoRequest;
import com.fortalgeek.backend.dto.EstabelecimentoResponse;
import com.fortalgeek.backend.model.Empresa;
import com.fortalgeek.backend.model.Estabelecimento;
import com.fortalgeek.backend.model.TipoUsuario;
import com.fortalgeek.backend.model.Usuario;
import com.fortalgeek.backend.repository.EmpresaRepository;
import com.fortalgeek.backend.repository.EstabelecimentoRepository;
import com.fortalgeek.backend.repository.UsuarioRepository;

@Service
public class EstabelecimentoService {
    private static final Set<String> CATEGORIAS = Set.of(
            "TCG",
            "LAN",
            "BOARD",
            "LOJA",
            "RESTAURANTE",
            "LANCHONETE",
            "CAFETERIA",
            "BAR_TEMATICO",
            "OUTROS"
    );

    private static final Set<String> DIAS = Set.of(
            "segunda", "terca", "quarta", "quinta",
            "sexta", "sabado", "domingo"
    );

    private static final TypeReference<List<EstabelecimentoRequest.Horario>> TIPO_HORARIOS =
            new TypeReference<>() {};

    private final EstabelecimentoRepository estabelecimentoRepository;
    private final EmpresaRepository empresaRepository;
    private final UsuarioRepository usuarioRepository;
    private final ObjectMapper objectMapper;

    public EstabelecimentoService(
            EstabelecimentoRepository estabelecimentoRepository,
            EmpresaRepository empresaRepository,
            UsuarioRepository usuarioRepository) {
        this.estabelecimentoRepository = estabelecimentoRepository;
        this.empresaRepository = empresaRepository;
        this.usuarioRepository = usuarioRepository;
        this.objectMapper = new ObjectMapper();
    }

    @Transactional(readOnly = true)
    public EstabelecimentoResponse buscarMeu(String email) {
        Empresa empresa = obterEmpresa(email);

        Estabelecimento estabelecimento =
                estabelecimentoRepository.findByEmpresaId(empresa.getId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Estabelecimento ainda não cadastrado."
                        ));

        return converter(estabelecimento);
    }

    @Transactional(readOnly = true)
    public List<EstabelecimentoResponse> listarPublicos() {
        return estabelecimentoRepository.findByAtivoTrueOrderByIdDesc()
                .stream()
                .map(this::converter)
                .toList();
    }

    @Transactional
    public EstabelecimentoResponse criar(
            String email,
            EstabelecimentoRequest request) {
        Empresa empresa = obterEmpresa(email);

        if (estabelecimentoRepository.findByEmpresaId(empresa.getId()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Sua empresa já possui um estabelecimento cadastrado."
            );
        }

        Estabelecimento estabelecimento = new Estabelecimento();
        estabelecimento.setEmpresa(empresa);
        preencher(estabelecimento, request);

        return converter(estabelecimentoRepository.saveAndFlush(estabelecimento));
    }

    @Transactional
    public EstabelecimentoResponse atualizarMeu(
            String email,
            EstabelecimentoRequest request) {
        Empresa empresa = obterEmpresa(email);

        Estabelecimento estabelecimento =
                estabelecimentoRepository.findByEmpresaId(empresa.getId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Estabelecimento ainda não cadastrado."
                        ));

        preencher(estabelecimento, request);

        return converter(estabelecimentoRepository.saveAndFlush(estabelecimento));
    }

    private Empresa obterEmpresa(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Autenticação necessária."
            );
        }

        Usuario usuario = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Usuário não encontrado."
                ));

        if (usuario.getTipo() != TipoUsuario.COMPANY) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Apenas lojistas podem administrar estabelecimentos."
            );
        }

        return empresaRepository.findByUsuarioId(usuario.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Complete os dados da sua empresa antes de cadastrar o estabelecimento."
                ));
    }

    private void preencher(
            Estabelecimento estabelecimento,
            EstabelecimentoRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Dados do estabelecimento não informados."
            );
        }

        String nome = obrigatorio(
                estabelecimento.getEmpresa().getNomeFantasia(),
                "nome fantasia",
                120
        );

        String descricao = obrigatorio(request.descricao(), "descrição", 10000);
        String categoria = obrigatorio(request.categoria(), "categoria", 30);
        String categoriaDetalhe = opcional(
                request.categoriaDetalhe(),
                100,
                "detalhe da categoria"
        );
        String rua = obrigatorio(request.rua(), "rua", 160);
        String numero = obrigatorio(request.numero(), "número", 20);
        String bairro = obrigatorio(request.bairro(), "bairro", 100);
        String complemento = opcional(request.complemento(), 100, "complemento");
        String cep = opcional(request.cep(), 9, "CEP");

        if (!CATEGORIAS.contains(categoria)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Categoria inválida."
            );
        }

        if ("OUTROS".equals(categoria) && categoriaDetalhe.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Especifique a categoria do estabelecimento."
            );
        }

        if (request.lat() == null || request.lng() == null
                || !Double.isFinite(request.lat())
                || !Double.isFinite(request.lng())
                || request.lat() < -90 || request.lat() > 90
                || request.lng() < -180 || request.lng() > 180) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Confirme uma localização válida no mapa."
            );
        }

        validarHorarios(request.horarios());

        String chave = String.join(
                "|",
                "FORTALEZA",
                "CE",
                normalizar(bairro),
                normalizar(rua),
                normalizar(numero),
                normalizar(complemento)
        );

        if (chave.length() > 512) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Endereço muito longo."
            );
        }

        estabelecimentoRepository.findByChaveEndereco(chave)
                .ifPresent(existente -> {
                    if (!existente.getId().equals(estabelecimento.getId())) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Já existe um estabelecimento cadastrado nesse endereço e unidade."
                        );
                    }
                });

        estabelecimento.setNome(nome);
        estabelecimento.setDescricao(descricao);
        estabelecimento.setCategoria(categoria);
        estabelecimento.setCategoriaDetalhe(
                "OUTROS".equals(categoria) ? categoriaDetalhe : null
        );
        estabelecimento.setRua(rua);
        estabelecimento.setNumero(numero);
        estabelecimento.setBairro(bairro);
        estabelecimento.setCep(cep);
        estabelecimento.setComplemento(complemento);
        estabelecimento.setChaveEndereco(chave);

        estabelecimento.setEndereco(
                List.of(rua + ", " + numero, bairro, "Fortaleza - CE")
                        .stream()
                        .collect(Collectors.joining(" - "))
                        + (complemento.isEmpty() ? "" : " - " + complemento)
        );

        estabelecimento.setLat(request.lat());
        estabelecimento.setLng(request.lng());

        estabelecimento.setHorario(
                request.horarios().stream()
                        .filter(EstabelecimentoRequest.Horario::aberto)
                        .map(h -> h.dia() + ": "
                                + h.abertura() + " às " + h.fechamento())
                        .collect(Collectors.joining(" | "))
        );

        try {
            estabelecimento.setHorariosJson(
                    objectMapper.writeValueAsString(request.horarios())
            );
        } catch (JsonProcessingException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Horários inválidos."
            );
        }

        estabelecimento.setAtivo(true);
    }

    private void validarHorarios(
            List<EstabelecimentoRequest.Horario> horarios) {
        if (horarios == null || horarios.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe os dias de funcionamento."
            );
        }

        Set<String> dias = new java.util.HashSet<>();
        int abertos = 0;

        for (EstabelecimentoRequest.Horario horario : horarios) {
            if (horario == null
                    || !DIAS.contains(horario.dia())
                    || !dias.add(horario.dia())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Dias de funcionamento inválidos ou repetidos."
                );
            }

            if (horario.aberto()) {
                abertos++;

                if (!horaValida(horario.abertura())
                        || !horaValida(horario.fechamento())
                        || horario.abertura().equals(horario.fechamento())) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Verifique os horários de abertura e fechamento."
                    );
                }
            }
        }

        if (abertos == 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selecione ao menos um dia aberto."
            );
        }
    }

    private boolean horaValida(String valor) {
        return valor != null
                && valor.matches("(?:[01]\\d|2[0-3]):[0-5]\\d");
    }

    private String obrigatorio(String valor, String campo, int maximo) {
        String texto = opcional(valor, maximo, campo);

        if (texto.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe " + campo + "."
            );
        }

        return texto;
    }

    private String opcional(String valor, int maximo, String campo) {
        String texto = valor == null ? "" : valor.trim();

        if (texto.length() > maximo) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Campo " + campo + " excede o tamanho permitido."
            );
        }

        return texto;
    }

    private String normalizar(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(java.util.Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", " ")
                .replaceAll("\\bAV\\b", "AVENIDA")
                .replaceAll("\\bR\\b", "RUA")
                .replaceAll("\\b0+([1-9][0-9]*)\\b", "$1")
                .trim();
    }

    private EstabelecimentoResponse converter(
            Estabelecimento estabelecimento) {
        List<EstabelecimentoRequest.Horario> horarios;

        try {
            horarios = objectMapper.readValue(
                    estabelecimento.getHorariosJson(),
                    TIPO_HORARIOS
            );
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(
                    "Horários do estabelecimento inválidos.",
                    e
            );
        }

        return new EstabelecimentoResponse(
                estabelecimento.getId(),
                estabelecimento.getNome(),
                estabelecimento.getDescricao(),
                estabelecimento.getCategoria(),
                estabelecimento.getCategoriaDetalhe(),
                estabelecimento.getEndereco(),
                estabelecimento.getRua(),
                estabelecimento.getNumero(),
                estabelecimento.getBairro(),
                estabelecimento.getCep(),
                estabelecimento.getComplemento(),
                estabelecimento.getLat(),
                estabelecimento.getLng(),
                estabelecimento.getHorario(),
                horarios,
                estabelecimento.getInstagram(),
                estabelecimento.getWhatsapp(),
                estabelecimento.getSite(),
                estabelecimento.getJogos(),
                estabelecimento.isAtivo()
        );
    }
}