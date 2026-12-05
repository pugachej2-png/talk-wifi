'use strict';
/* Окно Talk Wi-Fi: список рядом, контакты, чат, звонки (WebRTC). Всё, что приходит от других устройств, выводится как текст (не как HTML). */
const T = {
  ru: { tagline: 'Чат, звонки и рация без интернета', nick: 'Ваш ник', go: 'Войти', near: 'Рядом', empty: 'Никого нет рядом…', tab_near: 'Рядом', tab_con: 'Контакты', tab_more: 'Ещё',
    refresh: 'Обновить связь', refreshing: 'Обновляем… ищем устройства и контакты', on: 'в сети', search: 'поиск…', offline: 'Нет связи — ждём восстановления',
    nocon: 'Контактов пока нет. Добавьте человека по ID или из списка «Рядом».', addc: '＋ Контакт', myid: 'Мой ID (отправьте его контакту любым способом)', copy: 'Копировать', paste: 'Вставить',
    pasteid: 'ID контакта', add: 'Добавить', bad: 'Неверный ID', fromnear: 'Рядом (подключены)', edit: 'Контакт', name: 'Имя', save: 'Сохранить', cancel: 'Отмена', delc: 'Удалить контакт',
    direct: 'рядом', offl: 'не в сети', msg: 'Сообщение', send: 'Отправить', delme: 'Удалить у меня', delboth: 'Удалить у обоих', tocon: '👤 В контакты',
    dq1: 'Удалить переписку с этим собеседником на этом компьютере?', dq2: 'Удалить переписку у вас и попросить собеседника удалить у себя? Если он не в сети, запрос не дойдёт.',
    hang: 'Завершить', ringing: 'Вызываем…', talk: 'Идёт разговор', inc_a: 'Входящий звонок', inc_w: 'Входящая рация', inc_v: 'Входящий видеозвонок', yes: 'Принять', no: 'Отклонить',
    hold: '🎙 ДЕРЖИТЕ И ГОВОРИТЕ (или пробел)', speak: '🔴 ГОВОРИТЕ…', wmode: 'Режим рации: микрофон включён, пока держите кнопку',
    vt: '🔒 Подтвердите подключение', vq: 'Код должен совпадать на обоих устройствах:', vy: 'Совпадает', vn: 'Не совпадает', rem: 'Запомнить устройство (потом без кода)',
    alertT: '⚠ Проверка подлинности не пройдена', alertQ: 'не смог подтвердить личность. Возможна подмена, соединение разорвано. Если на том устройстве переустановили приложение — удалите его из доверенных (✖) и подключитесь заново.', ok: 'OK',
    fp: 'Ваш отпечаток', trusted: 'Доверенные устройства', none: '—', clear: '🗑 Очистить всю историю', clq: 'Удалить всю переписку с этого компьютера?', encOn: 'Данные на компьютере зашифрованы средствами Windows.', encOff: '⚠ Шифрование Windows недоступно: данные хранятся без шифрования.',
    privnote: 'Контакты и переписка хранятся только на этом компьютере. Серверов нет. Связь идёт по общей Wi-Fi сети.', back: 'Назад', nocam: 'Камера недоступна — звонок только со звуком.',
    upd_title: 'Обновление', upd_ver: 'Версия', upd_btn: 'Обновить приложение', upd_restart: 'Перезапустить и установить', upd_checking: 'Проверяем наличие новой версии…', upd_none: 'Установлена последняя версия', upd_down: 'Скачиваем версию', upd_ready: 'Скачано. Нажмите кнопку, чтобы перезапустить и установить.', upd_portable: 'В версии без установки обновление кнопкой недоступно: скачайте новую версию вручную.', upd_dev: 'Обновление недоступно в этой сборке (запуск из исходников или сборка не через GitHub).', upd_err: 'Не удалось обновиться:',
    firewall: 'При первом запуске Windows спросит про доступ к сети — разрешите «частные сети».', limits: 'В Windows-версии пока нет: групповых чатов и звонков, файлов, сообщений «на потом» и связи через цепочку телефонов.' },
  en: { tagline: 'Chat, calls and walkie-talkie without internet', nick: 'Your nickname', go: 'Start', near: 'Nearby', empty: 'Nobody nearby…', tab_near: 'Nearby', tab_con: 'Contacts', tab_more: 'More',
    refresh: 'Refresh connection', refreshing: 'Refreshing… searching for devices and contacts', on: 'online', search: 'searching…', offline: 'No link — waiting to reconnect',
    nocon: 'No contacts yet. Add a person by ID or from Nearby.', addc: '＋ Contact', myid: 'My ID (send it to a contact any way you like)', copy: 'Copy', paste: 'Paste',
    pasteid: 'Contact ID', add: 'Add', bad: 'Invalid ID', fromnear: 'Nearby (connected)', edit: 'Contact', name: 'Name', save: 'Save', cancel: 'Cancel', delc: 'Delete contact',
    direct: 'nearby', offl: 'offline', msg: 'Message', send: 'Send', delme: 'Delete for me', delboth: 'Delete for both', tocon: '👤 Add to contacts',
    dq1: 'Delete the conversation with this person on this computer?', dq2: 'Delete the conversation here and ask the other person to delete theirs? If they are offline the request will not arrive.',
    hang: 'Hang up', ringing: 'Calling…', talk: 'In call', inc_a: 'Incoming call', inc_w: 'Incoming walkie-talkie', inc_v: 'Incoming video call', yes: 'Accept', no: 'Decline',
    hold: '🎙 HOLD TO TALK (or Space)', speak: '🔴 TALKING…', wmode: 'Walkie-talkie: the mic is on only while you hold the button',
    vt: '🔒 Confirm connection', vq: 'The code must match on both devices:', vy: 'It matches', vn: 'Does not match', rem: 'Remember device (no code next time)',
    alertT: '⚠ Authentication failed', alertQ: 'could not prove its identity. It may be an impostor; the connection was dropped. If that device reinstalled the app, remove it from trusted (✖) and connect again.', ok: 'OK',
    fp: 'Your fingerprint', trusted: 'Trusted devices', none: '—', clear: '🗑 Clear all history', clq: 'Delete all conversations from this computer?', encOn: 'Data on this computer is encrypted with Windows.', encOff: '⚠ Windows encryption is unavailable: data is stored unencrypted.',
    privnote: 'Contacts and chats are stored only on this computer. There are no servers. Communication goes over the shared Wi-Fi network.', back: 'Back', nocam: 'Camera unavailable — audio-only call.',
    upd_title: 'Update', upd_ver: 'Version', upd_btn: 'Update the app', upd_restart: 'Restart and install', upd_checking: 'Checking for a new version…', upd_none: 'You have the latest version', upd_down: 'Downloading version', upd_ready: 'Downloaded. Press the button to restart and install.', upd_portable: 'The portable version cannot be updated with the button: download the new version manually.', upd_dev: 'Updating is unavailable in this build (run from source or not built on GitHub).', upd_err: 'Update failed:',
    firewall: 'On first start Windows will ask about network access — allow "private networks".', limits: 'Not in the Windows version yet: group chats and calls, files, messages for offline contacts, and relaying through a chain of phones.' },
};

let S = null, lastJson = '';
const ui = { tab: 0, chat: null, draft: '', add: false, paste: '', addErr: false, edit: null, editName: '', wipe: null, menu: false, refreshing: false, remember: true, confirmClear: false };
let call = null, incoming = null;
const t = (k) => (T[S ? S.lang : 'ru'][k]) || k;
const kindOf = (m) => (m === 'w' ? 'purple' : m === 'v' ? 'navy' : 'green');

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c && c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
const btn = (label, kind, onclick, o = {}) => h('button', { class: 'btn ' + kind + (o.cls ? ' ' + o.cls : ''), onclick, disabled: o.disabled }, label);
const cmd = (n, a) => window.api.cmd(n, a || {});
const nameOf = (addr) => { const c = S.contacts.find((x) => x.addr === addr); if (c) return c.name; const p = S.peers.find((x) => x.addr === addr); return p ? p.name : '?'; };
const peerFor = (addr) => S.peers.find((p) => p.addr === addr && p.connected) || null;
const fmtTime = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/* ---------- вид ---------- */
function banner() {
  return h('div', { id: 'banner' }, h('img', { class: 'logo', src: 'logo.png', alt: 'Panacea Universal' }),
    h('div', null, h('div', { class: 'title' }, 'Talk Wi-Fi'), h('div', { class: 'tag' }, t('tagline'))),
    h('button', { class: 'lang', onclick: () => cmd('lang', { lang: S.lang === 'ru' ? 'en' : 'ru' }) }, S.lang === 'ru' ? 'EN' : 'RU'));
}
function loginView() {
  const inp = h('input', { type: 'text', id: 'nick', class: 'grow', maxlength: 20, placeholder: t('nick'), value: S.nick, onkeydown: (e) => { if (e.key === 'Enter') go(); } });
  const go = () => { if (inp.value.trim()) cmd('start', { nick: inp.value }); };
  return h('div', { class: 'body' }, h('h3', null, t('nick')), h('div', { class: 'row' }, inp, btn(t('go'), 'green', go)),
    h('p', { class: 'note' }, t('firewall')), h('p', { class: 'note' }, t('limits')));
}
function callButtons(addr, id, name, small) {
  const online = !!id && !call;
  return ['a', 'w', 'v'].map((m) => btn(m === 'a' ? '📞' : m === 'w' ? '🎙' : '🎥', kindOf(m), (e) => { e.stopPropagation(); ring(addr, id, name, m); }, { disabled: !online, cls: small ? 'small' : '' }));
}
function tabsBar() {
  return h('div', { class: 'tabs' }, [['📡', 'tab_near'], ['👤', 'tab_con'], ['⚙️', 'tab_more']].map(([ic, k], i) =>
    h('div', { class: 'tab' + (ui.tab === i ? ' sel' : ''), onclick: () => { ui.tab = i; render(); } }, h('span', { class: 'ico' }, ic), t(k))));
}
function nearTab() {
  const list = S.peers;
  return h('div', { class: 'scroll' }, list.length ? list.map((p) => h('div', { class: 'card' },
    h('div', { class: 'grow click', onclick: () => { if (p.connected && p.addr) { ui.chat = p.addr; render(); } } }, h('div', { class: 'nm' }, '💬 ' + p.name), h('div', { class: 'sub' }, p.connected ? t('on') : t('search'))),
    p.connected && p.addr && !p.isContact ? btn('👤＋', 'orange', () => cmd('addContactNearby', { id: p.id }), { cls: 'small' }) : null,
    callButtons(p.addr, p.connected ? p.id : null, p.name, true))) : h('p', null, t('empty')));
}
function contactsTab() {
  return h('div', { class: 'scroll' },
    h('div', { class: 'row' }, h('h3', { class: 'grow' }, t('tab_con')), btn(t('addc'), 'orange', () => { ui.add = true; ui.paste = ''; ui.addErr = false; render(); })),
    S.contacts.length ? S.contacts.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => h('div', { class: 'card click', onclick: () => { ui.chat = c.addr; render(); } },
      h('div', { class: 'avatar' }, c.name.slice(0, 1).toUpperCase()), h('div', { class: 'grow' }, h('div', { class: 'nm' }, c.name), h('div', { class: 'sub' }, c.online ? t('direct') : t('offl'))),
      callButtons(c.addr, c.id, c.name, true), btn('✏', 'light', (e) => { e.stopPropagation(); ui.edit = c.addr; ui.editName = c.name; render(); }, { cls: 'small' }))) : h('p', null, t('nocon')));
}
function moreTab() {
  const u = S.update || { s: 'dev' };
  const status = { checking: t('upd_checking'), none: t('upd_none'), downloading: t('upd_down') + ' ' + (u.newVersion || '') + ': ' + (u.pct || 0) + '%', ready: t('upd_ready'), portable: t('upd_portable'), dev: t('upd_dev'), error: t('upd_err') + ' ' + (u.err || '') }[u.s] || '';
  return h('div', { class: 'scroll' }, h('div', { class: 'card', style: 'display:block' },
    h('h3', null, t('upd_title')), h('p', { class: 'note' }, t('upd_ver') + ': ' + (S.version || '')), status ? h('p', { class: 'note' }, status) : null,
    btn('🔄 ' + (u.s === 'ready' ? t('upd_restart') : t('upd_btn')), 'green', () => cmd('updateApp'), { cls: 'big', disabled: ['checking', 'downloading', 'dev', 'portable'].includes(u.s) }),
    h('hr'), h('p', { class: 'note' }, t('privnote')), h('p', { class: 'note' }, S.encrypted ? t('encOn') : t('encOff')),
    h('p', { class: 'note' }, t('fp') + ': ' + S.fp), h('h3', null, t('trusted')),
    S.trusted.length ? S.trusted.map((x) => h('div', { class: 'row' }, h('span', { class: 'grow note' }, x.nick + ' · ' + x.fp), btn('✖', 'light', () => cmd('forgetTrust', { nick: x.nick }), { cls: 'small' }))) : h('p', { class: 'note' }, t('none')),
    h('p', { class: 'note' }, t('limits')), btn(t('clear'), 'light', () => { ui.confirmClear = true; render(); })));
}
function chatView() {
  const addr = ui.chat; const p = peerFor(addr); const msgs = S.chats[addr] || []; const isC = S.contacts.some((c) => c.addr === addr);
  const send = () => { const el = document.getElementById('draft'); const x = ui.draft.trim(); if (x && p) { cmd('chat', { addr, text: x }); ui.draft = ''; if (el) el.value = ''; } };
  return h('div', { class: 'body' },
    h('div', { class: 'row' }, btn('←', 'light', () => { ui.chat = null; ui.menu = false; render(); }, { cls: 'small' }), h('h3', { class: 'grow' }, nameOf(addr)),
      callButtons(addr, p ? p.id : null, nameOf(addr), true),
      h('div', { style: 'position:relative' }, btn('⋮', 'light', () => { ui.menu = !ui.menu; render(); }, { cls: 'small' }),
        ui.menu ? h('div', { style: 'position:absolute;right:0;top:40px;background:#fff;border:2px solid #86bfea;border-radius:12px;padding:6px;z-index:10;display:flex;flex-direction:column;gap:6px;min-width:190px' },
          !isC && p ? btn(t('tocon'), 'orange', () => { ui.menu = false; cmd('addContactNearby', { id: p.id }); }) : null,
          btn(t('delme'), 'light', () => { ui.menu = false; ui.wipe = { addr, both: false }; render(); }),
          btn(t('delboth'), 'light', () => { ui.menu = false; ui.wipe = { addr, both: true }; render(); })) : null)),
    p ? null : h('div', { class: 'note', style: 'color:#b00020;font-weight:700' }, t('offline')),
    h('div', { class: 'msgs', id: 'msgs' }, msgs.map((m) => h('div', { class: 'm' + (m.m ? ' me' : '') }, m.x, h('small', null, fmtTime(m.t))))),
    h('div', { class: 'row' }, h('input', { type: 'text', id: 'draft', class: 'grow', placeholder: t('msg'), value: ui.draft, disabled: !p,
      oninput: (e) => { ui.draft = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') send(); } }), btn(t('send'), 'green', send, { disabled: !p })));
}
function dialog(title, content, buttons) { return h('div', { class: 'overlay' }, h('div', { class: 'dlg' }, h('h2', null, title), content, h('div', { class: 'btns' }, buttons))); }
function dialogs() {
  const out = [];
  if (S.verify) out.push(dialog(t('vt'), h('div', null, h('div', null, S.verify.name), h('div', null, t('vq')), h('div', { class: 'digits' }, S.verify.digits),
    h('label', null, h('input', { type: 'checkbox', checked: ui.remember, onchange: (e) => { ui.remember = e.target.checked; } }), ' ' + t('rem'))),
    [btn(t('vn'), 'red', () => cmd('verify', { accept: false })), btn(t('vy'), 'green', () => cmd('verify', { accept: true, remember: ui.remember }))]));
  if (S.alert) out.push(dialog(t('alertT'), h('p', null, '«' + S.alert + '» ' + t('alertQ')), [btn(t('ok'), 'green', () => cmd('dismissAlert'))]));
  if (incoming) out.push(dialog(t('inc_' + incoming.mode) + ': ' + incoming.name, h('p', null, '📞'), [btn(t('no'), 'red', declineCall), btn(t('yes'), 'green', acceptCall)]));
  if (ui.wipe) out.push(dialog(ui.wipe.both ? t('delboth') : t('delme'), h('p', null, ui.wipe.both ? t('dq2') : t('dq1')),
    [btn(t('cancel'), 'light', () => { ui.wipe = null; render(); }), btn(t('yes'), 'green', () => { const w = ui.wipe; ui.wipe = null; ui.chat = null; cmd('wipe', w); })]));
  if (ui.confirmClear) out.push(dialog(t('clear'), h('p', null, t('clq')), [btn(t('cancel'), 'light', () => { ui.confirmClear = false; render(); }), btn(t('yes'), 'green', () => { ui.confirmClear = false; cmd('clearAll'); })]));
  if (ui.add) {
    const near = S.peers.filter((p) => p.connected && p.addr && !p.isContact);
    out.push(dialog(t('addc'), h('div', null, h('p', { class: 'note' }, t('myid')), h('textarea', { class: 'idbox', readonly: true }, S.myId),
      btn(t('copy'), 'light', () => cmd('copyId'), { cls: 'small' }),
      h('p', null, t('pasteid')), h('textarea', { class: 'idbox grow', id: 'pasteid', oninput: (e) => { ui.paste = e.target.value; ui.addErr = false; } }, ui.paste),
      ui.addErr ? h('p', { style: 'color:#b00020' }, t('bad')) : null,
      near.length ? h('div', null, h('h3', null, t('fromnear')), near.map((p) => h('div', { class: 'row' }, h('span', { class: 'grow' }, p.name), btn('＋', 'green', () => { cmd('addContactNearby', { id: p.id }); }, { cls: 'small' })))) : null),
      [btn(t('cancel'), 'light', () => { ui.add = false; render(); }),
        btn(t('add'), 'green', async () => { if (await cmd('addContactById', { text: ui.paste })) { ui.add = false; render(); } else { ui.addErr = true; render(); } })]));
  }
  if (ui.edit) {
    const c = S.contacts.find((x) => x.addr === ui.edit);
    if (!c) ui.edit = null; else out.push(dialog(t('edit'), h('div', null, h('p', null, t('name')), h('input', { type: 'text', class: 'grow', style: 'width:100%', maxlength: 20, value: ui.editName, oninput: (e) => { ui.editName = e.target.value; } }),
      h('p', { class: 'note' }, 'ID: ' + c.addr.slice(0, 16)), btn(t('delc'), 'red', () => { cmd('deleteContact', { addr: c.addr }); ui.edit = null; })),
      [btn(t('cancel'), 'light', () => { ui.edit = null; render(); }), btn(t('save'), 'green', () => { cmd('renameContact', { addr: c.addr, name: ui.editName }); ui.edit = null; })]));
  }
  return out;
}
function render() {
  if (!S) return;
  const root = document.getElementById('app');
  const act = document.activeElement; const keep = act && act.id; const pos = act && act.selectionStart;
  const kids = [banner()];
  if (!S.started) kids.push(loginView());
  else if (ui.chat) kids.push(chatView());
  else {
    const body = h('div', { class: 'body' }, tabsBar());
    if (ui.tab !== 2) body.append(btn(ui.refreshing ? t('refreshing') : '🔄 ' + t('refresh'), 'green', doRefresh, { cls: 'big', disabled: ui.refreshing }));
    body.append(ui.tab === 0 ? nearTab() : ui.tab === 1 ? contactsTab() : moreTab());
    kids.push(body);
  }
  root.replaceChildren(...kids, ...dialogs());
  const m = document.getElementById('msgs'); if (m) m.scrollTop = m.scrollHeight;
  if (keep) { const el = document.getElementById(keep); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) { /* не текстовое поле */ } } }
}
function doRefresh() { ui.refreshing = true; render(); cmd('refresh'); setTimeout(() => { ui.refreshing = false; render(); }, 6000); }

/* ---------- звонки (WebRTC; сигналы идут через зашифрованную связь, формат совместим с Android) ---------- */
async function startMedia(c) {
  const audio = { echoCancellation: true, noiseSuppression: true };
  let s;
  try { s = await navigator.mediaDevices.getUserMedia({ audio, video: c.mode === 'v' ? { width: 640, height: 480 } : false }); }
  catch (e) {
    if (c.mode !== 'v') throw e;
    s = await navigator.mediaDevices.getUserMedia({ audio, video: false }); c.noCam = true;     // камеры нет — звонок только со звуком
  }
  if (c.mode === 'w') s.getAudioTracks().forEach((x) => { x.enabled = false; });                 // рация: микрофон выключен до нажатия
  return s;
}
function makePc() {
  const c = call; const pc = new RTCPeerConnection({ iceServers: [] });
  c.stream.getTracks().forEach((x) => pc.addTrack(x, c.stream));
  pc.onicecandidate = (e) => { if (e.candidate) cmd('send', { id: c.id, obj: { t: 'ice', m: e.candidate.sdpMid, i: e.candidate.sdpMLineIndex, s: e.candidate.candidate } }); };
  pc.ontrack = (e) => {
    c.remote = e.streams[0] || new MediaStream([e.track]);
    document.getElementById('remoteAudio').srcObject = c.remote;
    const v = document.getElementById('remoteVideo'); if (v && v.srcObject !== c.remote) v.srcObject = c.remote;
  };
  pc.oniceconnectionstatechange = async () => {            // автовосстановление: звонящий перезапускает соединение
    if (pc.iceConnectionState === 'failed' && c.role === 'caller' && call === c) { try { pc.restartIce(); const o = await pc.createOffer({ iceRestart: true }); await pc.setLocalDescription(o); cmd('send', { id: c.id, obj: { t: 'offer', s: o.sdp } }); } catch (e) { /* ждём */ } }
  };
  c.pc = pc; return pc;
}
async function flushIce(c) { for (const x of c.pending) await c.pc.addIceCandidate(x).catch(() => {}); c.pending = []; }
function ring(addr, id, name, mode) {
  if (call || !id) return;
  call = { id, addr, name, mode, role: 'caller', state: 'ringing', pending: [], talking: false, started: 0 };
  cmd('send', { id, obj: { t: 'ring', m: mode } }); renderCall();
}
async function acceptCall() {
  const inc = incoming; incoming = null;
  call = { id: inc.id, addr: inc.addr, name: inc.name, mode: inc.mode, role: 'callee', state: 'talk', pending: [], talking: false, started: Date.now() };
  const c = call;
  c.ready = startMedia(c).then((s) => { c.stream = s; }); c.ready.catch(() => { if (call === c) endCall(true); });
  cmd('send', { id: c.id, obj: { t: 'yes' } }); renderCall(); render();
}
function declineCall() { cmd('send', { id: incoming.id, obj: { t: 'no' } }); incoming = null; render(); }
function endCall(notify) {
  const c = call; if (!c) return; call = null;
  if (notify) cmd('send', { id: c.id, obj: { t: 'bye' } });
  try { c.pc && c.pc.close(); } catch (e) { /* ignore */ }
  if (c.stream) c.stream.getTracks().forEach((x) => x.stop());
  document.getElementById('remoteAudio').srcObject = null; renderCall(); render();
}
function setTalking(on) { if (!call || call.mode !== 'w' || !call.stream) return; call.talking = on; call.stream.getAudioTracks().forEach((x) => { x.enabled = on; }); renderCall(); }
window.api.onSignal(async (m) => {
  const o = m.obj || {};
  try {
    if (o.t === 'ring') {
      if (call || incoming) { cmd('send', { id: m.id, obj: { t: 'no' } }); return; }
      incoming = { id: m.id, addr: m.addr, name: m.name, mode: ['a', 'w', 'v'].includes(o.m) ? o.m : 'a' }; render();
    } else if (o.t === 'yes' && call && call.role === 'caller' && call.state === 'ringing' && call.id === m.id) {
      const c = call; c.state = 'talk'; c.started = Date.now(); renderCall();
      c.stream = await startMedia(c); makePc();
      const off = await c.pc.createOffer(); await c.pc.setLocalDescription(off); cmd('send', { id: c.id, obj: { t: 'offer', s: off.sdp } });
    } else if ((o.t === 'no' || o.t === 'bye' || o.t === 'down')) {
      if (call && call.id === m.id) endCall(false); else if (incoming && incoming.id === m.id) { incoming = null; render(); }
    } else if (o.t === 'offer' && call && call.id === m.id && call.role === 'callee') {
      await call.ready; const c = call; if (!c) return; if (!c.pc) makePc();
      await c.pc.setRemoteDescription({ type: 'offer', sdp: String(o.s) }); await flushIce(c);
      const ans = await c.pc.createAnswer(); await c.pc.setLocalDescription(ans); cmd('send', { id: c.id, obj: { t: 'answer', s: ans.sdp } });
    } else if (o.t === 'answer' && call && call.pc && call.id === m.id) {
      await call.pc.setRemoteDescription({ type: 'answer', sdp: String(o.s) }); await flushIce(call);
    } else if (o.t === 'ice' && call && call.id === m.id) {
      const cand = { candidate: String(o.s), sdpMid: o.m, sdpMLineIndex: o.i };
      if (call.pc && call.pc.remoteDescription) await call.pc.addIceCandidate(cand).catch(() => {}); else call.pending.push(cand);
    }
  } catch (e) { endCall(true); }
});
function renderCall() {
  const layer = document.getElementById('callLayer');
  if (!call) { layer.replaceChildren(); return; }
  const c = call; const vid = c.mode === 'v' && !c.noCam;
  const kids = [h('div', { class: 'callname' }, (c.mode === 'v' ? '🎥 ' : c.mode === 'w' ? '🎙 ' : '📞 ') + c.name),
    h('div', { id: 'ctimer' }, c.state === 'ringing' ? t('ringing') : t('talk')), c.noCam ? h('div', { class: 'note' }, t('nocam')) : null];
  if (vid) {
    const rv = h('video', { id: 'remoteVideo', autoplay: true, playsinline: true }); const lv = h('video', { id: 'localVideo', autoplay: true, playsinline: true, muted: true });
    rv.muted = true;                                              // звук собеседника играет через отдельный <audio>
    if (c.remote) rv.srcObject = c.remote; if (c.stream) { lv.srcObject = c.stream; lv.muted = true; }
    kids.push(h('div', { class: 'vids' }, rv, lv));
  } else kids.push(h('div', { style: 'flex:1' }));
  if (c.mode === 'w' && c.state === 'talk') {
    kids.push(h('div', { class: 'note' }, t('wmode')));
    const b = btn(c.talking ? t('speak') : t('hold'), c.talking ? 'red' : 'green', () => {}, { cls: 'ptt' });
    b.addEventListener('mousedown', () => setTalking(true)); b.addEventListener('mouseup', () => setTalking(false)); b.addEventListener('mouseleave', () => setTalking(false));
    kids.push(b);
  }
  kids.push(btn(t('hang'), 'red', () => endCall(true), { cls: 'big' }));
  layer.replaceChildren(h('div', { class: 'call' }, ...kids));
}
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && call && call.mode === 'w' && !e.repeat && !(document.activeElement && document.activeElement.tagName === 'INPUT')) { e.preventDefault(); setTalking(true); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space' && call && call.mode === 'w') setTalking(false); });
setInterval(() => { if (call && call.state === 'talk' && call.started) { const s = Math.floor((Date.now() - call.started) / 1000); const el = document.getElementById('ctimer'); if (el) el.textContent = t('talk') + ' · ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); } }, 1000);

window.api.onState((s) => { const j = JSON.stringify(s); if (j === lastJson) return; lastJson = j; S = s; if (!S.started) ui.chat = null; render(); });
cmd('state').then((s) => { S = s; lastJson = JSON.stringify(s); render(); });
