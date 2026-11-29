
package com.fortalgeek.backend.controller;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fortalgeek.backend.dto.RedefinirSenhaRequest;
import com.fortalgeek.backend.dto.SolicitarRecuperacaoRequest;
import com.fortalgeek.backend.service.RecuperacaoSenhaService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class RecuperacaoSenhaController {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(RecuperacaoSenhaController.class);

    private static final String RESPOSTA_GENERICA =
            "Se o e-mail estiver cadastrado, você receberá "
            + "instruções para redefinir sua senha.";

    private final RecuperacaoSenhaService recuperacaoSenhaService;

    public RecuperacaoSenhaController(
            RecuperacaoSenhaService recuperacaoSenhaService) {
        this.recuperacaoSenhaService = recuperacaoSenhaService;
    }

    @PostMapping("/solicitar-recuperacao")
    public ResponseEntity<Map<String, String>> solicitar(
            @Valid @RequestBody SolicitarRecuperacaoRequest request,
            HttpServletRequest servletRequest) {

        try {
            recuperacaoSenhaService.solicitar(
                    request.email(),
                    servletRequest.getRemoteAddr()
            );
        } catch (RuntimeException erro) {
            LOGGER.error(
                    "Falha durante a solicitação de recuperação de senha.",
                    erro
            );
        }

        return ResponseEntity.ok(
                Map.of("mensagem", RESPOSTA_GENERICA)
        );
    }

    @PostMapping("/redefinir-senha")
    public ResponseEntity<Map<String, String>> redefinir(
            @Valid @RequestBody RedefinirSenhaRequest request) {

        try {
            recuperacaoSenhaService.redefinir(
                    request.token(),
                    request.novaSenha(),
                    request.confirmarSenha()
            );

            return ResponseEntity.ok(
                    Map.of("mensagem", "Senha redefinida com sucesso.")
            );
        } catch (IllegalArgumentException erro) {
            return ResponseEntity.badRequest().body(
                    Map.of("mensagem", erro.getMessage())
            );
        }
    }
}
