import academy from './academy.webp';
import tall from './academy-tall.webp';
import { star } from './ornaments.js';

// The poster is a flat plate; the title, buttons and paper plane stay live on top of it.
// Tall screens get their own poster: the wide one would only show the empty clouds in its middle.
export function morning() {
  return `<picture><source media="(max-aspect-ratio:1/1)" srcset="${tall}"><img class="poster" alt="" width="2400" height="1350" fetchpriority="high" decoding="async" src="${academy}"></picture>
  <svg class="glider" viewBox="0 0 180 120">
    <path d="M61 71C-35 139-104 44-34 21C49-5-55 188-370 32" stroke="#fffdf0" stroke-dasharray="5 12" stroke-width="3"/>
    <g transform="rotate(-12 90 60)" stroke="#58618d" stroke-width="2.5">
      <path d="M7 37 171 7 88 109 72 71Z" fill="#fffdef"/>
      <path d="M7 37 171 7 71 60Z" fill="#fff7da"/>
      <path d="M71 60 171 7 88 109Z" fill="#9fcde4"/>
      <path d="M89 72 171 7 139 108Z" fill="#fffcf3"/>
      <path d="M89 72 88 109 108 86Z" fill="#6976af"/>
      <path d="M22 40 53 35M111 78 136 96" stroke="#e98753" stroke-width="5"/>
      ${star(131,64,11,'#f4a229')}
    </g>
  </svg>`;
}
