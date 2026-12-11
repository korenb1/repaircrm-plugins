# repaircrm-plugins

Plugins for [repaircrm](https://github.com/korenb1/repaircrm). Each top-level
directory is one plugin; `index.json` is the catalog shown in
Settings → Plugins.

## Installing a plugin

Plugins are installed per environment by the core repo's `plugins.lock.json`,
never by this repo. In the core repo:

```bash
npm run plugins:add -- turbosms turbosms-v1.0.0   # pin + write lock entry
npm run plugins:sync                               # fetch, register, migrate
npm run build
```

Commit `plugins.lock.json` to the branch you deploy (`develop` → staging,
`main` → prod). Deploys fetch exactly what the lock pins: a plugin added or
updated here reaches no environment until its lock entry changes.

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

1. Bump `version` in `<key>/plugin.json` and `index.json`.
2. Migrations: add the next `NNN_*.sql` and list it in `plugin.json`. Never
   edit an applied migration — the installer refuses a changed checksum.
3. Commit, then tag `<key>-v<version>` and push the tag.
4. In the core repo: `npm run plugins:add -- <key> <key>-v<version>`.

Name new tables `plugin_<key>_*` and log timeline events as
`plugin:<key>:<kind>`. (TurboSMS predates this rule and keeps its original
names.)
