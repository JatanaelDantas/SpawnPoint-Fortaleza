
package com.fortalgeek.backend.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.fortalgeek.backend.model.Estabelecimento;

public interface EstabelecimentoRepository extends JpaRepository<Estabelecimento, Long> {
    Optional<Estabelecimento> findByEmpresaId(Long empresaId);
    Optional<Estabelecimento> findByChaveEndereco(String chaveEndereco);
    List<Estabelecimento> findByAtivoTrueOrderByIdDesc();
}
