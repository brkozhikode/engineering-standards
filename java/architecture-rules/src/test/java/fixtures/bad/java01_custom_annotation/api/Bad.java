package fixtures.bad.java01_custom_annotation.api;

import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import org.springframework.beans.factory.annotation.Autowired;

class Bad {
  @Injected String name;

  @Autowired
  @Retention(RetentionPolicy.RUNTIME)
  @interface Injected {}
}
