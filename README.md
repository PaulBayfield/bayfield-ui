<div align="center">

# @paulbayfield/ui

The shell and components shared by every `*.bayfield.dev` app: toolbar, sidebar, side panel,
settings, search palette, keyboard shortcuts and themes. **Change the look of every app here.**

![License](https://img.shields.io/badge/license-AGPL--3.0-blue) ![React](https://img.shields.io/badge/React-19-61dafb)

</div>

## 📖 • Table of Contents

- [What's inside](#-whats-inside)
- [Using it in an app](#-using-it-in-an-app)
- [Changing the look of every app](#-changing-the-look-of-every-app)
- [Releasing](#-releasing)
- [License](#-license)

## 🧩 • What's inside

| Part | What it is |
|---|---|
| `styles.css` (`tokens.css` + `shell.css`) | The 4 built-in themes as CSS variables, and the shell's styles |
| `AppShell` | Sidebar · toolbar + page · side panel, drawer and sheet on phones; owns the shared keys, search and settings |
| `Toolbar`, `AccountMenu` | The top bar: title, spinner, the app's actions, account menu, panel toggle |
| `Sidebar*` | `SidebarNav`, `SidebarScroll`, `SidebarGroup`, `SidebarRow`, `SidebarSeparator`, resizable |
| `SearchDialog` | The Ctrl+K palette: the app gives a `SearchSource`, settings pages are added |
| `SettingsDialog` + pages | `ProfilePage`, `PreferencesPage`, `SecurityPage`, `ShortcutsPage`, `AboutPage`, with `Row`, `Switch`, `Select`, `PageHeader` |
| `SignIn`, `useAuth` | The signed-out screen (OIDC + localhost dev sign-in) and the session |
| `createSettings` | Typed device settings in localStorage: shared base (theme, language, layout) + the app's fields |
| i18n | `makeT` / `makeFormats`: the shell's English and French strings, merged with the app's |
| `api`, `useApi`, `invalidate`, `useUpdateCheck` | Talking to the app's own server, the release check |
| prefs | Theme, custom themes and language synced through prefs.bayfield.dev |
| Components and icons | `Dialog`, `ConfirmDialog`, `Dropdown`, `Floating`, toasts, `CopyButton`, `Spinner`, Lucide icons (`Icon` to draw more) |

Shared keys: `Ctrl K` or `/` search · `Ctrl B` or `\` sidebar · `.` side panel · `Ctrl ,` settings · `Esc` close. Apps add theirs with `shortcuts`.

## 🚀 • Using it in an app

```jsonc
// package.json: a tag of this repository (no npm registry needed)
"@paulbayfield/ui": "github:PaulBayfield/bayfield-ui#v0.1.0"
```

npm clones the tag and builds it (`prepare`), so the web stage of the Dockerfile needs git:
`RUN apk add --no-cache git` before `npm ci`.

```tsx
// main.tsx
import "@paulbayfield/ui/styles.css";
import "./app.css"; // the app's feature styles

// lib/settings.tsx
const store = createSettings<Settings, StringKey>({ app: "paste", defaults: { … }, strings });

// App.tsx
<AppShell user={me} signOut={signOut} version={__APP_VERSION__} title={title} actions={…}
  sidebar={<MySidebar />} panel={<MyPanel />} search={search} settings={settingsGroups} shortcuts={shortcuts}>
  {page}
</AppShell>
```

paste.bayfield.dev is the reference migration.

## 🎨 • Changing the look of every app

1. Edit `src/styles/tokens.css` (colours, per theme) or `src/styles/shell.css` (layout, controls).
2. Release a new version (below), then bump the tag in each app.

## 🏷️ • Releasing

Bump `version` in `package.json`, commit, then `git tag -a vX.Y.Z -m vX.Y.Z` and push the tag.

## 📜 • License

AGPL 3.0, Copyright (C) 2026 Paul Bayfield. See [LICENSE](LICENSE).
