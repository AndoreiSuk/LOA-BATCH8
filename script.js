document.addEventListener('DOMContentLoaded', () => {
  const SUPABASE_URL = 'https://hzurcojzczmiiaxoorob.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_XKpbR-cQloSw353YfIdHcg__hxHsa3t';
  const sb = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // =========================================================================
  // 1. SHORT VIII LOADING SCREEN & PAGE FADE-IN REVEAL
  // =========================================================================
  const pageLoader = document.getElementById('page-loader');
  let resolveLoaderDone;
  const loaderDonePromise = new Promise((resolve) => {
    resolveLoaderDone = resolve;
  });

  if (pageLoader) {
    if (reducedMotion.matches) {
      document.documentElement.classList.remove('is-loading');
      pageLoader.remove();
      resolveLoaderDone();
    } else {
      let revealed = false;
      const revealPage = () => {
        if (revealed) return;
        revealed = true;
        pageLoader.classList.add('is-leaving');
        document.documentElement.classList.remove('is-loading');
        setTimeout(() => {
          pageLoader.remove();
          resolveLoaderDone();
        }, 720);
      };

      const minDelay = new Promise((resolve) => setTimeout(resolve, 2050));
      const fontsReady = document.fonts?.ready
        ? Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 2200))])
        : Promise.resolve();

      Promise.all([minDelay, fontsReady]).then(revealPage);
      setTimeout(revealPage, 2500);
    }
  } else {
    resolveLoaderDone();
  }

  // =========================================================================
  // 2. GPU-COMPOSITED PARALLAX
  // =========================================================================
  const parallaxSections = document.querySelectorAll('[data-parallax]');
  let rafId = 0;

  function updateScrollEffects() {
    rafId = 0;
    if (reducedMotion.matches) return;

    const viewportCenter = window.innerHeight / 2;
    parallaxSections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
      const distance = viewportCenter - (rect.top + rect.height / 2);
      const travel = Math.max(-1, Math.min(1, (distance / (window.innerHeight + rect.height)) * 2));
      section.style.setProperty('--parallax', travel.toFixed(3));
    });
  }

  function scheduleScrollUpdate() {
    if (!rafId) rafId = window.requestAnimationFrame(updateScrollEffects);
  }

  updateScrollEffects();
  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true });

  // =========================================================================
  // 3. MOBILE MENU & SMOOTH APPLY SCROLL
  // =========================================================================
  const menuBtn = document.getElementById('menu-button');
  const siteNav = document.getElementById('site-nav');

  function closeMobileNav(returnFocus = false) {
    if (!siteNav || !menuBtn) return;
    const wasOpen = siteNav.classList.contains('open');
    siteNav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus && wasOpen) menuBtn.focus();
  }

  menuBtn?.addEventListener('click', () => {
    const isOpen = siteNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });

  siteNav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => closeMobileNav(false));
  });

  document.querySelectorAll('[data-scroll-apply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeMobileNav(false);
      const target = document.getElementById('apply');
      target?.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      setTimeout(() => document.getElementById('name-input')?.focus({ preventScroll: true }), 450);
    });
  });

  // =========================================================================
  // 4. HERO IMAGE FALLBACK
  // =========================================================================
  const heroImg = document.getElementById('hero-dancer-img');
  const heroImgContainer = document.getElementById('hero-image-container');

  heroImg?.addEventListener('error', () => {
    heroImgContainer.setAttribute('aria-hidden', 'true');
    heroImgContainer.innerHTML = `
      <div class="image-fallback" role="img" aria-label="Abstract silhouette of a dancer">
        <svg viewBox="0 0 500 700" aria-hidden="true">
          <path d="M250 87c28 0 48 23 48 51 0 23-14 42-35 49l23 70 108-94 17 18-111 123 67 289H132l75-289L89 197l17-20 113 79 19-70c-20-7-35-25-35-48 0-28 20-51 47-51Z" fill="none" stroke="currentColor" stroke-width="2" />
          <circle cx="250" cy="130" r="23" fill="currentColor" opacity=".55" />
        </svg>
      </div>`;
  });

  // =========================================================================
  // 5. TOAST & INLINE ALERT HELPERS
  // =========================================================================
  const toastRegion = document.getElementById('toast-region');
  const formAlert = document.getElementById('form-alert');
  const formAlertText = document.getElementById('form-alert-text');
  const formAlertClose = document.getElementById('form-alert-close');

  function showToast(message, variant = '') {
    if (!toastRegion) return;
    const toast = document.createElement('div');
    toast.className = `toast ${variant}`.trim();
    toast.textContent = message;
    toastRegion.appendChild(toast);
    setTimeout(() => toast.remove(), 4200);
  }

  function showFormAlert(message) {
    if (!formAlert || !formAlertText) return;
    formAlertText.textContent = message;
    formAlert.classList.remove('hidden');
    formAlert.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
  }

  function hideFormAlert() {
    formAlert?.classList.add('hidden');
  }

  formAlertClose?.addEventListener('click', hideFormAlert);

  function setFieldError(inputEl, errorEl, message) {
    if (errorEl) errorEl.textContent = message || '';
    if (inputEl) {
      inputEl.classList.toggle('has-error', Boolean(message));
      inputEl.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
  }

  // =========================================================================
  // 6. ACCESSIBLE SEARCHABLE STYLE COMBOBOX
  // =========================================================================
  const stylesList = [
    'Contemporary', 'Classical', 'Cultural', 'Hip-hop', 'Vogue', 'Femme',
    'Dancehall', 'Afro', 'Waack', 'Open Style', 'Jazz Funk', 'Heels',
    'Jazz', 'K-Pop', 'Tutting', 'House', 'Locking', 'Popping',
    'Dancesport', 'Commercial', 'Krump', 'Breaking'
  ];

  const stylePicker = document.getElementById('style-picker');
  const styleSearch = document.getElementById('style-search');
  const styleValue = document.getElementById('style-value');
  const styleDropdown = document.getElementById('style-dropdown');
  const styleError = document.getElementById('style-error');
  const STYLE_PATTERN = /^[\p{L}\p{N} .&'’\/+-]{2,40}$/u;
  let styleHighlightIdx = -1;

  function escapeAttr(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function normalizeStyle(raw) {
    const typed = raw.replace(/\s+/g, ' ').trim();
    const match = stylesList.find((s) => s.toLowerCase() === typed.toLowerCase());
    return match || typed;
  }

  function checkStyle() {
    const value = normalizeStyle(styleSearch.value);
    styleValue.value = value;
    if (!value) return 'Select or type your primary dance style';
    if (!STYLE_PATTERN.test(value)) return 'Use letters, numbers, spaces or - only (2–40 characters)';
    return '';
  }

  function openStyleDropdown() {
    stylePicker.classList.add('is-open');
    styleDropdown.classList.remove('hidden');
    styleSearch.setAttribute('aria-expanded', 'true');
  }

  function closeStyleDropdown() {
    stylePicker.classList.remove('is-open');
    styleDropdown.classList.add('hidden');
    styleSearch.setAttribute('aria-expanded', 'false');
    styleSearch.removeAttribute('aria-activedescendant');
    styleHighlightIdx = -1;
  }

  function updateStyleHighlight(newIdx) {
    const options = Array.from(styleDropdown.querySelectorAll('.style-option'));
    if (!options.length) return;
    styleHighlightIdx = ((newIdx % options.length) + options.length) % options.length;
    options.forEach((opt, i) => {
      const isActive = i === styleHighlightIdx;
      opt.classList.toggle('is-highlighted', isActive);
      opt.setAttribute('aria-selected', String(isActive));
    });
    const activeOpt = options[styleHighlightIdx];
    styleSearch.setAttribute('aria-activedescendant', activeOpt.id);
    activeOpt.scrollIntoView({ block: 'nearest' });
  }

  function renderStyles(filter = '') {
    const query = filter.trim().toLowerCase();
    const matches = stylesList.filter((s) => s.toLowerCase().includes(query));
    const typed = normalizeStyle(filter);
    const hasExact = stylesList.some((s) => s.toLowerCase() === typed.toLowerCase());

    const listHtml = matches
      .map((style, idx) => {
        const num = String(stylesList.indexOf(style) + 1).padStart(2, '0');
        const isSelected = styleValue.value === style;
        return `<button type="button" role="option" id="style-opt-${idx}" aria-selected="${isSelected}"
          class="style-option ${isSelected ? 'active' : ''}" data-style="${escapeAttr(style)}">
          <span>${escapeAttr(style)}</span><small>${num}</small>
        </button>`;
      })
      .join('');

    const customHtml = typed && !hasExact && STYLE_PATTERN.test(typed)
      ? `<button type="button" role="option" id="style-opt-custom" aria-selected="false"
          class="style-option style-custom" data-style="${escapeAttr(typed)}">
          <span>Use “${escapeAttr(typed)}” as my style</span><small>CUSTOM</small>
        </button>`
      : '';

    styleDropdown.innerHTML = listHtml + customHtml ||
      `<div class="style-empty">Use letters, numbers, spaces or - only (2–40 characters).</div>`;
    styleHighlightIdx = -1;
  }

  function selectStyle(val) {
    styleSearch.value = val;
    const msg = checkStyle();
    setFieldError(styleSearch, styleError, msg);
    closeStyleDropdown();
    saveFormDraft();
  }

  styleSearch.addEventListener('focus', () => {
    renderStyles(styleSearch.value === styleValue.value ? '' : styleSearch.value);
    openStyleDropdown();
  });

  styleSearch.addEventListener('input', () => {
    const msg = checkStyle();
    if (!styleSearch.value) setFieldError(styleSearch, styleError, '');
    else if (styleSearch.classList.contains('has-error')) setFieldError(styleSearch, styleError, msg);
    renderStyles(styleSearch.value);
    openStyleDropdown();
  });

  stylePicker.addEventListener('focusout', (e) => {
    if (!stylePicker.contains(e.relatedTarget) && !styleDropdown.classList.contains('hidden')) {
      closeStyleDropdown();
      const val = normalizeStyle(styleSearch.value);
      styleSearch.value = val;
      styleValue.value = val;
      if (val) setFieldError(styleSearch, styleError, checkStyle());
    }
  });

  styleSearch.addEventListener('keydown', (e) => {
    const isOpen = !styleDropdown.classList.contains('hidden');
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        renderStyles(styleSearch.value === styleValue.value ? '' : styleSearch.value);
        openStyleDropdown();
      }
      updateStyleHighlight(styleHighlightIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (isOpen) updateStyleHighlight(styleHighlightIdx - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const options = styleDropdown.querySelectorAll('.style-option');
      if (isOpen && styleHighlightIdx >= 0 && options[styleHighlightIdx]) {
        selectStyle(options[styleHighlightIdx].dataset.style);
      } else {
        selectStyle(normalizeStyle(styleSearch.value));
      }
    } else if (e.key === 'Escape') {
      closeStyleDropdown();
    }
  });

  styleDropdown.addEventListener('click', (e) => {
    const btn = e.target.closest('.style-option');
    if (!btn) return;
    selectStyle(btn.dataset.style);
  });

  // =========================================================================
  // 7. ACCESSIBLE CUSTOM EXPERIENCE LISTBOX
  // =========================================================================
  const expPicker = document.getElementById('experience-picker');
  const expTrigger = document.getElementById('experience-trigger');
  const expMenu = document.getElementById('experience-menu');
  const expText = document.getElementById('experience-text');
  const expValue = document.getElementById('experience-value');
  const expError = document.getElementById('experience-error');
  const expOptions = Array.from(expMenu.querySelectorAll('.custom-select-option'));
  let expActiveIdx = -1;

  function closeExpMenu(returnFocus = false) {
    const wasOpen = !expMenu.classList.contains('hidden');
    expPicker.classList.remove('is-open');
    expMenu.classList.add('hidden');
    expTrigger.setAttribute('aria-expanded', 'false');
    expOptions.forEach((o) => o.classList.remove('is-highlighted'));
    expActiveIdx = -1;
    if (returnFocus && wasOpen) expTrigger.focus();
  }

  function openExpMenu() {
    expPicker.classList.add('is-open');
    expMenu.classList.remove('hidden');
    expTrigger.setAttribute('aria-expanded', 'true');
    const selectedIdx = expOptions.findIndex((o) => o.dataset.value === expValue.value);
    expActiveIdx = selectedIdx >= 0 ? selectedIdx : 0;
    highlightExpOption(expActiveIdx);
  }

  function highlightExpOption(idx) {
    expActiveIdx = ((idx % expOptions.length) + expOptions.length) % expOptions.length;
    expOptions.forEach((o, i) => o.classList.toggle('is-highlighted', i === expActiveIdx));
    expOptions[expActiveIdx]?.focus();
  }

  function chooseExpOption(option, { skipSave = false, silent = false } = {}) {
    expOptions.forEach((o) => {
      const selected = o === option;
      o.classList.toggle('is-selected', selected);
      o.setAttribute('aria-selected', String(selected));
    });
    expValue.value = option.dataset.value;
    expText.textContent = option.dataset.value;
    expText.classList.remove('is-placeholder');
    setFieldError(expTrigger, expError, '');
    if (!silent) closeExpMenu(true);
    if (!skipSave) saveFormDraft();
  }

  expTrigger.addEventListener('click', () => {
    if (expMenu.classList.contains('hidden')) openExpMenu();
    else closeExpMenu(false);
  });

  expTrigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openExpMenu();
    }
  });

  expOptions.forEach((option) => {
    option.addEventListener('click', () => chooseExpOption(option));
    option.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        highlightExpOption(expActiveIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        highlightExpOption(expActiveIdx - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        highlightExpOption(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        highlightExpOption(expOptions.length - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        chooseExpOption(option);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeExpMenu(true);
      }
    });
  });

  // =========================================================================
  // 8. DRAG-AND-DROP AUDITION MUSIC UPLOAD
  // =========================================================================
  const musicFileInput = document.getElementById('music-file-input');
  const musicDropzone = document.getElementById('music-dropzone');
  const musicFileLabel = document.getElementById('music-file-label');
  const musicFileMeta = document.getElementById('music-file-meta');
  const musicFileBadge = document.getElementById('music-file-badge');
  const musicRemoveRow = document.getElementById('music-remove-row');
  const musicClearBtn = document.getElementById('music-clear-btn');
  const musicError = document.getElementById('music-error');
  const MAX_MUSIC_BYTES = 35 * 1024 * 1024;
  let selectedMusicFile = null;

  function formatFileSize(bytes) {
    const mb = bytes / (1024 * 1024);
    return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function resetMusicUI() {
    selectedMusicFile = null;
    if (musicFileInput) musicFileInput.value = '';
    musicFileLabel.textContent = 'Drop track here or click to browse';
    musicFileMeta.textContent = 'Maximum file size: 35 MB';
    musicFileBadge.textContent = 'MP3 · WAV · MP4';
    musicDropzone.classList.remove('has-file');
    musicRemoveRow.classList.add('hidden');
  }

  function handleMusicSelection(file, { skipSave = false } = {}) {
    if (!file) {
      resetMusicUI();
      if (!skipSave) {
        clearMusicDraft();
        saveFormDraft();
      }
      return;
    }

    const isAllowedExt = /\.(mp3|wav|m4a|aac|ogg|flac|mp4|mov)$/i.test(file.name);
    const isAllowedMime = file.type.startsWith('audio/') || file.type === 'video/mp4' || file.type === 'video/quicktime';
    if (!isAllowedExt && !isAllowedMime) {
      resetMusicUI();
      if (!skipSave) {
        clearMusicDraft();
        saveFormDraft();
      }
      setFieldError(musicDropzone, musicError, 'Unsupported format. Please upload MP3, M4A, WAV, MP4, or MOV.');
      return;
    }

    if (file.size > MAX_MUSIC_BYTES) {
      resetMusicUI();
      if (!skipSave) {
        clearMusicDraft();
        saveFormDraft();
      }
      setFieldError(musicDropzone, musicError, 'File exceeds 35 MB. Please trim or compress your track before uploading.');
      return;
    }

    selectedMusicFile = file;
    const ext = (file.name.split('.').pop() || 'TRACK').toUpperCase();
    musicFileLabel.textContent = file.name;
    musicFileMeta.textContent = `${formatFileSize(file.size)} · Click to replace`;
    musicFileBadge.textContent = ext;
    musicDropzone.classList.add('has-file');
    musicRemoveRow.classList.remove('hidden');
    setFieldError(musicDropzone, musicError, '');
    if (!skipSave) {
      saveMusicDraft(file);
      saveFormDraft();
    }
  }

  musicFileInput?.addEventListener('change', () => {
    handleMusicSelection(musicFileInput.files?.[0] || null);
  });

  musicClearBtn?.addEventListener('click', () => {
    resetMusicUI();
    clearMusicDraft();
    saveFormDraft();
    setFieldError(musicDropzone, musicError, '');
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    musicDropzone?.addEventListener(evt, (e) => {
      e.preventDefault();
      musicDropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    musicDropzone?.addEventListener(evt, (e) => {
      e.preventDefault();
      musicDropzone.classList.remove('is-dragover');
    });
  });

  musicDropzone?.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) handleMusicSelection(file);
  });

  // =========================================================================
  // 9. FIELD VALIDATION & STATEMENT CHARACTER COUNTER
  // =========================================================================
  const form = document.getElementById('audition-form');
  const formSuccess = document.getElementById('form-success');
  const resetBtn = document.getElementById('reset-form-btn');

  const nameInput = document.getElementById('name-input');
  const nameError = document.getElementById('name-error');
  const emailInput = document.getElementById('email-input');
  const emailError = document.getElementById('email-error');
  const phoneInput = document.getElementById('phone-input');
  const phoneError = document.getElementById('phone-error');
  const cityInput = document.getElementById('city-input');
  const cityError = document.getElementById('city-error');
  const reelInput = document.getElementById('reel-input');
  const reelError = document.getElementById('reel-error');
  const statementInput = document.getElementById('statement-input');
  const statementError = document.getElementById('statement-error');
  const statementCounter = document.getElementById('statement-counter');
  const consentInput = document.getElementById('consent-input');
  const consentError = document.getElementById('consent-error');
  const paymentError = document.getElementById('payment-error');

  function checkName() {
    return nameInput.value.trim().length >= 2 ? '' : 'Enter your full name';
  }

  function checkEmail() {
    const v = emailInput.value.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v)
      ? ''
      : 'Enter a complete email, like name@example.com';
  }

  function checkPhone() {
    const v = phoneInput.value;
    if (v.length !== 11) return `Enter all 11 digits (currently ${v.length}). Example: 09123456789`;
    if (!v.startsWith('09')) return 'Philippine mobile numbers start with 09';
    return '';
  }

  function checkCity() {
    return cityInput.value.trim().length >= 2 ? '' : 'Enter your current city or barangay';
  }

  function checkReel() {
    const raw = reelInput.value.trim();
    if (!raw) return 'Provide a link to your performance reel or social profile';
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return 'URL must start with https:// or http://';
      }
      return '';
    } catch {
      return 'Enter a valid URL starting with https://';
    }
  }

  function checkStatement() {
    return statementInput.value.trim().length >= 10
      ? ''
      : 'Share at least a short sentence about what motivates you';
  }

  function updateStatementCounter() {
    const len = statementInput.value.length;
    statementCounter.textContent = `${len} / 600`;
    statementCounter.classList.toggle('is-near-limit', len >= 520 && len < 600);
    statementCounter.classList.toggle('is-at-limit', len >= 600);
  }

  nameInput.addEventListener('blur', () => {
    if (nameInput.value) setFieldError(nameInput, nameError, checkName());
  });
  nameInput.addEventListener('input', () => {
    if (nameInput.classList.contains('has-error')) setFieldError(nameInput, nameError, checkName());
  });

  emailInput.addEventListener('blur', () => {
    if (emailInput.value) setFieldError(emailInput, emailError, checkEmail());
  });
  emailInput.addEventListener('input', () => {
    if (!emailInput.value) setFieldError(emailInput, emailError, '');
    else if (emailInput.classList.contains('has-error')) setFieldError(emailInput, emailError, checkEmail());
  });

  phoneInput.addEventListener('input', () => {
    phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 11);
    if (!phoneInput.value) setFieldError(phoneInput, phoneError, '');
    else if (phoneInput.classList.contains('has-error')) setFieldError(phoneInput, phoneError, checkPhone());
  });
  phoneInput.addEventListener('blur', () => {
    if (phoneInput.value) setFieldError(phoneInput, phoneError, checkPhone());
  });

  cityInput.addEventListener('blur', () => {
    if (cityInput.value) setFieldError(cityInput, cityError, checkCity());
  });
  cityInput.addEventListener('input', () => {
    if (cityInput.classList.contains('has-error')) setFieldError(cityInput, cityError, checkCity());
  });

  reelInput.addEventListener('blur', () => {
    if (reelInput.value) setFieldError(reelInput, reelError, checkReel());
  });
  reelInput.addEventListener('input', () => {
    if (reelInput.classList.contains('has-error')) setFieldError(reelInput, reelError, checkReel());
  });

  statementInput.addEventListener('input', () => {
    updateStatementCounter();
    if (statementInput.classList.contains('has-error')) setFieldError(statementInput, statementError, checkStatement());
  });
  statementInput.addEventListener('blur', () => {
    if (statementInput.value) setFieldError(statementInput, statementError, checkStatement());
  });

  consentInput.addEventListener('change', () => {
    if (consentInput.checked) setFieldError(consentInput, consentError, '');
  });

  // =========================================================================
  // 10. REGISTRATION FEE & GCASH PAYMENT PANEL
  // =========================================================================
  // Fill these in when ready. Empty values show "TBA" / a QR placeholder.
  const PAYMENT = {
    fee: null,          // e.g. 350 -> shows "₱350"
    gcashName: '',      // e.g. 'Juan D.'
    gcashNumber: '',    // e.g. '0917 123 4567'
    gcashQr: ''         // e.g. './assets/gcash-qr.png'
  };

  const feeAmount = document.getElementById('fee-amount');
  const gcashPanel = document.getElementById('gcash-panel');
  const gcashQrImg = document.getElementById('gcash-qr');
  const qrPlaceholder = document.getElementById('qr-placeholder');
  const gcashNameEl = document.getElementById('gcash-name');
  const gcashNumberEl = document.getElementById('gcash-number');
  const copyGcashBtn = document.getElementById('copy-gcash-btn');
  const gcashRef = document.getElementById('gcash-ref');
  const gcashError = document.getElementById('gcash-error');

  feeAmount.textContent = PAYMENT.fee ? `₱${Number(PAYMENT.fee).toLocaleString('en-PH')}` : '₱ TBA';
  gcashNameEl.textContent = PAYMENT.gcashName || 'TBA';
  gcashNumberEl.textContent = PAYMENT.gcashNumber || 'TBA';

  if (PAYMENT.gcashNumber && copyGcashBtn) {
    copyGcashBtn.classList.remove('hidden');
    copyGcashBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(PAYMENT.gcashNumber.replace(/\s+/g, ''));
        showToast('GCash number copied to clipboard.', 'is-success');
      } catch {
        showToast('Could not copy automatically. Please copy the number manually.', 'is-error');
      }
    });
  }

  function showQrPlaceholder() {
    gcashQrImg.hidden = true;
    qrPlaceholder.hidden = false;
  }
  if (PAYMENT.gcashQr) {
    gcashQrImg.addEventListener('error', showQrPlaceholder);
    gcashQrImg.src = PAYMENT.gcashQr;
    gcashQrImg.hidden = false;
    qrPlaceholder.hidden = true;
  }

  function getPaymentMethod() {
    return form.querySelector('input[name="payment_method"]:checked')?.value || '';
  }

  function checkGcashRef() {
    if (getPaymentMethod() !== 'GCash') return '';
    const v = gcashRef.value;
    return /^\d{13}$/.test(v) ? '' : `GCash reference numbers have 13 digits (currently ${v.length})`;
  }

  function updatePayment() {
    const isGcash = getPaymentMethod() === 'GCash';
    gcashPanel.classList.toggle('hidden', !isGcash);
    gcashRef.required = isGcash;
    paymentError.textContent = '';
    if (!isGcash) {
      gcashRef.value = '';
      setFieldError(gcashRef, gcashError, '');
    }
  }

  form.querySelectorAll('input[name="payment_method"]').forEach((radio) => {
    radio.addEventListener('change', updatePayment);
  });

  gcashRef.addEventListener('input', () => {
    gcashRef.value = gcashRef.value.replace(/\D/g, '').slice(0, 13);
    if (!gcashRef.value) setFieldError(gcashRef, gcashError, '');
    else if (gcashRef.classList.contains('has-error')) setFieldError(gcashRef, gcashError, checkGcashRef());
  });

  gcashRef.addEventListener('blur', () => {
    if (gcashRef.value) setFieldError(gcashRef, gcashError, checkGcashRef());
  });

  // =========================================================================
  // 11. GLOBAL OUTSIDE CLICK & ESCAPE HANDLERS
  // =========================================================================
  document.addEventListener('click', (e) => {
    if (siteNav?.classList.contains('open') && !e.target.closest('.site-header')) {
      closeMobileNav(false);
    }
    if (!e.target.closest('#style-picker') && !styleDropdown.classList.contains('hidden')) {
      closeStyleDropdown();
      const val = normalizeStyle(styleSearch.value);
      styleSearch.value = val;
      styleValue.value = val;
      if (val) setFieldError(styleSearch, styleError, checkStyle());
    }
    if (!e.target.closest('#experience-picker') && !expMenu.classList.contains('hidden')) {
      closeExpMenu(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMobileNav(true);
      closeExpMenu(true);
      closeStyleDropdown();
    }
  });

  // =========================================================================
  // 12. AUTO-SAVE DRAFT (localStorage + IndexedDB) & ACCIDENTAL-REFRESH GUARD
  // =========================================================================
  const DRAFT_STORAGE_KEY = 'loa_batch8_audition_draft_v1';
  const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const MUSIC_DB_NAME = 'loa_batch8_draft_db';
  const MUSIC_STORE_NAME = 'files';
  const MUSIC_FILE_KEY = 'audition_track';

  let draftSaveTimer = 0;
  let isSubmitting = false;

  function openMusicDraftDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = window.indexedDB.open(MUSIC_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MUSIC_STORE_NAME)) {
          db.createObjectStore(MUSIC_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveMusicDraft(file) {
    try {
      const db = await openMusicDraftDb();
      const tx = db.transaction(MUSIC_STORE_NAME, 'readwrite');
      tx.objectStore(MUSIC_STORE_NAME).put(
        { file, name: file.name, type: file.type, savedAt: Date.now() },
        MUSIC_FILE_KEY
      );
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    } catch {
      // Ignore storage quota / private-mode errors gracefully
    }
  }

  async function loadMusicDraft() {
    try {
      const db = await openMusicDraftDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(MUSIC_STORE_NAME, 'readonly');
        const req = tx.objectStore(MUSIC_STORE_NAME).get(MUSIC_FILE_KEY);
        req.onsuccess = () => {
          db.close();
          const record = req.result;
          if (!record || !record.file) {
            resolve(null);
            return;
          }
          if (record.savedAt && Date.now() - record.savedAt > DRAFT_TTL_MS) {
            clearMusicDraft();
            resolve(null);
            return;
          }
          if (record.file instanceof File) {
            resolve(record.file);
            return;
          }
          try {
            resolve(new File([record.file], record.name || 'audition-track', { type: record.type || record.file.type }));
          } catch {
            resolve(null);
          }
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      });
    } catch {
      return null;
    }
  }

  async function clearMusicDraft() {
    try {
      const db = await openMusicDraftDb();
      const tx = db.transaction(MUSIC_STORE_NAME, 'readwrite');
      tx.objectStore(MUSIC_STORE_NAME).delete(MUSIC_FILE_KEY);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    } catch {
      // Ignore
    }
  }

  function hasFormProgress() {
    if (form.classList.contains('hidden')) return false;
    return Boolean(
      nameInput.value.trim() ||
      emailInput.value.trim() ||
      phoneInput.value.trim() ||
      cityInput.value.trim() ||
      styleSearch.value.trim() ||
      expValue.value ||
      reelInput.value.trim() ||
      statementInput.value.trim() ||
      getPaymentMethod() ||
      gcashRef.value.trim() ||
      consentInput.checked ||
      selectedMusicFile
    );
  }

  function saveFormDraft() {
    clearTimeout(draftSaveTimer);
    try {
      if (!hasFormProgress()) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        return;
      }
      const draft = {
        name: nameInput.value,
        email: emailInput.value,
        phone: phoneInput.value,
        city: cityInput.value,
        discipline: styleSearch.value,
        experience: expValue.value,
        reel: reelInput.value,
        statement: statementInput.value,
        payment_method: getPaymentMethod(),
        gcash_ref: gcashRef.value,
        consent: consentInput.checked,
        musicFileName: selectedMusicFile ? selectedMusicFile.name : '',
        updatedAt: Date.now()
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore private-mode / storage quota failures
    }
  }

  function scheduleDraftSave() {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(saveFormDraft, 250);
  }

  function clearAllDrafts() {
    clearTimeout(draftSaveTimer);
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    clearMusicDraft();
  }

  async function restoreFormDraft() {
    let draft = null;
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (!parsed.updatedAt || Date.now() - parsed.updatedAt <= DRAFT_TTL_MS)) {
          draft = parsed;
        } else {
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        }
      }
    } catch {
      draft = null;
    }

    let restoredAnything = false;

    if (draft) {
      if (draft.name) {
        nameInput.value = draft.name;
        restoredAnything = true;
      }
      if (draft.email) {
        emailInput.value = draft.email;
        restoredAnything = true;
      }
      if (draft.phone) {
        phoneInput.value = String(draft.phone).replace(/\D/g, '').slice(0, 11);
        restoredAnything = true;
      }
      if (draft.city) {
        cityInput.value = draft.city;
        restoredAnything = true;
      }
      if (draft.discipline) {
        const normalized = normalizeStyle(draft.discipline);
        styleSearch.value = normalized;
        styleValue.value = normalized;
        restoredAnything = true;
      }
      if (draft.experience) {
        const matchOption = expOptions.find((o) => o.dataset.value === draft.experience);
        if (matchOption) {
          chooseExpOption(matchOption, { skipSave: true, silent: true });
          restoredAnything = true;
        }
      }
      if (draft.reel) {
        reelInput.value = draft.reel;
        restoredAnything = true;
      }
      if (draft.statement) {
        statementInput.value = draft.statement;
        updateStatementCounter();
        restoredAnything = true;
      }
      if (draft.payment_method) {
        const radio = Array.from(form.querySelectorAll('input[name="payment_method"]')).find(
          (r) => r.value === draft.payment_method
        );
        if (radio) {
          radio.checked = true;
          updatePayment();
          restoredAnything = true;
        }
      }
      if (draft.gcash_ref && getPaymentMethod() === 'GCash') {
        gcashRef.value = String(draft.gcash_ref).replace(/\D/g, '').slice(0, 13);
        restoredAnything = true;
      }
      if (draft.consent) {
        consentInput.checked = true;
        restoredAnything = true;
      }
    }

    const restoredMusic = await loadMusicDraft();
    if (restoredMusic) {
      handleMusicSelection(restoredMusic, { skipSave: true });
      restoredAnything = true;
    } else if (draft?.musicFileName) {
      musicFileMeta.textContent = `Previously selected: ${draft.musicFileName} — please re-attach`;
    }

    if (restoredAnything) {
      loaderDonePromise.then(() => {
        showToast('Draft restored — pick up where you left off.', 'is-success');
      });
    }
  }

  form.addEventListener('input', scheduleDraftSave);
  form.addEventListener('change', saveFormDraft);

  window.addEventListener('pagehide', saveFormDraft);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveFormDraft();
  });

  window.addEventListener('beforeunload', (e) => {
    if (hasFormProgress() && !isSubmitting) {
      saveFormDraft();
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // =========================================================================
  // 13. FORM SUBMISSION (SUPABASE STORAGE + LIVE INSERT + BROADCAST)
  // =========================================================================
  const submitBtn = document.getElementById('submit-btn');
  const submitBtnText = document.getElementById('submit-btn-text');

  function validateEntireForm() {
    let firstInvalidEl = null;
    const recordInvalid = (el) => {
      if (!firstInvalidEl && el) firstInvalidEl = el;
    };

    const nameMsg = checkName();
    setFieldError(nameInput, nameError, nameMsg);
    if (nameMsg) recordInvalid(nameInput);

    const emailMsg = checkEmail();
    setFieldError(emailInput, emailError, emailMsg);
    if (emailMsg) recordInvalid(emailInput);

    const phoneMsg = checkPhone();
    setFieldError(phoneInput, phoneError, phoneMsg);
    if (phoneMsg) recordInvalid(phoneInput);

    const cityMsg = checkCity();
    setFieldError(cityInput, cityError, cityMsg);
    if (cityMsg) recordInvalid(cityInput);

    const styleMsg = checkStyle();
    setFieldError(styleSearch, styleError, styleMsg);
    if (styleMsg) recordInvalid(styleSearch);

    if (!expValue.value) {
      setFieldError(expTrigger, expError, 'Select your years of dance experience');
      recordInvalid(expTrigger);
    } else {
      setFieldError(expTrigger, expError, '');
    }

    const reelMsg = checkReel();
    setFieldError(reelInput, reelError, reelMsg);
    if (reelMsg) recordInvalid(reelInput);

    if (!selectedMusicFile) {
      setFieldError(musicDropzone, musicError, 'Please upload your audition music track before submitting');
      recordInvalid(musicFileInput);
    } else {
      setFieldError(musicDropzone, musicError, '');
    }

    const stmtMsg = checkStatement();
    setFieldError(statementInput, statementError, stmtMsg);
    if (stmtMsg) recordInvalid(statementInput);

    const method = getPaymentMethod();
    if (!method) {
      paymentError.textContent = 'Select a registration payment method';
      recordInvalid(form.querySelector('input[name="payment_method"]'));
    } else {
      paymentError.textContent = '';
    }

    const gcashMsg = checkGcashRef();
    setFieldError(gcashRef, gcashError, gcashMsg);
    if (gcashMsg) recordInvalid(gcashRef);

    if (!consentInput.checked) {
      setFieldError(consentInput, consentError, 'Please confirm that your submitted details and work are your own');
      recordInvalid(consentInput);
    } else {
      setFieldError(consentInput, consentError, '');
    }

    return firstInvalidEl;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideFormAlert();

    const firstInvalid = validateEntireForm();
    if (firstInvalid) {
      showFormAlert('Please review the highlighted fields before sending your audition.');
      firstInvalid.focus({ preventScroll: false });
      return;
    }

    if (!sb) {
      showFormAlert('Connection to the audition server is still initializing. Please try again in a moment.');
      return;
    }

    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtnText.textContent = 'Uploading audition track...';

    try {
      const cleanName = selectedMusicFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `batch8/${Date.now()}_${cleanName}`;
      const { error: uploadError } = await sb.storage
        .from('audition-music')
        .upload(filePath, selectedMusicFile, {
          contentType: selectedMusicFile.type || 'application/octet-stream'
        });

      if (uploadError) {
        throw new Error(`Music upload failed: ${uploadError.message}`);
      }

      submitBtnText.textContent = 'Submitting audition information...';

      const { data: publicUrlData } = sb.storage
        .from('audition-music')
        .getPublicUrl(filePath);

      const method = getPaymentMethod();
      const payload = {
        full_name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim(),
        city: cityInput.value.trim(),
        discipline: styleValue.value,
        experience: expValue.value,
        reel_url: reelInput.value.trim(),
        music_url: publicUrlData.publicUrl,
        statement: statementInput.value.trim(),
        payment_method: method,
        gcash_ref: method === 'GCash' ? gcashRef.value.trim() : null
      };

      const { error } = await sb.from('auditions').insert([payload]);
      if (error) {
        throw new Error(`Submission failed: ${error.message}`);
      }

      // Broadcast instant ping to open admin panels
      const notifyChannel = sb.channel('auditions-live');
      notifyChannel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          notifyChannel
            .send({
              type: 'broadcast',
              event: 'new-submission',
              payload: { timestamp: Date.now() }
            })
            .then(() => sb.removeChannel(notifyChannel));
        }
      });

      // Populate confirmation receipt
      document.getElementById('receipt-name').textContent = payload.full_name;
      document.getElementById('receipt-style').textContent = payload.discipline;
      document.getElementById('receipt-payment').textContent =
        method === 'GCash' ? `GCash · Ref ${payload.gcash_ref}` : method;
      document.getElementById('receipt-track').textContent = selectedMusicFile.name;

      // Reset form cleanly
      form.reset();
      [
        [nameInput, nameError],
        [emailInput, emailError],
        [phoneInput, phoneError],
        [cityInput, cityError],
        [styleSearch, styleError],
        [expTrigger, expError],
        [reelInput, reelError],
        [musicDropzone, musicError],
        [statementInput, statementError],
        [gcashRef, gcashError],
        [consentInput, consentError]
      ].forEach(([el, err]) => setFieldError(el, err, ''));
      paymentError.textContent = '';

      styleValue.value = '';
      styleSearch.value = '';
      expValue.value = '';
      expText.textContent = 'Select a range';
      expText.classList.add('is-placeholder');
      expOptions.forEach((o) => {
        o.classList.remove('is-selected');
        o.setAttribute('aria-selected', 'false');
      });
      resetMusicUI();
      clearAllDrafts();
      updatePayment();
      updateStatementCounter();

      form.classList.add('hidden');
      formSuccess.classList.remove('hidden');
      formSuccess.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
      formSuccess.focus({ preventScroll: true });
      showToast('Audition information submitted successfully.', 'is-success');
    } catch (err) {
      showFormAlert(err.message || 'An unexpected error occurred while submitting. Please try again.');
    } finally {
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtnText.textContent = 'Submit My Audition Form';
    }
  });

  resetBtn?.addEventListener('click', () => {
    formSuccess.classList.add('hidden');
    form.classList.remove('hidden');
    nameInput?.focus();
  });

  updateStatementCounter();
  restoreFormDraft();
});
