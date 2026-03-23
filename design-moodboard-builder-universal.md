# Design Moodboard Builder - Universal Workflow

**Version**: 1.0  
**Format**: Universal (Compatible with Manus, Codex, Claude Code, and other AI platforms)  
**Last Updated**: 2026-03-04

---

## 📋 Quick Reference

| Aspect | Details |
|--------|---------|
| **Purpose** | Create interactive design moodboards for any visual trend, aesthetic, or design theme |
| **Duration** | 2-4 hours depending on complexity |
| **Complexity** | High (8 phases, multiple tools/platforms) |
| **Output** | Interactive web presentation + design documentation |
| **Best For** | Design trends, brand aesthetics, style systems, design movements |

---

## 🎯 When to Use This Workflow

Use this workflow when you need to:

- **Document design trends** (e.g., 2026 design trends, minimalism, maximalism)
- **Build brand aesthetic guides** (e.g., luxury, tech-forward, sustainable)
- **Create visual style systems** for design teams
- **Showcase design movements** or historical aesthetics
- **Develop design inspiration collections** for specific audiences

---

## 🔄 The 8-Phase Moodboard Creation Process

```
Phase 1: Research & Planning
    ↓
Phase 2: Visual Asset Collection
    ↓
Phase 3: Visual Generation
    ↓
Phase 4: Design System Definition
    ↓
Phase 5: Web Development
    ↓
Phase 6: Media Optimization
    ↓
Phase 7: Quality Assurance
    ↓
Phase 8: Delivery
```

---

## 📍 Phase 1: Research & Planning

### Objective
Understand the design theme deeply and establish the creative direction before any visual work begins.

### Key Questions to Answer

- **What is the core design concept?**  
  Example: "2026 design trends," "sustainable luxury," "cyberpunk aesthetics"

- **Who is the audience?**  
  Example: Designers, luxury brands, general public, tech enthusiasts

- **What are the 3-5 key pillars or themes?**  
  Example: Minimalism, texture, color boldness, innovation, sustainability

- **What color story exists?**  
  Example: Official colors, palettes, emotional associations

- **What keywords define this aesthetic?**  
  Example: 5-10 core terms that encapsulate the theme

### Execution Steps

**Step 1.1: Research the Design Theme**

Use web search or AI knowledge to research:
- Official trend reports (e.g., Pantone Color of the Year)
- Industry publications and design blogs
- Historical context and influences
- Current cultural movements

**Step 1.2: Identify Design Pillars**

Create 3-5 major themes or movements within your design concept:

```
Example: 2026 Design Trends
├── Cloud Dancer (Minimalism)
├── Imperfect by Design (Authenticity)
├── Digital Immersion (3D/Tech)
└── Bold Statements (Maximalism)
```

**Step 1.3: Define Color Palette**

Research and document official colors:

```
Example:
- Primary: Cloud Dancer #F5F5F5 (oklch(0.97 0.001 0))
- Accent 1: Plum #6B4C9A (oklch(0.55 0.25 310))
- Accent 2: Jade #4A9B7F (oklch(0.55 0.15 150))
- Accent 3: Chartreuse #BFFF00 (oklch(0.85 0.20 85))
- Accent 4: Persimmon #EC6E2F (oklch(0.60 0.20 30))
```

**Step 1.4: Compile Keywords**

List 8-12 keywords that define the aesthetic:

```
Example: Imperfection, Sensory, Sculptural, Immersive, Maximalist, Resonance, Balance, Authenticity, Texture, Innovation, Sustainability, Craft
```

### Deliverable

**Research Summary Document** containing:
- Core design philosophy statement (2-3 sentences)
- 3-5 design pillars with descriptions
- Color palette with hex and OKLCH values
- 8-12 design keywords with brief definitions
- Visual style characteristics (materials, textures, forms)

### Example Output

```markdown
# 2026 Design Trends Research Summary

## Core Philosophy
Balance & Resonance: Where minimalist serenity meets bold expression, 
where imperfection becomes intentional, and where technology embraces artistry.

## Design Pillars
1. Cloud Dancer - Pure white, calming influence, minimalist serenity
2. Imperfect by Design - Handcrafted, visible flaws, wabi-sabi principles
3. Digital Immersion - 3D shapes, glassmorphism, cinematic storytelling
4. Bold Statements - Maximalism, saturated colors, experimental typography

## Color Palette
- Cloud Dancer: #F5F5F5 (oklch(0.97 0.001 0))
- Plum: #6B4C9A (oklch(0.55 0.25 310))
- Jade: #4A9B7F (oklch(0.55 0.15 150))
- Chartreuse: #BFFF00 (oklch(0.85 0.20 85))
- Persimmon: #EC6E2F (oklch(0.60 0.20 30))

## Keywords
Imperfection, Sensory, Sculptural, Immersive, Maximalist, Resonance
```

---

## 🖼️ Phase 2: Visual Asset Collection

### Objective
Gather high-quality reference images that represent the design theme and support visual generation in Phase 3.

### Execution Steps

**Step 2.1: Plan Search Strategy**

Create 4 search queries targeting different aspects:

```
Query 1: Theme-specific aesthetics
Example: "Pantone 11-4201 Cloud Dancer aesthetic white design minimalism"

Query 2: Color and material references
Example: "2026 interior design trends bold colors sculptural furniture"

Query 3: Texture and sensory elements
Example: "wabi-sabi raw clay texture handmade ceramics aesthetic"

Query 4: Supplementary inspiration
Example: "iridescent 3D abstract shapes glassmorphism design"
```

**Step 2.2: Execute Searches**

Use image search tools (Google Images, Unsplash, Pinterest, etc.) to collect:
- Target: 16-32 images across all searches
- Quality: High resolution (minimum 500x500px)
- Relevance: Each image should clearly relate to your theme

**Step 2.3: Organize Assets**

Create a project directory structure:

```
/project_name/
├── assets/
│   ├── reference_images/
│   │   ├── aesthetic_1/
│   │   ├── aesthetic_2/
│   │   └── ...
│   └── manifest.md (document sources and relevance)
├── research/
├── design_system/
└── web/
```

**Step 2.4: Document Sources**

Create a manifest file documenting:
- Image filename
- Source URL
- Relevance to theme
- Associated pillar/aesthetic

### Deliverable

**Image Collection** (16-32 high-quality reference images) + **Source Manifest**

---

## 🎨 Phase 3: Visual Generation

### Objective
Create 3-5 original design concept images that visualize the major pillars identified in Phase 1.

### Prompt Structure

Each prompt should follow this template:

```
{Pillar Name}: {Detailed scene description}. 
Key elements: {specific visual elements}. 
Color palette: {specific colors from Phase 1}. 
Style: {artistic/photographic style}. 
Mood: {emotional intent}.
```

### Prompt Guidelines

- **Be specific about colors**: Use names and hex values from Phase 1
- **Describe materials and textures**: Explicitly mention materials (clay, glass, metal, etc.)
- **Include compositional guidance**: "floating," "layered," "organic forms," "geometric precision"
- **Specify artistic style**: "architectural photography," "abstract 3D," "poster design," "watercolor"
- **Aim for 2-3 sentences**: Detailed but concise

### Prompt Examples

**Example 1: Cloud Dancer Interior**

```
Cloud Dancer Interior: A serene and sculptural interior design for 2026. 
Key elements: The entire room is bathed in Pantone 11-4201 Cloud Dancer (soft, lofty white). 
Minimalist furniture with organic, flowing curves. Soft natural light through large windows. 
Color palette: Whites, soft grays, muted earth tones. 
Style: High-end architectural photography with dramatic lighting. 
Mood: Peaceful, meditative, timeless.
```

**Example 2: Imperfect Textures**

```
Imperfect by Design: Celebrating the beauty of handcrafted imperfection. 
Key elements: Raw, hand-thrown clay pottery with visible finger marks and uneven glazes. 
Layered with organic, coarse-weave linen textiles in earthy tones like Matte Coffee Bean. 
Color palette: Earth tones, matte finishes, natural patina. 
Style: Close-up product photography with wabi-sabi aesthetic. 
Mood: Genuine, grounded, warm.
```

**Example 3: Digital Immersion**

```
Digital Immersion: Immersive 3D environment blending technology with artistry. 
Key elements: Abstract 3D iridescent glass shapes floating in minimalist space. 
Soft prismatic light reflections. Glassmorphism effects, blurry gradients in background. 
Color palette: Cool blues, purples, neon accents, metallic highlights. 
Style: 3D rendering with photorealistic materials and cinematic lighting. 
Mood: Immersive, technological, wonder-filled.
```

**Example 4: Bold Maximalism**

```
Bold Statements: An energetic, unapologetic visual statement. 
Key elements: Vibrant composition featuring Plum, Jade, Chartreuse, and Persimmon. 
Bold geometric shapes overlapping with organic forms. Experimental and loud typography. 
Color palette: Saturated jewel tones, neon accents, high contrast. 
Style: Modern poster design with graphic illustration. 
Mood: Confident, playful, energetic.
```

### Execution Steps

**Step 3.1: Generate Images**

Use an AI image generation tool (DALL-E, Midjourney, Stable Diffusion, etc.) to create:
- 1 image per design pillar
- Minimum 1024x1024px resolution
- High quality and coherence with prompt

**Step 3.2: Review and Iterate**

For each generated image:
- Check color accuracy against Phase 1 palette
- Verify alignment with design pillar concept
- If unsatisfactory, refine prompt and regenerate
- Save final version

### Deliverable

**4-5 High-Quality Design Concept Images** (1024x1024px minimum)

---

## 🎨 Phase 4: Design System Definition

### Objective
Establish the visual language (colors, typography, spacing) that will guide the web presentation.

### 4.1 Color System

#### OKLCH Color Format

OKLCH is a modern, perceptually uniform color format:

```
oklch(L C H)
- L (Lightness): 0-1 (0 = black, 1 = white)
- C (Chroma): 0-0.4 (saturation/intensity)
- H (Hue): 0-360 (color angle)
```

#### Define Color Variables

```css
:root {
  /* Primary Colors */
  --primary: oklch(0.97 0.001 0);           /* Main theme color */
  --secondary: oklch(0.55 0.25 310);        /* Accent 1 */
  --accent: oklch(0.55 0.15 150);           /* Accent 2 */
  
  /* Chart/Palette Colors */
  --chart-1: oklch(0.55 0.25 310);          /* Color 1 */
  --chart-2: oklch(0.55 0.15 150);          /* Color 2 */
  --chart-3: oklch(0.85 0.20 85);           /* Color 3 */
  --chart-4: oklch(0.60 0.20 30);           /* Color 4 */
  --chart-5: oklch(0.40 0.08 30);           /* Color 5 */
}
```

### 4.2 Typography System

#### Font Pairing Strategy

- **Display Font** (titles, headings): Distinctive font reflecting design theme
  - Examples: Playfair Display (elegant), Bebas Neue (bold), Fredoka (friendly)

- **Body Font** (text, descriptions): Readable, complementary font
  - Examples: Poppins (modern), Lora (classic), Inter (neutral)

#### Implementation

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet" />
```

```css
body {
  font-family: 'Poppins', sans-serif;
  font-size: 16px;
  line-height: 1.6;
}

h1, h2, h3, h4, h5, h6 {
  font-family: 'Playfair Display', serif;
  font-weight: 700;
  line-height: 1.2;
}
```

### 4.3 Spacing & Radius

```css
:root {
  --radius: 0.75rem;              /* Rounded corners */
  --spacing-xs: 0.5rem;
  --spacing-sm: 1rem;
  --spacing-md: 1.5rem;
  --spacing-lg: 2rem;
  --spacing-xl: 3rem;
}
```

### Deliverable

**Design System Document** containing:
- Color definitions (hex + OKLCH)
- Typography choices (fonts, weights, sizes)
- Spacing and radius rules
- CSS variables implementation

---

## 💻 Phase 5: Web Development

### Objective
Build an interactive, responsive web presentation that showcases the moodboard.

### 5.1 Page Structure

**Recommended Layout:**

```
Home Page
├── Fixed Navigation Bar
│   ├── Logo/Title
│   └── Quick navigation links (#trends, #colors, #keywords)
├── Hero Section
│   ├── Main title (with gradient or multi-color effect)
│   ├── Subtitle/description
│   └── Call-to-action buttons
├── Design Pillars Section
│   ├── Section title and description
│   └── 3-5 Pillar cards (image + title + description + keywords)
├── Color Palette Section
│   ├── Section title
│   └── Color swatches (with hex/oklch values)
├── Keywords Section
│   ├── Section title
│   └── Keyword cards (term + definition)
└── Footer
    ├── Copyright/attribution
    └── Links
```

### 5.2 Key Interactive Elements

**Scroll Animations**

Implement fade-in and slide-up animations as elements enter viewport:

```javascript
// Pseudo-code for IntersectionObserver
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('[data-observe]').forEach((el) => observer.observe(el));
```

**Hover Effects**

Subtle elevation and shadow changes:

```css
.card {
  transition: all 0.3s ease;
}

.card:hover {
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.12);
  transform: translateY(-4px);
}
```

**Color Swatches**

Interactive display with copyable values:

```html
<div class="color-swatch" style="background-color: #6B4C9A;">
  <p class="hex-value">#6B4C9A</p>
  <p class="oklch-value">oklch(0.55 0.25 310)</p>
</div>
```

### 5.3 Responsive Design

Use responsive breakpoints for mobile-first design:

```css
/* Mobile first */
.container { padding: 1rem; }

/* Tablet and up */
@media (min-width: 768px) {
  .container { padding: 1.5rem; }
  .grid { grid-template-columns: repeat(2, 1fr); }
}

/* Desktop and up */
@media (min-width: 1024px) {
  .container { padding: 2rem; max-width: 1280px; }
  .grid { grid-template-columns: repeat(3, 1fr); }
}
```

### 5.4 Technology Stack Recommendations

**Option 1: React + Tailwind CSS (Recommended)**
- Framework: React 19+
- Styling: Tailwind CSS 4
- Build tool: Vite
- Deployment: Vercel, Netlify, or custom hosting

**Option 2: HTML + CSS + JavaScript**
- Pure HTML5
- CSS3 with CSS Grid/Flexbox
- Vanilla JavaScript
- Deployment: Any static hosting

**Option 3: Vue.js + Tailwind CSS**
- Framework: Vue 3
- Styling: Tailwind CSS 4
- Build tool: Vite
- Deployment: Vercel, Netlify, or custom hosting

### Deliverable

**Interactive Web Presentation** with:
- Responsive design (mobile, tablet, desktop)
- Smooth animations and interactions
- All design system elements applied
- Accessible navigation and semantics

---

## 📦 Phase 6: Media Optimization

### Objective
Ensure all media files are optimized for deployment without causing timeouts.

### 6.1 File Size Management

**Threshold**: Keep individual files under 1MB

### 6.2 Optimization Steps

**Step 6.1: Identify Large Files**

```bash
# Find files larger than 1MB
find ./project -type f -size +1M
```

**Step 6.2: Compress Images**

Use image compression tools:
- **Online**: TinyPNG, ImageOptim, Squoosh
- **CLI**: ImageMagick, FFmpeg
- **Target**: Reduce to <500KB per image

**Step 6.3: Upload to CDN**

Use a CDN service (AWS S3, Cloudflare, Vercel Edge, etc.):

```bash
# Example with AWS S3
aws s3 cp image.png s3://bucket-name/images/image.png --public-read
```

**Step 6.4: Replace Local Paths**

Update code to use CDN URLs:

```javascript
// Before
const imageUrl = '/assets/image.png';

// After
const imageUrl = 'https://cdn.example.com/images/image.png';
```

**Step 6.5: Delete Local Files**

Remove large files from project directory after CDN upload.

### 6.3 CDN Benefits

- ✓ Eliminates deployment timeout risk
- ✓ Provides global acceleration
- ✓ Reduces project package size
- ✓ Enables version management
- ✓ Improves load times

### Deliverable

**Optimized Project** with:
- All images < 1MB locally
- Large assets on CDN
- Updated code with CDN URLs
- Reduced deployment package size

---

## ✅ Phase 7: Quality Assurance

### Objective
Validate functionality, performance, and visual consistency.

### 7.1 Functional Testing

**Navigation & Links**
- [ ] All navigation links work correctly
- [ ] Anchor links (#trends, #colors, etc.) scroll to correct sections
- [ ] External links open in new tabs

**Content Display**
- [ ] All images load properly
- [ ] Text renders correctly
- [ ] Color swatches display accurate colors
- [ ] Keyword cards are properly formatted

### 7.2 Visual Testing

**Design Consistency**
- [ ] Colors match design system
- [ ] Typography hierarchy is clear
- [ ] Spacing is consistent
- [ ] Rounded corners are uniform

**Responsive Design**
- [ ] Mobile view (320px): All elements visible, no horizontal scroll
- [ ] Tablet view (768px): Layout adapts correctly
- [ ] Desktop view (1024px+): Full layout displays properly

### 7.3 Performance Testing

**Load Time**
- [ ] Page loads in < 3 seconds
- [ ] Images load progressively
- [ ] No console errors

**Animations**
- [ ] Scroll animations are smooth (60fps)
- [ ] Hover effects respond immediately
- [ ] No jank or stuttering

### 7.4 Browser Compatibility

Test on:
- [ ] Chrome/Edge (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Mobile browsers (iOS Safari, Chrome Mobile)

### 7.5 Accessibility

- [ ] Color contrast meets WCAG AA standards
- [ ] Text is readable (minimum 16px)
- [ ] Keyboard navigation works
- [ ] Images have alt text
- [ ] Semantic HTML is used

### Deliverable

**QA Report** documenting:
- All tests passed
- Any issues found and resolved
- Browser compatibility confirmed
- Performance metrics
- Accessibility compliance

---

## 🎁 Phase 8: Delivery

### Objective
Package and present the completed moodboard.

### 8.1 Final Deliverables

**Primary Deliverables:**

1. **Live Moodboard Website**
   - URL to deployed website
   - Access instructions (if password-protected)

2. **Design Documentation**
   - Research summary
   - Design system specification
   - Color palette reference
   - Typography guide
   - Component library (if applicable)

3. **Source Files**
   - Project repository (GitHub, GitLab, etc.)
   - Design files (Figma, Adobe XD, etc.)
   - Image assets (organized by category)

4. **Implementation Guide**
   - How to customize colors
   - How to add new pillars
   - How to modify typography
   - Deployment instructions

### 8.2 Presentation Package

Create a summary document including:

```markdown
# {Theme} Design Moodboard - Final Delivery

## Project Overview
- Theme: {Design theme}
- Audience: {Target audience}
- Pillars: {List of 3-5 pillars}
- Color Palette: {List of colors}

## Design System
- Primary Font: {Font name}
- Body Font: {Font name}
- Primary Color: {Color with hex and OKLCH}
- Accent Colors: {List of accent colors}

## Website Features
- Interactive design pillar cards
- Color palette showcase
- Keyword definitions
- Responsive design
- Smooth animations

## Key Statistics
- Number of images: {X}
- Number of colors: {Y}
- Number of keywords: {Z}
- Page load time: {X}ms
- Mobile-friendly: Yes/No

## Next Steps
1. {Suggestion 1}
2. {Suggestion 2}
3. {Suggestion 3}

## Resources
- Live website: {URL}
- GitHub repository: {URL}
- Design files: {URL}
- Documentation: {URL}
```

### 8.3 Suggested Next Steps

Provide 2-3 actionable suggestions for enhancement:

**Example suggestions:**
- Add case studies showcasing brands using this aesthetic
- Create an interactive color palette tool
- Develop downloadable design guidelines PDF
- Build a community gallery for user submissions
- Add multi-language support
- Create video tutorials explaining each pillar

### Deliverable

**Complete Delivery Package** including:
- Live website
- Design documentation
- Source files
- Implementation guide
- Presentation summary
- Next steps recommendations

---

## 🔧 Parameterization Guide

To adapt this workflow for different design themes, customize these parameters:

| Parameter | Example 1 | Example 2 | Example 3 |
|-----------|-----------|-----------|-----------|
| **Theme** | 2026 Design Trends | Sustainable Luxury | Cyberpunk Aesthetics |
| **Audience** | Designers | Luxury brands | Tech enthusiasts |
| **Pillars** | 4 design movements | 3 sustainability aspects | 4 cyberpunk elements |
| **Color Palette** | Cloud Dancer + Plum | Earth tones + Gold | Neon + Black |
| **Tone** | Balanced, professional | Elegant, sophisticated | Bold, futuristic |
| **Typography** | Playfair + Poppins | Bodoni + Lora | Space Mono + Roboto |
| **Imagery Style** | Modern photography | Luxury lifestyle | Sci-fi digital art |

---

## ⚠️ Common Pitfalls & Solutions

| Problem | Cause | Solution |
|---------|-------|----------|
| Deployment timeout | Large local files (>1MB) | Use CDN upload workflow (Phase 6) |
| Invisible text | Theme/color mismatch | Ensure CSS variables match theme |
| Slow animations | Frequent DOM repaints | Use CSS transitions + transform/opacity |
| Poor mobile experience | Missing responsive breakpoints | Test on mobile, use media queries |
| Inconsistent design | No design system | Define colors, fonts, spacing upfront |
| Image quality issues | Low resolution source images | Use minimum 1024x1024px for generated images |
| Color inaccuracy | Wrong color format | Use OKLCH for consistency |
| Typography issues | Too many fonts | Stick to 2 fonts maximum |

---

## 📚 Reference Materials

### Color Systems

**Pre-built OKLCH Palettes:**

```css
/* Minimalism */
--primary: oklch(0.97 0.001 0);
--accent: oklch(0.55 0.15 150);

/* Maximalism */
--primary: oklch(0.98 0.001 0);
--accent-1: oklch(0.55 0.25 310);
--accent-2: oklch(0.85 0.20 85);

/* Luxury */
--primary: oklch(0.98 0.001 0);
--accent: oklch(0.70 0.15 60);

/* Tech-Forward */
--primary: oklch(0.98 0.001 0);
--accent: oklch(0.50 0.15 250);
```

### Typography Pairings

**Proven Combinations:**

| Display Font | Body Font | Aesthetic | Use Case |
|--------------|-----------|-----------|----------|
| Playfair Display | Poppins | Elegant, modern | Luxury, contemporary |
| Bebas Neue | Inter | Bold, confident | Posters, headlines |
| Bodoni Moda | Lora | Sophisticated | Editorial, luxury |
| Fredoka | Nunito | Friendly, playful | Youth, playful brands |
| Space Mono | Roboto | Technical, modern | Tech, data-heavy |

### Prompt Templates

**Minimalism Template:**
```
{Theme}: A serene and minimalist aesthetic. 
Key elements: clean lines, negative space, single focal point, soft natural light. 
Color palette: whites, soft grays, muted earth tones. 
Style: architectural photography, high key lighting. 
Mood: peaceful, meditative, timeless.
```

**Maximalism Template:**
```
{Theme}: An energetic, unapologetic visual statement. 
Key elements: saturated colors, layered patterns, experimental typography, geometric and organic forms. 
Color palette: vibrant jewel tones, neon accents, high contrast. 
Style: modern poster design, graphic illustration. 
Mood: confident, playful, energetic.
```

---

## 🎯 Success Criteria

A successful moodboard should:

- ✅ Clearly communicate the design theme
- ✅ Showcase 3-5 distinct design pillars
- ✅ Display a cohesive color palette
- ✅ Use consistent typography
- ✅ Feature high-quality visuals
- ✅ Be responsive and performant
- ✅ Include interactive elements
- ✅ Be accessible and usable
- ✅ Load quickly (< 3 seconds)
- ✅ Work across all devices and browsers

---

## 📞 Support & Customization

This workflow is designed to be:

- **Flexible**: Adapt any phase to your specific needs
- **Scalable**: Works for simple or complex projects
- **Reusable**: Apply to any design theme
- **Collaborative**: Easy to share and iterate with others
- **Platform-agnostic**: Works with any web development tools

For customization or questions, refer to the specific phase documentation or adapt the workflow to your tools and preferences.

---

## 📝 Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-03-04 | Initial release - 8-phase workflow, universal format |

---

**Last Updated**: 2026-03-04  
**Format**: Universal (Compatible with Manus, Codex, Claude Code, and other AI platforms)  
**License**: MIT

