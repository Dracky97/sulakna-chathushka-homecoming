(function () {
  const STORAGE_KEY = 'sc-wedding-guests';
  const BASE_URL_KEY = 'sc-wedding-base-url';

  const baseUrlInput = document.getElementById('base-url');
  const bulkNamesInput = document.getElementById('bulk-names');
  const addBtn = document.getElementById('add-btn');
  const tbody = document.getElementById('guest-tbody');
  const table = document.getElementById('guest-table');
  const emptyState = document.getElementById('empty-state');
  const countBadge = document.getElementById('count-badge');
  const searchInput = document.getElementById('search-input');
  const exportBtn = document.getElementById('export-btn');

  const imageModal = document.getElementById('image-modal');
  const imageModalTitle = document.getElementById('image-modal-title');
  const imageModalPreview = document.getElementById('image-modal-preview');
  const imageModalClose = document.getElementById('image-modal-close');
  const imageModalDownload = document.getElementById('image-modal-download');
  const imageModalShare = document.getElementById('image-modal-share');

  // ---------- Invitation JPEG generation ----------

  const INVITATION_IMAGE_SRC = 'assets/1.jpg';
  let invitationImagePromise = null;

  function loadInvitationImage() {
    if (!invitationImagePromise) {
      invitationImagePromise = new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = INVITATION_IMAGE_SRC;
      });
    }
    return invitationImagePromise;
  }

  function wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let current = '';
    words.forEach((word) => {
      const test = current ? `${current} ${word}` : word;
      if (current && ctx.measureText(test).width > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    });
    if (current) lines.push(current);
    return lines;
  }

  async function renderInvitationCanvas(name) {
    const img = await loadInvitationImage();
    if (document.fonts && document.fonts.load) {
      try { await document.fonts.load('500 20px "Cormorant Garamond"'); } catch (e) { /* ignore */ }
    }

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    const left = canvas.width * 0.08;
    const boxWidth = canvas.width * 0.84;
    const centerX = canvas.width * 0.5;
    const top = canvas.height * 0.25;
    const bottom = canvas.height * 0.3625;

    const fontSize = Math.round(canvas.width * 0.028);
    ctx.font = `500 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    const text = (name || 'Dear Guest').trim().toUpperCase();
    const lineHeight = fontSize * 1.3;
    const maxLines = Math.max(1, Math.floor((bottom - top) / lineHeight));
    let lines = wrapText(ctx, text, boxWidth);
    if (lines.length > maxLines) lines = lines.slice(0, maxLines);

    const lastLineY = bottom - fontSize * 0.28;
    const firstLineY = lastLineY - (lines.length - 1) * lineHeight;
    lines.forEach((line, i) => {
      ctx.fillText(line, centerX, firstLineY + i * lineHeight);
    });

    return canvas;
  }

  function canvasToJpegBlob(canvas) {
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  }

  function slugify(name) {
    return (
      name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'guest'
    );
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  let currentImageGuest = null;
  let currentImageBlob = null;

  async function openImageModal(name, triggerBtn) {
    const originalText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.textContent = '...';
      triggerBtn.classList.add('loading');
      triggerBtn.disabled = true;
    }
    try {
      const canvas = await renderInvitationCanvas(name);
      const blob = await canvasToJpegBlob(canvas);
      currentImageGuest = name;
      currentImageBlob = blob;

      const url = URL.createObjectURL(blob);
      imageModalPreview.src = url;
      imageModalPreview.onload = () => URL.revokeObjectURL(url);
      imageModalTitle.textContent = `Invitation — ${name}`;
      imageModal.classList.add('visible');
      document.body.style.overflow = 'hidden';
    } finally {
      if (triggerBtn) {
        triggerBtn.textContent = originalText;
        triggerBtn.classList.remove('loading');
        triggerBtn.disabled = false;
      }
    }
  }

  function closeImageModal() {
    imageModal.classList.remove('visible');
    document.body.style.overflow = '';
    currentImageGuest = null;
    currentImageBlob = null;
  }

  imageModalClose.addEventListener('click', closeImageModal);
  imageModal.addEventListener('click', (e) => {
    if (e.target === imageModal) closeImageModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && imageModal.classList.contains('visible')) closeImageModal();
  });

  imageModalDownload.addEventListener('click', () => {
    if (!currentImageBlob) return;
    triggerBlobDownload(currentImageBlob, `invitation-${slugify(currentImageGuest)}.jpg`);
  });

  imageModalShare.addEventListener('click', async () => {
    if (!currentImageBlob) return;
    const file = new File([currentImageBlob], `invitation-${slugify(currentImageGuest)}.jpg`, {
      type: 'image/jpeg',
    });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: "Sulakna & Chathushka's Wedding",
          text: `You're invited, ${currentImageGuest}!`,
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    triggerBlobDownload(currentImageBlob, `invitation-${slugify(currentImageGuest)}.jpg`);
    alert('Sharing images directly is not supported on this device/browser — the image was downloaded instead.');
  });

  function defaultBaseUrl() {
    const path = window.location.pathname.replace(/admin\.html$/, 'index.html');
    return window.location.origin + path;
  }

  function loadBaseUrl() {
    return localStorage.getItem(BASE_URL_KEY) || defaultBaseUrl();
  }

  function saveBaseUrl(url) {
    localStorage.setItem(BASE_URL_KEY, url);
  }

  function loadGuests() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveGuests(guests) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guests));
  }

  function buildLink(name) {
    const base = baseUrlInput.value.trim() || defaultBaseUrl();
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}to=${encodeURIComponent(name)}`;
  }

  function render(filter) {
    const guests = loadGuests();
    const q = (filter || '').trim().toLowerCase();
    const filtered = q ? guests.filter(g => g.name.toLowerCase().includes(q)) : guests;

    countBadge.textContent = guests.length;
    tbody.innerHTML = '';

    if (guests.length === 0) {
      emptyState.textContent = 'No guests added yet.';
      emptyState.hidden = false;
      table.hidden = true;
      return;
    }

    if (filtered.length === 0) {
      emptyState.textContent = 'No guests match your search.';
      emptyState.hidden = false;
      table.hidden = true;
      return;
    }

    emptyState.hidden = true;
    table.hidden = false;

    filtered.forEach(g => {
      const link = buildLink(g.name);
      const tr = document.createElement('tr');

      const nameTd = document.createElement('td');
      nameTd.className = 'guest-name-cell';
      nameTd.textContent = g.name;

      const linkTd = document.createElement('td');
      linkTd.className = 'link-cell';
      linkTd.textContent = link;
      linkTd.title = link;

      const actionsTd = document.createElement('td');
      actionsTd.className = 'actions-col';
      const wrap = document.createElement('div');
      wrap.className = 'row-actions';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'icon-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', () => copyText(link, copyBtn));

      const shareBtn = document.createElement('button');
      shareBtn.className = 'icon-btn';
      shareBtn.textContent = 'Share';
      shareBtn.addEventListener('click', () => shareLink(g.name, link));

      const imageBtn = document.createElement('button');
      imageBtn.className = 'icon-btn';
      imageBtn.textContent = 'Image';
      imageBtn.addEventListener('click', () => {
        openImageModal(g.name, imageBtn).catch((err) => {
          console.error('Failed to generate invitation image', err);
          const message = window.location.protocol === 'file:'
            ? 'This page was opened directly as a file, and browsers block image generation from local files.\n\nPlease start the local server (run "node serve.js" in this folder) and open this page at http://localhost:5173/admin.html instead.'
            : 'Something went wrong generating the invitation image. Please try again.';
          alert(message);
        });
      });

      const openBtn = document.createElement('button');
      openBtn.className = 'icon-btn';
      openBtn.textContent = 'Preview';
      openBtn.addEventListener('click', () => window.open(link, '_blank'));

      const delBtn = document.createElement('button');
      delBtn.className = 'icon-btn danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => deleteGuest(g.id));

      wrap.appendChild(copyBtn);
      wrap.appendChild(shareBtn);
      wrap.appendChild(imageBtn);
      wrap.appendChild(openBtn);
      wrap.appendChild(delBtn);
      actionsTd.appendChild(wrap);

      tr.appendChild(nameTd);
      tr.appendChild(linkTd);
      tr.appendChild(actionsTd);
      tbody.appendChild(tr);
    });
  }

  function addGuests(names) {
    const guests = loadGuests();
    const now = Date.now();
    names.forEach((name, i) => {
      guests.push({ id: `${now}-${i}-${Math.random().toString(36).slice(2, 7)}`, name });
    });
    saveGuests(guests);
  }

  function deleteGuest(id) {
    const guests = loadGuests().filter(g => g.id !== id);
    saveGuests(guests);
    render(searchInput.value);
  }

  function copyText(text, btn) {
    const done = () => {
      const original = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = original; }, 1500);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  async function shareLink(name, link) {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Sulakna & Chathushka's Wedding",
          text: `You're invited, ${name}!`,
          url: link,
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    copyText(link, { textContent: '' });
    alert('Link copied to clipboard:\n' + link);
  }

  function exportCsv() {
    const guests = loadGuests();
    if (guests.length === 0) return;
    const rows = [['Guest Name', 'Invitation Link']];
    guests.forEach(g => rows.push([g.name, buildLink(g.name)]));
    const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'guest-invitation-links.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  addBtn.addEventListener('click', () => {
    const names = bulkNamesInput.value
      .split('\n')
      .map(n => n.trim())
      .filter(n => n.length > 0);
    if (names.length === 0) return;
    addGuests(names);
    bulkNamesInput.value = '';
    render(searchInput.value);
  });

  baseUrlInput.addEventListener('change', () => {
    saveBaseUrl(baseUrlInput.value.trim() || defaultBaseUrl());
    render(searchInput.value);
  });

  searchInput.addEventListener('input', () => render(searchInput.value));
  exportBtn.addEventListener('click', exportCsv);

  baseUrlInput.value = loadBaseUrl();
  render('');
})();
