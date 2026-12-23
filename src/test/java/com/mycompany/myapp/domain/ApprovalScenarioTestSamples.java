package com.mycompany.myapp.domain;

import java.util.Random;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

public class ApprovalScenarioTestSamples {

    private static final Random random = new Random();
    private static final AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    public static ApprovalScenario getApprovalScenarioSample1() {
        return new ApprovalScenario()
            .id(1L)
            .name("name1")
            .createdBy("createdBy1")
            .updatedBy("updatedBy1");
    }

    public static ApprovalScenario getApprovalScenarioSample2() {
        return new ApprovalScenario()
            .id(2L)
            .name("name2")
            .createdBy("createdBy2")
            .updatedBy("updatedBy2");
    }

    public static ApprovalScenario getApprovalScenarioRandomSampleGenerator() {
        return new ApprovalScenario()
            .id(longCount.incrementAndGet())
            .name(UUID.randomUUID().toString())
            .createdBy(UUID.randomUUID().toString())
            .updatedBy(UUID.randomUUID().toString());
    }
}
