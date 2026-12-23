package com.mycompany.myapp.domain;

import java.util.Random;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

public class ApprovalGroupTestSamples {

    private static final Random random = new Random();
    private static final AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    public static ApprovalGroup getApprovalGroupSample1() {
        return new ApprovalGroup()
            .id(1L)
            .name("name1")
            .printTitle("printTitle1")
            .createdBy("createdBy1")
            .updatedBy("updatedBy1");
    }

    public static ApprovalGroup getApprovalGroupSample2() {
        return new ApprovalGroup()
            .id(2L)
            .name("name2")
            .printTitle("printTitle2")
            .createdBy("createdBy2")
            .updatedBy("updatedBy2");
    }

    public static ApprovalGroup getApprovalGroupRandomSampleGenerator() {
        return new ApprovalGroup()
            .id(longCount.incrementAndGet())
            .name(UUID.randomUUID().toString())
            .printTitle(UUID.randomUUID().toString())
            .createdBy(UUID.randomUUID().toString())
            .updatedBy(UUID.randomUUID().toString());
    }
}
