package fixtures.bad.java01_autowired_setter.api;

import org.springframework.beans.factory.annotation.Autowired;

class Bad {
  @Autowired
  void setName(String name) {}
}
