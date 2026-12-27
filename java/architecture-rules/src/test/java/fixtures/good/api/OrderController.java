package fixtures.good.api;

import fixtures.good.application.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;

public class OrderController {
  private final OrderService service;
  private final String region;

  /** Annotations on a constructor and its parameters are constructor injection. */
  @Autowired
  public OrderController(OrderService service, @Value("${region}") String region) {
    this.service = service;
    this.region = region;
  }

  public String find(String id) {
    return region + service.find(id).id();
  }
}
