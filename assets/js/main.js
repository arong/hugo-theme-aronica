function setThemeBasedOnSystemPreference() {
    const darkModeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const lightModeMediaQuery = window.matchMedia('(prefers-color-scheme: light)');

    function applyTheme() {
        let storedTheme = localStorage.getItem('theme');
        if (storedTheme) {
            document.documentElement.setAttribute('data-theme', storedTheme);
        } else {
            if (darkModeMediaQuery.matches) {
                document.documentElement.setAttribute('data-theme', 'dark');
            } else { // light as default
                document.documentElement.setAttribute('data-theme', 'light');
            }
        }
        updateIcons();
    }

    // 初始应用主题
    applyTheme();

    // 监听系统主题变化
    darkModeMediaQuery.addEventListener('change', applyTheme);
    lightModeMediaQuery.addEventListener('change', applyTheme);
}


function updateIcons() {
    const sunIcon = document.getElementById('sun-icon');
    const sunIconMobile = document.getElementById('sun-icon-mobile');
    const moonIcon = document.getElementById('moon-icon');
    const moonIconMobile = document.getElementById('moon-icon-mobile');

    const currentTheme = document.documentElement.getAttribute('data-theme');

    if (currentTheme === 'dark') {
        if (sunIcon) sunIcon.classList.remove('hidden');
        if (sunIconMobile) sunIconMobile.classList.remove('hidden');
        if (moonIcon) moonIcon.classList.add('hidden');
        if (moonIconMobile) moonIconMobile.classList.add('hidden');
    } else {
        if (sunIcon) sunIcon.classList.add('hidden');
        if (sunIconMobile) sunIconMobile.classList.add('hidden');
        if (moonIcon) moonIcon.classList.remove('hidden');
        if (moonIconMobile) moonIconMobile.classList.remove('hidden');
    }
}

window.changeTheme = function () {
    const current = document.documentElement.getAttribute('data-theme');
    const newTheme = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateIcons();
}

function initMobileNavMenu() {
    const menu = document.getElementById('mobile-nav-menu');
    if (!menu) return;

    const closeMenu = () => menu.removeAttribute('open');

    menu.querySelectorAll('[data-mobile-nav-close]').forEach((btn) => {
        btn.addEventListener('click', (event) => {
            event.preventDefault();
            closeMenu();
        });
    });

    menu.querySelectorAll('.dropdown-content a').forEach((link) => {
        link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menu.open) {
            closeMenu();
        }
    });

    document.addEventListener('click', (event) => {
        if (!menu.open) return;
        if (!menu.contains(event.target)) {
            closeMenu();
        }
    });
}

function initReadingProgress() {
    const bar = document.getElementById('reading-progress');
    const article = document.querySelector('article.prose, main article, article');
    if (!bar || !article) return;

    const update = () => {
        const rect = article.getBoundingClientRect();
        const articleTop = window.scrollY + rect.top;
        const articleHeight = article.offsetHeight;
        const viewport = window.innerHeight;
        const readable = Math.max(articleHeight - viewport, 1);
        const progress = Math.min(Math.max((window.scrollY - articleTop) / readable, 0), 1);
        const percent = Math.round(progress * 100);

        bar.style.transform = `scaleX(${progress})`;
        bar.setAttribute('aria-valuenow', String(percent));
        bar.setAttribute('aria-hidden', progress <= 0 || progress >= 1 ? 'true' : 'false');
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
}

function initHeadingAnchors() {
    const buttons = document.querySelectorAll('[data-heading-anchor]');
    if (!buttons.length) return;

    const copiedLabel = document.documentElement.lang?.startsWith('zh')
        ? '链接已复制'
        : 'Link copied';

    buttons.forEach((button) => {
        button.addEventListener('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();

            const anchor = button.getAttribute('data-heading-anchor');
            if (!anchor) return;

            const url = `${window.location.origin}${window.location.pathname}#${anchor}`;
            try {
                if (navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(url);
                } else {
                    const input = document.createElement('input');
                    input.value = url;
                    document.body.appendChild(input);
                    input.select();
                    document.execCommand('copy');
                    input.remove();
                }

                history.replaceState(null, '', `#${anchor}`);
                button.classList.add('is-copied');
                const previous = button.getAttribute('aria-label');
                button.setAttribute('aria-label', copiedLabel);
                button.textContent = '✓';
                window.setTimeout(() => {
                    button.classList.remove('is-copied');
                    button.textContent = '#';
                    if (previous) button.setAttribute('aria-label', previous);
                }, 1500);
            } catch (error) {
                console.error('Failed to copy heading link:', error);
            }
        });
    });
}

function initZenMode() {
    const toggle = document.getElementById('zen-mode-toggle');
    if (!toggle) return;

    const storageKey = 'aronica-zen-mode';
    const enterLabel = toggle.getAttribute('aria-label') || 'Focus mode';
    const exitLabel = document.documentElement.lang?.startsWith('zh')
        ? '退出专注'
        : 'Exit focus';

    const apply = (enabled) => {
        document.body.classList.toggle('zen-mode', enabled);
        toggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        toggle.setAttribute('aria-label', enabled ? exitLabel : enterLabel);
        toggle.setAttribute('title', `${enabled ? exitLabel : enterLabel} (R)`);
        try {
            sessionStorage.setItem(storageKey, enabled ? '1' : '0');
        } catch (_) {
            /* ignore */
        }

        // Close mobile drawer when entering zen mode
        if (enabled) {
            const drawer = document.getElementById('drawer');
            if (drawer) drawer.checked = false;
        }
    };

    apply(sessionStorage.getItem(storageKey) === '1');

    toggle.addEventListener('click', () => {
        apply(!document.body.classList.contains('zen-mode'));
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'r' && event.key !== 'R') return;
        const tag = event.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || event.target?.isContentEditable) return;
        event.preventDefault();
        apply(!document.body.classList.contains('zen-mode'));
    });
}

function initImageLightbox() {
    const dialog = document.getElementById('image-lightbox');
    const dialogImg = document.getElementById('image-lightbox-img');
    if (!dialog || !dialogImg) return;

    document.querySelectorAll('img[data-lightbox]').forEach((img) => {
        img.addEventListener('click', () => {
            dialogImg.src = img.currentSrc || img.src;
            dialogImg.alt = img.alt || '';
            if (typeof dialog.showModal === 'function') {
                dialog.showModal();
            }
        });
    });

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
}

// 在DOM加载完成后执行
document.addEventListener('DOMContentLoaded', () => {
    setThemeBasedOnSystemPreference();
    initMobileNavMenu();
    initReadingProgress();
    initHeadingAnchors();
    initZenMode();
    initImageLightbox();
});
