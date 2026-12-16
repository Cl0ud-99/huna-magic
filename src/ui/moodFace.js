const ink = '#38213e';
const milk = '#fff9e5';
const sunny = '#ffe571';
const peach = '#ffb68a';
const sky = '#b8e3ff';
const tears = '#39baff';
const pink = '#ff5a78';
const dot = (left, top, radius, fill=ink) => `<circle cx="${left}" cy="${top}" r="${radius}" fill="${fill}"/>`;
const fill = (path, color) => `<path fill="${color}" d="${path}"/>`;
const pen = (path, width=2.6, color=ink) => `<path fill="none" stroke="${color}" stroke-width="${width}" d="${path}"/>`;
const eyes = pen('M10 12V15M22 12V15',3.6);
const happy = pen('M6 15Q9 9 12 15M20 15Q23 9 26 15');
const squint = pen('M6 10L12 14L6 17M26 10L20 14L26 17');
const flat = pen('M6 14H12M20 14H26',3);
const brows = pen('M5 9L12 12M27 9L20 12',2.8);
const smile = pen('M11 20Q16 26 21 20');
const smirk = pen('M10 22Q18 24 23 18');
const gape = fill('M8 18H24C24 29 9 30 8 18Z',ink) + fill('M12 24Q16 21 20 24Q16 28 12 24',pink);
const frown = pen('M11 23Q16 18 21 23');
const wet = pen('M7 16L5 22M25 16L27 22',3.5,tears);
const sweat = fill('M25 4Q18 14 25 14Q31 14 25 4',tears) + dot(24,11,1,milk);
const wide = dot(9,13,5,milk) + dot(23,13,5,milk) + dot(9,13,2.7) + dot(23,13,2.7);
const moods = {
  neutral: [sunny,eyes,smile],
  talk: [sunny,eyes,`<g class="hm-talking">${dot(16,22,4.5)+dot(16,24,1.8,pink)}</g>`],
  smirk: [sunny,pen('M6 14L12 12M22 12V15',3),smirk],
  laugh: [sunny,happy,gape],
  shock: [sky,wide,dot(16,23,4)],
  angry: ['#ff9367',brows + pen('M10 14V15M22 14V15',3.6),frown],
  sad: ['#ffdd86',pen('M6 10L12 7M26 10L20 7',2) + eyes,wet + frown],
  deadpan: ['#dacdf3',flat,pen('M12 22H20')],
  rofl: [sunny,squint,wet + gape],
  dizzy: ['#d6c6ff',pen('M10 14Q8 11 7 14Q8 18 12 15Q15 9 9 9Q4 9 4 14M24 14Q22 11 21 14Q22 18 26 15Q29 9 23 9Q18 9 18 14',2),pen('M10 22Q13 19 16 22T22 22')],
  plead: ['#ffe397',dot(9,14,5.5) + dot(23,14,5.5) + dot(8,12,2.3,milk) + dot(22,12,2.3,milk),pen('M13 24Q16 20 19 24',2)],
  scream: ['#99d9ff',wide,dot(16,23,5.3) + dot(16,25,2.4,pink)],
  love: ['#ffd68f',fill('M9 18C-2 11 6 4 9 10C13 4 20 11 9 18M23 18C12 11 19 4 23 10C27 4 34 11 23 18','#ed245b'),smile],
  silly: [sunny,pen('M6 10L12 14L6 17') + dot(23,13,5.5,milk) + dot(22,14,3),smirk + fill('M15 23Q16 33 22 26L21 21',pink)],
  sob: [sky,pen('M6 14Q10 11 13 14M19 14Q22 11 26 14'),pen('M8 16L6 25M24 16L26 25',4.7,tears) + fill('M10 25Q16 10 22 25Z',ink)],
  knockout: ['#d6c6ff',pen('M6 10L12 16M6 16L12 10M20 10L26 16M20 16L26 10'),pen('M12 21L20 23')],
  melt: [peach,pen('M9 14V16M22 17V19',3.6),pen('M9 21Q12 27 21 24') + sweat],
  sus: ['#ffe090',pen('M6 8Q10 4 13 8M19 13L26 11M10 13V15M23 14V15'),pen('M12 22L20 21')],
  eyeroll: ['#fff0bb',dot(9,14,5.6,milk) + dot(23,14,5.6,milk) + dot(10,11,2.7) + dot(24,11,2.7),pen('M13 23H19')],
  clown: [milk,eyes,pen('M7 19Q16 30 25 19',3.5,pink) + dot(16,17,4.2,'#ef324d')],
  woozy: [peach,pen('M6 14L12 11M19 13Q23 10 26 15',3),pen('M9 23Q12 18 16 22T23 19')],
  explode: ['#ffb668',wide,dot(16,23,4) + fill('M7 6L11 1L16 5L20 1L25 7L16 10Z','#ff5b36')],
  rage: ['#ff695f',brows + flat,pen('M11 23Q16 18 21 23',3.5) + pen('M5 18L2 21M27 18L30 21',3.5,milk)],
  sly: ['#ffda85',pen('M6 13H12M20 13H26M8 13V15M22 13V15M18 8L25 6'),smirk],
  awkward: [sunny,eyes,pen('M10 22H22',7) + pen('M10 22H22',3,milk) + sweat],
  rattle: [sky,wide,pen('M9 22L12 20L16 24L20 20L23 22')],
  drool: [sunny,happy,smile + pen('M21 22L22 27',4,tears)],
  stone: ['#bbc2d2',pen('M5 12H13L11 18M20 12H27',3.4),pen('M13 18H17M11 23H22',2.6)],
};

export function moodFace(mode) {
  const [color, gaze, mouth] = Object.hasOwn(moods,mode) ? moods[mode] : moods.neutral;
  return `<g stroke="none"><circle cx="16" cy="16" r="15" fill="${color}"/>
    <path fill="#9a3553" opacity=".14" d="M2 20Q16 34 30 20C26 35 6 35 2 20"/>
    <path fill="#fff" opacity=".55" d="M7 7Q11 2 17 3Q12 6 7 7"/>
    <g class="hm-eyes">${gaze}</g>${mouth}</g>`;
}
