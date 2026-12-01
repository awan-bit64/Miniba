import type { LibraryPictureItem } from '../types.ts';

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const SEED_LIBRARY_PICTURES: LibraryPictureItem[] = [
  {
    id: 'lib-olive-branch',
    name: 'Suluboya Zeytin Dalı',
    nameEn: 'Botanical Olive Branch',
    nameFr: 'Rameau d’Olivier Botanique',
    category: 'Botanik',
    tags: ['zeytin', 'olive', 'botanik', 'doğa', 'miniba'],
    enabled: true,
    imageUrl: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="M26 142 C96 118 184 96 292 84" stroke="#7E653A" stroke-width="5"/>
          <path d="M84 124 C74 96 52 78 36 88 C32 106 54 124 84 124 Z" fill="#8EA64B" stroke="#536C1E" stroke-width="2.5"/>
          <path d="M126 112 C122 80 100 58 84 68 C78 88 100 110 126 112 Z" fill="#A6BC62" stroke="#536C1E" stroke-width="2.5"/>
          <path d="M114 118 C134 146 164 156 174 142 C164 122 138 114 114 118 Z" fill="#6F8930" stroke="#475E18" stroke-width="2.5"/>
          <path d="M174 100 C174 68 156 44 138 52 C132 74 152 96 174 100 Z" fill="#7D973B" stroke="#475E18" stroke-width="2.5"/>
          <path d="M178 102 C198 130 228 140 240 126 C230 106 202 98 178 102 Z" fill="#A6BC62" stroke="#536C1E" stroke-width="2.5"/>
          <path d="M228 92 C234 62 220 38 202 44 C194 64 210 86 228 92 Z" fill="#8EA64B" stroke="#536C1E" stroke-width="2.5"/>
          <path d="M238 92 C258 114 282 120 294 108 C286 92 260 86 238 92 Z" fill="#6F8930" stroke="#475E18" stroke-width="2.5"/>
          <ellipse cx="150" cy="116" rx="9" ry="12" transform="rotate(-22 150 116)" fill="#587223"/>
          <ellipse cx="212" cy="98" rx="8" ry="11" transform="rotate(18 212 98)" fill="#587223"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'lib-olive-wreath',
    name: 'Atölye Zeytin Çelengi',
    nameEn: 'Atelier Olive Wreath',
    nameFr: 'Couronne d’Olivier Atelier',
    category: 'Botanik',
    tags: ['çelenk', 'wreath', 'monogram', 'zeytin'],
    enabled: true,
    imageUrl: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
        <circle cx="150" cy="150" r="98" fill="none" stroke="#8A7248" stroke-width="3.5" stroke-dasharray="285 45" stroke-dashoffset="-18"/>
        <g fill="#7C963A" stroke="#4C641B" stroke-width="2">
          <ellipse cx="76" cy="96" rx="18" ry="8" transform="rotate(-48 76 96)"/>
          <ellipse cx="56" cy="138" rx="18" ry="8" transform="rotate(-82 56 138)"/>
          <ellipse cx="64" cy="182" rx="18" ry="8" transform="rotate(-118 64 182)"/>
          <ellipse cx="94" cy="218" rx="18" ry="8" transform="rotate(-148 94 218)"/>
          <ellipse cx="224" cy="96" rx="18" ry="8" transform="rotate(48 224 96)"/>
          <ellipse cx="244" cy="138" rx="18" ry="8" transform="rotate(82 244 138)"/>
          <ellipse cx="236" cy="182" rx="18" ry="8" transform="rotate(118 236 182)"/>
          <ellipse cx="206" cy="218" rx="18" ry="8" transform="rotate(148 206 218)"/>
          <ellipse cx="116" cy="64" rx="16" ry="7" transform="rotate(-22 116 64)" fill="#A8BD66"/>
          <ellipse cx="184" cy="64" rx="16" ry="7" transform="rotate(22 184 64)" fill="#A8BD66"/>
        </g>
        <path d="M132 246 Q150 232 168 246" fill="none" stroke="#8A7248" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'lib-nursery-moon-bear',
    name: 'Uyuyan Ayıcık & Hilal',
    nameEn: 'Sleeping Bear & Crescent Moon',
    nameFr: 'Ourson & Croissant de Lune',
    category: 'Bebek',
    tags: ['bebek', 'ayıcık', 'ay', 'yıldız', 'masal'],
    enabled: true,
    imageUrl: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
        <path d="M188 54 A92 92 0 1 0 226 216 A74 74 0 1 1 188 54 Z" fill="#E3C87E" stroke="#9C7F38" stroke-width="3"/>
        <circle cx="130" cy="176" r="34" fill="#C9A884" stroke="#7A5B3E" stroke-width="3"/>
        <circle cx="105" cy="150" r="11" fill="#C9A884" stroke="#7A5B3E" stroke-width="3"/>
        <circle cx="155" cy="150" r="11" fill="#C9A884" stroke="#7A5B3E" stroke-width="3"/>
        <ellipse cx="130" cy="184" rx="14" ry="11" fill="#EFE2D0"/>
        <path d="M116 172 Q121 176 126 172 M134 172 Q139 176 144 172" fill="none" stroke="#4D3826" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="130" cy="181" r="3.5" fill="#4D3826"/>
        <polygon points="222,78 226,90 239,90 229,97 233,109 222,102 211,109 215,97 205,90 218,90" fill="#D4AF5A"/>
        <polygon points="84,82 87,90 96,90 89,95 92,103 84,98 76,103 79,95 72,90 81,90" fill="#A5BA6A"/>
      </svg>
    `),
  },
  {
    id: 'lib-coastal-boat',
    name: 'Ege Yelkenlisi',
    nameEn: 'Aegean Sailboat',
    nameFr: 'Voilier de la Côte',
    category: 'Deniz',
    tags: ['deniz', 'yelkenli', 'yaz', 'mavi', 'coastal'],
    enabled: true,
    imageUrl: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
        <circle cx="206" cy="84" r="28" fill="#E8B86D"/>
        <path d="M148 56 L148 194 L72 194 Z" fill="#FAFBF6" stroke="#254C61" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M158 76 L158 194 L224 194 Z" fill="#D5E3E8" stroke="#254C61" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M62 204 H238 L216 232 H84 Z" fill="#2B6E8C" stroke="#1B4659" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M40 246 Q78 232 116 246 T192 246 T264 246" fill="none" stroke="#2B6E8C" stroke-width="4" stroke-linecap="round"/>
        <path d="M64 264 Q102 252 140 264 T216 264" fill="none" stroke="#6FA1B8" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'lib-botanical-rose',
    name: 'Kırmızı Atölye Gülü',
    nameEn: 'Crimson Atelier Rose',
    nameFr: 'Rose Carmin d’Atelier',
    category: 'Botanik',
    tags: ['gül', 'çiçek', 'kırmızı', 'romantik'],
    enabled: true,
    imageUrl: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 320">
        <path d="M140 132 C138 192 144 242 136 294" fill="none" stroke="#4D661F" stroke-width="5" stroke-linecap="round"/>
        <path d="M138 206 C106 184 82 192 78 214 C102 228 124 224 138 206 Z" fill="#7D963C" stroke="#455B19" stroke-width="2.5"/>
        <path d="M141 232 C172 212 196 220 198 242 C176 254 154 248 141 232 Z" fill="#6B832F" stroke="#455B19" stroke-width="2.5"/>
        <circle cx="140" cy="100" r="46" fill="#A92B2B" stroke="#6E1A1A" stroke-width="3"/>
        <path d="M114 98 C114 78 134 68 152 76 C168 84 168 112 150 122 C130 130 108 118 114 98 Z" fill="#C43B3B" stroke="#7E1E1E" stroke-width="2.5"/>
        <path d="M128 98 C128 88 142 84 150 92 C156 100 148 112 138 110 C130 108 128 102 128 98 Z" fill="#DC5858" stroke="#8A2222" stroke-width="2"/>
      </svg>
    `),
  },
  {
    id: 'lib-sun-hills',
    name: 'Akdeniz Tepeleri & Güneş',
    nameEn: 'Mediterranean Sun & Hills',
    nameFr: 'Soleil & Collines Méditerranéennes',
    category: 'Sanat',
    tags: ['güneş', 'tepe', 'doğa', 'boho', 'sanat'],
    enabled: true,
    imageUrl: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
        <rect x="44" y="34" width="212" height="232" rx="106" fill="#F2EBD9" stroke="#587223" stroke-width="4"/>
        <circle cx="150" cy="116" r="34" fill="#D98B48"/>
        <path d="M46 188 Q106 146 164 182 T254 176 L254 264 L46 264 Z" fill="#A8B872"/>
        <path d="M46 218 Q128 180 254 220 L254 264 L46 264 Z" fill="#587223"/>
      </svg>
    `),
  },
  {
    id: 'lib-coffee-sketch',
    name: 'Atölye Kahve Fincanı',
    nameEn: 'Artisan Espresso Cup',
    nameFr: 'Tasse Espresso Artisanale',
    category: 'Sanat',
    tags: ['kahve', 'espresso', 'sabah', 'kupa'],
    enabled: true,
    imageUrl: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
        <path d="M114 92 Q104 72 118 54 M150 86 Q140 64 154 46 M184 94 Q174 74 188 58" fill="none" stroke="#8A7248" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M78 118 H206 V186 A46 46 0 0 1 160 232 H124 A46 46 0 0 1 78 186 Z" fill="#FAF6EE" stroke="#303824" stroke-width="4.5"/>
        <path d="M206 136 H228 A22 22 0 0 1 228 180 H206" fill="none" stroke="#303824" stroke-width="4.5"/>
        <ellipse cx="142" cy="118" rx="64" ry="12" fill="#7D5836" stroke="#303824" stroke-width="4"/>
        <ellipse cx="144" cy="242" rx="92" ry="14" fill="#C9D29F" stroke="#587223" stroke-width="3.5"/>
      </svg>
    `),
  },
  {
    id: 'lib-heart-botanical',
    name: 'Botanik Kalp İllüstrasyonu',
    nameEn: 'Botanical Heart Illustration',
    nameFr: 'Cœur Botanique Illustré',
    category: 'Botanik',
    tags: ['kalp', 'sevgi', 'botanik', 'hediye'],
    enabled: true,
    imageUrl: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
        <path d="M150 248 C88 202 52 162 52 114 C52 78 80 54 112 54 C132 54 144 66 150 80 C156 66 168 54 188 54 C220 54 248 78 248 114 C248 162 212 202 150 248 Z" fill="#E8EDDA" stroke="#587223" stroke-width="4.5"/>
        <path d="M96 176 Q148 144 202 98" fill="none" stroke="#8A7248" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="122" cy="148" rx="16" ry="8" transform="rotate(-48 122 148)" fill="#7D973B"/>
        <ellipse cx="152" cy="152" rx="16" ry="8" transform="rotate(24 152 152)" fill="#587223"/>
        <ellipse cx="174" cy="114" rx="15" ry="7.5" transform="rotate(-38 174 114)" fill="#A4BA62"/>
      </svg>
    `),
  },
];
