package com.fortalgeek.backend.dto;

public record AdminUsuarioResponse(
        Long id,
        String nome,
        String email,
        String tipoUsuario
) {
}