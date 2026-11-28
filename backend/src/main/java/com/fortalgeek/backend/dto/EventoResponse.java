
package com.fortalgeek.backend.dto;

import java.time.LocalDateTime;

public record EventoResponse(
        Long id,
        String jogo,
        String formato,
        Integer vagas,
        Integer vagasOcupadas,
        String regras,
        String premiacao,
        String local,
        String endereco,
        LocalDateTime dataHora
) {}
