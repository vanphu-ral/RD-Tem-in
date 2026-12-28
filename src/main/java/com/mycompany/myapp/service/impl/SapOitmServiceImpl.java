package com.mycompany.myapp.service.impl;

import com.mycompany.myapp.domain.partner4.SapOitm;
import com.mycompany.myapp.repository.partner4.SapOitmRepository;
import com.mycompany.myapp.service.SapOitmService;
import com.mycompany.myapp.service.dto.SapItemDTO;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link com.mycompany.myapp.domain.partner4.SapOitm}.
 */
@Service
@Transactional("partner4TransactionManager")
public class SapOitmServiceImpl implements SapOitmService {

    private static final Logger LOG = LoggerFactory.getLogger(
        SapOitmServiceImpl.class
    );

    private final SapOitmRepository sapOitmRepository;

    public SapOitmServiceImpl(SapOitmRepository sapOitmRepository) {
        this.sapOitmRepository = sapOitmRepository;
    }

    @Override
    public SapOitm save(SapOitm sapOitm) {
        LOG.debug("Request to save SapOitm : {}", sapOitm);
        return sapOitmRepository.save(sapOitm);
    }

    @Override
    public SapOitm update(SapOitm sapOitm) {
        LOG.debug("Request to update SapOitm : {}", sapOitm);
        return sapOitmRepository.save(sapOitm);
    }

    @Override
    public Optional<SapOitm> partialUpdate(SapOitm sapOitm) {
        LOG.debug("Request to partially update SapOitm : {}", sapOitm);

        return sapOitmRepository
            .findById(sapOitm.getId())
            .map(existingSapOitm -> {
                if (sapOitm.getItemCode() != null) {
                    existingSapOitm.setItemCode(sapOitm.getItemCode());
                }
                if (sapOitm.getItemName() != null) {
                    existingSapOitm.setItemName(sapOitm.getItemName());
                }
                if (sapOitm.getItmsGrpCod() != null) {
                    existingSapOitm.setItmsGrpCod(sapOitm.getItmsGrpCod());
                }
                if (sapOitm.getuPartNumber() != null) {
                    existingSapOitm.setuPartNumber(sapOitm.getuPartNumber());
                }

                return existingSapOitm;
            })
            .map(sapOitmRepository::save);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SapOitm> findAll() {
        LOG.debug("Request to get all SapOitms");
        return sapOitmRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<SapOitm> findOne(Long id) {
        LOG.debug("Request to get SapOitm : {}", id);
        return sapOitmRepository.findById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SapOitm> findByItemCode(String itemCode) {
        LOG.debug("Request to get SapOitms by itemCode: {}", itemCode);
        return sapOitmRepository.findByItemCode(itemCode);
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> findPartNumbersByItemCode(String itemCode) {
        LOG.debug("Request to get part numbers by itemCode: {}", itemCode);
        return findByItemCode(itemCode)
            .stream()
            .map(SapOitm::getuPartNumber)
            .filter(Objects::nonNull)
            .flatMap(value -> Arrays.stream(value.split(",")))
            .map(String::trim)
            .filter(part -> !part.isEmpty())
            .distinct()
            .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<SapItemDTO> searchByName(String name) {
        LOG.debug("Request to search SapOitms by name: {}", name);
        if (name == null || name.isBlank()) {
            return List.of();
        }
        // Ky tu dac biet cua LIKE trong ten vat tu phai tim dung nguyen van
        String escaped = name
            .trim()
            .replace("[", "[[]")
            .replace("%", "[%]")
            .replace("_", "[_]");
        return sapOitmRepository
            .findItemsByNameLike("%" + escaped.replaceAll("\\s+", "%") + "%")
            .stream()
            .map(row ->
                new SapItemDTO(((String) row[0]).trim(), (String) row[1])
            )
            .collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        LOG.debug("Request to delete SapOitm : {}", id);
        sapOitmRepository.deleteById(id);
    }
}
