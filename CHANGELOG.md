# Change Log — Focus Study Timer

All notable updates and bug fixes to Focus (formerly Solstice Study) are documented here.

## v1.3.10 — 2026-12-26 (Bug Fix)
- **Fixed iPhone Touch Coordinate Offset:** Removed `position: fixed` from `html, body` on mobile (which shifted WebKit touch coordinates upward in iOS standalone PWA mode), mapped all canvas pointer events in `WorldEngine` and `Pet` directly through `canvas.getBoundingClientRect()`, sized both canvases from their live rendered bounding boxes with `ResizeObserver` + `visualViewport` + `pageshow` sync, and added touch-friendly prop hit padding so tapping the cat, lamp, mug, plant, or Study Pet lands on the exact spot you touch.
- **Fixed Study Pet Dock Alignment:** Mapped bottom-dock floor coordinates into `#pet-canvas` space and kept grounded pets synced to the dock top so the pet stands cleanly above the bottom dock instead of overlapping it.

## v1.3.9 — 2026-12-26 (Feature)
- **Redesigned Default App Icon (Warm Window):** Replaced the old icons with the new Twilight Sanctuary Portal / Warm Window artwork in crisp `512×512`, `192×192`, and `180×180` (`apple-touch-icon.png`) formats.
- **3-Icon Switcher:** Added a visual **App Icon** picker in **Configure → General** (plus a clickable icon badge in the Main Menu and top bar) so you can switch between **Warm Window**, **Celestial Dial**, and **Frosted Hourglass** anytime — updating the in-app icon, browser tab favicon, `apple-touch-icon`, and PWA manifest (`manifest.json`, `manifest-dial.json`, `manifest-hourglass.json`) with full offline service-worker support.

## v1.3.8 — 2026-12-26 (Bug Fix)
- **iOS Standalone Top Status-Bar Blur Fix:** Changed `apple-mobile-web-app-status-bar-style` from `black-translucent` to `default` so iOS 26/27 stops drawing a progressive blur overlay across the top control bar in Home-Screen PWA mode.
- **Crisper Mobile Top Bar & Safe-Area Strip:** Added a real DOM sky-matched safe-area backing strip (`.pwa-status-strip`, driven by `--sky-top` in `ThemeEngine`) in `display-mode: standalone`, disabled `will-change` raster blurring on the mobile top bar, strengthened its glass backing (`--glass-bg-strong`), and added extra vertical clearance below the status bar.

## v1.3.7 — 2026-12-26 (Bug Fix)
- **iOS Anti-Zoom Lock:** Updated `<meta name="viewport">` with `minimum-scale=1.0, maximum-scale=1.0, user-scalable=no`, enforced `font-size: 16px !important` on **all** text/number/password/search/url inputs, textareas, and selects on iOS/mobile, enabled `touch-action: manipulation` to kill double-tap zoom, and added gesture/multi-touch/Ctrl+wheel/zoom-hotkey guards.
- **Fixed Floating / Half-Height Background Canvas:** Locked `html, body` with `position: fixed; inset: 0` on mobile, switched `#world-canvas` and `#pet-canvas` to `inset: 0; width: 100%; height: 100%`, prevented transient keyboard height shrinkage from freezing the canvases, added `visualViewport.scale` checks so zoomed viewports aren't mistaken for an open keyboard, and snapped scroll back to `(0, 0)` after dismissing the keyboard.
- **Touch Tooltip Fix:** Hid hover-only `#world-tooltip` hints on touch devices and when opening panels so world labels never stay stuck over UI panels on iPhone.

## v1.3.6 — 2026-12-26 (PC Feature)
- **Native Windows PC Fullscreen Mode:** Added true borderless Win32 fullscreen support to `SolsticeStudy.exe` (`fullscreen_windows.go`), covering the entire active monitor including the taskbar and cleanly restoring the previous window bounds or maximized state on exit.
- **Fullscreen Button, Shortcuts & Configure Switches:** Added a Fullscreen toggle icon in the desktop top bar, `F11` / `Alt+Enter` / `Escape` keyboard shortcuts (with Web Fullscreen API fallback in desktop browsers), and **Fullscreen Mode** + **Start in Fullscreen (PC)** switches in **Configure → General**.

## v1.3.5 — 2026-12-26 (Bug Fix)
- **OpenRouter Model Sync & Strict Routing:** Auto-saved model dropdown & Custom Model ID live on input/change so switching models never silently sends an older saved model, passed `provider: { allow_fallbacks: false }` to prevent silent OpenRouter fallbacks, and displayed the exact served model ID on every AI reply bubble.
- **Mobile AI Drawer Polish:** Made `#ai-settings-drawer` scrollable with auto-close on send, disabled spellcheck/autocorrect on the Custom Model ID input, and shortened the input placeholder so it never clips on iPhone.

## v1.3.4 — 2026-12-26 (Bug Fix)
- **Mobile Bottom Dock Dynamic Alignment Fix:** Replaced hardcoded `grid-template-columns: repeat(6, 1fr)` on `.bottom-dock` with equal-width `flex: 1 1 0` tabs so disabling **Relics** or **AI Chat** automatically centers and evenly spaces the remaining buttons with zero trailing blank space.
- **iPhone Keyboard Support for Configure:** Added `.settings-panel` to `body.is-keyboard-open` sizing rules.

## v1.3.3 — 2026-12-26
- **Disable Achievements & Relics Switch:** Added a master toggle in **Configure → General** to completely hide the Achievements/Relics panel, dock icon, timer XP/streak badges, living scene relics, and achievement toast popups (re-enabling restores all saved progress intact).

## v1.3.2 — 2026-12-26 (PC Build)
- **Standalone PC `.exe` Rebuild:** Recompiled `SolsticeStudy.exe` with the latest Focus v1.3.x interface, Main Menu, Configure Menu, Traditional Chinese Dictionary, Disable AI Chat switch, and silky motion upgrades.
- **Live Local Web Sync + No-Cache Headers:** Updated `server.go` so `SolsticeStudy.exe` automatically serves the adjacent `web/` folder live when present (falling back to the embedded bundle when run standalone) and disables WebView2 caching (`no-store`).

## v1.3.1 — 2026-12-26 (Bug Fix)
- **Main Menu Stacking & Ghost Blur Fix:** Moved `#main-menu-overlay` directly under `<body>` (`z-index: 90`), removed nested `backdrop-filter` compositor blur glitches, and cleanly hid workspace panels while the Main Menu is open.
- **Crisp SVG Menu Icons:** Replaced broken/inconsistent Unicode emojis on all 8 Main Menu launch tiles with sharp inline SVG icons in rounded badges.
- **Menu Race Condition & Pet Bleed Fix:** Cleared pending close timers on rapid toggles, cleanly exited Zen Mode when opening the menu, disabled click ripples on the menu card, and blocked pet hover/grab interception while the menu is open.
- **Mobile & Header Polish:** Dimmed the Study Pet behind the mobile Main Menu card and shortened inline Dictionary language labels (`繁體中文`) to stay cleanly on one line.

## v1.3.0 — 2026-12-26
- **Main Menu Hub:** Added a serene frosted-glass Main Menu overlay on startup (and via the top-bar menu button) with a live clock, atmosphere preview strip, and quick tiles for every studio tool.
- **Configure Menu (`⚙`):** Added a unified settings center covering UI & Dictionary languages, AI Chat toggle, timer durations, audio/SFX preferences, frosted glass blur/grain sliders, smoothness presets, pet toggle, and layout reset.
- **Disable AI Chat Function:** Added a master switch in Configure (and Main Menu) to completely disable and hide the AI Chat panel, dock button, keyboard shortcut, and dictionary AI deep-dive buttons.
- **Simple Naming & Dictionary Rename:** Simplified app branding to **Focus** / **Timer**, and renamed **Lexicon** to **Dictionary**.
- **Traditional Chinese Default & Language Selector:** Set Dictionary explanations to **Traditional Chinese (`繁體中文` / `zh-TW`)** by default, with a live selector for Traditional Chinese, Simplified Chinese, Japanese, Korean, Spanish, French, German, or English-only.
- **Silky-Smooth Motion Overhaul:** Added smooth frame-by-frame RGB sky/atmosphere color interpolation in the Canvas world, `requestAnimationFrame`-batched specular glass lighting, eased velocity/turn/spring-grab physics for the Study Pet, and refined cubic-bezier spring curves across panels and controls.
- **Change Log:** Added in-app Change Log viewer inside Configure & Main Menu plus this `CHANGELOG.md`.

## v1.2.0 — 2026-12-25
- **iPhone & Mobile PWA:** Added PWA manifest, custom icons, offline service worker, collapsible mobile atmosphere drawer, and safe-area insets.
- **Windows PC Desktop App:** Packaged standalone single-file `SolsticeStudy.exe` using Go + WebView2.

## v1.1.0 — 2026-12-25
- **Web Audio Overhaul:** Added master `DynamicsCompressorNode`, reliable async `AudioContext.resume()`, balanced louder Lo-Fi beats & 6 ambient channels, and instant Ambience toggle.
- **Bilingual Dictionary:** Added automatic Chinese definitions in lookup cards, Vocab Vault, and 3D Flashcards.
- **8-Direction Resizable Widgets:** Added edge and corner resize handles with persisted dimensions and container-query timer scaling.
- **Physics Study Pet:** Added interactive Dog, Cat, Turtle, and Parrot with 2D gravity, petting, food tossing, weight gain (never thin), and species-accurate height fear.

## v1.0.0 — 2026-12-25
- Initial release with tactile frosted-glass UI, 4 seasonal Day/Dusk/Night living Canvas scenes, click-anywhere interactivity, Pomodoro/Deep/Custom/Flow timer, 22 achievements & 6 living relics, all-in-one Sound Deck, and environment-paired OpenRouter AI companion.
