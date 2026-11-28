
package com.fortalgeek.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fortalgeek.backend.model.TokenRecuperacaoSenha;
import com.fortalgeek.backend.model.Usuario;

import jakarta.persistence.LockModeType;

public interface TokenRecuperacaoSenhaRepository
        extends JpaRepository<TokenRecuperacaoSenha, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select t
            from TokenRecuperacaoSenha t
            join fetch t.usuario
            where t.tokenHash = :hash
            """)
    Optional<TokenRecuperacaoSenha> buscarPorHashBloqueado(
            @Param("hash") String hash
    );

    List<TokenRecuperacaoSenha> findByUsuarioAndUsadoEmIsNull(
            Usuario usuario
    );

    Optional<TokenRecuperacaoSenha> findTopByUsuarioOrderByCriadoEmDesc(
            Usuario usuario
    );
}
