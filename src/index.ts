// @paulbayfield/ui: the shell and components shared by every *.bayfield.dev app.
// Styles: import "@paulbayfield/ui/styles.css" (or tokens.css / shell.css separately).

// Settings, strings, formats
export { createSettings, useUiSettings, BASE_DEFAULTS, type BaseSettings, type SettingsValue, type Theme } from "./lib/settings.tsx";
export { makeT, makeFormats, resolveLang, type Formats, type Lang, type Strings, type Translate, type Vars } from "./lib/i18n.ts";
export { UI_STRINGS, type UiStringKey } from "./lib/strings.ts";

// Server, data, session
export { setLinkOpener, externalClick } from "./lib/links.ts";
export { api, ApiError, SIGNED_OUT_EVENT, setApiConnection, setApiParams, serverUrl, type AuthConfig, type Session, type ShellUser, type UpdateStatus } from "./lib/api.ts";
export { useApi, invalidate, prefetch, refreshLive, setLiveInterval, useFetching, useMediaQuery, useFlash, MOBILE_QUERY, type Loaded } from "./lib/hooks.ts";
export { useAuth } from "./lib/auth.ts";
export { useUpdateCheck, type UpdateCheck } from "./lib/updates.ts";
export * from "./lib/prefs.ts";
export * from "./lib/dates.ts";
export { RANGES, rangeParams, rangeDays, shiftRange, rangeLabel, previousRange, type RangeQuery, type RangeUser, type Query } from "./lib/range.ts";

// Shell
export { AppShell, type AppShellProps, type FocusMode } from "./components/shell/AppShell.tsx";
export { useShell, useUser, type ShellValue } from "./components/shell/context.ts";
export { Toolbar, ToolbarExtras, AccountMenu, RefreshButton } from "./components/shell/Toolbar.tsx";
export { Sidebar, SidebarNav, SidebarScroll, SidebarGroup, SidebarRow, SidebarSeparator, ResizeHandle, SIDEBAR_DEFAULT_W, SIDEBAR_MAX_W, SIDEBAR_MIN_W } from "./components/shell/Sidebar.tsx";
export { SearchDialog, normalize, type SearchLookup, type SearchResult, type SearchSource } from "./components/shell/SearchDialog.tsx";
export { ShortcutList, type AppShortcut } from "./components/shell/shortcuts.tsx";
export { SignIn } from "./components/SignIn.tsx";

// Settings dialog and its standard pages
export { SettingsDialog, type SettingsGroup, type SettingsPageDef } from "./components/settings/SettingsDialog.tsx";
export { PageHeader, Row, Switch, Select } from "./components/settings/parts.tsx";
export { PreferencesPage, PrefsSyncRow, ThemePicker } from "./components/settings/PreferencesPage.tsx";
export { ProfilePage, SecurityPage, SessionDuration, useSaveProfile, describeAgent } from "./components/settings/AccountPages.tsx";
export { AboutPage, ShortcutsPage } from "./components/settings/AboutPage.tsx";

// Components
export { Dropdown, Dialog, ConfirmDialog, ToastProvider, useToast, type ToastAction, Avatar, CopyButton, Spinner, PromptDialog } from "./components/common.tsx";
export { ErrorBoundary } from "./components/ErrorBoundary.tsx";
export { MonthGrid, type DayRange, type MonthGridProps } from "./components/MonthGrid.tsx";
export { RangeControls, useRangeShortcuts, type RangeControlsProps } from "./components/RangeControls.tsx";
export { Dropdown as Floating } from "./components/pickers.tsx";
export * from "./components/icons.tsx";
