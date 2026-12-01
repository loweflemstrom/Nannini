(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  const views = [...document.querySelectorAll('.page-view')];
  const pageStage = document.querySelector('.page-stage');
  const viewNames = ['home', 'om', 'melodifestivalen', 'repertoar', 'live', 'eget-material', 'evenemang', 'kontakt'];
  const viewForHash = { home: 'home', om: 'om', melodifestivalen: 'melodifestivalen', repertoar: 'repertoar', live: 'live', 'eget-material': 'eget-material', spelningar: 'evenemang', evenemang: 'evenemang', kontakt: 'kontakt' };
  const viewFromLocation = () => {
    const requested = new URLSearchParams(location.search).get('view');
    return viewNames.includes(requested) ? requested : (viewForHash[location.hash.slice(1)] || 'home');
  };
  let activeView = views.find(view => view.classList.contains('is-active'))?.dataset.view || 'home';
  let transitionVersion = 0;
  let smokeTimer = 0;
  let slideTimer = 0;
  let slideAnimations = [];

  const resetViewTransition = () => {
    transitionVersion += 1;
    window.clearTimeout(smokeTimer);
    window.clearTimeout(slideTimer);
    slideAnimations.forEach(animation => animation.cancel());
    slideAnimations = [];
    views.forEach(view => view.classList.remove('is-from-left', 'is-from-right', 'is-leaving-left', 'is-leaving-right'));
    pageStage?.classList.remove('is-transitioning');
    pageStage?.classList.remove('is-sliding');
    document.body.classList.remove('page-smoke-active');
  };

  const showView = (name, updateHistory = true, animate = true) => {
    const next = views.find(view => view.dataset.view === name);
    const current = views.find(view => view.classList.contains('is-active'));
    const currentName = current?.dataset.view || activeView;
    if (!next || name === currentName) {
      activeView = currentName;
      return;
    }
    resetViewTransition();
    const version = transitionVersion;
    if (animate && pageStage) {
      pageStage.classList.add('is-sliding');
      slideTimer = window.setTimeout(() => {
        if (version !== transitionVersion) return;
        // Restore the resting classes before dropping the WAAPI fill effects.
        // This prevents CSS from briefly replaying the slide at cleanup time.
        views.forEach(view => view.classList.remove('is-from-left', 'is-from-right', 'is-leaving-left', 'is-leaving-right'));
        slideAnimations.forEach(animation => animation.cancel());
        slideAnimations = [];
        pageStage.classList.remove('is-sliding');
      }, 1900);
      pageStage.classList.remove('is-transitioning');
      void pageStage.offsetWidth;
      pageStage.classList.add('is-transitioning');
      document.body.classList.add('page-smoke-active');
      smokeTimer = window.setTimeout(() => {
        if (version !== transitionVersion) return;
        pageStage.classList.remove('is-transitioning');
        document.body.classList.remove('page-smoke-active');
      }, 1850);
    }
    let leaveDirection;
    let enterDirection;
    if (currentName === 'home') {
      // Hero always exits left when another header view is selected.
      leaveDirection = 'left';
      enterDirection = 'right';
    } else if (name === 'home') {
      // Hero always enters from the left when returning from another view.
      leaveDirection = 'right';
      enterDirection = 'left';
    } else {
      const isMovingForward = viewNames.indexOf(name) > viewNames.indexOf(currentName);
      leaveDirection = isMovingForward ? 'left' : 'right';
      enterDirection = isMovingForward ? 'right' : 'left';
    }
    if (current && animate) {
      current.classList.remove('is-active');
      current.classList.add(`is-leaving-${leaveDirection}`);
      current.setAttribute('aria-hidden', 'true');
    } else {
      current?.classList.remove('is-active');
      current?.setAttribute('aria-hidden', 'true');
    }
    next.classList.add('is-active');
    next.setAttribute('aria-hidden', 'false');
    if (animate && current?.animate && next.animate) {
      const currentWidth = current.getBoundingClientRect().width;
      const nextWidth = next.getBoundingClientRect().width;
      const leaveX = leaveDirection === 'left' ? -currentWidth : currentWidth;
      const enterX = enterDirection === 'left' ? -nextWidth : nextWidth;
      const slideOptions = { duration: 1850, easing: 'cubic-bezier(.22,.75,.22,1)', fill: 'both' };
      slideAnimations = [
        current.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${leaveX}px)` }], slideOptions),
        next.animate([{ transform: `translateX(${enterX}px)` }, { transform: 'translateX(0)' }], slideOptions)
      ];
    } else if (animate) {
      current?.classList.add(`is-leaving-${leaveDirection}`);
      next.classList.add(`is-from-${enterDirection}`);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('is-from-left', 'is-from-right')));
    }
    activeView = name;
    if (updateHistory) {
      const hash = name === 'home' ? '#home' : name === 'evenemang' ? '#spelningar' : `#${name}`;
      history.pushState({ view: name }, '', hash);
    }
    next.scrollTop = 0;
  };

  const activateViewImmediately = name => {
    const target = views.find(view => view.dataset.view === name);
    if (!target) return;
    document.body.classList.add('no-view-transition');
    document.body.classList.remove('page-smoke-active', 'page-enter-from-left', 'page-enter-from-right', 'page-leaving-to-right', 'page-leaving-to-left');
    resetViewTransition();
    views.forEach(view => {
      const active = view === target;
      view.classList.toggle('is-active', active);
      view.setAttribute('aria-hidden', String(!active));
    });
    activeView = name;
    target.scrollTop = 0;
    void pageStage?.offsetWidth;
    document.body.classList.remove('no-view-transition');
  };

  if (views.length) {
    document.body.classList.add('page-mode');
    views.forEach(view => view.setAttribute('aria-hidden', String(!view.classList.contains('is-active'))));
    activateViewImmediately(viewFromLocation());
    const syncViewWithLocation = () => {
      activateViewImmediately(viewFromLocation());
    };
    window.addEventListener('popstate', syncViewWithLocation);
    // Returning from a standalone event page can restore this document from
    // the browser's back-forward cache. In that case the URL hash changes
    // without rerunning this script, so explicitly activate the matching view.
    window.addEventListener('hashchange', syncViewWithLocation);
    window.addEventListener('pageshow', syncViewWithLocation);
    document.addEventListener('click', event => {
      const viewLink = event.target.closest('[data-view-link]');
      if (!viewLink) return;
      event.preventDefault();
      showView(viewLink.dataset.viewLink);
      nav?.classList.remove('open');
      menuButton?.setAttribute('aria-expanded', 'false');
      document.querySelectorAll('.dropdown').forEach(dropdown => {
        dropdown.classList.remove('open');
        dropdown.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', 'false');
      });
    });
  }

  menuButton?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
  });

  const dropdowns = [...document.querySelectorAll('.dropdown')];
  dropdowns.forEach(dropdown => {
    const dropdownButton = dropdown.querySelector('.dropdown-toggle');
    dropdownButton?.addEventListener('click', () => {
      if (dropdown.classList.contains('events-dropdown') && !views.length) {
        window.location.assign('index.html?view=evenemang');
        return;
      }
      const open = !dropdown.classList.contains('open');
      dropdowns.forEach(other => {
        other.classList.toggle('open', other === dropdown && open);
        other.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', String(other === dropdown && open));
      });
      if (dropdown.classList.contains('events-dropdown') && views.length) showView('evenemang');
    });
  });
  document.addEventListener('click', event => {
    if (!dropdowns.some(dropdown => dropdown.contains(event.target))) {
      dropdowns.forEach(dropdown => {
        dropdown.classList.remove('open');
        dropdown.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', 'false');
      });
    }
  });


  // Global customer reviews overlay, injected on every page.
  const reviewsMarkup = `<section class="reviews-section" aria-labelledby="reviews-title">
    <div class="reviews-heading"><p class="eyebrow">Röster från kvällen</p><h2 id="reviews-title">Vad mina kunder tar med sig.</h2><div class="drag-hint"><span>Fler omdömen</span><b aria-hidden="true">↕</b></div></div>
    <div class="review-window" id="review-window" tabindex="0" aria-label="Recensioner, dra eller använd piltangenterna"><div class="review-track" id="review-track">
      <article class="review-card"><div class="stars">★★★★★</div><blockquote>”Micke Nannini gjorde succé igår! Först två fina låtar i kyrkan och sedan spelade han på minnesstunden till kaffet. Trots att det var en begravning gjorde han otroligt bra ifrån sig. Micke fick folk att skratta, gunga armkrok, sjunga med och lyssna på kul och trevlig musik – en riktigt bra show. Vi i familjen var otroligt nöjda och fick mycket beröm. Flera sa att det var den bästa begravningsmottagningen de varit på. Jag sparar hans nummer – han skulle passa så bra på en fest eller liknande tillställning!”</blockquote><p><b>Håkan &amp; Rune</b><span>Begravning · Minnesstund</span></p></article>
      <article class="review-card"><div class="stars">★★★★★</div><blockquote>”Vi var på jakt efter en trubadur till vårt bröllop i en loge i Täby och hittade Leo Beck, som tipsade om Michael Nannini. Wow, vilken underhållning han bjöd på! Under mingeltillställningen underhöll han med blandade melodier och skönsång. När det var dags för middagen sjöng vi bland annat allsång, där han bjöd in alla gäster att medverka i texterna. Alla kände sig sedda, och han gjorde det på ett oerhört professionellt sätt med ett leende på läpparna! Hans sångröst passar i de flesta musikgenrer och han är fantastiskt skicklig på gitarren. Denna trubadur gjorde verkligen det där ”lilla extra” under hela kvällen och satte guldkant på hela bröllopsfesten. Michael Nannini är en glädjespridare och spexare med en fantastisk förmåga att ta sig an både humoristiska visor och romantiska melodier, där vi alla smälte – det kallar vi ett proffs!”</blockquote><p><b>Tone</b><span>Bröllop</span></p></article>
      <article class="review-card"><div class="stars">★★★★★</div><blockquote>”Micke Nannini levererade underhållning på toppnivå! Riktigt fin röst, duktig gitarrist och spelar dessutom munspel. Underbart att se vänner och familj dansa och sjunga med till allt från ”Kung för en dag” till ”800 grader”. Festen kommer att vara minnesvärd länge för oss och våra gäster. Micke levererar över förväntan, vilket gav extra stjärnglans till vår festkväll.”</blockquote><p><b>Hannah F.</b><span>Fest</span></p></article>
    </div><div class="review-fade"></div></div>
  </section>`;
  const reviewsButton = document.createElement("button");
  reviewsButton.className = "reviews-launcher";
  reviewsButton.type = "button";
  reviewsButton.textContent = "Kundomdömen";
  reviewsButton.setAttribute("aria-haspopup", "dialog");
  const contactBar = document.querySelector(".site-contact-bar");
  (contactBar || document.body).append(reviewsButton);
  const reviewsOverlay = document.createElement("div");
  reviewsOverlay.className = "reviews-overlay";
  reviewsOverlay.setAttribute("role", "dialog");
  reviewsOverlay.setAttribute("aria-modal", "true");
  reviewsOverlay.setAttribute("aria-label", "Vad mina kunder tar med sig");
  reviewsOverlay.innerHTML = `<button class="reviews-back" type="button"><span aria-hidden="true">←</span><span>Tillbaka till sidan</span></button><div class="reviews-overlay-content">${reviewsMarkup}</div>`;
  document.body.append(reviewsOverlay);
  const closeReviews = () => { reviewsOverlay.classList.remove("is-open"); document.body.classList.remove("reviews-open"); reviewsButton.focus(); };
  reviewsButton.addEventListener("click", () => { reviewsOverlay.classList.add("is-open"); document.body.classList.add("reviews-open"); reviewsOverlay.querySelector(".reviews-back").focus(); });
  reviewsOverlay.querySelector(".reviews-back").addEventListener("click", closeReviews);
  reviewsOverlay.addEventListener("click", event => { if (event.target === reviewsOverlay) closeReviews(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && reviewsOverlay.classList.contains("is-open")) closeReviews(); });

  const windowEl = reviewsOverlay.querySelector("#review-window");
  const track = reviewsOverlay.querySelector("#review-track");
  let reviewAnimationStarted = false;
  if (windowEl && track) {
    const originals = [...track.children];
    let offset = 0, dragging = false, startY = 0, startOffset = 0, pausedUntil = 0, last = 0, loopHeight = 0;
    const measure = () => { loopHeight = originals.reduce((height, card) => height + card.getBoundingClientRect().height, 0); return loopHeight; };
    const paint = () => { track.style.transform = "translateY(" + (-offset) + "px)"; };
    const pause = () => { pausedUntil = performance.now() + 2800; };
    const down = y => { dragging = true; startY = y; startOffset = offset; pause(); windowEl.classList.add("dragging"); };
    const move = y => { if (!dragging || !loopHeight) return; offset = (startOffset - (y - startY) + loopHeight) % loopHeight; paint(); };
    const up = () => { dragging = false; windowEl.classList.remove("dragging"); };
    windowEl.addEventListener("pointerdown", e => { if (e.target.closest("a,button")) return; windowEl.setPointerCapture(e.pointerId); down(e.clientY); });
    windowEl.addEventListener("pointermove", e => move(e.clientY));
    windowEl.addEventListener("pointerup", up); windowEl.addEventListener("pointercancel", up);
    windowEl.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!loopHeight) measure(); offset = (offset + (e.key === "ArrowDown" ? 48 : -48) + loopHeight) % loopHeight; paint(); pause(); } });
    const tick = now => { const delta = Math.min(now - last, 50); last = now; if (!dragging && now > pausedUntil && loopHeight) { offset = (offset + delta * 0.025) % loopHeight; paint(); } requestAnimationFrame(tick); };
    const startAutoScroll = () => { if (reviewAnimationStarted) return; reviewAnimationStarted = true; requestAnimationFrame(() => { measure(); originals.forEach(card => track.append(card.cloneNode(true))); measure(); last = performance.now(); requestAnimationFrame(tick); }); };
    reviewsButton.addEventListener("click", startAutoScroll);
  }

  document.querySelector('#contact-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const eventType = String(data.get('event') || 'Ej angivet');
    const eventDate = String(data.get('date') || 'Ej angivet');
    const eventTime = String(data.get('time') || 'Ej angivet');
    const message = String(data.get('message') || '').trim();
    const subject = `Bokningsförfrågan från ${name}`;
    const body = `Namn: ${name}\nE-post: ${email}\nTyp av evenemang: ${eventType}\nDatum: ${eventDate}\nTid: ${eventTime}\n\nMeddelande:\n${message}`;
    document.querySelector('#form-status').textContent = 'Ditt mejlprogram öppnas med förfrågan ifylld. Tryck på Skicka där för att mejlet ska komma fram.';
    window.location.href = `mailto:swepoprecords@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  const headerPlayButton = document.querySelector('#header-player-toggle');
  const siteAudio = document.querySelector('#site-audio');
  const trackSelect = document.querySelector('#track-select');
  const trackTitle = document.querySelector('#track-title');
  const previousTrackButton = document.querySelector('#track-previous');
  const nextTrackButton = document.querySelector('#track-next');
  if (siteAudio && trackSelect) {
    const audioSource = siteAudio.querySelector('source');
    const wavChunks = {
      'assets/audio/kom-helena.wav': [
        'assets/audio/chunks/kom-helena.wav.part01',
        'assets/audio/chunks/kom-helena.wav.part02',
        'assets/audio/chunks/kom-helena.wav.part03',
        'assets/audio/chunks/kom-helena.wav.part04',
        'assets/audio/chunks/kom-helena.wav.part05',
        'assets/audio/chunks/kom-helena.wav.part06',
        'assets/audio/chunks/kom-helena.wav.part07',
        'assets/audio/chunks/kom-helena.wav.part08'
      ],
      'assets/audio/det-kunde-varit-varre.wav': [
        'assets/audio/chunks/det-kunde-varit-varre.wav.part01',
        'assets/audio/chunks/det-kunde-varit-varre.wav.part02',
        'assets/audio/chunks/det-kunde-varit-varre.wav.part03',
        'assets/audio/chunks/det-kunde-varit-varre.wav.part04',
        'assets/audio/chunks/det-kunde-varit-varre.wav.part05',
        'assets/audio/chunks/det-kunde-varit-varre.wav.part06',
        'assets/audio/chunks/det-kunde-varit-varre.wav.part07',
        'assets/audio/chunks/det-kunde-varit-varre.wav.part08'
      ]
    };
    let activeAudioUrl = null;
    let audioLoadVersion = 0;
    trackSelect.addEventListener('change', async () => {
      const loadVersion = ++audioLoadVersion;
      const shouldResume = !siteAudio.paused;
      const trackPath = trackSelect.value;
      siteAudio.pause();
      try {
        let nextSource = trackPath;
        if (wavChunks[trackPath]) {
          const responses = await Promise.all(wavChunks[trackPath].map(path => fetch(path)));
          const failedResponse = responses.find(response => !response.ok);
          if (failedResponse) throw new Error('Kunde inte hämta alla ljuddelar.');
          const parts = await Promise.all(responses.map(response => response.arrayBuffer()));
          if (loadVersion !== audioLoadVersion) return;
          nextSource = URL.createObjectURL(new Blob(parts, { type: 'audio/wav' }));
          audioSource.type = 'audio/wav';
        } else {
          audioSource.type = 'audio/mp4';
        }
        if (loadVersion !== audioLoadVersion) {
          if (nextSource.startsWith('blob:')) URL.revokeObjectURL(nextSource);
          return;
        }
        if (activeAudioUrl) URL.revokeObjectURL(activeAudioUrl);
        activeAudioUrl = nextSource.startsWith('blob:') ? nextSource : null;
        audioSource.src = nextSource;
        if (trackTitle) trackTitle.textContent = trackSelect.selectedOptions[0].textContent;
        siteAudio.load();
        if (shouldResume) siteAudio.play().catch(() => {});
      } catch (error) {
        if (loadVersion === audioLoadVersion) console.error('Kunde inte ladda vald låt:', error);
      }
    });
    const moveTrack = direction => {
      trackSelect.selectedIndex = (trackSelect.selectedIndex + direction + trackSelect.options.length) % trackSelect.options.length;
      trackSelect.dispatchEvent(new Event('change', { bubbles: true }));
    };
    previousTrackButton?.addEventListener('click', () => moveTrack(-1));
    nextTrackButton?.addEventListener('click', () => moveTrack(1));
  }
  if (headerPlayButton && siteAudio) {
    const reflectPlayback = () => {
      const playing = !siteAudio.paused;
      headerPlayButton.classList.toggle('is-playing', playing);
      headerPlayButton.setAttribute('aria-pressed', String(playing));
      headerPlayButton.setAttribute('aria-label', playing ? 'Pausa musiken' : 'Spela musik');
      headerPlayButton.setAttribute('title', playing ? 'Pausa musiken' : 'Spela musik');
    };
    headerPlayButton.addEventListener('click', () => {
      if (siteAudio.paused) siteAudio.play().catch(() => {});
      else siteAudio.pause();
    });
    siteAudio.addEventListener('play', reflectPlayback);
    siteAudio.addEventListener('pause', reflectPlayback);
    siteAudio.addEventListener('ended', reflectPlayback);
  }

  // LIVE_VIDEO_DIALOG_HANDLER
  const liveDialog = document.getElementById('live-video-dialog');
  const liveVideo = document.getElementById('live-video-player');
  const liveSource = document.getElementById('live-video-source');
  const liveDialogClose = document.querySelector('.live-video-dialog-close');
  if (liveDialog && liveVideo && liveSource) {
    document.querySelectorAll('.live-video-card[data-video-src]').forEach((card) => {
      card.addEventListener('click', () => {
        const image = card.querySelector('img');
        liveVideo.poster = image ? image.currentSrc || image.src : '';
        liveSource.src = card.dataset.videoSrc;
        liveVideo.load();
        liveDialog.showModal();
        liveVideo.play().catch(() => {});
      });
    });
    liveDialogClose?.addEventListener('click', () => liveDialog.close());
    liveDialog.addEventListener('click', (event) => {
      if (event.target === liveDialog) liveDialog.close();
    });
    liveDialog.addEventListener('close', () => {
      liveVideo.pause();
      liveSource.removeAttribute('src');
      liveVideo.removeAttribute('poster');
      liveVideo.load();
    });
  }
})();
