# SecureInsure

A complete local insurance workspace with a React interface, Spring Boot API, and PostgreSQL persistence. Customers manage their protection; agents manage assigned relationships and claims; administrators manage the organization and access.

## Run with your existing database

Requirements: Java 21+ (also verified with Java 25), Maven, Node 24+, and PostgreSQL. Commands below start in the repository root.

1. Configure the database in `backend/.env`. This file is ignored by Git. Copy `backend/.env.example` for a new installation.
2. Start the API:

   ```powershell
   cd backend
   mvn spring-boot:run
   ```

3. In another terminal, start the interface:

   ```powershell
   cd frontend
   bun install --frozen-lockfile
   npm run dev
   ```

Open [the workspace](http://127.0.0.1:5173). The Vite server proxies `/api/v1` to the API at port 8080. Override `VITE_API_URL` only when deploying the interface against a different API origin. Configure that origin in `APP_ALLOWED_ORIGINS` on the API.

For a packaged API, run `mvn package` inside `backend`, then:

```powershell
java '-Duser.timezone=Asia/Kolkata' -jar target/insurance-policy-management-1.0.0.jar
```

Policy dates and the midnight expiry job use the JVM timezone. The supplied container sets Asia/Kolkata. Use the same timezone when running the standalone JAR.

## Run the whole stack with Docker

```powershell
docker compose up --build -d
```

Open [the containerized workspace](http://localhost:8088). The API is available on port 8081 and the isolated PostgreSQL instance on port 5433, so the stack does not replace an existing local database on 5432. Data persists in the project-scoped `insurance_data` volume. `docker compose down` stops the stack and retains that volume.

The root Compose stack is the supported local container setup. To run only the API and database, use `docker compose up --build -d app` from the repository root.

## Demo sign-in

The V6 demo accounts use **`password`**.

| Workspace | Email | Password |
| --- | --- | --- |
| Administrator | `admin@insurance.com` | `password` |
| Agent | `agent.sarah@insurance.com` | `password` |
| Agent | `agent.mike@insurance.com` | `password` |
| Customer | `john.doe@email.com` | `password` |
| Customer | `jane.smith@email.com` | `password` |

Existing accounts may have different passwords if changed previously. Public registration always creates a customer; administrators create staff from **Team & access**. New customers are assigned to the first enabled agent, when one exists. Administrators can reassign them from a customer profile.

## Workflows

- **Customer:** register → review profile → apply for coverage → agent activation → file a claim → track the review and decision.
- **Agent:** create customer → assess risk → issue or edit a pending policy → activate → review claims → approve or reject with notes.
- **Administrator:** all organization records, staff provisioning and suspension, customer access controls, and agent reassignment.
- **Account security:** change a password from **Account & security**. Other sessions are invalidated. Disabled accounts cannot reuse tokens, including after access is restored.

Policy transitions:

```text
PENDING ──→ ACTIVE ──→ EXPIRED
   │           │
   └───────────┴────→ CANCELLED
```

Pending applications whose end dates pass are cancelled. Overdue active policies expire. Reconciliation runs at startup and midnight. Future-dated active policies cannot accept claims before their start date. Contract terms can only be edited while pending. Policies with claim history are retained.

Claim transitions:

```text
PENDING ──→ UNDER_REVIEW ──→ APPROVED
   │              └──────→ REJECTED
   └──────→ WITHDRAWN
```

Review must start before a decision. Only the owning customer can withdraw a pending claim. Final decisions cannot change. Approved claims are serialized against the policy in PostgreSQL, and their combined value cannot exceed coverage. Optimistic versions reject competing stale writes.

## Premiums and risk

All amounts are INR, with paise preserved in financial displays. Premiums are calculated by the server; the client cannot supply a premium.

```text
Annual premium = coverage × policy base rate × assessed risk multiplier
```

Base rates: life 0.5%, health 1%, vehicle 2%, property 0.8%, travel 3%. Risk multipliers: low 1×, medium 1.5×, high 2×. Unassessed customers use medium risk. Monthly, quarterly, semiannual, and annual schedules are supported.

Risk combines age (30%), active coverage (40%), and approved claim history (30%). Recalculate after profile, coverage, or claim changes. It informs future quotes; existing premiums stay fixed.

This system records insurance applications and claim decisions. It does not charge premiums, transfer claim payouts, send email/SMS, or connect to external underwriting or KYC services.

## Validation

From `backend`:

```powershell
mvn verify
```

The integration suite uses the configured project database. Ordinary HTTP fixtures roll back. The concurrency test deletes only its own uniquely identified fixtures. The migration test creates and removes only its own random schema. It never cleans the application's public schema. PostgreSQL must be running and the test database role must be allowed to create a schema.

From `frontend`:

```powershell
npm test
npm run lint
npm run build
```

The frontend tests cover session expiry, invalid identity, safe hydration, logout, financial formatting, and useful API errors. CI runs the backend suite against a separate PostgreSQL service and the frontend checks against Node 24.


## Database compatibility

Existing V1–V10 migration files are unchanged. The additive V7.1 compatibility migration supplies missing demo IDs required by V8/V10 on a fresh database. Flyway's out-of-order mode allows existing installations to apply this compatibility fix without rewriting their installed checksums. V11 adds workflow concurrency versions; V12 repairs invalid agent assignments; V13 adds account/session versions. The compatibility staff account is disabled and cannot sign in.

## Deployment configuration

For a deployment outside your computer, activate the `production` Spring profile and supply `SPRING_DATASOURCE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, a random base64 `JWT_SECRET` of at least 32 bytes, and `APP_ALLOWED_ORIGINS`. The production profile requires these values and disables Swagger. Use HTTPS at the reverse proxy. Demo data and demo credentials are intended for local use.

API health: [health endpoint](http://localhost:8080/api/v1/actuator/health). Local API reference: [Swagger](http://localhost:8080/api/v1/swagger-ui.html).

The UI uses system fonts and local assets, honors reduced motion, supports light/dark themes, and includes native modal focus management, mobile navigation focus containment, and `Ctrl/Cmd K` page navigation.
