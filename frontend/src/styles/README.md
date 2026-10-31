# FTMS frontend styles

`src/styles.css` (one 18,420-line file) was split into **one CSS file per screen**,
so a screen can be restyled by editing only its own file.

The split is a pure move: no declaration was added, removed, reordered or
rewritten, and `index.css` imports the files in the original order, so the
cascade — and every rendered pixel — is unchanged.

## How to edit

| You want to change… | Edit |
| --- | --- |
| Colors, spacing, fonts, radii, shadows | `tokens.css` |
| Sidebar / top bar / content frame | `layout/app-shell.css` |
| Breakpoint behaviour for all screens | `layout/responsive.css` |
| Bootstrap component look (tabs, cards, tables, pagination) | `layout/bootstrap-overrides.css` |
| Buttons / forms / badges / modals / loading spinners | `components/*.css` |
| **One screen** | `screens/<module>.css` (or the matching folder) |

Screens with several files are split by view, in the order they appear in the
cascade: `screens/vehicles/registry.css` → `workspace.css` → `load-more.css` →
`drawer-form.css`, `screens/transport-requests/page.css` → `workspace.css` →
`form.css`, `screens/live-fleet/base.css` → `workspace.css` →
`vehicle-status.css`, `screens/settings/index.css` → `roles-permissions.css`,
`screens/users/access-layout.css` → `users.css`.

## Rules when adding or moving CSS

1. **`index.css` order is the cascade order.** Shared/base files first, screens
   later. If you add a file, add its `@import` in the position that matches the
   order its rules should win.
2. **One screen, one file** (plus a folder when a screen has several views).
   Cross-screen rules live in `components/` or `layout/`, never in a screen file.
3. **Screen files stay self-contained**: prefer page-scoped class names
   (`.dispatch-queue`, `.fuel-kpi-grid`, …) so a screen can be restyled or even
   deleted without touching other screens.
4. Comments only are safe to add anywhere — declarations must keep their order.

## Verifying the split

Every file header records the line range it came from in the former
`styles.css`, so the original file can be reassembled by concatenating the
segments in `index.css` order (`git show HEAD:frontend/src/styles.css` still
holds the pre-split version).
