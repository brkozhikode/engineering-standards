package sample.helpers;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FeeTest {
  @Test
  void check() {
    assertThat(Fee.of(1000)).isEqualTo(11);
    assertThat(Fee.of(101)).isEqualTo(2);
    assertThat(Fee.of(100)).isEqualTo(1);
    assertThat(Fee.of(5)).isEqualTo(1);
  }
}
