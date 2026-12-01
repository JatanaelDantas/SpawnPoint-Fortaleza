package com.fortalgeek.backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fortalgeek.backend.dto.AvaliacaoRequest;
import com.fortalgeek.backend.dto.AvaliacaoResponse;
import com.fortalgeek.backend.dto.ResumoAvaliacoesResponse;
import com.fortalgeek.backend.model.AvaliacaoEstabelecimento;
import com.fortalgeek.backend.model.Empresa;
import com.fortalgeek.backend.model.Estabelecimento;
import com.fortalgeek.backend.model.TipoUsuario;
import com.fortalgeek.backend.model.Usuario;
import com.fortalgeek.backend.repository.AvaliacaoEstabelecimentoRepository;
import com.fortalgeek.backend.repository.EmpresaRepository;
import com.fortalgeek.backend.repository.EstabelecimentoRepository;
import com.fortalgeek.backend.repository.UsuarioRepository;

@Service
public class AvaliacaoEstabelecimentoService {

    private final AvaliacaoEstabelecimentoRepository avaliacoes;
    private final EstabelecimentoRepository estabelecimentos;
    private final UsuarioRepository usuarios;
    private final EmpresaRepository empresas;

    public AvaliacaoEstabelecimentoService(
            AvaliacaoEstabelecimentoRepository avaliacoes,
            EstabelecimentoRepository estabelecimentos,
            UsuarioRepository usuarios,
            EmpresaRepository empresas) {
        this.avaliacoes = avaliacoes;
        this.estabelecimentos = estabelecimentos;
        this.usuarios = usuarios;
        this.empresas = empresas;
    }

    @Transactional
    public AvaliacaoResponse salvar(
            String email,
            Long estabelecimentoId,
            AvaliacaoRequest request) {

        Usuario usuario = buscarUsuario(email);

        if (usuario.getTipo() != TipoUsuario.USER) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Apenas jogadores podem avaliar estabelecimentos."
            );
        }

        if (request == null
                || request.nota() == null
                || request.nota() < 1
                || request.nota() > 5) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Selecione uma nota de 1 a 5 estrelas."
            );
        }

        String comentario = request.comentario() == null
                ? ""
                : request.comentario().trim();

        if (comentario.length() > 1000) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "O comentário deve ter no máximo 1000 caracteres."
            );
        }

        Estabelecimento estabelecimento =
                estabelecimentos.findById(estabelecimentoId)
                    .filter(Estabelecimento::isAtivo)
                    .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Estabelecimento não encontrado."
                    ));

        AvaliacaoEstabelecimento avaliacao = avaliacoes
                .findByEstabelecimentoIdAndUsuarioId(
                    estabelecimentoId,
                    usuario.getId()
                )
                .orElseGet(() -> {
                    AvaliacaoEstabelecimento nova =
                            new AvaliacaoEstabelecimento();

                    nova.setEstabelecimento(estabelecimento);
                    nova.setUsuario(usuario);

                    return nova;
                });

        avaliacao.setNota(request.nota());
        avaliacao.setComentario(comentario);

        return converter(avaliacoes.saveAndFlush(avaliacao));
    }

    @Transactional(readOnly = true)
    public ResumoAvaliacoesResponse buscarResumo(
            Long estabelecimentoId) {

        estabelecimentos.findById(estabelecimentoId)
                .filter(Estabelecimento::isAtivo)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Estabelecimento não encontrado."
                ));

        long total = avaliacoes.countByEstabelecimentoId(
            estabelecimentoId
        );

        Double media = avaliacoes.calcularMedia(estabelecimentoId);

        double notaMedia = media == null
                ? 0.0
                : Math.round(media * 10.0) / 10.0;

        return new ResumoAvaliacoesResponse(
            estabelecimentoId,
            notaMedia,
            total
        );
    }

    @Transactional(readOnly = true)
    public AvaliacaoResponse buscarMinhaAvaliacao(
            String email,
            Long estabelecimentoId) {

        Usuario usuario = buscarUsuario(email);

        if (usuario.getTipo() != TipoUsuario.USER) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Apenas jogadores possuem avaliações."
            );
        }

        AvaliacaoEstabelecimento avaliacao = avaliacoes
                .findByEstabelecimentoIdAndUsuarioId(
                    estabelecimentoId,
                    usuario.getId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Você ainda não avaliou este estabelecimento."
                ));

        return converter(avaliacao);
    }

    @Transactional(readOnly = true)
    public List<AvaliacaoResponse> listarDoMeuEstabelecimento(
            String email) {

        Usuario usuario = buscarUsuario(email);

        if (usuario.getTipo() != TipoUsuario.COMPANY) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Apenas lojistas podem consultar este painel."
            );
        }

        Empresa empresa = empresas.findByUsuarioId(usuario.getId())
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Empresa não encontrada."
                ));

        Estabelecimento estabelecimento = estabelecimentos
                .findByEmpresaId(empresa.getId())
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Estabelecimento ainda não cadastrado."
                ));

        return avaliacoes
                .findByEstabelecimentoIdOrderByAtualizadoEmDesc(
                    estabelecimento.getId()
                )
                .stream()
                .map(this::converter)
                .toList();
    }

    private Usuario buscarUsuario(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Entre na sua conta."
            );
        }

        return usuarios.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Usuário não encontrado."
                ));
    }

    private AvaliacaoResponse converter(
            AvaliacaoEstabelecimento avaliacao) {

        return new AvaliacaoResponse(
            avaliacao.getId(),
            avaliacao.getEstabelecimento().getId(),
            avaliacao.getUsuario().getId(),
            avaliacao.getUsuario().getNome(),
            avaliacao.getNota(),
            avaliacao.getComentario(),
            avaliacao.getCriadoEm(),
            avaliacao.getAtualizadoEm()
        );
    }
}