// Loads MathJax. As a module that `custom.js` imports, this runs only once, on the first page load.

// Resolves once MathJax is loaded and ready to typeset.
export const mathJaxReady = new Promise((resolve, reject) => {
  window.MathJax = {
    tex: { inlineMath: [['$', '$']] },
    // `custom.js` typesets each page, including the first one.
    startup: {
      typeset: false,
      pageReady: () => MathJax.startup.defaultPageReady().then(resolve),
    },
  };

  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js';
  script.integrity = 'sha384-KKWa9jJ1MZvssLeOoXG6FiOAZfAgmzsIIfw8BXwI9+kYm0lPCbC6yTQPBC00F1/L';
  script.crossOrigin = 'anonymous';
  script.onerror = reject;
  document.head.append(script);
});
