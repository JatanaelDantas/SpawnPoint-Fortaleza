package com.fortalgeek.backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fortalgeek.backend.dto.AvaliacaoRequest;
import com.fortalgeek.backend.dto.AvaliacaoResponse;
import com.fortalgeek.backend.dto.ResumoAvaliacoesResponse;
import com.fortalgeek.backend.service.AvaliacaoEstabelecimentoService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/avaliacoes")
public class AvaliacaoEstabelecimentoController {

    private final AvaliacaoEstabelecimentoService service;

    public AvaliacaoEstabelecimentoController(
            AvaliacaoEstabelecimentoService service) {
        this.service = service;
    }

    @GetMapping("/estabelecimentos/{id}/resumo")
    public ResumoAvaliacoesResponse buscarResumo(
            @PathVariable Long id) {
        return service.buscarResumo(id);
    }

    @GetMapping("/estabelecimentos/{id}/minha")
    public AvaliacaoResponse buscarMinha(
            @PathVariable Long id,
            Principal principal) {
        return service.buscarMinhaAvaliacao(
            emailAutenticado(principal),
            id
        );
    }

    @PostMapping("/estabelecimentos/{id}")
    public ResponseEntity<AvaliacaoResponse> salvar(
            @PathVariable Long id,
            @Valid @RequestBody AvaliacaoRequest request,
            Principal principal) {

        return ResponseEntity.ok(
            service.salvar(
                emailAutenticado(principal),
                id,
                request
            )
        );
    }

    @GetMapping("/meu-estabelecimento")
    public List<AvaliacaoResponse> listarDoMeuEstabelecimento(
            Principal principal) {

        return service.listarDoMeuEstabelecimento(
            emailAutenticado(principal)
        );
    }

    private String emailAutenticado(Principal principal) {
        return principal == null ? null : principal.getName();
    }
}