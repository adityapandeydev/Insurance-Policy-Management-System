package com.insurance.controller;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import java.util.Arrays;

final class Paging {
    private Paging() {}
    static PageRequest page(int page, int size, String sortBy, String direction, String... allowed) {
        if (page < 0 || size < 1 || size > 100 || !Arrays.asList(allowed).contains(sortBy)
            || !(direction.equalsIgnoreCase("asc") || direction.equalsIgnoreCase("desc"))) {
            throw new IllegalArgumentException("Invalid pagination or sort parameters.");
        }
        return PageRequest.of(page, size, Sort.by(Sort.Direction.fromString(direction), sortBy).and(Sort.by("id")));
    }
}
