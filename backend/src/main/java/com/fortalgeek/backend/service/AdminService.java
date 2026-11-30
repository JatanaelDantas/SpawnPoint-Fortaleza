
package com.fortalgeek.backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fortalgeek.backend.dto.AdminResumoResponse;
import com.fortalgeek.backend.dto.AdminUsuarioResponse;
import com.fortalgeek.backend.model.TipoUsuario;
import com.fortalgeek.backend.model.Usuario;
import com.fortalgeek.backend.repository.EmpresaRepository;
import com.fortalgeek.backend.repository.EventoRepository;
import com.fortalgeek.backend.repository.UsuarioRepository;

@Service
public class AdminService {

    private final UsuarioRepository usuarioRepository;
    private final EmpresaRepository empresaRepository;
    private final EventoRepository eventoRepository;

    public AdminService(
            UsuarioRepository usuarioRepository,
            EmpresaRepository empresaRepository,
            EventoRepository eventoRepository) {
        this.usuarioRepository = usuarioRepository;
        this.empresaRepository = empresaRepository;
        this.eventoRepository = eventoRepository;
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

        long totalEventosAtivos = eventoRepository.countByDataHoraAfter(LocalDateTime.now());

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

        if (usuario.getTipo() == TipoUsuario.COMPANY) {
            empresaRepository.findByUsuarioId(usuario.getId())
                    .ifPresent(empresaRepository::delete);
        }

        usuarioRepository.delete(usuario);
    }
}
