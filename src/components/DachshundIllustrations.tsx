import type { SVGProps } from 'react';

/**
 * Iconic elongated Dachshund mark used in branding, headers, and section anchors.
 */
export function DachshundMark({
  className = 'w-12 h-6',
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 120 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {/* Happy wagging tail */}
      <path
        d="M14 27C8.5 23.5 5.5 21 3.5 16.5"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      {/* Long Dachshund body + head + snout */}
      <path
        d="M14 29.5C14 23.5 19.2 19.5 26 19.5H68.5C73.8 19.5 78.2 16.4 80.5 11.6L82.5 7.4C84.5 3.3 89.3 1.4 93.7 2.8L108.5 7.4C111.5 8.3 113 11.4 112 14.3C111.1 17 108.4 18.6 105.6 18.1L97.5 16.8C95.8 23.1 91.2 28 84.8 30.2V45.5C84.8 48.3 82.6 50.5 79.8 50.5C77 50.5 74.8 48.3 74.8 45.5V37.2H33.5V45.5C33.5 48.3 31.3 50.5 28.5 50.5C25.7 50.5 23.5 48.3 23.5 45.5V36.8C17.8 35.8 14 33.4 14 29.5Z"
        fill="currentColor"
      />
      {/* Floppy ear */}
      <path
        d="M89.2 10.2C89.2 17.4 86.2 24.4 81.8 24.4C78.4 24.4 76.7 19.6 76.7 14.4C76.7 9.1 79.5 4.8 83.2 4.8C86.6 4.8 89.2 7.1 89.2 10.2Z"
        fill="var(--bg-canvas)"
        fillOpacity="0.28"
      />
      {/* Eye */}
      <circle cx="96.5" cy="9.2" r="2.2" fill="var(--bg-canvas)" />
      {/* Nose */}
      <circle cx="110.2" cy="11.4" r="2.6" fill="var(--text-primary)" />
    </svg>
  );
}

/**
 * Editorial cozy Dachshund illustration for onboarding & empty states.
 */
export function DachshundHeroIllustration({
  className = 'w-full max-w-[270px] h-auto',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 280 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Ilustração de um cachorro salsicha descansando em um tapete acolhedor"
    >
      {/* Warm rug / organic backdrop */}
      <ellipse
        cx="140"
        cy="126"
        rx="122"
        ry="18"
        fill="var(--accent-caramel-soft)"
      />
      <path
        d="M36 96C36 52 79 20 144 20C205 20 245 48 245 92C245 112 222 126 140 126C62 126 36 116 36 96Z"
        fill="var(--accent-terracotta-soft)"
        opacity="0.65"
      />

      {/* Botanical sage leaves */}
      <path
        d="M44 108C34 95 33 77 45 64C53 77 54 94 44 108Z"
        fill="var(--accent-sage)"
        opacity="0.85"
      />
      <path
        d="M55 112C53 98 60 85 73 79C75 93 68 106 55 112Z"
        fill="var(--accent-sage)"
        opacity="0.6"
      />

      {/* Dachshund shadow */}
      <ellipse cx="144" cy="122" rx="82" ry="7" fill="var(--text-primary)" opacity="0.1" />

      {/* Wagging tail */}
      <path
        d="M66 86C54 81 47 74 44 65"
        stroke="var(--accent-terracotta)"
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Back legs (behind) */}
      <rect x="85" y="96" width="13" height="24" rx="6.5" fill="var(--accent-terracotta-strong)" />
      <rect x="174" y="96" width="13" height="24" rx="6.5" fill="var(--accent-terracotta-strong)" />

      {/* Long torso + head */}
      <path
        d="M65 88C65 76 76 68 90 68H170C181 68 190 62 195 52L199 44C203 36 212 32 221 35L245 43C251 45 254 51 252 57C250 62 245 66 239 65L224 62C220 75 210 85 197 89V114C197 119 193 123 188 123C183 123 179 119 179 114V100H94V114C94 119 90 123 85 123C80 123 76 119 76 114V100C69 98 65 94 65 88Z"
        fill="var(--accent-terracotta)"
      />

      {/* Warm caramel chest & muzzle highlight */}
      <path
        d="M174 99C186 99 196 93 200 84C192 84 181 87 174 99Z"
        fill="var(--accent-caramel)"
        opacity="0.7"
      />

      {/* Sage collar */}
      <path
        d="M188 61L204 75"
        stroke="var(--accent-sage)"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle cx="204" cy="79" r="4" fill="var(--accent-caramel)" />

      {/* Long velvety floppy ear */}
      <path
        d="M210 47C210 61 204 74 196 74C189 74 186 65 186 55C186 45 192 38 199 38C206 38 210 41 210 47Z"
        fill="var(--accent-terracotta-strong)"
      />

      {/* Eye & cute nose */}
      <circle cx="222" cy="48" r="3.4" fill="var(--text-primary)" />
      <circle cx="223.2" cy="46.8" r="1.1" fill="#FFFFFF" />
      <ellipse cx="250" cy="51.5" rx="4.2" ry="3.4" fill="var(--text-primary)" />

      {/* Small floating heart */}
      <path
        d="M229 24C229 21.8 230.8 20 233 20C234.4 20 235.6 20.8 236.2 22C236.8 20.8 238 20 239.4 20C241.6 20 243.4 21.8 243.4 24C243.4 27.6 236.2 31.8 236.2 31.8C236.2 31.8 229 27.6 229 24Z"
        fill="var(--accent-terracotta)"
        opacity="0.85"
      />
    </svg>
  );
}
