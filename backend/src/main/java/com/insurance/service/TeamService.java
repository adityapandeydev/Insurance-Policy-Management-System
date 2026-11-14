package com.insurance.service;

import com.insurance.dto.request.RegisterRequest;
import com.insurance.entity.User;
import com.insurance.enums.Role;
import com.insurance.exception.*;
import com.insurance.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class TeamService {
    private final UserRepository users;
    private final CustomerRepository customers;
    private final PasswordEncoder encoder;
    public record Member(Long id, String firstName, String lastName, String email, Role role, boolean enabled, long assignedCustomers) {}

    private Member response(User user) {
        return new Member(user.getId(), user.getFirstName(), user.getLastName(), user.getEmail(), user.getRole(), user.isEnabled(), customers.countByAgentId(user.getId()));
    }
    @Transactional(readOnly = true)
    public Page<Member> list(String search, Role role, Boolean enabled, Pageable pageable) {
        return users.searchStaff(search.trim(), role, enabled, pageable).map(this::response);
    }
    public Member create(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase(java.util.Locale.ROOT);
        if (users.existsByEmail(email)) throw new BusinessRuleException("This email is already registered.");
        Role role = switch (request.getRole() == null ? "" : request.getRole()) {
            case "AGENT", "ROLE_AGENT" -> Role.ROLE_AGENT;
            case "ADMIN", "ROLE_ADMIN" -> Role.ROLE_ADMIN;
            default -> throw new BusinessRuleException("Choose an agent or administrator role.");
        };
        if (request.getPassword().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) throw new BusinessRuleException("Password must not exceed 72 UTF-8 bytes.");
        User user = User.builder().firstName(request.getFirstName().trim()).lastName(request.getLastName().trim())
            .email(email).password(encoder.encode(request.getPassword())).role(role).enabled(true).build();
        return response(users.saveAndFlush(user));
    }
    public Member setEnabled(Long id, boolean enabled) {
        // Serialize administrator suspension so competing requests cannot remove every administrator.
        var admins = users.lockAdministrators();
        User actor = users.findByEmail(SecurityContextHolder.getContext().getAuthentication().getName())
            .orElseThrow(() -> new UnauthorizedException("Account not found."));
        if (!actor.isEnabled()) throw new UnauthorizedException("Your account is disabled.");
        User target = users.findById(id).orElseThrow(() -> new ResourceNotFoundException("Team member", "id", id));
        if (target.getRole() == Role.ROLE_CUSTOMER) throw new BusinessRuleException("Use customer management for customer accounts.");
        if (!enabled && target.getId().equals(actor.getId())) throw new BusinessRuleException("You cannot disable your own account.");
        if (!enabled && target.getRole() == Role.ROLE_ADMIN && admins.stream().filter(User::isEnabled).count() <= 1) {
            throw new BusinessRuleException("At least one enabled administrator is required.");
        }
        target.setEnabled(enabled);
        // Re-enabling never revives a token issued before the account was disabled.
        target.setTokenVersion(target.getTokenVersion() + 1);
        return response(users.saveAndFlush(target));
    }
}
