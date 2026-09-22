---
name: Bonyan Architectural Intelligence
colors:
  surface: '#f7f9ff'
  surface-dim: '#c6dcf7'
  surface-bright: '#f7f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#edf4ff'
  surface-container: '#e3efff'
  surface-container-high: '#d9eaff'
  surface-container-highest: '#cfe5ff'
  on-surface: '#051d30'
  on-surface-variant: '#44474d'
  inverse-surface: '#1d3246'
  inverse-on-surface: '#e8f1ff'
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
  background: '#f7f9ff'
  on-background: '#051d30'
  surface-variant: '#cfe5ff'
  background-subtle: '#F7F8FA'
  surface-white: '#FFFFFF'
  text-primary: '#2F343D'
  text-secondary: '#5E738A'
  border-light: '#E1E4E8'
  status-success: '#2D8A39'
  status-warning: '#B47818'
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
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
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
  unit: 4px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 32px
  container-max-width: 1440px
---

## Brand & Style

The design system is engineered for **Bonyan**, a premium SaaS platform catering to the AEC (Architecture, Engineering, and Construction) sector. The brand personality is authoritative yet approachable, reflecting the precision of structural engineering and the elegance of modern architecture.

The design style is **Corporate Modern**, drawing inspiration from high-performance productivity tools like Linear and Stripe. It prioritizes clarity, structural integrity, and executive polish. Key characteristics include:
- **Precision Engineering:** A strict adherence to a 4px grid system.
- **Architectural Depth:** Layered surfaces and soft, ambient shadows that mimic physical blueprints and models.
- **Minimalist Sophiciency:** Extensive use of whitespace to reduce cognitive load in complex data environments.
- **Subtle Luxury:** Strategic use of gold accents to denote premium features and successful project milestones.

## Colors

The palette is anchored by "Deep Blue," evoking stability and professional trust. This is used for structural UI elements like navigation and primary actions. "Gold" is reserved for high-value interactions, premium indicators, and active states, providing a sophisticated contrast that feels earned rather than loud.

**Functional Application:**
- **Primary:** Navigation bars, headers, and mission-critical buttons.
- **Secondary (Gold):** Highlights, premium tier badging, and focused input states.
- **Neutral/Background:** The light grey background ensures that white cards and surfaces appear elevated and distinct.
- **Typography:** Deep slate tones are used instead of pure black to maintain a high-end, softer visual contrast.

## Typography

This design system utilizes **Inter** for its exceptional legibility in data-heavy environments and its neutral, systematic character. 

The hierarchy is structured to guide the eye through complex engineering specifications. Large, bold headlines provide clear section anchoring, while tight tracking on display sizes adds a modern, "tech-first" aesthetic. For technical labels and metadata, an uppercase style with increased letter spacing is employed to ensure distinction from body copy.

## Layout & Spacing

The layout philosophy follows a **Fixed-Fluid Hybrid Grid**. The main content area lives within a maximum container width to maintain readability on wide-format engineering monitors, while the sidebar remains fixed.

- **The 4px Rule:** All spacing between elements must be a multiple of 4px.
- **Sidebar:** Fixed at 260px for desktop. It utilizes a "Surface-to-Background" transition where the sidebar color is slightly distinct from the main canvas.
- **Content Padding:** Generous internal padding (24px to 32px) within cards prevents data density from feeling overwhelming.
- **Breakpoints:**
  - Mobile (< 768px): Single column, hidden sidebar (hamburger menu), 16px margins.
  - Tablet (768px - 1024px): 8-column grid, collapsed sidebar (icons only).
  - Desktop (> 1024px): 12-column grid, 32px margins.

## Elevation & Depth

This design system uses **Tonal Layers** combined with **Ambient Shadows** to create a sense of organized hierarchy.

- **Level 0 (Base):** The #F7F8FA background.
- **Level 1 (Surface):** The primary white cards (#FFFFFF). These use a very soft, diffused shadow: `0px 4px 12px rgba(15, 34, 56, 0.05)`.
- **Level 2 (Overlay):** Modals and dropdowns. These feature a more pronounced shadow to indicate temporary interaction: `0px 12px 32px rgba(15, 34, 56, 0.12)`.
- **Borders:** Low-contrast outlines (#E1E4E8) are used instead of shadows for repeating elements like table rows or input fields to keep the UI "flat" and performant.

## Shapes

The shape language is "Rounded," striking a balance between the organic feel of modern SaaS and the structural rigidity of engineering.

- **Cards & Large Containers:** 12px to 16px corner radius.
- **Buttons & Inputs:** 8px corner radius for a precise, "clickable" feel.
- **Status Chips:** Fully pill-shaped (rounded-xl) to distinguish them from interactive buttons.
- **Breadcrumbs:** Sharp, 4px radius or text-only to maintain a linear flow.

## Components

### Navigation & Sidebar
- **Top Bar:** High-contrast (Primary Deep Blue background) containing project search, global notifications, and user profile.
- **Sidebar:** Light background with a #C8A24A (Gold) vertical indicator for the active route. Use "Inter Semi-Bold" for nav links.

### Premium Cards
- Elevated white surfaces with a 1px border. For "Premium" states, apply a 2px top-border in Gold (#C8A24A).

### Data Tables
- Clean, borderless design. Rows use a subtle hover state (#F7F8FA). Column headers are `label-md` style. Status indicators within cells should be clearly defined by the status chips.

### Status Chips
- Small, pill-shaped badges. Use a 10% opacity version of the status color for the background and 100% opacity for the text (e.g., Gold text on light gold background for "In Progress").

### Sophisticated Form Elements
- Inputs should have an 8px radius. The active state (focus) should transition the border color to Gold and add a 2px outer "glow" using a transparent gold tint.

### Breadcrumbs
- Use `text-secondary` color for parent links and `text-primary` (bold) for the current page. Separate with a forward slash or chevron.