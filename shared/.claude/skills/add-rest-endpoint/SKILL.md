---
name: add-rest-endpoint
description: Add or change a REST endpoint in the Spring Boot backend, from acceptance criteria to passing tests. Use for any new route, request field, response field or error case.
---

# Add a REST endpoint

Copy the shape of the best existing endpoint in this repository. In a new repository, use the
payments example in `agentic-sdlc-starter`.

1. List the acceptance criteria, including the error cases. If one is unclear, ask before coding.
2. **Domain.** Write a failing test in `domain`, then the rule. Plain Java only. A broken business
   rule throws a domain exception whose message is safe to show to the caller.
3. **Application.** Add a method to the service. It owns `@Transactional`. Test it with an in-memory
   implementation of the repository interface, not with mocks.
4. **Infrastructure.** If you need new data, add it to the repository interface and its JDBC class.
   Extend the shared repository contract test, so that every supported engine runs it.
   For a schema change, follow the `add-db-migration` skill.
5. **API.** Use separate request and response records. Never return a domain object. Validate shape
   with annotations: 400 for a malformed request, 422 for a broken business rule, 404 for not found.
6. **Controller test.** With `@WebMvcTest`, cover success and every error case, and check the
   problem document's `detail`.
7. Run `mvn spotless:apply` and then `mvn verify` in the backend folder.

Before you finish: does a test fail if you break the new behaviour? Try it once.
