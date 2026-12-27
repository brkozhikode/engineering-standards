package fixtures.good.infrastructure;

import fixtures.good.domain.Order;
import fixtures.good.domain.OrderRepository;
import org.springframework.jdbc.core.simple.JdbcClient;

class JdbcOrders implements OrderRepository {
  private final JdbcClient jdbc;

  JdbcOrders(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public Order find(String id) {
    return jdbc.sql("select id, created_at from orders where id = :id")
        .param("id", id)
        .query(Order.class)
        .single();
  }
}
