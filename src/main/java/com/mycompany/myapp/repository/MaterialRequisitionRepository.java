package com.mycompany.myapp.repository;

import com.mycompany.myapp.domain.MaterialRequisition;
import java.util.Optional;
import javax.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for the MaterialRequisition entity.
 */
@SuppressWarnings("unused")
@Repository
public interface MaterialRequisitionRepository
    extends
        JpaRepository<MaterialRequisition, Long>,
        JpaSpecificationExecutor<MaterialRequisition> {
    /** Khoa dong phieu toi het transaction de hai nguoi sua / xoa cung luc khong ghi de nhau. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<MaterialRequisition> findOneForUpdateById(Long id);

    Optional<MaterialRequisition> findByRequestCode(String requestCode);

    boolean existsByRequestCodeAndIdNot(String requestCode, Long id);
}
