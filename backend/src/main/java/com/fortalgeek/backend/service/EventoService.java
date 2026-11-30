
package com.fortalgeek.backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fortalgeek.backend.dto.EventoRequest;
import com.fortalgeek.backend.dto.EventoResponse;
import com.fortalgeek.backend.model.Empresa;
import com.fortalgeek.backend.model.Estabelecimento;
import com.fortalgeek.backend.model.Evento;
import com.fortalgeek.backend.model.InscricaoEvento;
import com.fortalgeek.backend.model.TipoUsuario;
import com.fortalgeek.backend.model.Usuario;
import com.fortalgeek.backend.repository.EmpresaRepository;
import com.fortalgeek.backend.repository.EstabelecimentoRepository;
import com.fortalgeek.backend.repository.EventoRepository;
import com.fortalgeek.backend.repository.InscricaoEventoRepository;
import com.fortalgeek.backend.repository.UsuarioRepository;

@Service
public class EventoService {

    private final EventoRepository eventos;
    private final InscricaoEventoRepository inscricoes;
    private final EmpresaRepository empresas;
    private final UsuarioRepository usuarios;
    private final EstabelecimentoRepository estabelecimentos;

    public EventoService(EventoRepository eventos, InscricaoEventoRepository inscricoes,
            EmpresaRepository empresas, UsuarioRepository usuarios,
            EstabelecimentoRepository estabelecimentos) {
        this.eventos = eventos;
        this.inscricoes = inscricoes;
        this.empresas = empresas;
        this.usuarios = usuarios;
        this.estabelecimentos = estabelecimentos;
    }

    @Transactional(readOnly = true)
    public List<EventoResponse> listarPublicos() {
        return eventos.findByDataHoraAfterOrderByDataHoraAsc(LocalDateTime.now())
                .stream()
                .map(this::converter)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EventoResponse> listarMeus(String email) {
        Empresa empresa = obterEmpresa(email);
        return eventos.findByEmpresaIdOrderByDataHoraAsc(empresa.getId())
                .stream()
                .map(this::converter)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Long> minhasInscricoes(String email) {
        Usuario usuario = obterUsuario(email, TipoUsuario.USER);
        return inscricoes.buscarIdsPorUsuario(usuario.getId());
    }

    @Transactional
    public EventoResponse criar(String email, EventoRequest request) {
        Empresa empresa = obterEmpresa(email);
        Evento evento = new Evento();
        preencher(evento, empresa, request, true);
        evento.setEmpresa(empresa);
        evento.setVagasOcupadas(0);
        return converter(eventos.saveAndFlush(evento));
    }

    @Transactional
    public EventoResponse atualizar(String email, Long id, EventoRequest request) {
        Empresa empresa = obterEmpresa(email);
        Evento evento = buscarProprio(id, empresa);
        preencher(evento, empresa, request, false);
        return converter(eventos.saveAndFlush(evento));
    }

    @Transactional
    public void excluir(String email, Long id) {
        Empresa empresa = obterEmpresa(email);
        Evento evento = buscarProprio(id, empresa);
        inscricoes.excluirPorEvento(evento.getId());
        eventos.delete(evento);
    }

    @Transactional
    public EventoResponse inscrever(String email, Long id) {
        Usuario usuario = obterUsuario(email, TipoUsuario.USER);
        Evento evento = buscarBloqueado(id);

        if (evento.getDataHora() == null || !evento.getDataHora().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "As inscrições deste evento estão encerradas.");
        }

        if (inscricoes.existsByEventoIdAndUsuarioId(id, usuario.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Você já está inscrito neste evento.");
        }

        if (evento.getVagas() == null || inscricoes.countByEventoId(id) >= evento.getVagas()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Não há vagas disponíveis.");
        }

        InscricaoEvento inscricao = new InscricaoEvento();
        inscricao.setEvento(evento);
        inscricao.setUsuario(usuario);
        inscricoes.saveAndFlush(inscricao);

        return converter(evento);
    }

    @Transactional
    public EventoResponse cancelarInscricao(String email, Long id) {
        Usuario usuario = obterUsuario(email, TipoUsuario.USER);
        Evento evento = buscarBloqueado(id);

        if (evento.getDataHora() == null || !evento.getDataHora().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "O prazo para cancelamento terminou.");
        }

        InscricaoEvento inscricao = inscricoes.findByEventoIdAndUsuarioId(id, usuario.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Você não possui inscrição neste evento."));

        inscricoes.delete(inscricao);
        inscricoes.flush();

        return converter(evento);
    }

    private Evento buscarBloqueado(Long id) {
        return eventos.buscarBloqueado(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Evento não encontrado."));
    }

    private Evento buscarProprio(Long id, Empresa empresa) {
        Evento evento = buscarBloqueado(id);

        if (!evento.getEmpresa().getId().equals(empresa.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Este evento pertence a outro lojista.");
        }

        return evento;
    }

    private Usuario obterUsuario(String email, TipoUsuario tipo) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Entre na sua conta.");
        }

        Usuario usuario = usuarios.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Usuário não encontrado."));

        if (usuario.getTipo() != tipo) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Seu tipo de conta não permite esta operação.");
        }

        return usuario;
    }

    private Empresa obterEmpresa(String email) {
        Usuario usuario = obterUsuario(email, TipoUsuario.COMPANY);

        return empresas.findByUsuarioId(usuario.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                        "Empresa não cadastrada."));
    }

    private void preencher(Evento evento, Empresa empresa, EventoRequest request, boolean novo) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe os dados do evento.");
        }

        Estabelecimento estabelecimento = estabelecimentos.findByEmpresaId(empresa.getId())
                .filter(Estabelecimento::isAtivo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                        "Cadastre um estabelecimento ativo antes de criar eventos."));

        String jogo = validarTexto(request.jogo(), "Jogo ou atividade", 120, true);
        String formato = validarTexto(request.formato(), "Formato", 100, true);
        String regras = validarTexto(request.regras(), "Regras", 3000, false);
        String premiacao = validarTexto(request.premiacao(), "Premiação", 300, false);
        Integer vagas = request.vagas();

        if (vagas == null || vagas < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Informe um total de vagas maior que zero.");
        }

        if (vagas < inscricoes.countByEventoId(evento.getId() == null ? -1L : evento.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "O total de vagas não pode ser menor que o número de inscritos.");
        }

        if (request.dataHora() == null
                || (novo && !request.dataHora().isAfter(LocalDateTime.now()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Informe uma data e horário futuros.");
        }

        evento.setTitulo(jogo);
        evento.setDescricao("");
        evento.setLocal(estabelecimento.getNome());
        evento.setLatitude(estabelecimento.getLat());
        evento.setLongitude(estabelecimento.getLng());
        evento.setDataHora(request.dataHora());
        evento.setFormato(formato);
        evento.setVagas(vagas);
        evento.setRegras(regras);
        evento.setPremiacao(premiacao);
    }

    private String validarTexto(String valor, String campo, int limite, boolean obrigatorio) {
        String texto = valor == null ? "" : valor.trim();

        if ((obrigatorio && texto.isBlank()) || texto.length() > limite) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, campo + " inválido.");
        }

        return texto;
    }

    private EventoResponse converter(Evento evento) {
        Estabelecimento estabelecimento = estabelecimentos
                .findByEmpresaId(evento.getEmpresa().getId()).orElse(null);

        long ocupadas = inscricoes.countByEventoId(evento.getId());

        return new EventoResponse(
                evento.getId(),
                evento.getTitulo(),
                evento.getFormato(),
                evento.getVagas(),
                Math.toIntExact(ocupadas),
                evento.getRegras(),
                evento.getPremiacao(),
                evento.getLocal(),
                estabelecimento == null ? evento.getLocal() : estabelecimento.getEndereco(),
                evento.getDataHora()
        );
    }
}
