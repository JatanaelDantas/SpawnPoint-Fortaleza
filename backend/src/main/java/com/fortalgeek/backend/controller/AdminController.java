package com.fortalgeek.backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fortalgeek.backend.dto.AdminResumoResponse;
import com.fortalgeek.backend.dto.AdminUsuarioResponse;
import com.fortalgeek.backend.service.AdminService;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/resumo")
    public ResponseEntity<AdminResumoResponse> obterResumo() {
        return ResponseEntity.ok(adminService.obterResumo());
    }

    @GetMapping("/usuarios")
    public ResponseEntity<List<AdminUsuarioResponse>> listarUsuarios() {
        return ResponseEntity.ok(adminService.listarUsuariosGerenciaveis());
    }

    @DeleteMapping("/usuarios/{id}")
    public ResponseEntity<Void> excluirUsuario(@PathVariable Long id) {
        adminService.excluirUsuario(id);
        return ResponseEntity.noContent().build();
    }
}