package com.mycompany.myapp.domain;

import java.util.Random;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

public class MaterialRequisitionItemTestSamples {

    private static final Random random = new Random();
    private static final AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    public static MaterialRequisitionItem getMaterialRequisitionItemSample1() {
        return new MaterialRequisitionItem()
            .id(1L)
            .itemCode("itemCode1")
            .itemName("itemName1")
            .partNumber("partNumber1")
            .uom("uom1");
    }

    public static MaterialRequisitionItem getMaterialRequisitionItemSample2() {
        return new MaterialRequisitionItem()
            .id(2L)
            .itemCode("itemCode2")
            .itemName("itemName2")
            .partNumber("partNumber2")
            .uom("uom2");
    }

    public static MaterialRequisitionItem getMaterialRequisitionItemRandomSampleGenerator() {
        return new MaterialRequisitionItem()
            .id(longCount.incrementAndGet())
            .itemCode(UUID.randomUUID().toString())
            .itemName(UUID.randomUUID().toString())
            .partNumber(UUID.randomUUID().toString())
            .uom(UUID.randomUUID().toString());
    }
}
