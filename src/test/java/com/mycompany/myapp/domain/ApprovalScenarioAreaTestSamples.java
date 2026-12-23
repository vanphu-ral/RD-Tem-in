package com.mycompany.myapp.domain;

import java.util.Random;
import java.util.concurrent.atomic.AtomicLong;

public class ApprovalScenarioAreaTestSamples {

    private static final Random random = new Random();
    private static final AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    public static ApprovalScenarioArea getApprovalScenarioAreaSample1() {
        return new ApprovalScenarioArea().id(1L).areaId(1L);
    }

    public static ApprovalScenarioArea getApprovalScenarioAreaSample2() {
        return new ApprovalScenarioArea().id(2L).areaId(2L);
    }

    public static ApprovalScenarioArea getApprovalScenarioAreaRandomSampleGenerator() {
        return new ApprovalScenarioArea()
            .id(longCount.incrementAndGet())
            .areaId(longCount.incrementAndGet());
    }
}
