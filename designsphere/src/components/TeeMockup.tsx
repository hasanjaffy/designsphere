import React, { useId } from 'react';
import { getInkColorForBg } from '../utils/format';

interface TeeMockupProps {
  artworkKey: string;
  designName: string;
  shirtHex?: string;
  productType?: 'tshirt' | 'cap' | 'mug' | 'pillow';
  view?: 'front' | 'back' | 'closeup';
  className?: string;
}

function renderArtworkGraphic(
  artworkKey: string,
  designName: string,
  ink: { primary: string; secondary: string; subtle: string },
  uid: string
) {
  const isDarkShirt = ink.primary === '#FAF9F6';
  // Rich screenprint accent inks that pop cleanly against both dark & light cotton
  const vermilion = isDarkShirt ? '#F06A4E' : '#C8432B';
  const cobalt = isDarkShirt ? '#69A8E8' : '#23538A';
  const gold = isDarkShirt ? '#E6B95E' : '#B58322';
  const sage = isDarkShirt ? '#87B894' : '#3C6E4E';
  const plum = isDarkShirt ? '#C58BF2' : '#6A388F';

  switch (artworkKey) {
    case 'echo-sphere':
      return (
        <g>
          {/* Multi-tone orbital sphere with vermilion core */}
          <circle cx="200" cy="184" r="56" fill={vermilion} opacity="0.18" />
          <circle cx="200" cy="184" r="56" fill="none" stroke={ink.primary} strokeWidth="2.4" />
          <ellipse cx="200" cy="184" rx="56" ry="20" fill="none" stroke={vermilion} strokeWidth="2" transform="rotate(-24 200 184)" />
          <ellipse cx="200" cy="184" rx="56" ry="20" fill="none" stroke={cobalt} strokeWidth="1.8" transform="rotate(34 200 184)" />
          <ellipse cx="200" cy="184" rx="18" ry="56" fill="none" stroke={ink.primary} strokeWidth="1.5" />
          <circle cx="200" cy="184" r="10" fill={vermilion} />
          <text x="200" y="264" textAnchor="middle" fill={ink.primary} fontSize="15" fontWeight="700" letterSpacing="2.8" fontFamily="Archivo, sans-serif">
            ECHO STATE
          </text>
          <rect x="148" y="272" width="104" height="15" fill={vermilion} />
          <text x="200" y="282.5" textAnchor="middle" fill="#FAF9F6" fontSize="7.2" fontWeight="700" letterSpacing="2" fontFamily="JetBrains Mono, monospace">
            STUDIO EDITION // 01
          </text>
        </g>
      );

    case 'arch-disruption':
      return (
        <g>
          <text x="200" y="138" textAnchor="middle" fill={vermilion} fontSize="14.5" fontWeight="700" letterSpacing="2" fontFamily="Archivo, sans-serif">
            ARCHITECTURAL
          </text>
          <rect x="146" y="148" width="108" height="108" fill={cobalt} opacity="0.16" stroke={ink.primary} strokeWidth="1.6" />
          <path d="M152 174 L248 158 M152 206 L248 186 M152 238 L248 214" stroke={ink.primary} strokeWidth="5" opacity="0.85" />
          <path d="M174 152 L174 252 M208 152 L192 252 M228 152 L222 252" stroke={vermilion} strokeWidth="2.8" opacity="0.85" />
          <circle cx="222" cy="176" r="14" fill={gold} opacity="0.85" />
          <polygon points="150,248 192,220 192,252" fill={ink.primary} />
          <text x="200" y="276" textAnchor="middle" fill={ink.primary} fontSize="10" fontWeight="700" letterSpacing="2" fontFamily="Outfit, sans-serif">
            STRUCTURE / DISRUPTION
          </text>
          <text x="200" y="290" textAnchor="middle" fill={gold} fontSize="7" fontStyle="italic" letterSpacing="1.6" fontFamily="Playfair Display, serif">
            atelier monograph no. 02
          </text>
        </g>
      );

    case 'botanical-arch':
      return (
        <g>
          <path d="M164 264 L164 196 Q164 152 200 152 Q236 152 236 196 L236 264 Z" fill={gold} opacity="0.18" stroke={ink.primary} strokeWidth="1.8" />
          <path d="M175 264 L175 198 Q175 166 200 166 Q225 166 225 198 L225 264" fill="none" stroke={ink.primary} strokeWidth="1.2" />
          <circle cx="200" cy="186" r="12" fill={vermilion} opacity="0.78" />
          {/* Botanical sage stems & leaves */}
          <path d="M158 258 Q140 208 158 152" fill="none" stroke={sage} strokeWidth="2" />
          <path d="M154 224 Q134 214 138 200 Q151 204 154 224 Z" fill={sage} opacity="0.82" />
          <path d="M153 194 Q134 182 140 168 Q152 175 153 194 Z" fill={sage} opacity="0.82" />
          <path d="M242 258 Q260 208 242 154" fill="none" stroke={sage} strokeWidth="2" />
          <path d="M246 220 Q266 210 262 196 Q249 200 246 220 Z" fill={sage} opacity="0.82" />
          <text x="200" y="282" textAnchor="middle" fill={ink.primary} fontSize="10.5" fontStyle="italic" fontWeight="600" letterSpacing="1.4" fontFamily="Playfair Display, serif">
            Botanical Archive IV
          </text>
        </g>
      );

    case 'solstice-sun':
      return (
        <g>
          <defs>
            <linearGradient id={`sun-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={gold} />
              <stop offset="100%" stopColor={vermilion} />
            </linearGradient>
          </defs>
          <text x="200" y="146" textAnchor="middle" fill={ink.primary} fontSize="15" fontWeight="700" letterSpacing="3" fontFamily="Playfair Display, serif">
            SOLSTICE
          </text>
          <rect x="146" y="156" width="108" height="86" fill={cobalt} opacity="0.18" stroke={ink.primary} strokeWidth="2" />
          <circle cx="200" cy="202" r="24" fill={`url(#sun-${uid})`} />
          <line x1="146" y1="202" x2="254" y2="202" stroke={ink.primary} strokeWidth="2" />
          <path d="M150 218 Q174 208 198 218 T250 218" fill="none" stroke={cobalt} strokeWidth="2.4" />
          <path d="M150 230 Q174 220 198 230 T250 230" fill="none" stroke={ink.primary} strokeWidth="1.8" />
          <text x="200" y="262" textAnchor="middle" fill={vermilion} fontSize="9.5" fontWeight="700" letterSpacing="3.2" fontFamily="JetBrains Mono, monospace">
            HORIZON · 1978
          </text>
        </g>
      );

    case 'urban-architect':
      return (
        <g>
          <text x="200" y="144" textAnchor="middle" fill={ink.primary} fontSize="12" fontWeight="700" letterSpacing="2.4" fontFamily="Outfit, sans-serif">
            URBAN ARCHITECT
          </text>
          <rect x="148" y="156" width="104" height="84" fill={cobalt} opacity="0.14" stroke={cobalt} strokeWidth="1.8" />
          <rect x="183" y="156" width="34" height="28" fill={vermilion} opacity="0.82" />
          <rect x="148" y="212" width="35" height="28" fill={gold} opacity="0.8" />
          <line x1="183" y1="156" x2="183" y2="240" stroke={ink.primary} strokeWidth="1.4" />
          <line x1="217" y1="156" x2="217" y2="240" stroke={ink.primary} strokeWidth="1.4" />
          <line x1="148" y1="184" x2="252" y2="184" stroke={ink.primary} strokeWidth="1.4" />
          <line x1="148" y1="212" x2="252" y2="212" stroke={ink.primary} strokeWidth="1.4" />
          <text x="200" y="262" textAnchor="middle" fill={ink.primary} fontSize="13" fontWeight="700" letterSpacing="2" fontFamily="Archivo, sans-serif">
            FORM &amp; FLOW
          </text>
        </g>
      );

    case 'quiet-momentum':
      return (
        <g>
          <defs>
            <path id={`arc-${uid}`} d="M 142 184 A 58 58 0 0 1 258 184" />
          </defs>
          <circle cx="200" cy="198" r="50" fill="none" stroke={gold} strokeWidth="1.6" strokeDasharray="4 3" />
          <text fill={vermilion} fontSize="10.5" fontWeight="700" letterSpacing="2.8" fontFamily="Archivo, sans-serif">
            <textPath href={`#arc-${uid}`} startOffset="50%" textAnchor="middle">
              DELIBERATE MOMENTUM
            </textPath>
          </text>
          <text x="200" y="194" textAnchor="middle" fill={ink.primary} fontSize="17" fontStyle="italic" fontWeight="700" fontFamily="Playfair Display, serif">
            Build in Silence.
          </text>
          <text x="200" y="216" textAnchor="middle" fill={ink.primary} fontSize="11.5" fontWeight="700" letterSpacing="2.2" fontFamily="Outfit, sans-serif">
            MOVE WITH PURPOSE.
          </text>
          <rect x="166" y="230" width="68" height="3" fill={vermilion} />
          <text x="200" y="270" textAnchor="middle" fill={gold} fontSize="7.5" letterSpacing="2.4" fontFamily="JetBrains Mono, monospace">
            STUDIO PRINCIPLE NO. 01
          </text>
        </g>
      );

    case 'ctrl-z':
      return (
        <g>
          <rect x="140" y="152" width="120" height="96" rx="6" fill={cobalt} opacity="0.16" stroke={ink.primary} strokeWidth="1.8" />
          <rect x="140" y="152" width="120" height="22" rx="4" fill={ink.primary} />
          <circle cx="152" cy="163" r="3" fill={vermilion} />
          <circle cx="162" cy="163" r="3" fill={gold} />
          <circle cx="172" cy="163" r="3" fill={sage} />
          <text x="200" y="205" textAnchor="middle" fill={vermilion} fontSize="15" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            [ CTRL + Z ]
          </text>
          <text x="200" y="226" textAnchor="middle" fill={ink.primary} fontSize="9" fontWeight="600" letterSpacing="1.4" fontFamily="JetBrains Mono, monospace">
            UNDO LAST DECISION
          </text>
          <text x="200" y="268" textAnchor="middle" fill={gold} fontSize="7.5" fontStyle="italic" letterSpacing="1.2" fontFamily="Playfair Display, serif">
            real life edition · no autosave
          </text>
        </g>
      );

    case 'lunar-orbit':
      return (
        <g>
          <circle cx="200" cy="192" r="48" fill={cobalt} opacity="0.18" stroke={cobalt} strokeWidth="1.4" strokeDasharray="3 3" />
          <ellipse cx="200" cy="192" rx="64" ry="22" fill="none" stroke={gold} strokeWidth="1.8" transform="rotate(-18 200 192)" />
          <circle cx="200" cy="192" r="20" fill={gold} />
          <circle cx="208" cy="186" r="17" fill={isDarkShirt ? '#1B2335' : '#FAF9F6'} opacity="0.88" />
          <circle cx="150" cy="174" r="4.5" fill={vermilion} />
          <circle cx="248" cy="210" r="3.5" fill={cobalt} />
          <text x="200" y="262" textAnchor="middle" fill={ink.primary} fontSize="11.5" fontWeight="700" letterSpacing="2.4" fontFamily="JetBrains Mono, monospace">
            APOLLON ORBIT
          </text>
          <text x="200" y="277" textAnchor="middle" fill={gold} fontSize="7.5" letterSpacing="2" fontFamily="JetBrains Mono, monospace">
            LUNAR TELEMETRY · 04
          </text>
        </g>
      );

    case 'nocturne-owl':
      return (
        <g>
          <circle cx="200" cy="198" r="48" fill={plum} opacity="0.18" />
          <path d="M172 160 L188 176 L212 176 L228 160 L223 210 L200 248 L177 210 Z" fill="none" stroke={ink.primary} strokeWidth="2.2" />
          <circle cx="188" cy="192" r="9.5" fill={gold} opacity="0.9" stroke={ink.primary} strokeWidth="1.6" />
          <circle cx="212" cy="192" r="9.5" fill={gold} opacity="0.9" stroke={ink.primary} strokeWidth="1.6" />
          <circle cx="188" cy="192" r="3" fill="#141413" />
          <circle cx="212" cy="192" r="3" fill="#141413" />
          <polygon points="196,202 204,202 200,213" fill={vermilion} />
          <text x="200" y="272" textAnchor="middle" fill={ink.primary} fontSize="11" fontStyle="italic" fontWeight="600" letterSpacing="2" fontFamily="Playfair Display, serif">
            Nocturne Study
          </text>
        </g>
      );

    case 'shadow-study':
      return (
        <g>
          <circle cx="200" cy="188" r="42" fill={vermilion} opacity="0.85" />
          <circle cx="215" cy="182" r="32" fill={isDarkShirt ? '#141413' : '#FAF9F6'} />
          <polygon points="152,238 200,148 248,238" fill="none" stroke={ink.primary} strokeWidth="2.2" />
          <text x="200" y="264" textAnchor="middle" fill={ink.primary} fontSize="13" fontWeight="700" letterSpacing="2.8" fontFamily="Archivo, sans-serif">
            SHADOW STUDY
          </text>
          <text x="200" y="279" textAnchor="middle" fill={vermilion} fontSize="7.5" letterSpacing="2.2" fontFamily="JetBrains Mono, monospace">
            ECLIPSE SERIES // NO. 09
          </text>
        </g>
      );

    case 'alpine-contour':
      return (
        <g>
          <circle cx="200" cy="184" r="36" fill={gold} opacity="0.25" />
          <path d="M142 226 L176 172 L198 204 L224 158 L258 226 Z" fill={sage} opacity="0.4" stroke={ink.primary} strokeWidth="2" />
          <path d="M158 226 L186 186 L204 210 L228 176 L246 226" fill="none" stroke={ink.primary} strokeWidth="1.4" />
          <line x1="138" y1="236" x2="262" y2="236" stroke={vermilion} strokeWidth="2" />
          <text x="200" y="257" textAnchor="middle" fill={ink.primary} fontSize="11.5" fontWeight="700" letterSpacing="2.2" fontFamily="Outfit, sans-serif">
            ALTITUDE 3,420M
          </text>
          <text x="200" y="273" textAnchor="middle" fill={sage} fontSize="8" fontWeight="700" letterSpacing="2.2" fontFamily="JetBrains Mono, monospace">
            ALPINE TOPOGRAPHY
          </text>
        </g>
      );

    case 'analog-wave':
      return (
        <g>
          {[-42, -30, -18, -6, 6, 18, 30, 42].map((dx, i) => {
            const h = [26, 48, 70, 40, 82, 54, 34, 22][i];
            const barColor = i % 3 === 0 ? vermilion : i % 3 === 1 ? gold : cobalt;
            return <rect key={dx} x={200 + dx - 3.5} y={194 - h / 2} width="7" height={h} rx="3.5" fill={barColor} />;
          })}
          <text x="200" y="260" textAnchor="middle" fill={ink.primary} fontSize="11.5" fontWeight="700" letterSpacing="2.2" fontFamily="Outfit, sans-serif">
            ANALOG RESONANCE
          </text>
          <text x="200" y="275" textAnchor="middle" fill={gold} fontSize="8" letterSpacing="2.4" fontFamily="JetBrains Mono, monospace">
            33 RPM // STEREO HI-FI
          </text>
        </g>
      );

    case 'iso-quest':
      return (
        <g>
          <polygon points="200,150 248,176 248,226 200,252 152,226 152,176" fill={cobalt} opacity="0.2" stroke={ink.primary} strokeWidth="2" />
          <polygon points="200,150 248,176 200,202 152,176" fill={gold} opacity="0.45" />
          <polygon points="200,202 248,176 248,226 200,252" fill={vermilion} opacity="0.45" />
          <path d="M200 150 L200 202 L248 176 M200 202 L152 176 M200 202 L200 252" fill="none" stroke={ink.primary} strokeWidth="1.6" />
          <text x="200" y="273" textAnchor="middle" fill={ink.primary} fontSize="11" fontWeight="700" letterSpacing="2.2" fontFamily="JetBrains Mono, monospace">
            LEVEL ZERO // ISO
          </text>
        </g>
      );

    case 'kinetic-tempo':
      return (
        <g>
          <text x="200" y="166" textAnchor="middle" fill={ink.primary} fontSize="15.5" fontWeight="700" letterSpacing="1.8" fontFamily="Archivo, sans-serif">
            CONSISTENCY
          </text>
          <text x="200" y="188" textAnchor="middle" fill={vermilion} fontSize="11.5" fontStyle="italic" fontWeight="700" letterSpacing="3" fontFamily="Playfair Display, serif">
            over
          </text>
          <text x="200" y="212" textAnchor="middle" fill={ink.primary} fontSize="15.5" fontWeight="700" letterSpacing="1.8" fontFamily="Archivo, sans-serif">
            INTENSITY
          </text>
          <path d="M148 234 L176 234 L184 218 L194 248 L204 224 L212 234 L252 234" fill="none" stroke={vermilion} strokeWidth="2.5" />
          <text x="200" y="266" textAnchor="middle" fill={cobalt} fontSize="7.5" fontWeight="700" letterSpacing="2.2" fontFamily="JetBrains Mono, monospace">
            KINETIC TEMPO LAB
          </text>
        </g>
      );

    case 'meridian-travel':
      return (
        <g>
          <circle cx="200" cy="190" r="44" fill={cobalt} opacity="0.2" stroke={ink.primary} strokeWidth="1.8" />
          <ellipse cx="200" cy="190" rx="22" ry="44" fill="none" stroke={gold} strokeWidth="1.6" />
          <line x1="156" y1="190" x2="244" y2="190" stroke={vermilion} strokeWidth="1.8" />
          <line x1="162" y1="170" x2="238" y2="170" stroke={ink.subtle} strokeWidth="1.2" />
          <line x1="162" y1="210" x2="238" y2="210" stroke={ink.subtle} strokeWidth="1.2" />
          <text x="200" y="257" textAnchor="middle" fill={ink.primary} fontSize="12" fontWeight="700" letterSpacing="2.2" fontFamily="Playfair Display, serif">
            GLOBAL MERIDIAN
          </text>
          <text x="200" y="274" textAnchor="middle" fill={vermilion} fontSize="7.5" fontWeight="700" letterSpacing="2" fontFamily="JetBrains Mono, monospace">
            00° 00&apos; LON // TRANSIT
          </text>
        </g>
      );

    case 'summer-vibes':
      return (
        <g>
          <circle cx="200" cy="180" r="38" fill={gold} opacity="0.28" />
          <circle cx="200" cy="176" r="24" fill={gold} />
          <path d="M142 198 Q170 184 200 198 T258 198" fill="none" stroke={cobalt} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M148 212 Q176 200 202 212 T252 212" fill="none" stroke={vermilion} strokeWidth="3.5" strokeLinecap="round" />
          <text x="200" y="246" textAnchor="middle" fill={ink.primary} fontSize="16" fontWeight="800" letterSpacing="2" fontFamily="Archivo, sans-serif">
            SUMMER VIBES
          </text>
          <text x="200" y="264" textAnchor="middle" fill={cobalt} fontSize="8" fontWeight="700" letterSpacing="2.4" fontFamily="JetBrains Mono, monospace">
            SUNSHINE CLUB · EST. 1997
          </text>
        </g>
      );

    case 'live-bright':
      return (
        <g>
          <circle cx="200" cy="188" r="52" fill={vermilion} opacity="0.16" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="200"
              y1="142"
              x2="200"
              y2="130"
              stroke={gold}
              strokeWidth="2.6"
              strokeLinecap="round"
              transform={`rotate(${deg} 200 188)`}
            />
          ))}
          <text x="200" y="184" textAnchor="middle" fill={vermilion} fontSize="18" fontStyle="italic" fontWeight="700" fontFamily="Playfair Display, serif">
            Live Bright.
          </text>
          <rect x="150" y="196" width="100" height="22" rx="11" fill={cobalt} />
          <text x="200" y="210.5" textAnchor="middle" fill="#FAF9F6" fontSize="10" fontWeight="700" letterSpacing="2" fontFamily="Outfit, sans-serif">
            STAY TIMELESS
          </text>
          <text x="200" y="244" textAnchor="middle" fill={ink.secondary} fontSize="7.5" letterSpacing="2" fontFamily="JetBrains Mono, monospace">
            HERITAGE EDITION · USA
          </text>
        </g>
      );

    case 'family-always':
      return (
        <g>
          <circle cx="182" cy="184" r="30" fill={vermilion} opacity="0.28" stroke={vermilion} strokeWidth="2" />
          <circle cx="218" cy="184" r="30" fill={cobalt} opacity="0.28" stroke={cobalt} strokeWidth="2" />
          <circle cx="200" cy="164" r="26" fill={gold} opacity="0.32" stroke={gold} strokeWidth="2" />
          <text x="200" y="238" textAnchor="middle" fill={ink.primary} fontSize="14.5" fontWeight="700" letterSpacing="2.2" fontFamily="Archivo, sans-serif">
            COMMUNITY &amp; JOY
          </text>
          <text x="200" y="256" textAnchor="middle" fill={sage} fontSize="8.5" fontWeight="700" letterSpacing="2.6" fontFamily="JetBrains Mono, monospace">
            FAMILY ALWAYS · COAST TO COAST
          </text>
        </g>
      );

    case 'campus-horizon':
      return (
        <g>
          <defs>
            <path id={`campus-arc-${uid}`} d="M 140 190 A 62 62 0 0 1 260 190" />
          </defs>
          <text fill={cobalt} fontSize="12.5" fontWeight="800" letterSpacing="2.4" fontFamily="Archivo, sans-serif">
            <textPath href={`#campus-arc-${uid}`} startOffset="50%" textAnchor="middle">
              STAY CURIOUS
            </textPath>
          </text>
          <polygon points="154,230 200,164 246,230" fill={gold} opacity="0.35" stroke={ink.primary} strokeWidth="2" />
          <circle cx="200" cy="204" r="14" fill={vermilion} />
          <text x="200" y="256" textAnchor="middle" fill={ink.primary} fontSize="10" fontWeight="700" letterSpacing="2.4" fontFamily="Outfit, sans-serif">
            CREATE EVERY DAY
          </text>
          <text x="200" y="272" textAnchor="middle" fill={vermilion} fontSize="7.5" letterSpacing="2" fontFamily="JetBrains Mono, monospace">
            YOUTH STUDIO SERIES
          </text>
        </g>
      );

    case 'rising-sun-cap':
      return (
        <g>
          <circle cx="200" cy="198" r="46" fill={cobalt} opacity="0.22" stroke={ink.primary} strokeWidth="2.4" />
          <path d="M164 202 L236 202" stroke={ink.primary} strokeWidth="2.2" />
          <path d="M174 202 A 26 26 0 0 1 226 202 Z" fill={vermilion} />
          <circle cx="200" cy="186" r="10" fill={gold} />
          <path d="M168 214 Q184 207 200 214 T232 214" fill="none" stroke={sage} strokeWidth="2.4" />
          <text x="200" y="232" textAnchor="middle" fill={ink.primary} fontSize="9.5" fontWeight="800" letterSpacing="2.2" fontFamily="Archivo, sans-serif">
            RISING SUN
          </text>
        </g>
      );

    case 'morning-brew-mug':
      return (
        <g>
          <rect x="148" y="148" width="104" height="104" rx="14" fill={gold} opacity="0.22" stroke={ink.primary} strokeWidth="2" />
          <circle cx="184" cy="184" r="20" fill={vermilion} opacity="0.88" />
          <rect x="194" y="174" width="40" height="40" fill={cobalt} opacity="0.85" />
          <text x="200" y="236" textAnchor="middle" fill={ink.primary} fontSize="11.5" fontWeight="800" letterSpacing="1.8" fontFamily="Archivo, sans-serif">
            MORNING BREW
          </text>
          <text x="200" y="268" textAnchor="middle" fill={vermilion} fontSize="7.5" fontWeight="700" letterSpacing="2.2" fontFamily="JetBrains Mono, monospace">
            COFFEE &amp; DESIGN
          </text>
        </g>
      );

    case 'manifesto-type':
    default:
      return (
        <g>
          <rect x="148" y="144" width="104" height="106" fill="none" stroke={gold} strokeWidth="1.4" />
          <text x="200" y="176" textAnchor="middle" fill={ink.primary} fontSize="19" fontStyle="italic" fontWeight="700" fontFamily="Playfair Display, serif">
            Art That Speaks.
          </text>
          <rect x="156" y="192" width="88" height="22" fill={vermilion} />
          <text x="200" y="206.5" textAnchor="middle" fill="#FAF9F6" fontSize="11.5" fontWeight="700" letterSpacing="1.8" fontFamily="Archivo, sans-serif">
            STYLE THAT MOVES
          </text>
          <text x="200" y="236" textAnchor="middle" fill={ink.secondary} fontSize="7" letterSpacing="2.4" fontFamily="JetBrains Mono, monospace">
            {(designName || 'DESIGNSPHERE STUDIO').slice(0, 24)}
          </text>
        </g>
      );
  }
}

export function TeeMockup({
  artworkKey,
  designName,
  shirtHex = '#141413',
  productType = 'tshirt',
  view = 'front',
  className = '',
}: TeeMockupProps) {
  const uid = useId().replace(/:/g, '');
  const ink = getInkColorForBg(shirtHex);

  if (view === 'closeup') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden ${className}`}
        style={{ backgroundColor: shirtHex }}
      >
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.16) 1px, transparent 0)',
            backgroundSize: '5px 5px',
            backgroundPosition: '0 0, 2px 2px',
          }}
        />
        <svg viewBox="115 115 170 190" className="w-4/5 h-4/5 drop-shadow-sm">
          {renderArtworkGraphic(artworkKey, designName, ink, uid)}
        </svg>
      </div>
    );
  }

  if (productType === 'cap') {
    const brimColor = ink.primary === '#FAF9F6' ? '#141413' : '#1E314A';
    return (
      <div className={`relative flex items-center justify-center bg-[#EFECE5] overflow-hidden ${className}`}>
        <svg viewBox="0 0 400 440" className="w-full h-full max-h-full select-none" aria-label={`${designName} graphic cap mockup`}>
          <defs>
            <filter id={`cap-shadow-${uid}`} x="-15%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#141413" floodOpacity="0.18" />
            </filter>
            <linearGradient id={`cap-sheen-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
              <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
            </linearGradient>
          </defs>
          {/* Soft pedestal shadow */}
          <ellipse cx="200" cy="346" rx="124" ry="16" fill="#141413" opacity="0.1" />
          <g filter={`url(#cap-shadow-${uid})`}>
            {/* Top Crown Button */}
            <ellipse cx="200" cy="112" rx="10" ry="5" fill={brimColor} />
            {/* 6-Panel Structured Crown */}
            <path
              d="M 86 248 C 86 152, 134 114, 200 114 C 266 114, 314 152, 314 248 Q 200 232 86 248 Z"
              fill={shirtHex}
              stroke="rgba(0,0,0,0.16)"
              strokeWidth="1.4"
            />
            <path
              d="M 86 248 C 86 152, 134 114, 200 114 C 266 114, 314 152, 314 248 Q 200 232 86 248 Z"
              fill={`url(#cap-sheen-${uid})`}
            />
            {/* Panel Seam Stitching */}
            <path d="M 142 242 C 148 176, 174 134, 200 116" fill="none" stroke={ink.subtle} strokeWidth="1.1" strokeDasharray="3 2" opacity="0.55" />
            <path d="M 258 242 C 252 176, 226 134, 200 116" fill="none" stroke={ink.subtle} strokeWidth="1.1" strokeDasharray="3 2" opacity="0.55" />
            {/* Eyelets */}
            <circle cx="148" cy="158" r="3" fill="none" stroke={ink.subtle} strokeWidth="1.2" opacity="0.6" />
            <circle cx="252" cy="158" r="3" fill="none" stroke={ink.subtle} strokeWidth="1.2" opacity="0.6" />
            {/* Curved Contrast Visor / Brim */}
            <path
              d="M 84 247 Q 200 218 316 247 C 344 272, 338 308, 294 316 Q 200 296 106 316 C 62 308, 56 272, 84 247 Z"
              fill={brimColor}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="1.2"
            />
            {/* Visor Topstitching */}
            <path d="M 94 268 Q 200 245 306 268" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="4 3" />
            <path d="M 98 286 Q 200 264 302 286" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" strokeDasharray="4 3" />
          </g>
          {/* Embroidered Front Crown Graphic */}
          <g transform="translate(80, 62) scale(0.6)">
            {renderArtworkGraphic(artworkKey, designName, ink, uid)}
          </g>
        </svg>
      </div>
    );
  }

  if (productType === 'mug') {
    const insideColor = '#3B281E';
    return (
      <div className={`relative flex items-center justify-center bg-[#EFECE5] overflow-hidden ${className}`}>
        <svg viewBox="0 0 400 440" className="w-full h-full max-h-full select-none" aria-label={`${designName} ceramic mug mockup`}>
          <defs>
            <filter id={`mug-shadow-${uid}`} x="-15%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#141413" floodOpacity="0.16" />
            </filter>
            <linearGradient id={`mug-cyl-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
              <stop offset="28%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="68%" stopColor="#000000" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
            </linearGradient>
          </defs>
          {/* Natural Coaster Base */}
          <ellipse cx="195" cy="364" rx="112" ry="18" fill="#D5C7B2" stroke="rgba(0,0,0,0.08)" strokeWidth="1" />
          <g filter={`url(#mug-shadow-${uid})`}>
            {/* Ceramic Handle */}
            <path
              d="M 282 152 C 338 152, 344 274, 282 282"
              fill="none"
              stroke={shirtHex}
              strokeWidth="22"
              strokeLinecap="round"
            />
            <path
              d="M 282 152 C 338 152, 344 274, 282 282"
              fill="none"
              stroke="rgba(0,0,0,0.14)"
              strokeWidth="23"
              strokeLinecap="round"
              opacity="0.2"
            />
            {/* Mug Cylinder Body */}
            <path
              d="M 104 114 L 104 328 C 104 352, 286 352, 286 328 L 286 114 Z"
              fill={shirtHex}
              stroke="rgba(0,0,0,0.14)"
              strokeWidth="1.2"
            />
            <path
              d="M 104 114 L 104 328 C 104 352, 286 352, 286 328 L 286 114 Z"
              fill={`url(#mug-cyl-${uid})`}
            />
            {/* Top Rim & Coffee Interior */}
            <ellipse cx="195" cy="114" rx="91" ry="20" fill={shirtHex} stroke="rgba(0,0,0,0.14)" strokeWidth="1.2" />
            <ellipse cx="195" cy="115" rx="81" ry="15" fill={insideColor} opacity="0.88" />
            <ellipse cx="195" cy="118" rx="68" ry="10" fill="#5D3D2B" opacity="0.65" />
          </g>
          {/* Kiln-Fired Front Graphic */}
          <g transform="translate(23, 56) scale(0.86)">
            {renderArtworkGraphic(artworkKey, designName, ink, uid)}
          </g>
        </svg>
      </div>
    );
  }

  if (productType === 'pillow') {
    return (
      <div className={`relative flex items-center justify-center bg-[#EFECE5] overflow-hidden ${className}`}>
        <svg viewBox="0 0 400 440" className="w-full h-full max-h-full select-none" aria-label={`${designName} throw pillow mockup`}>
          <defs>
            <filter id={`pillow-shadow-${uid}`} x="-15%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="0" dy="16" stdDeviation="14" floodColor="#141413" floodOpacity="0.18" />
            </filter>
            <radialGradient id={`pillow-plump-${uid}`} cx="50%" cy="46%" r="58%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
              <stop offset="68%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
            </radialGradient>
          </defs>
          <ellipse cx="200" cy="368" rx="126" ry="14" fill="#141413" opacity="0.12" />
          <g filter={`url(#pillow-shadow-${uid})`}>
            {/* Plump Woven Cushion Silhouette */}
            <path
              d="M 74 88 Q 200 100 326 88 Q 312 220 326 352 Q 200 340 74 352 Q 88 220 74 88 Z"
              fill={shirtHex}
              stroke="rgba(0,0,0,0.16)"
              strokeWidth="1.4"
            />
            <path
              d="M 74 88 Q 200 100 326 88 Q 312 220 326 352 Q 200 340 74 352 Q 88 220 74 88 Z"
              fill={`url(#pillow-plump-${uid})`}
            />
            {/* Tailored Piping Border */}
            <path
              d="M 88 102 Q 200 112 312 102 Q 300 220 312 338 Q 200 328 88 338 Q 100 220 88 102 Z"
              fill="none"
              stroke={ink.subtle}
              strokeWidth="1.2"
              strokeDasharray="4 3"
              opacity="0.55"
            />
          </g>
          {/* Centered Cushion Artwork */}
          <g transform="translate(8, 18) scale(0.96)">
            {renderArtworkGraphic(artworkKey, designName, ink, uid)}
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center bg-[#EFECE5] overflow-hidden ${className}`}>
      <svg viewBox="0 0 400 440" className="w-full h-full max-h-full select-none" aria-label={`${designName} graphic t-shirt mockup`}>
        <defs>
          <filter id={`tee-shadow-${uid}`} x="-15%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#141413" floodOpacity="0.16" />
          </filter>
          <linearGradient id={`cotton-sheen-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.11" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        {/* T-Shirt Silhouette */}
        <g filter={`url(#tee-shadow-${uid})`}>
          <path
            d="M 145 58 C 165 76, 235 76, 255 58 L 304 72 L 358 142 L 314 176 L 288 144 L 288 386 L 112 386 L 112 144 L 86 176 L 42 142 L 96 72 Z"
            fill={shirtHex}
            stroke="rgba(0,0,0,0.14)"
            strokeWidth="1.2"
          />
          <path
            d="M 145 58 C 165 76, 235 76, 255 58 L 304 72 L 358 142 L 314 176 L 288 144 L 288 386 L 112 386 L 112 144 L 86 176 L 42 142 L 96 72 Z"
            fill={`url(#cotton-sheen-${uid})`}
          />
          {/* Collar Ribbing & Woven Neck Tag */}
          {view === 'front' ? (
            <>
              <path d="M 145 58 C 165 88, 235 88, 255 58" fill="none" stroke="rgba(128,128,128,0.42)" strokeWidth="6.5" />
              <path d="M 145 58 C 165 76, 235 76, 255 58" fill="#000000" opacity="0.2" />
              <rect x="184" y="69" width="32" height="10" rx="1" fill="#FAF9F6" opacity="0.88" />
              <text x="200" y="76" textAnchor="middle" fill="#141413" fontSize="4.2" fontWeight="700" letterSpacing="0.8" fontFamily="Archivo, sans-serif">
                DESIGNSPHERE
              </text>
            </>
          ) : (
            <path d="M 145 58 C 165 68, 235 68, 255 58" fill="none" stroke="rgba(128,128,128,0.38)" strokeWidth="5.5" />
          )}
          {/* Subtle Shoulder & Hem Stitching */}
          <line x1="114" y1="376" x2="286" y2="376" stroke={ink.subtle} strokeWidth="0.9" strokeDasharray="3 2" />
        </g>

        {/* Printed Artwork */}
        <g transform={view === 'back' ? 'translate(0, 4)' : 'translate(0, 10)'}>
          {renderArtworkGraphic(artworkKey, designName, ink, uid)}
        </g>
      </svg>
    </div>
  );
}
