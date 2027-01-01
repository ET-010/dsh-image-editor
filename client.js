window.__ModuleLoader__.load({
  id: 'dsh-image-editor',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'dsh-image-editor';
    const MAX_EDGE = 2560;
    const HISTORY_LIMIT = 12;
    const MIN_ZOOM = 0.25;
    const MAX_ZOOM = 8;
    const ZOOM_STEP = 1.25;
    const EMPTY_LIST = [];
    function selectAttachmentIds(state) {
      return state && state.attachmentIds ? state.attachmentIds : EMPTY_LIST;
    }
    const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#111827', '#ffffff'];
    const TOOLS = [
      { id: 'pan', key: 'tool.pan', d: 'M9 2h6a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z M12 2v7' },
      { id: 'pen', key: 'tool.pen', d: 'M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z M15 5l4 4' },
      { id: 'line', key: 'tool.line', d: 'M5 19L19 5' },
      { id: 'arrow', key: 'tool.arrow', d: 'M5 19L19 5 M11 5h8v8' },
      { id: 'rect', key: 'tool.rect', d: 'M4 6h16v12H4z' },
      { id: 'ellipse', key: 'tool.ellipse', d: 'M12 5a8 7 0 1 0 0 14a8 7 0 0 0 0-14' },
      { id: 'text', key: 'tool.text', d: 'M5 5h14 M12 5v14 M9 19h6' },
      { id: 'crop', key: 'tool.crop', d: 'M6 2v14a2 2 0 0 0 2 2h14 M18 22V8a2 2 0 0 0-2-2H2' },
      { id: 'number', key: 'tool.number', d: 'M12 3.2a8.8 8.8 0 1 0 0 17.6a8.8 8.8 0 0 0 0-17.6 M12 8v8 M9.5 10.5 12 8' },
    ];

    /** Simplified Chinese copy. */
    const zh = {
      'title': '编辑图片',
      'menu.edit': '编辑图片',
      'tool.pan': '拖动',
      'tool.pen': '画笔',
      'tool.line': '直线',
      'tool.arrow': '箭头',
      'tool.rect': '矩形',
      'tool.ellipse': '椭圆',
      'tool.text': '文字',
      'tool.crop': '裁剪',
      'tool.number': '序号',
      'action.undo': '撤销',
      'action.redo': '重做',
      'action.cancel': '取消',
      'action.done': '完成',
      'action.close': '关闭',
      'action.closeLabel': '关闭图片编辑',
      'action.zoomOut': '缩小',
      'action.zoomIn': '放大',
      'color.label': '颜色',
      'width.label': '线宽',
      'text.placeholder': '输入文字，回车确认',
      'hint': '拖动绘制；文字工具点击画布后输入；序号工具点击图片依次放置 1、2、3…；「拖动」工具或图片外的空白处可移动放大后的图片；Ctrl+滚轮缩放；Ctrl+Z 撤销，Ctrl+Y 重做',
      'loading': '正在加载图片…',
      'loadFailed': '图片加载失败：{message}',
      'exportFailed': '导出图片失败',
      'unavailable': '当前会话暂不可用，请稍后重试',
      'busy': '当前会话正在提交，请稍后再试',
      'steer.addFailed': '未能把编辑后的图片加入「插话」框，请确认「插话」插件仍在运行且图片数量未超限',
      'steer.removeFailed': '编辑后的图片已加入「插话」框，但原图没有自动移除，请手动点掉原图',
      'saving': '正在放入输入框…',
      'preview.alt': '图片预览',
    };

    /** English copy. */
    const en = {
      'title': 'Edit image',
      'menu.edit': 'Edit image',
      'tool.pan': 'Drag',
      'tool.pen': 'Brush',
      'tool.line': 'Line',
      'tool.arrow': 'Arrow',
      'tool.rect': 'Rectangle',
      'tool.ellipse': 'Ellipse',
      'tool.text': 'Text',
      'tool.crop': 'Crop',
      'tool.number': 'Number',
      'action.undo': 'Undo',
      'action.redo': 'Redo',
      'action.cancel': 'Cancel',
      'action.done': 'Done',
      'action.close': 'Close',
      'action.closeLabel': 'Close image editor',
      'action.zoomOut': 'Zoom out',
      'action.zoomIn': 'Zoom in',
      'color.label': 'Color',
      'width.label': 'Stroke width',
      'text.placeholder': 'Type text, press Enter',
      'hint': 'Drag to draw; with Text, click the canvas then type; with Number, click the image to drop 1, 2, 3…; use Drag, or the empty stage around the picture, to move a zoomed image; Ctrl+wheel zoom; Ctrl+Z undo, Ctrl+Y redo',
      'loading': 'Loading image…',
      'loadFailed': 'Failed to load image: {message}',
      'exportFailed': 'Failed to export image',
      'unavailable': 'The session is unavailable right now. Please try again shortly.',
      'busy': 'The composer is submitting. Please try again shortly.',
      'steer.addFailed': 'Could not add the edited image to the Steer box. Make sure the Steer plugin is still active and the image limit is not reached.',
      'steer.removeFailed': 'The edited image was added to the Steer box, but the original could not be removed automatically. Please remove the original manually.',
      'saving': 'Adding to composer…',
      'preview.alt': 'Image preview',
    };

    // ------------------------------------------------------------------
    // Module-scoped store: the image menu sets the pending target; the dock
    // component rendered inside the Session's composer shows the dialog and
    // owns the draft-attachment hand-off into that Session.
    // ------------------------------------------------------------------
    const editor = { target: null, seq: 0, listeners: new Set() };
    function emitEditor() {
      for (const listener of editor.listeners) {
        try { listener(); } catch (e) { /* keep other listeners alive */ }
      }
    }
    function openEditor(target) {
      editor.target = target;
      editor.seq += 1;
      emitEditor();
    }
    function closeEditor() {
      if (editor.target === null) return;
      editor.target = null;
      editor.seq += 1;
      emitEditor();
    }
    function subscribeEditor(listener) {
      editor.listeners.add(listener);
      return function () { editor.listeners.delete(listener); };
    }
    function openEditorFor(entry) {
      const next = { url: entry.url, name: entry.name, mediaType: entry.mediaType };
      if (entry.id) next.replaceDraftId = entry.id;
      if (entry.steerUrl) {
        next.steerUrl = entry.steerUrl;
        next.steerRoot = entry.steerRoot;
      }
      openEditor(next);
    }

    // ------------------------------------------------------------------
    // Compatibility with the community "插话" (dsh-steer-note) plugin. Its
    // pending images live in that plugin's own state and never pass through
    // the official composer attachment rail, so we append the edited copy
    // through its hidden file input and then click the remove button of the
    // original preview once the new preview has appeared.
    // ------------------------------------------------------------------
    function steerError(code, message) {
      const err = new Error(message || code);
      err.code = code;
      return err;
    }
    function steerPoll(timeoutMs, check) {
      const deadline = Date.now() + timeoutMs;
      return new Promise(function (resolve) {
        function tick() {
          let value = null;
          try { value = check(); } catch (e) { value = null; }
          if (value) return resolve(value);
          if (Date.now() > deadline) return resolve(null);
          window.setTimeout(tick, 60);
        }
        tick();
      });
    }
    function findSteerRoot(target) {
      const root = target && target.steerRoot;
      if (root && root.isConnected) return root;
      const roots = document.querySelectorAll('.dsh-steer-note-root');
      const url = target && target.steerUrl;
      if (url) {
        for (let i = 0; i < roots.length; i++) {
          const imgs = roots[i].querySelectorAll('.dsh-steer-note-preview img');
          for (let j = 0; j < imgs.length; j++) {
            if (imgs[j].src === url) return roots[i];
          }
        }
      }
      return roots.length === 1 ? roots[0] : null;
    }
    async function addToSteerNote(target, file) {
      const root = findSteerRoot(target);
      if (!root) throw steerError('steerAdd');
      const input = root.querySelector('input[type="file"]');
      if (!input) throw steerError('steerAdd');
      const before = new Set();
      const imgsBefore = root.querySelectorAll('.dsh-steer-note-preview img');
      for (let i = 0; i < imgsBefore.length; i++) before.add(imgsBefore[i].src);
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      const added = await steerPoll(8000, function () {
        const imgs = root.querySelectorAll('.dsh-steer-note-preview img');
        for (let i = 0; i < imgs.length; i++) {
          if (!before.has(imgs[i].src)) return imgs[i].src;
        }
        return null;
      });
      if (!added) throw steerError('steerAdd');
      return added;
    }
    async function removeFromSteerNote(target) {
      const root = findSteerRoot(target);
      if (!root) return true;
      const oldUrl = target && target.steerUrl;
      if (!oldUrl) return true;
      function oldPreview() {
        const items = root.querySelectorAll('.dsh-steer-note-preview');
        for (let i = 0; i < items.length; i++) {
          const img = items[i].querySelector('img');
          if (img && img.src === oldUrl) return items[i];
        }
        return null;
      }
      if (!oldPreview()) return true;
      const clicked = await steerPoll(4000, function () {
        const item = oldPreview();
        if (!item) return true;
        const btn = item.querySelector('button');
        if (!btn || btn.disabled) return null;
        btn.click();
        return true;
      });
      if (!clicked) throw steerError('steerRemove');
      const gone = await steerPoll(4000, function () { return !oldPreview(); });
      if (!gone) throw steerError('steerRemove');
      return true;
    }

    // ------------------------------------------------------------------
    // Small helpers.
    // ------------------------------------------------------------------
    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

    function loadImage(src) {
      return new Promise(function (resolve, reject) {
        const img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error('image load error')); };
        img.src = src;
      });
    }

    function snapshot(canvas) {
      try { return canvas.toDataURL('image/png'); } catch (e) { return null; }
    }

    function normRect(a, b) {
      return {
        x: Math.min(a.x, b.x),
        y: Math.min(a.y, b.y),
        w: Math.abs(a.x - b.x),
        h: Math.abs(a.y - b.y),
      };
    }

    function pointOf(e, canvas) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * canvas.width / rect.width,
        y: (e.clientY - rect.top) * canvas.height / rect.height,
      };
    }

    function drawShape(ctx, toolId, from, to, color, width) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (toolId === 'line') {
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      } else if (toolId === 'arrow') {
        const angle = Math.atan2(to.y - from.y, to.x - from.x);
        const head = Math.max(12, width * 4);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(to.x, to.y);
        ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 7), to.y - head * Math.sin(angle - Math.PI / 7));
        ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 7), to.y - head * Math.sin(angle + Math.PI / 7));
        ctx.closePath();
        ctx.fill();
      } else if (toolId === 'rect') {
        ctx.strokeRect(
          Math.min(from.x, to.x), Math.min(from.y, to.y),
          Math.abs(to.x - from.x), Math.abs(to.y - from.y),
        );
      } else if (toolId === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(
          (from.x + to.x) / 2, (from.y + to.y) / 2,
          Math.abs(to.x - from.x) / 2, Math.abs(to.y - from.y) / 2,
          0, 0, Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    function svgIcon(d) {
      return h('svg', {
        viewBox: '0 0 24 24', width: 18, height: 18,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: d }));
    }

    function contrastText(color) {
      const m = /^#?([0-9a-f]{6})$/i.exec(String(color || ''));
      if (!m) return '#ffffff';
      const v = parseInt(m[1], 16);
      const r = (v >> 16) & 255;
      const g = (v >> 8) & 255;
      const b = v & 255;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return lum > 0.62 ? '#111827' : '#ffffff';
    }

    // Number stamp: a filled circle in the current color with a centered
    // number whose contrast follows the fill. Radius follows the stroke width
    // slider (a thicker "pen" gives bigger badges); the center is clamped so
    // the badge stays fully inside the picture.
    function drawNumber(ctx, x, y, n, color, width, cw, ch) {
      const r = Math.max(10, 12 + width * 2);
      const cx = clamp(x, r + 1, Math.max(r + 1, cw - r - 1));
      const cy = clamp(y, r + 1, Math.max(r + 1, ch - r - 1));
      const label = String(n);
      const family = 'system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      let size = Math.round(r * 1.25);
      ctx.font = '700 ' + size + 'px ' + family;
      const tw = ctx.measureText(label).width;
      const maxW = r * 1.35;
      if (tw > maxW) {
        size = Math.max(8, Math.floor(size * maxW / tw));
        ctx.font = '700 ' + size + 'px ' + family;
      }
      ctx.fillStyle = contrastText(color);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy + size * 0.04);
      ctx.restore();
    }

    const TEXT_FAMILY = 'system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif';

    // Draw text so that (x, y) is the text cursor position: the left edge of
    // the ink horizontally and the vertical center of the ink vertically.
    // That is where the mouse I-beam hotspot sits when the user clicks, so the
    // caret line (full glyph height, centered on the click) lines up with the
    // text instead of the click sitting on the text's top-left corner.
    function drawText(ctx, value, x, y, color, fontSize) {
      const str = value || ' ';
      ctx.save();
      ctx.font = '600 ' + fontSize + 'px ' + TEXT_FAMILY;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = color;
      const m = ctx.measureText(str);
      const left = m.actualBoundingBoxLeft || 0;
      const right = m.actualBoundingBoxRight != null ? m.actualBoundingBoxRight : Math.max(0, (m.width || 0) - left);
      const ascent = m.actualBoundingBoxAscent != null ? m.actualBoundingBoxAscent : fontSize * 0.8;
      const descent = m.actualBoundingBoxDescent || 0;
      const h = ascent + descent;
      const top = y - h / 2;
      ctx.fillText(str, x + left, top + ascent);
      ctx.restore();
      return { x: x, y: top, w: left + right, h: h };
    }

    // Live preview while typing: the draft is painted on the canvas itself
    // (from the pre-text snapshot), so what is on screen is exactly what gets
    // committed — nothing moves when Enter is pressed.
    function drawTextPreview(ctx, draft) {
      const canvas = ctx.canvas;
      if (draft.baseCanvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(draft.baseCanvas, 0, 0);
      }
      const pad = Math.max(3, Math.round(draft.fontSize * 0.15));
      let box;
      if (draft.value) {
        box = drawText(ctx, draft.value, draft.x, draft.y, draft.color, draft.fontSize);
      } else {
        // Nothing typed yet: show the placeholder at the click point, faded.
        ctx.save();
        ctx.globalAlpha = 0.45;
        box = drawText(ctx, draft.placeholder || '…', draft.x, draft.y, draft.color, draft.fontSize);
        ctx.restore();
      }
      const bw = Math.max(box.w, draft.fontSize * 0.45);
      ctx.save();
      ctx.strokeStyle = draft.color;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = Math.max(1, draft.fontSize * 0.045);
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(box.x - pad, box.y - pad, bw + pad * 2, box.h + pad * 2);
      if (draft.value) {
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = draft.color;
        const cw = Math.max(1.5, draft.fontSize * 0.06);
        ctx.fillRect(box.x + box.w + 3, box.y, cw, box.h);
      }
      ctx.restore();
    }

    function iconButtonStyle(active) {
      return {
        width: 34, height: 34, padding: 0, display: 'inline-grid', placeItems: 'center',
        // brand-primary resolves to neutral ink in the DSH token sheet; the
        // business-blue token stays visibly blue in both palettes.
        border: '1px solid ' + (active ? 'var(--dsw-alias-state-business-primary, #2563eb)' : 'transparent'),
        borderRadius: 8,
        background: active ? 'var(--dsw-alias-bg-interactive-selected, rgba(37,99,235,.12))' : 'transparent',
        color: active ? 'var(--dsw-alias-state-business-primary, #2563eb)' : 'var(--dsw-alias-label-primary, #111827)',
        cursor: 'pointer',
      };
    }

    // Tool buttons carry a visible caption under the icon: several glyphs
    // (line / arrow / crop) read alike at 18px, so the name is what tells
    // them apart at a glance.
    function toolButtonStyle(active) {
      return {
        minWidth: 42, padding: '4px 5px 3px', display: 'inline-flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 2,
        border: '1px solid ' + (active ? 'var(--dsw-alias-state-business-primary, #2563eb)' : 'transparent'),
        borderRadius: 8,
        background: active ? 'var(--dsw-alias-bg-interactive-selected, rgba(37,99,235,.12))' : 'transparent',
        color: active ? 'var(--dsw-alias-state-business-primary, #2563eb)' : 'var(--dsw-alias-label-primary, #111827)',
        cursor: 'pointer', font: 'inherit', lineHeight: 1,
      };
    }

    function secondaryButtonStyle() {
      return {
        height: 34, padding: '0 14px', borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-l2, #d1d5db)',
        background: 'transparent', color: 'var(--dsw-alias-label-primary, #111827)',
        cursor: 'pointer', fontSize: 13, fontWeight: 500, font: 'inherit',
      };
    }

    function primaryButtonStyle(disabled) {
      return {
        height: 34, padding: '0 18px', borderRadius: 8, border: 'none',
        // Same semantic pair as the official primary send control: info fill +
        // on-color ink, with the disabled state carried by opacity.
        background: 'var(--dsw-alias-button-info-fill, #3b82f6)',
        color: 'var(--dsw-alias-label-on-color, #ffffff)',
        opacity: disabled ? 0.4 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: 13, fontWeight: 600, font: 'inherit',
      };
    }

    const DIALOG_CSS = [
      '.dsh-image-editor::backdrop{background:rgba(15,23,42,.62);backdrop-filter:blur(2px)}',
      '.dsh-image-editor{font-family:inherit}',
      '.dsh-image-editor input[type="range"]{accent-color:var(--dsw-alias-state-business-primary, #2563eb)}',
      '.dsh-image-editor .dsh-ie-btn:hover:not(:disabled){filter:brightness(.96)}',
      '.dsh-image-editor .dsh-ie-icon:hover:not(:disabled){background:var(--dsw-alias-bg-hover, rgba(0,0,0,.05))}',
    ].join('');

    // ------------------------------------------------------------------
    // Editor dialog.
    // ------------------------------------------------------------------
    function EditorDialog(props) {
      const target = props.target;
      const sessionId = props.sessionId;
      const ordinary = props.ordinary;
      const inputActions = props.inputActions;
      const conversationOf = props.conversationOf;
      const t = props.t;
      const onDone = props.onDone;

      const [loading, setLoading] = React.useState(true);
      const [loadError, setLoadError] = React.useState(null);
      const [tool, setTool] = React.useState('pen');
      const [color, setColor] = React.useState(COLORS[0]);
      const [width, setWidth] = React.useState(4);
      const [undoDepth, setUndoDepth] = React.useState(0);
      const [redoDepth, setRedoDepth] = React.useState(0);
      const [saving, setSaving] = React.useState(false);
      const [saveError, setSaveError] = React.useState(null);
      const [textDraft, setTextDraft] = React.useState(null);
      const [zoom, setZoom] = React.useState(1);
      const [fit, setFit] = React.useState(1);
      const [natural, setNatural] = React.useState({ w: 0, h: 0 });
      const [panning, setPanning] = React.useState(false);

      const dialogRef = React.useRef(null);
      const canvasRef = React.useRef(null);
      const baseRef = React.useRef(null);
      const historyRef = React.useRef({ undo: [], redo: [] });
      const numberSeqRef = React.useRef(1);
      const drawingRef = React.useRef(null);
      const textDraftRef = React.useRef(null);
      const textInputRef = React.useRef(null);
      const restoreRef = React.useRef(0);
      const stageRef = React.useRef(null);
      const zoomRef = React.useRef(1);
      const fitRef = React.useRef(1);
      const zoomAnchorRef = React.useRef(null);
      const panRef = React.useRef(null);
      const steerAddedRef = React.useRef(false);
      const doneRef = React.useRef(onDone);
      doneRef.current = onDone;
      zoomRef.current = zoom;
      fitRef.current = fit;

      // Show the dialog as a native modal (top layer, focus trap, Escape).
      React.useEffect(function () {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        function onCancelEvent(e) {
          e.preventDefault();
          doneRef.current();
        }
        dialog.addEventListener('cancel', onCancelEvent);
        if (!dialog.open) {
          if (typeof dialog.showModal === 'function') dialog.showModal();
          else dialog.setAttribute('open', '');
        }
        return function () {
          dialog.removeEventListener('cancel', onCancelEvent);
          try { if (dialog.open) dialog.close(); } catch (e) { /* already closed */ }
        };
      }, []);

      // Fit scale (zoom = 1) of the canvas inside the stage. Computed in JS so
      // the displayed size can be scaled independently of the window fit.
      function computeFit() {
        const canvas = canvasRef.current;
        const stage = stageRef.current;
        if (!canvas || !stage || !canvas.width || !canvas.height) return 1;
        const availW = Math.max(80, stage.clientWidth - 32);
        const availH = Math.max(80, Math.round(window.innerHeight * 0.54));
        return Math.max(0.02, Math.min(1, availW / canvas.width, availH / canvas.height));
      }

      // Zoom around a point (client coords) — or the visible middle of the
      // stage when no point is given — keeping that image point fixed.
      function applyZoom(next, clientX, clientY) {
        const stage = stageRef.current;
        const canvas = canvasRef.current;
        if (!stage || !canvas || !canvas.width || !canvas.height) return;
        const z = clamp(Math.round(next * 1000) / 1000, MIN_ZOOM, MAX_ZOOM);
        if (z === zoomRef.current) return;
        const rect = canvas.getBoundingClientRect();
        const srect = stage.getBoundingClientRect();
        const centerX = srect.left + stage.clientLeft + stage.clientWidth / 2;
        const centerY = srect.top + stage.clientTop + stage.clientHeight / 2;
        let px = typeof clientX === 'number' ? clientX : centerX;
        let py = typeof clientY === 'number' ? clientY : centerY;
        if (px < rect.left || px > rect.right || py < rect.top || py > rect.bottom) {
          px = centerX;
          py = centerY;
        }
        const fx = rect.width > 0 ? clamp((px - rect.left) / rect.width, 0, 1) : 0.5;
        const fy = rect.height > 0 ? clamp((py - rect.top) / rect.height, 0, 1) : 0.5;
        zoomAnchorRef.current = { fx: fx, fy: fy, px: px, py: py };
        zoomRef.current = z;
        setZoom(z);
      }

      // After the new size is rendered, scroll the stage so the anchored image
      // point stays under the same spot of the viewport.
      React.useEffect(function () {
        const anchor = zoomAnchorRef.current;
        zoomAnchorRef.current = null;
        const stage = stageRef.current;
        const canvas = canvasRef.current;
        if (!anchor || !stage || !canvas) return;
        const rect = canvas.getBoundingClientRect();
        const dx = rect.left + rect.width * anchor.fx - anchor.px;
        const dy = rect.top + rect.height * anchor.fy - anchor.py;
        stage.scrollLeft = stage.scrollLeft + dx;
        stage.scrollTop = stage.scrollTop + dy;
      }, [zoom, fit, natural.w, natural.h]);

      // Ctrl + wheel (and trackpad pinch, which arrives as ctrl+wheel) zooms
      // instead of letting the browser zoom the whole page.
      React.useEffect(function () {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        function onWheel(e) {
          if (!e.ctrlKey && !e.metaKey) return;
          e.preventDefault();
          const factor = Math.exp(-e.deltaY * 0.0015);
          applyZoom(zoomRef.current * factor, e.clientX, e.clientY);
        }
        dialog.addEventListener('wheel', onWheel, { passive: false });
        return function () { dialog.removeEventListener('wheel', onWheel); };
      }, []);

      // Keep the fit scale in sync with the window size.
      React.useEffect(function () {
        function onResize() {
          const next = computeFit();
          if (Math.abs(next - fitRef.current) > 0.0005) setFit(next);
        }
        window.addEventListener('resize', onResize);
        return function () { window.removeEventListener('resize', onResize); };
      }, []);

      // Load the source image from the captured menu target URL.
      React.useEffect(function () {
        let alive = true;
        setLoading(true);
        setLoadError(null);
        setZoom(1);
        zoomRef.current = 1;
        zoomAnchorRef.current = null;
        setNatural({ w: 0, h: 0 });
        (async function () {
          if (!target || !target.url) throw new Error('missing image url');
          let img;
          let objectUrl = null;
          try {
            const res = await fetch(target.url, { credentials: 'include' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const blob = await res.blob();
            objectUrl = URL.createObjectURL(blob);
            img = await loadImage(objectUrl);
          } catch (fetchError) {
            img = await loadImage(target.url);
          } finally {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
          }
          if (!alive) return;
          const canvas = canvasRef.current;
          if (!canvas) return;
          const nw = img.naturalWidth || img.width;
          const nh = img.naturalHeight || img.height;
          if (!nw || !nh) throw new Error('empty image');
          const scale = Math.min(1, MAX_EDGE / Math.max(nw, nh));
          canvas.width = Math.max(1, Math.round(nw * scale));
          canvas.height = Math.max(1, Math.round(nh * scale));
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          historyRef.current = { undo: [], redo: [] };
          numberSeqRef.current = 1;
          setUndoDepth(0);
          setRedoDepth(0);
          setNatural({ w: canvas.width, h: canvas.height });
          const nextFit = computeFit();
          fitRef.current = nextFit;
          setFit(nextFit);
          setLoading(false);
        })().catch(function (error) {
          if (alive) {
            setLoadError(String(error && error.message ? error.message : error));
            setLoading(false);
          }
        });
        return function () { alive = false; };
      }, [target && target.url]);

      function pushHistory(url) {
        if (!url) return;
        const hist = historyRef.current;
        // Each entry carries the number counter as it stood before that step,
        // so undo/redo put the "next number" back in sync with the pixels.
        hist.undo.push({ url: url, seq: numberSeqRef.current });
        if (hist.undo.length > HISTORY_LIMIT) hist.undo.shift();
        hist.redo = [];
        setUndoDepth(hist.undo.length);
        setRedoDepth(0);
      }

      function restoreSnapshot(url) {
        const token = ++restoreRef.current;
        const img = new Image();
        img.onload = function () {
          if (token !== restoreRef.current) return;
          const canvas = canvasRef.current;
          if (!canvas) return;
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          setNatural({ w: canvas.width, h: canvas.height });
          setFit(computeFit());
        };
        img.src = url;
      }

      function undo() {
        if (loading || loadError) return;
        const hist = historyRef.current;
        const canvas = canvasRef.current;
        if (!canvas || hist.undo.length === 0) return;
        const prev = hist.undo.pop();
        const current = snapshot(canvas);
        if (current) hist.redo.push({ url: current, seq: numberSeqRef.current });
        if (hist.redo.length > HISTORY_LIMIT) hist.redo.shift();
        restoreSnapshot(prev.url);
        numberSeqRef.current = prev.seq;
        setUndoDepth(hist.undo.length);
        setRedoDepth(hist.redo.length);
      }

      function redo() {
        if (loading || loadError) return;
        const hist = historyRef.current;
        const canvas = canvasRef.current;
        if (!canvas || hist.redo.length === 0) return;
        const next = hist.redo.pop();
        const current = snapshot(canvas);
        if (current) hist.undo.push({ url: current, seq: numberSeqRef.current });
        if (hist.undo.length > HISTORY_LIMIT) hist.undo.shift();
        restoreSnapshot(next.url);
        numberSeqRef.current = next.seq;
        setUndoDepth(hist.undo.length);
        setRedoDepth(hist.redo.length);
      }

      const actionsRef = React.useRef({ undo: undo, redo: redo });
      actionsRef.current = { undo: undo, redo: redo };

      React.useEffect(function () {
        function onKeyDown(e) {
          if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
          const k = (e.key || '').toLowerCase();
          if (k !== 'z' && k !== 'y') return;
          const el = document.activeElement;
          if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
          e.preventDefault();
          if (k === 'y' || e.shiftKey) actionsRef.current.redo();
          else actionsRef.current.undo();
        }
        window.addEventListener('keydown', onKeyDown);
        return function () { window.removeEventListener('keydown', onKeyDown); };
      }, []);
      const textKey = textDraft ? textDraft.x + ':' + textDraft.y : '';
      React.useEffect(function () {
        if (!textDraft) return;
        const el = textInputRef.current;
        if (el) el.focus();
      }, [textKey]);

      function cancelDrawing() {
        const d = drawingRef.current;
        drawingRef.current = null;
        if (!d) return;
        const canvas = canvasRef.current;
        if (canvas) {
          const base = baseRef.current;
          if (base) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(base, 0, 0);
          }
        }
        if (d.pushed) {
          const hist = historyRef.current;
          hist.undo.pop();
          setUndoDepth(hist.undo.length);
        }
      }

      // Drag-to-pan: the Drag tool moves the picture from anywhere on it; the
      // empty stage around the picture also moves a zoomed image in any tool.
      function beginPan(e, captureEl) {
        const stage = stageRef.current;
        if (!stage) return;
        panRef.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          sl: stage.scrollLeft,
          st: stage.scrollTop,
        };
        setPanning(true);
        try {
          if (captureEl && captureEl.setPointerCapture) captureEl.setPointerCapture(e.pointerId);
        } catch (e2) { /* unsupported */ }
        e.preventDefault();
      }

      function movePan(e) {
        const p = panRef.current;
        const stage = stageRef.current;
        if (!p || !stage || e.pointerId !== p.id) return;
        stage.scrollLeft = p.sl - (e.clientX - p.x);
        stage.scrollTop = p.st - (e.clientY - p.y);
      }

      function endPan(e) {
        if (!panRef.current) return;
        panRef.current = null;
        setPanning(false);
        if (e && e.currentTarget) {
          try {
            if (e.currentTarget.hasPointerCapture && e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch (e2) { /* unsupported */ }
        }
      }

      function onPointerDown(e) {
        if (e.button !== 0 || loading || loadError || saving) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        if (tool === 'pan') {
          beginPan(e, e.currentTarget);
          return;
        }
        const pt = pointOf(e, canvas);
        if (tool === 'text') {
          // Keep focus on the capture input rendered below: without this the
          // browser's default mousedown action blurs the auto-focused input at
          // once and the empty draft is closed before anything can be typed.
          e.preventDefault();
          // A draft still being typed is finalized first: the prevented
          // mousedown means blur won't do it for us.
          if (textDraftRef.current) commitText();
          const rect = canvas.getBoundingClientRect();
          const baseCanvas = document.createElement('canvas');
          baseCanvas.width = canvas.width;
          baseCanvas.height = canvas.height;
          baseCanvas.getContext('2d').drawImage(canvas, 0, 0);
          const draft = {
            x: pt.x,
            y: pt.y,
            fx: clamp((e.clientX - rect.left) / rect.width, 0, 1),
            fy: clamp((e.clientY - rect.top) / rect.height, 0, 1),
            value: '',
            placeholder: t('text.placeholder'),
            color: color,
            fontSize: Math.max(14, Math.min(96, 12 + width * 3)),
            baseCanvas: baseCanvas,
            baseUrl: snapshot(canvas),
          };
          textDraftRef.current = draft;
          setTextDraft(draft);
          // Show the placeholder right where the ink will start — the box and
          // the committed text share the same anchor and metrics.
          drawTextPreview(canvas.getContext('2d'), draft);
          return;
        }
        if (tool === 'number') {
          // One click drops the next number (1, 2, 3, ...). Stop the default
          // mousedown action (text selection / focus shift) so clicks stay
          // crisp; no drag state is needed.
          e.preventDefault();
          const url = snapshot(canvas);
          if (url) pushHistory(url);
          drawNumber(
            canvas.getContext('2d'), pt.x, pt.y, numberSeqRef.current,
            color, width, canvas.width, canvas.height,
          );
          numberSeqRef.current += 1;
          return;
        }
        const base = baseRef.current || (baseRef.current = document.createElement('canvas'));
        base.width = canvas.width;
        base.height = canvas.height;
        base.getContext('2d').drawImage(canvas, 0, 0);
        const url = snapshot(canvas);
        if (url) pushHistory(url);
        drawingRef.current = { tool: tool, start: pt, last: pt, pushed: !!url };
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (e2) { /* unsupported */ }
        if (tool === 'pen') {
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(0.5, width / 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function onPointerMove(e) {
        if (panRef.current) { movePan(e); return; }
        const d = drawingRef.current;
        if (!d) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const pt = pointOf(e, canvas);
        const ctx = canvas.getContext('2d');
        if (d.tool === 'pen') {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(d.last.x, d.last.y);
          ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
          d.last = pt;
          return;
        }
        const base = baseRef.current;
        if (!base) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(base, 0, 0);
        if (d.tool === 'crop') {
          const r = normRect(d.start, pt);
          ctx.save();
          ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
          ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = Math.max(1.5, canvas.width / 600);
          ctx.setLineDash([8, 5]);
          ctx.strokeRect(r.x, r.y, r.w, r.h);
          ctx.restore();
          return;
        }
        drawShape(ctx, d.tool, d.start, pt, color, width);
        d.last = pt;
      }

      function onPointerUp(e) {
        if (panRef.current) { endPan(e); return; }
        const d = drawingRef.current;
        if (!d) return;
        const canvas = canvasRef.current;
        if (!canvas) { drawingRef.current = null; return; }
        const pt = pointOf(e, canvas);
        try {
          if (e.currentTarget.hasPointerCapture && e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch (e2) { /* unsupported */ }
        if (d.tool === 'crop') {
          drawingRef.current = null;
          const r = normRect(d.start, pt);
          if (r.w < 8 || r.h < 8) {
            const base = baseRef.current;
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (base) ctx.drawImage(base, 0, 0);
            if (d.pushed) {
              const hist = historyRef.current;
              hist.undo.pop();
              setUndoDepth(hist.undo.length);
            }
            return;
          }
          const base = baseRef.current;
          const out = document.createElement('canvas');
          out.width = Math.max(1, Math.round(r.w));
          out.height = Math.max(1, Math.round(r.h));
          out.getContext('2d').drawImage(
            base,
            Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h),
            0, 0, out.width, out.height,
          );
          canvas.width = out.width;
          canvas.height = out.height;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(out, 0, 0);
          setNatural({ w: canvas.width, h: canvas.height });
          setFit(computeFit());
          return;
        }
        drawingRef.current = null;
        if (d.tool === 'line' || d.tool === 'arrow' || d.tool === 'rect' || d.tool === 'ellipse') {
          const base = baseRef.current;
          if (base) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(base, 0, 0);
            drawShape(ctx, d.tool, d.start, pt, color, width);
          }
        }
      }

      function onPointerCancel() {
        if (panRef.current) { panRef.current = null; setPanning(false); return; }
        cancelDrawing();
      }

      function restoreBase(canvas, draft) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (draft && draft.baseCanvas) ctx.drawImage(draft.baseCanvas, 0, 0);
      }

      function cancelTextDraft() {
        const draft = textDraftRef.current;
        if (!draft) return;
        textDraftRef.current = null;
        setTextDraft(null);
        const canvas = canvasRef.current;
        if (canvas) restoreBase(canvas, draft);
      }

      function commitText() {
        const draft = textDraftRef.current;
        if (!draft) return;
        textDraftRef.current = null;
        setTextDraft(null);
        const canvas = canvasRef.current;
        if (!canvas) return;
        restoreBase(canvas, draft);
        const value = draft.value.trim();
        if (!value) return;
        if (draft.baseUrl) pushHistory(draft.baseUrl);
        drawText(canvas.getContext('2d'), value, draft.x, draft.y, draft.color, draft.fontSize);
      }

      async function finish() {
        if (loading || loadError || saving) return;
        if (textDraftRef.current) commitText();
        const canvas = canvasRef.current;
        if (!canvas) return;
        setSaving(true);
        setSaveError(null);
        let blob;
        try {
          blob = await new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png'); });
        } catch (e) {
          blob = null;
        }
        if (!blob) {
          setSaving(false);
          setSaveError(t('exportFailed'));
          return;
        }
        const rawName = (target && target.name ? target.name : 'image').replace(/\.[^.]+$/, '');
        const baseName = rawName.replace(/[\\/:*?"<>|]/g, '_').slice(0, 80) || 'image';
        let file;
        try {
          file = new File([blob], baseName + '-edited.png', { type: 'image/png' });
        } catch (e) {
          file = new File([blob], baseName + '-edited.png', { type: 'image/png' });
        }
        if (target && target.steerUrl) {
          try {
            if (!steerAddedRef.current) {
              await addToSteerNote(target, file);
              steerAddedRef.current = true;
            }
            await removeFromSteerNote(target);
            setSaving(false);
            onDone();
          } catch (error) {
            const code = error && error.code;
            setSaving(false);
            setSaveError(code === 'steerRemove' ? t('steer.removeFailed') : code === 'steerAdd' ? t('steer.addFailed') : String(error && error.message ? error.message : error));
          }
          return;
        }
        const conversation = conversationOf();
        if (!conversation || typeof conversation.createDrafts !== 'function' || !inputActions || typeof inputActions.addAttachments !== 'function') {
          setSaving(false);
          setSaveError(t('unavailable'));
          return;
        }
        let drafts = [];
        try {
          drafts = conversation.createDrafts(sessionId, [file], ordinary === true) || [];
          if (drafts.length === 0) throw new Error(t('unavailable'));
          const ok = inputActions.addAttachments(drafts.map(function (d) { return d.id; }));
          if (ok === false) throw new Error(t('busy'));
          // Editing a pending composer attachment replaces that draft: the edited
          // copy is already admitted above, now drop the original thumbnail and
          // release its browser-owned object/preview URL.
          const replaceId = target && target.replaceDraftId;
          if (replaceId && typeof inputActions.removeAttachment === 'function') {
            const removed = inputActions.removeAttachment(replaceId);
            if (removed !== false && typeof conversation.releaseDraftAttachment === 'function') {
              conversation.releaseDraftAttachment(replaceId);
            }
          }
          setSaving(false);
          onDone();
        } catch (error) {
          try {
            if (drafts.length && typeof conversation.releaseDraftAttachments === 'function') {
              conversation.releaseDraftAttachments(drafts);
            }
          } catch (e2) { /* ignore */ }
          setSaving(false);
          setSaveError(String(error && error.message ? error.message : error));
        }
      }

      const toolButtons = TOOLS.map(function (item) {
        const active = tool === item.id;
        return h('button', {
          key: item.id,
          type: 'button',
          className: 'dsh-ie-tool',
          title: t(item.key),
          'aria-label': t(item.key),
          'aria-pressed': active,
          onClick: function () {
            setTool(item.id);
            if (item.id !== 'text' && textDraftRef.current) commitText();
          },
          style: toolButtonStyle(active),
        }, svgIcon(item.d), h('span', {
          style: { fontSize: 11, lineHeight: 1, whiteSpace: 'nowrap', fontWeight: active ? 600 : 400 },
        }, t(item.key)));
      });

      const colorButtons = COLORS.map(function (c) {
        const active = color === c;
        return h('button', {
          key: c,
          type: 'button',
          title: c,
          'aria-label': t('color.label') + ' ' + c,
          'aria-pressed': active,
          onClick: function () { setColor(c); },
          style: {
            width: 20, height: 20, padding: 0, borderRadius: '50%', cursor: 'pointer',
            background: c,
            border: '1px solid rgba(0,0,0,.15)',
            outline: active ? '2px solid var(--dsw-alias-state-business-primary, #2563eb)' : 'none',
            outlineOffset: 1,
          },
        });
      });

      const divider = h('span', {
        'aria-hidden': true,
        style: { width: 1, height: 20, background: 'var(--dsw-alias-border-l2, #e5e7eb)', margin: '0 4px' },
      });

      const busy = loading || !!loadError || saving;

      return h('dialog', {
        ref: dialogRef,
        className: 'dsh-image-editor',
        'aria-label': t('title'),
        style: {
          margin: 'auto', padding: 0,
          border: '1px solid var(--dsw-alias-border-l2, #e5e7eb)',
          borderRadius: 14, width: 'min(1100px, 94vw)', maxHeight: '94vh',
          background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
          color: 'var(--dsw-alias-label-primary, #111827)',
          boxShadow: '0 24px 72px rgba(0,0,0,.32)', overflow: 'hidden',
        },
      },
        h('style', null, DIALOG_CSS),
        // Header
        h('div', {
          style: {
            display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
            borderBottom: '1px solid var(--dsw-alias-border-l1, #eceef2)',
          },
        },
          h('div', { style: { fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap' } }, t('title')),
          h('div', {
            style: {
              flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis',
              whiteSpace: 'nowrap', fontSize: 12,
              color: 'var(--dsw-alias-label-tertiary, #6b7280)',
            },
          }, target && target.name ? target.name : ''),
          h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 } },
            h('span', {
              style: {
                fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap',
                color: 'var(--dsw-alias-danger, #ef4444)',
              },
            }, t('action.closeLabel')),
            h('button', {
              type: 'button', className: 'dsh-ie-icon',
              title: t('action.closeLabel'), 'aria-label': t('action.closeLabel'),
              onClick: onDone,
              style: Object.assign({}, iconButtonStyle(false), {
                width: 30, height: 30,
                border: '1.5px solid var(--dsw-alias-danger, #ef4444)',
                borderRadius: '50%',
                color: 'var(--dsw-alias-danger, #ef4444)',
              }),
            }, svgIcon('M6 6l12 12M18 6L6 18')),
          ),
        ),
        // Toolbar
        h('div', {
          style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, padding: '10px 16px 0' },
        },
          toolButtons,
          divider,
          colorButtons,
          divider,
          h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #4b5563)' } }, t('width.label')),
          h('input', {
            type: 'range', min: 1, max: 24, step: 1, value: width,
            'aria-label': t('width.label'),
            onChange: function (e) { setWidth(Number(e.target.value) || 1); },
            style: { width: 80, margin: 0 },
          }),
          h('span', { style: { fontSize: 12, minWidth: 28 } }, width + 'px'),
          divider,
          h('button', {
            type: 'button', className: 'dsh-ie-icon',
            title: t('action.undo'), 'aria-label': t('action.undo'),
            disabled: loading || undoDepth === 0, onClick: undo,
            style: iconButtonStyle(false),
          }, svgIcon('M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3')),
          h('button', {
            type: 'button', className: 'dsh-ie-icon',
            title: t('action.redo'), 'aria-label': t('action.redo'),
            disabled: loading || redoDepth === 0, onClick: redo,
            style: iconButtonStyle(false),
          }, svgIcon('M15 14l5-5-5-5 M20 9H10a6 6 0 0 0 0 12h3')),
          divider,
          h('button', {
            type: 'button', className: 'dsh-ie-icon',
            title: t('action.zoomOut'), 'aria-label': t('action.zoomOut'),
            disabled: busy || zoom <= MIN_ZOOM + 0.0005,
            onClick: function () { applyZoom(zoomRef.current / ZOOM_STEP); },
            style: iconButtonStyle(false),
          }, svgIcon('M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14 M15.8 15.8L21 21 M8 11h6')),
          h('span', {
            style: {
              fontSize: 12, minWidth: 38, textAlign: 'center', whiteSpace: 'nowrap',
              color: 'var(--dsw-alias-label-secondary, #4b5563)',
            },
          }, Math.round(zoom * 100) + '%'),
          h('button', {
            type: 'button', className: 'dsh-ie-icon',
            title: t('action.zoomIn'), 'aria-label': t('action.zoomIn'),
            disabled: busy || zoom >= MAX_ZOOM - 0.0005,
            onClick: function () { applyZoom(zoomRef.current * ZOOM_STEP); },
            style: iconButtonStyle(false),
          }, svgIcon('M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14 M15.8 15.8L21 21 M8 11h6 M11 8v6')),
        ),
        // Canvas: the picture area hugs the image itself — no padded stage
        // around it, so no empty bands show up on either side.
        h('div', {
          ref: stageRef,
          onPointerDown: function (e) {
            if (e.button !== 0) return;
            if (e.target !== e.currentTarget) return; // only the empty stage around the picture
            const el = e.currentTarget;
            if (e.offsetX >= el.clientWidth || e.offsetY >= el.clientHeight) return; // native scrollbar
            beginPan(e, e.currentTarget);
          },
          onPointerMove: function (e) { if (panRef.current) movePan(e); },
          onPointerUp: function (e) { if (panRef.current) endPan(e); },
          onPointerCancel: function (e) { if (panRef.current) endPan(e); },
          style: {
            padding: '10px 16px 0', overflow: 'auto', maxHeight: '62vh',
            position: 'relative', display: 'block', textAlign: 'center', lineHeight: 0,
          },
        },
            h('div', {
              style: {
                position: 'relative', display: 'inline-block', lineHeight: 0, verticalAlign: 'top',
                minWidth: loading || loadError ? 220 : undefined,
                minHeight: loading || loadError ? 130 : undefined,
              },
            },
              h('canvas', {
                ref: canvasRef,
                'aria-label': t('preview.alt'),
                onPointerDown: onPointerDown,
                onPointerMove: onPointerMove,
                onPointerUp: onPointerUp,
                onPointerCancel: onPointerCancel,
                style: {
                  display: loading || loadError ? 'none' : 'block',
                  width: natural.w > 0 ? (natural.w * fit * zoom) + 'px' : 'auto',
                  height: natural.h > 0 ? (natural.h * fit * zoom) + 'px' : 'auto',
                  maxWidth: 'none', maxHeight: 'none',
                  cursor: tool === 'pan' ? (panning ? 'grabbing' : 'grab') : (tool === 'text' ? 'text' : 'crosshair'),
                  borderRadius: 6, boxShadow: '0 1px 6px rgba(0,0,0,.15)',
                  touchAction: 'none', background: '#ffffff',
                },
              }),
              textDraft ? h('input', {
                ref: textInputRef,
                autoFocus: true,
                value: textDraft.value,
                'aria-label': t('text.placeholder'),
                onChange: function (e) {
                  const draft = textDraftRef.current;
                  if (!draft) return;
                  const next = Object.assign({}, draft, { value: e.target.value });
                  textDraftRef.current = next;
                  setTextDraft(next);
                  const canvas = canvasRef.current;
                  if (canvas) drawTextPreview(canvas.getContext('2d'), next);
                },
                onKeyDown: function (e) {
                  const ne = e.nativeEvent;
                  if (ne && (ne.isComposing || ne.keyCode === 229)) return;
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitText();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    cancelTextDraft();
                  }
                },
                onBlur: function () { commitText(); },
                style: {
                  position: 'absolute',
                  left: (textDraft.fx * 100) + '%',
                  top: (textDraft.fy * 100) + '%',
                  width: 2, height: Math.max(16, Math.round(textDraft.fontSize * 1.2)),
                  margin: 0, padding: 0, border: 0, outline: 'none', background: 'transparent',
                  color: 'transparent', caretColor: 'transparent', opacity: 0,
                  fontSize: textDraft.fontSize, fontFamily: 'inherit', lineHeight: 1,
                  zIndex: 2, pointerEvents: 'none', transform: 'translateY(-50%)',
                },
              }) : null,
            ),
            loading ? h('div', {
              style: {
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 13,
                color: 'var(--dsw-alias-label-secondary, #4b5563)',
              },
            }, t('loading')) : null,
            loadError ? h('div', {
              role: 'alert',
              style: {
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                justifyContent: 'center', padding: 16, textAlign: 'center', fontSize: 13,
                color: 'var(--dsw-alias-danger, #dc2626)',
              },
            }, t('loadFailed', { message: loadError })) : null,
        ),
        // Footer
        h('div', {
          style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px 14px' },
        },
          h('div', {
            style: {
              flex: 1, minWidth: 0, fontSize: 12,
              color: saveError ? 'var(--dsw-alias-danger, #dc2626)' : 'var(--dsw-alias-label-tertiary, #6b7280)',
            },
          }, saveError || t('hint')),
          h('button', {
            type: 'button', className: 'dsh-ie-btn',
            onClick: onDone, style: secondaryButtonStyle(),
          }, t('action.cancel')),
          h('button', {
            type: 'button', className: 'dsh-ie-btn',
            disabled: busy, onClick: finish, style: primaryButtonStyle(busy),
          }, saving ? t('saving') : t('action.done')),
        ),
      );
    }

    // ------------------------------------------------------------------
    // Slot host: mounts inside the Session's composer dock, invisible until
    // an image menu opens the editor. Lives in session scope so it has the
    // Session id, session snapshot hooks and the composer's InputActions.
    // ------------------------------------------------------------------
    function ImageEditorDock(props) {
      const sessionId = props.sessionId;
      const useSession = props.useSession;
      const useInput = props.useInput;
      const inputActions = props.inputActions;
      const conversationOf = props.conversationOf;
      const t = props.t;
      const [, force] = React.useState(0);
      React.useEffect(function () {
        return subscribeEditor(function () { force(function (n) { return n + 1; }); });
      }, []);
      // Pending (uploaded, not yet sent) image attachments currently in this
      // composer: their preview URLs are what the official thumbnail rail shows.
      const hookIds = typeof useInput === 'function' ? useInput(selectAttachmentIds) : null;
      const pendingIds = hookIds || (props.input && props.input.attachmentIds) || EMPTY_LIST;
      const pendingRef = React.useRef(new Map());
      pendingRef.current = React.useMemo(function () {
        const map = new Map();
        const conversation = conversationOf();
        if (!conversation || typeof conversation.resolveDraftAttachments !== 'function' || pendingIds.length === 0) return map;
        try {
          const resolved = conversation.resolveDraftAttachments(pendingIds) || [];
          for (let i = 0; i < resolved.length; i++) {
            const a = resolved[i];
            if (a && a.kind === 'image' && a.previewUrl) {
              map.set(a.previewUrl, {
                id: a.id,
                url: a.previewUrl,
                name: a.file && a.file.name ? a.file.name : '',
                mediaType: a.file && a.file.type ? a.file.type : 'image/png',
              });
            }
          }
        } catch (e) { /* stale ids are pruned by the input hub */ }
        return map;
      }, [pendingIds, conversationOf]);
      React.useEffect(function () {
        // Right-clicking a pending thumbnail in the official attachments rail
        // opens the editor on that draft instead of the browser's image menu.
        function onPendingContextMenu(e) {
          const el = e.target;
          if (!el || el.tagName !== 'IMG' || typeof el.closest !== 'function') return;
          const steerPreview = el.closest('.dsh-steer-note-preview');
          if (steerPreview) {
            const src = el.currentSrc || el.src;
            if (!src) return;
            e.preventDefault();
            e.stopPropagation();
            openEditor({
              url: src,
              name: el.alt || '',
              mediaType: 'image/png',
              steerUrl: src,
              steerRoot: el.closest('.dsh-steer-note-root'),
            });
            return;
          }
          if (!el.closest('[data-slot="conversation.input.attachments"]')) return;
          const entry = pendingRef.current.get(el.currentSrc || el.src);
          if (!entry) return;
          e.preventDefault();
          e.stopPropagation();
          openEditor({ url: entry.url, name: entry.name, mediaType: entry.mediaType, replaceDraftId: entry.id });
        }
        document.addEventListener('contextmenu', onPendingContextMenu, true);
        return function () { document.removeEventListener('contextmenu', onPendingContextMenu, true); };
      }, []);
      React.useEffect(function () {
        // Small always-visible pencil on every pending image thumbnail in the
        // composer rail: it tells the user the thumbnail itself can be edited.
        // The buttons live in their own fixed layer on <body>, positioned over
        // the official thumbnails, so the React-owned rail DOM stays untouched.
        const layer = document.createElement('div');
        layer.className = 'dsh-ie-badges';
        layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40';
        document.body.appendChild(layer);
        const nodes = new Map();
        let raf = 0;
        let stopped = false;
        function sync() {
          if (stopped) return;
          const seen = new Set();
          const pending = pendingRef.current;
          if (pending.size > 0) {
            const imgs = document.querySelectorAll('[data-slot="conversation.input.attachments"] img');
            for (let i = 0; i < imgs.length; i++) {
              const img = imgs[i];
              const entry = pending.get(img.currentSrc || img.src);
              if (!entry) continue;
              const r = img.getBoundingClientRect();
              if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > window.innerHeight) continue;
              seen.add(entry.id);
              let rec = nodes.get(entry.id);
              if (!rec) {
                const node = document.createElement('button');
                node.type = 'button';
                node.className = 'dsh-ie-pencil';
                node.title = t('menu.edit');
                node.setAttribute('aria-label', t('menu.edit') + (entry.name ? ': ' + entry.name : ''));
                // Same look as the official remove (×) button beside it: a
                // round label-primary chip with a dark glyph, no border.
                node.style.cssText = 'position:absolute;box-sizing:border-box;width:18px;height:18px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;pointer-events:none;opacity:0;transition:opacity .2s ease-in-out;background:var(--dsw-alias-label-primary,#f9fafb);color:var(--dsw-alias-bg-layer-3,#353638);box-shadow:none;';
                node.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
                rec = { node: node, entry: entry };
                node.addEventListener('click', function (e) {
                  e.preventDefault();
                  e.stopPropagation();
                  const current = rec.entry;
                  openEditorFor(current);
                });
                nodes.set(entry.id, rec);
                layer.appendChild(node);
              }
              rec.entry = entry;
              // Same right inset as the official remove (×) button (21px from
              // the thumbnail's right edge), directly below it with a 3px gap,
              // so the two round buttons line up in one column.
              rec.node.style.left = Math.round(r.right - 21) + 'px';
              rec.node.style.top = Math.round(r.top + 24) + 'px';
              // Same visibility rule as the official remove (×) button: hidden
              // until the pointer is over the pending attachment card (or over
              // the pencil itself, so moving onto it keeps it awake).
              const card = img.parentElement ? img.parentElement.parentElement : null;
              const hovered = !!((card && card.matches(':hover')) || rec.node.matches(':hover'));
              rec.node.style.opacity = hovered ? '1' : '0';
              rec.node.style.pointerEvents = hovered ? 'auto' : 'none';
            }
          }
          const steerImgs = document.querySelectorAll('.dsh-steer-note-preview img');
          for (let i = 0; i < steerImgs.length; i++) {
            const img = steerImgs[i];
            const src = img.currentSrc || img.src;
            if (!src) continue;
            const r = img.getBoundingClientRect();
            if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > window.innerHeight) continue;
            const root = typeof img.closest === 'function' ? img.closest('.dsh-steer-note-root') : null;
            if (!root) continue;
            const key = 'steer|' + src;
            const entry = { url: src, name: img.alt || '', mediaType: 'image/png', steerUrl: src, steerRoot: root };
            seen.add(key);
            let rec = nodes.get(key);
            if (!rec) {
              const node = document.createElement('button');
              node.type = 'button';
              node.className = 'dsh-ie-pencil';
              node.title = t('menu.edit');
              node.setAttribute('aria-label', t('menu.edit') + (entry.name ? ': ' + entry.name : ''));
              node.style.cssText = 'position:absolute;box-sizing:border-box;width:18px;height:18px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;z-index:2;background:var(--dsw-alias-label-primary,#f9fafb);color:var(--dsw-alias-bg-layer-3,#353638);box-shadow:none;';
              node.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
              rec = { node: node, entry: entry };
              node.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                openEditorFor(rec.entry);
              });
              nodes.set(key, rec);
              layer.appendChild(node);
            }
            rec.entry = entry;
            rec.node.style.left = Math.round(r.right - 20) + 'px';
            rec.node.style.top = Math.round(r.bottom - 20) + 'px';
            rec.node.style.opacity = '1';
            rec.node.style.pointerEvents = 'auto';
          }
          nodes.forEach(function (rec, id) {
            if (!seen.has(id)) {
              if (rec.node.parentNode) rec.node.parentNode.removeChild(rec.node);
              nodes.delete(id);
            }
          });
          raf = window.requestAnimationFrame(sync);
        }
        sync();
        return function () {
          stopped = true;
          window.cancelAnimationFrame(raf);
          layer.remove();
          nodes.clear();
        };
      }, []);
      const ordinaryFlag = useSession(function (snapshot) {
        return snapshot ? snapshot.subagent === null : true;
      });
      const ordinary = ordinaryFlag !== false;
      const target = editor.target;
      if (target === null) return null;
      return h(EditorDialog, {
        key: editor.seq,
        target: target,
        sessionId: sessionId,
        ordinary: ordinary,
        inputActions: inputActions,
        conversationOf: conversationOf,
        t: t,
        onDone: closeEditor,
      });
    }

    return {
      inject: ['slots', 'locale'],
      apply: function (ctx) {
        const t = ctx.locale.bind(NS);
        ctx.effect(function () { return ctx.locale.register(NS, { zh: zh, en: en }); }, 'dsh-image-editor: dictionaries');

        const conversationOf = function () { return ctx.get('conversation'); };
        const Dock = function (props) {
          return h(ImageEditorDock, Object.assign({}, props, { conversationOf: conversationOf }));
        };
        ctx.slots.inject('conversation.input.dock', function () {
          return ctx.slots.register({
            name: 'conversation.input.dock',
            id: 'dsh-image-editor',
            order: 80,
            locale: NS,
          }, Dock);
        });

        ctx.inject(['contextMenus'], function (scope) {
          scope.effect(function () {
            return scope.contextMenus.register({
              id: 'dsh-image-editor.image-menu',
              target: 'image',
              order: 10,
              resolve: function (target) {
                return [{
                  id: 'edit-image',
                  label: t('menu.edit'),
                  failureLabel: t('unavailable'),
                  run: function () {
                    openEditor({ url: target.url, name: target.name, mediaType: target.mediaType });
                  },
                }];
              },
            });
          }, 'dsh-image-editor: image context menu');
        });
      },
    };
  },
});
