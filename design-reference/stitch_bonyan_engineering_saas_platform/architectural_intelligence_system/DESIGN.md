---
name: Architectural Intelligence System
colors:
  surface: '#f8f9fb'
  surface-dim: '#d9dadc'
  surface-bright: '#f8f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#edeef0'
  surface-container-high: '#e7e8ea'
  surface-container-highest: '#e1e2e4'
  on-surface: '#191c1e'
  on-surface-variant: '#44474d'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f3'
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
  tertiary: '#000c19'
  on-tertiary: '#ffffff'
  tertiary-container: '#0c2337'
  on-tertiary-container: '#768ba3'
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
  tertiary-fixed: '#cfe5ff'
  tertiary-fixed-dim: '#b3c9e2'
  on-tertiary-fixed: '#051d30'
  on-tertiary-fixed-variant: '#34495e'
  background: '#f8f9fb'
  on-background: '#191c1e'
  surface-variant: '#e1e2e4'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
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
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  sidebar-width: 260px
  sidebar-collapsed: 72px
  container-max: 1440px
---

## Brand & Style
The design system is engineered for **Bonyan Architectural Intelligence**, targeting high-level stakeholders, architects, and project managers. The brand personality is authoritative, precise, and sophisticated—balancing the structural rigidity of architecture with the fluid efficiency of modern SaaS.

The visual style is **Corporate Modern with a Minimalist lean**. It prioritizes data density without sacrificing legibility. Drawing inspiration from high-end industrial design and modern fintech dashboards, the interface utilizes a clean white-label aesthetic where the primary deep blue establishes structural hierarchy and the gold accents signify premium, actionable value. The emotional response should be one of total control, reliability, and architectural precision.

## Colors
This design system utilizes a structured palette to differentiate between organizational structure and user action.

- **Primary (#0F2238):** Reserved for high-level navigation, sidebar backgrounds, and foundational headers. It represents the "bedrock" of the application.
- **Secondary (#C8A24A):** Our "Gold" standard. Used sparingly for primary Call-to-Actions (CTAs), high-value badges (e.g., "Premium Plan", "Approved"), and active state highlights.
- **Backgrounds:** The interface uses #F7F8FA for the application canvas to reduce eye strain, while #FFFFFF (White) is strictly reserved for the foreground "paper" layers (cards, sheets, and modals).
- **Semantics:** Standard status colors are used for functional feedback (Success, Warning, Error, Info) but are desaturated slightly to maintain the professional tone of the system.

## Typography
The system relies exclusively on **Inter** to ensure maximum legibility across dense data tables and complex technical documentation. 

The typographic hierarchy is "bottom-heavy," meaning significant attention is paid to the clarity of small-scale labels and data points. 
- **Headlines:** Use Semi-Bold (600) weights with slightly tightened letter spacing to create a compact, authoritative feel.
- **Labels:** Small labels (13px) use a Medium (500) weight and 5% letter spacing to ensure they remain readable even when used in high-density sidebars or table headers.
- **Numbers:** In dashboard contexts, numbers should use tabular lining (tnum) to ensure vertical alignment in tables and KPI lists.

## Layout & Spacing
The layout follows a **Fixed-Fluid hybrid model**. The primary navigation (Sidebar) is fixed, while the main content area utilizes a fluid grid that caps at a maximum width of 1440px to maintain line-length readability.

- **The 8px Grid:** All spacing is a multiple of 8px. Use 16px (md) for standard padding within cards and 24px (lg) for gutter spacing between major layout sections.
- **Sidebar:** A high-density collapsible sidebar. When collapsed, it reveals only the primary icons. When expanded, it provides nested navigation for project hierarchies.
- **Breakpoints:**
    - Desktop: 1280px+ (Full sidebar + 12 column grid)
    - Tablet: 768px - 1279px (Collapsed sidebar, 8 column grid)
    - Mobile: Below 767px (Bottom navigation or overlay menu, 4 column grid)

## Elevation & Depth
Depth in this design system is used to communicate "readiness for interaction." We avoid heavy skeuomorphism in favor of **Sophisticated Ambient Shadows**.

- **Level 0 (Flat):** The background canvas (#F7F8FA).
- **Level 1 (Surface):** Cards and main content containers. They use a very subtle 1px border (#E2E8F0) and a soft shadow (Offset: 0, 1px; Blur: 3px; Opacity: 0.05).
- **Level 2 (Interaction):** Hover states for cards and active dropdowns. These use a more pronounced shadow (Offset: 0, 8px; Blur: 16px; Opacity: 0.08) to simulate the element lifting toward the user.
- **Level 3 (Modals/Overlays):** Used for dialogs and global search. High diffusion shadows (Offset: 0, 20px; Blur: 40px; Opacity: 0.12).

Low-contrast outlines are used for input fields and secondary buttons to keep the interface looking clean and un-cluttered.

## Shapes
The shape language is "Professional-Soft." We use a **Rounded (8px-12px)** approach to soften the industrial feel of architectural data.

- **Standard (8px):** Applied to buttons, input fields, and small UI components.
- **Large (12px):** Applied to dashboard cards, modals, and main content containers.
- **Pill (Full):** Reserved exclusively for status badges and tags (e.g., "In Progress") to distinguish them from interactive buttons.

## Components
Consistent implementation of these components ensures the system feels like a singular, unified tool.

- **Buttons:**
    - *Primary:* Gold (#C8A24A) background with White text. Bold and high-contrast.
    - *Secondary:* Deep Blue (#0F2238) outline with Deep Blue text.
    - *Tertiary:* Ghost style, no background, Primary Text color.
- **Tables:** Enterprise-grade with fixed headers. Row heights should be tight (40px-48px). Use a zebra-stripe pattern (odd rows #FDFDFD) for readability. Headers must be #5E738A in uppercase Label-MD typography.
- **Dashboard Cards:** 12px rounded corners. Include a "Header" section with a 1px bottom border. Sparklines should use the Secondary Gold or Status colors.
- **Input Fields:** 1px border (#D1D5DB), 8px radius. On focus, the border transitions to Primary Blue with a 2px soft glow.
- **Badges:** Use "Soft" fills (10% opacity of the status color) with "Heavy" text (100% opacity) for a sophisticated, modern look.
- **Timeline/Gantt:** Task bars use Primary Blue; milestones use the Gold Secondary. The background grid should be a subtle #EDF2F7.