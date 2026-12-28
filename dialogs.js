// Shared in-app dialogs (replace the browser's alert / confirm).
// uiDialog({ title, message | html, buttons, cancelValue, result }) → Promise<value>
//   buttons: [{ label, value, kind: 'primary' | 'danger' | 'secondary', left: bool, focus: bool }]
//   Escape or a click outside the box resolves to cancelValue.
//   result(value, root): optional, reads form values from the box before it closes.
// uiConfirm({ title, message, okText, danger }) → Promise<boolean>
// uiAlert(message, title?) → Promise<void>
(function () {
  const css = `
.uid-overlay { position: fixed; inset: 0; background: rgba(17,24,39,.45); z-index: 500; display: flex; align-items: center; justify-content: center; padding: 16px; }
.uid-box { background: #fff; border-radius: 14px; width: 440px; max-width: 96vw; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,.18);
  padding: 26px 28px 0; font-family: inherit; color: #111827; }
.uid-box h2 { font-size: 17px; font-weight: 700; margin: 0 0 8px; overflow-wrap: anywhere; }
.uid-msg { font-size: 13.5px; color: #6b7280; line-height: 1.5; white-space: pre-line; overflow-wrap: anywhere; }
.uid-btns { display: flex; gap: 8px; justify-content: flex-end; margin-top: 22px; padding: 18px 0 22px; border-top: 1px solid #e0e4f0; }
.uid-btns button { border-radius: 8px; padding: 9px 20px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; font-family: inherit; }
.uid-btns button:focus-visible { outline: 2px solid #4f46e5; outline-offset: 2px; }
.uid-btns .secondary { background: #f1f5f9; color: #111827; } .uid-btns .secondary:hover { background: #e2e8f0; }
.uid-btns .primary { background: #4f46e5; color: #fff; } .uid-btns .primary:hover { background: #4338ca; }
.uid-btns .danger { background: #fee2e2; color: #dc2626; } .uid-btns .danger:hover { background: #fecaca; }
.uid-btns .left { margin-right: auto; }`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  window.uiDialog = function (opts) {
    return new Promise(resolve => {
      const prevFocus = document.activeElement;
      const ov = document.createElement('div');
      ov.className = 'uid-overlay';
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      const id = 'uid-t-' + Math.random().toString(36).slice(2, 8);
      ov.setAttribute('aria-labelledby', id);
      const buttons = opts.buttons || [{ label: 'OK', value: true, kind: 'primary', focus: true }];
      ov.innerHTML = `<div class="uid-box">
        <h2 id="${id}">${esc(opts.title || '')}</h2>
        ${opts.html != null ? opts.html : `<div class="uid-msg">${esc(opts.message || '')}</div>`}
        <div class="uid-btns">${buttons.map((b, i) =>
          `<button type="button" data-i="${i}" class="${b.kind || 'secondary'}${b.left ? ' left' : ''}">${esc(b.label)}</button>`).join('')}</div>
      </div>`;
      const done = value => {
        const out = opts.result ? opts.result(value, ov) : value;
        document.removeEventListener('keydown', onKey, true);
        ov.remove();
        if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) {}
        resolve(out);
      };
      const onKey = e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(opts.cancelValue); }
      };
      ov.addEventListener('click', e => {
        if (e.target === ov) { done(opts.cancelValue); return; }
        const btn = e.target.closest('button[data-i]');
        if (btn) done(buttons[+btn.dataset.i].value);
      });
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(ov);
      const fi = Math.max(0, buttons.findIndex(b => b.focus));
      ov.querySelectorAll('.uid-btns button')[fi]?.focus();
    });
  };

  window.uiConfirm = function ({ title, message, okText = 'OK', cancelText = 'Cancel', danger = false }) {
    return uiDialog({
      title, message, cancelValue: false,
      buttons: [
        { label: cancelText, value: false, kind: 'secondary', focus: danger },  // destructive: Enter does not delete by accident
        { label: okText, value: true, kind: danger ? 'danger' : 'primary', focus: !danger },
      ],
    });
  };

  window.uiAlert = function (message, title) {
    const msg = String(message ?? '');
    const t = title || (/^(error|could not)/i.test(msg) ? 'Something went wrong' : 'Please check');
    return uiDialog({ title: t, message: msg, cancelValue: undefined, buttons: [{ label: 'OK', value: undefined, kind: 'primary', focus: true }] });
  };
})();
