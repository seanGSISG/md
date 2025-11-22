// Client-side application logic for MarkdownBin

// Initialize marked with syntax highlighting
if (typeof marked !== 'undefined') {
  marked.setOptions({
    breaks: true,
    gfm: true,
  });
}

/**
 * Render Markdown content with syntax highlighting and sanitization
 * @param {string} content - Raw markdown content
 * @returns {string} Sanitized HTML
 */
function renderMarkdown(content) {
  if (!content) return '';

  try {
    // Parse markdown
    let html = marked.parse(content);

    // Sanitize with DOMPurify
    if (typeof DOMPurify !== 'undefined') {
      html = DOMPurify.sanitize(html, {
        ADD_ATTR: ['target'], // Allow target attribute for links
        ADD_TAGS: ['iframe'], // Allow iframes if needed (can be removed for stricter security)
      });
    }

    return html;
  } catch (error) {
    console.error('Markdown rendering error:', error);
    return '<p>Error rendering markdown content</p>';
  }
}

/**
 * Apply syntax highlighting to code blocks
 */
function applySyntaxHighlighting() {
  if (typeof hljs === 'undefined') return;

  document.querySelectorAll('pre code').forEach((block) => {
    // Skip if already highlighted
    if (block.classList.contains('hljs')) return;

    try {
      hljs.highlightElement(block);
    } catch (error) {
      console.error('Syntax highlighting error:', error);
    }
  });
}

/**
 * Setup tab switching between rendered and raw view
 */
function setupTabs() {
  const tabs = document.querySelectorAll('.tab-button');
  const tabContents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.dataset.tab;

      // Update active tab button
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // Update visible content
      tabContents.forEach(content => {
        if (content.id === targetTab) {
          content.classList.add('active');
          content.style.display = 'block';
        } else {
          content.classList.remove('active');
          content.style.display = 'none';
        }
      });

      // Apply syntax highlighting if switching to rendered view
      if (targetTab === 'rendered') {
        applySyntaxHighlighting();
      }
    });
  });
}

/**
 * Auto-resize textarea as user types
 */
function setupAutoResize() {
  const textareas = document.querySelectorAll('textarea[data-auto-resize]');

  textareas.forEach(textarea => {
    const resize = () => {
      textarea.style.height = 'auto';
      textarea.style.height = textarea.scrollHeight + 'px';
    };

    textarea.addEventListener('input', resize);

    // Initial resize
    resize();
  });
}

/**
 * Copy URL to clipboard
 */
function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => {
        showNotification('URL copied to clipboard!', 'success');
      })
      .catch((error) => {
        console.error('Copy error:', error);
        fallbackCopy(text);
      });
  } else {
    fallbackCopy(text);
  }
}

/**
 * Fallback copy method for older browsers
 */
function fallbackCopy(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  try {
    document.execCommand('copy');
    showNotification('URL copied to clipboard!', 'success');
  } catch (error) {
    console.error('Fallback copy error:', error);
    showNotification('Failed to copy URL', 'error');
  }

  document.body.removeChild(textarea);
}

/**
 * Show notification message
 */
function showNotification(message, type = 'info') {
  // Remove existing notifications
  const existing = document.querySelector('.notification');
  if (existing) {
    existing.remove();
  }

  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 1rem 1.5rem;
    background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
    color: white;
    border-radius: 0.5rem;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    z-index: 1000;
    animation: slideIn 0.3s ease;
  `;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

/**
 * Setup password prompt for edit/delete actions
 */
function setupPasswordPrompt() {
  const editBtn = document.getElementById('edit-btn');
  const deleteBtn = document.getElementById('delete-btn');
  const modal = document.getElementById('password-modal');
  const modalClose = document.querySelector('.modal-close');
  const passwordForm = document.getElementById('password-form');

  let currentAction = null;

  if (editBtn) {
    editBtn.addEventListener('click', (e) => {
      e.preventDefault();
      currentAction = 'edit';
      showPasswordModal();
    });
  }

  if (deleteBtn) {
    deleteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (confirm('Are you sure you want to delete this paste? This action cannot be undone.')) {
        currentAction = 'delete';
        showPasswordModal();
      }
    });
  }

  if (modalClose) {
    modalClose.addEventListener('click', hidePasswordModal);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        hidePasswordModal();
      }
    });
  }

  if (passwordForm) {
    passwordForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const password = document.getElementById('password-input').value;
      const pasteId = passwordForm.dataset.pasteId;

      if (currentAction === 'edit') {
        window.location.href = `/paste/${pasteId}/edit?password=${encodeURIComponent(password)}`;
      } else if (currentAction === 'delete') {
        deletePaste(pasteId, password);
      }
    });
  }

  function showPasswordModal() {
    if (modal) {
      modal.style.display = 'flex';
      document.getElementById('password-input').focus();
    }
  }

  function hidePasswordModal() {
    if (modal) {
      modal.style.display = 'none';
      document.getElementById('password-input').value = '';
      currentAction = null;
    }
  }
}

/**
 * Delete paste
 */
function deletePaste(pasteId, password) {
  fetch(`/paste/${pasteId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password }),
  })
    .then(response => {
      if (response.ok) {
        showNotification('Paste deleted successfully', 'success');
        setTimeout(() => {
          window.location.href = '/';
        }, 1000);
      } else {
        return response.json().then(data => {
          throw new Error(data.error || 'Failed to delete paste');
        });
      }
    })
    .catch(error => {
      console.error('Delete error:', error);
      showNotification(error.message, 'error');
    });

  // Hide modal
  const modal = document.getElementById('password-modal');
  if (modal) {
    modal.style.display = 'none';
  }
}

/**
 * Setup keyboard shortcuts
 */
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Ctrl+Enter or Cmd+Enter to submit form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      const activeForm = document.activeElement.closest('form');
      if (activeForm) {
        activeForm.requestSubmit();
      }
    }

    // Escape to close modal
    if (e.key === 'Escape') {
      const modal = document.getElementById('password-modal');
      if (modal && modal.style.display === 'flex') {
        modal.style.display = 'none';
      }
    }
  });
}

/**
 * Setup copy URL button
 */
function setupCopyButton() {
  const copyBtn = document.getElementById('copy-url-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      copyToClipboard(window.location.href);
    });
  }
}

/**
 * Initialize the application
 */
function init() {
  // Render markdown on view page
  const markdownContent = document.getElementById('markdown-content');
  const rawContent = document.getElementById('raw-content');

  if (markdownContent && rawContent) {
    const content = rawContent.textContent;
    markdownContent.innerHTML = renderMarkdown(content);
    applySyntaxHighlighting();
  }

  // Setup features
  setupTabs();
  setupAutoResize();
  setupPasswordPrompt();
  setupKeyboardShortcuts();
  setupCopyButton();
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);
