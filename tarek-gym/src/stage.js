import { hero } from './scene.js';
// No WebGL? The photographed barbell takes its place.
hero(document.querySelector('#stage'), document.querySelector('#hero')).catch(() => {
  document.querySelector('#stage').hidden = true;
  document.querySelector('.poster').hidden = false;
});
