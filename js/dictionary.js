/* ==========================================================================
   Focus — Editorial Dictionary, Vocab Vault & 3D Flashcards
   Default Translation Language: Traditional Chinese (繁體中文 / zh-TW)
   Supports switching target language live & respects Disable AI Chat setting
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});

  // Curated offline Word of the Day & Literary Lexicon (Traditional + Simplified Chinese)
  const CURATED_LEXICON = [
    {
      word: 'solstice',
      phonetic: '/ˈsɒl.stɪs/',
      zhTW: { brief: 'n. 至日（夏至／冬至）；靜謐的轉折時刻', exp: '一年中太陽直射點到達最北或最南端的時刻（夏至或冬至），標誌著晝夜長短的極值；引申為季節或心境中靜謐而富有意義的轉折點。' },
      zhCN: { brief: 'n. 至日（夏至 / 冬至）；静谧的转折时刻', exp: '一年中太阳直射点到达最北或最南端的时刻（夏至或冬至），标志着昼夜长短的极值；引申为季节或心境中静谧而富有意义的转折点。' },
      meanings: [{
        partOfSpeech: 'noun',
        definitions: [
          { definition: 'Either of the two moments in the year when the sun reaches its highest or lowest point in the sky at noon, marking the longest and shortest days.', example: 'On the winter solstice, soft lantern light lingered long past dusk.' },
          { definition: 'A quiet turning point of time, stillness, or seasonal transition.', example: 'Her evening study ritual felt like a personal solstice amid a rushed semester.' }
        ],
        synonyms: ['equinox', 'turning point', 'zenith', 'culmination']
      }]
    },
    {
      word: 'petrichor',
      phonetic: '/ˈpɛt.rɪ.kɔːr/',
      zhTW: { brief: 'n. 雨後泥土清香；初雨沁石之氣', exp: '久旱逢甘霖時，雨水灑落在乾燥泥土與溫熱石面上所散發出的獨特而舒緩的清新氣息。' },
      zhCN: { brief: 'n. 雨后泥土清香；初雨沁石之气', exp: '久旱逢甘霖时，雨水洒落在干燥泥土与温热石面上所散发出的独特而令人舒缓的清新气息。' },
      meanings: [{
        partOfSpeech: 'noun',
        definitions: [
          { definition: 'A pleasant, earthy scent produced when rain falls on dry soil and warm stone.', example: 'Opening the study window let in the cool petrichor of an April shower.' }
        ],
        synonyms: ['earthiness', 'rain scent', 'aroma']
      }]
    },
    {
      word: 'ephemeral',
      phonetic: '/ɪˈfɛm.ər.əl/',
      zhTW: { brief: 'adj. 短暫的；轉瞬即逝的；朝生暮死的', exp: '形容事物持續時間極短、脆弱而轉瞬即逝，常帶有詩意的惋惜或珍視之感（如櫻花、朝露、晚霞）。' },
      zhCN: { brief: 'adj. 短暂的；转瞬即逝的；朝生暮死的', exp: '形容事物持续时间极短、脆弱而转瞬即逝，常带有诗意的惋惜或珍视之感（如樱花、朝露、晚霞）。' },
      meanings: [{
        partOfSpeech: 'adjective',
        definitions: [
          { definition: 'Lasting for a very short time; fleeting and delicate.', example: 'Cherry blossoms are prized precisely because their bloom is ephemeral.' }
        ],
        synonyms: ['fleeting', 'transient', 'evanescent', 'momentary']
      }]
    },
    {
      word: 'halcyon',
      phonetic: '/ˈhæl.si.ən/',
      zhTW: { brief: 'adj. 寧靜祥和的；歲月靜好的；黃金般的', exp: '指往昔一段格外平靜、安逸、幸福而無憂無慮的美好時光，源自古希臘神話中平息風浪的翠鳥。' },
      zhCN: { brief: 'adj. 宁静祥和的；岁月静好的；黄金般的', exp: '指往昔一段格外平静、安逸、幸福而无忧无虑的美好时光，源自古希腊神话中平息风浪的翠鸟。' },
      meanings: [{
        partOfSpeech: 'adjective',
        definitions: [
          { definition: 'Denoting a period of time in the past that was idyllically happy, calm, and peaceful.', example: 'They remembered the halcyon afternoons spent reading beside the mountain lake.' }
        ],
        synonyms: ['serene', 'tranquil', 'idyllic', 'peaceful']
      }]
    },
    {
      word: 'luminescence',
      phonetic: '/ˌluː.mɪˈnɛs.əns/',
      zhTW: { brief: 'n. 冷光；微光；生物螢光', exp: '非高溫灼熱所產生的柔和發光現象，如螢火蟲之微光、極光或深海生物的幽幽輝光。' },
      zhCN: { brief: 'n. 冷光；微光；生物荧光', exp: '非高温灼热所产生的柔和发光现象，如萤火虫之微光、极光或深海生物的幽幽辉光。' },
      meanings: [{
        partOfSpeech: 'noun',
        definitions: [
          { definition: 'The emission of soft light not caused by heat, as seen in fireflies, starlight, or auroras.', example: 'A gentle luminescence drifted across the courtyard pond at midnight.' }
        ],
        synonyms: ['glow', 'radiance', 'shimmer', 'phosphorescence']
      }]
    },
    {
      word: 'mellifluous',
      phonetic: '/məˈlɪf.lu.əs/',
      zhTW: { brief: 'adj. 甜美悅耳的；宛轉流暢的', exp: '形容聲音、樂曲或辭藻如蜜糖般溫潤順滑、悅耳動聽，令人身心舒暢。' },
      zhCN: { brief: 'adj. 甜美悦耳的；宛转流畅的', exp: '形容声音、乐曲或辞藻如蜜糖般温润顺滑、悦耳动听，令人身心舒畅。' },
      meanings: [{
        partOfSpeech: 'adjective',
        definitions: [
          { definition: 'Sweet or musical in sound; pleasant and soothing to hear.', example: 'The mellifluous chords of an electric piano steadied his focus.' }
        ],
        synonyms: ['melodious', 'dulcet', 'harmonious', 'lyrical']
      }]
    },
    {
      word: 'liminal',
      phonetic: '/ˈlɪm.ɪ.nəl/',
      zhTW: { brief: 'adj. 閾限的；過渡階段的；臨界之境的', exp: '處於兩種狀態、空間或時間交界門檻之上的過渡地帶，如黃昏時分晝夜交替的微妙瞬間。' },
      zhCN: { brief: 'adj. 阈限的；过渡阶段的；临界之境的', exp: '处于两种状态、空间或时间交界门槛之上的过渡地带，如黄昏时分昼夜交替的微妙瞬间。' },
      meanings: [{
        partOfSpeech: 'adjective',
        definitions: [
          { definition: 'Relating to a transitional or initial stage of a process; occupying a threshold between two states.', example: 'Dusk is a liminal hour when day quietly yields to starlight.' }
        ],
        synonyms: ['transitional', 'threshold', 'in-between', 'borderline']
      }]
    },
    {
      word: 'sonder',
      phonetic: '/ˈsɒn.dər/',
      zhTW: { brief: 'n. 眾生皆有故事之悟；共情覺察', exp: '忽然意識到身旁每一位擦肩而過的陌生人，都擁有與自己一樣鮮活、複雜而漫長的人生體驗。' },
      zhCN: { brief: 'n. 众生皆有故事之悟；共情觉察', exp: '忽然意识到身旁每一位擦肩而过的陌生人，都拥有与自己一样鲜活、复杂而漫长的人生体验。' },
      meanings: [{
        partOfSpeech: 'noun',
        definitions: [
          { definition: 'The profound realization that every passerby is living a life as vivid and intricate as one’s own.', example: 'Looking at the distant lit cabin windows across the valley filled her with sonder.' }
        ],
        synonyms: ['empathy', 'perspective', 'awareness', 'wonder']
      }]
    },
    {
      word: 'serendipity',
      phonetic: '/ˌsɛr.ənˈdɪp.ɪ.ti/',
      zhTW: { brief: 'n. 意外之喜；不期而遇的機緣', exp: '並非刻意尋覓，卻在機緣巧合之下偶然收穫珍貴發現或美好事物的幸運能力。' },
      zhCN: { brief: 'n. 意外之喜；不期而遇的机缘', exp: '并非刻意寻觅，却在机缘巧合之下偶然收获珍贵发现或美好事物的幸运能力。' },
      meanings: [{
        partOfSpeech: 'noun',
        definitions: [
          { definition: 'The occurrence of finding valuable, delightful, or insightful discoveries by fortunate chance.', example: 'Stumbling onto that obscure footnote in the archive was pure serendipity.' }
        ],
        synonyms: ['fortuity', 'chance', 'providence', 'kismet']
      }]
    },
    {
      word: 'resplendent',
      phonetic: '/rɪˈsplɛn.dənt/',
      zhTW: { brief: 'adj. 燦爛輝煌的；光彩奪目的', exp: '因色彩豐沛、光輝盛大而顯得格外耀眼壯麗，常用於描繪秋日紅葉、星空或盛景。' },
      zhCN: { brief: 'adj. 灿烂辉煌的；光彩夺目的', exp: '因色彩丰沛、光辉盛大而显得格外耀眼壮丽，常用于描绘秋日红叶、星空或盛景。' },
      meanings: [{
        partOfSpeech: 'adjective',
        definitions: [
          { definition: 'Attractive and impressive through being richly colorful, radiant, or splendid.', example: 'The autumn hillside stood resplendent in crimson and gold.' }
        ],
        synonyms: ['radiant', 'luminous', 'magnificent', 'splendid']
      }]
    },
    {
      word: 'perspicacious',
      phonetic: '/ˌpɜː.spɪˈkeɪ.ʃəs/',
      zhTW: { brief: 'adj. 敏銳的；洞察力極強的；明察秋毫的', exp: '能夠迅速穿透複雜表象、精準把握事物本質與關鍵邏輯的銳利洞察力。' },
      zhCN: { brief: 'adj. 敏锐的；洞察力极强的；明察秋毫的', exp: '能够迅速穿透复杂表象、精准把握事物本质与关键逻辑的锐利洞察力。' },
      meanings: [{
        partOfSpeech: 'adjective',
        definitions: [
          { definition: 'Having a ready insight into and clear understanding of complex things.', example: 'Her perspicacious summary distilled forty pages into three lucid principles.' }
        ],
        synonyms: ['discerning', 'astute', 'perceptive', 'shrewd']
      }]
    },
    {
      word: 'vellichor',
      phonetic: '/ˈvɛl.ɪ.kɔːr/',
      zhTW: { brief: 'n. 舊書店裡的時光悵惘；書卷幽思', exp: '步入舊書店時，被無數泛黃書頁與漫長閱讀歲月所環繞而湧起的獨特懷舊與靜思。' },
      zhCN: { brief: 'n. 旧书店里的时光怅惘；书卷幽思', exp: '步入旧书店时，被无数泛黄书页与漫长阅读岁月所环绕而涌起的独特怀旧与静思。' },
      meanings: [{
        partOfSpeech: 'noun',
        definitions: [
          { definition: 'The strange wistfulness of used bookshops, filled with thousands of old books and ages of quiet study.', example: 'Rain against the study glass evoked a warm, unmistakable vellichor.' }
        ],
        synonyms: ['nostalgia', 'wistfulness', 'reverie']
      }]
    }
  ];

  let currentEntry = null;
  let flashcardIdx = 0;
  let flashcardFlipped = false;

  function containsNonLatin(str) {
    return /[^\u0000-\u024F\s\-'’]/.test(str || '');
  }

  function getTargetLang() {
    return Solstice.I18n ? Solstice.I18n.getDictLangConfig() : { code: 'zh-TW', label: '繁體中文', tag: '繁體中文釋義', gtx: 'zh-TW', mm: 'zh-TW' };
  }

  function getOfflineTranslation(offline, langCode) {
    if (!offline) return null;
    if (langCode === 'zh-TW' && offline.zhTW) return offline.zhTW;
    if (langCode === 'zh-CN' && offline.zhCN) return offline.zhCN;
    return null;
  }

  function getWordOfTheDay() {
    const dayIndex = Math.floor(Date.now() / 86400000);
    return CURATED_LEXICON[dayIndex % CURATED_LEXICON.length];
  }

  function findOfflineEntry(word) {
    const clean = word.trim().toLowerCase();
    return CURATED_LEXICON.find(function (w) { return w.word === clean; }) || null;
  }

  function isSaved(word) {
    const saved = Solstice.Storage.load().vocab.saved || [];
    return saved.some(function (item) { return item.word.toLowerCase() === word.toLowerCase(); });
  }

  function isAiEnabled() {
    const st = Solstice.Storage.load().settings;
    return !st || st.aiEnabled !== false;
  }

  function speakWord(word, audioUrl) {
    if (audioUrl) {
      const a = new Audio(audioUrl);
      a.play().catch(function () { fallbackSpeech(word); });
    } else {
      fallbackSpeech(word);
    }
  }

  function fallbackSpeech(word) {
    if ('speechSynthesis' in global) {
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = 'en-US';
      u.rate = 0.92;
      global.speechSynthesis.speak(u);
    }
  }

  function translateText(text, sourceLang, targetLang) {
    if (!text || !targetLang || targetLang === 'none') {
      return Promise.resolve({ text: '', dictLines: [] });
    }
    const gUrl = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=' +
      encodeURIComponent(sourceLang) + '&tl=' + encodeURIComponent(targetLang) +
      '&dt=t&dt=bd&q=' + encodeURIComponent(text);

    return fetch(gUrl)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!Array.isArray(data)) throw new Error('Bad GTX payload');
        const mainText = Array.isArray(data[0])
          ? data[0].map(function (seg) { return seg && seg[0] ? seg[0] : ''; }).join('')
          : '';
        const dictLines = [];
        if (Array.isArray(data[1])) {
          data[1].slice(0, 3).forEach(function (group) {
            if (group && group[0] && Array.isArray(group[1])) {
              dictLines.push(group[0] + '. ' + group[1].slice(0, 5).join('；'));
            }
          });
        }
        return { text: mainText.trim(), dictLines: dictLines };
      })
      .catch(function () {
        const mUrl = 'https://api.mymemory.translated.net/get?q=' +
          encodeURIComponent(text.slice(0, 260)) + '&langpair=' +
          encodeURIComponent(sourceLang === 'auto' ? 'zh-TW' : sourceLang) + '|' + encodeURIComponent(targetLang);
        return fetch(mUrl)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            const t = (d && d.responseData && d.responseData.translatedText) || '';
            return { text: t.trim(), dictLines: [] };
          })
          .catch(function () {
            return { text: '', dictLines: [] };
          });
      });
  }

  function lookupWord(rawWord, isWotd) {
    const cleaned = (rawWord || '').trim();
    if (!cleaned) return;

    const resultEl = document.getElementById('dict-result');
    if (resultEl) {
      resultEl.innerHTML = '<p class="empty-note">Searching dictionary for “' + Solstice.Workspace.escapeHtml(cleaned) + '”…</p>';
    }

    if (containsNonLatin(cleaned)) {
      translateText(cleaned, 'auto', 'en').then(function (res) {
        const engCandidate = (res.text || '').replace(/[^\w\s-]/g, '').trim().split(/\s+/)[0];
        if (engCandidate) {
          lookupEnglishWord(engCandidate.toLowerCase(), false, cleaned);
        } else if (resultEl) {
          resultEl.innerHTML = '<p class="empty-note">Could not map “' + Solstice.Workspace.escapeHtml(cleaned) + '” to an English entry.</p>';
        }
      });
      return;
    }

    lookupEnglishWord(cleaned.toLowerCase(), isWotd, '');
  }

  function lookupEnglishWord(word, isWotd, originalQuery) {
    const resultEl = document.getElementById('dict-result');
    const langCfg = getTargetLang();

    if (!isWotd) {
      Solstice.Storage.updateSection('vocab', function (v) {
        v.history = [word].concat((v.history || []).filter(function (x) { return x !== word; })).slice(0, 8);
      });
      renderHistory();
    }

    const offline = findOfflineEntry(word);
    const offlineTr = getOfflineTranslation(offline, langCfg.code);

    const dictPromise = fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word))
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; });

    const synPromise = fetch('https://api.datamuse.com/words?rel_syn=' + encodeURIComponent(word) + '&max=8')
      .then(function (res) { return res.ok ? res.json() : []; })
      .catch(function () { return []; });

    const trWordPromise = (langCfg.code === 'none')
      ? Promise.resolve({ text: '', dictLines: [] })
      : (offlineTr ? Promise.resolve({ text: offlineTr.brief, dictLines: [] }) : translateText(word, 'en', langCfg.gtx));

    Promise.all([dictPromise, synPromise, trWordPromise]).then(function (triple) {
      const apiData = triple[0];
      const synData = triple[1] || [];
      const trWord = triple[2] || { text: '', dictLines: [] };

      let entry = null;
      if (Array.isArray(apiData) && apiData.length > 0) {
        const first = apiData[0];
        let audioUrl = '';
        let phonetic = first.phonetic || '';
        (first.phonetics || []).forEach(function (ph) {
          if (!phonetic && ph.text) phonetic = ph.text;
          if (!audioUrl && ph.audio) audioUrl = ph.audio;
        });

        const extraSyns = synData.map(function (x) { return x.word; });
        const meanings = (first.meanings || []).slice(0, 3).map(function (m, idx) {
          const mergedSyns = (m.synonyms || []).concat(idx === 0 ? extraSyns : []);
          const uniqueSyns = mergedSyns.filter(function (v, i, arr) { return arr.indexOf(v) === i; }).slice(0, 8);
          return {
            partOfSpeech: m.partOfSpeech,
            definitions: (m.definitions || []).slice(0, 3),
            synonyms: uniqueSyns
          };
        });

        const trBrief = offlineTr
          ? offlineTr.brief
          : (trWord.dictLines && trWord.dictLines.length ? trWord.dictLines.join('  |  ') : (trWord.text || originalQuery || ''));

        entry = {
          word: first.word,
          phonetic: phonetic,
          audioUrl: audioUrl,
          meanings: meanings,
          trLang: langCfg.code,
          trTag: langCfg.tag,
          zhBrief: trBrief,
          zhExplanation: offlineTr ? offlineTr.exp : '',
          isWotd: !!isWotd
        };
      } else if (offline) {
        entry = {
          word: offline.word,
          phonetic: offline.phonetic,
          audioUrl: '',
          meanings: offline.meanings,
          trLang: langCfg.code,
          trTag: langCfg.tag,
          zhBrief: offlineTr ? offlineTr.brief : (trWord.text || ''),
          zhExplanation: offlineTr ? offlineTr.exp : '',
          isWotd: !!isWotd
        };
      }

      if (!entry) {
        if (resultEl) {
          const showAi = isAiEnabled();
          resultEl.innerHTML =
            '<div class="dict-meaning-block">' +
              '<p style="margin:0;font-size:0.84rem;">No standard entry found for <strong>' + Solstice.Workspace.escapeHtml(word) + '</strong>' +
              (trWord.text ? '（' + Solstice.Workspace.escapeHtml(trWord.text) + '）' : '') + '.</p>' +
              (showAi ? '<div class="dict-ai-bar" style="border:none;padding-top:4px;"><button class="btn-primary btn-xs" id="btn-dict-ask-missing">Ask AI to define “' + Solstice.Workspace.escapeHtml(word) + '”</button></div>' : '') +
            '</div>';
          const askBtn = document.getElementById('btn-dict-ask-missing');
          if (askBtn) {
            askBtn.addEventListener('click', function () {
              if (Solstice.AIChat) Solstice.AIChat.askAboutWord(word, 'zh', '');
            });
          }
        }
        return;
      }

      currentEntry = entry;
      renderEntry(entry);

      const primaryDef = (entry.meanings[0] && entry.meanings[0].definitions[0] && entry.meanings[0].definitions[0].definition) || '';
      if (langCfg.code !== 'none' && !entry.zhExplanation && primaryDef) {
        translateText(primaryDef, 'en', langCfg.gtx).then(function (defTr) {
          if (defTr && defTr.text && currentEntry && currentEntry.word === entry.word && currentEntry.trLang === langCfg.code) {
            entry.zhExplanation = defTr.text;
            const zhExpEl = document.getElementById('dict-zh-explanation');
            if (zhExpEl) {
              zhExpEl.textContent = defTr.text;
              zhExpEl.classList.remove('hidden');
            }
          }
        });
      }
    });
  }

  function renderEntry(entry) {
    const resultEl = document.getElementById('dict-result');
    if (!resultEl || !entry) return;
    const saved = isSaved(entry.word);
    const esc = Solstice.Workspace.escapeHtml;
    const langCfg = getTargetLang();
    const firstDef = (entry.meanings[0] && entry.meanings[0].definitions[0] && entry.meanings[0].definitions[0].definition) || '';

    let html = '';
    if (entry.isWotd) {
      html += '<div class="dict-wotd-banner">✦ Word of the Day · 每日一詞</div>';
    }
    html +=
      '<div class="dict-entry-header">' +
        '<div>' +
          '<h3 class="dict-headword">' + esc(entry.word) + '</h3>' +
          '<div class="dict-phonetic-row">' +
            (entry.phonetic ? '<span class="dict-phonetic">' + esc(entry.phonetic) + '</span>' : '') +
            '<button class="chip-btn" id="btn-dict-speak" type="button" title="Listen to pronunciation">🔊 Listen</button>' +
          '</div>' +
        '</div>' +
        '<div class="dict-entry-actions">' +
          '<button class="btn-subtle btn-xs" id="btn-dict-save" type="button">' + (saved ? '★ Saved' : '☆ Save') + '</button>' +
        '</div>' +
      '</div>';

    if (langCfg.code !== 'none') {
      html +=
        '<div class="dict-zh-card">' +
          '<div class="dict-zh-header"><span class="dict-zh-tag">' + esc(entry.trTag || langCfg.tag || '釋義') + '</span></div>' +
          '<div class="dict-zh-brief">' + esc(entry.zhBrief || '載入釋義中…') + '</div>' +
          '<p id="dict-zh-explanation" class="dict-zh-exp' + (entry.zhExplanation ? '' : ' hidden') + '">' + esc(entry.zhExplanation || '') + '</p>' +
        '</div>';
    }

    entry.meanings.forEach(function (m) {
      html += '<div class="dict-meaning-block">';
      html += '<span class="dict-pos-badge">' + esc(m.partOfSpeech) + '</span>';
      html += '<ol class="dict-def-list">';
      m.definitions.forEach(function (d) {
        html += '<li>' + esc(d.definition);
        if (d.example) {
          html += '<span class="dict-example">“' + esc(d.example) + '”</span>';
        }
        html += '</li>';
      });
      html += '</ol>';
      if (m.synonyms && m.synonyms.length) {
        html += '<div class="dict-syn-row"><span class="mini-label">Synonyms:</span>';
        m.synonyms.forEach(function (syn) {
          html += '<button class="chip-btn" data-jump-word="' + esc(syn) + '" type="button">' + esc(syn) + '</button>';
        });
        html += '</div>';
      }
      html += '</div>';
    });

    // Only display AI Deep-Dive buttons if AI Chat is enabled!
    if (isAiEnabled()) {
      html +=
        '<div class="dict-ai-bar">' +
          '<button class="chip-btn" data-ai-word-mode="zh" type="button">✦ 繁中精講</button>' +
          '<button class="chip-btn" data-ai-word-mode="nuance" type="button">✦ Etymology &amp; Nuance</button>' +
          '<button class="chip-btn" data-ai-word-mode="mnemonic" type="button">✦ Memory Hook</button>' +
        '</div>';
    }

    resultEl.innerHTML = html;

    const speakBtn = document.getElementById('btn-dict-speak');
    if (speakBtn) speakBtn.addEventListener('click', function () { speakWord(entry.word, entry.audioUrl); });

    const saveBtn = document.getElementById('btn-dict-save');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        toggleSaveWord(entry, firstDef);
        renderEntry(entry);
      });
    }
    resultEl.querySelectorAll('[data-jump-word]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const inp = document.getElementById('dict-search-input');
        if (inp) inp.value = btn.dataset.jumpWord;
        lookupWord(btn.dataset.jumpWord, false);
      });
    });
    resultEl.querySelectorAll('[data-ai-word-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (Solstice.AIChat) Solstice.AIChat.askAboutWord(entry.word, btn.dataset.aiWordMode, firstDef);
      });
    });
  }

  function toggleSaveWord(entry, shortDef) {
    let savedNow = false;
    let totalCount = 0;
    Solstice.Storage.updateSection('vocab', function (v) {
      const idx = v.saved.findIndex(function (x) { return x.word.toLowerCase() === entry.word.toLowerCase(); });
      if (idx !== -1) {
        v.saved.splice(idx, 1);
      } else {
        v.saved.unshift({
          word: entry.word,
          phonetic: entry.phonetic || '',
          pos: (entry.meanings[0] && entry.meanings[0].partOfSpeech) || '',
          definition: shortDef,
          zhBrief: entry.zhBrief || '',
          zhExplanation: entry.zhExplanation || '',
          note: '',
          mastered: false,
          savedAt: Date.now()
        });
        savedNow = true;
      }
      totalCount = v.saved.length;
    });

    renderVault();
    renderFlashcards();
    if (savedNow) {
      Solstice.Workspace.showToast('📖', 'Saved to Vocab Vault', '“' + entry.word + '” added to your deck.');
      global.dispatchEvent(new CustomEvent('solstice:vocab-saved', { detail: { count: totalCount } }));
    }
  }

  function renderHistory() {
    const row = document.getElementById('dict-history-row');
    if (!row) return;
    const hist = Solstice.Storage.load().vocab.history || [];
    row.innerHTML = hist.map(function (w) {
      return '<button class="chip-btn" data-hist-word="' + Solstice.Workspace.escapeHtml(w) + '" type="button">' + Solstice.Workspace.escapeHtml(w) + '</button>';
    }).join('');
  }

  function renderVault() {
    const list = document.getElementById('vocab-vault-list');
    const badge = document.getElementById('vault-count-badge');
    const saved = Solstice.Storage.load().vocab.saved || [];
    if (badge) badge.textContent = String(saved.length);
    if (!list) return;

    if (!saved.length) {
      list.innerHTML = '<p class="empty-note">Star any word in Lookup to curate your personal Vocabulary Vault and custom flashcards.</p>';
      return;
    }
    const esc = Solstice.Workspace.escapeHtml;
    list.innerHTML = saved.map(function (item) {
      return '<div class="vault-card" data-vault-word="' + esc(item.word) + '">' +
        '<div class="vault-card-top">' +
          '<button class="vault-word-btn" data-open-word="' + esc(item.word) + '">' + esc(item.word) + '</button>' +
          '<div style="display:flex;gap:6px;align-items:center;">' +
            (item.mastered ? '<span class="badge-pill">Mastered</span>' : '') +
            '<button class="task-del-btn" data-remove-vault="' + esc(item.word) + '" title="Remove">&times;</button>' +
          '</div>' +
        '</div>' +
        (item.zhBrief ? '<div class="vault-zh">' + esc(item.zhBrief) + '</div>' : '') +
        '<p class="vault-def">' + esc(item.definition) + '</p>' +
        '<input type="text" class="glass-input vault-note-input" data-note-word="' + esc(item.word) + '" placeholder="Add personal memory note…" value="' + esc(item.note || '') + '" />' +
      '</div>';
    }).join('');
  }

  function renderFlashcards() {
    const stage = document.getElementById('flashcard-stage');
    if (!stage) return;
    const saved = Solstice.Storage.load().vocab.saved || [];
    const langCfg = getTargetLang();
    const deck = saved.length
      ? saved
      : CURATED_LEXICON.slice(0, 6).map(function (w) {
          const tr = getOfflineTranslation(w, langCfg.code) || w.zhTW;
          return {
            word: w.word,
            phonetic: w.phonetic,
            pos: w.meanings[0].partOfSpeech,
            definition: w.meanings[0].definitions[0].definition,
            zhBrief: langCfg.code === 'none' ? '' : tr.brief,
            note: 'Starter Deck',
            mastered: false
          };
        });

    if (flashcardIdx >= deck.length) flashcardIdx = 0;
    const card = deck[flashcardIdx];
    const esc = Solstice.Workspace.escapeHtml;

    stage.innerHTML =
      '<div class="mini-label">' + (saved.length ? 'Your Vocab Vault' : 'Starter Deck') + ' · Card ' + (flashcardIdx + 1) + ' of ' + deck.length + '</div>' +
      '<div class="flashcard-scene' + (flashcardFlipped ? ' is-flipped' : '') + '" id="flashcard-card">' +
        '<div class="flashcard-inner">' +
          '<div class="flashcard-face flashcard-front">' +
            '<span class="dict-pos-badge">' + esc(card.pos || 'word') + '</span>' +
            '<div class="flashcard-word">' + esc(card.word) + '</div>' +
            '<span class="dict-phonetic">' + esc(card.phonetic || '') + '</span>' +
            '<span class="mini-label">Click card to flip</span>' +
          '</div>' +
          '<div class="flashcard-face flashcard-back">' +
            (card.zhBrief ? '<div class="flashcard-zh">' + esc(card.zhBrief) + '</div>' : '') +
            '<p style="margin:0;font-size:0.83rem;line-height:1.5;">' + esc(card.definition) + '</p>' +
            (card.note ? '<span class="mini-label">Note: ' + esc(card.note) + '</span>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="flashcard-controls">' +
        '<button class="btn-subtle btn-xs" id="btn-fc-prev">Prev</button>' +
        '<button class="btn-primary btn-xs" id="btn-fc-review">Reviewed ✓</button>' +
        '<button class="btn-subtle btn-xs" id="btn-fc-next">Next</button>' +
      '</div>';

    const cardEl = document.getElementById('flashcard-card');
    if (cardEl) {
      cardEl.addEventListener('click', function () {
        flashcardFlipped = !flashcardFlipped;
        cardEl.classList.toggle('is-flipped', flashcardFlipped);
      });
    }
    const prev = document.getElementById('btn-fc-prev');
    if (prev) prev.addEventListener('click', function () {
      flashcardIdx = (flashcardIdx - 1 + deck.length) % deck.length;
      flashcardFlipped = false;
      renderFlashcards();
    });
    const next = document.getElementById('btn-fc-next');
    if (next) next.addEventListener('click', function () {
      flashcardIdx = (flashcardIdx + 1) % deck.length;
      flashcardFlipped = false;
      renderFlashcards();
    });
    const rev = document.getElementById('btn-fc-review');
    if (rev) rev.addEventListener('click', function () {
      if (saved.length) {
        Solstice.Storage.updateSection('vocab', function (v) {
          if (v.saved[flashcardIdx]) v.saved[flashcardIdx].mastered = true;
        });
        renderVault();
      }
      global.dispatchEvent(new CustomEvent('solstice:flashcard-reviewed'));
      flashcardIdx = (flashcardIdx + 1) % deck.length;
      flashcardFlipped = false;
      renderFlashcards();
    });
  }

  function syncLangSelectUI() {
    const sel = document.getElementById('dict-lang-select');
    if (!sel) return;
    const cur = getTargetLang().code;
    if (sel.value !== cur) sel.value = cur;
  }

  function refreshForSettings() {
    syncLangSelectUI();
    renderFlashcards();
    if (currentEntry) {
      const langCfg = getTargetLang();
      if (currentEntry.trLang !== langCfg.code) {
        lookupEnglishWord(currentEntry.word, currentEntry.isWotd, '');
      } else {
        renderEntry(currentEntry);
      }
    }
  }

  function getLatestWord() {
    return currentEntry ? currentEntry.word : '';
  }

  function init() {
    // Populate inline Dictionary Language Picker (compact single-line labels)
    const langSel = document.getElementById('dict-lang-select');
    if (langSel && Solstice.I18n) {
      langSel.innerHTML = Solstice.I18n.DICT_LANGUAGES.map(function (l) {
        return '<option value="' + l.code + '">' + (l.short || l.label) + '</option>';
      }).join('');
      langSel.value = getTargetLang().code;
      langSel.addEventListener('change', function () {
        Solstice.Storage.updateSection('settings', function (s) { s.dictLang = langSel.value; });
        global.dispatchEvent(new CustomEvent('solstice:settings-change'));
      });
    }

    const tabs = document.getElementById('dict-tabs');
    if (tabs) {
      tabs.addEventListener('click', function (e) {
        const tab = e.target.closest('[data-tab]');
        if (!tab) return;
        tabs.querySelectorAll('.sub-tab').forEach(function (t) { t.classList.remove('is-active'); });
        tab.classList.add('is-active');
        document.querySelectorAll('.dict-pane').forEach(function (p) {
          p.classList.toggle('is-active', p.dataset.pane === tab.dataset.tab);
        });
        if (tab.dataset.tab === 'flashcards') renderFlashcards();
      });
    }

    const form = document.getElementById('dict-search-form');
    const input = document.getElementById('dict-search-input');
    if (form && input) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (input.value.trim()) lookupWord(input.value, false);
      });
    }

    const histRow = document.getElementById('dict-history-row');
    if (histRow) {
      histRow.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-hist-word]');
        if (!btn) return;
        if (input) input.value = btn.dataset.histWord;
        lookupWord(btn.dataset.histWord, false);
      });
    }

    const vaultList = document.getElementById('vocab-vault-list');
    if (vaultList) {
      vaultList.addEventListener('click', function (e) {
        const rem = e.target.closest('[data-remove-vault]');
        if (rem) {
          const w = rem.dataset.removeVault;
          Solstice.Storage.updateSection('vocab', function (v) {
            v.saved = v.saved.filter(function (x) { return x.word !== w; });
          });
          renderVault();
          renderFlashcards();
          if (currentEntry && currentEntry.word === w) renderEntry(currentEntry);
          return;
        }
        const openBtn = e.target.closest('[data-open-word]');
        if (openBtn) {
          const lookupTab = document.querySelector('#dict-tabs [data-tab="lookup"]');
          if (lookupTab) lookupTab.click();
          if (input) input.value = openBtn.dataset.openWord;
          lookupWord(openBtn.dataset.openWord, false);
        }
      });

      vaultList.addEventListener('input', function (e) {
        const noteInp = e.target.closest('[data-note-word]');
        if (!noteInp) return;
        const w = noteInp.dataset.noteWord;
        Solstice.Storage.updateSection('vocab', function (v) {
          const found = v.saved.find(function (x) { return x.word === w; });
          if (found) found.note = noteInp.value;
        });
      });
    }

    global.addEventListener('solstice:settings-change', refreshForSettings);

    renderHistory();
    renderVault();
    renderFlashcards();

    // Display Word of the Day in active target language (Default: Traditional Chinese zh-TW)
    const wotd = getWordOfTheDay();
    const langCfg = getTargetLang();
    const tr = getOfflineTranslation(wotd, langCfg.code);
    currentEntry = {
      word: wotd.word,
      phonetic: wotd.phonetic,
      audioUrl: '',
      meanings: wotd.meanings,
      trLang: langCfg.code,
      trTag: langCfg.tag,
      zhBrief: tr ? tr.brief : '',
      zhExplanation: tr ? tr.exp : '',
      isWotd: true
    };
    renderEntry(currentEntry);
    if (langCfg.code !== 'none' && !tr) {
      lookupEnglishWord(wotd.word, true, '');
    }
  }

  Solstice.Dictionary = {
    init: init,
    lookupWord: lookupWord,
    getLatestWord: getLatestWord,
    refreshForSettings: refreshForSettings
  };
})(window);
