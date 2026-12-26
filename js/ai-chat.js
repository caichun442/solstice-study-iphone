/* ==========================================================================
   Solstice Study — Environment-Paired OpenRouter AI Companion
   Live SSE streaming, local API key storage, model selector & study context
   ========================================================================== */
(function (global) {
  'use strict';

  const Solstice = (global.Solstice = global.Solstice || {});
  const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

  let abortCtrl = null;
  let isStreaming = false;

  // Lightweight safe Markdown -> HTML renderer (escapes HTML first)
  function renderMarkdown(raw) {
    const text = String(raw || '').replace(/\r\n/g, '\n');
    const codeBlocks = [];

    // Extract fenced code blocks before inline formatting
    let safe = text.replace(/```([\w-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const idx = codeBlocks.length;
      codeBlocks.push('<pre><code>' + Solstice.Workspace.escapeHtml(code.replace(/\n$/, '')) + '</code></pre>');
      return '@@CODEBLOCK_' + idx + '@@';
    });

    safe = Solstice.Workspace.escapeHtml(safe);

    // Inline code
    safe = safe.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    // Bold & italic
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // Paragraphs, lists, blockquotes
    const lines = safe.split('\n');
    let out = [];
    let inList = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^@@CODEBLOCK_\d+@@$/.test(line.trim())) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(line.trim());
      } else if (/^[-*]\s+/.test(line)) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push('<li>' + line.replace(/^[-*]\s+/, '') + '</li>');
      } else if (/^>\s+/.test(line)) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push('<blockquote>' + line.replace(/^>\s+/, '') + '</blockquote>');
      } else if (/^#{1,3}\s+/.test(line)) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push('<p><strong>' + line.replace(/^#{1,3}\s+/, '') + '</strong></p>');
      } else if (line.trim() === '') {
        if (inList) { out.push('</ul>'); inList = false; }
      } else {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push('<p>' + line + '</p>');
      }
    }
    if (inList) out.push('</ul>');

    let html = out.join('');
    codeBlocks.forEach(function (block, idx) {
      html = html.replace('@@CODEBLOCK_' + idx + '@@', block);
    });
    return html || '<p></p>';
  }

  function getActiveModel() {
    const ai = Solstice.Storage.load().ai;
    const modelSel = document.getElementById('openrouter-model-select');
    const customInp = document.getElementById('openrouter-custom-model');
    const selected = (modelSel && modelSel.value) ? modelSel.value : (ai.model || 'google/gemini-2.5-flash');
    const customVal = (customInp ? customInp.value : (ai.customModel || '')).trim();
    if (selected === 'custom' && customVal) {
      return customVal;
    }
    return selected && selected !== 'custom' ? selected : 'google/gemini-2.5-flash';
  }

  function updateKeyStatusBadge() {
    const hasKey = !!Solstice.Storage.getApiKey();
    const pill = document.getElementById('ai-key-status');
    if (pill) {
      pill.textContent = hasKey ? 'Connected' : 'Not set';
      pill.classList.toggle('is-set', hasKey);
    }
  }

  function buildSystemPrompt() {
    const aiState = Solstice.Storage.load().ai;
    const atmo = Solstice.ThemeEngine.getAtmosphere();
    let sys = 'You are Solstice, a calm, articulate, encouraging study companion integrated into Solstice Study. Keep explanations crisp, structured, and genuinely helpful for focused learning.';

    if (aiState.shareContext) {
      const timerCtx = Solstice.Timer ? Solstice.Timer.getContext() : null;
      const latestWord = Solstice.Dictionary ? Solstice.Dictionary.getLatestWord() : '';
      const savedVocab = (Solstice.Storage.load().vocab.saved || []).slice(0, 8).map(function (v) { return v.word; });

      sys += '\n\nCurrent live study sanctuary context:';
      sys += '\n- Atmosphere: ' + atmo.label + ' (' + atmo.sceneMeta.moodHint + ')';
      if (timerCtx) {
        sys += '\n- Timer: ' + timerCtx.mode + ' (' + timerCtx.phase + ', ' + timerCtx.timeDisplay + ', ' + (timerCtx.isRunning ? 'running' : 'paused') + ')';
        if (timerCtx.goal) sys += '\n- Active Study Goal: ' + timerCtx.goal;
        if (timerCtx.openTasks.length) sys += '\n- Open Checklist Tasks: ' + timerCtx.openTasks.join('; ');
      }
      if (latestWord) sys += '\n- Recently looked-up word in Lexicon: ' + latestWord;
      if (savedVocab.length) sys += '\n- Saved Vocab Vault words: ' + savedVocab.join(', ');
    }
    return sys;
  }

  function renderWelcomeCard() {
    const atmo = Solstice.ThemeEngine.getAtmosphere();
    const hasKey = !!Solstice.Storage.getApiKey();
    const model = getActiveModel();
    return '<div class="chat-msg is-system-note">' +
      '<div class="chat-msg-meta"><span>' + atmo.sceneMeta.emblem + ' ' + Solstice.Workspace.escapeHtml(atmo.label) + '</span><span>' + Solstice.Workspace.escapeHtml(model.split('/').pop()) + '</span></div>' +
      '<p>Welcome to your <strong>' + Solstice.Workspace.escapeHtml(atmo.shortLabel) + '</strong> sanctuary. This chat surface adapts its texture, glass tint, and light to match your active environment.</p>' +
      (hasKey
        ? '<p>Your OpenRouter API key is ready. Ask anything about your studies, quiz your saved vocabulary, or click any word in the Lexicon for an instant deep dive.</p>'
        : '<p>Click the <strong>⚙ gear icon</strong> above to paste your <strong>OpenRouter API key</strong> (stored only in your browser) and pick your favorite model.</p>') +
    '</div>';
  }

  function renderMessages() {
    const box = document.getElementById('ai-messages');
    if (!box) return;
    const msgs = Solstice.Storage.load().ai.messages || [];

    let html = renderWelcomeCard();
    msgs.forEach(function (m) {
      const cls = m.role === 'user' ? 'is-user' : 'is-ai';
      const meta = (m.role === 'assistant' && m.model)
        ? '<div class="chat-msg-meta"><span>' + Solstice.Workspace.escapeHtml(m.model) + '</span></div>'
        : '';
      html += '<div class="chat-msg ' + cls + '">' + meta + renderMarkdown(m.content) + '</div>';
    });

    box.innerHTML = html;
    box.scrollTop = box.scrollHeight;
  }

  function setStreamingState(streaming) {
    isStreaming = streaming;
    const sendBtn = document.getElementById('btn-ai-send');
    const stopBtn = document.getElementById('btn-ai-stop');
    if (sendBtn) sendBtn.classList.toggle('hidden', streaming);
    if (stopBtn) stopBtn.classList.toggle('hidden', !streaming);
  }

  function toggleSettings(forceOpen) {
    const drawer = document.getElementById('ai-settings-drawer');
    if (!drawer) return;
    if (typeof forceOpen === 'boolean') {
      drawer.classList.toggle('hidden', !forceOpen);
    } else {
      drawer.classList.toggle('hidden');
    }
  }

  function sendPrompt(rawText) {
    const settings = Solstice.Storage.load().settings || {};
    if (settings.aiEnabled === false) return;
    const text = (rawText || '').trim();
    if (!text || isStreaming) return;

    const apiKey = Solstice.Storage.getApiKey();
    if (!apiKey) {
      toggleSettings(true);
      const box = document.getElementById('ai-messages');
      if (box) {
        const note = document.createElement('div');
        note.className = 'chat-msg is-system-note';
        note.innerHTML = '<p><strong>OpenRouter API Key Needed:</strong> Paste your <code>sk-or-v1-...</code> key in the settings panel above and click <em>Save Settings</em> to start chatting.</p>';
        box.appendChild(note);
        box.scrollTop = box.scrollHeight;
      }
      const keyInp = document.getElementById('openrouter-key-input');
      if (keyInp) keyInp.focus();
      return;
    }

    // Append user message
    Solstice.Storage.updateSection('ai', function (a) {
      a.messages.push({ role: 'user', content: text });
      if (a.messages.length > 30) a.messages = a.messages.slice(-30);
    });
    renderMessages();

    // Create live streaming AI bubble
    const box = document.getElementById('ai-messages');
    const aiBubble = document.createElement('div');
    aiBubble.className = 'chat-msg is-ai';
    aiBubble.innerHTML = '<p style="opacity:0.7;">Thinking…</p>';
    if (box) {
      box.appendChild(aiBubble);
      box.scrollTop = box.scrollHeight;
    }

    const history = Solstice.Storage.load().ai.messages.slice(-14).map(function (m) {
      return { role: m.role, content: m.content };
    });
    const requestedModel = getActiveModel();
    const payload = {
      model: requestedModel,
      stream: true,
      provider: { allow_fallbacks: false },
      messages: [{ role: 'system', content: buildSystemPrompt() }].concat(history)
    };

    // Close settings drawer cleanly on send so messages stay fully visible on phones
    toggleSettings(false);

    abortCtrl = new AbortController();
    setStreamingState(true);

    let fullReply = '';
    let servedModel = requestedModel;

    fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey,
        'HTTP-Referer': (global.location && global.location.origin && global.location.origin !== 'null') ? global.location.origin : 'https://solstice-study.local',
        'X-Title': 'Focus Study Timer'
      },
      body: JSON.stringify(payload),
      signal: abortCtrl.signal
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (errBody) {
          let detail = 'HTTP ' + res.status;
          try {
            const parsed = JSON.parse(errBody);
            if (parsed.error && parsed.error.message) detail = parsed.error.message;
          } catch (e) {}
          throw new Error(detail + ' (requested model: ' + requestedModel + ')');
        });
      }

      if (!res.body || !res.body.getReader) {
        return res.json().then(function (data) {
          if (data.model) servedModel = data.model;
          const msg = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
          fullReply = msg;
          aiBubble.innerHTML = '<div class="chat-msg-meta"><span>' + Solstice.Workspace.escapeHtml(servedModel) + '</span></div>' + renderMarkdown(fullReply);
        });
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      function pump() {
        return reader.read().then(function (chunk) {
          if (chunk.done) return;
          buffer += decoder.decode(chunk.value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line.startsWith('data:')) continue;
            const dataStr = line.slice(5).trim();
            if (!dataStr || dataStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.model) servedModel = parsed.model;
              const delta = parsed.choices && parsed.choices[0] && parsed.choices[0].delta;
              if (delta && delta.content) {
                fullReply += delta.content;
                aiBubble.innerHTML = '<div class="chat-msg-meta"><span>' + Solstice.Workspace.escapeHtml(servedModel) + '</span></div>' + renderMarkdown(fullReply);
                if (box) box.scrollTop = box.scrollHeight;
              }
            } catch (e) {
              // Ignore partial SSE comment frames
            }
          }
          return pump();
        });
      }

      return pump();
    }).then(function () {
      if (fullReply.trim()) {
        Solstice.Storage.updateSection('ai', function (a) {
          a.messages.push({ role: 'assistant', content: fullReply, model: servedModel });
          if (a.messages.length > 30) a.messages = a.messages.slice(-30);
        });
        global.dispatchEvent(new CustomEvent('solstice:ai-message'));
      } else {
        aiBubble.innerHTML = '<p style="opacity:0.75;">(No response text received.)</p>';
      }
    }).catch(function (err) {
      if (err && err.name === 'AbortError') {
        if (fullReply.trim()) {
          Solstice.Storage.updateSection('ai', function (a) {
            a.messages.push({ role: 'assistant', content: fullReply + '\n\n*(stopped)*', model: servedModel });
          });
          aiBubble.innerHTML = '<div class="chat-msg-meta"><span>' + Solstice.Workspace.escapeHtml(servedModel) + '</span></div>' + renderMarkdown(fullReply + '\n\n*(stopped)*');
        } else {
          aiBubble.remove();
        }
      } else {
        aiBubble.innerHTML = '<p><strong>OpenRouter Error:</strong> ' + Solstice.Workspace.escapeHtml((err && err.message) || 'Could not reach OpenRouter.') + '</p>';
      }
    }).finally(function () {
      abortCtrl = null;
      setStreamingState(false);
    });
  }

  function askAboutWord(word, mode, shortDef) {
    const settings = Solstice.Storage.load().settings || {};
    if (settings.aiEnabled === false) return;
    Solstice.Workspace.openPanel('ai');
    let prompt = '';
    if (mode === 'zh') {
      prompt = '請用生動優雅的繁體中文精講英文單字 "' + word + '"' + (shortDef ? '（' + shortDef + '）' : '') + '：包含核心繁中釋義、語境細微差別、常見搭配，以及 2 句地道中英雙語例句。';
    } else if (mode === 'mnemonic') {
      prompt = 'Give me a vivid, unforgettable memory hook (mnemonic) and one short modern sentence for the word "' + word + '"' + (shortDef ? ' (' + shortDef + ')' : '') + '.';
    } else if (mode === 'context') {
      prompt = 'Show 2 nuanced real-world example sentences for "' + word + '" (academic & conversational), plus a brief note on common collocations and how to translate its feel cleanly.';
    } else {
      prompt = 'Explain the etymology, subtle nuance, and closely related words (with how they differ) for "' + word + '"' + (shortDef ? ' (' + shortDef + ')' : '') + '.';
    }

    const input = document.getElementById('ai-input');
    if (Solstice.Storage.getApiKey()) {
      sendPrompt(prompt);
    } else {
      if (input) input.value = prompt;
      toggleSettings(true);
      Solstice.Workspace.showToast('✦', 'Ready for OpenRouter', 'Paste your OpenRouter API key to send this Lexicon deep-dive.');
    }
  }

  function init() {
    const aiState = Solstice.Storage.load().ai;
    const keyInp = document.getElementById('openrouter-key-input');
    const modelSel = document.getElementById('openrouter-model-select');
    const customInp = document.getElementById('openrouter-custom-model');
    const ctxCheck = document.getElementById('ai-share-context');

    if (keyInp) {
      keyInp.value = Solstice.Storage.getApiKey();
      keyInp.addEventListener('change', function () {
        Solstice.Storage.setApiKey(keyInp.value);
        updateKeyStatusBadge();
      });
    }
    if (modelSel) {
      modelSel.value = aiState.model || 'google/gemini-2.5-flash';
      if (customInp) {
        customInp.value = aiState.customModel || '';
        customInp.classList.toggle('hidden', modelSel.value !== 'custom');
        customInp.addEventListener('input', function () {
          Solstice.Storage.updateSection('ai', function (a) {
            a.model = 'custom';
            a.customModel = customInp.value.trim();
          });
          if (!isStreaming) renderMessages();
        });
      }
      modelSel.addEventListener('change', function () {
        if (customInp) customInp.classList.toggle('hidden', modelSel.value !== 'custom');
        Solstice.Storage.updateSection('ai', function (a) {
          a.model = modelSel.value;
          if (customInp) a.customModel = customInp.value.trim();
        });
        if (!isStreaming) renderMessages();
      });
    }
    if (ctxCheck) {
      ctxCheck.checked = aiState.shareContext !== false;
      ctxCheck.addEventListener('change', function () {
        Solstice.Storage.updateSection('ai', function (a) { a.shareContext = ctxCheck.checked; });
      });
    }

    updateKeyStatusBadge();
    renderMessages();

    // Settings drawer actions
    const gearBtn = document.getElementById('btn-ai-settings');
    if (gearBtn) gearBtn.addEventListener('click', function () { toggleSettings(); });

    const visBtn = document.getElementById('btn-toggle-key-vis');
    if (visBtn && keyInp) {
      visBtn.addEventListener('click', function () {
        const isPass = keyInp.type === 'password';
        keyInp.type = isPass ? 'text' : 'password';
        visBtn.textContent = isPass ? 'Hide' : 'Show';
      });
    }

    const saveBtn = document.getElementById('btn-save-ai-settings');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        if (keyInp) Solstice.Storage.setApiKey(keyInp.value);
        Solstice.Storage.updateSection('ai', function (a) {
          a.model = modelSel ? modelSel.value : 'google/gemini-2.5-flash';
          a.customModel = customInp ? customInp.value.trim() : '';
          a.shareContext = ctxCheck ? ctxCheck.checked : true;
        });
        updateKeyStatusBadge();
        toggleSettings(false);
        renderMessages();
        Solstice.Workspace.showToast('✦', 'AI Settings Saved', 'Model: ' + getActiveModel());
      });
    }

    const clearKeyBtn = document.getElementById('btn-clear-ai-key');
    if (clearKeyBtn) {
      clearKeyBtn.addEventListener('click', function () {
        Solstice.Storage.clearApiKey();
        if (keyInp) keyInp.value = '';
        updateKeyStatusBadge();
        renderMessages();
        Solstice.Workspace.showToast('🔑', 'API Key Cleared', 'Removed from browser localStorage.');
      });
    }

    const clearChatBtn = document.getElementById('btn-ai-clear');
    if (clearChatBtn) {
      clearChatBtn.addEventListener('click', function () {
        Solstice.Storage.updateSection('ai', function (a) { a.messages = []; });
        renderMessages();
      });
    }

    // Composer & quick prompts
    const form = document.getElementById('ai-composer');
    const textarea = document.getElementById('ai-input');
    const stopBtn = document.getElementById('btn-ai-stop');

    if (form && textarea) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const val = textarea.value;
        textarea.value = '';
        textarea.style.height = 'auto';
        sendPrompt(val);
      });

      textarea.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      });

      textarea.addEventListener('input', function () {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(96, textarea.scrollHeight) + 'px';
      });
    }

    if (stopBtn) {
      stopBtn.addEventListener('click', function () {
        if (abortCtrl) abortCtrl.abort();
      });
    }

    const quickRow = document.getElementById('ai-quick-prompts');
    if (quickRow) {
      quickRow.addEventListener('click', function (e) {
        const chip = e.target.closest('[data-prompt]');
        if (chip) sendPrompt(chip.dataset.prompt);
      });
    }

    // Re-harmonize welcome banner whenever atmosphere changes
    global.addEventListener('solstice:atmosphere-change', function () {
      if (!isStreaming) renderMessages();
    });
  }

  Solstice.AIChat = {
    init: init,
    sendPrompt: sendPrompt,
    askAboutWord: askAboutWord
  };
})(window);
