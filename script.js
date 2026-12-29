(function () {
  'use strict';

  /* =========================================================
     CONFIG & GUEST PERSONALIZATION (supports ?guest=Name URL)
     ========================================================= */
  var WHATSAPP_NUMBER = '46765843076';

  function initGuestAndWhatsApp() {
    var guestEl = document.getElementById('guestName');
    var rsvpLink = document.getElementById('whatsappRsvp');

    // Optional URL personalization when hosted as a link: ?guest=John+%26+Jane
    try {
      if (window.URLSearchParams && window.location.search) {
        var params = new URLSearchParams(window.location.search);
        var urlGuest = params.get('guest');
        if (urlGuest && urlGuest.trim() && guestEl) {
          guestEl.textContent = urlGuest.trim();
        }
      }
    } catch (e) {
      // Safe fallback if URLSearchParams is unavailable
    }

    if (!rsvpLink) return;
    var guestName = guestEl ? guestEl.textContent.trim() : '';
    var message = guestName
      ? 'Hello Sasanka & Wasu! This is ' + guestName + '. We would like to confirm our attendance at your wedding on 5 March 2027.'
      : 'Hello Sasanka & Wasu! I would like to confirm my attendance at your wedding on 5 March 2027.';

    rsvpLink.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  /* =========================================================
     PAGE NAVIGATION (iOS Safari, Android & Desktop safe)
     ========================================================= */
  var musicStartedOnce = false;
  var userPausedMusic = false;

  function showPage(number) {
    var pages = document.querySelectorAll('.page');
    for (var i = 0; i < pages.length; i++) {
      pages[i].classList.remove('active');
    }

    var selectedPage = document.getElementById('p' + number);
    if (!selectedPage) return;

    selectedPage.classList.add('active');

    // Universal scroll reset (avoids Safari error on behavior: 'instant')
    window.scrollTo(0, 0);

    // Start music synchronously inside click gesture for iPhone Safari compatibility
    if (number === 2 && !musicStartedOnce && !userPausedMusic) {
      startMusic();
    }
  }

  /* =========================================================
     iOS SAFARI + ANDROID + DESKTOP WEB AUDIO SYNTHESIZER
     ========================================================= */
  var audioContext = null;
  var musicTimer = null;
  var musicPlaying = false;
  var pausedByVisibility = false;
  var beat = 0;

  var melody = [
    261.63, 329.63, 392.00, 329.63,
    293.66, 349.23, 440.00, 349.23,
    261.63, 329.63, 392.00, 440.00,
    392.00, 349.23, 329.63, 293.66
  ];

  function unlockIOSAudio(ctx) {
    try {
      var buffer = ctx.createBuffer(1, 1, 22050);
      var source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch (e) {
      // Ignore if already unlocked
    }
  }

  function playNote(freq, duration, volume) {
    if (!audioContext) return;
    var now = audioContext.currentTime;
    var osc = audioContext.createOscillator();
    var gain = audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function playKick() {
    if (!audioContext) return;
    var now = audioContext.currentTime;
    var osc = audioContext.createOscillator();
    var gain = audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.start(now);
    osc.stop(now + 0.21);
  }

  function playBeat() {
    if (!audioContext || !musicPlaying) return;
    if (audioContext.state === 'suspended' || audioContext.state === 'interrupted') {
      return;
    }

    if (beat % 4 === 0) {
      playKick();
    }

    var note = melody[beat % melody.length];
    playNote(note, 0.8, 0.025);

    if (beat % 2 === 0) {
      playNote(note * 2, 0.45, 0.007);
    }

    if (beat % 4 === 0) {
      playNote(note / 2, 1.2, 0.018);
    }

    beat++;
  }

  function updateMusicButton(isPlaying) {
    var button = document.getElementById('musicToggle');
    if (!button) return;

    button.style.display = 'inline-block';
    if (isPlaying) {
      button.textContent = '♫ Music On';
      button.setAttribute('aria-label', 'Pause background music');
    } else {
      button.textContent = '♫ Play Music';
      button.setAttribute('aria-label', 'Play background music');
    }
  }

  function beginLoop() {
    if (musicTimer) {
      clearInterval(musicTimer);
    }
    musicPlaying = true;
    playBeat();
    musicTimer = setInterval(playBeat, 500);
    updateMusicButton(true);
  }

  function startMusic() {
    if (musicPlaying) return;

    try {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContext) {
        audioContext = new AudioContextClass();
      }

      // Synchronous unlock inside tap gesture (required on iPhone Safari)
      unlockIOSAudio(audioContext);

      musicStartedOnce = true;
      userPausedMusic = false;
      beat = 0;

      if (audioContext.state === 'suspended' || audioContext.state === 'interrupted') {
        var resumeResult = audioContext.resume();
        if (resumeResult && typeof resumeResult.then === 'function') {
          resumeResult.then(beginLoop).catch(function () {
            updateMusicButton(false);
          });
        } else {
          beginLoop();
        }
      } else {
        beginLoop();
      }
    } catch (error) {
      updateMusicButton(false);
    }
  }

  function toggleMusic() {
    if (!audioContext) {
      startMusic();
      return;
    }

    if (musicPlaying) {
      clearInterval(musicTimer);
      musicTimer = null;
      musicPlaying = false;
      userPausedMusic = true;
      try {
        audioContext.suspend();
      } catch (e) {}
      updateMusicButton(false);
    } else {
      userPausedMusic = false;
      unlockIOSAudio(audioContext);
      try {
        var resumeResult = audioContext.resume();
        if (resumeResult && typeof resumeResult.then === 'function') {
          resumeResult.then(beginLoop).catch(function () {
            updateMusicButton(false);
          });
        } else {
          beginLoop();
        }
      } catch (e) {
        updateMusicButton(false);
      }
    }
  }

  function pauseForBackground() {
    if (!audioContext || !musicPlaying) return;
    clearInterval(musicTimer);
    musicTimer = null;
    musicPlaying = false;
    pausedByVisibility = true;
    try {
      audioContext.suspend();
    } catch (e) {}
  }

  function resumeFromBackground() {
    if (!audioContext || !pausedByVisibility || userPausedMusic) return;
    pausedByVisibility = false;
    try {
      var resumeResult = audioContext.resume();
      if (resumeResult && typeof resumeResult.then === 'function') {
        resumeResult.then(beginLoop).catch(function () {
          updateMusicButton(false);
        });
      } else {
        beginLoop();
      }
    } catch (e) {
      updateMusicButton(false);
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      pauseForBackground();
    } else {
      resumeFromBackground();
    }
  });

  // iOS Safari reliably fires pagehide/pageshow when switching apps or locking screen
  window.addEventListener('pagehide', pauseForBackground);
  window.addEventListener('pageshow', resumeFromBackground);

  /* =========================================================
     INITIALIZE EVENTS
     ========================================================= */
  function init() {
    initGuestAndWhatsApp();

    var navButtons = document.querySelectorAll('[data-goto]');
    for (var i = 0; i < navButtons.length; i++) {
      navButtons[i].addEventListener('click', function () {
        var targetPage = Number(this.getAttribute('data-goto'));
        if (!isNaN(targetPage)) {
          showPage(targetPage);
        }
      });
    }

    var musicToggle = document.getElementById('musicToggle');
    if (musicToggle) {
      musicToggle.addEventListener('click', toggleMusic);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
