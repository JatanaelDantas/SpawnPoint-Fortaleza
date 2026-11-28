package com.fortalgeek.backend.dto;

import java.util.List;

public record EstabelecimentoRequest(
        String nome,
        String descricao,
        String categoria,
        String categoriaDetalhe,
        String rua,
        String numero,
        String bairro,
        String cep,
        String complemento,
        Double lat,
        Double lng,
        List<Horario> horarios,
        String instagram,
        String whatsapp,
        String site,
        String jogos
) {
    public record Horario(
            String dia,
            boolean aberto,
            String abertura,
            String fechamento
    ) {}
}