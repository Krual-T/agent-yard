# Public rc.5, npm rc.6, and local runtime audit

Date: 2026-08-15

> **Post-audit runtime state:** this document preserves the evidence and
> conclusions available during the npm-to-source transition. After the source
> branch passed its build, profile identity, and cold-start checks, the clean
> global npm installation was archived together with the historical binary
> patches and removed. The active `dsh` command now launches only the Git source
> checkout. Recovery material is stored under
> `$DSH_HOME/backups/dsh-official-before-source-only-20260815T150204+0800/`.
> References below to the "current installed tree" describe the audit-time
> patched npm runtime, not the present machine state.

## Scope

This audit separates three states that must not be conflated:

1. public source commit `47f943859bef60e4160492346772ded9b24f765a` (`0.1.0-rc.5`);
2. original npm Registry tarballs for `0.1.0-rc.6`;
3. the currently installed rc.6 tree, which contains earlier machine-local patches.

The public GitHub `master` still points at the rc.5 commit, exposes no rc.6 tag, and npm rc.6 metadata has no `gitHead`. The original rc.6 tarballs therefore provide the only authoritative published-artifact baseline.

## Package and manifest comparison

The rc.5 workspace has 235 package members. The current default npm installation contains 196 `@deepseek-ai/*` package manifests, all of which map to an rc.5 workspace member by exact package name. The 39 workspace members outside the installed closure are private, platform-specific, test/demo, SDK, E2B, LSP, or optional-provider packages; their absence does not prove removal from rc.6.

After normalizing `workspace:^` / `workspace:*` into their published ranges and treating the family version as the version variable:

- added installed package names: 0;
- removed names within the compared installation closure: 0;
- `exports` structural changes: 0;
- `dsh` metadata structural changes: 0;
- runtime dependency graph structural changes: 0.

The visible family change is `0.1.0-rc.5` → `0.1.0-rc.6` for 186 installed DSH packages.

## Runtime artifact comparison

A pristine rc.5 archive was built successfully offline. Common published JS and declaration files were compared after normalizing only the family version string.

Most apparent Client differences came from generated CSS modules:

- the build embeds its absolute checkout path in `dsh-css` region comments;
- that absolute path contributes to generated CSS class hashes;
- generated CSS export object key order also differs.

For the four LifeKernel-relevant Client packages whose stock rc.6 bundles differed bytewise from the local rc.5 build, removing only complete generated `dsh-css` regions made the remaining logic byte-identical:

- `@deepseek-ai/dsh-client-ui-settings-models`;
- `@deepseek-ai/dsh-client-ui-settings-plugin-inventory`;
- `@deepseek-ai/dsh-client-ui-settings-plugins`;
- `@deepseek-ai/dsh-client-ui-conversation`.

The following targeted original npm rc.6 packages also had no normalized Host/runtime or declaration change from rc.5:

- `dsh-cordis-host-runner`;
- `dsh-cordis-client-runner`;
- `dsh-llm-pi-ai`;
- `dsh-settings`;
- `dsh-host-apiproxy`;
- `dsh-host-plugin-inventory`;
- `dsh-client-hmr`;
- `dsh-session-query`.

No DSH package in the npm installation publishes usable first-party source maps or embedded `sourcesContent`, so a complete original TypeScript commit diff cannot be reconstructed. Within the manifest closure and targeted runtime artifacts above, however, no official rc.5 → stock rc.6 semantic/API change was found. The evidence is consistent with a family version bump and rebuild from the rc.5 source state, with checkout-path-dependent Client CSS hashes.

## Machine-local rc.6 patches

The current installed tree is not the original npm rc.6 tree. Three-way comparison against downloaded stock rc.6 tarballs identifies the following local behavior:

| Installed package | Local behavior beyond stock rc.6 |
| --- | --- |
| `dsh-cordis-host-runner` | Structured Client Inspect failures settle and remove pending queries. |
| `dsh-llm-pi-ai` | `stream[_ -]read[_ -]error` is `TRANSPORT`; provider-level `systemPromptPlacement` supports Responses `instructions`. |
| `dsh-host-apiproxy` | Fixed Web settings allowlist includes `lifekernel-imagegen`. |
| `dsh-client-ui-settings-models` | Validated, case-insensitive request-header editor for pi-ai providers. |
| `dsh-client-ui-settings-plugin-inventory` | User/third-party/official tabs and package-level grouping using Client heuristics. |
| `dsh-client-ui-settings-plugins` | Runtime exports for `PluginCard`, `CardForm`, `ValueField`, `SecretField`, `textField`, and `numberField`. |
| `dsh-client-ui-conversation` | Active-view currency/DOM projection and a machine-local hard-coded fresh-session `jarvis` default. |
| `dsh-cordis-client-runner` | Client Inspect catalog synchronized with the active-view owner props. |

These behaviors must not be described as stock rc.6. Reinstalling rc.6 from npm would remove them.

## Source normalization branch versus current runtime

The `lifekernel/dsh-normalization` source branch records the local behaviors as reviewable source changes, but also replaces some machine-specific patches with generic contracts that are not installed today:

- `settings.register(..., { exposeToWeb: true })` and `listWebExposedNamespaces()` instead of a hard-coded ImageGen namespace;
- Host-authoritative `packageName` / `origin` inventory instead of Client-only classification;
- `conversation.registerDefaultView(id, { priority })` instead of hard-coding `jarvis` in core.

The current npm Host does not provide those three generic contracts. LifeKernel packages must therefore degrade safely when an optional contract is absent. JARVIS now treats `registerDefaultView` as optional; the existing patched rc.6 still defaults to JARVIS through its older hard-coded behavior, while a clean stock rc.6 would fall back to Chat until the generic contract is deployed.

## Practical conclusion

The public rc.5 checkout is much closer to npm rc.6 than the version mismatch initially suggested. For the audited default installation and critical packages, rc.6 behaves like a republished/rebuilt rc.5 family rather than a distinct unreleased feature commit. That makes rc.5 a credible source baseline for maintaining the local patches, but it does not make it an official rc.6 source revision:

- package versions and peer ranges still differ;
- original release provenance is absent;
- the entire registry family was not reconstructed to TypeScript source;
- current runtime behavior depends on local installed patches.

Before replacing the npm runtime with a source fork, create an explicit local rc.6 family-version reconstruction, run the full Harness gates, and cold-start it against the real profile. Until then, keep npm rc.6 as the Host and install LifeKernel extensions as isolated, content-hashed profile artifacts.
