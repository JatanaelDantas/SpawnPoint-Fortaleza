package com.fortalgeek.backend.controller;

import java.security.Principal;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.fortalgeek.backend.dto.ContaResponse;
import com.fortalgeek.backend.model.Empresa;
import com.fortalgeek.backend.model.TipoUsuario;
import com.fortalgeek.backend.model.Usuario;
import com.fortalgeek.backend.repository.EmpresaRepository;
import com.fortalgeek.backend.repository.UsuarioRepository;

@RestController
@RequestMapping("/api/conta")
public class ContaController {
    private final UsuarioRepository usuarioRepository;
    private final EmpresaRepository empresaRepository;

    public ContaController(
            UsuarioRepository usuarioRepository,
            EmpresaRepository empresaRepository) {
        this.usuarioRepository = usuarioRepository;
        this.empresaRepository = empresaRepository;
    }

    @GetMapping("/me")
    public ContaResponse buscarPerfil(Principal principal) {
        if (principal == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Autenticação necessária."
            );
        }

        Usuario usuario = usuarioRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Conta não encontrada."
                ));

        if (usuario.getTipo() == TipoUsuario.COMPANY) {
            Empresa empresa = empresaRepository.findByUsuarioId(usuario.getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Empresa não encontrada."
                    ));

            return new ContaResponse(
                    usuario.getNome(),
                    empresa.getNomeFantasia(),
                    usuario.getEmail(),
                    empresa.getCnpj(),
                    empresa.getTelefone(),
                    usuario.getTipo()
            );
        }

        return new ContaResponse(
                usuario.getNome(),
                null,
                usuario.getEmail(),
                null,
                null,
                usuario.getTipo()
        );
    }
}