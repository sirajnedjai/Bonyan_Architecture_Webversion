---
name: Bonyan Prestige
colors:
  surface: '#FFFFFF'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#44474d'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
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
  error: '#EF4444'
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
  background: '#F7F8FA'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
  success: '#10B981'
  warning: '#F59E0B'
  border: '#E2E8F0'
typography:
  display-lg:
    fontFamily: Geist
    fontSize: 48px
    fontWeight: '600'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Geist
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: '500'
    lineHeight: '1.3'
  headline-sm:
    fontFamily: Geist
    fontSize: 20px
    fontWeight: '500'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1'
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-max: 1440px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 40px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 24px
  stack-xl: 48px
---

## Brand & Style
The design system is built on a foundation of **Prestigious Technicality**. It is designed to evoke a sense of absolute trust, engineering precision, and elite-tier service. The target audience—ranging from high-capital investors to professional engineers—requires a UI that feels both sophisticated and high-utility.

The design style is **Corporate / Modern** with a lean toward **Minimalism**. It draws inspiration from industry-leading fintech and developer-focused platforms like Stripe and Linear. This is achieved through generous whitespace, a strict typographic scale, and a focus on clarity over ornamentation. The aesthetic reflects an "Information-Rich Minimalism" where complex data is presented with surgical cleanlines, ensuring the user feels in control and secure throughout the authentication and management experience.

## Colors
The palette balances industrial authority with premium highlights. 

- **Primary Blue (#0F2238)**: Used for high-level structure, primary actions, and brand presence. It conveys stability and depth.
- **Gold (#C8A24A)**: Reserved for moments of excellence, premium features, and active selection states. It should be used sparingly to maintain its impact.
- **Functional Colors**: Success (Green), Warning (Orange), and Error (Red) are used strictly for status communication and validation feedback.
- **Surface & Background**: The system utilizes a light-mode default with a subtle off-white background to reduce eye strain, while white surfaces create distinct, elevated containers for content.

## Typography
The typographic system uses **Geist** for headlines to provide a technical, monospaced-influenced precision, while **Inter** is used for body copy and labels to ensure maximum legibility across data-dense interfaces.

Strong hierarchy is established through weight and scale. Display styles use tighter letter spacing and bold weights for impact. Label styles are used for navigation items, buttons, and form headers, often utilizing uppercase transformations for smaller sizes to maintain structural clarity.

## Layout & Spacing
The system employs a **fixed-width grid** for marketing content and a **fluid sidebar layout** for the dashboard and authentication flows. 

- **Desktop**: A 12-column grid with 24px gutters. Content is centered within a 1440px max-width container.
- **Authentication**: Cards are centered horizontally and vertically in the viewport, typically spanning 4-6 columns on desktop.
- **Rhythm**: A consistent 8px-based spacing scale ensures vertical rhythm. Elements are grouped using 'stack' variables to create clear visual associations between related data points.

## Elevation & Depth
Depth is communicated through **ambient shadows** and **tonal layering**. This system avoids heavy borders in favor of soft, diffused shadows that suggest a physical stack of papers or "engineering sheets."

- **Level 0 (Background)**: `#F7F8FA` — The base layer.
- **Level 1 (Cards)**: White surface with a `0px 4px 12px rgba(15, 34, 56, 0.04)` shadow. Used for standard dashboard widgets and list items.
- **Level 2 (Auth Cards/Modals)**: White surface with a `0px 12px 32px rgba(15, 34, 56, 0.08)` shadow. This provides the highest focus and visual prominence.
- **Interactions**: On hover, interactive cards may lift slightly (increasing shadow spread) to provide tactile feedback.

## Shapes
A "Rounded" strategy (0.5rem base) is applied to balance engineering precision with modern approachability.

- **Inputs & Buttons**: Use the base 8px (0.5rem) radius.
- **Small Components**: Tags and badges use a 4px (0.25rem) radius to feel more precise.
- **Large Components**: Auth cards and main containers use a 16px (1rem) radius to soften the high-contrast layout.

## Components

### Buttons
- **Primary**: Deep Blue background, white text. High-contrast and authoritative.
- **Secondary**: Gold background, Primary Blue text. Reserved for "Premium" or "Featured" actions.
- **States**: Subtle opacity shifts (90%) on hover; 2px inset stroke on focus using the Primary Blue.

### Input Fields
- **Default**: 1px border (#E2E8F0), white background.
- **Focus**: 1px border (#0F2238) with a soft blue outer glow (4px).
- **Error**: 1px border (#EF4444) with red helper text.
- **Password Strength**: A segmented bar below the input that transitions from Error Red to Success Green as requirements are met.

### Authentication Cards
- High-fidelity containers with Level 2 elevation.
- Centered layout with a clear hierarchy: Title (Headline-md), Subtitle (Body-sm), followed by stacked form fields and a full-width Primary button.

### Selection Cards (Account Types)
- Large interactive surfaces used for choosing "Engineer" vs "Client".
- **Active State**: 2px border in Gold (#C8A24A) with a subtle Gold tint (5% opacity) background fill and a checkmark icon in the top right.

### File Upload Areas
- Dashed borders (#E2E8F0) with a light gray background.
- Include a "Cloud Upload" linear icon and a Primary Blue "Browse" link.
- Drag-and-drop state: Border changes to Gold with a light gold background.

### Lists & Chips
- **Lists**: Clean rows with 1px bottom borders and ample vertical padding (16px).
- **Chips**: Small, 4px rounded labels with low-saturation backgrounds derived from the status colors (e.g., light green background for Success text).