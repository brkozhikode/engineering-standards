package fixtures.bad.java01_value_field.api;

import org.springframework.beans.factory.annotation.Value;

class Bad {
  @Value("${name}")
  String name;
}
