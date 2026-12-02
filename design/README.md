# Handoff: Be Bodywise "Journey" tab (post-purchase product companion)

## Overview
A new **Journey** tab inside the existing Be Bodywise mobile app (sits between Shop and Doctors in the bottom nav). It supports customers after purchase:
1. Activate a product (scan QR/barcode or search).
2. Answer a product-specific onboarding questionnaire that captures a measurable baseline and starting photos.
3. Follow a daily routine derived from the product's usage instructions.
4. Read the product guide (how to use, what to expect, good to know).
5. Complete weekly, product-specific check-ins with numeric data, observations, side effects, life factors and photo proof.
6. Get rule-based guidance (continue, fix consistency, still early, talk to a doctor).
7. View realistic progress: metric line chart against a typical range, photo comparison, usage consistency.
8. Talk to an expert via a bottom sheet (call or free message) with check-in data pre-shared.

## About the design files
`Journey.dc.html` is a **design reference built in HTML**: a working prototype of the exact look and behavior. Do not ship the HTML. Recreate it in the target codebase (React Native, Flutter, native, or web), using that codebase's patterns. Open `Journey.dc.html` in a browser (keep `support.js` and `assets/` beside it) to see and click through the real thing. **The prototype is the source of truth**: when this README and the prototype disagree, the prototype wins.

## Fidelity
**High fidelity.** Recreate it pixel for pixel: colors, type, spacing, radii, copy and flow are final. Copy is final and must be used verbatim (full sentences, no em or en dashes anywhere, "to" is used for ranges, e.g. "Weeks 1 to 4").

## Hard rules
- No pill shapes. Max radius on chips/badges is 6px; option rows 12px; cards 14 to 22px. The only fully round elements are radio indicators (single-select) and chart dots.
- No em dashes or en dashes in any copy.
- Icons: Lucide (stroke 2, round caps/joins). Bottom-nav For You, Shop, Doctors use the **original app icons** in `assets/nav-*.png` (in production use the app's real icon assets).
- Fonts: **Satoshi** (UI; Fontshare, weights 400/500/700/900), **Source Serif 4** (600 for display headlines, italic 500 for small badges/labels, mirroring the app's serif italic tags like "#1 seller").
- Layout container: mobile, max-width 430px, centered, white; desktop background `#EEF0F3` with soft shadow `0 0 40px rgba(0,0,0,.06)`. Bottom padding 84px for the nav.

## Design tokens
Colors
- Primary blue `#00589B` (buttons, active tab, links, chart line); pressed/hover `#00467C`
- Disabled primary `#A9BED3`
- Ink `#1C1C1C`; secondary text `#6B6B6B`; tertiary `#8A8A8A`; body on cream `#4A4A4A` / `#3A3A3A`
- Light blue surface `#EAF2F9`; selected option bg `#F2F7FC`
- Cream card `#F3F2EB` (matches app's community card)
- Warm alert card `#FBEFE6`; advice blue card `#E6EFF8`; headline navy `#14325A`; body on advice `#3E4A58`
- Lavender badge `#E9E3FB`
- Borders `#E6E9EE` (cards), `#E3E7EC` (option rows), `#E1E5EA` (input), `#F0F0F0`/`#F2F2F2` (dividers), unselected ring `#C4CBD4`
- Chart: line `#00589B`, expected dashed `#9FBCD9`, band `#EAF2F9`, gridlines `#F0F2F5`/`#E3E7EC`
- Success `#1E7B4F`; online `#1E8A5B`; warning/low-usage bar `#E8B04A`; negative delta `#B5651D`
- Hero gradient `linear-gradient(180deg,#6A8CB8 0%,#C9D7EA 62%,#EEF3F9 100%)` (echoes app's winter banner)
- Guide hero `linear-gradient(180deg,#DCE5F0,#EEF3F8)`; scanner bg `#0E1622`
- Photo placeholder: `repeating-linear-gradient(135deg,#F4F7FA 0 10px,#EBF0F5 10px 20px)`, dashed border `#B9C8D8`

Type scale (Satoshi unless noted)
- Page title 26/700, letter-spacing -0.3px
- Sub-screen title 19/700
- Question title 23/700, line-height 1.28
- Section heading 21/700 (home), 18 to 19/700 (guide/progress)
- Card title 15 to 17/700; body 15/400, line-height 1.45 to 1.55; small 13; micro 12/11
- Eyebrow 13/700, letter-spacing .5px, primary blue, uppercase
- Stepper number 44/900, letter-spacing -1px
- Stat number 24/900
- Primary button 17 to 18/700
- Display serif: Source Serif 4 600, 25 to 30px, line-height ~1.2, `text-wrap: balance`
- Badge serif: Source Serif 4 italic 500, 14 to 15px

Radius: 4, 6, 8, 10, 12, 14, 16, 18, 20, 22 (sheet top corners 22).
Spacing: screen padding 16px horizontal; section gaps 18 to 24px; card padding 14 to 22px; list gap 10 to 12px.
Buttons: primary 54px high (50 to 52 in cards), radius 12 (10 in cards), full width. Secondary outlined 1.5px `#00589B`. Tertiary text button blue 16/700.

## Global chrome
- **Main header** (intro, home): sticky, white, padding 18/20/12, "My Journey" left, Lucide circle-user + shopping-cart right (24px, gap 20).
- **Sub header** (all other screens): sticky, chevron-left 24px in 36px hit area, title 19/700, right meta 14/500 grey (e.g. "3 of 8"), bottom border `#F0F0F0`. Questionnaire adds a 4px progress bar (`#EEF1F4` track, `#00589B` fill, width transition .3s).
- **Bottom nav**: fixed, 5 equal columns, border-top `#ECECEC`, padding 8/0/14, label 12px. Order: For You, Shop, **Journey (active)**, Doctors, Urea Lotion. Active = 26px blue rounded square (radius 7) with white trending-up icon, label blue 700. Inactive grey `#7A7A7A`.

## Screens
1. **Intro** (first visit). Hero card (radius 22, min-height 240, content centered both axes): eyebrow serif "YOUR PRODUCT COMPANION" 15px letter-spacing 1.5 `#14243A`; headline serif 30/600 white "Real results take time, and we will be with you the whole way." Then three numbered rows (36px `#EAF2F9` squares radius 10): "Activate your product. Scan your pack and tell us about your concern." / "Know what to expect. You get clear steps and an honest timeline for results." / "Check in every week. Track real numbers and photos, and get advice on what to do next." CTA "Activate my product"; caption "It takes about two minutes to set up."
2. **Find your product.** Blue scan card (radius 16): scan-barcode icon in translucent square, "Scan QR code or barcode", "You will find it on the back of your pack." Divider "or search for it". Search input 52px, radius 12, placeholder "Type a product name, like Hair Serum"; live filters name + concern. List header "From your recent orders" / "Search results"; rows with 64px image, concern (blue 13), name (15/700), delivery date. Empty state cream box copy in prototype.
3. **Scanner** (full-screen overlay, dark). Close X, "Scan your pack", 260px viewfinder with 4 white corner brackets and an animated scan line (`#6FB2EE` with glow, 2.2s ease-in-out infinite top 8% → 88% → 8%). Instruction copy. After detection (prototype: 2.4s) a white bottom sheet: "We found your product" (green check), product row incl. batch/expiry, CTA "Yes, this is my product". Fallback link "Type the product name instead". In production use the real camera + barcode/QR decoding and map code → SKU.
4. **Questionnaire** (shared engine for onboarding and check-in). One question per screen: eyebrow section, title, sub. Types:
   - `single`: option rows, round radio.
   - `multi`: option rows, square (radius 6) checkbox. Options starting with "None", "Nothing", "I have not noticed" are exclusive.
   - `num`: stepper card (52px `#EAF2F9` minus/plus, big number, unit) + cream tip box with info icon.
   - `photo`: 2-column 3:4 slots, opens device camera (`accept=image/*`, `capture=environment`), shows preview in-slot; privacy note with lock icon. Skippable: button reads "Skip photos for now" until a photo is added.
   Continue disabled (`#A9BED3`) until answered. Last button: "Start my journey" (onboarding) / "See my guidance" (check-in). Back steps to previous question.
5. **Journey home.** Product card (image 84, lavender serif badge "Week 4 of 12", name, concern, 8px progress bar, "Day 26" / "Full results usually show by day 84"). Check-in card (cream) or, after check-in, "YOUR LATEST GUIDANCE" card (light blue) linking to guidance. "Today's routine" with "x of y done" and note "This is based on the usage instructions for your {product}." Checkable rows (square 26px, radius 8), time tag Day/Night. Two tiles: How to use, My progress. Expert row (opens sheet).
6. **Product guide.** Image hero, concern, name, grey tags (radius 6), numbered steps (blue square badges), "What to expect" vertical timeline (serif italic week labels), cream "Good to know".
7. **Guidance (result).** Colored advice card with serif badge, serif title 26, body. Two stat tiles (metric with % delta colored, usage "x of 7"). "What to do next" list. Primary CTA varies, text button "See my progress".
8. **Progress.** Serif headline + sentence generated from data. Line chart card (SVG 320x170: 3 gridlines, typical band polygon, dashed expected curve, user line 2.5px, white dots with blue stroke, y labels, x labels Start, W1..W4, legend). Photo comparison (Week 0 vs Week 4, placeholders until photos exist). Usage bars per week (blue if ≥6/7, amber otherwise) with sentence. Cream "A realistic view" note. "Share this report with a doctor" row (opens sheet).
9. **Expert sheet.** Scrim `rgba(10,20,35,.45)`, white sheet radius 22, grab handle. Doctor card with "Online" tag, name, specialty, experience. Blue note that check-ins, photos and product details are shared. "Talk now @ ₹30/min" (primary, phone icon) and "Send a free message" (outlined). States: connecting (pulsing photo, Cancel) → in call after 2.2s (End call); message sent (Done). Copy verbatim from prototype.

## Data model and logic
All product content lives in the `P` array in the prototype's logic class (4 products: Advanced Hair Growth Serum, Biotin Hair Gummies, 10% Urea Body Lotion, 20% Urea Foot Roll On). Each has: `steps`, `expect`, `note`, `routine`, `metric {label, unit, curve[5], head, good, flat, honest}`, `onboard[]`, `checkin[]`. Reuse verbatim; ideally move into a CMS keyed by SKU.

- Baseline = onboarding answer `m`. History weeks 0 to 3 are seeded in the prototype as `baseline × curve[w] × noise`; in production use real check-in records.
- Typical range band = `baseline × curve × [0.90, 1.12]`. Lower is better for all current metrics.
- Guidance rules (in order): any side effect other than "None…", or diabetes = Yes (foot roll-on) → talk to doctor; usage < 5 of 7 → consistency/reminder; metric ≤ baseline × curve[4] × 1.06 → on track; else still early. Copy for each in `advice()`.
- Progress copy templates fill `{a}` baseline, `{b}` latest, `{p}` % drop, `{w}` week; use `good` when on track and drop > 3%, else `flat`.
- State: screen stack, selected product, onboarding answers, check-in answers, photos (per slot), routine completion (per day), checked-in flag, scanner state, expert sheet state (0 closed, 1 pick, 2 connecting, 3 in call, 4 message sent), reminder flag.
- Persist answers, photos (upload to secure storage; private to user, shareable with doctor), routine ticks per day, and check-ins with timestamps. Check-ins unlock every 7 days.

## Not wired in the prototype (connect to existing app)
Header profile/cart icons, For You, Shop, Doctors, Urea Lotion tabs, real camera scanning, reminder time picker, real call/chat (route into existing Doctors > Chats).

## Assets
- `assets/serum.png`, `gummies.png`, `lotion.png`, `rollon.png`: product shots cropped from app screenshots. **Replace with the original high-res product images from the Be Bodywise asset library** (same framing: soft blue-grey studio background).
- `assets/doc.png`: doctor photo from the app's Doctors tab (use real doctor data).
- `assets/nav-foryou.png`, `nav-shop.png`, `nav-doctors.png`: original nav icons cropped from screenshots; use the app's real icon files.
- `assets/logo.png`, `c-*.png`, `hair-cat.png`, `foryou.png`: extra crops, not used in the final screen.
- `reference/`: screenshots of the existing app for visual matching.

## Files
- `Journey.dc.html`: the full prototype (template markup + logic class with all data, copy and rules). Open in a browser alongside `support.js`.
- `support.js`: runtime needed only to open the prototype.
