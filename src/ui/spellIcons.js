const ink = '#281e3a';

function shape(fill, path, stroke = 'none', width = 3.6) {
  return `<path fill="${fill}" d="${path}" stroke="${stroke}" stroke-width="${width}"/>`;
}

const line = (color, path, width) => shape('none', path, color, width);
const outline = (color, path) => shape(color, path, ink);
const spark = (left, top, size, color = '#fff4a3') =>
  `<path transform="translate(${left} ${top}) scale(${size})" fill="${color}" d="M0-1Q.1-.12.83 0Q.1.12 0 1Q-.1.12-.83 0Q-.1-.12 0-1"/>`;

const icons = {
  fire: [
    outline('#ff5332', 'M27 4C41 8 47 19 45 30Q52 26 52 20C66 44 51 60 32 60C15 60 1 44 14 22L20 30C29 21 32 14 27 4Z'),
    shape('#ff9321', 'M35 16C42 31 20 36 24 54Q12 47 16 34L20 39Q32 29 35 16'),
    shape('#ffe44f', 'M33 26C37 36 16 41 24 54C30 62 47 57 47 39L40 44Q42 33 33 26Z'),
    shape('#fff9d0', 'M35 43Q26 49 31 55Q38 55 35 43'),
    line('#fff4a3', 'M36 14L39 19', 3),
  ],
  water: [
    outline('#229aff', 'M31 4C26 17 10 27 10 40C10 66 54 67 54 39C54 25 40 15 31 4Z'),
    shape('#61eaff', 'M31 9Q30 16 18 29C3 54 37 63 46 38Q51 26 31 9Z'),
    shape('#c7ffff', 'M31 11L22 27Q31 19 38 20Z'),
    line('#fff', 'M25 28Q17 36 21 43', 5),
    spark(39, 43, 8, '#fff'),
  ],
  lightning: [
    outline('#ffa622', 'M30 6L52 4L38 25L56 23L17 61L25 37L8 40Z'),
    shape('#ffe435', 'M31 8L47 6L33 28L50 26L24 51L31 32L14 36Z'),
    shape('#fffbd0', 'M32 9L41 8L18 32Z'),
    shape('#fffbd0', 'M34 30L43 29L28 43Z'),
  ],
  rock: [
    outline('#ae6746', 'M5 40L13 18L35 9L52 16L60 38L43 55L20 56Z'),
    shape('#e4a162', 'M7 39L15 19L31 25L24 42L20 53Z'),
    shape('#ffd990', 'M15 19L35 11L50 17L32 26Z'),
    shape('#84474a', 'M25 43L44 42L51 21L58 38L42 53L21 54Z'),
    line('#653948', 'M14 19L32 26L50 17M32 26L25 43L20 53M25 43L34 42', 3),
    line('#fff1bb', 'M18 26L15 34', 4),
  ],
  'fire+fire': [
    outline('#ff6723', 'M10 25L4 15L19 16L24 4L35 15L50 6L49 20L60 22L51 34L56 49L40 47L31 60L21 49L6 52L11 37L3 33Z'),
    shape('#ffe754', 'M23 18L26 11L34 23L46 14L42 26L53 26L45 35L50 44L39 42L30 53L24 42L12 47L20 35L10 23Z'),
    outline('#b42138', 'M43 24C57 39 42 57 26 51C8 47 9 23 29 19L37 24Z'),
    shape('#ff4c1a', 'M37 27C48 37 33 54 19 43C10 32 24 18 37 27Z'),
    line('#fff9b8', 'M21 36Q21 30 27 29', 4),
    outline('#fff5b0', 'M42 5L46 17L59 15L49 24L55 33L43 29L35 38L35 25L24 19L37 17Z'),
  ],
  'water+water': [
    outline('#4ebde9', 'M5 40L29 27L59 32L56 46L31 59L8 54Z'),
    shape('#a3f9ff', 'M8 41L31 47L31 56L10 52Z'),
    outline('#cffdff', 'M5 40L35 25L59 32L31 47Z'),
    line('#fff', 'M40 48L48 44M16 40L28 35', 3),
    ...['rotate(0 30 22)', 'rotate(60 30 22)', 'rotate(120 30 22)'].map(rotation =>
      `<g transform="${rotation}">${line('#225b94', 'M30 5V39M23 8L30 14L37 8M23 36L30 30L37 36', 6)}</g>`),
    line('#a5f9ff', 'M30 5V39M15 13.5L45 30.5M15 30.5L45 13.5', 3),
    spark(30, 22, 7, '#fff'), spark(52, 15, 8, '#57caff'),
  ],
  'lightning+lightning': [
    outline('#9a48dc', 'M10 34A22 22 0 1 0 54 34A22 22 0 1 0 10 34'),
    shape('#633adb', 'M12 35Q31 63 51 28C56 55 18 67 12 35'),
    line('#ffb5ff', 'M17 31Q19 21 29 19', 4),
    outline('#ffdf37', 'M44 4L27 28L46 23L20 60L27 38L15 40L31 7Z'),
    shape('#fffddd', 'M34 9L39 7L23 32Z'),
    line('#763dda', 'M8 16L4 26L10 24M55 39L60 35L58 48', 4),
    spark(49, 40, 7),
  ],
  'rock+rock': [
    line('#ca7351', 'M16 6V13M29 3V10M45 6V12', 4),
    outline('#666ca1', 'M4 21H24V16H60V29H51Q39 40 46 45L54 48V55H17V49L24 45Q30 39 24 34Q11 33 4 21Z'),
    shape('#b6c8ed', 'M8 23H25V28L14 29ZM26 18H57V23H26ZM28 32H44L40 37H30L29 45L25 46Q31 39 28 32'),
    shape('#3c3665', 'M31 46Q40 42 48 49H22ZM19 51H52V53H19Z'),
    line(ink, 'M25 22V29H53', 3),
    line('#fff', 'M31 20H43', 3), spark(14, 42, 8, '#ffae2e'),
  ],
  'fire+water': [
    line('#d35330', 'M7 45L17 43M10 56L22 51M27 59L30 55', 4),
    outline('#85d8f6', 'M8 36Q3 23 15 18Q20 14 25 17C30 3 45 1 51 15C65 14 64 34 52 36Q51 48 37 47L23 44L33 37Z'),
    shape('#fffbeb', 'M11 32Q9 17 27 21C32 6 45 9 48 19Q60 17 56 30C52 24 43 26 41 33L28 29Z'),
    outline('#fa8336', 'M9 35L27 29L41 48L28 55Z'),
    outline('#ffe67c', 'M20 27L28 22L47 44L39 51Z'),
    line('#fff9d7', 'M27 27L33 34', 4),
  ],
  'fire+lightning': [
    outline('#ff3b2c', 'M8 44L46 19L53 26L20 58L6 58Z'),
    shape('#ffe956', 'M7 54L44 23L48 26L17 54Z'),
    line('#ff7137', 'M6 29L21 22M35 55L45 44', 4),
    outline('#ffcb25', 'M43 3L46 14L60 9L52 21L61 29L48 28L41 41L38 28L24 26L36 18L32 7L41 13Z'),
    shape('#fffada', 'M12 52L40 21L43 14L46 20L51 22L44 24Z'),
  ],
  'fire+rock': [
    outline('#ff4c23', 'M31 53C13 53 8 40 3 23L15 27L8 5L26 16L25 6Q45 14 51 29Z'),
    shape('#ffcd2b', 'M24 43L11 30L22 34L15 15L33 27L31 18L45 30Z'),
    outline('#ab393b', 'M19 39A20 20 0 1 0 59 39A20 20 0 1 0 19 39'),
    shape('#fa7029', 'M21 40C23 18 47 14 53 31Q41 42 41 52Q25 55 21 40'),
    line('#ffd872', 'M26 37Q28 29 33 28', 4),
    shape(ink, 'M37 34a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0M46 31a3 3 0 1 0 6 0a3 3 0 1 0-6 0M42 42a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0'),
  ],
  'water+lightning': [
    outline('#2682d6', 'M4 36Q30 21 60 35L53 51Q32 64 11 52Z'),
    outline('#75f4ff', 'M4 36C6 24 58 24 60 35C59 46 5 47 4 36Z'),
    line('#cefaff', 'M14 46L22 49M49 27L54 18M14 26L9 19', 4),
    outline('#ffcd24', 'M29 5L47 4L35 20L47 18L23 44L27 28L17 30Z'),
    shape('#fff99b', 'M30 7L41 6L23 26Z'),
    spark(44, 46, 7, '#fff'),
  ],
  'water+rock': [
    outline('#965147', 'M5 49Q4 43 14 37C9 21 27 6 43 12C59 16 65 42 50 52Q41 60 22 55L7 57L14 49Z'),
    shape('#c27b4e', 'M10 45C19 45 13 25 24 19C42 6 57 23 51 36Q46 51 33 49L19 48L24 43Z'),
    outline('#fec97b', 'M15 33Q13 21 25 14Q41 5 48 18L44 32C40 39 36 35 36 29Q29 27 29 36C29 46 18 46 20 34Z'),
    line('#ffefba', 'M22 26Q24 20 31 19', 4),
    line('#7a4245', 'M9 31L5 28M12 19L9 14M38 43L41 42', 4),
  ],
  'lightning+rock': [
    outline('#ae63ec', 'M9 19L20 12L30 23L20 31Q13 41 24 46Q30 50 36 43L45 32L56 42L45 54C22 73-7 43 9 19Z'),
    line('#eeb1ff', 'M13 28Q4 43 21 53', 4),
    outline('#ff6478', 'M9 19L22 6L33 17L20 31Z'),
    outline('#46d5ff', 'M35 43L47 29L59 40L46 54Z'),
    line('#fff5d2', 'M17 17L22 12M43 42L48 36', 3),
    outline('#ffdc33', 'M45 5H59L47 17L57 16L33 35L39 23L32 24Z'),
  ],
};

export function spellIcon(key) {
  const drawing = icons[key];
  return drawing ? `<svg class="hm-spell-icon" data-spell="${key}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">${drawing.join('')}</svg>` : '';
}
