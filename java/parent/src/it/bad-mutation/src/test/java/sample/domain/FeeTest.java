package sample.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FeeTest {
  @Test
  void check() {
    assertThat(Fee.of(1000)).isPositive();
    assertThat(Fee.of(5)).isPositive();
  }
}
