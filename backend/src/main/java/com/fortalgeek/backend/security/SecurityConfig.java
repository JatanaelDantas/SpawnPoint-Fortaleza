package com.fortalgeek.backend.security;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final String frontendUrl;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.frontendUrl = frontendUrl;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
                .cors(cors -> cors.configurationSource(
                        corsConfigurationSource()
                ))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/api/auth/login",
                                "/api/auth/register",
                                "/error"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/solicitar-recuperacao",
                                "/api/auth/redefinir-senha"
                        ).permitAll()
                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole("ADMIN")
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/locais/**"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/eventos",
                                "/api/eventos/"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/eventos/me"
                        ).hasRole("COMPANY")
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/eventos/minhas-inscricoes"
                        ).hasRole("USER")
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/eventos/*/inscricoes"
                        ).hasRole("USER")
                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/eventos/*/inscricoes/me"
                        ).hasRole("USER")
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/eventos",
                                "/api/eventos/"
                        ).hasRole("COMPANY")
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/eventos/**"
                        ).hasRole("COMPANY")
                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/eventos/**"
                        ).hasRole("COMPANY")
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/estabelecimentos"
                        ).permitAll()
                        .requestMatchers(
                                "/api/estabelecimentos/**"
                        ).hasRole("COMPANY")
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/estabelecimentos"
                        ).hasRole("COMPANY")
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/avaliacoes/estabelecimentos/*/resumo"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/avaliacoes/estabelecimentos/*/minha"
                        ).hasRole("USER")
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/avaliacoes/estabelecimentos/*"
                        ).hasRole("USER")
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/avaliacoes/meu-estabelecimento"
                        ).hasRole("COMPANY")
                        .requestMatchers(
                                "/api/avaliacoes/**"
                        ).denyAll()
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/locais/**"
                        ).authenticated()
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/locais/**"
                        ).authenticated()
                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/locais/**"
                        ).authenticated()
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/favoritos/**"
                        ).authenticated()
                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/favoritos/**"
                        ).authenticated()
                        .anyRequest().authenticated()
                )
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        List<String> allowedOrigins = new ArrayList<>(Arrays.asList(
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://192.168.0.8:5173",
                "http://192.168.0.9:5173"
        ));

        if (frontendUrl != null && !frontendUrl.isBlank()) {
            String productionOrigin = frontendUrl.trim();

            while (productionOrigin.endsWith("/")) {
                productionOrigin = productionOrigin.substring(
                        0,
                        productionOrigin.length() - 1
                );
            }

            if (!allowedOrigins.contains(productionOrigin)) {
                allowedOrigins.add(productionOrigin);
            }
        }

        configuration.setAllowedOrigins(allowedOrigins);

        configuration.setAllowedMethods(Arrays.asList(
                "GET",
                "POST",
                "PUT",
                "DELETE",
                "OPTIONS"
        ));

        configuration.setAllowedHeaders(Arrays.asList("*"));

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}