document.addEventListener('DOMContentLoaded', () => {
  const SUPABASE_URL = 'https://hzurcojzczmiiaxoorob.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_XKpbR-cQloSw353YfIdHcg__hxHsa3t';
  const sb = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const loginView = document.getElementById('login-view');
  const dashboardView = document.getElementById('dashboard-view');
  const adminActions = document.getElementById('admin-actions');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const loginSubmitBtn = document.getElementById('login-submit-btn');
  const loginSubmitText = document.getElementById('login-submit-text');
  const passwordInput = document.getElementById('admin-password');
  const togglePasswordBtn = document.getElementById('toggle-password-btn');

  const liveBadge = document.getElementById('live-badge');
  const liveBadgeText = document.getElementById('live-badge-text');
  const rosterBody = document.getElementById('roster-body');
  const rosterCount = document.getElementById('roster-count');
  const searchInput = document.getElementById('search-input');
  const searchClearBtn = document.getElementById('search-clear-btn');
  const filterStatus = document.getElementById('filter-status');
  const filterPayment = document.getElementById('filter-payment');
  const toastRegion = document.getElementById('toast-region');

  const statementModal = document.getElementById('statement-modal');
  const mediaModal = document.getElementById('media-modal');
  const mediaStage = document.getElementById('media-player-stage');
  const mediaDownloadLink = document.getElementById('media-download-link');

  let allRows = [];
  let filteredRows = [];
  let latestInsertedId = null;
  let pollTimer = null;
  let realtimeSubscribed = false;
  let isLoading = true;
  let lastFocusedEl = null;

  // =========================================================================
  // 1. UTILITIES (ESCAPE, URL SANITIZATION, TOASTS)
  // =========================================================================
  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m]));
  }

  function sanitizeUrl(raw) {
    if (!raw) return '';
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
    } catch {
      return '';
    }
  }

  function showToast(message, variant = '') {
    if (!toastRegion) return;
    const toast = document.createElement('div');
    toast.className = `toast ${variant}`.trim();
    toast.textContent = message;
    toastRegion.appendChild(toast);
    setTimeout(() => toast.remove(), 3800);
  }

  // =========================================================================
  // 2. AUTHENTICATION & PASSWORD VISIBILITY
  // =========================================================================
  togglePasswordBtn?.addEventListener('click', () => {
    const showing = passwordInput.type === 'text';
    passwordInput.type = showing ? 'password' : 'text';
    togglePasswordBtn.textContent = showing ? 'Show' : 'Hide';
    togglePasswordBtn.setAttribute('aria-pressed', String(!showing));
    togglePasswordBtn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  });

  async function checkSession() {
    if (!sb) return;
    const { data: { session } } = await sb.auth.getSession();
    if (session) showDashboard();
  }

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.classList.add('hidden');
    if (!sb) {
      loginError.textContent = 'Supabase client failed to initialize. Please reload.';
      loginError.classList.remove('hidden');
      return;
    }

    loginSubmitBtn.disabled = true;
    loginSubmitText.textContent = 'Verifying...';

    const email = document.getElementById('admin-email').value.trim();
    const password = passwordInput.value;
    const { error } = await sb.auth.signInWithPassword({ email, password });

    loginSubmitBtn.disabled = false;
    loginSubmitText.textContent = 'Enter Roster';

    if (error) {
      loginError.textContent = error.message;
      loginError.classList.remove('hidden');
      return;
    }

    showDashboard();
  });

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    if (pollTimer) clearInterval(pollTimer);
    await sb?.auth.signOut();
    location.reload();
  });

  async function showDashboard() {
    loginView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    adminActions.classList.remove('hidden');
    await fetchAuditions();
    subscribeRealtime();
  }

  // =========================================================================
  // 3. DATA FETCH & REALTIME SUBSCRIPTION
  // =========================================================================
  async function fetchAuditions() {
    const { data, error } = await sb
      .from('auditions')
      .select('*')
      .order('created_at', { ascending: false });

    isLoading = false;
    if (error) {
      showToast(`Could not load roster: ${error.message}`, 'is-error');
      renderTable();
      return;
    }
    if (data) {
      allRows = data;
      renderTable();
    }
  }

  function setLiveStatus(isLive, label) {
    liveBadge?.classList.toggle('is-live', isLive);
    if (liveBadgeText) liveBadgeText.textContent = label;
  }

  function subscribeRealtime() {
    if (realtimeSubscribed) return;
    realtimeSubscribed = true;

    sb.channel('auditions-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'auditions' }, (payload) => {
        if (payload.new && !allRows.some((r) => r.id === payload.new.id)) {
          allRows.unshift(payload.new);
          latestInsertedId = payload.new.id;
          renderTable();
          showToast(`New audition received: ${payload.new.full_name}`, 'is-success');
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'auditions' }, (payload) => {
        if (payload.new) {
          const idx = allRows.findIndex((r) => r.id === payload.new.id);
          if (idx !== -1) {
            allRows[idx] = payload.new;
            renderTable();
          }
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'auditions' }, (payload) => {
        if (payload.old) {
          allRows = allRows.filter((r) => r.id !== payload.old.id);
          renderTable();
        }
      })
      .on('broadcast', { event: 'new-submission' }, () => {
        fetchAuditions();
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setLiveStatus(true, 'Live Sync');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setLiveStatus(false, 'Auto-Polling');
      });

    if (!pollTimer) {
      pollTimer = setInterval(fetchAuditions, 10000);
    }
  }

  // =========================================================================
  // 4. FILTERING & ROSTER TABLE RENDERING
  // =========================================================================
  function renderTable() {
    const q = searchInput.value.trim().toLowerCase();
    const st = filterStatus.value;
    const pay = filterPayment.value;

    searchClearBtn?.classList.toggle('hidden', !q);

    document.getElementById('stat-total').textContent = allRows.length;
    document.getElementById('stat-pending').textContent = allRows.filter((r) => r.status === 'Pending').length;
    document.getElementById('stat-accepted').textContent = allRows.filter((r) => r.status === 'Accepted').length;
    document.getElementById('stat-paid').textContent = allRows.filter((r) => r.payment_status === 'Paid').length;

    filteredRows = allRows.filter((row) => {
      const matchesQuery =
        !q ||
        [row.full_name, row.email, row.city, row.discipline, row.payment_method, row.gcash_ref].some((v) =>
          String(v || '').toLowerCase().includes(q)
        );
      const matchesStatus = !st || row.status === st;
      const normalizedPay = row.payment_status || 'Not Paid';
      const matchesPay = !pay || normalizedPay === pay;
      return matchesQuery && matchesStatus && matchesPay;
    });

    if (rosterCount) {
      rosterCount.textContent =
        filteredRows.length === allRows.length
          ? `${allRows.length} applicant${allRows.length === 1 ? '' : 's'}`
          : `Showing ${filteredRows.length} of ${allRows.length} applicants`;
    }

    if (isLoading) {
      rosterBody.innerHTML = `<tr><td colspan="11" class="table-empty-cell">Loading audition roster...</td></tr>`;
      return;
    }

    if (!filteredRows.length) {
      const hasFilters = Boolean(q || st || pay);
      rosterBody.innerHTML = `
        <tr>
          <td colspan="11" class="table-empty-cell">
            <p>${hasFilters ? 'No matching applicants found.' : 'No audition submissions yet.'}</p>
            ${hasFilters ? '<button type="button" class="btn-outline" id="reset-filters-btn">Reset Filters</button>' : ''}
          </td>
        </tr>`;
      return;
    }

    rosterBody.innerHTML = filteredRows
      .map((row) => {
        const dateStr = row.created_at
          ? new Date(row.created_at).toLocaleDateString('en-PH', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })
          : '—';
        const isNew = row.id === latestInsertedId ? 'row-flash' : '';
        const safeReel = sanitizeUrl(row.reel_url);
        const safeMusic = sanitizeUrl(row.music_url);
        const safeName = escapeHtml(row.full_name);

        const reelHtml = safeReel
          ? `<a class="reel-link" href="${escapeHtml(safeReel)}" target="_blank" rel="noopener noreferrer">Open URL ↗</a>`
          : `<span class="applicant-sub">—</span>`;

        const musicCellHtml = !safeMusic
          ? `<span class="applicant-sub">—</span>`
          : `<button type="button" class="btn-play-track" data-play-id="${row.id}" aria-label="Play audition track for ${safeName}">
               <span aria-hidden="true">▶</span><span>Play Track</span>
             </button>`;

        const payStatus = row.payment_status || 'Not Paid';
        const isPaid = payStatus === 'Paid';
        const isAccepted = row.status === 'Accepted';

        const paymentCellHtml = `
          ${
            row.payment_method
              ? `<span class="pill-style">${escapeHtml(row.payment_method)}</span>${
                  row.gcash_ref ? `<div class="applicant-sub">Ref ${escapeHtml(row.gcash_ref)}</div>` : ''
                }`
              : `<span class="applicant-sub">—</span>`
          }
          <select class="status-select pay-select ${isPaid ? 'is-paid' : ''}" data-pay-id="${row.id}"
            aria-label="Payment status for ${safeName}">
            ${['Not Paid', 'Paid']
              .map((p) => `<option value="${p}" ${payStatus === p ? 'selected' : ''}>${p}</option>`)
              .join('')}
          </select>`;

        return `
          <tr class="${isNew}">
            <td class="row-id">#${String(row.id).padStart(3, '0')}</td>
            <td><span class="applicant-name">${safeName}</span></td>
            <td>
              <div>${escapeHtml(row.phone)}</div>
              <div class="applicant-sub">${escapeHtml(row.email)} · ${escapeHtml(row.city)}</div>
            </td>
            <td><span class="pill-style">${escapeHtml(row.discipline)}</span></td>
            <td>${escapeHtml(row.experience)}</td>
            <td>${reelHtml}</td>
            <td>${musicCellHtml}</td>
            <td>
              <button type="button" class="statement-btn" data-statement-id="${row.id}"
                title="Click to read full statement" aria-label="Read full motivation statement from ${safeName}">
                ${escapeHtml(row.statement)}
              </button>
            </td>
            <td class="date-cell">${dateStr}</td>
            <td>${paymentCellHtml}</td>
            <td>
              <select class="status-select ${isAccepted ? 'is-accepted' : ''}" data-status-id="${row.id}"
                aria-label="Audition status for ${safeName}">
                ${['Pending', 'Accepted']
                  .map((s) => `<option value="${s}" ${row.status === s ? 'selected' : ''}>${s}</option>`)
                  .join('')}
              </select>
            </td>
          </tr>`;
      })
      .join('');

    if (latestInsertedId) {
      setTimeout(() => {
        latestInsertedId = null;
      }, 2500);
    }
  }

  // =========================================================================
  // 5. INLINE STATUS & PAYMENT UPDATES
  // =========================================================================
  rosterBody.addEventListener('change', async (e) => {
    const paySelect = e.target.closest('[data-pay-id]');
    if (paySelect) {
      const id = Number(paySelect.dataset.payId);
      const nextVal = paySelect.value;
      paySelect.classList.toggle('is-paid', nextVal === 'Paid');

      const { error } = await sb.from('auditions').update({ payment_status: nextVal }).eq('id', id);
      if (error) {
        showToast(`Could not update payment: ${error.message}`, 'is-error');
        fetchAuditions();
      } else {
        const row = allRows.find((r) => r.id === id);
        if (row) row.payment_status = nextVal;
        renderTable();
        showToast(`Payment marked ${nextVal}.`, 'is-success');
      }
      return;
    }

    const statusSelect = e.target.closest('[data-status-id]');
    if (statusSelect) {
      const id = Number(statusSelect.dataset.statusId);
      const nextVal = statusSelect.value;
      statusSelect.classList.toggle('is-accepted', nextVal === 'Accepted');

      const { error } = await sb.from('auditions').update({ status: nextVal }).eq('id', id);
      if (error) {
        showToast(`Could not update status: ${error.message}`, 'is-error');
        fetchAuditions();
      } else {
        const row = allRows.find((r) => r.id === id);
        if (row) row.status = nextVal;
        renderTable();
        showToast(`Applicant status updated to ${nextVal}.`, 'is-success');
      }
    }
  });

  // =========================================================================
  // 6. ACCESSIBLE MODALS (STATEMENT & MEDIA PLAYER)
  // =========================================================================
  function closeStatementModal() {
    if (statementModal.classList.contains('hidden')) return;
    statementModal.classList.add('hidden');
    lastFocusedEl?.focus();
    lastFocusedEl = null;
  }

  function closeMediaModal() {
    if (mediaModal.classList.contains('hidden')) return;
    mediaStage.innerHTML = '';
    mediaModal.classList.add('hidden');
    lastFocusedEl?.focus();
    lastFocusedEl = null;
  }

  rosterBody.addEventListener('click', (e) => {
    if (e.target.closest('#reset-filters-btn')) {
      searchInput.value = '';
      resetDropdown('status-filter-picker', filterStatus, 'status-filter-label', 'All Status');
      resetDropdown('payment-filter-picker', filterPayment, 'payment-filter-label', 'All Payments');
      renderTable();
      searchInput.focus();
      return;
    }

    const stmtBtn = e.target.closest('[data-statement-id]');
    if (stmtBtn) {
      const row = allRows.find((r) => r.id === Number(stmtBtn.dataset.statementId));
      if (!row) return;
      lastFocusedEl = stmtBtn;
      document.getElementById('modal-style').textContent = `${row.discipline || 'Applicant'} · Motivation Statement`;
      document.getElementById('modal-name').textContent = row.full_name;
      document.getElementById('modal-text').textContent = row.statement;
      statementModal.classList.remove('hidden');
      document.getElementById('close-modal-btn')?.focus();
      return;
    }

    const playBtn = e.target.closest('[data-play-id]');
    if (playBtn) {
      const row = allRows.find((r) => r.id === Number(playBtn.dataset.playId));
      const safeMusic = sanitizeUrl(row?.music_url);
      if (!row || !safeMusic) return;

      lastFocusedEl = playBtn;
      document.getElementById('media-modal-style').textContent = `${row.discipline || 'Applicant'} · Audition Track`;
      document.getElementById('media-modal-name').textContent = row.full_name;
      mediaDownloadLink.href = safeMusic;

      const isVideo = /\.(mp4|mov|webm)(\?|$)/i.test(safeMusic);
      mediaStage.innerHTML = isVideo
        ? `<video controls autoplay playsinline src="${escapeHtml(safeMusic)}"></video>`
        : `<audio controls autoplay src="${escapeHtml(safeMusic)}"></audio>`;

      mediaModal.classList.remove('hidden');
      document.getElementById('close-media-btn')?.focus();
    }
  });

  document.getElementById('close-modal-btn')?.addEventListener('click', closeStatementModal);
  statementModal?.addEventListener('click', (e) => {
    if (e.target === statementModal) closeStatementModal();
  });

  document.getElementById('close-media-btn')?.addEventListener('click', closeMediaModal);
  mediaModal?.addEventListener('click', (e) => {
    if (e.target === mediaModal) closeMediaModal();
  });

  // =========================================================================
  // 7. SEARCH & ACCESSIBLE CUSTOM FILTER DROPDOWNS
  // =========================================================================
  searchInput?.addEventListener('input', renderTable);
  searchClearBtn?.addEventListener('click', () => {
    searchInput.value = '';
    renderTable();
    searchInput.focus();
  });

  const dropdownRegistry = [];

  function initDropdown(pickerId, triggerId, menuId, hiddenInput, labelId) {
    const picker = document.getElementById(pickerId);
    const trigger = document.getElementById(triggerId);
    const menu = document.getElementById(menuId);
    const label = document.getElementById(labelId);
    if (!picker || !trigger || !menu || !label) return;

    const options = Array.from(menu.querySelectorAll('.admin-dropdown-option'));

    function close(returnFocus = false) {
      const wasOpen = !menu.classList.contains('hidden');
      picker.classList.remove('is-open');
      menu.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
      if (returnFocus && wasOpen) trigger.focus();
    }

    function open() {
      dropdownRegistry.forEach((d) => {
        if (d.picker !== picker) d.close(false);
      });
      picker.classList.add('is-open');
      menu.classList.remove('hidden');
      trigger.setAttribute('aria-expanded', 'true');
      const selected = options.find((o) => o.classList.contains('is-selected')) || options[0];
      selected?.focus();
    }

    function selectOption(option) {
      options.forEach((o) => {
        const isSel = o === option;
        o.classList.toggle('is-selected', isSel);
        o.setAttribute('aria-selected', String(isSel));
      });
      hiddenInput.value = option.dataset.value;
      label.textContent = option.querySelector('span').textContent;
      close(true);
      renderTable();
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (menu.classList.contains('hidden')) open();
      else close(false);
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });

    options.forEach((option, idx) => {
      option.addEventListener('click', () => selectOption(option));
      option.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          options[(idx + 1) % options.length]?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          options[(idx - 1 + options.length) % options.length]?.focus();
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectOption(option);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          close(true);
        }
      });
    });

    dropdownRegistry.push({ picker, close });
  }

  function resetDropdown(pickerId, hiddenInput, labelId, defaultLabel) {
    const picker = document.getElementById(pickerId);
    const label = document.getElementById(labelId);
    if (!picker || !label) return;
    hiddenInput.value = '';
    label.textContent = defaultLabel;
    picker.querySelectorAll('.admin-dropdown-option').forEach((opt) => {
      const isDefault = opt.dataset.value === '';
      opt.classList.toggle('is-selected', isDefault);
      opt.setAttribute('aria-selected', String(isDefault));
    });
  }

  initDropdown('status-filter-picker', 'status-filter-trigger', 'status-filter-menu', filterStatus, 'status-filter-label');
  initDropdown('payment-filter-picker', 'payment-filter-trigger', 'payment-filter-menu', filterPayment, 'payment-filter-label');

  document.addEventListener('click', (e) => {
    dropdownRegistry.forEach((d) => {
      if (!e.target.closest(`#${d.picker.id}`)) d.close(false);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dropdownRegistry.forEach((d) => d.close(false));
      closeMediaModal();
      closeStatementModal();
    }
  });

  // =========================================================================
  // 8. CSV EXPORT (EXPORTS CURRENT FILTERED VIEW OR ALL ROWS)
  // =========================================================================
  document.getElementById('export-csv-btn')?.addEventListener('click', () => {
    const rowsToExport = filteredRows.length ? filteredRows : allRows;
    if (!rowsToExport.length) {
      showToast('No applicants to export.', 'is-error');
      return;
    }

    const headers = [
      'ID', 'Full Name', 'Email', 'Phone', 'City', 'Discipline', 'Experience',
      'Reel URL', 'Music URL', 'Statement', 'Payment Method', 'GCash Ref',
      'Payment Status', 'Status', 'Submitted At'
    ];
    const csv = [
      headers.join(','),
      ...rowsToExport.map((r) =>
        [
          r.id, r.full_name, r.email, r.phone, r.city, r.discipline, r.experience,
          r.reel_url, r.music_url, r.statement, r.payment_method, r.gcash_ref,
          r.payment_status || 'Not Paid', r.status, r.created_at
        ]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'LOA-Batch8-Auditions.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${rowsToExport.length} applicant${rowsToExport.length === 1 ? '' : 's'} to CSV.`, 'is-success');
  });

  checkSession();
});
