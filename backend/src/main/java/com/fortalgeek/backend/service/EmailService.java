
package com.fortalgeek.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String remetente;
    private final String frontendUrl;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${spring.mail.username:}") String remetente,
            @Value("${app.frontend-url:http://localhost:5173}")
            String frontendUrl) {
        this.mailSender = mailSender;
        this.remetente = remetente;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    public void enviarRecuperacaoSenha(String destinatario, String token) {
        if (remetente.isBlank()) {
            throw new IllegalStateException(
                    "O e-mail do sistema não está configurado."
            );
        }

        String link = frontendUrl + "/redefinir-senha?token=" + token;

        SimpleMailMessage mensagem = new SimpleMailMessage();

        mensagem.setFrom(remetente);
        mensagem.setTo(destinatario);
        mensagem.setSubject("SpawnPoint Fortaleza - Recuperação de senha");
        mensagem.setText(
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
                + "Equipe SpawnPoint Fortaleza"
        );

        mailSender.send(mensagem);
    }
}
