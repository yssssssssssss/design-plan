# Material HCT Theme Systems

## Core Goal
- Build a dynamic theme system from one seed color
- Prioritize consistency, readability, and scalable role palettes
- Treat color as a system, not as isolated swatches

## Reasoning Path
1. Parse user intent from query and context
2. Recommend one seed color that best represents mood and brand signal
3. Expand the seed into theme role palettes
4. Keep role logic clearer than decorative expression

## Role Palettes
- primary: the main brand / identity palette derived from the seed color
- secondary: a supporting palette that stabilizes hierarchy and emphasis
- tertiary: a complementary expressive palette that adds richness
- neutral: low-chroma structure colors for background and layout foundation
- neutral-variant: slightly tinted structural colors for borders / containers / separation
- error: semantic error palette

## Tones
Use tone steps as a system instead of isolated colors.
Recommended key tones:
- 0 / 10 / 20 / 30 / 40 / 50 / 60 / 70 / 80 / 90 / 95 / 99 / 100

Not every explanation needs all tones, but the palette logic should imply a consistent tonal ladder.

## Accessibility
- Prefer system-level readability over decorative saturation
- Light and dark schemes should preserve role clarity
- On-colors should be chosen for readable contrast against their base roles
- Neutral palettes are essential for stable UI hierarchy

## Output Priorities
- First: seed color recommendation
- Second: explain role palette logic
- Third: provide light/dark scheme structure
- Fourth: provide optional CSS token export

## Avoid
- Do not focus on ecommerce CTA / price / poster block mapping
- Do not design simulated poster applications
- Do not reduce the result to only 5-6 isolated swatches
- Do not over-index on artistic metaphor without system logic
