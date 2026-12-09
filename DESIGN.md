# AIOM Mobile UI/UX Design Guide

**Scope:** React, Ionic, Capacitor mobile app and PWA.

**Purpose:** Describe the UI patterns and visual language present in the app, and guide new or refactored screens toward consistent, usable interfaces.

## 1. Product and interaction principles

- Optimize for quick, reliable daily work: scanning, searching, checking quantities, handling orders, receipts, and money.
- Put the most useful information and next action near the top. Keep dense business data scannable with clear labels, alignment, and grouping.
- Prefer familiar Vietnamese wording and concise action labels. Follow nearby screens for domain terms and status names.
- Build for narrow phone screens first. Keep primary actions reachable, avoid horizontal overflow, and account for the keyboard, safe areas, bottom tabs, and floating controls.
- Use Ionic components for platform-aware navigation, dialogs, inputs, and native interactions; use Tailwind utilities and existing UI components for app styling.

## 2. Existing visual language

The app uses a light, neutral interface with blue as its main action and selection color. Screens combine Ionic's platform styling with Tailwind utility classes; layouts are not fully uniform, so match the closest current screen and shared component rather than imposing one template everywhere.

### Colors and meaning

| Role | Existing treatment | Use |
| --- | --- | --- |
| Primary/action | Ionic `primary`; Tailwind `blue-600` (`#2563EB`) | Main actions, selected controls, links, emphasis |
| Primary soft | `blue-50`, `blue-100`, `blue-700` | Selected filters, supporting highlights, soft badges |
| Main text | `gray-900` (`#111827`) | Titles, values, important content |
| Supporting text | `gray-500` (`#6B7280`) | Hints, labels, secondary metadata |
| Surface | `white` | Cards, sheets, input groups |
| Neutral canvas | `gray-50` (`#F9FAFB`) and Ionic platform backgrounds | Grouped list areas and secondary surfaces; choose per screen context |
| Success | Ionic success; `green`/`emerald` tones | Completed states and positive outcomes |
| Warning | Ionic warning; `amber` tones | Attention and pending conditions |
| Destructive/error | Ionic danger; `red` tones | Destructive actions, errors, negative amounts |

Use semantic Ionic colors (`primary`, `success`, `warning`, `danger`, `medium`) for Ionic controls and status meaning. Tailwind color utilities are common in custom cards and sections. Do not use color alone to communicate a status; include a label or icon.

Theme details live in `src/theme/variables.css`, `src/theme/tailwind.css`, and `tailwind.config.js`. Ionic sets platform-specific backgrounds (iOS and Material Design) and supports a dark palette. Existing custom Tailwind components are mostly light-themed; when changing a screen, preserve its current palette unless implementing dark-mode support consistently across its components.

### Type and hierarchy

- Page titles use Ionic `IonTitle`/toolbar conventions where the screen has a navigation header.
- Use strong weight and larger text for page/section headings and key totals; keep labels and secondary metadata smaller and muted.
- Common custom UI patterns use `text-sm` for body data, `text-xs` for labels, and `text-lg` for key card values. Treat these as observed defaults, not rigid limits.
- Format currency and dates with existing helpers. Keep amounts visually aligned and make the unit or meaning clear.

### Shape, borders, and elevation

- Shared `AppCard` uses a white surface, `rounded-2xl`, subtle gray border and shadow, with built-in padding unless `noPadding` is set.
- Custom cards commonly use `rounded-xl` or `rounded-2xl`, `border-gray-100`, and `shadow-sm`.
- Use soft background fills for grouped controls and status chips. Keep shadows subtle; use borders and spacing to establish grouping before adding elevation.

## 3. Layout and navigation

- Use `IonPage`, `IonHeader`, `IonToolbar`, `IonContent`, and Ionic navigation components in the established route structure. Many menu pages use a translucent Ionic header; some nested/detail flows use their own back/action header.
- Respect the app shell and navigation components (`MenuLayout`, `MenuBar`, `TabBar`). Do not create a second page-level navigation system when the shell already provides one.
- Existing screens use both `IonContent className="ion-padding"` and explicit Tailwind spacing. Follow the closest screen and avoid accidental double padding. Avoid negative margins as a new pattern; if an existing screen relies on one, verify the rendered edge alignment before changing it.
- Use consistent horizontal gutters within a screen. Separate header/search, summary, filters, content, and bottom actions with clear vertical rhythm; do not add a summary card when it does not help the task.
- Keep content clear of fixed FABs, bottom tab bars, and safe-area insets. Add bottom padding where scroll content could otherwise sit beneath a fixed control.
- Prefer responsive wrapping or stacking over clipped content. Long product/customer names and large monetary values must remain readable on phone widths.

## 4. Shared UI components

Reuse `src/components/UI` and existing domain components before introducing a parallel component:

- **`AppButton`**: `primary`, `secondary`, `outline`, `clear`, and `pill` variants; supports loading, disabled state, sizes, and full width. Use one visually dominant primary action per decision area.
- **`AppCard`**: standard surface for grouped content and summaries. `noPadding` is available when content controls its own spacing.
- **`AppSearchBar`**: Ionic search input with optional filter and `extraAction`. Use controlled `searchText` and `setSearchText`; use its filter state when applicable. Do not wrap it in another custom search input without a specific interaction need.
- **`AppFAB`**: fixed bottom-end add/action control. Ensure it does not obscure the last item and does not duplicate a prominent inline action.
- **`AppBadge`, `AppListItem`, `AppSegment`, `AppRadioGroup`**: use where their semantics match the screen; check their props before creating alternatives.
- **`Loading`, `ContentSkeleton`, `EmptyPage`, `ErrorMessage`, `Refresher`**: shared async and list-state building blocks.
- **Existing picker modals, `ModalBase`/`ModalCustom`, and `PaymentModal`**: prefer these for established selection and payment flows.

Component implementation is the source of truth for exact styling and props. See `src/components/UI/` before documenting or relying on a specific behavior.

## 5. Lists, search, and filters

- Present search and filter controls before the results they affect. Show when filters are active and provide an obvious way to clear/reset them where supported.
- Keep list rows/cards easy to scan: primary name or identifier first, then status, date, quantity, or money as secondary facts. Align repeated numeric values consistently.
- Use the existing `Refresher` on list screens and retain the established pagination or “load more” behavior for that domain.
- Support loading, error with retry, empty with a useful next action, and populated states. Do not show an empty-state message while data is still loading or after an unhandled error.
- Status colors and labels should follow the domain enums and existing badge patterns. Do not invent new status colors for the same state.
- Use swipe actions only where already established and keep an equivalent visible or accessible action available.

## 6. Forms, dialogs, and destructive actions

- Use React Hook Form and established Ionic/custom input patterns. Place validation feedback next to the field and explain how to correct the value.
- Make required fields, units, currency, and input format clear. Preserve integer VND semantics for money; do not imply decimal precision where the business contract does not allow it.
- Group related fields and keep long forms sectioned. Keep the submit action available without covering the active field or keyboard content.
- Use a modal/sheet for focused selection or short tasks; use a dedicated page for longer workflows. Preserve the app's back/dismiss behavior.
- Confirm destructive or financially consequential actions. State the item/action clearly in the confirmation, then provide success/error feedback after completion.
- Use toast/haptic feedback through the existing hooks and components. Avoid duplicate feedback from both a toast and an alert for the same result.

## 7. Touch, accessibility, and platform behavior

- Aim for touch targets of at least 44 × 44 CSS pixels for primary interactive controls. Some existing compact controls are smaller; do not copy that sizing into new interactions.
- Keep visible focus and pressed/selected states. Use semantic buttons and labels, accessible names for icon-only controls, and sensible reading order.
- Do not rely only on color, placeholder text, or icons to explain an action or field.
- Check iOS and Android behavior for keyboard, modal presentation, back navigation, safe areas, and native pickers when a change affects those interactions.
- Platform-specific camera, scanner, haptics, and push behavior belongs in the existing hooks/services, not ad hoc UI branches.

## 8. Screen review checklist

Before considering a UI change complete, review:

1. Does the page follow the closest existing screen and reuse its shared components?
2. Are hierarchy, spacing, and horizontal alignment clear at phone width?
3. Can the user reach every action without content being hidden by the keyboard, tab bar, or FAB?
4. Do loading, retryable error, empty, and success states make sense for the data shown?
5. Are search/filter and list refresh behaviors preserved where relevant?
6. Are touch targets, field errors, destructive confirmations, and accessible labels present?
7. Are Vietnamese labels and domain-specific status/money formats consistent with nearby flows?
8. If changing styles, have the affected light/dark and iOS/Android contexts been considered?

## 9. Code references

- Theme: `src/theme/variables.css`, `src/theme/tailwind.css`, `tailwind.config.js`
- Shared UI: `src/components/UI/`
- App shell/navigation: `src/components/Layout/`, `src/components/MenuBar/`, `src/components/TabBar/`
- Loading and list states: `src/components/Loading/`, `src/components/EmptyPage/`, `src/components/ErrorMessage/`, `src/components/Refresher/`
- Example product list: `src/pages/Product/ProductList/`
- Example dashboard cards/actions: `src/pages/Home/components/`
