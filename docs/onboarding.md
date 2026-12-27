# Move a service onto the standards

For a team with a Spring Boot backend in `backend/`, a React frontend in `frontend/`, or both. Do it
in one pull request. New checks may fail on old code, so plan time to fix them.

You need JDK 25, Maven 3.9 or later, Node 22.12 or later, and Docker. On Apple silicon, turn on Rosetta
emulation in Docker to test SQL Server.

## 1. Let your machine read the packages

GitHub Packages needs a token, even for public packages. Create a classic personal access token with
only the `read:packages` scope. Keep it out of the repository, in these two files in your home folder:

`~/.m2/settings.xml`

```xml
<settings>
  <servers>
    <server>
      <id>github</id>
      <username>YOUR_GITHUB_NAME</username>
      <password>YOUR_TOKEN</password>
    </server>
  </servers>
</settings>
```

`~/.npmrc`

```
//npm.pkg.github.com/:_authToken=YOUR_TOKEN
```

CI needs no setup: the shared workflows use the token of the run.

## 2. Add the shared files

`init` never replaces a file that you already have, except the shared ones. So first delete these from
`.github/workflows`, if you have them:

- `ci.yml`, `mutation.yml` and `copilot-setup-steps.yml`, to get ours. Without our version, Copilot's
  cloud agent cannot read the packages.
- `security.yml`, `reusable-backend.yml` and `reusable-frontend.yml` from the starter. The shared
  workflows replace them.

Add your extra jobs back to `ci.yml` afterwards, and add them to `needs` in `ci-gate`. Keep its weekly
schedule: it runs CodeQL on code that has not changed.

From your service, with this repository cloned next to it:

```
git -C ../engineering-standards switch --detach v0.1.0
node ../engineering-standards/scripts/sync.mjs init . v0.1.1
git diff
```

Then:

- In `AGENTS.md`, delete your own rules that the marked section now covers. Fill in "This service".
- In `.github/workflows/ci.yml` and `copilot-setup-steps.yml`, delete the jobs or steps that you do not
  need. In `ci.yml`, also remove the job from `needs` in `ci-gate`.
- If you do not support all three databases, pass your list to the `database` job:

  ```yaml
  with:
    engines: '["postgresql", "oracle"]'
  ```

## 3. Backend

In `pom.xml`, replace the parent and add the repository:

```xml
<parent>
  <groupId>io.github.brkozhikode</groupId>
  <artifactId>standards-parent</artifactId>
  <version>0.1.1</version>
  <relativePath/>
</parent>

<properties>
  <!-- The class with main(), to leave it out of coverage. -->
  <standards.application-class>PaymentsApplication</standards.application-class>
</properties>

<repositories>
  <repository>
    <id>github</id>
    <url>https://maven.pkg.github.com/brkozhikode/engineering-standards</url>
  </repository>
</repositories>
```

Delete:

- `ArchitectureTest.java` and the ArchUnit dependency.
- The plugins that the parent configures: compiler, enforcer, Spotless, Surefire, Failsafe, JaCoCo and
  PIT, with their version properties. Keep `spring-boot-maven-plugin`.

Run `mvn spotless:apply`, then `mvn verify`.

## 4. Frontend

Add `frontend/.npmrc`. It holds no token:

```
@brkozhikode:registry=https://npm.pkg.github.com
```

Swap the plugins for the package:

```
npm uninstall @eslint/js eslint-import-resolver-typescript eslint-plugin-boundaries eslint-plugin-jsx-a11y eslint-plugin-react-hooks globals typescript-eslint
npm install --save-dev --save-exact @brkozhikode/eslint-config@0.1.1
```

Replace `eslint.config.js`:

```js
import standards from '@brkozhikode/eslint-config';

export default standards({ rootDir: import.meta.dirname });
```

Run `npm run verify`.

## 5. Open the pull request and protect the branch

1. Under Settings > Advanced Security, enable **Dependency graph**. Without it, `security /
   dependencies` fails with "Forbidden". Turn on secret scanning and push protection there too.
2. Open the pull request and wait for `ci-gate` to pass.
3. Merge it. Then import `.github/rulesets/main.json` under Settings > Rules > Rulesets.
4. Ask for your repository to be added to `teams.json`, so that you get updates.

**On a personal account** nobody else can approve, so you could not merge. After the import, set the
required approvals to 0, and turn off code owner review and approval of the last push. GOV-01 is then
not enforced.

## When a check fails

Fix the code if you can. If you cannot yet, copy `docs/adr/0000-exception-template.md`, fill it in and
have it approved. For an architecture rule, also list the known violations in
`src/test/resources/archunit_ignore_patterns.txt`, with one regular expression on each line. Start
with a comment that names the ADR:

```
# ADR 0007, until 2027-06-30
.*com\.example\.payments\.api\.LegacyController.*java\.sql.*
```

A new violation that does not match still fails.

## Updates

You get a pull request for the shared files and workflows. In the same pull request, set the parent in
`pom.xml` and `@brkozhikode/eslint-config` to the same version. `CHANGELOG.md` says what is stricter.
