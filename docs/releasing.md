# Release a version

Setup, once: create an environment called `release` in this repository, with a required reviewer.

1. Choose the number. `CHANGELOG.md` says what major, minor and patch mean here.
2. In a pull request, run `npm run set-version -- 1.2.3`, and write the entry in `CHANGELOG.md`.
   `npm run check` fails until every file agrees.
3. Merge it, and wait for CI on `main`.
4. Tag that commit:

   ```
   git switch main && git pull
   git tag v1.2.3 && git push origin v1.2.3
   ```

5. Approve the `release` environment. The workflow tests everything again, publishes the Maven and npm
   packages, and creates the GitHub release.
6. After the first release only, check that each package is public under Packages > Package settings.
7. Run the **Sync** workflow with `v1.2.3`.

A published version is never replaced. If a release fails halfway, fix the cause and release the next
patch version.
