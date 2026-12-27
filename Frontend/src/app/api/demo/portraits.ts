/** Drawn portraits for the demo people. No photo of a person is used anywhere in the demo. */

type Hair = 'short' | 'side' | 'bob' | 'long' | 'bun' | 'curly' | 'bald' | 'crop';

export interface Portrait {
  skin: keyof typeof skins;
  hair: Hair;
  hairColor: keyof typeof hairColors;
  clothes: keyof typeof clothes;
  background: keyof typeof backgrounds;
  beard?: boolean;
  glasses?: boolean;
}

const skins = {
  light: ['#f1cdb4', '#dcae91'],
  fair: ['#e6b795', '#cc9673'],
  tan: ['#cf9a70', '#b27f57'],
  brown: ['#a56f4a', '#895838'],
  dark: ['#7a4d33', '#613a25'],
} as const;

const hairColors = {
  black: '#26221f',
  brown: '#4e3527',
  chestnut: '#7b4a2d',
  auburn: '#94492a',
  blond: '#cfa564',
  gray: '#8f8c88',
} as const;

const clothes = {
  navy: ['#34455c', '#e8e6e2'],
  green: ['#51695a', '#dfe3dc'],
  sand: ['#c9b48f', '#f2ede3'],
  rust: ['#a4553a', '#f0e2da'],
  gray: ['#6f7276', '#ebebea'],
  white: ['#eceae5', '#d5d1c9'],
} as const;

const backgrounds = {
  stone: '#d8d4cd',
  sage: '#c3ccc0',
  sky: '#c2ced6',
  clay: '#dcc4b4',
  slate: '#a9b0b6',
} as const;

const face =
  'M160 98C199 98 220 126 220 168C220 216 192 252 160 252C128 252 100 216 100 168C100 126 121 98 160 98Z';

/** The hair behind the head and the hair in front of it. */
const hairs: Record<Hair, [back: string, front: string]> = {
  short: [
    '',
    'M95 172C86 112 116 78 162 78C208 78 234 112 225 172C221 150 214 138 204 128C178 138 142 134 120 122C106 134 99 152 95 172Z',
  ],
  crop: [
    '',
    'M96 162C92 112 120 86 160 86C200 86 228 112 224 162C219 138 210 124 198 117C174 110 146 110 122 117C110 124 101 138 96 162Z',
  ],
  side: [
    '',
    'M95 170C84 104 122 70 172 76C216 80 235 116 225 172C221 148 212 130 198 116C172 134 134 138 108 132C100 144 97 156 95 170Z',
  ],
  bob: [
    'M80 236C70 122 108 74 160 74C212 74 250 122 240 236C240 250 226 256 206 254L114 254C94 256 80 250 80 236Z',
    'M97 178C94 124 118 90 160 90C202 90 226 124 223 178C216 148 200 128 172 114C158 134 122 142 104 148C100 158 98 168 97 178Z',
  ],
  long: [
    'M84 340C62 250 72 74 160 74C248 74 258 250 236 340C214 352 106 352 84 340Z',
    'M97 190C92 126 118 88 160 88C202 88 228 126 223 190C218 154 198 122 160 106C122 122 102 154 97 190Z',
  ],
  bun: [
    'M160 28C184 28 196 44 196 62C196 82 180 94 160 94C140 94 124 82 124 62C124 44 136 28 160 28Z',
    'M96 172C90 116 118 82 160 82C202 82 230 116 224 172C218 138 196 114 160 112C124 114 102 138 96 172Z',
  ],
  curly: [
    'M160 60C184 52 206 64 214 82C236 88 246 110 240 130C252 150 246 176 232 186C236 206 226 222 212 226L108 226C94 222 84 206 88 186C74 176 68 150 80 130C74 110 84 88 106 82C114 64 136 52 160 60Z',
    'M98 164C98 138 106 126 120 124C126 112 142 108 152 114C164 106 182 108 190 118C206 118 220 132 222 164C228 108 204 84 160 84C116 84 92 108 98 164Z',
  ],
  bald: ['', ''],
};

export function drawPortrait(portrait: Portrait): string {
  const [skin, shade] = skins[portrait.skin];
  const hair = hairColors[portrait.hairColor];
  const [cloth, collar] = clothes[portrait.clothes];
  const [back, front] = hairs[portrait.hair];
  const line = `fill="none" stroke="${shade}" stroke-width="4" stroke-linecap="round"`;
  const dark = '#2c2420';

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 16 320 320">',
    `<rect width="320" height="400" fill="${backgrounds[portrait.background]}"/>`,
    back && `<path d="${back}" fill="${hair}"/>`,
    // Neck, its shadow, shoulders and collar
    `<path d="M132 226H188V324H132Z" fill="${skin}"/>`,
    `<path d="M132 236C150 262 174 262 188 236V262C172 280 148 280 132 262Z" fill="${shade}"/>`,
    `<path d="M30 400C32 336 78 312 128 298C140 324 180 324 192 298C242 312 288 336 290 400Z" fill="${cloth}"/>`,
    `<path d="M126 298C138 330 182 330 194 298L202 301C188 344 132 344 118 301Z" fill="${collar}"/>`,
    // Ears and face
    `<path d="M102 162C90 158 88 182 98 194C102 198 106 196 106 190ZM218 162C230 158 232 182 222 194C218 198 214 196 214 190Z" fill="${shade}"/>`,
    `<path d="${face}" fill="${skin}"/>`,
    portrait.beard &&
      `<path d="M100 176C102 226 128 262 160 262C192 262 218 226 220 176C212 206 200 210 186 204C172 198 148 198 134 204C120 210 108 206 100 176Z" fill="${hair}"/>`,
    front && `<path d="${front}" fill="${hair}"/>`,
    // Brows, eyes, nose and mouth
    `<path d="M124 156C130 151 140 151 146 155M174 155C180 151 190 151 196 156" fill="none" stroke="${hair}" stroke-width="5" stroke-linecap="round"/>`,
    `<circle cx="136" cy="172" r="4.5" fill="${dark}"/><circle cx="184" cy="172" r="4.5" fill="${dark}"/>`,
    `<path d="M161 176C160 186 154 194 156 198C158 200 162 200 165 199" ${line}/>`,
    portrait.beard
      ? '<path d="M144 220C152 227 168 227 176 220" fill="none" stroke="#f0d9cc" stroke-width="5" stroke-linecap="round"/>'
      : `<path d="M142 219C152 229 168 229 178 219" fill="none" stroke="#9c4a3c" stroke-width="4.5" stroke-linecap="round"/>`,
    portrait.glasses &&
      `<path d="M116 172a20 18 0 1 0 40 0a20 18 0 1 0 -40 0M164 172a20 18 0 1 0 40 0a20 18 0 1 0 -40 0M156 170H164" fill="none" stroke="${dark}" stroke-width="4"/>`,
    '</svg>',
  ];
  return `data:image/svg+xml,${encodeURIComponent(svg.filter(Boolean).join(''))}`;
}

/** A second kind of picture for the photo pages: a simple landscape. */
export function drawPlace(sky: string, land: string, front: string): string {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 60 320 320">' +
    `<rect width="320" height="400" fill="${sky}"/><circle cx="232" cy="110" r="30" fill="#f4ede0"/>` +
    `<path d="M0 250L86 170L148 232L216 150L320 262V400H0Z" fill="${land}"/>` +
    `<path d="M0 316C70 280 130 330 200 306C250 290 290 300 320 316V400H0Z" fill="${front}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
