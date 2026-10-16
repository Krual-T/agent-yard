# Historical Codex 0.147 model catalog workaround

As checked on 2026-10-16, the installed CLI and both running app-server backends
are `0.162.1`. Neither the user nor LifeKernel configuration enables this
catalog. At the user's request, the obsolete JSON was deleted on 2026-10-16;
this README retains the historical explanation. The JSON remains recoverable
from Git commit `17ef036`. Do not activate it on a newer client to restore
instruction replacement.

Codex 0.162.1 sends base instructions as a developer input item in both Lite and
standard modes. Disabling Lite therefore no longer restores the top-level
`instructions` field. An isolated binary request capture and synthetic requests
to the currently configured provider confirmed this distinction. Current
findings, evidence limits, and maintenance guidance live in the
[instruction compatibility record](../../wiki/research/codex-instruction-override-compatibility.md).

The remainder describes the workaround verified on **0.147.0 in August 2026**.

`codex-0.147.0-jarvis.json` was copied from the OpenAI Codex
`rust-v0.147.0` model catalog. It changed exactly one field:

```diff
-      "use_responses_lite": true,
+      "use_responses_lite": false,
```

The change applies only to `gpt-5.6-sol`. Codex 0.147 Responses Lite sends a
project `model_instructions_file` as a developer input item. The model service
places its default Codex identity above that item. Disabling Responses Lite
restores the project instructions to the Responses API top-level `instructions`
field, so the Jarvis base instructions replace the default identity as intended.

This is a compatibility workaround, not the underlying fix. Codex first
resolves `model_instructions_file` correctly as a custom base-instruction
override. The Responses Lite request adapter then clears the top-level
`instructions` field and moves that custom base text into an ordinary
`role: developer` input item. That conversion loses the override semantics, so
the Lite service's default Codex base instructions and the custom Jarvis message
are both active. A complete upstream fix must preserve custom base-instruction
replacement semantics in Lite; a safe client-side fallback is to use non-Lite
transport automatically whenever custom base instructions are present.

This was verified with Codex `0.147.0` using an A/B request capture and a
fresh-session identity probe. With the upstream catalog, the request has no
top-level `instructions`, sends Jarvis as an input `developer` message, and sets
`x-openai-internal-codex-responses-lite: true`; the model reports that its
system instructions contain content beginning with `You are Codex`. With this
override, the Lite header is absent, top-level `instructions` begins with the
Jarvis prompt, the captured request contains no `You are Codex` text, and the
same probe reports `NO`. A client-side capture cannot display instructions
added inside the model service, so the old session's `YES` is the evidence for
that service-provided layer, not a literal match in the old request body.

The Windows Codex App connects to a shared Linux app-server that constructs one
model manager before it knows a thread's project directory. Codex parses a
project-level `model_catalog_json` into the thread config, but `0.147.0` model
resolution does not consume that thread-level catalog when choosing transport
metadata. Therefore this compatibility catalog had to be loaded from
the Linux user's `~/.codex/config.toml` using an absolute path:

```toml
model_catalog_json = "/home/Shaokun.Tang/Projects/LifeKernel/.codex/model-catalogs/codex-0.147.0-jarvis.json"
```

This changes only the transport mode for `gpt-5.6-sol` across that Linux Codex
installation. It does not enable Jarvis outside LifeKernel; Jarvis remains
scoped by LifeKernel's project-level `model_instructions_file`.

This file pins the full model catalog because `model_catalog_json` does not
support partial overrides and is loaded when the shared app-server starts.
The historical upgrade procedure was to compare the bundled catalog and retest
identity, tools, and a real Desktop remote task. The 0.162.1 findings above
supersede that procedure for this instruction-replacement workaround: refreshing
the catalog alone cannot restore the former request layout.

Source: <https://github.com/openai/codex/tree/rust-v0.147.0>
