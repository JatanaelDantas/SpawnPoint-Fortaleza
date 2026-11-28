
package com.fortalgeek.backend.dto;

public record AlterarSenhaRequest(
        String senhaAtual,
        String novaSenha,
        String confirmarSenha
) {
}
