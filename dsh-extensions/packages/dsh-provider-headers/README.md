# @lifekernel/dsh-provider-headers

Persistent Client plugin that edits `llm-pi-ai.providers.*.headers` through the public Settings Scope and contributes an independent **Provider Headers** tab to the official Plugins settings section.

It does not patch or import the Models editor implementation. Harness attribution headers win collisions, and credentials remain owned by DSH credential references rather than this plaintext header surface.
