package com.insurance.service;

import com.insurance.entity.*;
import com.insurance.enums.*;
import com.insurance.dto.response.PolicyResponse;
import com.insurance.exception.BusinessRuleException;
import com.insurance.mapper.PolicyMapper;
import com.insurance.repository.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Stream;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PolicyLifecycleTest {
    @Mock PolicyRepository policies;
    @Mock CustomerRepository customers;
    @Mock UserRepository users;
    @Mock ClaimRepository claims;
    @Mock RiskAssessmentRepository risk;
    @Mock PolicyMapper mapper;
    @InjectMocks PolicyService service;
    static Stream<Object[]> transitions() {
        return Arrays.stream(PolicyStatus.values()).flatMap(from -> Arrays.stream(PolicyStatus.values()).map(to -> new Object[]{from, to}));
    }
    @AfterEach void clear() { SecurityContextHolder.clearContext(); }
    @ParameterizedTest(name = "{0} to {1}")
    @MethodSource("transitions")
    void onlyDeclaredTransitionsAreAllowed(PolicyStatus from, PolicyStatus to) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("admin", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        Policy policy = Policy.builder().id(1L).status(from).customer(Customer.builder().build())
            .startDate(LocalDate.now().minusYears(1)).endDate(to == PolicyStatus.EXPIRED ? LocalDate.now().minusDays(1) : LocalDate.now().plusYears(1)).build();
        when(policies.findById(1L)).thenReturn(Optional.of(policy));
        boolean allowed = from == PolicyStatus.PENDING && (to == PolicyStatus.ACTIVE || to == PolicyStatus.CANCELLED)
            || from == PolicyStatus.ACTIVE && (to == PolicyStatus.CANCELLED || to == PolicyStatus.EXPIRED);
        if (allowed) {
            when(policies.save(policy)).thenReturn(policy);
            when(mapper.toResponse(policy)).thenReturn(new PolicyResponse());
            service.updatePolicyStatus(1L, to);
            assertThat(policy.getStatus()).isEqualTo(to);
        } else {
            assertThatThrownBy(() -> service.updatePolicyStatus(1L, to)).isInstanceOf(BusinessRuleException.class);
            verify(policies, never()).save(any());
        }
    }
}
