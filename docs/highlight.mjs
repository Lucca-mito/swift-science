import hljs from 'https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.12.0/build/es/highlight.min.js';
hljs.configure({
  languageDetectRe: /\b([\w-]+)\b/i, // no language name prefix
  classPrefix: '',
  cssSelector: 'main pre[class]:not(#declaration) > code'
});
document.addEventListener('DOMContentLoaded', () => {
    hljs.highlightAll();
});