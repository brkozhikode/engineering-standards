package io.github.brkozhikode.standards;

import com.tngtech.archunit.core.importer.Location;
import com.tngtech.archunit.junit.LocationProvider;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;

/** The compiled main classes of the service that is being built. The parent POM sets the path. */
class ServiceClasses implements LocationProvider {

  static final String PROPERTY = "standards.classes";

  @Override
  public Set<Location> get(Class<?> testClass) {
    Path classes = Path.of(System.getProperty(PROPERTY, "target/classes"));
    if (!Files.isDirectory(classes)) {
      throw new IllegalStateException("No compiled classes in " + classes.toAbsolutePath());
    }
    return Set.of(Location.of(classes));
  }
}
