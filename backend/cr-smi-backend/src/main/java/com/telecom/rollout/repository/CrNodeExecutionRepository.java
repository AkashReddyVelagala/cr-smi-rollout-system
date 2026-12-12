package com.telecom.rollout.repository;

import com.telecom.rollout.entities.CrNodeExecution;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface CrNodeExecutionRepository extends JpaRepository<CrNodeExecution, UUID> {
    @EntityGraph(attributePaths = {"changeRequest", "node", "node.rack", "node.rack.site"})
    List<CrNodeExecution> findByChangeRequestScheduledDate(LocalDate scheduledDate);

    @EntityGraph(attributePaths = {"changeRequest", "node", "node.rack", "node.rack.site"})
    List<CrNodeExecution> findByChangeRequestId(UUID crId);

    // Check if the node currently has any failed/blocked stage or belongs to an active/failed CR with an unresolved failure
    @Query("""
        SELECT e FROM CrNodeExecution e
        WHERE e.node.id = :nodeId
          AND (
              e.preCheckStatus = FAIL
              OR e.upgradeStatus = FAIL
              OR e.postCheckStatus = FAIL
              OR e.preCheckStatus = BLOCKED
              OR e.upgradeStatus = BLOCKED
              OR e.postCheckStatus = BLOCKED
          )
    """)
    List<CrNodeExecution> findUnresolvedFailuresByNodeId(@Param("nodeId") UUID nodeId);
}
