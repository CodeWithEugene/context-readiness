# Client

This folder is reserved for a standalone client, and holds nothing else today.

The app's interface is written in Forge UI Kit, and Forge packages UI resources together with the app that declares them. That code therefore lives beside the manifest, in [server/src/ui/](../server/src/ui/).

- `issue-panel.jsx`, the brief on a work item.
- `global-page.jsx`, the release page, the sample release and the context source check.
- `shared.jsx`, the verdict, the context signals and the error text both screens use.

Heavy logic does not live in the client. The readiness rules are Rust compiled to WebAssembly and run inside the Forge function, see [server/crates/domain/](../server/crates/domain/).
