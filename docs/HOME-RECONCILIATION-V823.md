# HOME · V802 / V823 reconciliation rehearsal

The existing [PR #499](https://github.com/GracianB/project-ohana/pull/499) is a draft and GitHub reports it is not mergeable. It preserves 24 preview commits; main has 11 commits beyond their common ancestor. The branches are divergent, not a linear version upgrade.

Pinned evidence:

- main: `4865eb8760bd33e4a1e7049902a422d0f84ece0f` (ohana-802)
- preview: `96055a777233372825b4debf0038ce17856da5cf` (ohana-823)
- common ancestor: `db381a6a10290e558c9ff323b65d5fa2db09f876`

GitHub's compare endpoints list 158 changed paths on main, 108 on preview and 23 paths shared by both change lists. Shared paths are not necessarily Git conflicts. The new tool uses exact tree/blob identities and Git's own merge-tree algorithm to distinguish identical changes, independent changes, and actual conflicting paths.

## Run locally

```bash
git fetch origin main codex/nacar-pecio
node --test tests/home-reconcile.test.mjs
node tools/home-reconcile.mjs origin/main origin/codex/nacar-pecio
```

The JSON report includes the immutable commit IDs, per-path blob identities, conflicting paths, provisional merge tree, release identifiers and a suggested next version. Exit 0 means Git can reconcile the trees; exit 1 means actual conflicts; exit 2 means invalid/unavailable history or failed tooling. It never writes refs, commits, index or tracked working files (Git may create local tree/blob objects).

## Integration policy

Do not blindly merge the preview or replace the newer main runtime. Preserve the main line's guardian, Quimera, Kilo and cinematic changes, and preview's underwater content, save migration, character designs and combat effects. Reconcile shared combat/save/bootstrap files by behavior rather than choosing an entire side. Regenerate the offline manifest from the final integrated source, use a unique new release identifier (824 is only a suggestion), and run the actual browser campaign, underwater chapter, art, offline upgrade and local co-op checks before publishing.

The tool and its five isolated tests were developed using real temporary Git histories; full-repository execution is delegated to the accompanying CI rehearsal because the review container cannot resolve github.com. No change to either source branch, Netlify, production or billing.
