(function () {
  const params = new URLSearchParams(window.location.search);
  const rawName = params.get('to') || params.get('guest') || params.get('name') || '';
  const guestName = rawName.trim();

  const nameEl = document.getElementById('guest-name');
  nameEl.textContent = guestName ? guestName : 'Dear Guest';

  // ---------- RSVP modal ----------

  const rsvpBtn = document.getElementById('rsvp-btn');
  const rsvpOverlay = document.getElementById('rsvp-overlay');
  const rsvpClose = document.getElementById('rsvp-close');
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpSubmit = document.getElementById('rsvp-submit');
  const rsvpError = document.getElementById('rsvp-error');
  const rsvpSuccess = document.getElementById('rsvp-success');
  const rsvpDone = document.getElementById('rsvp-done');
  const rsvpAttending = document.getElementById('rsvp-attending');

  let attendingValue = 'Joyfully Accepts';

  function openRsvp() {
    rsvpOverlay.classList.add('visible');
    document.body.style.overflow = 'hidden';
  }

  function closeRsvp() {
    rsvpOverlay.classList.remove('visible');
    document.body.style.overflow = '';
  }

  rsvpBtn.addEventListener('click', openRsvp);
  rsvpClose.addEventListener('click', closeRsvp);
  rsvpDone.addEventListener('click', closeRsvp);
  rsvpOverlay.addEventListener('click', (e) => {
    if (e.target === rsvpOverlay) closeRsvp();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && rsvpOverlay.classList.contains('visible')) closeRsvp();
  });

  rsvpAttending.querySelectorAll('.rsvp-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      rsvpAttending.querySelectorAll('.rsvp-toggle-btn').forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-checked', 'true');
      attendingValue = btn.dataset.value;
    });
  });

  rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    rsvpError.hidden = true;

    const name = document.getElementById('rsvp-name').value.trim();
    const contact = document.getElementById('rsvp-contact').value.trim();
    const guests = document.getElementById('rsvp-guests').value;

    if (!name || !contact) {
      rsvpError.textContent = 'Please fill in your name and contact number.';
      rsvpError.hidden = false;
      return;
    }

    const endpoint = typeof RSVP_ENDPOINT !== 'undefined' ? RSVP_ENDPOINT : '';
    if (!endpoint) {
      rsvpError.textContent = 'RSVP is not set up yet — please contact the couple directly.';
      rsvpError.hidden = false;
      console.warn('RSVP_ENDPOINT is not configured in js/config.js');
      return;
    }

    rsvpSubmit.disabled = true;

    try {
      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          invitedGuest: guestName,
          name,
          contact,
          attending: attendingValue,
          guests,
          submittedAt: new Date().toISOString(),
        }),
      });
      rsvpForm.hidden = true;
      rsvpSuccess.hidden = false;
    } catch (err) {
      rsvpError.textContent = 'Something went wrong sending your RSVP. Please try again.';
      rsvpError.hidden = false;
    } finally {
      rsvpSubmit.disabled = false;
    }
  });
})();
