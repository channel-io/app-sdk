# Changesets

This project uses [Changesets](https://github.com/changesets/changesets) for version management.

## Adding a changeset

When making a change that should trigger a version bump:

```bash
pnpm changeset
```

Follow the prompts to:

1. Select which packages have changed
2. Choose the version bump type (major/minor/patch)
3. Write a summary of the changes

## Releasing

1. From a branch based on `main`, run `pnpm changeset version` in `ts`. Open a pull request for
   the resulting version bumps, changelogs, and consumed changesets.
2. Squash-merge the pull request. Dispatch the **Release** workflow from `main` with the full
   resulting commit SHA and one of the stable SDK versions introduced by that commit. The workflow
   selects all SDK packages whose versions changed in that commit, including packages with
   independent versions.
3. Review the build-only run and its package list. Dispatch again with the same inputs and enable
   **Publish to npm after validation**. If a publish fails partway through, check npm and retry
   the same commit. The workflow skips versions already present on npm.
4. Once npm serves the planned versions, create the GitHub tags and releases from the same commit.
   Use `<package-name>@<version>` as each tag and the matching package changelog for its release notes.
