package com.fortalgeek.backend.dto;

import com.fortalgeek.backend.model.TipoUsuario;

public record ContaResponse(
        String nome,
        String nomeFantasia,
        String email,
        String cnpj,
        String telefone,
        TipoUsuario tipo
) {}