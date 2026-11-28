
package com.fortalgeek.backend.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.fortalgeek.backend.model.InscricaoEvento;

public interface InscricaoEventoRepository extends JpaRepository<InscricaoEvento, Long> {
    long countByEventoId(Long eventoId);

    boolean existsByEventoIdAndUsuarioId(Long eventoId, Long usuarioId);

    Optional<InscricaoEvento> findByEventoIdAndUsuarioId(Long eventoId, Long usuarioId);

    @Query("select i.evento.id from InscricaoEvento i where i.usuario.id = :usuarioId")
    List<Long> buscarIdsPorUsuario(@Param("usuarioId") Long usuarioId);

    @Modifying
    @Query("delete from InscricaoEvento i where i.evento.id = :eventoId")
    int excluirPorEvento(@Param("eventoId") Long eventoId);
}

