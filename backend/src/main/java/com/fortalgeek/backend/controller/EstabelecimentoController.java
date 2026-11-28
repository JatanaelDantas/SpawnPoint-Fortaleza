
package com.fortalgeek.backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fortalgeek.backend.dto.EstabelecimentoRequest;
import com.fortalgeek.backend.dto.EstabelecimentoResponse;
import com.fortalgeek.backend.service.EstabelecimentoService;

@RestController
@RequestMapping("/api/estabelecimentos")
public class EstabelecimentoController {
    private final EstabelecimentoService service;

    public EstabelecimentoController(EstabelecimentoService service) {
        this.service = service;
    }

    @GetMapping
    public List<EstabelecimentoResponse> listarPublicos() {
        return service.listarPublicos();
    }

    @GetMapping("/me")
    public EstabelecimentoResponse buscarMeu(Principal principal) {
        return service.buscarMeu(principal.getName());
    }

    @PostMapping
    public ResponseEntity<EstabelecimentoResponse> criar(
            Principal principal,
            @RequestBody EstabelecimentoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.criar(principal.getName(), request));
    }

    @PutMapping("/me")
    public EstabelecimentoResponse atualizarMeu(
            Principal principal,
            @RequestBody EstabelecimentoRequest request) {
        return service.atualizarMeu(principal.getName(), request);
    }
}
