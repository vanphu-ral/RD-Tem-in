package com.mycompany.myapp.domain;

import java.util.Random;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

public class MaterialRequisitionTestSamples {

    private static final Random random = new Random();
    private static final AtomicLong longCount = new AtomicLong(
        random.nextInt() + (2 * Integer.MAX_VALUE)
    );
    private static final AtomicInteger intCount = new AtomicInteger(
        random.nextInt() + (2 * Short.MAX_VALUE)
    );

    public static MaterialRequisition getMaterialRequisitionSample1() {
        return new MaterialRequisition()
            .id(1L)
            .requestCode("requestCode1")
            .docEntry(1)
            .docNum(1)
            .docType("docType1")
            .canceled("canceled1")
            .objType("objType1")
            .docCur("docCur1")
            .ref1("ref11")
            .jrnlMemo("jrnlMemo1")
            .docTime(1)
            .filler("filler1")
            .fromWhsCode("fromWhsCode1")
            .toWhsCode("toWhsCode1")
            .uPurNvGiao("uPurNvGiao1")
            .uPurNvNhan("uPurNvNhan1")
            .itemCount(1)
            .totalQuantity(1)
            .userSign(1)
            .stationId(1)
            .createTs(1)
            .updateTs(1)
            .source("source1")
            .approverScenarioId(1)
            .approver("approver1")
            .description("description1")
            .status("status1")
            .createdBy("createdBy1")
            .updatedBy("updatedBy1")
            .deletedBy("deletedBy1");
    }

    public static MaterialRequisition getMaterialRequisitionSample2() {
        return new MaterialRequisition()
            .id(2L)
            .requestCode("requestCode2")
            .docEntry(2)
            .docNum(2)
            .docType("docType2")
            .canceled("canceled2")
            .objType("objType2")
            .docCur("docCur2")
            .ref1("ref12")
            .jrnlMemo("jrnlMemo2")
            .docTime(2)
            .filler("filler2")
            .fromWhsCode("fromWhsCode2")
            .toWhsCode("toWhsCode2")
            .uPurNvGiao("uPurNvGiao2")
            .uPurNvNhan("uPurNvNhan2")
            .itemCount(2)
            .totalQuantity(2)
            .userSign(2)
            .stationId(2)
            .createTs(2)
            .updateTs(2)
            .source("source2")
            .approverScenarioId(2)
            .approver("approver2")
            .description("description2")
            .status("status2")
            .createdBy("createdBy2")
            .updatedBy("updatedBy2")
            .deletedBy("deletedBy2");
    }

    public static MaterialRequisition getMaterialRequisitionRandomSampleGenerator() {
        return new MaterialRequisition()
            .id(longCount.incrementAndGet())
            .requestCode(UUID.randomUUID().toString())
            .docEntry(intCount.incrementAndGet())
            .docNum(intCount.incrementAndGet())
            .docType(UUID.randomUUID().toString())
            .canceled(UUID.randomUUID().toString())
            .objType(UUID.randomUUID().toString())
            .docCur(UUID.randomUUID().toString())
            .ref1(UUID.randomUUID().toString())
            .jrnlMemo(UUID.randomUUID().toString())
            .docTime(intCount.incrementAndGet())
            .filler(UUID.randomUUID().toString())
            .fromWhsCode(UUID.randomUUID().toString())
            .toWhsCode(UUID.randomUUID().toString())
            .uPurNvGiao(UUID.randomUUID().toString())
            .uPurNvNhan(UUID.randomUUID().toString())
            .itemCount(intCount.incrementAndGet())
            .totalQuantity(intCount.incrementAndGet())
            .userSign(intCount.incrementAndGet())
            .stationId(intCount.incrementAndGet())
            .createTs(intCount.incrementAndGet())
            .updateTs(intCount.incrementAndGet())
            .source(UUID.randomUUID().toString())
            .approverScenarioId(intCount.incrementAndGet())
            .approver(UUID.randomUUID().toString())
            .description(UUID.randomUUID().toString())
            .status(UUID.randomUUID().toString())
            .createdBy(UUID.randomUUID().toString())
            .updatedBy(UUID.randomUUID().toString())
            .deletedBy(UUID.randomUUID().toString());
    }
}
