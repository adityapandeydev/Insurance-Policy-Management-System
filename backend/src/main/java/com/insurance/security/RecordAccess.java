package com.insurance.security;

import com.insurance.entity.Customer;
import com.insurance.exception.UnauthorizedException;
import org.springframework.security.core.context.SecurityContextHolder;

/** Shared ownership rule for every customer, policy, claim, and risk operation. */
public final class RecordAccess {
    private RecordAccess() {}

    public static void requireCustomerAccess(Customer customer) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new UnauthorizedException("Please sign in to continue.");
        }
        boolean admin = authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (admin) return;
        boolean agent = authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_AGENT"));
        boolean allowed = agent
            ? customer.getAgent() != null && customer.getAgent().getEmail().equals(authentication.getName())
            : customer.getUser().getEmail().equals(authentication.getName());
        if (!allowed) throw new UnauthorizedException("You do not have access to this customer's records.");
    }
}
