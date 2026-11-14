package com.insurance;

import com.fasterxml.jackson.databind.*;
import com.insurance.entity.*;
import com.insurance.enums.*;
import com.insurance.repository.*;
import com.insurance.security.JwtService;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.*;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Real PostgreSQL + migrations + security filters + HTTP controllers. Each test rolls back its fixtures. */
@SpringBootTest(properties = {"spring.jpa.properties.hibernate.show_sql=false", "logging.level.org.hibernate.SQL=WARN", "logging.level.org.springframework.security=WARN"})
@AutoConfigureMockMvc
@Transactional
class PlatformIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired UserRepository users;
    @Autowired CustomerRepository customers;
    @Autowired PasswordEncoder encoder;
    @Autowired JwtService jwt;
    @Autowired com.insurance.service.PolicyService policyService;
    @Autowired PolicyRepository policyRepository;
    User agent;
    User owner;
    Customer customer;
    String agentToken;
    String ownerToken;

    User user(Role role) {
        return users.saveAndFlush(User.builder().firstName("Integration").lastName("Fixture")
            .email("integration-" + UUID.randomUUID() + "@example.com").password(encoder.encode("Password123!"))
            .role(role).enabled(true).build());
    }
    String token(User user) { return jwt.generateToken(Map.of("role", user.getRole().name(), "userId", user.getId(), "fullName", user.getFullName()), user); }
    @BeforeEach void fixtures() {
        agent = user(Role.ROLE_AGENT); owner = user(Role.ROLE_CUSTOMER);
        customer = customers.saveAndFlush(Customer.builder().user(owner).agent(agent).dateOfBirth(LocalDate.of(1990, 5, 15))
            .phoneNumber("9876543210").address("Integration test address").build());
        agentToken = token(agent); ownerToken = token(owner);
    }
    JsonNode request(String method, String path, Object body, String token, int status) throws Exception {
        var uri = java.net.URI.create(path);
        var builder = switch (method) { case "POST" -> post(uri); case "PATCH" -> patch(uri); case "PUT" -> put(uri); case "DELETE" -> delete(uri); default -> get(uri); };
        builder.contextPath("/api/v1").header("Authorization", "Bearer " + token);
        if (body != null) builder.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return json.readTree(mvc.perform(builder).andExpect(status().is(status)).andReturn().getResponse().getContentAsString());
    }
    Map<String, Object> policyBody() {
        return Map.of("customerId", customer.getId(), "policyName", "Integration health cover", "policyType", "HEALTH",
            "coverageAmount", 100000, "premiumFrequency", "MONTHLY", "startDate", LocalDate.now().toString(), "endDate", LocalDate.now().plusYears(1).toString());
    }
    long policy(boolean active) throws Exception {
        long id = request("POST", "/api/v1/policies", policyBody(), ownerToken, 201).path("data").path("id").asLong();
        if (active) request("PATCH", "/api/v1/policies/" + id + "/status?status=ACTIVE", null, agentToken, 200);
        return id;
    }
    long claim(long policyId, int amount) throws Exception {
        return request("POST", "/api/v1/claims", Map.of("policyId", policyId, "claimAmount", amount,
            "incidentDate", LocalDate.now().toString(), "description", "An incident described with sufficient detail for review."), ownerToken, 201).path("data").path("id").asLong();
    }
    @Test void registerNormalizesEmailAndNeverGrantsStaff() throws Exception {
        String email = "REGISTER-" + UUID.randomUUID() + "@EXAMPLE.COM";
        var result = request("POST", "/api/v1/auth/register", Map.of("firstName", "New", "lastName", "Customer", "email", email,
            "password", "Password123!", "role", "AGENT", "phoneNumber", "9876543210", "dateOfBirth", "1990-05-15", "address", "A valid address"), "", 201);
        assertThat(result.path("data").path("role").asText()).isEqualTo("ROLE_CUSTOMER");
        String auth = result.path("data").path("accessToken").asText();
        assertThat(request("GET", "/api/v1/customers/me", null, auth, 200).path("data").path("email").asText()).isEqualTo(email.toLowerCase(Locale.ROOT));
        request("GET", "/api/v1/customers", null, auth, 403);
    }
    @Test void invalidBirthDateReturnsValidationError() throws Exception {
        request("POST", "/api/v1/auth/register", Map.of("firstName", "New", "lastName", "Customer", "email", "new-" + UUID.randomUUID() + "@example.com", "password", "Password123!", "dateOfBirth", "not-a-date"), "", 400);
    }
    @Test void loginIsCaseInsensitiveAndRejectsWrongPassword() throws Exception {
        request("POST", "/api/v1/auth/login", Map.of("email", owner.getEmail().toUpperCase(Locale.ROOT), "password", "Password123!"), "", 200);
        request("POST", "/api/v1/auth/login", Map.of("email", owner.getEmail(), "password", "wrong-password"), "", 401);
    }
    @Test void customerCanUpdateOwnProfileAndClearOptionalFields() throws Exception {
        var body = new HashMap<String, Object>(); body.put("phoneNumber", "9876543210"); body.put("dateOfBirth", "1991-06-01"); body.put("address", "Updated residential address"); body.put("nationalId", null); body.put("emergencyContactPhone", null);
        var result = request("PUT", "/api/v1/customers/" + customer.getId(), body, ownerToken, 200);
        assertThat(result.path("data").path("address").asText()).isEqualTo("Updated residential address");
        request("GET", "/api/v1/customers/" + customer.getId(), null, token(user(Role.ROLE_CUSTOMER)), 403);
    }
    @Test void quoteAndActivationUseServerPremiumAndRoles() throws Exception {
        assertThat(request("POST", "/api/v1/policies/quote", policyBody(), ownerToken, 200).path("data").decimalValue()).isEqualByComparingTo("125.00");
        long id = policy(false);
        assertThat(request("GET", "/api/v1/policies/" + id, null, ownerToken, 200).path("data").path("customerName").asText()).isEqualTo("Integration Fixture");
        request("PATCH", "/api/v1/policies/" + id + "/status?status=ACTIVE", null, ownerToken, 403);
        request("PATCH", "/api/v1/policies/" + id + "/status?status=ACTIVE", null, agentToken, 200);
        request("PATCH", "/api/v1/policies/" + id + "/status?status=EXPIRED", null, agentToken, 400);
    }
    @Test void claimsFollowReviewWorkflowAndCannotExceedAggregateCoverage() throws Exception {
        long policyId = policy(true); long first = claim(policyId, 75000);
        var notes = Map.of("reviewNotes", "Supporting evidence has been carefully verified.");
        request("POST", "/api/v1/claims/" + first + "/approve", notes, agentToken, 400);
        request("POST", "/api/v1/claims/" + first + "/review", null, agentToken, 200);
        request("POST", "/api/v1/claims/" + first + "/approve", notes, agentToken, 200);
        request("POST", "/api/v1/claims/" + first + "/reject", notes, agentToken, 400);
        long second = claim(policyId, 50000);
        request("POST", "/api/v1/claims/" + second + "/review", null, agentToken, 200);
        request("POST", "/api/v1/claims/" + second + "/approve", notes, agentToken, 400);
        assertThat(request("GET", "/api/v1/policies/" + policyId, null, ownerToken, 200).path("data").path("approvedClaims").asLong()).isEqualTo(1);
    }
    @Test void pendingClaimCanBeWithdrawnOnlyByOwnerBeforeReview() throws Exception {
        long id = claim(policy(true), 1000);
        request("POST", "/api/v1/claims/" + id + "/withdraw", null, agentToken, 403);
        request("POST", "/api/v1/claims/" + id + "/withdraw", null, ownerToken, 200);
        request("POST", "/api/v1/claims/" + id + "/review", null, agentToken, 400);
    }
    @Test void agentCannotAccessAnotherAgentsRecords() throws Exception {
        long p = policy(true); long c = claim(p, 1000); String other = token(user(Role.ROLE_AGENT));
        for (String path : List.of("/customers/" + customer.getId(), "/policies/" + p, "/claims/" + c, "/risk/" + customer.getId(), "/policies/customer/" + customer.getId(), "/claims/policy/" + p)) request("GET", "/api/v1" + path, null, other, 403);
        request("POST", "/api/v1/claims/" + c + "/review", null, other, 403);
    }
    @Test void dashboardAndStatusFiltersAreScoped() throws Exception {
        long p = policy(true); claim(p, 1000);
        var metrics = request("GET", "/api/v1/dashboard", null, ownerToken, 200).path("data");
        assertThat(metrics.path("totalPolicies").asInt()).isEqualTo(1);
        assertThat(metrics.path("totalCoverage").asInt()).isEqualTo(100000);
        assertThat(request("GET", "/api/v1/claims?status=APPROVED", null, agentToken, 200).path("data").path("totalElements").asInt()).isZero();
        assertThat(request("GET", "/api/v1/policies?status=PENDING", null, ownerToken, 200).path("data").path("totalElements").asInt()).isZero();
    }
    @Test void malformedQueriesReturn400AndMissingTokenReturns401() throws Exception {
        for (String path : List.of("/policies?size=1000", "/customers?page=-1", "/claims?sortBy=password", "/policies?direction=sideways", "/claims?status=PAID")) request("GET", "/api/v1" + path, null, agentToken, 400);
        request("GET", "/api/v1/policies", null, "not-a-token", 401);
    }
    @Test void disabledUserCannotReuseExistingToken() throws Exception {
        owner.setEnabled(false); users.saveAndFlush(owner);
        request("GET", "/api/v1/policies", null, ownerToken, 401);
    }
    @Test void assessmentUsesActualAgeAndPersistsRisk() throws Exception {
        var result = request("POST", "/api/v1/risk/assess/" + customer.getId(), null, agentToken, 200).path("data");
        assertThat(result.path("riskLevel").asText()).isEqualTo("LOW");
        assertThat(request("GET", "/api/v1/risk/" + customer.getId(), null, agentToken, 200).path("data").path("id").asLong()).isEqualTo(result.path("id").asLong());
    }

    @Test void passwordChangeRevokesOldSessionsAndVerifiesCurrentPassword() throws Exception {
        request("POST", "/api/v1/auth/password", Map.of("currentPassword", "wrong-password", "newPassword", "AnewPassword123!"), ownerToken, 400);
        String replacement = request("POST", "/api/v1/auth/password", Map.of("currentPassword", "Password123!", "newPassword", "AnewPassword123!"), ownerToken, 200)
            .path("data").path("accessToken").asText();
        request("GET", "/api/v1/policies", null, ownerToken, 401);
        request("GET", "/api/v1/policies", null, replacement, 200);
        request("POST", "/api/v1/auth/login", Map.of("email", owner.getEmail(), "password", "Password123!"), "", 401);
        request("POST", "/api/v1/auth/login", Map.of("email", owner.getEmail(), "password", "AnewPassword123!"), "", 200);
    }

    @Test void onlyAdministratorsCanCreateStaffAndSuspensionRevokesSessions() throws Exception {
        User admin = user(Role.ROLE_ADMIN); String adminToken = token(admin);
        var body = Map.of("firstName", "New", "lastName", "Agent", "email", "staff-" + UUID.randomUUID() + "@example.com", "password", "Password123!", "role", "AGENT");
        request("POST", "/api/v1/team", body, agentToken, 403);
        var member = request("POST", "/api/v1/team", body, adminToken, 201).path("data");
        assertThat(member.path("role").asText()).isEqualTo("ROLE_AGENT");
        long memberId = member.path("id").asLong();
        String memberToken = token(users.findById(memberId).orElseThrow());
        request("PATCH", "/api/v1/team/" + memberId + "/enabled?enabled=false", null, adminToken, 200);
        request("GET", "/api/v1/policies", null, memberToken, 401);
        request("PATCH", "/api/v1/team/" + memberId + "/enabled?enabled=true", null, adminToken, 200);
        request("GET", "/api/v1/policies", null, memberToken, 401);
        request("PATCH", "/api/v1/team/" + admin.getId() + "/enabled?enabled=false", null, adminToken, 400);
    }

    @Test void reassignmentChangesAgentAccessImmediately() throws Exception {
        String adminToken = token(user(Role.ROLE_ADMIN)); User next = user(Role.ROLE_AGENT);
        request("PATCH", "/api/v1/customers/" + customer.getId() + "/agent?agentId=" + next.getId(), null, agentToken, 403);
        request("PATCH", "/api/v1/customers/" + customer.getId() + "/agent?agentId=" + next.getId(), null, adminToken, 200);
        request("GET", "/api/v1/customers/" + customer.getId(), null, agentToken, 403);
        request("GET", "/api/v1/customers/" + customer.getId(), null, token(next), 200);
        request("PATCH", "/api/v1/customers/" + customer.getId() + "/agent?agentId=" + owner.getId(), null, adminToken, 400);
    }

    @Test void customerReactivationDoesNotReviveOldSessions() throws Exception {
        String adminToken = token(user(Role.ROLE_ADMIN));
        request("PATCH", "/api/v1/customers/" + customer.getId() + "/enabled?enabled=false", null, adminToken, 200);
        request("GET", "/api/v1/dashboard", null, ownerToken, 401);
        request("PATCH", "/api/v1/customers/" + customer.getId() + "/enabled?enabled=true", null, adminToken, 200);
        request("GET", "/api/v1/dashboard", null, ownerToken, 401);
    }

    @Test void localBrowserOriginCanAuthenticateButUnknownOriginsCannot() throws Exception {
        mvc.perform(options("/api/v1/auth/login").contextPath("/api/v1").header("Origin", "http://127.0.0.1:5173")
            .header("Access-Control-Request-Method", "POST").header("Access-Control-Request-Headers", "content-type"))
            .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin", "http://127.0.0.1:5173"));
        mvc.perform(options("/api/v1/auth/login").contextPath("/api/v1").header("Origin", "https://untrusted.invalid")
            .header("Access-Control-Request-Method", "POST")).andExpect(status().isForbidden());
    }

    @Test void approvedClaimCountsBelongToTheirPolicyAndNotTheWholeCustomer() throws Exception {
        long first = policy(true); long second = policy(true); long claim = claim(first, 1000);
        request("POST", "/api/v1/claims/" + claim + "/review", null, agentToken, 200);
        request("POST", "/api/v1/claims/" + claim + "/approve", Map.of("reviewNotes", "The supporting evidence is complete."), agentToken, 200);
        assertThat(request("GET", "/api/v1/policies/" + second, null, ownerToken, 200).path("data").path("approvedClaims").asInt()).isZero();
    }

    @Test void pendingPolicyCanBeEditedButActiveContractsAndOwnershipCannot() throws Exception {
        long id = policy(false);
        var body = new HashMap<>(policyBody()); body.put("coverageAmount", 200000);
        var updated = request("PUT", "/api/v1/policies/" + id, body, agentToken, 200).path("data");
        assertThat(updated.path("premiumAmount").decimalValue()).isEqualByComparingTo("250.00");
        body.put("customerId", customer.getId() + 1);
        request("PUT", "/api/v1/policies/" + id, body, agentToken, 400);
        body.put("customerId", customer.getId());
        request("PATCH", "/api/v1/policies/" + id + "/status?status=ACTIVE", null, agentToken, 200);
        request("PUT", "/api/v1/policies/" + id, body, agentToken, 400);
    }

    @Test void fullNameSearchFindsCustomersAndTheirPolicies() throws Exception {
        policy(false);
        assertThat(request("GET", "/api/v1/customers?search=Integration%20Fixture", null, agentToken, 200).path("data").path("totalElements").asInt()).isEqualTo(1);
        assertThat(request("GET", "/api/v1/policies?search=Integration%20Fixture", null, agentToken, 200).path("data").path("totalElements").asInt()).isEqualTo(1);
    }

    @Test void overduePendingApplicationsCancelAndTodaysActivePolicyStaysInForce() throws Exception {
        long overdueId = policy(false); long currentId = policy(true);
        var overdue = policyRepository.findById(overdueId).orElseThrow();
        overdue.setStartDate(LocalDate.now().minusYears(1)); overdue.setEndDate(LocalDate.now().minusDays(1));
        var current = policyRepository.findById(currentId).orElseThrow();
        current.setStartDate(LocalDate.now().minusDays(1)); current.setEndDate(LocalDate.now());
        policyRepository.flush(); policyService.expireOverduePolicies();
        assertThat(policyRepository.findById(overdueId).orElseThrow().getStatus()).isEqualTo(PolicyStatus.CANCELLED);
        assertThat(policyRepository.findById(currentId).orElseThrow().isActiveAndInForce()).isTrue();
    }

    @Test void teamSearchAndAgentAssignmentChoicesAreFilteredOnTheServer() throws Exception {
        String admin = token(user(Role.ROLE_ADMIN));
        var agents = request("GET", "/api/v1/team?search=Integration%20Fixture&role=ROLE_AGENT&enabled=true", null, admin, 200).path("data");
        assertThat(agents.path("totalElements").asInt()).isEqualTo(1);
        assertThat(agents.path("content").get(0).path("id").asLong()).isEqualTo(agent.getId());
        assertThat(request("GET", "/api/v1/team?role=ROLE_CUSTOMER", null, admin, 200).path("data").path("totalElements").asInt()).isZero();
        request("GET", "/api/v1/team", null, agentToken, 403);
    }
}
