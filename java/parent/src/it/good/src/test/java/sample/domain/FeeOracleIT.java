package sample.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("oracle")
class FeeOracleIT {
  @Test
  void check() {
    assertThat(Fee.of(1000)).as("CI runs this group separately").isZero();
  }
}
