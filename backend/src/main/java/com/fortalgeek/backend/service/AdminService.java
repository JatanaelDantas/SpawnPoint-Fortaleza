package com.fortalgeek.backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fortalgeek.backend.dto.AdminResumoResponse;
import com.fortalgeek.backend.dto.AdminUsuarioResponse;
import com.fortalgeek.backend.model.Empresa;
import com.fortalgeek.backend.model.Evento;
import com.fortalgeek.backend.model.PerfilJogador;
import com.fortalgeek.backend.model.TipoUsuario;
import com.fortalgeek.backend.model.Usuario;
import com.fortalgeek.backend.repository.AvaliacaoEstabelecimentoRepository;
import com.fortalgeek.backend.repository.EmpresaRepository;
import com.fortalgeek.backend.repository.EstabelecimentoRepository;
import com.fortalgeek.backend.repository.EventoRepository;
import com.fortalgeek.backend.repository.PerfilJogadorRepository;
import com.fortalgeek.backend.repository.UsuarioRepository;

import jakarta.persistence.EntityManager;

@Service
public class AdminService {

    private final UsuarioRepository usuarioRepository;
    private final EmpresaRepository empresaRepository;
    private final EventoRepository eventoRepository;
    private final EstabelecimentoRepository estabelecimentoRepository;
    private final PerfilJogadorRepository perfilJogadorRepository;
    private final AvaliacaoEstabelecimentoRepository avaliacaoRepository;
    private final EntityManager entityManager;

    public AdminService(
            UsuarioRepository usuarioRepository,
            EmpresaRepository empresaRepository,
            EventoRepository eventoRepository,
            EstabelecimentoRepository estabelecimentoRepository,
            PerfilJogadorRepository perfilJogadorRepository,
            AvaliacaoEstabelecimentoRepository avaliacaoRepository,
            EntityManager entityManager) {
        this.usuarioRepository = usuarioRepository;
        this.empresaRepository = empresaRepository;
        this.eventoRepository = eventoRepository;
        this.estabelecimentoRepository = estabelecimentoRepository;
        this.perfilJogadorRepository = perfilJogadorRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public AdminResumoResponse obterResumo() {
        List<Usuario> usuarios = usuarioRepository.findAll();

        long totalUsuariosComuns = usuarios.stream()
                .filter(u -> u.getTipo() == TipoUsuario.USER)
                .count();

        long totalLojistas = usuarios.stream()
                .filter(u -> u.getTipo() == TipoUsuario.COMPANY)
                .count();

        long totalEventosAtivos =
                eventoRepository.countByDataHoraAfter(LocalDateTime.now());

        return new AdminResumoResponse(
                totalUsuariosComuns,
                totalLojistas,
                totalEventosAtivos
        );
    }

    @Transactional(readOnly = true)
    public List<AdminUsuarioResponse> listarUsuariosGerenciaveis() {
        return usuarioRepository.findAll().stream()
                .filter(usuario -> usuario.getTipo() != TipoUsuario.ADMIN)
                .map(usuario -> new AdminUsuarioResponse(
                        usuario.getId(),
                        usuario.getNome(),
                        usuario.getEmail(),
                        usuario.getTipo() != null
                                ? usuario.getTipo().name()
                                : TipoUsuario.USER.name()
                ))
                .toList();
    }

    @Transactional
    public void excluirUsuario(Long usuarioId) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuário não encontrado."
                ));

        if (usuario.getTipo() == TipoUsuario.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Não é permitido excluir uma conta de administrador."
            );
        }

        excluirInscricoesDoUsuario(usuarioId);
        excluirAvaliacoesDoUsuario(usuarioId);

        if (usuario.getTipo() == TipoUsuario.COMPANY) {
            excluirDadosDaEmpresa(usuarioId);
        }

        excluirPerfilJogador(usuarioId);
        excluirTokensRecuperacao(usuarioId);

        usuarioRepository.delete(usuario);
        usuarioRepository.flush();
    }

    private void excluirInscricoesDoUsuario(Long usuarioId) {
        entityManager.createQuery(
                "delete from InscricaoEvento i where i.usuario.id = :usuarioId"
        )
                .setParameter("usuarioId", usuarioId)
                .executeUpdate();
    }

    private void excluirAvaliacoesDoUsuario(Long usuarioId) {
        avaliacaoRepository.deleteByUsuarioId(usuarioId);
        avaliacaoRepository.flush();
    }

    private void excluirAvaliacoesDoEstabelecimento(Long estabelecimentoId) {
        avaliacaoRepository.deleteByEstabelecimentoId(estabelecimentoId);
        avaliacaoRepository.flush();
    }

    private void excluirDadosDaEmpresa(Long usuarioId) {
        Empresa empresa = empresaRepository.findByUsuarioId(usuarioId)
                .orElse(null);

        if (empresa == null) {
            return;
        }

        List<Evento> eventos =
                eventoRepository.findByEmpresaIdOrderByDataHoraAsc(
                        empresa.getId()
                );

        for (Evento evento : eventos) {
            entityManager.createQuery(
                    "delete from InscricaoEvento i where i.evento.id = :eventoId"
            )
                    .setParameter("eventoId", evento.getId())
                    .executeUpdate();

            eventoRepository.delete(evento);
        }

        eventoRepository.flush();

        estabelecimentoRepository.findByEmpresaId(empresa.getId())
                .ifPresent(estabelecimento -> {
                    excluirAvaliacoesDoEstabelecimento(
                            estabelecimento.getId()
                    );
                    estabelecimentoRepository.delete(estabelecimento);
                });

        estabelecimentoRepository.flush();

        empresaRepository.delete(empresa);
        empresaRepository.flush();
    }

    private void excluirPerfilJogador(Long usuarioId) {
        PerfilJogador perfil = perfilJogadorRepository
                .findByUsuarioId(usuarioId)
                .orElse(null);

        if (perfil == null) {
            return;
        }

        perfil.getInteresses().clear();

        perfilJogadorRepository.saveAndFlush(perfil);
        perfilJogadorRepository.delete(perfil);
        perfilJogadorRepository.flush();
    }

    private void excluirTokensRecuperacao(Long usuarioId) {
        entityManager.createQuery(
                "delete from TokenRecuperacaoSenha t where t.usuario.id = :usuarioId"
        )
                .setParameter("usuarioId", usuarioId)
                .executeUpdate();
    }
}