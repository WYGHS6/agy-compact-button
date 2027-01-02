;((host)=>{
  'use strict';
  const {id,version,cleanup,style}={
  "id": "agy-compact-button",
  "version": "2.1.0",
  "cleanup": "__ag_compact_btn_cleanup",
  "style": "ag-compact-btn-style"
};
  const registry=window.__agyPublicPluginsV1 ||= Object.create(null);
  const owner=host && typeof host.onCleanup==='function'?'theme':'native';
  const prev=registry[id];
  if(owner==='native'&&prev?.alive?.()&&prev.owner==='theme')return;
  if (prev?.dispose) prev.dispose();
  if(id==='agy-selection-translate'&&typeof window.__ag_translate_cleanup==='function'){
    window.__ag_translate_cleanup();
    delete window.__ag_translate_cleanup;
  }
  const subscriptions=new Set();
  const scoped=Object.create(host||null);
  Object.defineProperty(scoped,'onCleanup',{value:fn=>{if(typeof fn==='function')subscriptions.add(fn)}});
  let fn,dead=false;
  const entry={owner,version,alive:()=>!dead&&registry[id]===entry&&window[cleanup]===dispose,dispose};
  function dispose(){
    if(dead)return;
    dead=true;
    if(registry[id]!==entry)return;
    try{
      for(const cb of subscriptions)try{cb()}catch{}
      if(fn&&!subscriptions.has(fn))fn();
    }finally{
      subscriptions.clear();
      if(window[cleanup]===dispose)delete window[cleanup];
      if(owner==='native')document.getElementById(style)?.remove();
      if(registry[id]===entry)delete registry[id];
    }
  }
  registry[id]=entry;
  try{
    ((ctx)=>{
/* AGY 一键压缩 2.1.0 */
(function () {
  'use strict';
  if (typeof window.__ag_compact_btn_cleanup === 'function') window.__ag_compact_btn_cleanup();
  const bridge = window.__agyComposerV1 ||= { owner: null };
  const BTN_ATTR = 'data-ag-compact-btn';
  const DIVIDER_ATTR = 'data-ag-compact-divider';
  const TT_ID = 'ag-compact-ctx-tooltip';
  const TOAST_ID = 'ag-compact-ctx-toast';
  const BOX = '[id="antigravity.agentSidePanelInputBox"]';
  const EDITOR = '[data-lexical-editor="true"], [contenteditable="true"], textarea';
  const PILL = '[data-uri="slashCommand:compact"], [data-beautiful-mention="/compact"]';
  const SEND = 'button[data-testid="send-button"], button[data-testid="input-send-button"], button.agy-send-button, button[aria-label="发送"], button[aria-label="Send"]';
  const STOP = 'button[data-testid="input-cancel-button"], button[data-testid="cancel-button"], button[data-testid="stop-button"], button[aria-label*="Stop generating"], button[aria-label*="停止生成"]';
  const STEP = '[data-testid="user-input-step"]';
  const COMPACT_INSTRUCTION = '保留任务目标、关键决定及原因、改动文件与位置、已验证结果、未验证项、剩余风险和下一步';
  const composing = new WeakSet();
  const buttons = new Set();
  const confirmations = new Map();
  let disposed = false;
  let toastHideTimer = 0;
  let toastBox = null;
  let active = null;
  let monitor = null;
  let syncTimer = 0;
  function routeKey() {
    try {
      const sp = new URLSearchParams(location.search || '');
      const f = sp.get('focused') || sp.get('cascadeId') || '';
      return location.pathname + (f ? '|' + f.toLowerCase() : '');
    } catch { return location.pathname; }
  }
  let route = routeKey();
  let menuAnchor = null;
  let menuRoute = route;

  function visible(el) {
    return !!el && el.isConnected && !el.closest('[hidden], [aria-hidden="true"], [inert]') && el.getClientRects().length > 0;
  }

  function unique(root, selector) {
    const nodes = Array.from(root.querySelectorAll(selector)).filter(visible);
    return nodes.length === 1 ? nodes[0] : null;
  }

  function currentEditor(box) {
    const lexical = unique(box, '[data-lexical-editor="true"]');
    return lexical || unique(box, EDITOR);
  }

  function normalize(raw) {
    return String(raw ?? '').replace(/[\u200B\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
  }

  function readText(editor) {
    return normalize(typeof editor.value === 'string' ? editor.value : editor.innerText || editor.textContent);
  }

  function hasPending(box, editor) {
    return !!(bridge.hasPendingPaste?.() || box.matches('[data-ag-has-paste-chips="1"]') ||
      box.querySelector('[data-ag-has-paste-chips="1"], [data-testid*="attachment-chip"], [data-testid*="file-chip"], [data-testid*="image-preview"], [data-testid="attachment"], [data-testid="attachment-preview"]') ||
      editor.querySelector('img, video, audio, [data-attachment-id]'));
  }

  function paneRoot(box) {
    return box?.closest?.('[data-testid="side-question-tab-content"], [data-media-drop-scope="subpane"], [data-testid="conversation-view"]') || document;
  }
  function generating(box) {
    const scope = paneRoot(box);
    return Array.from(box.querySelectorAll(STOP)).some(visible) || Array.from(scope.querySelectorAll(STOP)).some(visible);
  }

  function notify(box, state, text) {
    toastBox = box;
    showToast(state, text, 4000);
  }

  function ensureToast() {
    if (!document.body) return null;
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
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
    const liveBox = toastBox && toastBox.isConnected ? toastBox : document.querySelector(BOX);
    const anchor = liveBox?.querySelector('.surface-composer-card') || liveBox;
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      if (rect.width > 0 && rect.top > 0) {
        const half = Math.ceil(el.offsetWidth / 2) + 8;
        el.style.left = Math.max(half, Math.min(window.innerWidth - half, Math.round(rect.left + rect.width / 2))) + 'px';
        el.style.top = 'auto';
        el.style.bottom = Math.max(8, Math.round(window.innerHeight - rect.top + 14)) + 'px';
        return;
      }
    }
    el.style.left = '';
    el.style.top = 'auto';
    el.style.bottom = '';
  }

  let toastOriginPath = '';
  let toastPosRaf = 0;
  let toastRo = null;

  function stopToastTrack() {
    if (toastPosRaf) { cancelAnimationFrame(toastPosRaf); toastPosRaf = 0; }
    if (toastRo) { try { toastRo.disconnect(); } catch {} toastRo = null; }
  }

  function startToastTrack(toast) {
    stopToastTrack();
    if (disposed || !toast) return;
    if (typeof ResizeObserver === 'function') {
      toastRo = new ResizeObserver(() => {
        const el = document.getElementById(TOAST_ID);
        if (!el || el.getAttribute('data-visible') !== '1') return stopToastTrack();
        positionToast(el);
      });
      const conv = document.querySelector('[data-testid="conversation-view"]');
      if (conv) try { toastRo.observe(conv); } catch {}
      if (toastBox && toastBox.isConnected) try { toastRo.observe(toastBox); } catch {}
    }
    const tick = () => {
      toastPosRaf = 0;
      const el = document.getElementById(TOAST_ID);
      if (disposed || !el || el.getAttribute('data-visible') !== '1') return stopToastTrack();
      if (toastOriginPath && routeKey() !== toastOriginPath) return hideToast();
      positionToast(el);
      toastPosRaf = requestAnimationFrame(tick);
    };
    toastPosRaf = requestAnimationFrame(tick);
  }

  function hideToast() {
    if (toastHideTimer) {
      clearTimeout(toastHideTimer);
      toastHideTimer = 0;
    }
    stopToastTrack();
    const el = document.getElementById(TOAST_ID);
    if (el) el.removeAttribute('data-visible');
    toastOriginPath = '';
  }

  function showToast(state, message, durationMs) {
    if (disposed) return;
    const toast = ensureToast();
    if (!toast) return;
    if (toastHideTimer) {
      clearTimeout(toastHideTimer);
      toastHideTimer = 0;
    }
    toastOriginPath = routeKey();
    toast.setAttribute('data-state', state || 'info');
    const label = toast.querySelector('.ag-toast-text');
    if (label) label.textContent = message;
    toast.setAttribute('data-visible', '1');
    positionToast(toast);
    startToastTrack(toast);
    if (durationMs && durationMs > 0) {
      toastHideTimer = setTimeout(() => {
        toastHideTimer = 0;
        hideToast();
      }, durationMs);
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

  let ttHideTimer = 0;
  let ttActiveBox = null;
  let ttPinnedByClick = false;

  function clearTooltipHideTimer() {
    clearTimeout(ttHideTimer);
    ttHideTimer = 0;
  }

  function hideTooltip(immediate) {
    if (!immediate && ttPinnedByClick) return;
    clearTooltipHideTimer();
    if (!immediate) {
      ttHideTimer = setTimeout(() => {
        ttHideTimer = 0;
        if (!ttPinnedByClick) hideTooltip(true);
      }, 180);
      return;
    }
    ttPinnedByClick = false;
    menuAnchor?.setAttribute('aria-expanded', 'false');
    document.getElementById(TT_ID)?.removeAttribute('data-visible');
    ttActiveBox = menuAnchor = null;
  }

  function onCompactMenuOutsideDown(event) {
    if (!menuAnchor || menuAnchor.contains(event.target)) return;
    if (document.getElementById(TT_ID)?.contains(event.target)) return;
    hideTooltip(true);
  }

  function onCompactMenuKeyDown(event) {
    if (!menuAnchor || event.key !== 'Escape' || event.isComposing) return;
    const anchor = menuAnchor;
    const returnFocus = document.getElementById(TT_ID)?.contains(document.activeElement);
    hideTooltip(true);
    if (returnFocus) {
      event.preventDefault();
      event.stopPropagation();
      if (anchor.isConnected) anchor.focus();
    }
  }

  function ensureTooltip() {
    let tt = document.getElementById(TT_ID);
    if (tt || !document.body) return tt;
    tt = document.createElement('div');
    tt.id = TT_ID;
    tt.setAttribute('role', 'group');
    tt.setAttribute('aria-label', '压缩方式');
    tt.setAttribute('data-mode', 'menu');
    tt.setAttribute('data-ag-token-ui', '1');
    tt.addEventListener('mouseenter', clearTooltipHideTimer);
    tt.addEventListener('mouseleave', () => hideTooltip(false));
    tt.addEventListener('focusin', clearTooltipHideTimer);
    tt.addEventListener('focusout', ev => {
      if (ev.relatedTarget && !tt.contains(ev.relatedTarget) && ev.relatedTarget !== menuAnchor) hideTooltip(true);
    });
    tt.addEventListener('keydown', ev => {
      const prev = ['ArrowLeft', 'ArrowUp', 'Home'].includes(ev.key);
      if (!prev && !['ArrowRight', 'ArrowDown', 'End'].includes(ev.key)) return;
      ev.preventDefault();
      ev.stopPropagation();
      tt.children[prev ? 0 : 1]?.focus();
    });
    for (const [kind, text, hint] of [
      ['silent', '静默压缩', '只发送 /compact，不附加指令'],
      ['memory', '防失忆压缩', COMPACT_INSTRUCTION + '（可能唤醒 AI）']
    ]) {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'ag-compact-opt-btn';
      opt.setAttribute('data-kind', kind);
      opt.textContent = text;
      opt.title = hint;
      opt.addEventListener('mousedown', ev => ev.preventDefault());
      opt.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        const box = ttActiveBox;
        const allowed = tt.getAttribute('data-visible') === '1' && menuRoute === location.pathname &&
          menuAnchor?.isConnected && box?.contains(menuAnchor);
        hideTooltip(true);
        if (allowed) triggerCompactForBox(box, {appendInstruction: kind === 'memory'});
      });
      tt.appendChild(opt);
    }
    document.body.appendChild(tt);
    return tt;
  }

  function showTooltip(btn, box, pin = false) {
    if (disposed || !btn.isConnected || (!pin && ttPinnedByClick)) return;
    onRoute();
    const tt = ensureTooltip();
    if (!tt) return;
    const rect = btn.getBoundingClientRect();
    if (rect.width <= 0 && rect.height <= 0) return hideTooltip(true);
    clearTooltipHideTimer();
    if (menuAnchor !== btn) menuAnchor?.setAttribute('aria-expanded', 'false');
    menuAnchor = btn;
    ttActiveBox = box;
    menuRoute = location.pathname;
    ttPinnedByClick = pin;
    btn.setAttribute('aria-expanded', 'true');
    tt.setAttribute('data-visible', '1');
    const inset = Math.ceil(tt.offsetWidth / 2) + 8;
    tt.style.left = Math.max(inset, Math.min(window.innerWidth - inset, Math.round(rect.left + rect.width / 2))) + 'px';
    tt.style.bottom = Math.max(8, Math.round(window.innerHeight - rect.top + 6)) + 'px';
    return tt;
  }

  function createCompactButton(box) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ag-compact-ctx-btn';
    btn.setAttribute(BTN_ATTR, '1');
    btn.setAttribute('data-ag-token-ui', '1');
    btn.setAttribute('aria-label', '压缩上下文，选择压缩方式');
    btn.setAttribute('aria-controls', TT_ID);
    btn.setAttribute('aria-expanded', 'false');
    btn.textContent = '压缩';
    btn.addEventListener('keydown', ev => {
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      ev.preventDefault();
      ev.stopPropagation();
      showTooltip(btn, box, true)?.children[ev.key === 'ArrowUp' ? 1 : 0]?.focus();
    });
    btn.addEventListener('mouseenter', () => showTooltip(btn, box));
    btn.addEventListener('mouseleave', () => hideTooltip(false));
    btn.addEventListener('blur', () => hideTooltip(false));
    btn.addEventListener('mousedown', ev => ev.preventDefault());
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      if (ttPinnedByClick && menuAnchor === btn) return hideTooltip(true);
      const tt = showTooltip(btn, box, true);
      if (ev.detail === 0) tt?.children[0]?.focus();
    });
    buttons.add(btn);
    return btn;
  }

  function latestStep() {
    const steps = document.querySelectorAll(STEP);
    return steps[steps.length - 1] || null;
  }

  function compactTurn(step, expected) {
    const body = step?.querySelector('[data-testid="user-message-content"]');
    if (!body) return null;
    const txt = normalize(body.textContent);
    const match = txt.match(/^\/?compact(?:\s+(.*))?$/i);
    if (!match && !body.querySelector(PILL)) return null;
    if ((match ? match[1] || '' : txt) !== expected) return null;
    return step.closest('.flex.items-start') || step.closest('[data-testid="user-message"]')?.parentElement;
  }

  function isCompactBubbleActive(turn) {
    if (!turn?.isConnected) return false;
    const busyText = /\bCompacting\b|正在压缩|正在处理/i;
    function busy(node) {
      if (!node || node.hasAttribute('data-ag-token-ui') || node.hasAttribute(DIVIDER_ATTR) ||
          node.closest('[hidden], [aria-hidden="true"]')) return false;
      // 在同轮里排除用户指令和输入框，避免其正文包含状态词时阻塞。
      if (node.matches(STEP) || node.matches(BOX)) return false;
      if (node.querySelector(STEP)) return Array.from(node.children).some(busy);
      return busyText.test(node.innerText || node.textContent || '');
    }
    if (busy(turn)) return true;
    let next = turn.nextElementSibling;
    for (let i = 0; next && i < 3; i++, next = next.nextElementSibling) {
      if (next.matches(STEP) || next.querySelector(STEP) || next.matches(BOX) || next.querySelector(BOX)) break;
      if (busy(next)) return true;
    }
    return false;
  }

  function hasFailure(turn) {
    const resp = turn?.querySelector('[data-testid="agent-response"]');
    if (!resp) return false;
    if (resp.querySelector('[role="alert"], [data-testid*="error"], [data-testid*="retry"]')) return true;
    if (Array.from(resp.querySelectorAll('button')).some(b => /^(重试|再试一次|Retry|Try again)$/i.test(normalize(b.textContent)))) return true;
    return /(?:Error\s*ID\s*[:：]|terminated due to error|cancel[l]?ed|aborted|已取消|已停止|已终止|压缩失败|请求失败|网络错误|请求超时)/i.test(resp.textContent);
  }

  function usage(box) {
    const selector = 'button[data-testid="context-usage-indicator"]';
    const indicator = unique(box, selector) || (unique(document, BOX) === box ? unique(document, selector) : null);
    const aria = indicator?.getAttribute('aria-label') || '';
    const pct = aria.match(/(\d+(?:\.\d+)?)%/);
    if (!aria || !/\d\s*%|已压缩|\bcompacted\b/i.test(aria)) return null;
    return {
      pct: pct ? Number(pct[1]) : NaN,
      marked: /已压缩|\bcompacted\b/i.test(aria) && !/未压缩|not\s+compacted/i.test(aria)
    };
  }

  function markConfirmed(op) {
    const { step, turn, box, suffix } = op;
    if (!step?.isConnected || !turn?.parentElement || hasFailure(turn)) return;
    const divider = document.createElement('div');
    divider.className = 'ag-compact-divider';
    divider.setAttribute(DIVIDER_ATTR, '1');
    divider.setAttribute('data-ag-token-ui', '1');
    const pill = document.createElement('span');
    pill.className = 'ag-compact-divider-pill';
    const time = extractCompactTimeLabel(step);
    pill.textContent = '上下文已压缩' + (time ? ' · ' + time : '');
    divider.appendChild(pill);
    turn.parentElement.insertBefore(divider, turn);
    // 只折叠已确认的纯命令。带补充指令的原文和所有回复仍可阅读。
    if (!suffix) step.setAttribute('data-ag-compact-hidden', '1');
    confirmations.set(step, { divider, turn, box, suffix });
    syncConfirmed();
  }

  function syncConfirmed(reset = false) {
    for (const [step, item] of confirmations) {
      if (reset || !step.isConnected || !item.divider.isConnected || item.divider.nextElementSibling !== item.turn ||
          compactTurn(step, item.suffix) !== item.turn || hasFailure(item.turn)) {
        item.divider.remove();
        step.removeAttribute('data-ag-compact-hidden');
        confirmations.delete(step);
      }
    }
    const latest = confirmations.size ? confirmations.get(latestStep()) : null;
    for (const btn of buttons) {
      const confirmed = !!latest && latest.box.contains(btn);
      if (confirmed === btn.hasAttribute('data-compacted')) continue;
      if (confirmed) btn.setAttribute('data-compacted', '1');
      else btn.removeAttribute('data-compacted');
      btn.textContent = confirmed ? '已压缩' : '压缩';
      btn.setAttribute('aria-label', (confirmed ? '本轮已压缩，可再次压缩' : '压缩上下文') + '，选择压缩方式');
    }
  }

  function stopMonitor() {
    if (monitor) clearInterval(monitor.timer);
    monitor = null;
  }

  function startMonitor(box, suffix) {
    stopMonitor();
    const op = monitor = {
      box, suffix, route: routeKey(), before: usage(box), previous: latestStep(),
      start: Date.now(), running: false, stopped: null, stable: null, step: null, timer: null
    };
    function end(state, text) {
      stopMonitor();
      if (state === 'success') markConfirmed(op);
      if (state) notify(box, state, text);
    }
    op.timer = setInterval(() => {
      if (op !== monitor) return;
      if (disposed || op.route !== routeKey() || !box.isConnected) return end();
      const now = Date.now();
      const step = latestStep();
      if (op.step && step !== op.step) return end();
      if (step && step !== op.previous) {
        const turn = compactTurn(step, suffix);
        if (!turn) return end();
        op.step = step;
        op.turn = turn;
      }
      if (hasFailure(op.turn)) return end('warn', '压缩中断，请查看原消息');
      const running = generating(box) || isCompactBubbleActive(op.turn);
      if (running) op.running = true;
      if (now - op.start >= (op.running ? 180000 : 20000)) {
        return end('warn', '压缩等待超时，未确认完成');
      }
      if (running) {
        op.stopped = op.stable = null;
        return;
      }
      if (op.running) op.stopped ??= now;
      // 按钮消失、空响应和超时均不代表压缩成功。
      const after = usage(box);
      const changed = op.before && after && ((!op.before.marked && after.marked) ||
        (op.before.pct <= 100 && after.pct >= 0 && after.pct <= op.before.pct - 3));
      const recompactSettled = Boolean(op.before?.marked && op.turn && op.stopped != null && now - op.stopped >= 1800);
      if (op.turn && (changed || recompactSettled)) {
        op.stable ??= now;
        if (now - op.stable >= 1200 || recompactSettled) return end('success', '上下文压缩已完成');
      } else {
        op.stable = null;
      }
      if (op.stopped != null && now - op.stopped >= 5000) return end('warn', '暂未确认压缩结果，请查看上下文状态');
    }, 400);
  }

  function extractCompactTimeLabel(step) {
    if (!step) return '';
    const txt = String(step.textContent || '');
    const m = txt.match(/(刚刚|几秒前|\d+\s*(?:秒|分钟|小时|天)前|just now|\d+\s*[smhd]\s*ago)/i);
    return m ? m[1].trim() : '';
  }


  function cancelActive(message) {
    if (!active) return;
    const op = active;
    active = null;
    clearTimeout(op.timer);
    if (bridge.owner === 'compact') bridge.owner = null;
    if (message && op.route === routeKey()) notify(op.box, 'warn', message);
  }

  function commandReady(editor, suffix) {
    const pills = editor.querySelectorAll(PILL);
    if (pills.length !== 1) return false;
    // 仅接受一个精确的命令节点，且节点之外只能存在预期后缀。
    const snapshot = editor.cloneNode(true);
    const pill = snapshot.querySelector(PILL);
    if (!pill) return false;
    pill.remove();
    return !snapshot.querySelector('[data-uri], [data-beautiful-mention], [contenteditable="false"]') &&
      normalize(snapshot.textContent) === suffix;
  }

  function triggerCompactForBox(box, opts) {
    if (disposed || !box || !visible(box)) return;
    onRoute();
    if (active || bridge.owner || monitor) return notify(box, 'warn', '请等待当前操作结束');
    const editor = currentEditor(box);
    if (!editor) return notify(box, 'error', '未找到唯一可用的输入框');
    if (generating(box) || composing.has(editor)) return notify(box, 'warn', '请先结束输入或等待生成完成');
    if (readText(editor) || hasPending(box, editor) || editor.querySelector('[data-uri], [data-beautiful-mention], [contenteditable="false"]')) {
      return notify(box, 'warn', '已有草稿、引用或附件，已保留原内容');
    }
    if (editor.tagName === 'TEXTAREA') return notify(box, 'warn', '此输入框不支持命令胶囊，请手动输入 /compact');
    const suffix = opts?.appendInstruction ? COMPACT_INSTRUCTION : '';
    const op = active = { box, editor, route: routeKey(), timer: 0 };
    bridge.owner = 'compact';

    function valid() {
      return !disposed && active === op && bridge.owner === 'compact' &&
        routeKey() === op.route && visible(box) && currentEditor(box) === editor &&
        !composing.has(editor) && !generating(box) && !hasPending(box, editor);
    }
    function abort(reason = '输入框状态已变化，已取消自动发送') {
      if (active === op) cancelActive(reason);
    }
    function run(fn) {
      if (active !== op) return;
      try {
        if (!valid()) return abort();
        fn();
      } catch {
        stopMonitor();
        abort('压缩操作未完成，请检查输入框');
      }
    }
    function later(ms, fn) {
      if (active === op) op.timer = setTimeout(() => run(fn), ms);
    }
    function send(attempt = 0) {
      if (!valid()) return abort();
      if (!commandReady(editor, suffix)) {
        if (attempt < 6) return later(45, () => send(attempt + 1));
        return abort();
      }
      const btn = unique(box, SEND);
      if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') {
        if (attempt >= 15) return abort('发送按钮不可用，请检查后手动发送');
        return later(45, () => send(attempt + 1));
      }
      if (!valid() || !commandReady(editor, suffix)) return abort();
      startMonitor(box, suffix);
      // 在宿主同步分发 click 的整个周期内持有发送权。
      btn.click();
      if (active === op) cancelActive();
    }
    function waitPill(attempt = 0, chosen = false) {
      if (editor.querySelector(PILL)) {
        if (!commandReady(editor, '')) return abort();
        if (!suffix) return send();
        editor.focus();
        if (!valid() || !commandReady(editor, '') || !editor.contains(document.activeElement)) return abort();
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand('insertText', false, ' ' + suffix);
        return later(40, send);
      }
      if (readText(editor) !== '/compact' || !editor.contains(document.activeElement) ||
          editor.querySelector('[data-uri], [data-beautiful-mention], [contenteditable="false"]')) return abort();
      if (attempt >= 18) return abort('未识别到压缩命令，请检查输入框');
      if (!chosen) {
        const labels = Array.from(document.querySelectorAll(
          '[data-mention-menu] [data-testid="menu-option-label"], #typeahead-menu [data-testid="menu-option-label"]'
        )).filter(el => visible(el) && /^\/?compact$/i.test(normalize(el.textContent)) &&
          (!el.closest(BOX) || el.closest(BOX) === box));
        if (labels.length === 1 && editor.contains(document.activeElement)) {
          labels[0].click();
          return later(60, () => waitPill(0, true));
        }
      }
      later(40, () => waitPill(attempt + 1, chosen));
    }
    run(() => {
      editor.focus();
      if (!valid() || !editor.contains(document.activeElement) || readText(editor)) return abort();
      document.execCommand('insertText', false, '/compact');
      later(40, waitPill);
    });
  }

  function userIntent(event) {
    if (disposed) return;
    // 常规打字无需查询文档或触发布局测量。
    if (!active && event.type === 'keydown' && event.key !== 'Enter') return;
    if (!active && (event.type === 'paste' || event.type === 'drop')) return;
    const target = event.target;
    const box = target?.closest?.(BOX);
    if (!box) return;
    if (!active && event.type === 'click' && !target.closest(SEND + ', ' + STOP)) return;
    const editor = currentEditor(box);
    if (event.type === 'compositionend') {
      if (editor) composing.delete(editor);
      return;
    }
    if (event.type === 'compositionstart' && editor) composing.add(editor);
    if (!event.isComposing && event.type === 'keydown' && editor) composing.delete(editor);
    if (active && event.isTrusted && (event.type !== 'click' || target.closest(SEND + ', ' + STOP))) {
      cancelActive();
    }
    if (event.type === 'click' && target.closest(STOP)) {
      stopMonitor();
      return;
    }
    if (bridge.owner || monitor || !editor || composing.has(editor) || event.isComposing || event.shiftKey ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    const enter = event.type === 'keydown' && event.key === 'Enter' && editor.contains(target);
    if (!enter && !(event.type === 'click' && target.closest(SEND))) return;
    const text = readText(editor);
    const manual = text.match(/^\/compact(?:\s+(.*))?$/i);
    if (manual) {
      startMonitor(box, manual[1] || '');
    } else if (editor.querySelector(PILL)) {
      const snap = editor.cloneNode(true);
      const p = snap.querySelector(PILL);
      if (p) p.remove();
      const rest = normalize(snap.textContent).replace(/^\/?compact\b/i, '').trim();
      if (!snap.querySelector('[data-uri], [data-beautiful-mention], [contenteditable="false"]')) {
        startMonitor(box, rest);
      }
    }
  }


  function onRoute() {
    const nextRoute = routeKey();
    if (disposed || nextRoute === route) return;
    route = nextRoute;
    cancelActive();
    stopMonitor();
    hideToast();
    hideTooltip(true);
    toastBox = ttActiveBox = menuAnchor = null;
    syncConfirmed(true);
  }

  function syncButtons() {
    syncTimer = 0;
    if (disposed) return;
    onRoute();
    for (const btn of buttons) if (!btn.isConnected) buttons.delete(btn);
    if (menuAnchor && !menuAnchor.isConnected) {
      hideTooltip(true);
      menuAnchor = ttActiveBox = null;
    }
    for (const box of document.querySelectorAll(BOX)) {
      const right = findFooterRow(box)?.children[1];
      if (!right || right.querySelector('[' + BTN_ATTR + '="1"]')) continue;
      const fold = right.querySelector('[data-ag-paste-fold-btn="1"]');
      const anchor = fold && fold.parentElement === right ? fold.nextSibling : right.firstChild;
      right.insertBefore(createCompactButton(box), anchor);
    }
    syncConfirmed();
  }

  function onResize() {
    if (toastOriginPath) positionToast();
    if (menuAnchor && ttPinnedByClick) showTooltip(menuAnchor, ttActiveBox, true);
    else hideTooltip(true);
  }

  const observer = typeof MutationObserver === 'function' ? new MutationObserver(changes => {
    if (disposed || syncTimer) return;
    for (const change of changes) {
      const el = change.target;
      if (el.closest?.(EDITOR + ', [' + BTN_ATTR + '], #' + TT_ID + ', #' + TOAST_ID + ', [' + DIVIDER_ATTR + ']')) continue;
      if (location.pathname === route && !confirmations.size && !el.closest?.(BOX) &&
          !Array.from(change.removedNodes).some(n => n.matches?.(BOX) || n.querySelector?.(BOX)) &&
          !Array.from(change.addedNodes).some(n => n.matches?.(BOX) || n.querySelector?.(BOX))) continue;
      syncTimer = setTimeout(syncButtons, 90);
      break;
    }
  }) : null;
  const outsideEvents = ['pointerdown', 'mousedown', 'click'];
  const events = ['compositionstart', 'compositionend', 'keydown', 'click', 'paste', 'drop'];
  function cleanup() {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    for (const type of events) document.removeEventListener(type, userIntent, true);
    for (const type of outsideEvents) document.removeEventListener(type, onCompactMenuOutsideDown, true);
    document.removeEventListener('keydown', onCompactMenuKeyDown, true);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('popstate', onRoute);
    window.navigation?.removeEventListener('currententrychange', onRoute);
    clearTimeout(syncTimer);
    cancelActive();
    stopMonitor();
    clearTooltipHideTimer();
    hideToast();
    syncConfirmed(true);
    for (const btn of buttons) btn.remove();
    buttons.clear();
    document.getElementById(TT_ID)?.remove();
    document.getElementById(TOAST_ID)?.remove();
    toastBox = ttActiveBox = menuAnchor = null;
    if (window.__ag_compact_btn_cleanup === cleanup) delete window.__ag_compact_btn_cleanup;
  }

  window.__ag_compact_btn_cleanup = cleanup;
  try {
    syncButtons();
    observer?.observe(document.body || document.documentElement, { childList: true, subtree: true });
    for (const type of events) document.addEventListener(type, userIntent, true);
    for (const type of outsideEvents) document.addEventListener(type, onCompactMenuOutsideDown, true);
    document.addEventListener('keydown', onCompactMenuKeyDown, true);
    window.addEventListener('resize', onResize);
    window.addEventListener('popstate', onRoute);
    window.navigation?.addEventListener('currententrychange', onRoute);
    if (typeof ctx !== 'undefined' && ctx && typeof ctx.onCleanup === 'function') ctx.onCleanup(cleanup);
  } catch (error) {
    cleanup();
    throw error;
  }
})();

    })(scoped);
    fn=window[cleanup];
    if(typeof fn!=='function')throw Error('Plugin failed to mount: '+id);
    window[cleanup]=dispose;
    if(owner==='theme')host.onCleanup(dispose);
  }catch(e){dispose();throw e}
})(typeof ctx==='object'&&ctx?ctx:null);
