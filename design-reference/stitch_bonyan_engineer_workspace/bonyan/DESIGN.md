---
name: Bonyan
colors:
  surface: '#fbf9fb'
  surface-dim: '#dbd9dc'
  surface-bright: '#fbf9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f5'
  surface-container: '#efedef'
  surface-container-high: '#e9e7ea'
  surface-container-highest: '#e4e2e4'
  on-surface: '#1b1b1d'
  on-surface-variant: '#44474d'
  inverse-surface: '#303032'
  inverse-on-surface: '#f2f0f2'
  outline: '#74777d'
  outline-variant: '#c4c6cd'
  surface-tint: '#4e5f78'
  primary: '#000b1b'
  on-primary: '#ffffff'
  primary-container: '#0f2238'
  on-primary-container: '#788aa4'
  inverse-primary: '#b5c8e5'
  secondary: '#785a00'
  on-secondary: '#ffffff'
  secondary-container: '#ffd577'
  on-secondary-container: '#795a01'
  tertiary: '#130800'
  on-tertiary: '#ffffff'
  tertiary-container: '#311d01'
  on-tertiary-container: '#a3835b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d3e4ff'
  primary-fixed-dim: '#b5c8e5'
  on-primary-fixed: '#081c32'
  on-primary-fixed-variant: '#364860'
  secondary-fixed: '#ffdf9c'
  secondary-fixed-dim: '#eac166'
  on-secondary-fixed: '#251a00'
  on-secondary-fixed-variant: '#5b4300'
  tertiary-fixed: '#ffddb6'
  tertiary-fixed-dim: '#e5c094'
  on-tertiary-fixed: '#2a1800'
  on-tertiary-fixed-variant: '#5b4220'
  background: '#fbf9fb'
  on-background: '#1b1b1d'
  surface-variant: '#e4e2e4'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 60px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-padding-mobile: 16px
  container-padding-desktop: 32px
  sidebar-width-expanded: 280px
  sidebar-width-collapsed: 72px
  top-nav-height: 64px
  gutter: 24px
---

## Brand & Style
The design system for this platform focuses on "Institutional Precision"—a blend of Enterprise reliability and Architectural elegance. It is designed for high-stakes engineering environments where clarity is paramount, yet a premium aesthetic is required to reflect the scale and value of the projects managed.

The design style is **Corporate Modern** with a focus on high-density information management without visual clutter. It utilizes a structured layout, subtle elevation, and a sophisticated "Navy & Gold" palette to evoke a sense of authority, stability, and excellence. The emotional response should be one of "controlled power"—users should feel they are operating a sophisticated machine that is both powerful and easy to navigate.

## Colors
This design system utilizes a high-contrast palette to distinguish between structural elements and interactive components.

- **Primary (Navy):** Reserved for the "Skeleton" of the application—Global Navigation, Sidebars, and Primary Actions. It represents the foundation.
- **Secondary (Gold):** Used as a "Highlight" color. It is applied to critical KPIs, premium milestones, and active selection indicators to provide a warm, high-end contrast to the cool Navy.
- **Background & Surface:** A crisp Light Gray background ensures that White surface cards "pop," creating clear logical groupings for engineering data.
- **Functional Colors:** Standardized status colors are used for progress bars, health indicators, and alerts, ensuring a predictable user experience for safety-critical information.

## Typography
The system uses **Inter** for its exceptional legibility in data-heavy interfaces. The hierarchy is "Strong & Structured."

- **Headlines:** Use Semi-bold (600) to Bold (700) weights to create clear section breaks.
- **Body:** Set at a comfortable 16px for standard reading, with 14px used for denser data tables and sidebars.
- **Labels:** Small caps and increased letter spacing are used for metadata and table headers to distinguish them from actionable data.
- **Hierarchy:** Maintain a clear vertical rhythm by ensuring line heights are consistently 1.2x to 1.5x the font size.

## Layout & Spacing
The design system employs a **Fixed Grid** approach for internal workspaces, ensuring consistency across complex engineering dashboards.

- **Layout Model:** A fixed 12-column grid for the main content area, nested within a layout containing a `Fixed Top Nav` and a `Collapsible Sidebar`.
- **Rhythm:** An 8px base unit (linear scaling) governs all padding and margins. 
- **Sidebars:** The left sidebar is the primary navigation hub, collapsible to icons-only for maximized workspace.
- **Breakpoints:**
  - **Desktop (1440px+):** 32px margins, 24px gutters.
  - **Tablet (768px - 1439px):** 24px margins, sidebar collapses automatically.
  - **Mobile (<767px):** 16px margins, Top Nav becomes a simplified header with a hamburger menu.

## Elevation & Depth
Depth is used to signify "Focus" and "Layering" rather than realism. This system uses **Ambient Shadows** and **Tonal Layers**.

- **Level 0 (Background):** #F7F8FA. The canvas.
- **Level 1 (Cards/Surface):** #FFFFFF. White cards with a 1px border (#E2E8F0) and a very soft shadow (0px 4px 12px rgba(15, 34, 56, 0.05)).
- **Level 2 (Overlays/Modals):** Floating elements use a more pronounced shadow (0px 12px 32px rgba(15, 34, 56, 0.12)) and a subtle backdrop blur (4px) to separate the user's focus from the background data.
- **Active State:** Selected items in the sidebar or navigation use a Secondary (Gold) left-accent border (4px width) to denote focus without cluttering the UI.

## Shapes
The shape language is "Approachable Engineering." While the layouts are rigid and precise, the components have softened edges to make the interface feel modern and high-end.

- **Cards & Modals:** Use a consistent 12px or 16px radius (`rounded-lg` or `rounded-xl`).
- **Buttons & Inputs:** Use an 8px radius (`rounded-md`) for a professional, sturdy feel.
- **Badges & Pills:** Use a fully rounded (pill) shape to distinguish them from interactive buttons.
- **Visual Continuity:** Ensure that nested elements have a smaller radius than their parents to maintain geometric harmony.

## Components

### Buttons & Inputs
- **Primary Button:** Solid Navy (#0F2238) with White text. Bold 8px radius.
- **Secondary Button:** Outline Navy with a 1px border.
- **Premium Action:** Solid Gold (#C8A24A) with Navy text—used only for key project milestones or "Upgrade" paths.
- **Input Fields:** White background, 1px Gray border, 8px radius. Active state uses a 1px Navy border with a 2px soft Navy glow.

### Data & Tables
- **Tables:** Minimalist. No vertical lines. 1px horizontal dividers. Header row has a light Navy tint (#F0F4F8) with Small Cap labels.
- **Kanban Cards:** White surface, subtle shadow, Gold left-border for high-priority tasks.
- **Progress Bars:** Thin (4px - 8px), using Primary Navy for standard progress and Status colors for health (e.g., Red for delayed phases).

### Feedback & Overlays
- **Status Pills:** Low-opacity background tints of the status color with high-opacity text (e.g., Success has light green background, dark green text).
- **Modals:** Centered, 16px corner radius, containing clear primary/secondary action footers.
- **Charts:** Use a custom-tinted palette derived from Navy and Gold (Navy, Gold, Teal, Slate) to ensure visual cohesion with the brand.

### Navigation
- **Tabs:** Underline style for page-level navigation, using Navy for the active state and Gold for the indicator line.
- **Breadcrumbs:** Small-caps, separated by a forward slash (/), helping engineers navigate deep project hierarchies.