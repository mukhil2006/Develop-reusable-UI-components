/* -------------------------------------------------------------
 * CORE COMPONENT INTERACTION LOGIC
 * Reusable ES6 component controllers.
 * ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  initRipples();
  initModalsAndDrawers();
  initAccordions();
  initTabs();
  initOTPNavigation();
});

/* -------------------------------------------------------------
 * 1. BUTTON RIPPLE EFFECT
 * ------------------------------------------------------------- */
function initRipples() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-ripple');
    if (!btn) return;

    // Create ripple element
    const ripple = document.createElement('span');
    ripple.classList.add('ripple-effect');

    // Get size and position
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    
    ripple.style.width = ripple.style.height = `${size}px`;
    
    // Position relative to click coordinates
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    // Append and remove after animation completes
    btn.appendChild(ripple);
    setTimeout(() => {
      ripple.remove();
    }, 600);
  });
}

/* -------------------------------------------------------------
 * 2. DYNAMIC TOAST NOTIFICATION SYSTEM
 * ------------------------------------------------------------- */
const Toast = {
  // SVG Icons for different toast states
  icons: {
    success: `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
    error: `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>`,
    warning: `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>`,
    info: `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 111.063.852l-.708 2.836a.75.75 0 001.063.852l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`
  },

  show(message, type = 'info', duration = 4000) {
    // 1. Check if toast container exists, if not create it
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.classList.add('toast-container');
      document.body.appendChild(container);
    }

    // 2. Create the toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Inject contents
    toast.innerHTML = `
      ${this.icons[type] || ''}
      <div class="toast-message">${message}</div>
      <button class="toast-close" aria-label="Close Notification">
        <svg style="width:1rem;height:1rem" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <div class="toast-progress" style="animation-duration: ${duration}ms"></div>
    `;

    // 3. Append to container
    container.appendChild(toast);

    // 4. Setup manual close listener
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => {
      this.dismiss(toast);
    });

    // 5. Setup auto-dismiss timeout
    const autoDismiss = setTimeout(() => {
      this.dismiss(toast);
    }, duration);

    // Store timeout on the element to cancel it if dismissed manually
    toast.dataset.timeoutId = autoDismiss;
  },

  dismiss(toast) {
    if (toast.classList.contains('is-leaving')) return;
    
    // Clear auto dismiss if exists
    if (toast.dataset.timeoutId) {
      clearTimeout(parseInt(toast.dataset.timeoutId, 10));
    }

    toast.classList.add('is-leaving');
    
    // Remove from DOM after slide out transitions complete
    toast.addEventListener('transitionend', () => {
      toast.remove();
      // Clean up container if empty
      const container = document.querySelector('.toast-container');
      if (container && container.children.length === 0) {
        container.remove();
      }
    });
  },

  success(msg, dur) { this.show(msg, 'success', dur); },
  error(msg, dur) { this.show(msg, 'error', dur); },
  warning(msg, dur) { this.show(msg, 'warning', dur); },
  info(msg, dur) { this.show(msg, 'info', dur); }
};

// Expose Toast globally
window.Toast = Toast;

/* -------------------------------------------------------------
 * 3. MODAL & DRAWER MANAGER
 * ------------------------------------------------------------- */
function initModalsAndDrawers() {
  // Global trigger listener
  document.addEventListener('click', (e) => {
    // Open Trigger
    const openTrigger = e.target.closest('[data-modal-target], [data-drawer-target]');
    if (openTrigger) {
      e.preventDefault();
      const targetId = openTrigger.dataset.modalTarget || openTrigger.dataset.drawerTarget;
      const target = document.querySelector(targetId);
      if (target) {
        openOverlay(target);
      }
    }

    // Close Trigger
    const closeTrigger = e.target.closest('[data-modal-close], [data-drawer-close]');
    if (closeTrigger) {
      e.preventDefault();
      const target = closeTrigger.closest('.modal-overlay, .drawer-overlay');
      if (target) {
        closeOverlay(target);
      }
    }

    // Backdrop Click Close
    const overlay = e.target;
    if (overlay.classList.contains('modal-overlay') || overlay.classList.contains('drawer-overlay')) {
      if (overlay.dataset.backdropClose !== 'false') {
        closeOverlay(overlay);
      }
    }
  });

  // ESC Key listener
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const activeOverlay = document.querySelector('.modal-overlay.is-open, .drawer-overlay.is-open');
      if (activeOverlay && activeOverlay.dataset.keyboardClose !== 'false') {
        closeOverlay(activeOverlay);
      }
    }
  });
}

function openOverlay(element) {
  element.classList.add('is-open');
  document.body.classList.add('modal-open');
  
  // Set accessibility focus
  const focusable = element.querySelector('button, [href], input, select, textarea, [tabindex="0"]');
  if (focusable) {
    setTimeout(() => focusable.focus(), 100);
  }
}

function closeOverlay(element) {
  element.classList.remove('is-open');
  
  // Wait for transition to complete before checking scroll lock
  setTimeout(() => {
    const openOverlays = document.querySelectorAll('.modal-overlay.is-open, .drawer-overlay.is-open');
    if (openOverlays.length === 0) {
      document.body.classList.remove('modal-open');
    }
  }, 200); // matches --transition-normal (200ms)
}

/* -------------------------------------------------------------
 * 4. ACCORDIONS (Support single/multi open)
 * ------------------------------------------------------------- */
function initAccordions() {
  document.addEventListener('click', (e) => {
    const header = e.target.closest('.accordion-header');
    if (!header) return;

    e.preventDefault();
    const item = header.closest('.accordion-item');
    const parent = header.closest('.accordion');
    const isSingleOpen = parent ? parent.hasAttribute('data-single-open') : false;

    if (item.classList.contains('is-open')) {
      // Close active item
      item.classList.remove('is-open');
    } else {
      // Open selected item
      if (isSingleOpen) {
        // Close siblings
        const openItems = parent.querySelectorAll('.accordion-item.is-open');
        openItems.forEach(i => i.classList.remove('is-open'));
      }
      item.classList.add('is-open');
    }
  });
}

/* -------------------------------------------------------------
 * 5. TABS WITH DYNAMIC SLIDING INDICATORS
 * ------------------------------------------------------------- */
function initTabs() {
  // Initial setup of sliders for existing tab structures
  setupTabSliders();

  // Watch tab clicks
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;

    const list = btn.closest('.tab-list, .tab-list-pill, .tab-list-vertical');
    if (!list) return;

    e.preventDefault();

    // Toggle active state on buttons
    const siblings = list.querySelectorAll('.tab-btn');
    siblings.forEach(s => s.classList.remove('is-active'));
    btn.classList.add('is-active');

    // Update the slider indicator positioning
    updateSlider(list, btn);

    // Switch visible tab panel
    const targetSelector = btn.dataset.tabTarget;
    if (targetSelector) {
      const panel = document.querySelector(targetSelector);
      if (panel) {
        const panelContainer = panel.parentElement;
        const allPanels = panelContainer.querySelectorAll('.tab-panel');
        allPanels.forEach(p => {
          p.classList.remove('is-active');
          p.style.display = 'none';
        });
        
        panel.classList.add('is-active');
        panel.style.display = 'block';
      }
    }
  });

  // Re-run setup on window resize to ensure positions match
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      setupTabSliders();
    }, 100);
  });
}

function setupTabSliders() {
  const lists = document.querySelectorAll('.tab-list, .tab-list-pill, .tab-list-vertical');
  lists.forEach(list => {
    let slider = list.querySelector('.tab-slider-line, .tab-slider-pill');
    
    // Create elements if they do not exist
    if (!slider) {
      if (list.classList.contains('tab-list-pill')) {
        slider = document.createElement('div');
        slider.classList.add('tab-slider-pill');
        list.appendChild(slider);
      } else if (list.classList.contains('tab-list')) {
        slider = document.createElement('div');
        slider.classList.add('tab-slider-line');
        list.appendChild(slider);
      }
    }

    // Set layout as custom sliding to bypass fallback CSS hover lines
    list.classList.add('js-sliding-tabs');

    // Update sizing for the active tab on start
    const activeBtn = list.querySelector('.tab-btn.is-active') || list.querySelector('.tab-btn');
    if (activeBtn) {
      activeBtn.classList.add('is-active');
      updateSlider(list, activeBtn);
    }
  });
}

function updateSlider(list, activeBtn) {
  const slider = list.querySelector('.tab-slider-line, .tab-slider-pill');
  if (!slider) return;

  const listRect = list.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();

  if (list.classList.contains('tab-list-vertical')) {
    // Vertical slider transitions
    slider.style.top = `${btnRect.top - listRect.top}px`;
    slider.style.height = `${btnRect.height}px`;
  } else {
    // Horizontal slider transitions
    slider.style.left = `${btnRect.left - listRect.left}px`;
    slider.style.width = `${btnRect.width}px`;
  }
}

/* -------------------------------------------------------------
 * 6. OTP PASSCODE GRID NAVIGATION
 * ------------------------------------------------------------- */
function initOTPNavigation() {
  document.addEventListener('input', (e) => {
    const input = e.target;
    if (!input.classList.contains('otp-input')) return;

    // Filter characters to digits only
    input.value = input.value.replace(/[^0-9]/g, '');

    // If a digit was entered, auto-focus next sibling
    if (input.value.length === 1) {
      const next = input.nextElementSibling;
      if (next && next.classList.contains('otp-input')) {
        next.focus();
        next.select();
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    const input = e.target;
    if (!input.classList.contains('otp-input')) return;

    if (e.key === 'Backspace') {
      // If backspace is pressed on empty input, focus and clear previous sibling
      if (input.value.length === 0) {
        const prev = input.previousElementSibling;
        if (prev && prev.classList.contains('otp-input')) {
          prev.focus();
          prev.value = '';
          e.preventDefault();
        }
      } else {
        // Clear input value
        input.value = '';
        e.preventDefault();
      }
    }

    if (e.key === 'ArrowLeft') {
      const prev = input.previousElementSibling;
      if (prev && prev.classList.contains('otp-input')) {
        prev.focus();
        prev.select();
      }
    }

    if (e.key === 'ArrowRight') {
      const next = input.nextElementSibling;
      if (next && next.classList.contains('otp-input')) {
        next.focus();
        next.select();
      }
    }
  });

  // Handle paste events on OTP inputs
  document.addEventListener('paste', (e) => {
    const input = e.target;
    if (!input.classList.contains('otp-input')) return;

    const container = input.closest('.otp-container');
    if (!container) return;

    e.preventDefault();

    // Get pasted numerical data
    const pasteData = (e.clipboardData || window.clipboardData).getData('text');
    const numbersOnly = pasteData.replace(/[^0-9]/g, '');
    const inputs = container.querySelectorAll('.otp-input');

    // Distribute pasted numbers across the inputs starting from current focused input
    let startIndex = Array.from(inputs).indexOf(input);
    let pasteIndex = 0;

    for (let i = startIndex; i < inputs.length && pasteIndex < numbersOnly.length; i++) {
      inputs[i].value = numbersOnly[pasteIndex];
      pasteIndex++;
      
      // Focus on last input pasted or next empty input
      if (inputs[i].nextElementSibling && pasteIndex < numbersOnly.length) {
        inputs[i].nextElementSibling.focus();
      }
    }
  });
}
