package com.fortalgeek.backend.dto;

public record AdminResumoResponse(
        long totalUsuariosComuns,
        long totalLojistas,
        long totalEventosAtivos
) {
}