/* -------------------------------------------------------------
 * SHOWROOM MANAGER
 * Controls theme-switching, navigation routing, code tabs, 
 * clipboard copying, and custom syntax highlighting.
 * ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNavigation();
  initCodeDrawers();
  initComponentFilters();
  highlightAllCode();
});

/* -------------------------------------------------------------
 * 1. THEME MANAGEMENT (Light / Dark Theme Toggler)
 * ------------------------------------------------------------- */
function initTheme() {
  const themeToggle = document.getElementById('theme-toggle');
  if (!themeToggle) return;

  // Icons SVG markup
  const sunIcon = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2.25m0 13.5V21M9.75 12h4.5m-.75 6H12m0-12H9.75m4.5 0H12m-6.75 6h13.5M3 12h2.25m13.5 0H21M5.757 6.543l1.59 1.59m9.314 9.314l1.59 1.59M5.757 17.457l1.59-1.59m9.314-9.314l1.59-1.59" /></svg>`;
  const moonIcon = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" /></svg>`;

  // 1. Check local storage or system preference
  const savedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  const isDark = savedTheme === 'dark' || (!savedTheme && prefersDark);

  // 2. Set initial class
  if (isDark) {
    document.body.classList.add('dark-theme');
    themeToggle.innerHTML = sunIcon;
  } else {
    document.body.classList.remove('dark-theme');
    themeToggle.innerHTML = moonIcon;
  }

  // 3. Click handler
  themeToggle.addEventListener('click', () => {
    const isNowDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem('theme', isNowDark ? 'dark' : 'light');
    themeToggle.innerHTML = isNowDark ? sunIcon : moonIcon;
    
    // Trigger success toast to verify notifications
    if (window.Toast) {
      window.Toast.info(`Switched to ${isNowDark ? 'dark' : 'light'} theme`, 2000);
    }
  });
}

/* -------------------------------------------------------------
 * 2. ROUTING & NAVIGATION
 * ------------------------------------------------------------- */
function initNavigation() {
  const links = document.querySelectorAll('.sidebar-nav-link');
  const sections = document.querySelectorAll('.showroom-section');

  function navigateTo(targetId) {
    let target = targetId;
    if (!target) return;
    
    // Remove leading hash if present
    target = target.replace('#', '');

    // 1. Update active sidebar links
    links.forEach(link => {
      if (link.getAttribute('href') === `#${target}`) {
        link.classList.add('is-active');
      } else {
        link.classList.remove('is-active');
      }
    });

    // 2. Show active content section
    sections.forEach(sec => {
      if (sec.id === target) {
        sec.classList.add('is-active');
      } else {
        sec.classList.remove('is-active');
      }
    });

    // 3. Scroll to top of panel
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // 4. Re-calculate sliders on tab layouts inside the new section
    setTimeout(() => {
      if (typeof window.setupTabSliders === 'function') {
        window.setupTabSliders();
      }
    }, 50);
  }

  // Bind click listeners
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href');
      history.pushState(null, '', href);
      navigateTo(href);
    });
  });

  // Handle browser back/forward buttons
  window.addEventListener('popstate', () => {
    navigateTo(window.location.hash || '#overview');
  });

  // Navigate to initial hash or overview default
  navigateTo(window.location.hash || '#overview');
}

/* -------------------------------------------------------------
 * 3. CODE DRAWER CONTROLLER & CLIPBOARD COPIER
 * ------------------------------------------------------------- */
function initCodeDrawers() {
  const drawers = document.querySelectorAll('.component-code-drawer');

  drawers.forEach(drawer => {
    const tabBtns = drawer.querySelectorAll('.code-tab-btn');
    const panels = drawer.querySelectorAll('.code-panel');
    const copyBtn = drawer.querySelector('.code-copy-btn');

    // Tab switcher
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.lang;
        
        tabBtns.forEach(b => b.classList.remove('is-active'));
        panels.forEach(p => p.classList.remove('is-active'));

        btn.classList.add('is-active');
        drawer.querySelector(`.code-panel[data-lang="${lang}"]`).classList.add('is-active');
      });
    });

    // Copy to clipboard
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const activePanel = drawer.querySelector('.code-panel.is-active code');
        if (!activePanel) return;

        // Retrieve raw text (replacing HTML encoded brackets)
        const codeText = activePanel.textContent;

        navigator.clipboard.writeText(codeText).then(() => {
          // Success Feedback
          const originalText = copyBtn.innerHTML;
          copyBtn.innerHTML = `
            <svg style="width:0.875rem;height:0.875rem;color:#10b981" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            Copied!
          `;
          
          if (window.Toast) {
            window.Toast.success('Code copied to clipboard!', 2000);
          }

          setTimeout(() => {
            copyBtn.innerHTML = originalText;
          }, 2000);
        }).catch(err => {
          if (window.Toast) {
            window.Toast.error('Failed to copy code: ' + err, 2000);
          }
        });
      });
    }
  });
}

/* -------------------------------------------------------------
 * 4. SIDEBAR FILTER FILTERING
 * ------------------------------------------------------------- */
function initComponentFilters() {
  const searchInput = document.getElementById('component-search');
  if (!searchInput) return;

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    const navItems = document.querySelectorAll('.sidebar-nav-list li');

    navItems.forEach(item => {
      const link = item.querySelector('.sidebar-nav-link');
      if (!link) return;

      const linkText = link.textContent.toLowerCase();
      // Skip sections like "Overview" or "Tokens" from filtering, focus on components
      const href = link.getAttribute('href');
      const isIntro = href === '#overview' || href === '#tokens';

      if (isIntro || linkText.includes(query)) {
        item.style.display = 'block';
      } else {
        item.style.display = 'none';
      }
    });

    // Handle clearing the search
    const clearBtn = document.querySelector('.search-container .clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        navItems.forEach(item => item.style.display = 'block');
      });
    }
  });
}

/* -------------------------------------------------------------
 * 5. CUSTOM LIGHTWEIGHT SYNTAX HIGHLIGHTER
 * ------------------------------------------------------------- */
function highlightAllCode() {
  const codeBlocks = document.querySelectorAll('.code-panel code');
  
  codeBlocks.forEach(block => {
    const parent = block.closest('.code-panel');
    const lang = parent.dataset.lang;
    let code = block.textContent;

    if (lang === 'html') {
      block.innerHTML = highlightHTML(code);
    } else if (lang === 'css') {
      block.innerHTML = highlightCSS(code);
    } else if (lang === 'javascript') {
      block.innerHTML = highlightJS(code);
    }
  });
}

// Regex HTML Parser
function highlightHTML(code) {
  // Convert standard entities
  let escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return escaped
    // Highlight comments: <!-- comment -->
    .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="code-comment">$1</span>')
    // Highlight elements: </tag> or <tag
    .replace(/(&lt;\/?[a-zA-Z0-9\-]+)/g, '<span class="code-tag">$1</span>')
    // Highlight element closing brackets: > or />
    .replace(/(\/?&gt;)/g, '<span class="code-tag">$1</span>')
    // Highlight attributes: class= or data-id=
    .replace(/(\s[a-zA-Z0-9\-]+=)/g, '<span class="code-attr">$1</span>')
    // Highlight strings in quotes: "value"
    .replace(/("[^"]*")/g, '<span class="code-string">$1</span>');
}

// Regex CSS Parser
function highlightCSS(code) {
  return code
    // Comments: /* comment */
    .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="code-comment">$1</span>')
    // Selectors: .class, #id, element (excluding vars and colors)
    .replace(/^([\.#a-zA-Z0-9\-\s,:\(\)\+>~\*]+)(?=\s*\{)/gm, '<span class="code-tag">$1</span>')
    // Properties: margin-bottom, color (preceded by spaces/tabs)
    .replace(/(\s*)([a-zA-Z0-9\-]+)(?=\s*:)/g, '$1<span class="code-attr">$2</span>')
    // CSS variable declarations: --color-primary
    .replace(/(--[a-zA-Z0-9\-]+)/g, '<span class="code-class">$1</span>')
    // Strings/URLs: "url()" or "font"
    .replace(/("[^"]*"|'[^']*')/g, '<span class="code-string">$1</span>');
}

// Regex JS Parser
function highlightJS(code) {
  const keywords = /\b(const|let|var|function|class|return|new|if|else|for|while|import|export|from|extends|this|document|window|addEventListener)\b/g;
  
  return code
    // Comments: // or /* */
    .replace(/(\/\*[\s\S]*?\*\/|\/\/[^\n]*)/g, '<span class="code-comment">$1</span>')
    // Strings: "..." or '...' or `...`
    .replace(/("[^"]*"|'[^']*'|`[^`]*`)/g, '<span class="code-string">$1</span>')
    // Core reserved keywords
    .replace(keywords, '<span class="code-tag">$1</span>')
    // Functions called: initRipples()
    .replace(/([a-zA-Z0-9_]+)(?=\()/g, '<span class="code-class">$1</span>');
}
