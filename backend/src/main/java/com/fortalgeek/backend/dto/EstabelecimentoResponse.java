package com.fortalgeek.backend.dto;

import java.util.List;

public record EstabelecimentoResponse(
        Long id,
        String nome,
        String descricao,
        String categoria,
        String categoriaDetalhe,
        String endereco,
        String rua,
        String numero,
        String bairro,
        String cep,
        String complemento,
        Double lat,
        Double lng,
        String horario,
        List<EstabelecimentoRequest.Horario> horarios,
        String instagram,
        String whatsapp,
        String site,
        String jogos,
        boolean ativo
) {}