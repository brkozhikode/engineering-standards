package io.github.brkozhikode.standards;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;
import java.io.IOException;
import java.lang.reflect.AccessibleObject;
import java.lang.reflect.Field;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

/**
 * Each folder in fixtures/bad holds one mistake. Its name starts with the only rule that may catch
 * it, so a rule that is too weak or too strict fails here.
 */
class RulesTest {

  private static final Path BAD = Path.of("src/test/java/fixtures/bad");

  @Test
  void passesGoodCode() {
    assertThat(failures("fixtures.good")).isEmpty();
  }

  @ParameterizedTest
  @MethodSource("mistakes")
  void blocks(String mistake) {
    String rule = mistake.substring(0, mistake.indexOf('_'));
    String id = rule.replaceFirst("(\\d+)$", "-$1").toUpperCase(Locale.ROOT);

    var failures = failures("fixtures.bad." + mistake);

    assertThat(failures).hasSize(1);
    failures.forEach(
        (name, message) -> {
          assertThat(name).startsWith(rule);
          assertThat(message).contains(id);
        });
  }

  @Test
  void everyRuleBlocksSomething() throws Exception {
    var caught =
        mistakes()
            .flatMap(name -> failures("fixtures.bad." + name).keySet().stream())
            .collect(Collectors.toSet());

    assertThat(caught).isEqualTo(failuresOrPasses("fixtures.good").keySet());
  }

  @Test
  void refusesToRunWithoutCompiledClasses() {
    String before = System.setProperty(ServiceClasses.PROPERTY, "target/missing");
    try {
      assertThatThrownBy(() -> new ServiceClasses().get(RulesTest.class))
          .isInstanceOf(IllegalStateException.class)
          .hasMessageContaining("No compiled classes");
    } finally {
      if (before == null) {
        System.clearProperty(ServiceClasses.PROPERTY);
      } else {
        System.setProperty(ServiceClasses.PROPERTY, before);
      }
    }
  }

  static Stream<String> mistakes() throws IOException {
    try (var folders = Files.list(BAD)) {
      return folders.map(folder -> folder.getFileName().toString()).sorted().toList().stream();
    }
  }

  private static Map<String, String> failures(String fixture) {
    var results = failuresOrPasses(fixture);
    results.values().removeIf(String::isEmpty);
    return results;
  }

  /** Runs every rule in the published class, by reflection, so that a new rule cannot be missed. */
  private static Map<String, String> failuresOrPasses(String fixture) {
    JavaClasses classes = new ClassFileImporter().importPackages(fixture);
    assertThat(classes).as("classes in " + fixture).isNotEmpty();
    Map<String, String> results = new TreeMap<>();
    try {
      for (Field field : annotated(StandardsArchitectureTest.class.getDeclaredFields())) {
        ArchRule rule = (ArchRule) field.get(null);
        var result = rule.evaluate(classes);
        results.put(
            field.getName(), result.hasViolation() ? result.getFailureReport().toString() : "");
      }
      for (Method method : annotated(StandardsArchitectureTest.class.getDeclaredMethods())) {
        results.put(method.getName(), run(method, classes));
      }
    } catch (IllegalAccessException e) {
      throw new IllegalStateException(e);
    }
    return results;
  }

  private static String run(Method method, JavaClasses classes) throws IllegalAccessException {
    try {
      method.invoke(null, classes);
      return "";
    } catch (InvocationTargetException e) {
      return String.valueOf(e.getCause().getMessage());
    }
  }

  private static <T extends AccessibleObject> List<T> annotated(T[] members) {
    return Arrays.stream(members).filter(m -> m.isAnnotationPresent(ArchTest.class)).toList();
  }
}
