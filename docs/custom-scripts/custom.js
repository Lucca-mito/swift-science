// Runs on every page load and navigation: renders the page's LaTeX math.
import { mathJaxReady } from './mathjax.js';

await mathJaxReady;
// Forget the previous page's math, which is no longer on the page.
MathJax.typesetClear();
await MathJax.typesetPromise();
