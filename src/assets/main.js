// Keep demonstration links interactive without navigating to a fake destination.
document.addEventListener('click', (event) => {
  if (event.target.closest('a[data-placeholder-link]')) {
    event.preventDefault();
  }
});

// Progressive enhancement: without this setup, the ordinary header stays visible.
const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('#mobile-menu');

if (menuToggle && mobileMenu) {
  const menuClose = mobileMenu.querySelector('.menu-close');
  const desktop = window.matchMedia('(min-width: 1100px)');
  const background = [...document.body.children].filter((element) => element !== mobileMenu);
  const previousInert = new Map();

  function closeMenu() {
    if (mobileMenu.hidden) return;
    mobileMenu.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('menu-open');
    previousInert.forEach((inert, element) => { element.inert = inert; });
    previousInert.clear();
    // The burger is hidden on desktop, so return focus to the regular navigation.
    const target = desktop.matches ? document.querySelector('header nav a') : menuToggle;
    target?.focus({ preventScroll: true });
  }

  function openMenu() {
    if (desktop.matches || !mobileMenu.hidden) return;
    mobileMenu.hidden = false;
    mobileMenu.scrollTop = 0;
    menuToggle.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('menu-open');
    background.forEach((element) => {
      previousInert.set(element, element.inert);
      element.inert = true;
    });
    menuClose.focus({ preventScroll: true });
  }

  menuToggle.addEventListener('click', openMenu);
  menuClose.addEventListener('click', closeMenu);
  mobileMenu.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (mobileMenu.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
    } else if (event.key === 'Tab') {
      const focusable = [...mobileMenu.querySelectorAll('button, a[href], [tabindex="0"]')]
        .filter((element) => !element.disabled && element.getClientRects().length);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !mobileMenu.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !mobileMenu.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  desktop.addEventListener('change', () => {
    if (desktop.matches) closeMenu();
  });
  menuToggle.hidden = false;
  document.documentElement.classList.add('menu-ready');
}

// Both audiences are rendered statically; only replace the audience control elements.
document.querySelectorAll('[data-project-audiences]').forEach((browser) => {
  const control = browser.querySelector('.project-audience-switch');
  const segments = [...control.querySelectorAll('.project-audience-segment[data-audience]')]
    .map((element) => ({ element, url: element.dataset.url }));
  const views = [...browser.querySelectorAll('[data-audience-view]')];

  // Keep route URLs independently of whether a segment is currently a link or a span.
  const routePath = (url) => new URL(url, location.href).pathname.replace(/\/?$/, '/');

  function update(url = location.href) {
    const path = routePath(url);
    const current = segments.find((segment) => routePath(segment.url) === path);
    if (!current) return;

    segments.forEach((segment) => {
      const active = segment === current;
      const tag = active ? 'SPAN' : 'A';
      if (segment.element.tagName !== tag) {
        const replacement = document.createElement(tag.toLowerCase());
        [...segment.element.attributes].forEach(({ name, value }) => {
          if (name !== 'href' && name !== 'aria-current') replacement.setAttribute(name, value);
        });
        replacement.textContent = segment.element.textContent;
        segment.element.replaceWith(replacement);
        segment.element = replacement;
      }
      if (active) {
        segment.element.removeAttribute('href');
        segment.element.setAttribute('aria-current', 'page');
      } else {
        segment.element.setAttribute('href', segment.url);
        segment.element.removeAttribute('aria-current');
      }
    });
    const { dataset } = current.element;
    views.forEach((view) => {
      view.hidden = view.dataset.audienceView !== dataset.audience;
    });
    document.title = dataset.title;
    document.querySelector('link[rel="canonical"]').href = dataset.canonical;
    document.querySelector('meta[property="og:url"]').content = dataset.canonical;
    ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']
      .forEach((selector) => { document.querySelector(selector).content = dataset.description; });
    ['meta[property="og:title"]', 'meta[name="twitter:title"]']
      .forEach((selector) => { document.querySelector(selector).content = dataset.title; });
  }

  control.addEventListener('click', (event) => {
    const link = event.target.closest('a.project-audience-segment[data-audience]');
    if (!link || !control.contains(link)) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.href !== link.href) history.pushState(null, '', link.href);
    update();
  });
  window.addEventListener('popstate', () => { update(); });
});

document.querySelectorAll('[data-project-browser]').forEach((browser) => {
  const filters = browser.querySelector('.project-filters');
  const buttons = [...browser.querySelectorAll('[data-industry-filter]')];
  const cards = [...browser.querySelectorAll('[data-industry]')];
  const status = browser.querySelector('[data-filter-status]');
  let selected = '';

  function update() {
    let visible = 0;
    cards.forEach((card) => {
      card.hidden = selected !== '' && selected !== card.dataset.industry;
      if (!card.hidden) visible += 1;
    });
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(selected === button.dataset.industryFilter));
    });
    status.textContent = `Показано проектов: ${visible} из ${cards.length}`;
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      selected = button.dataset.industryFilter;
      update();
    });
  });
  update();
  filters.hidden = false;
});

// Reveal lit metal locally, keeping the two versions perfectly registered.
document.querySelectorAll('.diagram-variant:not([data-linked-reveal])').forEach((diagram) => {
  let frame = 0;
  let point = null;

  function paint() {
    frame = 0;
    if (!point) return;
    const bounds = diagram.getBoundingClientRect();
    diagram.style.setProperty('--diagram-x', `${point.x - bounds.left}px`);
    diagram.style.setProperty('--diagram-y', `${point.y - bounds.top}px`);
    diagram.style.setProperty('--diagram-radius', `${Math.min(820, Math.max(420, bounds.width * 1.15))}px`);
    diagram.classList.add('is-revealing');
  }

  function move(event) {
    if (event.pointerType === 'touch') return;
    point = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function clear() {
    point = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    diagram.classList.remove('is-revealing');
  }

  diagram.addEventListener('pointerenter', move);
  diagram.addEventListener('pointermove', move);
  diagram.addEventListener('pointerleave', clear);
  diagram.addEventListener('pointercancel', clear);
  diagram.addEventListener('focus', () => {
    if (!diagram.matches(':focus-visible')) return;
    const bounds = diagram.getBoundingClientRect();
    point = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    paint();
  });
  diagram.addEventListener('blur', clear);
});

// Case-study thumbnail strips: never slice an overflowing thumbnail; show an outline +N button to the right.
document.querySelectorAll('ids-gallery.case-study-gallery').forEach((gallery) => {
  const figures = [...gallery.querySelectorAll('figure')];
  if (figures.length < 2) return;
  const desktop = window.matchMedia('(min-width: 1100px)');

  const moreButton = document.createElement('button');
  moreButton.type = 'button';
  moreButton.className = 'case-study-gallery-more';
  moreButton.hidden = true;
  let firstHiddenIndex = 0;
  moreButton.addEventListener('click', () => {
    gallery.lightbox?.loadAndOpen(firstHiddenIndex);
  });
  gallery.appendChild(moreButton);

  function layout() {
    figures.forEach((fig) => fig.classList.remove('is-overflow-hidden'));
    moreButton.hidden = true;
    if (!desktop.matches) return;
    const available = gallery.clientWidth;
    if (!available) return;
    const gap = parseFloat(getComputedStyle(gallery).columnGap) || 0;
    const height = gallery.clientHeight;
    const widths = figures.map((fig) => {
      const img = fig.querySelector('img');
      const natW = img?.naturalWidth || Number(img?.getAttribute('width')) || 0;
      const natH = img?.naturalHeight || Number(img?.getAttribute('height')) || 0;
      return natW && natH && height ? (height * natW) / natH : fig.getBoundingClientRect().width;
    });

    const totalWidth = widths.reduce((sum, w, i) => sum + w + (i > 0 ? gap : 0), 0);
    if (totalWidth <= available + 1) return;

    // Reserve space for the square outline +N button on the right.
    const reserve = height + gap;
    let used = 0;
    let lastVisible = -1;
    for (let i = 0; i < widths.length; i += 1) {
      const next = used + (i > 0 ? gap : 0) + widths[i];
      if (next + reserve <= available + 1 || i === 0) {
        used = next;
        lastVisible = i;
      } else {
        break;
      }
    }

    const hiddenCount = figures.length - 1 - lastVisible;
    if (hiddenCount > 0) {
      for (let i = lastVisible + 1; i < figures.length; i += 1) {
        figures[i].classList.add('is-overflow-hidden');
      }
      firstHiddenIndex = lastVisible + 1;
      moreButton.textContent = `+${hiddenCount}`;
      moreButton.setAttribute('aria-label', `Ещё ${hiddenCount} фото`);
      moreButton.hidden = false;
    }
  }

  new ResizeObserver(layout).observe(gallery);
  desktop.addEventListener('change', layout);
  figures.forEach((fig) => {
    const img = fig.querySelector('img');
    if (img && !img.complete) img.addEventListener('load', layout, { once: true });
  });
  layout();
});

function registerPswpDownloadButton(pswp) {
  pswp.ui.registerElement({
    name: 'download-button',
    order: 8,
    isButton: true,
    tagName: 'a',
    html: {
      isCustomSVG: true,
      inner: '<path d="M20.5 14.3 17.1 18V10h-2.2v7.9l-3.4-3.6L10 16l6 6.1 6-6.1ZM23 23H9v2h14Z" id="pswp__icn-download"/>',
      outlineID: 'pswp__icn-download',
    },
    onInit: (el, instance) => {
      el.setAttribute('download', '');
      el.setAttribute('rel', 'noopener');
      el.setAttribute('title', 'Скачать');
      el.setAttribute('aria-label', 'Скачать');

      const syncHref = () => {
        const src = instance.currSlide?.data?.src;
        if (src) el.href = src;
      };
      instance.on('change', syncHref);
      syncHref();
    },
  });
}

function registerPswpThumbStrip(pswp, items) {
  pswp.element?.classList.add('pswp--has-thumbs');

  pswp.ui.registerElement({
    name: 'thumbs',
    order: 9,
    isButton: false,
    appendTo: 'root',
    onInit: (el, instance) => {
      el.className = 'pswp__thumbs';
      el.setAttribute('role', 'tablist');
      el.setAttribute('aria-label', 'Все фотографии');
      const track = document.createElement('div');
      track.className = 'pswp__thumbs-track';
      // Prevent PhotoSwipe swipe/drag gestures from swallowing thumbnail clicks and scroll.
      track.addEventListener('pointerdown', (event) => event.stopPropagation());
      track.addEventListener('mousedown', (event) => event.stopPropagation());
      el.appendChild(track);

      let ready = false;
      let pending = null;
      instance.on('openingAnimationEnd', () => {
        ready = true;
        if (pending !== null) {
          const target = pending;
          pending = null;
          instance.goTo(target);
        }
      });

      const buttons = items.map((item, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'pswp__thumb';
        button.setAttribute('aria-label', `Фото ${index + 1} из ${items.length}`);
        const thumb = document.createElement('img');
        thumb.src = item.src;
        thumb.alt = item.alt || '';
        thumb.decoding = 'async';
        button.appendChild(thumb);
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          if (ready) instance.goTo(index);
          else pending = index;
        });
        track.appendChild(button);
        return button;
      });

      const sync = () => {
        const current = instance.currIndex;
        buttons.forEach((button, index) => {
          const active = index === current;
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-current', active ? 'true' : 'false');
          if (active) button.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        });
      };

      instance.on('change', sync);
      sync();
    },
  });
}

// Add a native top-bar download button to every PhotoSwipe gallery, and a thumbnail strip when there are multiple images.
document.querySelectorAll('ids-gallery').forEach((gallery) => {
  const lightbox = gallery.lightbox;
  if (!lightbox) return;
  const links = [...gallery.querySelectorAll('a')];
  const hasMultiple = links.length >= 2;

  if (hasMultiple) {
    const hasCaptions = Boolean(gallery.querySelector('figcaption'));
    lightbox.options.paddingFn = (viewportSize) => ({
      top: 24,
      bottom: hasCaptions ? 124 : 96,
      left: viewportSize.x < 768 ? 12 : 100,
      right: viewportSize.x < 768 ? 12 : 100,
    });
  }

  lightbox.on('uiRegister', () => {
    const pswp = lightbox.pswp;
    registerPswpDownloadButton(pswp);

    if (!hasMultiple) return;
    const thumbItems = links.map((link) => {
      const img = link.querySelector('img');
      return {
        src: img?.currentSrc || img?.getAttribute('src') || link.href,
        alt: img?.alt || '',
      };
    });
    registerPswpThumbStrip(pswp, thumbItems);
  });
});

// Open equipment declarations right in PhotoSwipe on /projects/ without leaving the page.
const projectDocsContainer = document.querySelector('[data-project-documents]');
if (projectDocsContainer && typeof PhotoSwipe !== 'undefined') {
  const docFigures = [...projectDocsContainer.querySelectorAll('figure[data-document-slug]')];

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-project-doc]');
    if (!link) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const clickedSlug = link.dataset.projectDoc;
    const docTu = link.dataset.docTu;
    const matching = docFigures.filter((fig) => (docTu ? fig.dataset.docTu === docTu : fig.dataset.documentSlug === clickedSlug));
    if (!matching.length) return;

    event.preventDefault();
    const startIndex = Math.max(0, matching.findIndex((fig) => fig.dataset.documentSlug === clickedSlug));
    const slides = matching.map((fig) => {
      const a = fig.querySelector('a');
      return {
        src: a.href,
        width: Number(a.dataset.pswpWidth) || 1600,
        height: Number(a.dataset.pswpHeight) || 2262,
        alt: a.dataset.alt || '',
        captionEl: fig.querySelector('figcaption'),
      };
    });
    const hasMultiple = slides.length >= 2;

    const pswp = new PhotoSwipe({
      dataSource: slides,
      index: startIndex,
      paddingFn: (viewportSize) => ({
        top: 64,
        bottom: hasMultiple ? 176 : 116,
        left: viewportSize.x < 768 ? 12 : 100,
        right: viewportSize.x < 768 ? 12 : 100,
      }),
      initialZoomLevel: (z) => {
        const fit = Math.min(z.panAreaSize.x / z.elementSize.x, z.panAreaSize.y / z.elementSize.y);
        return Math.min(fit, 3.2);
      },
      secondaryZoomLevel: (z) => Math.max(z.initial * 1.5, 1.5),
      maxZoomLevel: (z) => Math.max(z.initial * 2.5, 4),
    });

    pswp.on('uiRegister', () => {
      registerPswpDownloadButton(pswp);

      pswp.ui.registerElement({
        name: 'caption',
        appendTo: 'root',
        onInit: (el, instance) => {
          const syncCaption = () => {
            const caption = instance.currSlide?.data?.captionEl?.cloneNode(true);
            el.innerHTML = '';
            if (caption) el.appendChild(caption);
          };
          instance.on('change', syncCaption);
          syncCaption();
        },
      });

      if (hasMultiple) {
        registerPswpThumbStrip(pswp, slides);
      }
    });

    pswp.on('destroy', () => {
      link.focus({ preventScroll: true });
    });

    pswp.init();
  });
}

// Open a specific declaration in PhotoSwipe when arriving at /about/#document-<slug>.
document.querySelectorAll('ids-gallery[data-documents-gallery]').forEach((gallery) => {
  const lightbox = gallery.lightbox;
  if (!lightbox) return;

  // Reserve extra bottom space for the 2-line caption and thumbnail strip.
  lightbox.options.paddingFn = (viewportSize) => ({
    top: 64,
    bottom: 176,
    left: viewportSize.x < 768 ? 12 : 100,
    right: viewportSize.x < 768 ? 12 : 100,
  });

  // Open document scans scaled to fit the viewer, even for compact preview scans.
  lightbox.options.initialZoomLevel = (z) => {
    const fit = Math.min(z.panAreaSize.x / z.elementSize.x, z.panAreaSize.y / z.elementSize.y);
    return Math.min(fit, 3.2);
  };
  lightbox.options.secondaryZoomLevel = (z) => Math.max(z.initial * 1.5, 1.5);
  lightbox.options.maxZoomLevel = (z) => Math.max(z.initial * 2.5, 4);

  const cards = [...gallery.querySelectorAll('[data-document-slug]')];
  const findIndexFromHash = () => {
    const match = location.hash.match(/^#document-([a-z0-9-]+)$/i);
    if (!match) return -1;
    return cards.findIndex((card) => card.dataset.documentSlug === match[1]);
  };

  let openedFromHash = false;
  const openFromHash = () => {
    const index = findIndexFromHash();
    if (index === -1) return;
    openedFromHash = true;
    lightbox.loadAndOpen(index);
  };

  lightbox.on('close', () => {
    if (openedFromHash && /^#document-/i.test(location.hash)) {
      openedFromHash = false;
      history.replaceState(null, '', `${location.pathname}${location.search}#company-documents-title`);
    }
  });

  window.addEventListener('hashchange', openFromHash);
  requestAnimationFrame(openFromHash);
});

// Corner hover control for comparing subtle background tones (white by default).
const bgPicker = document.querySelector('[data-bg-picker]');
if (bgPicker) {
  const storageKey = 'stroygaz-bg-tone';
  const buttons = [...bgPicker.querySelectorAll('[data-bg-tone]')];
  const validTones = new Set(buttons.map((b) => b.dataset.bgTone));

  const applyTone = (tone, persist) => {
    const next = validTones.has(tone) ? tone : 'white';
    if (next === 'white') {
      delete document.documentElement.dataset.bgTone;
    } else {
      document.documentElement.dataset.bgTone = next;
    }
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.bgTone === next ? 'true' : 'false');
    });
    if (persist) {
      try {
        if (next === 'white') localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, next);
      } catch (e) {}
    }
  };

  applyTone(document.documentElement.dataset.bgTone || 'white', false);
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => applyTone(btn.dataset.bgTone, true));
  });

  const artStorageKey = 'stroygaz-art-tone';
  const artButtons = [...bgPicker.querySelectorAll('[data-art-tone]')];
  const applyArt = (mode, persist) => {
    const next = mode === 'color' ? 'color' : 'mono';
    if (next === 'mono') {
      delete document.documentElement.dataset.artTone;
    } else {
      document.documentElement.dataset.artTone = 'color';
    }
    artButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.artTone === next ? 'true' : 'false');
    });
    if (persist) {
      try {
        if (next === 'mono') localStorage.removeItem(artStorageKey);
        else localStorage.setItem(artStorageKey, next);
      } catch (e) {}
    }
  };

  applyArt(document.documentElement.dataset.artTone || 'mono', false);
  artButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyArt(btn.dataset.artTone, true));
  });

  const contrastStorageKey = 'stroygaz-contrast';
  const contrastBtn = bgPicker.querySelector('[data-contrast-toggle]');
  if (contrastBtn) {
    const applyContrast = (high, persist) => {
      if (high) {
        document.documentElement.dataset.contrast = 'high';
      } else {
        delete document.documentElement.dataset.contrast;
      }
      contrastBtn.setAttribute('aria-pressed', high ? 'true' : 'false');
      if (persist) {
        try {
          if (high) localStorage.setItem(contrastStorageKey, 'high');
          else localStorage.removeItem(contrastStorageKey);
        } catch (e) {}
      }
    };

    applyContrast(document.documentElement.dataset.contrast === 'high', false);
    contrastBtn.addEventListener('click', () => {
      applyContrast(document.documentElement.dataset.contrast !== 'high', true);
    });
  }
}
