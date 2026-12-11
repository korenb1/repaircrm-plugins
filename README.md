# repaircrm-plugins

Plugins for [repaircrm](https://github.com/korenb1/repaircrm). Each top-level
directory is one plugin; `index.json` is the catalog shown in
Settings → Plugins.

## Installing a plugin

Install and remove plugins in RepairCRM under **Settings → Plugins**. The
request is stored in the database and applied by the environment's deploy:

| Environment | Follows | Applied by |
|---|---|---|
| staging | `develop` branch of this repo | autodeploy, within ~1 minute; every push to `develop` redeploys installed plugins |
| prod | release tags `<key>-v<version>` | the in-app updater (DB snapshot, automatic restore on failure) |

Prod never installs an untagged commit. Updates of installed plugins appear
in the update banner only after a new release tag is pushed, with that
tag's changelog.

## Plugin layout

```
<key>/
  plugin.json            key, name, version, api, migrations[], uninstall
  server.ts              default export: PluginServer   (server only)
  client.tsx             default export: PluginClient   ("use client")
  migrations/NNN_*.sql   numbered, append-only, applied in manifest order
  uninstall.sql          drops everything the plugin owns
```

Plugins compile inside the core app (they are copied to `src/plugins/<key>/`),
so they may import core modules through `@/…`. The supported surface is:

- `@/lib/plugins/sdk` — extension-point types
- `@/lib/supabase/*`, `@/lib/i18n*`, `@/lib/document-variables`, `@/lib/types`
- `@/components/ui/*`
- `@/app/(app)/settings/plugin-actions` — `savePluginSettings`

Anything else is internal and may change without notice.

## Releasing

Work on `develop` (staging picks it up automatically). To release to prod:

1. Bump `version` in `<key>/plugin.json` and in `index.json`.
2. Migrations: add the next `NNN_*.sql` and list it in `plugin.json`. Never
   edit an applied migration — the installer refuses a changed checksum.
3. Merge `develop` into `main`.
4. Create an **annotated** tag on `main`. Its message is the changelog shown
   to admins in the update banner and the install dialog:

   ```bash
   git tag -a turbosms-v1.1.0     # editor opens: write the changelog
   git push origin turbosms-v1.1.0
   ```

   A lightweight tag (`git tag <name>` without `-a`) works, but shows the
   commit message instead of a changelog.

Prod admins then see "TurboSMS 1.1.0" with that text and update from the
banner.

Name new tables `plugin_<key>_*` and log timeline events as
`plugin:<key>:<kind>`. (TurboSMS predates this rule and keeps its original
names.)
