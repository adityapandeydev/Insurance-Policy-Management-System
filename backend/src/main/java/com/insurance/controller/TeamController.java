package com.insurance.controller;

import com.insurance.dto.request.RegisterRequest;
import com.insurance.dto.response.ApiResponse;
import com.insurance.service.TeamService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/team")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class TeamController {
    private final TeamService team;
    @GetMapping
    public ResponseEntity<ApiResponse<Page<TeamService.Member>>> list(@RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size, @RequestParam(defaultValue = "") String search,
        @RequestParam(required = false) com.insurance.enums.Role role, @RequestParam(required = false) Boolean enabled) {
        return ResponseEntity.ok(ApiResponse.success("Team retrieved.", team.list(search, role, enabled, Paging.page(page, size, "id", "asc", "id")), 200));
    }
    @PostMapping
    public ResponseEntity<ApiResponse<TeamService.Member>> create(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(201).body(ApiResponse.success("Team member created.", team.create(request), 201));
    }
    @PatchMapping("/{id}/enabled")
    public ResponseEntity<ApiResponse<TeamService.Member>> setEnabled(@PathVariable Long id, @RequestParam boolean enabled) {
        return ResponseEntity.ok(ApiResponse.success("Team member updated.", team.setEnabled(id, enabled), 200));
    }
}
