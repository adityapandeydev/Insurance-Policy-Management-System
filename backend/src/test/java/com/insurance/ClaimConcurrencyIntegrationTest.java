package com.insurance;

import com.insurance.dto.request.ClaimReviewRequest;
import com.insurance.entity.*;
import com.insurance.enums.*;
import com.insurance.exception.BusinessRuleException;
import com.insurance.repository.*;
import com.insurance.service.ClaimService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest(properties = {"spring.jpa.properties.hibernate.show_sql=false", "logging.level.org.hibernate.SQL=WARN", "logging.level.org.springframework.security=WARN"})
class ClaimConcurrencyIntegrationTest {
    @Autowired PlatformTransactionManager transactions;
    @Autowired UserRepository users;
    @Autowired CustomerRepository customers;
    @Autowired PolicyRepository policies;
    @Autowired ClaimRepository claims;
    @Autowired ClaimService service;
    record Fixture(Long user, Long customer, Long policy, Long firstClaim, Long secondClaim) {}

    @Test void concurrentApprovalsCannotOverspendPolicyCoverage() throws Exception {
        var tx = new TransactionTemplate(transactions);
        Fixture fixture = tx.execute(status -> {
            User user = users.save(User.builder().email("concurrency-" + UUID.randomUUID() + "@example.com")
                .firstName("Concurrency").lastName("Fixture").password("unused-test-fixture")
                .role(Role.ROLE_CUSTOMER).enabled(false).build());
            Customer customer = customers.save(Customer.builder().user(user).build());
            Policy policy = policies.save(Policy.builder().policyNumber("TEST-" + UUID.randomUUID().toString().substring(0, 20))
                .policyName("Concurrent approval test").policyType(PolicyType.HEALTH).status(PolicyStatus.ACTIVE)
                .startDate(LocalDate.now().minusDays(1)).endDate(LocalDate.now().plusYears(1))
                .coverageAmount(new BigDecimal("100000")).premiumAmount(new BigDecimal("125"))
                .premiumFrequency("MONTHLY").customer(customer).build());
            var ids = new ArrayList<Long>();
            for (int i = 0; i < 2; i++) ids.add(claims.save(Claim.builder()
                .claimNumber("TEST-" + UUID.randomUUID().toString().substring(0, 20)).description("A concurrency test claim fixture")
                .claimAmount(new BigDecimal("60000")).status(ClaimStatus.UNDER_REVIEW).incidentDate(LocalDate.now())
                .submittedAt(LocalDateTime.now()).customer(customer).policy(policy).build()).getId());
            return new Fixture(user.getId(), customer.getId(), policy.getId(), ids.get(0), ids.get(1));
        });
        assertThat(fixture).isNotNull();
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            List<Future<Boolean>> outcomes = new ArrayList<>();
            for (Long claimId : List.of(fixture.firstClaim(), fixture.secondClaim())) outcomes.add(executor.submit(() -> {
                start.await();
                SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                    "concurrency-admin", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
                try {
                    service.approveClaim(claimId, ClaimReviewRequest.builder().reviewNotes("Verified concurrency test documents.").build());
                    return true;
                } catch (BusinessRuleException expected) {
                    assertThat(expected.getMessage()).contains("coverage"); return false;
                } finally { SecurityContextHolder.clearContext(); }
            }));
            start.countDown();
            assertThat(List.of(outcomes.get(0).get(30, TimeUnit.SECONDS), outcomes.get(1).get(30, TimeUnit.SECONDS)))
                .containsExactlyInAnyOrder(true, false);
            tx.executeWithoutResult(status -> {
                assertThat(claims.sumApprovedClaimAmountForPolicy(fixture.policy())).isEqualByComparingTo("60000");
                assertThat(claims.countByPolicyIdAndStatus(fixture.policy(), ClaimStatus.APPROVED)).isEqualTo(1);
            });
        } finally {
            executor.shutdownNow();
            executor.awaitTermination(30, TimeUnit.SECONDS);
            tx.executeWithoutResult(status -> {
                claims.deleteAllById(List.of(fixture.firstClaim(), fixture.secondClaim())); claims.flush();
                policies.deleteById(fixture.policy()); policies.flush();
                customers.deleteById(fixture.customer()); customers.flush();
                users.deleteById(fixture.user()); users.flush();
            });
        }
    }
}
