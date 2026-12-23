package com.mycompany.myapp.domain;

import java.util.Random;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

public class ApprovalScenarioStepTestSamples {

    private static final Random random = new Random();
    private static final AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );
    private static final AtomicInteger intCount = new AtomicInteger(
        random.nextInt() + (2 * Short.MAX_VALUE)
    );

    public static ApprovalScenarioStep getApprovalScenarioStepSample1() {
        return new ApprovalScenarioStep().id(1L).stepOrder(1);
    }

    public static ApprovalScenarioStep getApprovalScenarioStepSample2() {
        return new ApprovalScenarioStep().id(2L).stepOrder(2);
    }

    public static ApprovalScenarioStep getApprovalScenarioStepRandomSampleGenerator() {
        return new ApprovalScenarioStep()
            .id(longCount.incrementAndGet())
            .stepOrder(intCount.incrementAndGet());
    }
}
