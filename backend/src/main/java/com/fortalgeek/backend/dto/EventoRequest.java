
package com.fortalgeek.backend.dto;

import java.time.LocalDateTime;

public record EventoRequest(
        String jogo,
        String formato,
        Integer vagas,
        Integer vagasOcupadas,
        String regras,
        String premiacao,
        LocalDateTime dataHora
) {}
