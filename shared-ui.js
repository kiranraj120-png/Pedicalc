/**
 * Shared dark mode and font-size controls across PediCalc pages.
 */

const FONT_SIZE_STEPS_PX = [12, 13, 14, 15, 16];
let currentFontSizeIndex = 2; // Default index for 14px

/**
 * Adjusts body font size step by -1 or +1 and persists preference.
 */
function adjustFontSize(direction) {
  const newIndex = currentFontSizeIndex + direction;
  if (newIndex >= 0 && newIndex < FONT_SIZE_STEPS_PX.length) {
    currentFontSizeIndex = newIndex;
    applyFontSize();
  }
}

/**
 * Applies the active font size step to document.body and updates the indicator.
 */
function applyFontSize() {
  const newSize = FONT_SIZE_STEPS_PX[currentFontSizeIndex];
  document.body.style.fontSize = `${newSize}px`;

  const defaultSize = FONT_SIZE_STEPS_PX[2];
  const percentage = Math.round((newSize / defaultSize) * 100);
  const indicator = document.getElementById('font-size-indicator');
  if (indicator) {
    indicator.textContent = `${percentage}%`;
  }

  localStorage.setItem('fontSizeIndex', currentFontSizeIndex);
}

/**
 * Restores saved font size preference from localStorage.
 */
function initFontSize() {
  const savedFontSizeIndex = localStorage.getItem('fontSizeIndex');
  if (savedFontSizeIndex !== null) {
    currentFontSizeIndex = parseInt(savedFontSizeIndex, 10);
    if (
      isNaN(currentFontSizeIndex) ||
      currentFontSizeIndex < 0 ||
      currentFontSizeIndex >= FONT_SIZE_STEPS_PX.length
    ) {
      currentFontSizeIndex = 2;
    }
  }
  applyFontSize();
}

/**
 * Applies dark mode class to both html and body and syncs browser theme-color meta.
 */
function applyDarkModeState(isDark) {
  document.documentElement.classList.toggle('dark-mode', isDark);
  if (document.body) {
    document.body.classList.toggle('dark-mode', isDark);
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', isDark ? '#0c0a09' : '#059669');
  }
  updateDarkModeButton();
}

/**
 * Toggles dark mode on document and persists preference.
 */
function toggleDarkMode() {
  const isDark = !(
    (document.body && document.body.classList.contains('dark-mode')) ||
    document.documentElement.classList.contains('dark-mode')
  );
  localStorage.setItem('darkMode', isDark);
  applyDarkModeState(isDark);
}

/**
 * Updates the dark mode toggle button icon and label if present on the page.
 */
function updateDarkModeButton() {
  const isDark =
    (document.body && document.body.classList.contains('dark-mode')) ||
    document.documentElement.classList.contains('dark-mode');
  const btn =
    document.getElementById('dark-mode-btn') ||
    document.querySelector('.dark-mode-toggle');
  if (!btn) return;

  const icon = btn.querySelector('i');
  const text = btn.querySelector('span');
  if (icon) {
    icon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
  }
  if (text) {
    text.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  }
}

/**
 * Initializes dark mode from localStorage (or OS preference) and watches OS changes.
 */
function initDarkMode() {
  const savedDarkMode = localStorage.getItem('darkMode');
  const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let isDark = savedDarkMode === 'true';

  if (savedDarkMode === null && mediaQuery) {
    isDark = mediaQuery.matches;
  }

  applyDarkModeState(isDark);

  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('theme-preload');
    });
  } else {
    document.documentElement.classList.remove('theme-preload');
  }

  if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', (e) => {
      if (localStorage.getItem('darkMode') === null) {
        applyDarkModeState(e.matches);
      }
    });
  }
}

/**
 * Registers the PediCalc service worker for offline PWA support.
 */
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => {
          reg.update();
        })
        .catch(err => console.log('SW Fail:', err));
    });
  }
}
