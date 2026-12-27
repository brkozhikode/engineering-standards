package fixtures.good.domain;

import java.time.Instant;

public record Order(String id, Instant createdAt) {}
