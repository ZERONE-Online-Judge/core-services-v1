/* This module is served by SSO on every site. Only that origin sees the session cookie. */
const origin = new URL(import.meta.url).origin;
const services = { contest: '대회', problems: '문제집', editor: '에디터' };
const normalize = email => (email || '').trim().toLowerCase();
const stamp = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Seoul',
});

async function api(path, signal, body) {
  const response = await fetch(origin + path, {
    credentials: 'include', cache: 'no-store', signal,
    ...(body ? { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) throw new Error('알림 요청에 실패했습니다.');
  return (await response.json()).data;
}

function shell(host, html) {
  const root = host.attachShadow({mode: 'open'});
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('zoj-inbox.css', import.meta.url).href;
  const template = document.createElement('template');
  template.innerHTML = html;
  root.append(stylesheet, template.content);
  return selector => root.querySelector(selector);
}

class PracticeSummary extends HTMLElement {
  static observedAttributes = ['account-email', 'hidden'];
  find = shell(this, `
    <a class="summary" hidden>
      <span>문제집 전적 <b aria-hidden="true">→</b></span>
      <strong><span class="tier"></span><span class="score"></span></strong>
      <small><span class="solved"></span><span class="streak"></span></small>
    </a>`);

  connectedCallback() { this.load(); }
  disconnectedCallback() { this.controller?.abort(); }
  attributeChangedCallback(name, oldValue, value) {
    if (oldValue !== value) this.load();
  }

  async load() {
    this.controller?.abort();
    const card = this.find('a');
    card.hidden = true;
    const email = normalize(this.getAttribute('account-email'));
    if (this.hidden || !this.isConnected || !email || !this.getAttribute('account-url')) return;
    this.controller = new AbortController();
    const {signal} = this.controller;
    try {
      const data = await api('/api/account/practice', signal);
      if (signal.aborted || normalize(data.email) !== email) return;
      const target = new URL(this.getAttribute('account-url'), location.href);
      if (target.origin !== origin) return;
      target.hash = 'practice-title';
      card.href = target.href;
      this.find('.tier').textContent = data.rating.tier;
      this.find('.score').textContent = '레이팅 ' + data.rating.score.toLocaleString('ko-KR');
      this.find('.solved').textContent = data.solved_count.toLocaleString('ko-KR') + '문제 해결';
      this.find('.streak').textContent = '스트릭 ' + data.streak.current + '일';
      card.hidden = false;
    } catch {
      // Profile controls remain usable even if Problems is temporarily unavailable.
    }
  }
}

function relative(ms) {
  const seconds = Math.max(0, (Date.now() - ms) / 1000);
  for (const [duration, unit] of [[31536000,'년'],[2592000,'개월'],[86400,'일'],[3600,'시간'],[60,'분'],[1,'초']]) {
    if (seconds >= duration) return Math.floor(seconds/duration) + unit + ' 전';
  }
  return '방금 전';
}
function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}
function action(label, handler, className = '') {
  const node = element('button', label, className);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}
const key = item => item.source + '/' + item.id;

class Inbox extends HTMLElement {
  static observedAttributes = ['account-email'];
  find = shell(this, `
    <button class="bell" type="button" aria-label="알림" aria-haspopup="dialog" aria-controls="inbox" aria-expanded="false" hidden>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5.5 9a6.5 6.5 0 0 1 13 0v4.3l1.7 3.1a.8.8 0 0 1-.7 1.2h-15a.8.8 0 0 1-.7-1.2l1.7-3.1Z M10 20.5a2.6 2.6 0 0 0 4 0"/>
      </svg>
      <span class="count" hidden></span>
    </button>
    <dialog id="inbox" aria-labelledby="heading">
      <header>
        <h2 id="heading">알림</h2>
        <span class="unread"></span>
        <button type="button" class="all" disabled>모두 읽음</button>
        <button type="button" class="close" aria-label="닫기" autofocus>×</button>
      </header>
      <div role="status" class="status" hidden><span></span><button type="button">다시 시도</button></div>
      <div class="scroll">
        <div class="list"></div>
        <button type="button" class="more" hidden>알림 더 보기</button>
      </div>
    </dialog>
    <div class="toasts" popover="manual" aria-live="polite" hidden></div>`);
  panel = this.find('dialog');
  bell = this.find('.bell');
  toasts = this.find('.toasts');
  items = [];

  constructor() {
    super();
    this.bell.onclick = () => {
      this.clearToasts();
      this.panel.showModal();
      this.bell.setAttribute('aria-expanded', 'true');
      this.find('.scroll').scrollTop = 0;
      this.load();
    };
    this.find('.close').onclick = () => this.panel.close();
    this.panel.onclose = () => this.bell.setAttribute('aria-expanded', 'false');
    this.panel.onclick = event => {
      if (event.target !== this.panel) return;
      const box = this.panel.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) this.panel.close();
    };
    this.find('.all').onclick = () => this.mutate('read-all');
    this.find('.more').onclick = () => this.load(true);
    this.find('.status button').onclick = () => this.load();
  }

  connectedCallback() { this.start(); }
  disconnectedCallback() { this.stop(); }
  attributeChangedCallback(name, oldValue, value) {
    if (this.isConnected && oldValue !== value) this.start();
  }
  stop() {
    this.lifecycle?.abort();
    this.request?.abort();
    clearInterval(this.timer);
    this.busy = false;
    this.reset();
  }
  reset() {
    this.panel.close();
    this.clearToasts();
    this.accountId = null;
    this.bell.setAttribute('aria-expanded', 'false');
    this.bell.hidden = true;
    this.panel.removeAttribute('aria-busy');
    this.bell.setAttribute('aria-label', '알림');
    this.items = [];
    this.unread = {};
    this.next = null;
    this.expanded = false;
    this.seen = new Set();
    this.find('.count').hidden = true;
    this.find('.list').replaceChildren();
    this.find('.status').hidden = true;
    this.find('.unread').textContent = '';
    this.find('.more').hidden = true;
    this.find('.all').disabled = true;
  }
  start() {
    this.stop();
    this.email = normalize(this.getAttribute('account-email'));
    if (!this.email) return;
    this.lifecycle = new AbortController();
    const {signal} = this.lifecycle;
    const resume = () => {
      if (document.hidden) this.clearToasts();
      else this.load();
    };
    document.addEventListener('visibilitychange', resume, {signal});
    // A toast must not cover the account menu, search or other header actions.
    const outside = event => {
      if (!this.toasts.hidden && !event.composedPath().includes(this)) this.clearToasts();
    };
    document.addEventListener('pointerdown', outside, {signal, capture: true});
    document.addEventListener('focusin', outside, {signal, capture: true});
    window.addEventListener('pageshow', event => { if (event.persisted) resume(); }, {signal});
    window.addEventListener('pagehide', () => { this.request?.abort(); this.reset(); }, {signal});
    this.timer = setInterval(() => {
      if (document.hidden || this.busy) return;
      if (!this.panel.open || (this.find('.scroll').scrollTop === 0 && !this.expanded)) this.load();
    }, 15000);
    if (!document.hidden) this.load();
  }
  status(message) {
    this.find('.status').hidden = !message;
    this.find('.status span').textContent = message;
  }
  async load(append = false) {
    if (this.busy || (append && !this.next)) return;
    this.request?.abort();
    this.request = new AbortController();
    const {signal} = this.request;
    this.find('.more').disabled = true;
    const params = append ? '?' + new URLSearchParams(this.next) : '';
    try {
      const data = await api('/api/inbox' + params, signal);
      if (signal.aborted) return;
      if (!data.signed_in || normalize(data.email) !== this.email ||
          (this.accountId && data.account_id !== this.accountId)) {
        this.reset();
        return;
      }
      this.accountId = data.account_id;
      this.bell.hidden = false;
      const failed = data.unavailable.map(source => services[source]);
      this.status(failed.length ? failed.join(', ') + ' 알림을 불러오지 못했습니다.' : '');
      const known = new Set(append ? this.items.map(key) : []);
      const incoming = data.items.filter(item => !known.has(key(item)));
      this.expanded = append;
      this.items = append ? this.items.concat(incoming) : incoming;
      this.next = data.next;
      this.unread = data.unread;
      this.render();
      if (!append && !this.panel.open) {
        const fresh = incoming.filter(item => !item.read && !item.dismissed && !this.seen.has(key(item))
          && Date.now() - item.created_at < 120000);
        if (fresh.length) this.showToasts(fresh.slice(0, 3));
      }
      for (const item of incoming) this.seen.add(key(item));
      if (this.seen.size > 500) this.seen = new Set(this.items.map(key));
    } catch {
      if (signal.aborted) return;
      this.clearToasts();
      this.bell.hidden = false;
      this.find('.more').disabled = false;
      this.status('알림을 불러오지 못했습니다.');
    }
  }

  async mutate(name, item) {
    if (!this.accountId || this.busy) return false;
    const targets = item ? [item.source] : Object.keys(this.unread).filter(source => this.unread[source]);
    const {signal} = this.lifecycle;
    this.request?.abort();
    this.busy = true;
    this.panel.setAttribute('aria-busy', 'true');
    try {
      const results = await Promise.all(targets.map(source => api('/api/inbox', signal, {
        action: name, source, account_id: this.accountId, notification_id: item?.id || '',
      })));
      if (signal.aborted) return false;
      if (results.some(result => !result.signed_in)) {
        this.reset();
        return false;
      }
      if (results.some(result => !result.ok)) throw new Error();
      const affected = item ? [item] : this.items.filter(row => targets.includes(row.source));
      for (const row of affected) {
        const read = name !== 'unread';
        if (read !== row.read && this.unread[row.source] != null) this.unread[row.source] += read ? -1 : 1;
        row.read = read;
        if (name === 'dismiss') row.dismissed = true;
      }
      if (!item) for (const source of targets) this.unread[source] = 0;
      if (name === 'delete') {
        this.items = this.items.filter(row => row !== item);
        if (this.next) this.next[item.source] = Math.max(0, this.next[item.source] - 1);
      }
      if (item) this.toasts.querySelectorAll('article').forEach(node => {
        if (node.dataset.key === key(item)) node.remove();
      });
      this.render();
      return true;
    } catch {
      if (!signal.aborted) this.status('알림을 변경하지 못했습니다.');
      return false;
    } finally {
      if (!signal.aborted) {
        this.panel.removeAttribute('aria-busy');
        this.busy = false;
      }
    }
  }

  card(item, toast = false) {
    const row = element('article', '');
    row.dataset.key = key(item);
    row.classList.toggle('new', !item.read);
    const label = element('span', services[item.source], item.source);
    const date = element('time', relative(item.created_at));
    date.dateTime = new Date(item.created_at).toISOString();
    date.title = stamp.format(item.created_at) + ' (한국 시간)';
    const meta = element('div', '', 'meta');
    meta.append(label, date);
    const link = element('a', '', 'detail');
    link.href = item.href;
    if (item.context) meta.append(element('span', item.context, 'context'));
    link.append(meta, element('strong', item.title));
    if (item.body) link.append(element('span', item.body, 'body'));
    if (item.reason) link.append(element('span', item.reason, 'reason'));
    link.onclick = async event => {
      if (item.read || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (this.busy) return;
      const account = this.accountId;
      await this.mutate('read', item);
      if (account && this.accountId === account && this.isConnected) location.assign(item.href);
    };
    row.append(link);
    if (toast) {
      const hide = action('×', () => this.mutate('dismiss', item), 'close');
      hide.setAttribute('aria-label', '알림 닫기');
      row.append(hide);
    } else {
      const controls = element('div', '', 'controls');
      controls.append(action(item.read ? '읽지 않음으로 표시' : '읽음 표시',
        () => this.mutate(item.read ? 'unread' : 'read', item)),
        action('삭제', () => this.mutate('delete', item)));
      row.append(controls);
    }
    return row;
  }
  render() {
    const count = Object.values(this.unread).reduce((sum, n) => sum + n, 0);
    const badge = this.find('.count');
    badge.hidden = !count;
    badge.textContent = count > 99 ? '99+' : String(count);
    this.bell.setAttribute('aria-label', count ? '알림, 읽지 않은 알림 ' + count + '개' : '알림');
    this.find('.unread').textContent = count ? '읽지 않음 ' + count : '';
    this.find('.all').disabled = !count;
    const list = this.find('.list');
    const focused = this.shadowRoot.activeElement;
    const former = focused?.closest('article')?.dataset.key;
    const focusTarget = focused?.matches('a') ? 'a' : focused?.matches('button:last-child') ? 'button:last-child' : 'button';
    const previous = this.find('.scroll').scrollTop;
    list.replaceChildren(...this.items.map(item => this.card(item)));
    if (!this.items.length) list.append(element('p', '새로운 알림이 없습니다.', 'empty'));
    if (former) {
      const row = Array.from(list.children).find(node => node.dataset.key === former);
      (row?.querySelector(focusTarget) || this.find('.close')).focus({preventScroll: true});
    }
    this.find('.scroll').scrollTop = previous;
    this.find('.more').hidden = !this.next;
    this.find('.more').disabled = false;
  }
  clearToasts() {
    clearTimeout(this.fade);
    if (this.toasts.hidePopover && this.toasts.matches(':popover-open')) this.toasts.hidePopover();
    this.toasts.hidden = true;
    this.toasts.replaceChildren();
  }
  showToasts(items) {
    this.clearToasts();
    if (document.hidden || document.querySelector('dialog[open], header [aria-expanded="true"]')) return;
    this.toasts.replaceChildren(...items.map(item => this.card(item, true)));
    this.toasts.hidden = false;
    this.toasts.showPopover?.();
    this.fade = setTimeout(() => this.clearToasts(), 9000);
  }
}

if (!customElements.get('zoj-inbox')) customElements.define('zoj-inbox', Inbox);
if (!customElements.get('zoj-practice-summary')) customElements.define('zoj-practice-summary', PracticeSummary);
