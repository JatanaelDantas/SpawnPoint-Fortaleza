
package com.fortalgeek.backend.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.fortalgeek.backend.dto.EventoRequest;
import com.fortalgeek.backend.dto.EventoResponse;
import com.fortalgeek.backend.service.EventoService;

@RestController
@RequestMapping("/api/eventos")
public class EventoController {
    private final EventoService eventoService;

    public EventoController(EventoService eventoService) {
        this.eventoService = eventoService;
    }

    @GetMapping
    public List<EventoResponse> listarPublicos() {
        return eventoService.listarPublicos();
    }

    @GetMapping("/me")
    public List<EventoResponse> listarMeus(Authentication authentication) {
        return eventoService.listarMeus(authentication.getName());
    }

    @GetMapping("/minhas-inscricoes")
    public List<Long> minhasInscricoes(Authentication authentication) {
        return eventoService.minhasInscricoes(authentication.getName());
    }

    @PostMapping
    public ResponseEntity<EventoResponse> criar(@RequestBody EventoRequest request,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(eventoService.criar(authentication.getName(), request));
    }

    @PutMapping("/{id}")
    public EventoResponse atualizar(@PathVariable Long id, @RequestBody EventoRequest request,
            Authentication authentication) {
        return eventoService.atualizar(authentication.getName(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id, Authentication authentication) {
        eventoService.excluir(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/inscricoes")
    public ResponseEntity<EventoResponse> inscrever(@PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(eventoService.inscrever(authentication.getName(), id));
    }

    @DeleteMapping("/{id}/inscricoes/me")
    public EventoResponse cancelarInscricao(@PathVariable Long id,
            Authentication authentication) {
        return eventoService.cancelarInscricao(authentication.getName(), id);
    }
}
