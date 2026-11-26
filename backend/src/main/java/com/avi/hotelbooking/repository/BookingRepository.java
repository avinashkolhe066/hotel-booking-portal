package com.avi.hotelbooking.repository;

import com.avi.hotelbooking.entity.Booking;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    boolean existsByReference(String reference);

    @Query("select b from Booking b where b.reference = :ref and lower(b.guestEmail) = lower(:email)")
    Optional<Booking> findByReferenceAndEmail(@Param("ref") String ref, @Param("email") String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.reference = :ref and lower(b.guestEmail) = lower(:email)")
    Optional<Booking> findForUpdate(@Param("ref") String ref, @Param("email") String email);
}