package io.github.brkozhikode.standards;

import static com.tngtech.archunit.base.DescribedPredicate.describe;
import static com.tngtech.archunit.lang.conditions.ArchConditions.be;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noMembers;
import static com.tngtech.archunit.library.Architectures.layeredArchitecture;
import static com.tngtech.archunit.library.GeneralCodingRules.NO_CLASSES_SHOULD_ACCESS_STANDARD_STREAMS;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.domain.JavaConstructor;
import com.tngtech.archunit.core.domain.JavaMember;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;
import java.util.Set;
import java.util.TreeSet;

/**
 * The Java rules in docs/standards.md. The parent POM runs this class from the library in every
 * build, against the compiled classes of the service.
 */
@AnalyzeClasses(locations = ServiceClasses.class)
class StandardsArchitectureTest {

  private static final Set<String> LAYERS =
      Set.of("api", "application", "domain", "infrastructure");

  private static final DescribedPredicate<JavaMember> INJECTED =
      describe(
          "injected outside a constructor",
          member ->
              !(member instanceof JavaConstructor)
                  && Set.of(
                          "org.springframework.beans.factory.annotation.Autowired",
                          "org.springframework.beans.factory.annotation.Value",
                          "jakarta.inject.Inject",
                          "jakarta.annotation.Resource")
                      .stream()
                      .anyMatch(
                          name ->
                              member.isAnnotatedWith(name) || member.isMetaAnnotatedWith(name)));

  /** Without this, a service that names its packages differently would pass by accident. */
  @ArchTest
  static void arch01UsesTheLayers(JavaClasses service) {
    boolean layered =
        service.stream()
            .flatMap(type -> Set.of(type.getPackageName().split("\\.")).stream())
            .anyMatch(LAYERS::contains);
    if (!layered) {
      throw new AssertionError(
          "ARCH-01: no class is in an api, application, domain or infrastructure package");
    }
  }

  @ArchTest
  static final ArchRule arch01Layers =
      layeredArchitecture()
          .consideringOnlyDependenciesInLayers()
          .withOptionalLayers(true)
          .layer("Api")
          .definedBy("..api..")
          .layer("Application")
          .definedBy("..application..")
          .layer("Domain")
          .definedBy("..domain..")
          .layer("Infrastructure")
          .definedBy("..infrastructure..")
          .whereLayer("Api")
          .mayNotBeAccessedByAnyLayer()
          .whereLayer("Infrastructure")
          .mayNotBeAccessedByAnyLayer()
          .whereLayer("Application")
          .mayOnlyBeAccessedByLayers("Api", "Infrastructure")
          .because("ARCH-01: dependencies point inwards");

  @ArchTest
  static final ArchRule arch02DomainIsPlainJava =
      classes()
          .that()
          .resideInAPackage("..domain..")
          .should()
          .onlyDependOnClassesThat()
          .resideInAnyPackage("..domain..", "java..")
          .allowEmptyShould(true)
          .because("ARCH-02: business rules must not depend on a framework");

  @ArchTest
  static final ArchRule arch03SqlStaysInInfrastructure =
      noClasses()
          .that()
          .resideOutsideOfPackage("..infrastructure..")
          .should()
          .dependOnClassesThat()
          .resideInAnyPackage(
              "java.sql..",
              "javax.sql..",
              "org.springframework.jdbc..",
              "jakarta.persistence..",
              "org.springframework.data.jpa..")
          .allowEmptyShould(true)
          .because("ARCH-03: only infrastructure talks to the database");

  /** Checks the packages inside each package, so it needs no configured base package. */
  @ArchTest
  static void arch04NoCycles(JavaClasses service) {
    Set<String> packages = new TreeSet<>();
    for (JavaClass type : service) {
      String name = type.getPackageName();
      while (!name.isEmpty()) {
        packages.add(name);
        name = name.substring(0, Math.max(0, name.lastIndexOf('.')));
      }
    }
    for (String name : packages) {
      slices()
          .matching(name + ".(*)..")
          .should()
          .beFreeOfCycles()
          .allowEmptyShould(true)
          .because("ARCH-04: packages must be free of cycles")
          .check(service);
    }
  }

  @ArchTest
  static final ArchRule arch05TransactionsInApplication =
      noClasses()
          .that()
          .resideOutsideOfPackage("..application..")
          .should()
          .dependOnClassesThat()
          .haveNameMatching(
              "(org\\.springframework\\.transaction\\.annotation|jakarta\\.transaction)\\.Transactional")
          .allowEmptyShould(true)
          .because("ARCH-05: the use case owns the transaction");

  @ArchTest
  static final ArchRule java01ConstructorInjection =
      noMembers()
          .should(be(INJECTED))
          .allowEmptyShould(true)
          .because("JAVA-01: use constructor injection");

  @ArchTest
  static final ArchRule java02ModernTime =
      noClasses()
          .should()
          .dependOnClassesThat()
          .haveNameMatching(
              "java\\.util\\.(Date|Calendar|GregorianCalendar)"
                  + "|java\\.text\\.(DateFormat|SimpleDateFormat)"
                  + "|java\\.sql\\.(Date|Time|Timestamp)")
          .because("JAVA-02: use java.time");

  @ArchTest
  static final ArchRule java03NoStandardStreams =
      NO_CLASSES_SHOULD_ACCESS_STANDARD_STREAMS.because("JAVA-03: log through SLF4J");

  @ArchTest
  static final ArchRule java03OnlySlf4j =
      noClasses()
          .should()
          .dependOnClassesThat()
          .resideInAnyPackage(
              "java.util.logging..",
              "org.apache.logging.log4j..",
              "org.apache.log4j..",
              "org.apache.commons.logging..",
              "ch.qos.logback..",
              "org.jboss.logging..")
          .orShould()
          .dependOnClassesThat()
          .haveFullyQualifiedName("java.lang.System$Logger")
          .because("JAVA-03: log through SLF4J");
}
