package com.avi.hotelbooking.repository;

import com.avi.hotelbooking.entity.RoomInventory;
import com.avi.hotelbooking.entity.RoomInventoryId;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomInventoryRepository extends JpaRepository<RoomInventory, RoomInventoryId> {

    @Query("select r from RoomInventory r where r.id.hotelId = :hotelId "
            + "and r.id.stayDate >= :from and r.id.stayDate < :to")
    List<RoomInventory> findRange(@Param("hotelId") Long hotelId,
                                  @Param("from") LocalDate from,
                                  @Param("to") LocalDate to);
}