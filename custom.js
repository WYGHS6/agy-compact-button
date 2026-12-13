/**
 * user/custom.js — 用户/对方 Agent 专属前端扩展钩子
 * 功能：在输入框底栏右侧（“极速模式”左侧）挂载「压缩」按钮，
 *       悬停显示小浮框「（压缩上下文）」，点击自动唤起斜杠菜单选中 /compact 胶囊并提交。
 */
(function () {
  if (typeof window.__ag_user_custom_cleanup === 'function') {
    try {
      window.__ag_user_custom_cleanup();
    } catch (e) {}
  }

  const BTN_ATTR = 'data-ag-compact-btn';
  const HIDDEN_STEP_ATTR = 'data-ag-compact-hidden';
  const DIVIDER_ATTR = 'data-ag-compact-divider';
  const TT_ID = 'ag-compact-ctx-tooltip';
  const TOAST_ID = 'ag-compact-ctx-toast';
  const TT_TEXT = '（压缩上下文）';
  const TT_COMPACTED_TEXT = '（本轮已压缩上下文，点击可再次压缩）';
  let disposed = false;
  let rafId = 0;
  let stepTimers = [];
  let toastHideTimer = 0;
  let monitorTimer = 0;
  let initialScanDone = false;
  const seenCompactSteps = new WeakSet();

  function clearStepTimers() {
    while (stepTimers.length > 0) {
      clearTimeout(stepTimers.pop());
    }
  }

  function clearMonitorTimer() {
    if (monitorTimer) {
      clearInterval(monitorTimer);
      monitorTimer = 0;
    }
  }

  function parseTokenCount(raw) {
    const m = String(raw || '').trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*([kKmM]?)$/);
    if (!m) return NaN;
    const val = parseFloat(m[1]);
    const unit = (m[2] || '').toLowerCase();
    if (unit === 'k') return val * 1000;
    if (unit === 'm') return val * 1000000;
    return val;
  }

  function isCtxCompactedSinceLastCall(box) {
    const ctxBtn =
      (box && box.querySelector('button[data-testid="context-usage-indicator"]')) ||
      document.querySelector('button[data-testid="context-usage-indicator"]');
    const aria = ctxBtn ? String(ctxBtn.getAttribute('aria-label') || '') : '';
    return /已压缩|compacted/i.test(aria);
  }

  function readCtxMetrics(box) {
    const compacted = isCtxCompactedSinceLastCall(box);
    const pill =
      (box && box.querySelector('[data-ag-metrics-pill="1"], .ag-live-metrics-pill, #ag-live-metrics-pill')) ||
      document.querySelector('[data-ag-metrics-pill="1"], .ag-live-metrics-pill, #ag-live-metrics-pill');
    if (pill) {
      const text = String(pill.textContent || '');
      const m = text.match(/Ctx\s+([0-9.]+[kKmM]?)\s*\/\s*([0-9.]+[kKmM]?)\s*\((\d+(?:\.\d+)?)%\)/i);
      if (m) {
        return {
          usedRaw: m[1],
          maxRaw: m[2],
          tokens: parseTokenCount(m[1]),
          pct: parseFloat(m[3]),
          pctText: m[3] + '%',
          compacted
        };
      }
      const m2 = text.match(/([0-9.]+)\s*([kKmM]?)\s*\/\s*([0-9.]+)\s*([kKmM])/i);
      if (m2) {
        const maxTok = parseTokenCount(m2[3] + m2[4]);
        const usedTok = parseTokenCount(m2[1] + (m2[2] || m2[4]));
        if (Number.isFinite(usedTok) && Number.isFinite(maxTok) && maxTok > 0) {
          const pct = Math.round((usedTok / maxTok) * 1000) / 10;
          return {
            usedRaw: m2[1] + (m2[2] || m2[4]),
            maxRaw: m2[3] + m2[4],
            tokens: usedTok,
            pct,
            pctText: (Number.isInteger(pct) ? String(pct) : pct.toFixed(1)) + '%',
            compacted
          };
        }
      }
    }
    const ctxBtn =
      (box && box.querySelector('button[data-testid="context-usage-indicator"]')) ||
      document.querySelector('button[data-testid="context-usage-indicator"]');
    const aria = ctxBtn ? String(ctxBtn.getAttribute('aria-label') || '') : '';
    const m3 = aria.match(/(\d+(?:\.\d+)?)%/);
    if (!m3) return null;
    return {
      usedRaw: '',
      maxRaw: '',
      tokens: NaN,
      pct: parseFloat(m3[1]),
      pctText: m3[1] + '%',
      compacted
    };
  }

  function ensureToast() {
    if (!document.body) return null;
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.setAttribute('data-ag-token-ui', '1');
      const dot = document.createElement('span');
      dot.className = 'ag-toast-dot';
      const label = document.createElement('span');
      label.className = 'ag-toast-text';
      toast.appendChild(dot);
      toast.appendChild(label);
      document.body.appendChild(toast);
    }
    return toast;
  }

  function positionToast(toast) {
    const el = toast || document.getElementById(TOAST_ID);
    if (!el) return;
    const anchor =
      document.querySelector('[id="antigravity.agentSidePanelInputBox"]') ||
      document.querySelector('[data-testid="agent-input-box"]') ||
      document.querySelector('[' + DIVIDER_ATTR + '="1"]');
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      if (rect.width > 0) {
        el.style.left = Math.round(rect.left + rect.width / 2) + 'px';
        return;
      }
    }
    el.style.left = '';
  }

  function showToast(state, message, durationMs) {
    if (disposed) return;
    const toast = ensureToast();
    if (!toast) return;
    if (toastHideTimer) {
      clearTimeout(toastHideTimer);
      toastHideTimer = 0;
    }
    toast.setAttribute('data-state', state || 'info');
    const label = toast.querySelector('.ag-toast-text');
    if (label) label.textContent = message;
    positionToast(toast);
    toast.setAttribute('data-visible', '1');
    if (durationMs && durationMs > 0) {
      toastHideTimer = setTimeout(() => {
        toastHideTimer = 0;
        const el = document.getElementById(TOAST_ID);
        if (el) el.removeAttribute('data-visible');
      }, durationMs);
    }
  }

  function extractCompactRetryCount(resp) {
    if (!resp) return 0;
    const clone = resp.cloneNode(true);
    clone.querySelectorAll('.sr-only, button, [role="button"], svg').forEach((n) => n.remove());
    const raw = String(clone.textContent || '');
    const idMatches = raw.match(/Error\s*ID\s*[:：]\s*[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:-\d+)?/gi);
    if (idMatches && idMatches.length > 0) return idMatches.length;
    const msgMatches = raw.match(/Agent\s*(?:因错误已终止执行|terminated\s*due\s*to\s*error|execution\s*terminated\s*due\s*to\s*error)/gi);
    return msgMatches ? msgMatches.length : 0;
  }

  function countCompactRetryErrors(turnWrap) {
    if (!turnWrap) return 0;
    return extractCompactRetryCount(turnWrap.querySelector('[data-testid="agent-response"]'));
  }

  function isEmptyOrCompactResponse(turnWrap) {
    if (!turnWrap) return false;
    const resp = turnWrap.querySelector('[data-testid="agent-response"]');
    if (!resp) return true;
    const cards = resp.querySelector('[data-testid="turn-cards-container"]');
    if (cards && cards.children.length > 0) return false;
    if (resp.querySelector('pre, table, img')) return false;
    if (resp.querySelector('[data-testid="planner-response-text"], [data-testid="worked-for-collapsible"]')) return false;
    const btns = resp.querySelectorAll('button');
    for (let i = 0; i < btns.length; i++) {
      const bt = String(btns[i].textContent || '').trim();
      if (/^(重试|Retry|Try again|再试一次)$/i.test(bt)) return false;
    }
    const clone = resp.cloneNode(true);
    clone.querySelectorAll('.sr-only, button, [role="button"], svg').forEach((n) => n.remove());
    const text = String(clone.textContent || '')
      .replace(/(刚刚|几秒前|\d+\s*(秒|分钟|小时|天)前|just now|\d+\s*[smhd]\s*ago)/gi, ' ')
      .replace(/Agent\s*因错误已终止执行[。.]?/gi, ' ')
      .replace(/Agent\s*terminated\s*due\s*to\s*error[。.]?/gi, ' ')
      .replace(/Agent\s*execution\s*terminated\s*due\s*to\s*error[。.]?/gi, ' ')
      .replace(/Error\s*ID\s*[:：]\s*[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:-\d+)?/gi, ' ')
      .replace(/\s+/g, '')
      .trim();
    return text.length === 0;
  }

  function extractCompactTimeLabel(step) {
    if (!step) return '';
    const txt = String(step.textContent || '');
    const m = txt.match(/(刚刚|几秒前|\d+\s*(?:秒|分钟|小时|天)前|just now|\d+\s*[smhd]\s*ago)/i);
    return m ? m[1].trim() : '';
  }

  function syncCompactDivider(turnWrap, step) {
    if (!turnWrap || !turnWrap.parentElement) return;
    const timeLabel = extractCompactTimeLabel(step);
    const labelText = timeLabel ? '上下文已压缩 · ' + timeLabel : '上下文已压缩';
    const retryCount = countCompactRetryErrors(turnWrap);
    const retryTitle = retryCount > 0 ? '压缩中途出现 ' + retryCount + ' 次瞬时中断，已自动重试完成' : '';
    let divider = turnWrap.previousElementSibling;
    let pill = null;
    if (!divider || !divider.hasAttribute(DIVIDER_ATTR)) {
      divider = document.createElement('div');
      divider.className = 'ag-compact-divider';
      divider.setAttribute(DIVIDER_ATTR, '1');
      divider.setAttribute('data-ag-token-ui', '1');
      pill = document.createElement('span');
      pill.className = 'ag-compact-divider-pill';
      pill.textContent = labelText;
      divider.appendChild(pill);
      turnWrap.parentElement.insertBefore(divider, turnWrap);
    } else {
      pill = divider.querySelector('.ag-compact-divider-pill');
      if (pill && pill.textContent !== labelText) {
        pill.textContent = labelText;
      }
    }
    if (pill) {
      if (retryTitle) {
        if (pill.getAttribute('title') !== retryTitle) {
          pill.setAttribute('title', retryTitle);
        }
      } else if (pill.hasAttribute('title')) {
        pill.removeAttribute('title');
      }
    }
  }

  function cleanupOrphanDividers() {
    const dividers = document.querySelectorAll('[' + DIVIDER_ATTR + '="1"]');
    for (let i = 0; i < dividers.length; i++) {
      const div = dividers[i];
      const next = div.nextElementSibling;
      if (!next || !next.hasAttribute(HIDDEN_STEP_ATTR)) {
        div.remove();
      }
    }
  }

  function updateCompactButtonState(isLatestCompacted) {
    const btns = document.querySelectorAll('[' + BTN_ATTR + '="1"]');
    for (let i = 0; i < btns.length; i++) {
      const btn = btns[i];
      if (isLatestCompacted) {
        if (btn.getAttribute('data-compacted') !== '1') {
          btn.setAttribute('data-compacted', '1');
        }
        if (btn.textContent !== '已压缩') {
          btn.textContent = '已压缩';
        }
        if (btn.getAttribute('aria-label') !== '本轮已压缩上下文') {
          btn.setAttribute('aria-label', '本轮已压缩上下文');
        }
      } else {
        if (btn.hasAttribute('data-compacted')) {
          btn.removeAttribute('data-compacted');
        }
        if (btn.textContent !== '压缩') {
          btn.textContent = '压缩';
        }
        if (btn.getAttribute('aria-label') !== '压缩上下文') {
          btn.setAttribute('aria-label', '压缩上下文');
        }
      }
    }
  }

  function hideCompactUserSteps() {
    if (disposed) return;
    const steps = document.querySelectorAll('[data-testid="user-input-step"]');
    let newlyTriggeredStep = null;
    let lastTurnWrap = null;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const turnWrap =
        step.closest('.flex.items-start') ||
        (step.closest('[data-testid="user-message"]') &&
          step.closest('[data-testid="user-message"]').parentElement);
      if (turnWrap) {
        lastTurnWrap = turnWrap;
      }

      const bubble = step.querySelector('[data-testid="user-message-bubble"]');
      const content = step.querySelector('[data-testid="user-message-content"]');
      if (!bubble || !content) continue;
      const txt = String(content.textContent || '').trim().toLowerCase();
      if ((txt === 'compact' || txt === '/compact') && bubble.children.length <= 1) {
        let isNewTrigger = false;
        if (!seenCompactSteps.has(step)) {
          seenCompactSteps.add(step);
          if (initialScanDone) {
            newlyTriggeredStep = step;
            isNewTrigger = true;
          }
        }
        let nextTurn = turnWrap ? turnWrap.nextElementSibling : null;
        while (nextTurn && nextTurn.hasAttribute(DIVIDER_ATTR)) {
          nextTurn = nextTurn.nextElementSibling;
        }
        const isLatestTurn = Boolean(turnWrap && !nextTurn);
        const stepText = String(step.textContent || '');
        const isHistorical = /\d+\s*(分钟|小时|天)前|\d+\s*[mhd]\s*ago/i.test(stepText);
        const isPendingCompact =
          isLatestTurn &&
          (Boolean(monitorTimer) || isGeneratingNow() || (isNewTrigger && !isHistorical));

        if (isPendingCompact) {
          if (turnWrap && turnWrap.hasAttribute(HIDDEN_STEP_ATTR)) {
            turnWrap.removeAttribute(HIDDEN_STEP_ATTR);
          }
          if (!step.hasAttribute(HIDDEN_STEP_ATTR)) {
            step.setAttribute(HIDDEN_STEP_ATTR, '1');
          }
        } else if (turnWrap && isEmptyOrCompactResponse(turnWrap)) {
          if (!turnWrap.hasAttribute(HIDDEN_STEP_ATTR)) {
            turnWrap.setAttribute(HIDDEN_STEP_ATTR, '1');
          }
          if (step.hasAttribute(HIDDEN_STEP_ATTR)) {
            step.removeAttribute(HIDDEN_STEP_ATTR);
          }
          syncCompactDivider(turnWrap, step);
        } else if (!step.hasAttribute(HIDDEN_STEP_ATTR)) {
          step.setAttribute(HIDDEN_STEP_ATTR, '1');
        }
      }
    }

    cleanupOrphanDividers();

    let isLatestCompacted = false;
    if (lastTurnWrap && lastTurnWrap.hasAttribute(HIDDEN_STEP_ATTR)) {
      let next = lastTurnWrap.nextElementSibling;
      while (next && next.hasAttribute(DIVIDER_ATTR)) {
        next = next.nextElementSibling;
      }
      isLatestCompacted = !next;
    }
    updateCompactButtonState(isLatestCompacted);

    if (newlyTriggeredStep && !monitorTimer) {
      const stepText = String(newlyTriggeredStep.textContent || '');
      const isHistorical = /\d+\s*(分钟|小时|天)前|\d+\s*[mhd]\s*ago/i.test(stepText);
      const turnWrap = newlyTriggeredStep.closest('.flex.items-start');
      const isLatestTurn = turnWrap && !turnWrap.nextElementSibling;
      if (!isHistorical && isLatestTurn) {
        const box = document.querySelector('[id="antigravity.agentSidePanelInputBox"]');
        const before = readCtxMetrics(box);
        showToast('loading', '正在压缩上下文…', 0);
        startCompactMonitor(box, before);
      }
    }
  }

  function findFooterRow(box) {
    if (!box || !box.querySelector) return null;
    const directFooter = box.querySelector('.agy-composer-footer');
    if (directFooter && directFooter.children.length >= 2) {
      return directFooter;
    }
    const rows = box.querySelectorAll('div.flex.w-full.items-center.justify-between');
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (r.getAttribute('data-testid') === 'input-box-bottom-toolbar') continue;
      if (r.querySelector('[data-testid="model-selector-trigger"], [data-testid="send-button"]')) {
        return r;
      }
    }
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (r.getAttribute('data-testid') !== 'input-box-bottom-toolbar') return r;
    }
    return directFooter || null;
  }

  function ensureTooltip() {
    if (!document.body) return null;
    let tt = document.getElementById(TT_ID);
    if (!tt) {
      tt = document.createElement('div');
      tt.id = TT_ID;
      tt.setAttribute('data-ag-token-ui', '1');
      tt.textContent = TT_TEXT;
      document.body.appendChild(tt);
    } else if (tt.textContent !== TT_TEXT) {
      tt.textContent = TT_TEXT;
    }
    return tt;
  }

  function showTooltip(btn, text) {
    if (disposed || !btn || !btn.isConnected) return;
    const tt = ensureTooltip();
    if (!tt) return;
    const defaultText = btn.getAttribute('data-compacted') === '1' ? TT_COMPACTED_TEXT : TT_TEXT;
    tt.textContent = text || defaultText;
    const rect = btn.getBoundingClientRect();
    if (rect.width <= 0 && rect.height <= 0) return;
    tt.style.left = Math.round(rect.left + rect.width / 2) + 'px';
    tt.style.bottom = Math.max(8, Math.round(window.innerHeight - rect.top + 6)) + 'px';
    tt.setAttribute('data-visible', '1');
  }

  function hideTooltip() {
    const tt = document.getElementById(TT_ID);
    if (tt) {
      tt.removeAttribute('data-visible');
    }
  }

  function isGeneratingNow(box) {
    const sel =
      'button[data-testid="input-cancel-button"], ' +
      'button[data-testid="cancel-button"], ' +
      'button[data-testid="stop-button"], ' +
      'button[aria-label*="Stop"], ' +
      'button[aria-label*="停止"]';
    return Boolean((box && box.querySelector(sel)) || document.querySelector(sel));
  }

  function hasLatestCompactTurnSettled() {
    const steps = document.querySelectorAll('[data-testid="user-input-step"]');
    if (!steps || steps.length === 0) return false;
    const lastStep = steps[steps.length - 1];
    const content = lastStep.querySelector('[data-testid="user-message-content"]');
    const txt = content ? String(content.textContent || '').trim().toLowerCase() : '';
    if (txt !== 'compact' && txt !== '/compact') return false;
    const turnWrap =
      lastStep.closest('.flex.items-start') ||
      (lastStep.closest('[data-testid="user-message"]') &&
        lastStep.closest('[data-testid="user-message"]').parentElement);
    if (!turnWrap) return false;
    let nextTurn = turnWrap.nextElementSibling;
    while (nextTurn && nextTurn.hasAttribute(DIVIDER_ATTR)) {
      nextTurn = nextTurn.nextElementSibling;
    }
    if (nextTurn) return false;
    if (!isEmptyOrCompactResponse(turnWrap)) return false;
    return Boolean(extractCompactTimeLabel(lastStep));
  }

  function startCompactMonitor(box, before) {
    clearMonitorTimer();
    const startAt = Date.now();
    const maxStartWaitMs = 20000;
    const maxRunWaitMs = 180000;
    const settleDelayMs = 2600;
    const fastSettleDelayMs = 900;
    const beforeCompacted = before ? Boolean(before.compacted) : isCtxCompactedSinceLastCall(box);
    let hasStartedGenerating = isGeneratingNow(box);
    let finishedAt = 0;

    monitorTimer = setInterval(() => {
      if (disposed) {
        clearMonitorTimer();
        return;
      }
      hideCompactUserSteps();
      const after = readCtxMetrics(box);
      const nowCompacted = after ? Boolean(after.compacted) : isCtxCompactedSinceLastCall(box);
      const elapsed = Date.now() - startAt;
      const running = isGeneratingNow(box);
      const turnSettled = hasLatestCompactTurnSettled();

      const tokenDropped =
        before &&
        after &&
        Number.isFinite(before.tokens) &&
        Number.isFinite(after.tokens) &&
        after.tokens < before.tokens * 0.85;
      const pctDropped =
        before &&
        after &&
        Number.isFinite(before.pct) &&
        Number.isFinite(after.pct) &&
        after.pct <= before.pct - 3;
      const dropped = Boolean(tokenDropped || pctDropped);

      if (running) {
        hasStartedGenerating = true;
        finishedAt = 0;
        return;
      }

      if (dropped || (!beforeCompacted && nowCompacted)) {
        clearMonitorTimer();
        hideCompactUserSteps();
        if (dropped && before && after) {
          showToast('success', '上下文压缩成功（' + before.pctText + ' → ' + after.pctText + '）', 4500);
        } else {
          showToast('success', '上下文压缩已完成' + (after ? '（当前 ' + after.pctText + '）' : ''), 4500);
        }
        return;
      }

      if (hasStartedGenerating) {
        if (!finishedAt) {
          finishedAt = Date.now();
        }
        const neededWait = turnSettled ? fastSettleDelayMs : settleDelayMs;
        if (Date.now() - finishedAt >= neededWait) {
          clearMonitorTimer();
          hideCompactUserSteps();
          if (before && after && Number.isFinite(before.pct) && Number.isFinite(after.pct) && after.pct >= before.pct && !nowCompacted) {
            showToast('success', '上下文压缩已完成（Ctx 指标将在下轮对话刷新）', 4500);
          } else {
            showToast('success', '上下文压缩已完成' + (after ? '（当前 ' + after.pctText + '）' : ''), 4500);
          }
          return;
        }
      } else if (elapsed >= 1200 && turnSettled) {
        clearMonitorTimer();
        hideCompactUserSteps();
        showToast('success', '上下文压缩已完成' + (after ? '（当前 ' + after.pctText + '）' : ''), 4500);
        return;
      }

      const timeoutLimit = hasStartedGenerating ? maxRunWaitMs : maxStartWaitMs;
      if (elapsed >= timeoutLimit) {
        clearMonitorTimer();
        hideCompactUserSteps();
        const suffix = after ? '（当前 ' + after.pctText + '）' : '';
        if (turnSettled || (!before && after)) {
          showToast('success', '压缩指令已执行' + suffix, 4500);
        } else if (hasStartedGenerating) {
          showToast('warn', '压缩运行超时' + suffix, 5000);
        } else {
          showToast('warn', '压缩未启动或已超时' + suffix, 5000);
        }
      }
    }, 400);
  }

  function triggerCompactForBox(box) {
    if (!box) return;
    clearStepTimers();
    clearMonitorTimer();
    const editor = box.querySelector('[data-lexical-editor="true"], [contenteditable="true"], textarea');
    if (!editor) {
      showToast('error', '压缩触发失败：未找到输入框', 4000);
      return;
    }

    const before = readCtxMetrics(box);

    editor.focus();

    // 1. 先清空输入框内已有文本，防止多次点击拼接成 /compact/compact
    try {
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);
    } catch (e) {}

    // 2. 插入 /compact 唤起 Lexical 斜杠补全菜单 ([data-mention-menu])
    try {
      document.execCommand('insertText', false, '/compact');
    } catch (e) {}

    function findSendButton() {
      return box.querySelector(
        'button[data-testid="send-button"]:not([disabled]), ' +
        'button[data-testid="input-send-button"]:not([disabled]), ' +
        'button[data-testid*="send"]:not([disabled]):not(.ag-compact-ctx-btn), ' +
        'button[aria-label*="发送"]:not([disabled]), ' +
        'button[aria-label*="Send"]:not([disabled]), ' +
        '.agy-send-button:not([disabled])'
      );
    }

    function clickSendAndMonitor() {
      const sendBtn = findSendButton();
      if (sendBtn) {
        sendBtn.click();
        showToast('loading', '正在压缩上下文…', 0);
        startCompactMonitor(box, before);
        return true;
      }
      return false;
    }

    function dispatchSendWithRetry(tryCount) {
      if (disposed) return;
      if (clickSendAndMonitor()) return;
      if (tryCount < 15) {
        const tRetry = setTimeout(() => dispatchSendWithRetry(tryCount + 1), 45);
        stepTimers.push(tRetry);
        return;
      }
      // 兜底：尝试直接触发 Enter 提交
      try {
        editor.focus();
        editor.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true,
          cancelable: true
        }));
        showToast('loading', '正在压缩上下文…', 0);
        startCompactMonitor(box, before);
      } catch (e) {
        showToast('error', '压缩触发失败：未找到可用发送按钮', 4000);
      }
    }

    function findCompactPill() {
      return box.querySelector(
        '[data-uri="slashCommand:compact"], [data-beautiful-mention="/compact"], [data-uri*="compact"]'
      );
    }

    function waitPillAndSend(tryCount) {
      if (disposed) return;
      if (findCompactPill()) {
        dispatchSendWithRetry(0);
        return;
      }
      if (tryCount < 12) {
        const tPill = setTimeout(() => waitPillAndSend(tryCount + 1), 45);
        stepTimers.push(tPill);
      } else {
        showToast('error', '压缩触发失败：未生成 /compact 胶囊', 4000);
      }
    }

    // 3. 轮询等待斜杠菜单渲染并点击内层 [data-testid="menu-option-label"]（触发 React onClickCapture 转换为胶囊节点）
    let attempts = 0;
    function pollAndSelectOption() {
      if (disposed) return;
      attempts++;

      // 如果已经转换成 /compact 胶囊节点，直接重试点击发送
      if (findCompactPill()) {
        dispatchSendWithRetry(0);
        return;
      }

      const labels = document.querySelectorAll(
        '[data-mention-menu] [data-testid="menu-option-label"], #typeahead-menu [data-testid="menu-option-label"], [role="listbox"] [data-testid="menu-option-label"]'
      );
      let targetLabel = null;
      for (let i = 0; i < labels.length; i++) {
        const txt = String(labels[i].textContent || '').trim().toLowerCase();
        if (txt === 'compact' || txt === '/compact') {
          targetLabel = labels[i];
          break;
        }
      }

      if (targetLabel) {
        // 点击内层节点以触发 React 选中并转为胶囊
        targetLabel.click();
        const tSend = setTimeout(() => waitPillAndSend(0), 60);
        stepTimers.push(tSend);
        return;
      }

      if (attempts < 18) {
        const tNext = setTimeout(pollAndSelectOption, 35);
        stepTimers.push(tNext);
      } else {
        showToast('error', '压缩触发失败：未找到 /compact 选项', 4000);
      }
    }

    const t0 = setTimeout(pollAndSelectOption, 40);
    stepTimers.push(t0);
  }

  function createCompactButton(box) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ag-compact-ctx-btn';
    btn.setAttribute(BTN_ATTR, '1');
    btn.setAttribute('data-ag-token-ui', '1');
    btn.setAttribute('aria-label', '压缩上下文');
    btn.textContent = '压缩';

    btn.addEventListener('mouseenter', () => showTooltip(btn));
    btn.addEventListener('mouseleave', hideTooltip);
    btn.addEventListener('blur', hideTooltip);
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      hideTooltip();
    });
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      hideTooltip();
      triggerCompactForBox(box);
    });

    return btn;
  }

  function syncCompactButtons() {
    if (disposed) return;
    const boxes = document.querySelectorAll('[id="antigravity.agentSidePanelInputBox"]');
    let mountedNew = false;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const footerRow = findFooterRow(box);
      if (!footerRow || footerRow.children.length < 2) continue;
      const rightGroup = footerRow.children[1];
      if (!rightGroup) continue;

      let btn = rightGroup.querySelector('[' + BTN_ATTR + '="1"]');
      if (!btn) {
        btn = createCompactButton(box);
        rightGroup.insertBefore(btn, rightGroup.firstChild);
        mountedNew = true;
      } else if (rightGroup.firstElementChild !== btn) {
        rightGroup.insertBefore(btn, rightGroup.firstChild);
      }
    }
    if (mountedNew && typeof ctx !== 'undefined' && ctx && typeof ctx.ensureMetricsPill === 'function') {
      try {
        ctx.ensureMetricsPill(true);
      } catch (e) {}
    }
  }

  function scheduleSync() {
    if (disposed || rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      syncCompactButtons();
      hideCompactUserSteps();
    });
  }

  syncCompactButtons();
  hideCompactUserSteps();
  initialScanDone = true;

  const observer =
    typeof MutationObserver !== 'undefined' && document.body
      ? new MutationObserver((mutations) => {
          for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            if (m.type !== 'childList') continue;
            const t = m.target;
            if (
              t instanceof Element &&
              (t.hasAttribute(BTN_ATTR) ||
                t.hasAttribute(DIVIDER_ATTR) ||
                t.closest('[' + DIVIDER_ATTR + '="1"]') ||
                t.id === TT_ID ||
                t.id === TOAST_ID ||
                t.closest('#' + TOAST_ID) ||
                t.hasAttribute('data-ag-metrics-pill'))
            ) {
              continue;
            }
            scheduleSync();
            break;
          }
        })
      : null;

  if (observer && document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function onWindowResize() {
    const toast = document.getElementById(TOAST_ID);
    if (toast && toast.getAttribute('data-visible') === '1') {
      positionToast(toast);
    }
  }

  window.addEventListener('resize', onWindowResize);

  function cleanupAll() {
    if (disposed) return;
    disposed = true;
    window.removeEventListener('resize', onWindowResize);
    if (observer) observer.disconnect();
    if (rafId) cancelAnimationFrame(rafId);
    clearStepTimers();
    clearMonitorTimer();
    if (toastHideTimer) {
      clearTimeout(toastHideTimer);
      toastHideTimer = 0;
    }
    hideTooltip();
    const tt = document.getElementById(TT_ID);
    if (tt) tt.remove();
    const toast = document.getElementById(TOAST_ID);
    if (toast) toast.remove();
    document.querySelectorAll('[' + DIVIDER_ATTR + '="1"]').forEach((el) => el.remove());
    document.querySelectorAll('[' + HIDDEN_STEP_ATTR + '="1"]').forEach((el) => {
      el.removeAttribute(HIDDEN_STEP_ATTR);
    });
    document.querySelectorAll('[' + BTN_ATTR + '="1"]').forEach((el) => el.remove());
  }

  window.__ag_user_custom_cleanup = cleanupAll;

  if (typeof ctx !== 'undefined' && ctx && typeof ctx.onCleanup === 'function') {
    ctx.onCleanup(cleanupAll);
  }
})();
