
package com.fortalgeek.backend.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fortalgeek.backend.model.Evento;

public interface EventoRepository extends JpaRepository<Evento, Long> {

    List<Evento> findAllByOrderByDataHoraAsc();

    List<Evento> findByDataHoraAfterOrderByDataHoraAsc(LocalDateTime dataHora);

    long countByDataHoraAfter(LocalDateTime dataHora);

    List<Evento> findByEmpresaIdOrderByDataHoraAsc(Long empresaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Evento e where e.id = :id")
    Optional<Evento> buscarBloqueado(@Param("id") Long id);
}
