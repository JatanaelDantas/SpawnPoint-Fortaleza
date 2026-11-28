
package com.fortalgeek.backend.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Base64;
import java.util.Deque;
import java.util.HexFormat;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fortalgeek.backend.model.TokenRecuperacaoSenha;
import com.fortalgeek.backend.model.Usuario;
import com.fortalgeek.backend.repository.TokenRecuperacaoSenhaRepository;
import com.fortalgeek.backend.repository.UsuarioRepository;

@Service
public class RecuperacaoSenhaService {

    private static final Duration VALIDADE = Duration.ofMinutes(15);
    private static final Duration JANELA_LIMITE = Duration.ofMinutes(15);

    private final UsuarioRepository usuarioRepository;
    private final TokenRecuperacaoSenhaRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final SecureRandom secureRandom = new SecureRandom();

    private final ConcurrentHashMap<String, JanelaTentativas> tentativas =
            new ConcurrentHashMap<>();

    public RecuperacaoSenhaService(
            UsuarioRepository usuarioRepository,
            TokenRecuperacaoSenhaRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService) {
        this.usuarioRepository = usuarioRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    @Transactional
    public void solicitar(String email, String enderecoIp) {
        String emailNormalizado = email.trim();
        Instant agora = Instant.now();

        String chaveIp = "ip:" + enderecoIp;
        String chaveEmail = "email:" + gerarHash(
                emailNormalizado.toLowerCase(Locale.ROOT)
        );

        if (!permitirTentativa(chaveIp, agora, 15)) {
            return;
        }

        if (!permitirTentativa(chaveEmail, agora, 3)) {
            return;
        }

        Usuario usuario = usuarioRepository
                .findByEmail(emailNormalizado)
                .orElse(null);

        if (usuario == null) {
            return;
        }

        boolean solicitacaoRecente = tokenRepository
                .findTopByUsuarioOrderByCriadoEmDesc(usuario)
                .map(token -> token.getCriadoEm()
                        .isAfter(agora.minusSeconds(60)))
                .orElse(false);

        if (solicitacaoRecente) {
            return;
        }

        tokenRepository.findByUsuarioAndUsadoEmIsNull(usuario)
                .forEach(token -> token.setUsadoEm(agora));

        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);

        String tokenOriginal = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        TokenRecuperacaoSenha novoToken = new TokenRecuperacaoSenha();
        novoToken.setUsuario(usuario);
        novoToken.setTokenHash(gerarHash(tokenOriginal));
        novoToken.setCriadoEm(agora);
        novoToken.setExpiraEm(agora.plus(VALIDADE));

        tokenRepository.saveAndFlush(novoToken);

        emailService.enviarRecuperacaoSenha(
                usuario.getEmail(),
                tokenOriginal
        );
    }

    @Transactional
    public void redefinir(
            String tokenOriginal,
            String novaSenha,
            String confirmarSenha) {

        if (tokenOriginal == null
                || tokenOriginal.length() > 256
                || !tokenOriginal.matches("[A-Za-z0-9_-]+")) {
            throw new IllegalArgumentException(
                    "Link inválido ou expirado. Solicite outro."
            );
        }

        if (novaSenha == null || novaSenha.length() < 8) {
            throw new IllegalArgumentException(
                    "A nova senha deve conter pelo menos 8 caracteres."
            );
        }

        if (novaSenha.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException(
                    "A nova senha deve ter no máximo 72 bytes."
            );
        }

        if (!novaSenha.equals(confirmarSenha)) {
            throw new IllegalArgumentException(
                    "A confirmação da nova senha não confere."
            );
        }

        TokenRecuperacaoSenha token = tokenRepository
                .buscarPorHashBloqueado(gerarHash(tokenOriginal))
                .orElseThrow(() -> new IllegalArgumentException(
                        "Link inválido ou expirado. Solicite outro."
                ));

        Instant agora = Instant.now();

        if (token.getUsadoEm() != null
                || !token.getExpiraEm().isAfter(agora)) {
            throw new IllegalArgumentException(
                    "Link inválido ou expirado. Solicite outro."
            );
        }

        Usuario usuario = token.getUsuario();

        if (passwordEncoder.matches(novaSenha, usuario.getSenha())) {
            throw new IllegalArgumentException(
                    "A nova senha deve ser diferente da anterior."
            );
        }

        usuario.setSenha(passwordEncoder.encode(novaSenha));
        usuarioRepository.save(usuario);

        tokenRepository.findByUsuarioAndUsadoEmIsNull(usuario)
                .forEach(item -> item.setUsadoEm(agora));
    }

    private boolean permitirTentativa(
            String chave,
            Instant agora,
            int limite) {

        if (tentativas.size() > 10000) {
            tentativas.entrySet().removeIf(
                    entrada -> entrada.getValue().estaVazia(agora)
            );

            if (tentativas.size() > 10000) {
                return false;
            }
        }

        JanelaTentativas janela = tentativas.computeIfAbsent(
                chave,
                ignorado -> new JanelaTentativas()
        );

        return janela.permitir(agora, limite);
    }

    private String gerarHash(String valor) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] bytes = digest.digest(
                    valor.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(bytes);
        } catch (NoSuchAlgorithmException erro) {
            throw new IllegalStateException(
                    "Algoritmo SHA-256 indisponível.",
                    erro
            );
        }
    }

    private static class JanelaTentativas {

        private final Deque<Instant> registros = new ArrayDeque<>();

        private void limpar(Instant agora) {
            Instant inicio = agora.minus(JANELA_LIMITE);

            while (!registros.isEmpty()
                    && !registros.peekFirst().isAfter(inicio)) {
                registros.removeFirst();
            }
        }

        public synchronized boolean permitir(
                Instant agora,
                int limite) {
            limpar(agora);

            if (registros.size() >= limite) {
                return false;
            }

            registros.addLast(agora);
            return true;
        }

        public synchronized boolean estaVazia(Instant agora) {
            limpar(agora);
            return registros.isEmpty();
        }
    }
}
