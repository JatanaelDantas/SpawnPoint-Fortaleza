package com.fortalgeek.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fortalgeek.backend.model.AvaliacaoEstabelecimento;

public interface AvaliacaoEstabelecimentoRepository
        extends JpaRepository<AvaliacaoEstabelecimento, Long> {

    Optional<AvaliacaoEstabelecimento>
        findByEstabelecimentoIdAndUsuarioId(
            Long estabelecimentoId,
            Long usuarioId
        );

    List<AvaliacaoEstabelecimento>
        findByEstabelecimentoIdOrderByAtualizadoEmDesc(
            Long estabelecimentoId
        );

    long countByEstabelecimentoId(Long estabelecimentoId);

    @Query("""
        select avg(a.nota)
        from AvaliacaoEstabelecimento a
        where a.estabelecimento.id = :estabelecimentoId
        """)
    Double calcularMedia(
        @Param("estabelecimentoId") Long estabelecimentoId
    );

    void deleteByUsuarioId(Long usuarioId);

    void deleteByEstabelecimentoId(Long estabelecimentoId);
}