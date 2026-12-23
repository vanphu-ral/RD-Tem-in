package com.mycompany.myapp.domain;

import java.util.Random;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

public class ApprovalGroupMemberTestSamples {

    private static final Random random = new Random();
    private static final AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );

    public static ApprovalGroupMember getApprovalGroupMemberSample1() {
        return new ApprovalGroupMember()
            .id(1L)
            .userId("userId1")
            .userName("userName1");
    }

    public static ApprovalGroupMember getApprovalGroupMemberSample2() {
        return new ApprovalGroupMember()
            .id(2L)
            .userId("userId2")
            .userName("userName2");
    }

    public static ApprovalGroupMember getApprovalGroupMemberRandomSampleGenerator() {
        return new ApprovalGroupMember()
            .id(longCount.incrementAndGet())
            .userId(UUID.randomUUID().toString())
            .userName(UUID.randomUUID().toString());
    }
}
