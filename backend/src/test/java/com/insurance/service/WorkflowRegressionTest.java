package com.insurance.service;

import com.insurance.dto.request.*;
import com.insurance.entity.*;
import com.insurance.enums.*;
import com.insurance.exception.*;
import com.insurance.mapper.*;
import com.insurance.repository.*;
import com.insurance.security.JwtService;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.*;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.time.LocalDate;
import java.math.BigDecimal;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkflowRegressionTest {
    @Mock PolicyRepository policies;
    @Mock CustomerRepository customers;
    @Mock UserRepository users;
    @Mock ClaimRepository claims;
    @Mock RiskAssessmentRepository risks;
    @Mock PolicyMapper policyMapper;
    @Mock ClaimMapper claimMapper;
    @Mock PasswordEncoder encoder;
    @Mock JwtService jwt;
    @Mock AuthenticationManager authenticationManager;
    @InjectMocks PolicyService policyService;
    @InjectMocks ClaimService claimService;
    @InjectMocks AuthService authService;

    void authenticate(String email, String role) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
            email, null, List.of(new SimpleGrantedAuthority(role))));
    }
    Customer customer() {
        return Customer.builder().id(7L).user(User.builder().id(7L).email("owner@example.com").enabled(true).build())
            .agent(User.builder().id(8L).email("agent@example.com").build()).build();
    }
    Policy policy(PolicyStatus status) {
        return Policy.builder().id(1L).customer(customer()).status(status).coverageAmount(new BigDecimal("10000"))
            .startDate(LocalDate.now().minusDays(10)).endDate(LocalDate.now().plusDays(10)).build();
    }
    @AfterEach void clear() { SecurityContextHolder.clearContext(); }

    @Test void customerCannotCreatePolicyForAnotherCustomer() {
        authenticate("other@example.com", "ROLE_CUSTOMER");
        when(customers.findById(7L)).thenReturn(Optional.of(customer()));
        assertThatThrownBy(() -> policyService.createPolicy(PolicyRequest.builder().customerId(7L).build()))
            .isInstanceOf(UnauthorizedException.class);
        verify(policies, never()).save(any());
    }
    @Test void agentCannotReadUnassignedPolicy() {
        authenticate("other-agent@example.com", "ROLE_AGENT");
        when(policies.findById(1L)).thenReturn(Optional.of(policy(PolicyStatus.ACTIVE)));
        assertThatThrownBy(() -> policyService.getPolicyById(1L)).isInstanceOf(UnauthorizedException.class);
    }
    @Test void cannotActivatePastEndDate() {
        authenticate("admin@example.com", "ROLE_ADMIN");
        var policy = policy(PolicyStatus.PENDING);
        policy.setEndDate(LocalDate.now().minusDays(1));
        when(policies.findById(1L)).thenReturn(Optional.of(policy));
        assertThatThrownBy(() -> policyService.updatePolicyStatus(1L, PolicyStatus.ACTIVE))
            .isInstanceOf(BusinessRuleException.class);
    }
    @Test void cannotDeleteExpiredContract() {
        authenticate("admin@example.com", "ROLE_ADMIN");
        when(policies.findById(1L)).thenReturn(Optional.of(policy(PolicyStatus.EXPIRED)));
        assertThatThrownBy(() -> policyService.deletePolicy(1L)).isInstanceOf(BusinessRuleException.class);
    }
    @Test void decisionRequiresReviewState() {
        authenticate("admin@example.com", "ROLE_ADMIN");
        var claim = Claim.builder().id(1L).customer(customer()).status(ClaimStatus.PENDING).build();
        when(claims.findById(1L)).thenReturn(Optional.of(claim));
        assertThatThrownBy(() -> claimService.approveClaim(1L, ClaimReviewRequest.builder().reviewNotes("Verified documents").build()))
            .isInstanceOf(BusinessRuleException.class);
    }
    @Test void staffCanSubmitWithoutCustomerProfile() {
        authenticate("agent@example.com", "ROLE_AGENT");
        when(policies.findById(1L)).thenReturn(Optional.of(policy(PolicyStatus.ACTIVE)));
        when(claimMapper.toEntity(any())).thenReturn(new Claim());
        when(claims.save(any())).thenAnswer(i -> i.getArgument(0));
        claimService.submitClaim(ClaimRequest.builder().policyId(1L).claimAmount(BigDecimal.TEN)
            .description("An incident with supporting details").incidentDate(LocalDate.now()).build());
        verify(customers, never()).findByUserEmail(any());
    }
    @Test void publicRegistrationCannotGrantAgentRole() {
        var user = User.builder().id(7L).role(Role.ROLE_CUSTOMER).email("new@example.com").build();
        when(users.save(any())).thenReturn(user);
        authService.register(RegisterRequest.builder().email("new@example.com").firstName("New")
            .lastName("User").password("Password123!").role("AGENT").build());
        var captor = ArgumentCaptor.forClass(User.class);
        verify(users).save(captor.capture());
        assertThat(captor.getValue().getRole()).isEqualTo(Role.ROLE_CUSTOMER);
        verify(customers, never()).findAllByAgentIdIsNull();
    }
}
