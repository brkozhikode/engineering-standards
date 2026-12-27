package sample.domain;

public final class Fee {
      private Fee() {}

  public static int of(int amount) {
    return amount > 100 ? amount / 100 + 1 : 1;
  }
}
