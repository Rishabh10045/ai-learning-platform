// Java + Spring Boot, web and security pages (P1): REST design, validation, RFC 9457, Spring Security, JWT, OAuth 2 / OIDC.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { javaCode } from './topic-pages-java-code.js';

const sf = path => 'https://docs.spring.io/spring-framework/reference/' + path;
const ss = path => 'https://docs.spring.io/spring-security/reference/' + path;
const rfc = (n, title) => source('RFC ' + n + ' · ' + title, 'https://www.rfc-editor.org/rfc/rfc' + n);

export const javaPagesE = {
  'java-rest': makePage('java-rest', {
    title: 'REST design',
    why: 'Every backend interview includes API design: resource naming, the right HTTP methods and status codes, idempotency, pagination, versioning and concurrency control. A 5-year developer is expected to design an API that clients can retry safely and evolve without breaking them, and to explain the choices.',
    visual: 'A REST API is a library catalogue. Resources are books with stable addresses (URLs); HTTP methods are the few actions the librarian understands: look at it (GET), add a new one (POST), replace it (PUT), change part of it (PATCH), remove it (DELETE). Status codes are the librarian\'s short replies.',
    sections: [
      section('java-rest-resources', 'Resources, methods and status codes',
        'Model nouns as resources with plural paths: /shows, /shows/{id}, /bookings/{id}/seats. Use HTTP methods for verbs: GET reads and must not change state; POST creates or triggers a process; PUT replaces a resource at a known URL; PATCH changes part of it; DELETE removes it. Keep actions that do not fit CRUD as sub-resources or commands, for example POST /bookings/{id}/cancellation.',
        'Return precise status codes: 200 OK with a body, 201 Created with a Location header for new resources (as in the example), 202 Accepted for async work, 204 No Content when there is no body. Client errors: 400 for invalid input, 401 when not authenticated, 403 when authenticated but not allowed, 404 not found, 409 conflict (seat already taken), 412 precondition failed, 422 when the request is well formed but violates business rules, 429 rate limited. Server errors are 5xx and should be rare and alerting.',
        'Safe methods (GET, HEAD) do not change state. Idempotent methods (GET, PUT, DELETE) produce the same server state when repeated: deleting twice leaves the resource deleted, though the second call may return 404. POST is not idempotent by default, which matters when clients retry after a timeout.'),
      section('java-rest-concurrency', 'Idempotency, concurrency and pagination',
        'Networks fail after the server has done the work, so clients retry. For POST operations like payments or bookings, accept an Idempotency-Key header: store the key with the result, and when the same key arrives again return the stored result instead of repeating the work. This turns a retried "create booking" into a safe operation.',
        'Prevent lost updates with optimistic concurrency. Return an ETag (a version) on GET; the client sends If-Match with that ETag on PUT or PATCH; if the resource changed in between, return 412 Precondition Failed and the client re-reads. In JPA this maps naturally to a @Version column.',
        'Paginate every list. Offset pagination (?page=3&size=20) is simple but slow and unstable on large, changing tables. Cursor or keyset pagination (?after=<lastId>&limit=20) uses an index seek and does not skip or duplicate rows when data changes, so prefer it for feeds and large tables. Return the next cursor in the response.'),
      section('java-rest-evolution', 'Versioning, errors and documentation',
        'Evolve APIs compatibly: add optional fields, never rename or remove fields that clients use, and make clients ignore unknown fields. For breaking changes, version explicitly, most commonly in the path (/v2/bookings) or a header; Spring Framework 7 adds first-class API versioning support. Run the old and new versions side by side and track usage before removing the old one.',
        'Use one error format for all errors, RFC 9457 problem details, so clients handle failures consistently (see the RFC 9457 page). Never leak stack traces or internal messages. Validate input at the edge with Bean Validation and return all field errors at once.',
        'Document with OpenAPI (springdoc-openapi generates it from controllers), and treat the spec as a contract: review changes, and add contract tests so producers cannot break consumers silently. Good APIs are boring and predictable.')
    ],
    steps: ['Client sends POST /bookings with Idempotency-Key', 'Server validates input, creates the booking, returns 201 + Location', 'Client GETs the booking and receives an ETag', 'Client PUTs a change with If-Match: stale ETag → 412, fresh ETag → 200', 'Retried DELETE stays safe: 204, then 404'],
    code: javaCode['java-rest'],
    mistakes: [
      'Using verbs in URLs like /createBooking or /getShows.',
      'Returning 200 with an error message in the body.',
      'Confusing 401 and 403.',
      'Making POST payment or booking endpoints non-idempotent while clients retry.',
      'Returning unbounded lists without pagination.'
    ],
    failures: [
      'A mobile app retried POST /payments after a timeout and users were charged twice because there was no idempotency key.',
      'Two admins edited the same show; the second save silently overwrote the first because the API had no ETag or version check.',
      'Renaming a JSON field from seatNo to seatNumber broke an older Android app version still used by 30 percent of users.'
    ],
    tradeoffs: [
      ['Offset pagination', 'Small tables, admin screens needing page numbers.', 'Large or fast-changing tables, infinite scroll.', 'Keyset (cursor) pagination.'],
      ['URI versioning (/v2)', 'Public APIs with clear, cacheable versions.', 'Internal APIs that can evolve compatibly.', 'Additive changes without versions.'],
      ['PATCH', 'Partial updates of large resources.', 'Simple resources where full replacement is clearer.', 'PUT with the full representation.']
    ],
    questions: [
      ['What makes an API RESTful?', 'Resources with stable URLs, standard HTTP methods and status codes, stateless requests and representations like JSON.', 'Clients act on resources such as /bookings/{id} using GET, POST, PUT, PATCH and DELETE. Each request carries everything needed, so servers can scale horizontally. Status codes and headers like ETag and Location carry meaning.', 'Do not call any JSON-over-HTTP endpoint RESTful.',
        ['What is HATEOAS?', 'Responses include links to related actions; rarely used fully in practice.'],
        ['Why should GET not change state?', 'Caches, crawlers and retries assume GET is safe.']],
      ['PUT versus PATCH versus POST?', 'POST creates or triggers; PUT replaces at a known URL and is idempotent; PATCH partially updates.', 'POST /bookings lets the server assign the id and returns 201 with Location. PUT /bookings/{id} sends the full new state, so repeating it is harmless. PATCH sends only changed fields, for example with JSON Merge Patch.', 'Do not say PUT and PATCH are the same.',
        ['Is PATCH idempotent?', 'Not necessarily; it depends on the patch operation.'],
        ['Can PUT create a resource?', 'Yes, if the client chooses the URL and it does not exist yet.']],
      ['Which status codes do you use for common cases?', '200, 201, 204, 400, 401, 403, 404, 409, 412, 422, 429 and 5xx.', '201 with Location for creation, 204 for success without a body, 409 for conflicts like a taken seat, and 412 for failed If-Match. 401 means not authenticated and 403 means authenticated but not allowed. 5xx is reserved for server faults.', 'Do not return 200 for errors.',
        ['When do you use 202?', 'When work is accepted but processed asynchronously.'],
        ['400 or 422 for a business rule failure?', '422 when the input is valid JSON but breaks a rule; many teams use 400 consistently.']],
      ['What does idempotent mean and why does it matter?', 'Repeating the request leaves the same server state.', 'Clients and proxies retry after timeouts, and the first attempt may have succeeded. GET, PUT and DELETE are idempotent by definition; POST needs an Idempotency-Key to be safe. Without that, retries create duplicates.', 'Do not confuse idempotent with safe.',
        ['How do you implement an idempotency key?', 'Store the key with the response in a unique-key table and return the stored response on repeats.'],
        ['How long do you keep keys?', 'Long enough to cover client retries, often 24 hours.']],
      ['How do you prevent lost updates in an API?', 'Optimistic concurrency with ETag and If-Match, returning 412 on mismatch.', 'GET returns an ETag derived from a version column. Updates must send If-Match with that ETag, and the server rejects stale ones. This maps to JPA @Version.', 'Do not rely on last-write-wins for shared resources.',
        ['What is If-None-Match used for?', 'Conditional GET returning 304 Not Modified, saving bandwidth.'],
        ['What if the client omits If-Match?', 'Require it with 428 Precondition Required for sensitive resources.']],
      ['Offset or keyset pagination?', 'Keyset for large or changing data; offset for small, page-numbered lists.', 'OFFSET makes the database scan and discard rows, so deep pages get slower, and inserts shift pages. Keyset uses WHERE id > lastId ORDER BY id LIMIT n with an index seek. It returns a cursor instead of page numbers.', 'Do not use OFFSET 100000 on a hot table.',
        ['How do you keyset-paginate by a non-unique column?', 'Use a tuple like (created_at, id) as the cursor.'],
        ['How do you return the cursor?', 'In the body or a Link header with rel="next".']],
      ['How do you version and evolve an API?', 'Prefer additive, compatible changes; version explicitly only for breaking changes.', 'Adding optional fields is safe if clients ignore unknown fields. Renaming or removing fields is breaking, so I introduce /v2 or a version header and run both. I track usage of the old version before retiring it.', 'Do not break existing clients without a version.',
        ['How do you make Jackson ignore unknown fields?', 'Boot disables FAIL_ON_UNKNOWN_PROPERTIES by default.'],
        ['What is a deprecation header?', 'A response header (Deprecation, Sunset) telling clients when a version goes away.']],
      ['Scenario: users were charged twice after the app retried a payment request. How do you fix the API?', 'Require an Idempotency-Key on POST /payments and return the stored result for repeats.', 'The first attempt succeeded but the response was lost, so the retry charged again. I would store each key with its result in a table with a unique constraint, process the first request, and return the saved response for duplicates. Concurrent duplicates wait or get 409 until the first finishes.', 'Do not tell clients to stop retrying.',
        ['Where should the key be generated?', 'On the client, once per user intent.'],
        ['What if the same key comes with a different body?', 'Return 422 because the key is being misused.']],
      ['Scenario: two admins edit the same show and one change disappears. How do you fix it?', 'Add a version column, return it as ETag and require If-Match on updates.', 'The second save overwrote the first because the API had no concurrency check. With @Version and ETag, the stale update gets 412 and the admin UI reloads and merges. This is optimistic locking at the API level.', 'Do not add pessimistic locks across user think time.',
        ['How does JPA handle the version?', '@Version increments on update and throws OptimisticLockException on mismatch.'],
        ['What does the UI do on 412?', 'Show the latest data and let the user reapply changes.']],
      ['Scenario: design GET /shows for a city with filters and infinite scroll.', 'GET /cities/{city}/shows?date=&genre=&after=<cursor>&limit=20 with keyset pagination.', 'Filters are query parameters, results are sorted by a stable key such as (startTime, id), and the response returns nextCursor. Responses can be cached briefly by city and date with Cache-Control. Limits are capped to protect the database.', 'Do not return all shows at once.',
        ['Which index supports it?', 'A composite index on (city_id, start_time, id).'],
        ['How do you cache it?', 'Short Cache-Control max-age at the CDN, or Redis by query key.']]
    ],
    revision: [
      'Nouns in paths; GET/POST/PUT/PATCH/DELETE as verbs.',
      '201 + Location, 204, 400/401/403/404/409/412/422/429.',
      'Idempotent: GET, PUT, DELETE; POST needs Idempotency-Key.',
      'ETag + If-Match → 412 prevents lost updates.',
      'Keyset pagination for large lists.',
      'Additive evolution; version only for breaking changes.'
    ],
    docs: [rfc(9110, 'HTTP Semantics'), source('Spring Framework reference · Annotated controllers', sf('web/webmvc/mvc-controller.html')), source('IETF draft · The Idempotency-Key HTTP header field', 'https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/')]
  }),

  'java-validation': makePage('java-validation', {
    title: 'Validation',
    why: 'Bad input causes data corruption, confusing errors and security holes. Interviewers ask how Bean Validation works in Spring, @Valid versus @Validated, custom and cross-field constraints, validation groups, and where validation belongs (edge, domain, database). A clear layered answer shows maturity.',
    visual: 'Validation is airport security in layers: the check-in desk looks at your ticket format (request validation), security checks the rules for what you carry (domain rules), and the gate checks the final boarding list (database constraints). Each layer catches different problems.',
    sections: [
      section('java-validation-basics', 'Bean Validation in Spring',
        'Jakarta Bean Validation (Hibernate Validator is the implementation) checks constraints declared as annotations: @NotNull, @NotBlank, @Size, @Min, @Max, @Email, @Pattern, @Positive, @Past, @Future and more. spring-boot-starter-validation adds it. Put @Valid on a @RequestBody parameter and Spring validates before the controller method runs.',
        'When validation fails, Spring throws MethodArgumentNotValidException, which Boot maps to 400. A @RestControllerAdvice (or Boot\'s ProblemDetail support) should return every field error at once, as the example prints all five violations, so the client can fix the form in one round trip.',
        '@Valid also cascades into nested objects and collection elements, for example List<@Valid SeatRequest> seats. Records work well as request DTOs: put constraints on the record components.'),
      section('java-validation-advanced', 'Method validation, groups and custom constraints',
        '@Validated on a class enables method validation: constraints on @PathVariable, @RequestParam and service method parameters are checked through a proxy, throwing ConstraintViolationException (or, from Spring 6.1, HandlerMethodValidationException for controllers). @Validated also accepts validation groups, for example different rules for Create and Update.',
        'Custom constraints combine an annotation with a ConstraintValidator implementation, for example @ValidSeatCode checking a seat pattern against the venue layout. Cross-field rules, like "end date after start date" or "seats must not repeat", belong in a class-level constraint or the record\'s compact constructor.',
        'Keep validators fast and side-effect free. A validator that queries the database (for example "email not already registered") is tempting but racy: two requests can pass the check at the same time. Uniqueness must ultimately be enforced by a database unique constraint, with the violation translated to 409.'),
      section('java-validation-layers', 'Where each rule belongs',
        'Edge validation (request DTOs) checks shape and format: required fields, lengths, patterns, ranges. It protects the system from garbage and gives precise field errors. Domain validation lives in the domain model: invariants like "a confirmed booking cannot change seats" belong in the entity or service methods, not in annotations.',
        'Database constraints (NOT NULL, UNIQUE, CHECK, foreign keys) are the last line of defence and the only one that is safe under concurrency. Use all three layers; they catch different classes of bugs, and the database also protects against batch jobs and other services that skip your API.',
        'Never trust client-side validation alone, and never echo raw input back in error messages unescaped. Limit request sizes (spring.servlet.multipart.max-file-size, server.tomcat.max-swallow-size) and collection sizes with @Size to protect memory.')
    ],
    steps: ['Request JSON bound to a DTO record', '@Valid triggers constraint checks (cascading into nested objects)', 'Violations collected: MethodArgumentNotValidException', 'Advice returns 400 with every field error', 'Domain rules and DB constraints enforce the rest'],
    code: javaCode['java-validation'],
    mistakes: [
      'Forgetting @Valid on the @RequestBody parameter, so nothing is validated.',
      'Returning only the first validation error.',
      'Checking uniqueness only in a validator without a database unique constraint.',
      'Putting business invariants into DTO annotations only.',
      'Using @NotNull on strings where @NotBlank is meant.'
    ],
    failures: [
      'A missing @Valid let empty seat lists through; the booking service created zero-seat bookings that broke invoices.',
      'Two signups with the same email passed an "email unique" validator concurrently, creating duplicate accounts.',
      'An unbounded list parameter allowed a client to send 100,000 seat ids in one request and exhausted memory.'
    ],
    tradeoffs: [
      ['Annotations on DTOs', 'Format and shape rules at the API edge.', 'Rules that depend on entity state.', 'Domain methods enforcing invariants.'],
      ['Validator querying the DB', 'Friendly early feedback for rare conflicts.', 'As the only guarantee of uniqueness.', 'Unique constraint + 409 mapping.'],
      ['Validation groups', 'Same DTO with different create/update rules.', 'Groups multiply and confuse.', 'Separate DTOs per operation.']
    ],
    questions: [
      ['How do you validate a request body in Spring Boot?', 'Add constraints to the DTO and @Valid on the @RequestBody parameter.', 'spring-boot-starter-validation brings Hibernate Validator. Spring validates before the handler runs and throws MethodArgumentNotValidException on failure. A global handler returns 400 with all field errors.', 'Do not validate manually with if-statements in every controller.',
        ['What does @Valid on a nested field do?', 'Cascades validation into the nested object.'],
        ['How do you validate list elements?', 'Use type-use constraints like List<@NotBlank String>.']],
      ['@Valid versus @Validated?', '@Valid is the Jakarta standard for cascading; @Validated is Spring\'s, supporting groups and method validation on a class.', '@Valid on parameters and fields triggers validation and cascades. @Validated on a class enables method-level validation through a proxy and accepts validation groups. Both are often used together.', 'Do not say they are identical.',
        ['Which exception does method validation throw?', 'ConstraintViolationException, or HandlerMethodValidationException for controllers in Spring 6.1+.'],
        ['Does method validation need a proxy?', 'Yes, so self-invocation skips it.']],
      ['@NotNull versus @NotEmpty versus @NotBlank?', '@NotNull rejects null; @NotEmpty also rejects empty; @NotBlank also rejects whitespace-only strings.', '@NotBlank is right for names and ids. @NotEmpty fits collections that must have elements. @NotNull fits objects and numbers.', 'Do not use @NotNull for required text fields.',
        ['Does @Size check null?', 'No, null is valid for @Size; combine with @NotNull.'],
        ['Which constraint checks a positive amount?', '@Positive, or @PositiveOrZero to allow zero.']],
      ['How do you write a custom constraint?', 'Define an annotation with @Constraint and implement ConstraintValidator.', 'The annotation declares message, groups and payload, and points to the validator class. The validator\'s isValid returns true or false, optionally building a custom message. Keep it fast and side-effect free.', 'Do not put database calls in validators as the only check.',
        ['How do you write a cross-field constraint?', 'Put a class-level constraint on the DTO and validate both fields in one validator.'],
        ['Can validators be Spring beans?', 'Yes, Spring\'s validator factory supports dependency injection into them.']],
      ['Where should validation live: controller, service, entity or database?', 'In layers: format at the edge, invariants in the domain, guarantees in the database.', 'DTO constraints give fast, precise feedback. Domain methods enforce state rules like "cannot cancel a used ticket". Database constraints are the only safe place for uniqueness and referential integrity under concurrency.', 'Do not rely on one layer only.',
        ['Why does the DB still matter if the API validates?', 'Other writers and concurrent requests bypass API checks.'],
        ['How do you map a unique violation?', 'Catch DataIntegrityViolationException and return 409.']],
      ['What are validation groups?', 'Named subsets of constraints applied in different situations, like Create versus Update.', 'With @Validated(OnCreate.class), only constraints in that group run. They let one DTO serve several operations. Too many groups get confusing, so separate DTOs are often clearer.', 'Do not create a maze of groups on one class.',
        ['What is the Default group?', 'Constraints without explicit groups belong to Default.'],
        ['Can you order groups?', 'Yes, with @GroupSequence. It runs groups in order and stops at the first group that has violations.']],
      ['How do you return good validation errors?', 'One problem detail with a list of field, message and rejected-value-safe entries.', 'All violations are returned at once with field paths like seats[2].code. Messages are user-friendly and do not leak internals. The format follows RFC 9457 with an errors extension.', 'Do not return only the first error.',
        ['How do you localise messages?', 'Use message keys in ValidationMessages.properties per locale.'],
        ['Should you echo the rejected value?', 'Only when safe; never for secrets, and escape it.']],
      ['Scenario: zero-seat bookings appeared in production. How do you find and fix the gap?', 'Check for a missing @Valid or @Size, add the constraint, and add a domain invariant and a DB check.', 'Likely the controller lacked @Valid or the DTO lacked @Size(min = 1) on seats. I would add both, enforce "at least one seat" in the booking domain method, and add a CHECK or trigger if feasible. A controller test posts an empty list and expects 400.', 'Do not just clean the bad rows.',
        ['Which test slice checks this quickly?', '@WebMvcTest with MockMvc. It starts only the web layer, so you can post a zero-seat booking and assert a 400 quickly.'],
        ['How do you find other unvalidated endpoints?', 'Search for @RequestBody parameters without @Valid.']],
      ['Scenario: duplicate accounts exist despite an "email must be unique" validator. Why?', 'Two requests passed the check concurrently; only a unique constraint prevents it.', 'Check-then-insert is a race: both requests see no existing email and both insert. I would add a unique index on lower(email), catch the violation and return 409. The validator can stay for friendly early errors.', 'Do not add synchronized to the validator.',
        ['How do you handle existing duplicates?', 'Merge or deactivate them before adding the index.'],
        ['Why lower(email)?', 'Email comparison should be case-insensitive.']],
      ['Scenario: a client sends 100,000 seat ids in one request. How do you protect the service?', 'Bound collection sizes with @Size and limit request body size.', 'Without limits, deserialisation alone can exhaust memory. I would add @Size(max = 10) on seats, cap request size at the server or gateway, and rate limit the client. The error is a clear 400 or 413.', 'Do not rely on the database to reject it.',
        ['What status is "payload too large"?', '413 Content Too Large.'],
        ['Where else can you enforce size limits?', 'At the API gateway or load balancer.']]
    ],
    revision: [
      '@Valid on @RequestBody; constraints on DTO/record components.',
      'Return all field errors (400) in one problem detail.',
      '@Validated: method validation + groups (proxy-based).',
      'NotNull < NotEmpty < NotBlank.',
      'Custom: @Constraint + ConstraintValidator; cross-field at class level.',
      'Uniqueness only safe with DB constraints → 409.'
    ],
    docs: [source('Spring Framework reference · Java Bean Validation', sf('core/validation/beanvalidation.html')), source('Jakarta Bean Validation specification', 'https://jakarta.ee/specifications/bean-validation/'), source('Hibernate Validator reference', 'https://docs.jboss.org/hibernate/validator/8.0/reference/en-US/html_single/')]
  }),

  'java-rfc9457': makePage('java-rfc9457', {
    title: 'RFC 9457',
    why: 'RFC 9457 (Problem Details for HTTP APIs, which obsoletes RFC 7807) is the standard error format, and Spring has first-class support through ProblemDetail. Interviewers ask how you design consistent API errors, map exceptions to status codes, and avoid leaking internals. Consistent errors make clients and on-call engineers much happier.',
    visual: 'A problem detail is a standard incident form. Every department fills the same boxes: what kind of problem (type), a short title, the status code, details for this case, where it happened (instance), plus any extra boxes the department needs, such as the list of invalid fields.',
    sections: [
      section('java-rfc9457-format', 'The format',
        'A problem detail is JSON served with Content-Type application/problem+json. Standard members: type (a URI identifying the problem type, default about:blank), title (short, human-readable, same for every occurrence of that type), status (the HTTP status code), detail (explanation specific to this occurrence) and instance (a URI for this occurrence, often the request path).',
        'Extension members carry extra data, such as errors (a list of field errors), traceId, seat or balance. Clients should switch on type, not parse title or detail text, so type URIs must be stable and ideally resolve to documentation. RFC 9457 also registers a way to describe several problems and clarifies how to define new types.',
        'The example builds three problem details: a 409 seat-taken problem with a seat extension, a 400 validation problem with an errors array, and a generic 500 that hides the internal NullPointerException message and gives only a traceId the user can quote to support.'),
      section('java-rfc9457-spring', 'Problem details in Spring',
        'Spring Framework 6 provides ProblemDetail and ErrorResponse. Set spring.mvc.problemdetails.enabled=true (or extend ResponseEntityExceptionHandler) and Spring\'s own exceptions, such as MethodArgumentNotValidException, missing parameters and unsupported media types, are rendered as problem details automatically.',
        'For domain exceptions, write a @RestControllerAdvice with @ExceptionHandler methods that return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ...) with setType, setTitle and setProperty for extensions. Alternatively, make the exception extend ErrorResponseException so it carries its own problem detail.',
        'Clients built with RestClient or WebClient can read problem details from error responses and map type URIs back to domain exceptions, which makes service-to-service errors understandable instead of "500 from downstream".'),
      section('java-rfc9457-policy', 'An error policy that scales',
        'Map exception classes to status codes in one place: validation → 400 with errors, authentication → 401, authorization → 403, not found → 404, conflicts and optimistic locking → 409 or 412, rate limits → 429 with Retry-After, everything unexpected → 500. Keep the mapping table in the advice so it is easy to review.',
        'Never put stack traces, SQL, class names or internal hostnames into detail. Log the full exception server-side with the same traceId you return, so support can find the log line from the user\'s screenshot. 5xx should be logged at ERROR with stack trace; 4xx at INFO or WARN without one.',
        'Document problem types in OpenAPI and keep them stable. Changing a type URI is a breaking change for clients that switch on it, just like renaming a field.')
    ],
    steps: ['Service throws SeatTakenException', '@RestControllerAdvice maps it to ProblemDetail 409', 'Sets type, title, detail, instance and extensions (seat, traceId)', 'Response sent as application/problem+json', 'Client switches on type; support finds logs by traceId'],
    code: javaCode['java-rfc9457'],
    mistakes: [
      'Returning different error shapes from different controllers.',
      'Putting exception messages or stack traces into detail.',
      'Using title for occurrence-specific text.',
      'Changing type URIs casually.',
      'Returning 500 for client mistakes like invalid input.'
    ],
    failures: [
      'A 500 response included the SQL error with table names, which a penetration test flagged as information disclosure.',
      'Clients parsed the human-readable message to detect "seat taken"; a wording change broke the mobile app\'s retry logic.',
      'Each microservice had its own error format, so the gateway could not show consistent messages and on-call engineers wasted time mapping them.'
    ],
    tradeoffs: [
      ['Problem details (RFC 9457)', 'Public and internal HTTP APIs that need consistent errors.', 'Non-HTTP protocols like gRPC.', 'gRPC status with error details.'],
      ['Custom error JSON', 'Legacy clients that already depend on it.', 'New APIs.', 'Problem details with extensions.'],
      ['ErrorResponseException subclasses', 'Exceptions that always map to one problem type.', 'Exceptions reused in non-web code.', 'Central @RestControllerAdvice mapping.']
    ],
    questions: [
      ['What is RFC 9457?', 'The standard JSON format for HTTP API errors, obsoleting RFC 7807.', 'It defines application/problem+json with type, title, status, detail and instance, plus extension members. Clients switch on the type URI. Spring supports it with ProblemDetail.', 'Do not call it a Spring-only format.',
        ['What is the default type?', 'about:blank, meaning the status code says it all.'],
        ['Which media type is used?', 'application/problem+json. That media type tells clients the body is an RFC 9457 problem details object.']],
      ['What goes in title versus detail?', 'Title is the same for every occurrence of a type; detail explains this occurrence.', 'Title: "Seat already booked". Detail: "Seat A1 was booked by someone else at 19:02." Clients should not parse either; they use type and extensions.', 'Do not put ids or dynamic values into title.',
        ['Should detail be localised?', 'It can be, since it is for humans.'],
        ['Where do machine-readable values go?', 'Into extension members like seat or errors.']],
      ['How do you enable problem details in Spring Boot?', 'Set spring.mvc.problemdetails.enabled=true or extend ResponseEntityExceptionHandler in an advice.', 'Then Spring MVC renders its own exceptions as ProblemDetail. Domain exceptions are mapped in @ExceptionHandler methods returning ProblemDetail. WebFlux has the equivalent property.', 'Do not write a custom error JSON class for each controller.',
        ['How do you add an extension member?', 'problemDetail.setProperty("seat", seatId). Extra properties are written as extension members next to type, title, status and detail.'],
        ['What is ErrorResponseException?', 'An exception type that carries its own ProblemDetail.']],
      ['How do you map exceptions to status codes?', 'In one @RestControllerAdvice with a clear table of exception to status and type.', 'Validation is 400, authentication 401, authorization 403, missing resources 404, conflicts 409, preconditions 412, rate limits 429, unexpected errors 500. Keeping this in one class makes it reviewable. Specific handlers win over generic ones.', 'Do not scatter try-catch blocks that build responses in controllers.',
        ['How do you handle optimistic locking failures?', 'Map ObjectOptimisticLockingFailureException to 409 or 412.'],
        ['What header goes with 429?', 'Retry-After. It tells the client how many seconds to wait, or until which date, before trying again.']],
      ['How do you avoid leaking internals in errors?', 'Return generic detail for 5xx with a traceId, and log the full exception server-side.', 'Stack traces, SQL and class names help attackers. The client gets "Something went wrong, quote traceId X", and the logs have everything under the same traceId. Boot\'s server.error.include-stacktrace should stay never.', 'Do not return exception.getMessage() for unexpected errors.',
        ['How does the traceId get into logs?', 'Micrometer Tracing puts it in the MDC.'],
        ['Is it fine to include detail for 4xx?', 'Yes, client errors should explain what to fix.']],
      ['How should clients handle problem details?', 'Switch on type and status, read extensions, and show detail to users when appropriate.', 'A client maps known type URIs to specific handling, like refreshing seat maps on seat-taken. Unknown types fall back to status-based handling. Retries depend on status, for example 503 or 429 with Retry-After.', 'Do not parse human text.',
        ['How does RestClient expose the body on errors?', 'Through RestClientResponseException, from which you can read the body as ProblemDetail.'],
        ['Should a client retry 400?', 'No, the request must change first.']],
      ['How do you represent multiple validation errors?', 'One 400 problem detail with an errors extension listing field and message pairs.', 'Each entry names the field path, like seats[1].code, and a message. Clients highlight all fields at once. The type URI identifies it as a validation problem.', 'Do not send one problem per field in separate responses.',
        ['Does RFC 9457 standardise errors?', 'No, the member name is your convention; document it.'],
        ['Should you include rejected values?', 'Only safe ones, escaped, and never secrets.']],
      ['Scenario: a pentest found SQL text in 500 responses. What do you change?', 'Return generic 500 problem details with traceId and log details server-side.', 'Somewhere a handler returned exception messages. I would add a catch-all handler for Exception that returns a fixed detail and the traceId, ensure server.error.include-message is never, and log the exception at ERROR. A test asserts no internal text appears in responses.', 'Do not just filter the word "SQL" from messages.',
        ['Which Boot properties control error content?', 'server.error.include-message, include-stacktrace and include-binding-errors.'],
        ['How do you test it?', 'A MockMvc test that forces an exception and checks the body.']],
      ['Scenario: mobile retry logic broke when an error message was reworded. How do you prevent this?', 'Give clients stable type URIs and extension fields to switch on.', 'The client was parsing human text. I would introduce a stable type like /problems/seat-taken, document it, and update the client to switch on type. Messages can then change freely.', 'Do not freeze human-readable wording forever.',
        ['How do you roll it out?', 'Add type now, keep old text temporarily, update clients, then free the text.'],
        ['Where do you document types?', 'In OpenAPI and a problems page reachable at the type URI.']],
      ['Scenario: ten microservices each have a different error format. How do you standardise?', 'Adopt RFC 9457 in a shared library or starter and migrate service by service.', 'A small starter provides the advice, type URI conventions and traceId extension. Services migrate behind compatibility flags, and the gateway passes problem details through. Contract tests check the shape.', 'Do not rewrite all services at once.',
        ['How does the gateway handle downstream errors?', 'Pass problem details through, or wrap them with its own instance and traceId.'],
        ['What belongs in the shared starter?', 'The base advice, type URI prefix and logging rules.']]
    ],
    revision: [
      'application/problem+json: type, title, status, detail, instance + extensions.',
      'Clients switch on type; title is constant per type.',
      'Spring: ProblemDetail, ErrorResponseException, spring.mvc.problemdetails.enabled.',
      'One advice maps exceptions → status + type.',
      '5xx: generic detail + traceId; full error only in logs.',
      'Type URIs are contracts; document them.'
    ],
    docs: [rfc(9457, 'Problem Details for HTTP APIs'), source('Spring Framework reference · Error responses', sf('web/webmvc/mvc-ann-rest-exceptions.html'))]
  }),

  'java-security': makePage('java-security', {
    title: 'Spring Security',
    why: 'Almost every Spring Boot service is secured with Spring Security, and interviews probe how it actually works: the filter chain, authentication versus authorization, SecurityFilterChain configuration, method security, CSRF and CORS, and stateless JWT resource servers. Misconfigurations here are real incidents, so depth matters.',
    visual: 'Spring Security is a row of checkpoints in front of a building. Each request walks through the same ordered gates: one reads the badge (authentication), one checks the floor list (authorization), one checks for forged forms (CSRF). If a gate says no, the request never reaches the office (your controller).',
    sections: [
      section('java-security-chain', 'The filter chain',
        'Spring Security plugs into the servlet container as one filter, DelegatingFilterProxy, which hands the request to FilterChainProxy. FilterChainProxy picks the first SecurityFilterChain whose matcher fits the request and runs its ordered filters: CORS, CSRF, authentication filters (for example BearerTokenAuthenticationFilter or UsernamePasswordAuthenticationFilter), exception translation and finally AuthorizationFilter.',
        'An authentication filter extracts credentials and asks the AuthenticationManager (usually ProviderManager with one or more AuthenticationProviders) to verify them. On success, the Authentication is stored in the SecurityContextHolder for the request, which is why your code can read the current user. On failure, ExceptionTranslationFilter triggers the AuthenticationEntryPoint, which returns 401.',
        'AuthorizationFilter then checks the rules for the URL. If the user is authenticated but lacks rights, an AccessDeniedException becomes 403 through the AccessDeniedHandler. The example simulates exactly this order: public GET is allowed, a missing token gives 401, a USER calling an admin route gives 403.'),
      section('java-security-config', 'Configuring SecurityFilterChain',
        'Modern configuration is a @Bean SecurityFilterChain built with the lambda DSL: http.authorizeHttpRequests(a -> a.requestMatchers(HttpMethod.GET, "/shows/**").permitAll().requestMatchers("/admin/**").hasRole("ADMIN").anyRequest().authenticated()). The old WebSecurityConfigurerAdapter is gone. Rules are evaluated in order, so put specific matchers before general ones and end with anyRequest().',
        'For a stateless REST API with JWTs, configure oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults())) with spring.security.oauth2.resourceserver.jwt.issuer-uri, set session management to STATELESS, and usually disable CSRF because no cookies carry credentials. For browser apps with session cookies, keep CSRF on and use SameSite cookies.',
        'Method security (@EnableMethodSecurity) adds @PreAuthorize("hasRole(\'ADMIN\')") or expressions like @PreAuthorize("#userId == authentication.name") on service methods. It is proxy-based like @Transactional, so self-invocation skips it. Use URL rules for coarse access and method security for ownership and fine-grained checks.'),
      section('java-security-pitfalls', 'Passwords, CORS and common pitfalls',
        'Store passwords only as adaptive hashes: use PasswordEncoderFactories.createDelegatingPasswordEncoder() (bcrypt by default), which prefixes the algorithm id so you can migrate later. Never log credentials or tokens. Rate limit login endpoints and lock or slow down after repeated failures.',
        'CORS is a browser rule, not a security boundary for APIs: configure allowed origins explicitly with http.cors() and a CorsConfigurationSource, never "*" together with credentials. CSRF protects cookie-authenticated browser sessions; disabling it on such apps is a real vulnerability.',
        'Common incidents: a permitAll matcher placed before a more specific secured matcher, a forgotten actuator endpoint exposed publicly, roles mixed up between hasRole("ADMIN") and hasAuthority("ROLE_ADMIN") (hasRole adds the ROLE_ prefix itself), and object-level authorization missing so users can read other users\' bookings by changing an id (IDOR). Write security tests with @WithMockUser and the jwt() request post-processor for every rule.')
    ],
    steps: ['DelegatingFilterProxy → FilterChainProxy picks a SecurityFilterChain', 'Authentication filter extracts credentials (e.g. bearer JWT)', 'AuthenticationManager verifies; SecurityContext holds the user', 'AuthorizationFilter checks URL rules (401 vs 403)', 'Method security checks ownership; controller runs'],
    code: javaCode['java-security'],
    mistakes: [
      'Confusing authentication (401) and authorization (403).',
      'Placing a broad permitAll before specific secured matchers.',
      'Disabling CSRF on a cookie-session browser app.',
      'Checking only roles, not object ownership (IDOR).',
      'Passing "ROLE_ADMIN" to hasRole() in the URL DSL, which already adds the ROLE_ prefix (Spring rejects it at startup); use hasRole("ADMIN") or hasAuthority("ROLE_ADMIN").'
    ],
    failures: [
      'A rule requestMatchers("/**").permitAll() was added above the admin rule during debugging and shipped, exposing admin endpoints.',
      'Users could fetch other users\' bookings by changing the id in /bookings/{id} because only authentication was checked.',
      'Actuator env and heapdump endpoints were exposed without authentication, leaking secrets.'
    ],
    tradeoffs: [
      ['Stateless JWT resource server', 'APIs called by SPAs, mobile apps and services.', 'When instant revocation is essential and tokens live long.', 'Opaque tokens with introspection, or short JWT lifetimes.'],
      ['Session cookies', 'Server-rendered browser apps.', 'Many independent services and mobile clients.', 'Tokens via a BFF (backend for frontend).'],
      ['Method security', 'Ownership and fine-grained rules near business logic.', 'Coarse rules easily expressed by URL.', 'URL rules in SecurityFilterChain.']
    ],
    questions: [
      ['Authentication versus authorization?', 'Authentication proves who you are; authorization decides what you may do.', 'Failing authentication returns 401 and a challenge. Failing authorization for a known user returns 403. Spring Security handles them in different filters and handlers.', 'Do not use 403 for missing credentials.',
        ['Which component returns 401?', 'The AuthenticationEntryPoint. It runs when a request is not authenticated and starts authentication, usually by returning 401.'],
        ['Which returns 403?', 'The AccessDeniedHandler. It runs when an authenticated user lacks permission and returns 403 Forbidden.']],
      ['How does a request flow through Spring Security?', 'DelegatingFilterProxy → FilterChainProxy → the matching SecurityFilterChain\'s filters → controller.', 'Filters run in order: CORS, CSRF, authentication, exception translation, authorization. A successful authentication is stored in the SecurityContextHolder. Only if all filters pass does the DispatcherServlet see the request.', 'Do not describe it as an interceptor around controllers only.',
        ['Can you have several SecurityFilterChains?', 'Yes, ordered with @Order and selected by securityMatcher.'],
        ['Where is the current user stored?', 'SecurityContextHolder, thread-local by default.']],
      ['How do you configure security in Spring Boot 3+?', 'Declare a SecurityFilterChain bean using the lambda DSL.', 'authorizeHttpRequests defines matchers in order, ending with anyRequest(). Login styles such as oauth2ResourceServer or formLogin are added in the same builder. WebSecurityConfigurerAdapter was removed.', 'Do not extend WebSecurityConfigurerAdapter.',
        ['Why does matcher order matter?', 'The first matching rule wins.'],
        ['How do you allow a public endpoint?', 'requestMatchers("/shows/**").permitAll() before anyRequest().authenticated(). Rules are checked in order, so the specific public rule must come before the catch-all.']],
      ['How do you secure a REST API with JWTs?', 'Use oauth2ResourceServer().jwt() with an issuer-uri and a stateless session.', 'Spring fetches the issuer\'s JWKS and validates signature, expiry and issuer. Scopes become SCOPE_ authorities by default, and a converter can map custom role claims. CSRF can be disabled because no cookies carry credentials.', 'Do not hand-parse JWTs in a filter.',
        ['How do you check audience?', 'Add an audience validator, or set spring.security.oauth2.resourceserver.jwt.audiences.'],
        ['How do you map roles from a claim?', 'Configure a JwtAuthenticationConverter with a granted authorities converter.']],
      ['What is CSRF and when can you disable it?', 'A forged cross-site request that rides on the victim\'s cookies; disable only when no cookie-based auth is used.', 'Browsers send cookies automatically, so a malicious site can trigger actions. Spring\'s CSRF token defeats this for session apps. Stateless bearer-token APIs are not vulnerable in the same way.', 'Do not disable CSRF on cookie-session apps.',
        ['How do SameSite cookies help?', 'They stop browsers sending cookies on most cross-site requests.'],
        ['How does a SPA send the CSRF token?', 'Read the XSRF-TOKEN cookie and send it in the X-XSRF-TOKEN header.']],
      ['How does method security work?', '@EnableMethodSecurity plus @PreAuthorize expressions, enforced by proxies.', 'Expressions can check roles or ownership, like #userId == authentication.name. Since it is proxy-based, self-invocation is not secured. It complements URL rules for fine-grained checks.', 'Do not rely only on hiding buttons in the UI.',
        ['What does @PostAuthorize do?', 'Checks the returned object, such as returnObject.owner == authentication.name.'],
        ['Is @Secured still supported?', 'Yes, with securedEnabled = true, but @PreAuthorize is more flexible.']],
      ['How should passwords be stored?', 'As adaptive one-way hashes via a DelegatingPasswordEncoder, bcrypt by default.', 'The {bcrypt} prefix records the algorithm, so you can upgrade to argon2 later and rehash on login. Never use plain SHA-256 or reversible encryption. Rate limit and monitor login failures.', 'Do not store or log plain passwords.',
        ['Why adaptive hashes?', 'Their cost factor slows brute force and can increase over time.'],
        ['How do you upgrade old hashes?', 'Use upgradeEncoding in UserDetailsPasswordService to rehash on successful login.']],
      ['Scenario: admin endpoints became public after a release. How do you find and prevent it?', 'Look for a broad permitAll above admin rules, fix the order, and add security tests per route.', 'The first matching rule wins, so a debugging /** permitAll exposed everything. I would fix the chain, rotate anything exposed, and add MockMvc tests asserting 401 and 403 for admin routes. Code review for SecurityFilterChain changes is mandatory.', 'Do not only fix it without adding tests.',
        ['Which test helpers do you use?', '@WithMockUser and the jwt() request post-processor.'],
        ['How do you detect exposure quickly?', 'Synthetic checks that call admin endpoints without a token and alert on 200.']],
      ['Scenario: users can read others\' bookings by changing the id. Fix it.', 'Add object-level authorization: check the booking owner equals the current user.', 'Authentication alone does not stop IDOR. I would scope the query by owner, like findByIdAndOwner, or use @PostAuthorize, and return 404 to avoid confirming existence. Tests cover cross-user access.', 'Do not rely on unguessable ids.',
        ['Why return 404 instead of 403?', 'It avoids revealing that the resource exists.'],
        ['How do you prevent it in new endpoints?', 'Use repository methods that always take the owner, plus review checklists.']],
      ['Scenario: actuator heapdump was publicly reachable. What do you do?', 'Lock actuator down, rotate leaked secrets, and expose only health publicly.', 'A heap dump contains secrets and user data, so I treat it as a breach: rotate credentials and review access logs. Then expose only health and info, put others on a management port behind auth, and add a test. Configuration defaults are reviewed.', 'Do not just remove the link.',
        ['Which property limits exposed endpoints?', 'management.endpoints.web.exposure.include. List only what you need, such as health and info, so heapdump is never exposed over the web.'],
        ['How do you move actuator to another port?', 'Set management.server.port. That moves actuator to a separate port, which you keep off the public load balancer.']]
    ],
    revision: [
      'DelegatingFilterProxy → FilterChainProxy → SecurityFilterChain filters.',
      '401 = not authenticated (EntryPoint); 403 = not allowed (AccessDeniedHandler).',
      'Lambda DSL, matchers in order, end with anyRequest().',
      'JWT API: oauth2ResourceServer().jwt(), STATELESS, CSRF off.',
      '@PreAuthorize for ownership; proxy-based.',
      'DelegatingPasswordEncoder (bcrypt); never plain hashes.'
    ],
    docs: [source('Spring Security reference · Servlet architecture', ss('servlet/architecture.html')), source('Spring Security reference · Authorize HTTP requests', ss('servlet/authorization/authorize-http-requests.html')), source('Spring Security reference · OAuth 2.0 Resource Server JWT', ss('servlet/oauth2/resource-server/jwt.html'))]
  }),

  'java-jwt': makePage('java-jwt', {
    title: 'JWT',
    why: 'JWTs are the default access token format for Spring APIs, and they are misused constantly. Interviewers ask what a JWT contains, how signatures are verified, which claims must be checked, why the payload is not secret, how revocation and refresh work, and the classic attacks (alg none, algorithm confusion, long-lived tokens in localStorage).',
    visual: 'A JWT is a sealed, transparent envelope. Anyone can read the letter inside (the payload is only Base64URL encoded), but the wax seal (signature) proves who wrote it and that nobody changed it. The envelope also has a printed expiry date, and the receiver must check the seal, the sender, the addressee and the date.',
    sections: [
      section('java-jwt-structure', 'Structure and signatures',
        'A JWT (RFC 7519) is three Base64URL parts joined by dots: header.payload.signature. The header names the algorithm (alg) and often a key id (kid). The payload holds claims: registered ones such as iss (issuer), sub (subject), aud (audience), exp (expiry), nbf, iat and jti, plus custom claims like roles or scope. The signature covers header and payload.',
        'HS256 uses one shared secret (HMAC) for signing and verifying, so every verifier could also mint tokens; fine inside one service, risky across many. RS256 or ES256 use a private key to sign and a public key to verify, so resource servers fetch public keys from the issuer\'s JWKS endpoint and rotate them by kid. That is the normal setup with an OAuth 2 authorization server.',
        'The payload is not encrypted. The example decodes it without any key and prints the user and roles, so never put secrets or personal data you would not show the client into a JWT. If confidentiality is required, use JWE or keep data server-side.'),
      section('java-jwt-validation', 'What a resource server must check',
        'Verify the signature with the expected algorithm and key; reject tokens whose alg is "none" or differs from what you configured (the example rejects alg none). Algorithm confusion attacks trick a verifier into using a public RSA key as an HMAC secret, so pin the algorithm per key. Then check exp and nbf with a small clock skew, iss equals your issuer, and aud includes this API.',
        'Spring Security\'s resource server does most of this automatically: given spring.security.oauth2.resourceserver.jwt.issuer-uri it discovers the JWKS, validates signature, exp, nbf and iss, caches keys and handles rotation. Add an audience validator (or the audiences property) so tokens minted for another API are rejected. Map scope or roles claims to authorities with a JwtAuthenticationConverter.',
        'Treat a JWT as proof of authentication at issue time, not as live session state. Authorization decisions about specific objects (ownership) still need your own data.'),
      section('java-jwt-lifecycle', 'Lifetimes, refresh and revocation',
        'Because JWTs are self-contained, a resource server cannot "log out" a token without extra state. Keep access tokens short-lived (5 to 15 minutes) and use refresh tokens, stored securely and rotated on every use, to get new ones. Refresh token reuse detection (an old refresh token used again) signals theft and should revoke the whole token family.',
        'For immediate revocation, add a denylist of jti values until their exp, check a per-user token version claim against the database, or use opaque tokens with introspection for high-risk operations. Each adds a lookup, trading some statelessness for control.',
        'In browsers, avoid storing tokens in localStorage where any XSS can steal them. A common pattern is a backend-for-frontend that keeps tokens server-side and gives the browser an HttpOnly, Secure, SameSite session cookie.')
    ],
    steps: ['Client presents Authorization: Bearer <jwt>', 'Resource server picks key by kid from issuer JWKS', 'Verify signature with pinned algorithm; reject alg none', 'Check exp/nbf (with skew), iss and aud', 'Map scopes/roles to authorities; authorize the request'],
    code: javaCode['java-jwt'],
    mistakes: [
      'Believing the JWT payload is encrypted.',
      'Not checking aud, so tokens for other APIs are accepted.',
      'Issuing access tokens that live for days.',
      'Accepting whatever alg the header says.',
      'Storing tokens in localStorage in an XSS-prone app.'
    ],
    failures: [
      'A token minted for the analytics API was accepted by the payments API because neither checked audience.',
      'A fired employee kept access for 30 days because access tokens lived 30 days and there was no revocation.',
      'A hand-written verifier accepted alg none tokens, letting anyone forge an admin token.'
    ],
    tradeoffs: [
      ['JWT access tokens', 'Many resource servers validating locally at scale.', 'Need for instant revocation on every request.', 'Opaque tokens + introspection.'],
      ['HS256 shared secret', 'Single service issuing and verifying its own tokens.', 'Many services; any verifier could forge tokens.', 'RS256/ES256 with JWKS.'],
      ['Denylist of jti', 'Emergency revocation of specific tokens.', 'As the primary session store for every request.', 'Short lifetimes + refresh rotation.']
    ],
    questions: [
      ['What is a JWT?', 'A signed, Base64URL-encoded token with header, payload (claims) and signature.', 'It carries claims like sub, iss, aud and exp, and the signature proves integrity and origin. Verifiers can validate it locally without calling the issuer. It is defined in RFC 7519.', 'Do not say a JWT is encrypted.',
        ['What does Base64URL mean here?', 'URL-safe Base64 without padding.'],
        ['What is JWE?', 'The encrypted JWT form, used when the payload must be confidential.']],
      ['Which claims must a resource server validate?', 'Signature, exp, nbf, iss and aud, with a pinned algorithm.', 'Without aud, a token for another API works here. Without exp checks, tokens never die. Pinning the algorithm stops alg none and confusion attacks.', 'Do not check only the signature.',
        ['Why allow clock skew?', 'Servers\' clocks differ slightly; 30 to 60 seconds is typical.'],
        ['What is jti for?', 'A unique token id, useful for denylists and replay detection.']],
      ['HS256 versus RS256?', 'HS256 uses one shared secret; RS256 signs with a private key and verifies with a public key.', 'With HS256 every verifier holds the secret and could mint tokens. With RS256 or ES256, only the issuer holds the private key and services fetch public keys from JWKS. Key rotation works through kid.', 'Do not share HMAC secrets across many services.',
        ['What is a JWKS?', 'A JSON document of public keys published by the issuer.'],
        ['How does key rotation work?', 'Publish the new key, sign with it under a new kid, and keep the old key until old tokens expire.']],
      ['How does Spring validate JWTs?', 'oauth2ResourceServer().jwt() with issuer-uri builds a NimbusJwtDecoder that validates signature, exp, nbf and iss.', 'Spring discovers JWKS from the issuer metadata and caches keys. Audience is checked when configured. A JwtAuthenticationConverter maps claims to GrantedAuthorities.', 'Do not write your own JWT filter.',
        ['How are scopes mapped by default?', 'Each scope becomes a SCOPE_xxx authority.'],
        ['How do you add a custom validator?', 'Combine OAuth2TokenValidators in the JwtDecoder.']],
      ['Can you revoke a JWT?', 'Not by itself; use short lifetimes, refresh rotation, and a denylist or token version for urgent cases.', 'The token is valid until exp because verification is local. Short access tokens limit damage, and revoking the refresh token stops renewals. For instant revocation, check jti or a user token version in a fast store.', 'Do not issue month-long access tokens.',
        ['What is refresh token rotation?', 'Each refresh returns a new refresh token and invalidates the old one.'],
        ['What does reuse detection do?', 'Revokes the token family when an old refresh token is used again.']],
      ['Where should a browser app keep tokens?', 'Preferably server-side via a backend-for-frontend, with an HttpOnly session cookie in the browser.', 'localStorage is readable by any injected script. HttpOnly cookies are not readable by JavaScript, and SameSite plus CSRF protection handles the cookie risks. In-memory storage is a middle ground for SPAs.', 'Do not store long-lived tokens in localStorage.',
        ['Why is HttpOnly important?', 'JavaScript cannot read the cookie, so XSS cannot steal it.'],
        ['What does SameSite=Lax do?', 'It stops cookies on most cross-site subrequests and POSTs.']],
      ['What are common JWT attacks?', 'alg none, algorithm confusion, missing audience checks, weak HMAC secrets and token theft.', 'Libraries once accepted alg none, and confusion attacks used an RSA public key as an HMAC secret. Weak HS256 secrets can be brute forced offline. Theft via XSS or logs gives full access until expiry.', 'Do not log full tokens.',
        ['How long should an HS256 secret be?', 'At least 256 bits of randomness.'],
        ['How do you prevent token leakage in logs?', 'Mask Authorization headers in logging filters.']],
      ['Scenario: a token for one API works on another. Fix it.', 'Validate aud on every resource server and issue tokens per audience.', 'Both APIs trusted the same issuer but ignored audience. I would set the audiences property or add an audience validator, and have clients request tokens for the target API. Existing tokens expire naturally with short lifetimes.', 'Do not create separate issuers just to fix this.',
        ['Which Spring property sets audiences?', 'spring.security.oauth2.resourceserver.jwt.audiences. Spring then rejects tokens whose aud claim does not contain your API.'],
        ['How do you test it?', 'Send a token with a different aud and expect 401.']],
      ['Scenario: an employee was removed but still has access for days. What do you change?', 'Shorten access token lifetime, revoke refresh tokens on removal, and add a token version check for sensitive APIs.', 'Long access tokens could not be revoked. I would set access tokens to about 10 minutes, revoke the user\'s refresh tokens in the authorization server, and check a per-user token version for admin APIs. Offboarding triggers revocation automatically.', 'Do not rely on the user logging out.',
        ['Where is the token version stored?', 'In the user record, cached in Redis with a short TTL.'],
        ['What is the trade-off?', 'One fast lookup per request in exchange for instant revocation.']],
      ['Scenario: a security review finds a custom JWT filter. What do you check and replace?', 'Check algorithm pinning, exp, aud, key handling and logging, then replace it with Spring\'s resource server.', 'Custom filters often miss alg none, clock skew, aud or key rotation. I would write tests for each attack, swap to oauth2ResourceServer().jwt(), and keep only claim mapping custom. That removes a large security surface.', 'Do not patch the custom filter forever.',
        ['How do you migrate safely?', 'Run both in shadow mode and compare decisions before switching.'],
        ['Which attack tests do you write?', 'alg none, bad signature, expired token, wrong issuer and wrong audience.']]
    ],
    revision: [
      'header.payload.signature; payload is readable, not secret.',
      'Validate signature (pinned alg), exp/nbf, iss, aud.',
      'RS256/ES256 + JWKS + kid for multi-service; HS256 only in one service.',
      'Spring: oauth2ResourceServer().jwt() + issuer-uri + audiences.',
      'Short access tokens; rotating refresh tokens; denylist for emergencies.',
      'Browsers: BFF + HttpOnly cookie, not localStorage.'
    ],
    docs: [rfc(7519, 'JSON Web Token'), rfc(8725, 'JWT Best Current Practices'), source('Spring Security reference · OAuth 2.0 Resource Server JWT', ss('servlet/oauth2/resource-server/jwt.html'))]
  }),

  'java-oauth': makePage('java-oauth', {
    title: 'OAuth 2 / OIDC',
    why: 'OAuth 2 and OpenID Connect power "Login with Google", service-to-service tokens and most API security. Interviewers expect you to name the roles, explain the authorization code flow with PKCE step by step, know which flows are deprecated, distinguish access tokens from ID tokens, and wire a Spring Boot client and resource server.',
    visual: 'OAuth is a hotel key-card desk. You (resource owner) prove who you are at the front desk (authorization server), and the desk gives your assistant (client app) a key card (access token) that opens only certain doors (scopes) for a limited time. OIDC adds a printed guest badge (ID token) saying who you are.',
    sections: [
      section('java-oauth-roles', 'Roles, tokens and scopes',
        'OAuth 2 (RFC 6749) has four roles: the resource owner (the user), the client (your app), the authorization server (Keycloak, Okta, Auth0, Spring Authorization Server, Google) and the resource server (your API). The client never sees the user\'s password; it receives an access token limited by scopes and time.',
        'OAuth is about delegated authorization, not identity. OpenID Connect is a layer on top that adds the openid scope, an ID token (a JWT about the user, meant for the client, with iss, sub, aud = client id, nonce) and a UserInfo endpoint. Access tokens are for APIs; ID tokens are for the client to know who logged in, and should never be sent to APIs as access tokens.',
        'Refresh tokens let a client get new access tokens without the user. They are powerful credentials: store them securely server-side, rotate them, and revoke them on logout or suspicious reuse.'),
      section('java-oauth-flows', 'Authorization code with PKCE and other grants',
        'The authorization code flow with PKCE (RFC 7636) is the recommended flow for web apps, SPAs and mobile apps. The client creates a random code_verifier and sends its SHA-256 hash, the code_challenge, with method S256 plus a random state in the redirect to the authorization server. After login and consent, the server redirects back with a one-time code and the same state.',
        'The client checks state (CSRF protection), then exchanges the code plus the original code_verifier at the token endpoint. The server hashes the verifier and compares it to the stored challenge, so an attacker who intercepts the code cannot redeem it. Codes are single use and short-lived. The example reproduces the RFC 7636 test vector and shows a stolen code and a replayed code both rejected with invalid_grant.',
        'Client credentials grant is for service-to-service calls with no user. The implicit grant and resource owner password grant are deprecated by OAuth 2.0 Security Best Current Practice (RFC 9700) and removed in the OAuth 2.1 draft; do not use them in new systems. Device authorization grant covers TVs and CLIs.'),
      section('java-oauth-spring', 'OAuth in Spring Boot',
        'A resource server API uses spring-boot-starter-oauth2-resource-server with spring.security.oauth2.resourceserver.jwt.issuer-uri, validating JWT access tokens (see the JWT page). A server-side web app uses spring-boot-starter-oauth2-client with oauth2Login(): registrations under spring.security.oauth2.client.registration.* and Spring handles redirects, state, PKCE, the code exchange and the OIDC ID token.',
        'For calling other APIs, OAuth2AuthorizedClientManager obtains and refreshes tokens, and Spring Security 6.4+ provides an OAuth2ClientHttpRequestInterceptor for RestClient so outgoing calls carry a valid bearer token, including client credentials for service accounts. Spring Authorization Server lets you run your own authorization server when you cannot use a managed one.',
        'For SPAs, a backend-for-frontend (BFF) is the safest pattern: the Spring backend is the OAuth client, keeps tokens server-side, and the browser holds only an HttpOnly session cookie. This avoids tokens in localStorage and keeps refresh tokens away from JavaScript.')
    ],
    steps: ['Client makes code_verifier, sends code_challenge (S256) + state to /authorize', 'User logs in and consents at the authorization server', 'Redirect back with one-time code + state; client checks state', 'Client posts code + code_verifier to /token; server verifies hash', 'Client receives access (+ ID, refresh) tokens; calls the API with Bearer'],
    code: javaCode['java-oauth'],
    mistakes: [
      'Using OAuth access tokens as proof of identity instead of the OIDC ID token.',
      'Sending the ID token to APIs as a bearer token.',
      'Skipping PKCE or state validation.',
      'Using implicit or password grants in new apps.',
      'Requesting broad scopes the app does not need.'
    ],
    failures: [
      'A mobile app without PKCE had codes intercepted by a malicious app registered for the same custom URL scheme.',
      'A SPA stored refresh tokens in localStorage; an XSS bug let attackers mint access tokens for weeks.',
      'An API accepted ID tokens as access tokens, so any client\'s ID token for the same user worked on the payments API.'
    ],
    tradeoffs: [
      ['Managed IdP (Okta, Auth0, Keycloak cloud)', 'Most teams; standards-compliant and audited.', 'Strict data residency or deep customisation.', 'Self-hosted Keycloak or Spring Authorization Server.'],
      ['BFF for SPAs', 'Browser apps needing strong token protection.', 'Pure static apps with no backend.', 'Auth code + PKCE in the SPA with in-memory tokens.'],
      ['Client credentials', 'Machine-to-machine calls without a user.', 'When the action must be attributed to a user.', 'Token exchange (RFC 8693) or user-delegated tokens.']
    ],
    questions: [
      ['What are the OAuth 2 roles?', 'Resource owner, client, authorization server and resource server.', 'The user authorises a client to access an API on their behalf. The authorization server issues tokens after authenticating the user. The resource server validates tokens and serves data.', 'Do not mix up client and resource server.',
        ['Is the browser the client?', 'No, the application (possibly running in the browser) is the client.'],
        ['Who validates scopes?', 'The resource server, when authorizing each request.']],
      ['OAuth versus OpenID Connect?', 'OAuth delegates authorization; OIDC adds identity with ID tokens.', 'OAuth gives a client an access token for APIs. OIDC adds the openid scope, an ID token describing the user for the client, and a UserInfo endpoint. Login with Google is OIDC.', 'Do not call OAuth an authentication protocol on its own.',
        ['Who is the ID token\'s audience?', 'The client id, not the API.'],
        ['What is the nonce for?', 'Binding the ID token to the login request to prevent replay.']],
      ['Walk through authorization code with PKCE.', 'Verifier and challenge, redirect with state, code back, exchange code with verifier for tokens.', 'The client hashes a random code_verifier into a code_challenge and redirects with state. The server returns a one-time code, and the client exchanges it with the verifier. The server checks that SHA-256 of the verifier matches the challenge.', 'Do not skip the state check.',
        ['Why S256 instead of plain?', 'An attacker who sees the challenge cannot derive the verifier.'],
        ['What does state protect against?', 'CSRF on the redirect, by binding it to the client\'s session.']],
      ['Which grants should you avoid and why?', 'Implicit and resource owner password, deprecated by RFC 9700.', 'Implicit returns tokens in the URL, where they leak via history and referrers. Password grant exposes user credentials to the client. Both are dropped in the OAuth 2.1 draft.', 'Do not use password grant for "our own app".',
        ['What replaces implicit for SPAs?', 'Authorization code with PKCE, or a BFF.'],
        ['What do CLIs and TVs use?', 'The device authorization grant.']],
      ['When do you use client credentials?', 'For service-to-service calls without a user.', 'The service authenticates with its own credentials and gets a token with service scopes. Tokens are cached until near expiry. Actions are attributed to the service, not a user.', 'Do not use it to act for a user.',
        ['How does Spring obtain these tokens?', 'Through OAuth2AuthorizedClientManager with a client_credentials registration.'],
        ['How do you protect the client secret?', 'Use a secrets manager, or private_key_jwt or mTLS client authentication.']],
      ['How do you set up OAuth in a Spring Boot web app?', 'spring-boot-starter-oauth2-client with registrations and oauth2Login().', 'Spring handles the redirect, state, PKCE, code exchange and ID token validation. The logged-in user is an OidcUser. Outgoing API calls use the authorized client manager to attach and refresh tokens.', 'Do not implement the redirects by hand.',
        ['Where do registrations go?', 'Under spring.security.oauth2.client.registration.<id>, for example client-id, client-secret and scope. The provider details go under spring.security.oauth2.client.provider.<id>.'],
        ['How do you log out at the IdP?', 'Use OidcClientInitiatedLogoutSuccessHandler for RP-initiated logout.']],
      ['Access token versus ID token versus refresh token?', 'Access token is for APIs, ID token tells the client who logged in, refresh token gets new access tokens.', 'APIs must accept only access tokens with their audience. ID tokens are validated by the client and not sent to APIs. Refresh tokens are long-lived secrets kept server-side and rotated.', 'Do not send ID tokens to APIs.',
        ['Is an access token always a JWT?', 'No, it can be opaque and validated by introspection.'],
        ['What does offline_access mean?', 'A scope asking for a refresh token.']],
      ['Scenario: a mobile app\'s auth codes were intercepted. What do you change?', 'Enforce PKCE with S256, use claimed HTTPS redirect URIs, and validate state.', 'Without PKCE, any app that captures the code can redeem it. With PKCE, the interceptor lacks the verifier. Universal or App Links bind redirects to the real app.', 'Do not embed a client secret in the mobile app.',
        ['Why is a secret in the app useless?', 'Anyone can extract it from the binary.'],
        ['What are claimed HTTPS redirects?', 'Universal Links on iOS and App Links on Android, verified by domain.']],
      ['Scenario: a SPA keeps refresh tokens in localStorage. Redesign it.', 'Move to a BFF: the Spring backend holds tokens, and the browser gets an HttpOnly session cookie.', 'XSS can read localStorage and steal long-lived tokens. With a BFF, tokens never reach JavaScript, and CSRF protection plus SameSite cookies cover the session. The backend proxies API calls with a bearer token.', 'Do not just shorten token lifetime and keep localStorage.',
        ['Which Spring component relays tokens?', 'The OAuth2 client with an authorized-client-aware RestClient, or Spring Cloud Gateway TokenRelay.'],
        ['Does a BFF need CSRF protection?', 'Yes, because it uses cookies.']],
      ['Scenario: service A calls service B for a user and B needs the user identity. How?', 'Forward the user\'s access token with B as an audience, or use token exchange to get a token for B.', 'Client credentials lose the user identity. Token exchange (RFC 8693) lets A swap the user token for one scoped to B. B validates audience and scopes as usual.', 'Do not pass user ids in plain headers and trust them.',
        ['What is token relay?', 'Forwarding the incoming bearer token to downstream services.'],
        ['What is the risk of relaying broad tokens?', 'Every downstream service can then call every other service as the user.']]
    ],
    revision: [
      'Roles: resource owner, client, authorization server, resource server.',
      'OAuth = delegated authorization; OIDC = identity (ID token, openid scope).',
      'Auth code + PKCE (S256) + state; codes are single use.',
      'Implicit and password grants deprecated (RFC 9700).',
      'Client credentials for machine-to-machine.',
      'Spring: oauth2Login(), oauth2ResourceServer(), BFF for SPAs.'
    ],
    docs: [rfc(6749, 'OAuth 2.0 Authorization Framework'), rfc(7636, 'PKCE'), rfc(9700, 'OAuth 2.0 Security Best Current Practice'), source('OpenID Connect Core 1.0', 'https://openid.net/specs/openid-connect-core-1_0.html'), source('Spring Security reference · OAuth 2.0 Login', ss('servlet/oauth2/login/index.html'))]
  })
};
