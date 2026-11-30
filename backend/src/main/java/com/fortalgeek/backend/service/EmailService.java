
package com.fortalgeek.backend.service;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class EmailService {

    private final RestClient restClient;
    private final String apiKey;
    private final String remetente;
    private final String frontendUrl;

    public EmailService(
            @Value("${brevo.api-key:}") String apiKey,
            @Value("${brevo.remetente:spawnpointfortaleza.suporte@gmail.com}")
            String remetente,
            @Value("${app.frontend-url:http://localhost:5173}")
            String frontendUrl) {

        this.apiKey = apiKey;
        this.remetente = remetente;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");

        this.restClient = RestClient.builder()
                .baseUrl("https://api.brevo.com/v3")
                .build();
    }

    public void enviarRecuperacaoSenha(String destinatario, String token) {
        if (apiKey.isBlank()) {
            throw new IllegalStateException(
                    "A chave de API do Brevo não está configurada."
            );
        }

        String link = frontendUrl + "/redefinir-senha?token=" + token;

        String mensagem =
                "Olá!\n\n"
                + "Recebemos uma solicitação para redefinir sua senha "
                + "no SpawnPoint Fortaleza.\n\n"
                + "Acesse o link abaixo:\n\n"
                + link
                + "\n\n"
                + "Este link é válido por 15 minutos e só pode "
                + "ser utilizado uma vez.\n\n"
                + "Se você não solicitou a recuperação, "
                + "ignore este e-mail.\n\n"
                + "Equipe SpawnPoint Fortaleza";

        Map<String, Object> corpo = Map.of(
                "sender", Map.of(
                        "name", "SpawnPoint Fortaleza",
                        "email", remetente
                ),
                "to", new Object[]{
                        Map.of("email", destinatario)
                },
                "subject", "SpawnPoint Fortaleza - Recuperação de senha",
                "textContent", mensagem
        );

        restClient.post()
                .uri("/smtp/email")
                .header("api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(corpo)
                .retrieve()
                .toBodilessEntity();
    }
}
