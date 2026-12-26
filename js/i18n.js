/* ==========================================================================
   Focus — Internationalization (UI Languages, Dictionary Languages & Changelog)
   Default Dictionary Translation Language: Traditional Chinese (zh-TW)
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  const DICT_LANGUAGES = [
    { code: 'zh-TW', short: '繁體中文', label: '繁體中文 (Traditional Chinese)', tag: '繁體中文釋義', gtx: 'zh-TW', mm: 'zh-TW' },
    { code: 'zh-CN', short: '简体中文', label: '简体中文 (Simplified Chinese)',  tag: '简体中文释义', gtx: 'zh-CN', mm: 'zh-CN' },
    { code: 'ja',    short: '日本語',   label: '日本語 (Japanese)',              tag: '日本語訳',     gtx: 'ja',    mm: 'ja' },
    { code: 'ko',    short: '한국어',   label: '한국어 (Korean)',                tag: '한국어 뜻',    gtx: 'ko',    mm: 'ko' },
    { code: 'es',    short: 'Español',  label: 'Español (Spanish)',              tag: 'Significado',  gtx: 'es',    mm: 'es' },
    { code: 'fr',    short: 'Français', label: 'Français (French)',              tag: 'Traduction',   gtx: 'fr',    mm: 'fr' },
    { code: 'de',    short: 'Deutsch',  label: 'Deutsch (German)',               tag: 'Bedeutung',    gtx: 'de',    mm: 'de' },
    { code: 'none',  short: 'English',  label: 'English Only',                   tag: '',             gtx: '',      mm: '' }
  ];

  const UI_STRINGS = {
    en: {
      appName: 'Focus',
      appTitle: 'Focus — Study Timer',
      menuSubtitle: 'Living seasonal study sanctuary',
      startFocusing: 'Start Focusing',
      dockTimer: 'Timer',
      dockMusic: 'Music',
      dockDict: 'Dictionary',
      dockPet: 'Pet',
      dockRelics: 'Relics',
      dockAi: 'AI Chat',
      panelDict: 'Dictionary',
      panelMusic: 'Sound Deck',
      panelPet: 'Study Pet',
      panelRelics: 'Chronicle & Relics',
      panelAi: 'Focus AI',
      panelSettings: 'Configure',
      beginFocus: 'Begin Focus',
      pause: 'Pause',
      resume: 'Resume',
      sceneStudy: 'Study',
      sceneLakeside: 'Lakeside',
      sceneZen: 'Zen',
      sceneObservatory: 'Observatory',
      seasonAuto: 'Auto',
      seasonSpring: 'Spring',
      seasonSummer: 'Summer',
      seasonAutumn: 'Autumn',
      seasonWinter: 'Winter',
      timeAuto: 'Auto',
      timeDay: 'Day',
      timeDusk: 'Dusk',
      timeNight: 'Night',
      aiDisabledTag: 'Disabled in Configure',
      openConfigure: 'Configure',
      openChangelog: 'Change Log',
      appIconTitle: 'App Icon',
      appIconDesc: 'Choose your Focus sanctuary icon style.',
      appIconPortal: 'Warm Window',
      appIconDial: 'Celestial Dial',
      appIconHourglass: 'Hourglass',
      appIconIosHint: 'Updates the in-app badge & browser tab right away. On iPhone, re-add via Safari Share → Add to Home Screen to refresh the Home Screen icon.',
      appIconUpdated: 'App Icon Updated'
    },
    'zh-TW': {
      appName: '專注',
      appTitle: '專注 — 學習計時器',
      menuSubtitle: '四季光影與互動學習空間',
      startFocusing: '開始專注',
      dockTimer: '計時器',
      dockMusic: '音樂',
      dockDict: '字典',
      dockPet: '寵物',
      dockRelics: '成就',
      dockAi: 'AI 對話',
      panelDict: '字典',
      panelMusic: '音樂與白噪音',
      panelPet: '學習寵物',
      panelRelics: '成就與場景收藏',
      panelAi: 'Focus AI',
      panelSettings: '設定',
      beginFocus: '開始專注',
      pause: '暫停',
      resume: '繼續',
      sceneStudy: '書房',
      sceneLakeside: '湖畔',
      sceneZen: '禪院',
      sceneObservatory: '天文台',
      seasonAuto: '自動',
      seasonSpring: '春',
      seasonSummer: '夏',
      seasonAutumn: '秋',
      seasonWinter: '冬',
      timeAuto: '自動',
      timeDay: '白天',
      timeDusk: '黃昏',
      timeNight: '夜晚',
      aiDisabledTag: '已於設定中停用',
      openConfigure: '系統設定',
      openChangelog: '更新日誌',
      appIconTitle: '應用程式圖示',
      appIconDesc: '選擇你喜歡的 Focus 學習空間圖示風格。',
      appIconPortal: '暖夜之窗',
      appIconDial: '星月光環',
      appIconHourglass: '磨砂沙漏',
      appIconIosHint: '立即更新 App 內標誌與分頁圖示；在 iPhone 上如需更換主畫面圖示，請於 Safari 點選「分享 → 加入主畫面」重新加入。',
      appIconUpdated: '已更換圖示'
    },
    'zh-CN': {
      appName: '专注',
      appTitle: '专注 — 学习计时器',
      menuSubtitle: '四季光影与互动学习空间',
      startFocusing: '开始专注',
      dockTimer: '计时器',
      dockMusic: '音乐',
      dockDict: '字典',
      dockPet: '宠物',
      dockRelics: '成就',
      dockAi: 'AI 对话',
      panelDict: '字典',
      panelMusic: '音乐与白噪音',
      panelPet: '学习宠物',
      panelRelics: '成就与场景收藏',
      panelAi: 'Focus AI',
      panelSettings: '设置',
      beginFocus: '开始专注',
      pause: '暂停',
      resume: '继续',
      sceneStudy: '书房',
      sceneLakeside: '湖畔',
      sceneZen: '禅院',
      sceneObservatory: '天文台',
      seasonAuto: '自动',
      seasonSpring: '春',
      seasonSummer: '夏',
      seasonAutumn: '秋',
      seasonWinter: '冬',
      timeAuto: '自动',
      timeDay: '白天',
      timeDusk: '黄昏',
      timeNight: '夜晚',
      aiDisabledTag: '已在设置中停用',
      openConfigure: '系统设置',
      openChangelog: '更新日志',
      appIconTitle: '应用图标',
      appIconDesc: '选择你喜欢的 Focus 学习空间图标风格。',
      appIconPortal: '暖夜之窗',
      appIconDial: '星月光环',
      appIconHourglass: '磨砂沙漏',
      appIconIosHint: '立即更新应用内徽标与标签页图标；在 iPhone 上如需刷新主屏幕图标，请在 Safari 点击「分享 → 添加到主屏幕」重新添加。',
      appIconUpdated: '已更换图标'
    }
  };

  const CHANGELOG = [
    {
      version: 'v1.3.10',
      date: '2026-12-26',
      tag: 'Bug Fix',
      title: 'iPhone Touch Hit-Test & Canvas Coordinate Offset Fix',
      items: [
        'Removed position: fixed from mobile html/body so iOS standalone PWA no longer shifts touch coordinates upward relative to the rendered scene.',
        'Mapped all WorldEngine and Pet pointer events through canvas.getBoundingClientRect(), synced canvas backing buffers via ResizeObserver + visualViewport + pageshow, and added touch-friendly hit padding for scene props (cat, lamp, mug, plant).',
        'Aligned Study Pet floor positioning to the bottom dock in canvas space so grounded pets always perch cleanly above the dock.'
      ]
    },
    {
      version: 'v1.3.9',
      date: '2026-12-26',
      tag: 'Feature',
      title: 'Redesigned Warm Window App Icon & 3-Icon Switcher',
      items: [
        'Replaced the default app icon with the new Warm Window (Twilight Sanctuary Portal) artwork in 512px, 192px, and 180px Apple Touch Icon sizes.',
        'Added an App Icon selector in Configure -> General (and clickable Main Menu icon badge) letting you switch anytime between Warm Window, Celestial Dial, and Frosted Hourglass.',
        'Dynamically updates the in-app brand badge, Main Menu icon, browser favicon, apple-touch-icon, and PWA manifest, with full offline caching in the service worker.'
      ]
    },
    {
      version: 'v1.3.8',
      date: '2026-12-26',
      tag: 'Bug Fix',
      title: 'iOS Standalone Top Status-Bar Blur Fix',
      items: [
        'Switched apple-mobile-web-app-status-bar-style from black-translucent to default to stop iOS 26/27 from rendering a hazy system blur mask over the top control bar.',
        'Added a live sky-matched top safe-area strip (.pwa-status-strip, synced via --sky-top) in standalone mode and gave the mobile top bar crisper backing, will-change: auto, and extra top clearance below the status bar.'
      ]
    },
    {
      version: 'v1.3.7',
      date: '2026-12-26',
      tag: 'Bug Fix',
      title: 'iOS Anti-Zoom Lock, Fixed Background Canvas & Touch Tooltip Fix',
      items: [
        'Locked viewport scaling (minimum-scale=1, maximum-scale=1, user-scalable=no), enforced 16px+ font-size across every input/select/textarea on iOS/mobile, added touch-action: manipulation, and blocked pinch gestures (gesturestart/change/end, multi-touch pinch, Ctrl+wheel, and Ctrl/Cmd +/-/0).',
        'Fixed the background canvas getting stuck floating or half-height after typing on iPhone by pinning html/body on mobile, switching canvases to inset:0 100%, ignoring keyboard-shrunk viewport heights during resize, and ignoring pinch-zoom scale inside visualViewport keyboard detection.',
        'Hid desktop hover world tooltips (e.g., Companion Cat) on touch devices and when opening panels so they never float over mobile UI.'
      ]
    },
    {
      version: 'v1.3.6',
      date: '2026-12-26',
      tag: 'PC Feature',
      title: 'Native Windows PC Fullscreen Mode (F11, Top-Bar Button & Startup Option)',
      items: [
        'Added true borderless native Windows fullscreen support in SolsticeStudy.exe (hides titlebar, window frame, and taskbar cleanly across the active monitor and restores exact window size/maximized state on exit).',
        'Added a Fullscreen toggle button in the top bar plus F11, Alt+Enter, and Escape shortcuts (with automatic Web Fullscreen API support in desktop browsers).',
        'Added "Fullscreen Mode (F11)" and "Start in Fullscreen (PC)" switches inside Configure -> General.'
      ]
    },
    {
      version: 'v1.3.5',
      date: '2026-12-26',
      tag: 'Bug Fix',
      title: 'OpenRouter Custom Model Sync, Strict Routing & Mobile AI Drawer Polish',
      items: [
        'Auto-saved OpenRouter model selection & custom model ID immediately on input/change so unsaved edits never fall back to a previously selected model.',
        'Disabled silent OpenRouter provider fallbacks (allow_fallbacks: false) and displayed the actual served model ID badge on every AI reply bubble.',
        'Improved mobile AI Settings drawer scrolling, disabled spellcheck/autocorrect on the Custom Model ID input, auto-closed settings on send, and shortened the composer placeholder so it never clips on iPhone.'
      ]
    },
    {
      version: 'v1.3.4',
      date: '2026-12-26',
      tag: 'Bug Fix',
      title: 'Mobile Bottom Dock Dynamic Alignment Fix',
      items: [
        'Fixed empty trailing gap in the mobile bottom dock when Relics or AI Chat is disabled by replacing the fixed 6-column grid with equal-width flexible columns (flex: 1 1 0).',
        'Included Configure panel in iOS virtual keyboard height rules for cleaner mobile typing.'
      ]
    },
    {
      version: 'v1.3.3',
      date: '2026-12-26',
      tag: 'Feature',
      title: 'Disable Achievements & Relics Toggle',
      items: [
        'Added an "Enable Achievements & Relics" switch in Configure -> General to completely disable and hide the Chronicle & Relics panel, dock icon, unlock toast popups, XP/streak badges on the Timer, and living scene relics.',
        'Re-enabling the switch restores all saved progress intact.'
      ]
    },
    {
      version: 'v1.3.2',
      date: '2026-12-26',
      tag: 'PC Build',
      title: 'Rebuilt Windows PC .exe with Live Web Sync & No-Cache Loading',
      items: [
        'Recompiled standalone SolsticeStudy.exe embedding all v1.3.x features (Main Menu, Configure Menu, Traditional Chinese Dictionary, Disable AI Chat, and Silky Smooth Motion).',
        'Updated PC desktop server (server.go) to serve adjacent local web/ files live when present (with full standalone embedded fallback) and strict no-store headers to prevent stale WebView2 caching.'
      ]
    },
    {
      version: 'v1.3.1',
      date: '2026-12-26',
      tag: 'Bug Fix',
      title: 'Main Menu Compositor, Icon & Interaction Fixes',
      items: [
        'Fixed Main Menu stacking and ghost blurred panel artifacts by moving the overlay to top-level z-index 90, removing nested backdrop-filter, and cleanly hiding workspace chrome while the menu is open.',
        'Replaced inconsistent Unicode emojis on all 8 Main Menu tiles with crisp inline SVG icons inside tinted badges.',
        'Fixed Main Menu open/close timeout race conditions, Zen Mode conflicts, and accidental pet grabbing underneath the menu.',
        'Fixed Dictionary header language selector wrapping by using compact single-line language labels (e.g. 繁體中文).',
        'Fixed mobile Main Menu overlap so the roaming Study Pet stays dimmed behind the menu card.'
      ]
    },
    {
      version: 'v1.3.0',
      date: '2026-12-26',
      tag: 'Major',
      title: 'Main Menu, Configure Center, Traditional Chinese Dictionary & Silky Motion',
      items: [
        'Added a frosted-glass Main Menu hub with live clock, quick tool launcher, and instant atmosphere preview.',
        'Added a centralized Configure Menu controlling language, AI Chat toggle, timer defaults, audio, glass texture, motion smoothness, and pet visibility.',
        'Added a dedicated Disable / Enable AI Chat switch that cleanly hides AI chat, shortcuts, and dictionary AI buttons.',
        'Simplified app branding to "Focus" and renamed "Lexicon" to "Dictionary".',
        'Set Dictionary explanations to Traditional Chinese (繁體中文) by default with a multi-language target selector (zh-TW, zh-CN, JA, KO, ES, FR, DE, English-only).',
        'Upgraded motion smoothness: frame-interpolated sky & atmosphere transitions, rAF-batched specular lighting, smooth pet velocity/turning/spring-grabbing, and refined spring panel curves.',
        'Added this built-in Change Log viewer and CHANGELOG.md.'
      ]
    },
    {
      version: 'v1.2.0',
      date: '2026-12-25',
      tag: 'Cloud & PC',
      title: 'iPhone Mobile PWA & Standalone Windows PC Executable',
      items: [
        'Packaged standalone Windows desktop executable (SolsticeStudy.exe) with embedded WebView2 server.',
        'Added iPhone & mobile PWA support (manifest, custom icons, offline service worker, collapsible mobile atmosphere drawer, and safe-area insets).'
      ]
    },
    {
      version: 'v1.1.0',
      date: '2026-12-25',
      tag: 'Major',
      title: 'Audio Overhaul, Bilingual Dictionary, Resizable Widgets & Physics Pet',
      items: [
        'Rebuilt Web Audio synthesizer with DynamicsCompressorNode, async resume, louder Lo-Fi beats, and instant Ambience controls.',
        'Added automatic Chinese definitions in Dictionary, Vocab Vault, and 3D Flashcards.',
        'Added 8-direction edge & corner resizing with saved dimensions and fluid timer scaling on every floating widget.',
        'Added physics-driven roaming Study Pet (Dog, Cat, Turtle, Parrot) with gravity, petting, feeding, weight gain (never thin), and species-accurate fear of heights.'
      ]
    },
    {
      version: 'v1.0.0',
      date: '2026-12-25',
      tag: 'Genesis',
      title: 'Initial Focus Sanctuary Release',
      items: [
        'Launched frosted-glass fine-grain design system with 4 seasonal Day/Dusk/Night living Canvas worlds and click-anywhere interactions.',
        'Built drift-resistant Pomodoro/Deep/Custom/Flow timer, 22 achievements & 6 living scene relics, Sound Deck, and environment-paired OpenRouter AI companion.'
      ]
    }
  ];

  function getUiLang() {
    const s = Solstice.Storage.load().settings;
    return (s && UI_STRINGS[s.uiLang]) ? s.uiLang : 'en';
  }

  function t(key) {
    const lang = getUiLang();
    return (UI_STRINGS[lang] && UI_STRINGS[lang][key]) || UI_STRINGS.en[key] || key;
  }

  function getDictLangConfig(code) {
    const chosen = code || (Solstice.Storage.load().settings && Solstice.Storage.load().settings.dictLang) || 'zh-TW';
    return DICT_LANGUAGES.find(function (l) { return l.code === chosen; }) || DICT_LANGUAGES[0];
  }

  function applyUiStrings() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const key = el.dataset.i18n;
      const val = t(key);
      if (val) el.textContent = val;
    });
    if (document.title.indexOf('·') === -1) {
      document.title = t('appTitle');
    }
    const lang = getUiLang();
    document.documentElement.lang = lang === 'en' ? 'en' : lang;
  }

  Solstice.I18n = {
    DICT_LANGUAGES: DICT_LANGUAGES,
    CHANGELOG: CHANGELOG,
    t: t,
    getUiLang: getUiLang,
    getDictLangConfig: getDictLangConfig,
    applyUiStrings: applyUiStrings
  };
})(window);
