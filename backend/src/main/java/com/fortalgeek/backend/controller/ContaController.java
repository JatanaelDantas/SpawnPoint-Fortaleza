
package com.fortalgeek.backend.controller;

import java.security.Principal;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.fortalgeek.backend.dto.AlterarSenhaRequest;
import com.fortalgeek.backend.dto.ContaResponse;
import com.fortalgeek.backend.model.Empresa;
import com.fortalgeek.backend.model.TipoUsuario;
import com.fortalgeek.backend.model.Usuario;
import com.fortalgeek.backend.repository.EmpresaRepository;
import com.fortalgeek.backend.repository.UsuarioRepository;
import com.fortalgeek.backend.service.AuthService;

@RestController
@RequestMapping("/api/conta")
public class ContaController {

    private final UsuarioRepository usuarioRepository;
    private final EmpresaRepository empresaRepository;
    private final AuthService authService;

    public ContaController(
            UsuarioRepository usuarioRepository,
            EmpresaRepository empresaRepository,
            AuthService authService) {
        this.usuarioRepository = usuarioRepository;
        this.empresaRepository = empresaRepository;
        this.authService = authService;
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

    @PostMapping("/alterar-senha")
    public ResponseEntity<?> alterarSenha(
            @RequestBody AlterarSenhaRequest request,
            Principal principal) {

        if (principal == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "mensagem",
                            "Sua sessão expirou. Entre novamente."
                    ));
        }

        try {
            authService.alterarSenha(
                    principal.getName(),
                    request.senhaAtual(),
                    request.novaSenha(),
                    request.confirmarSenha()
            );

            return ResponseEntity.noContent().build();

        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().body(
                    Map.of("mensagem", erro.getMessage())
            );
        }
    }
}
