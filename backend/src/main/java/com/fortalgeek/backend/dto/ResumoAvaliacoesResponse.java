package com.fortalgeek.backend.dto;

public record ResumoAvaliacoesResponse(
    Long estabelecimentoId,
    Double notaMedia,
    Long totalAvaliacoes
) {
}