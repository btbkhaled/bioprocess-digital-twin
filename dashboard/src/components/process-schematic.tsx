export function ProcessSchematic({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "relative h-[210px] w-full" : "relative h-[280px] w-full"}>
      <svg viewBox="0 0 520 300" className="h-full w-full" role="img" aria-label="Stirred-tank bioreactor schematic with feed, air, impeller and sensors">
        <defs>
          <linearGradient id="vessel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e6f4ef" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#bfe3d8" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="liquid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0f766e" stopOpacity="0.22" />
          </linearGradient>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#0f766e" strokeOpacity="0.12" strokeWidth="1" />
          </pattern>
        </defs>

        {/* feed line */}
        <path d="M40 68 H120 V108" fill="none" stroke="#b45309" strokeWidth="2" strokeDasharray="5 4" />
        <circle cx="40" cy="68" r="10" fill="#fdf0dc" stroke="#b45309" strokeWidth="1.5" />
        <text x="40" y="72" textAnchor="middle" fontSize="9" fill="#b45309" fontWeight="700">S</text>
        <text x="66" y="58" fontSize="9" fill="#5b6f6b">glucose feed</text>

        {/* air line */}
        <path d="M40 236 H108 V206" fill="none" stroke="#0891b2" strokeWidth="2" strokeDasharray="3 4" />
        <circle cx="40" cy="236" r="10" fill="#e1f5f9" stroke="#0891b2" strokeWidth="1.5" />
        <text x="40" y="240" textAnchor="middle" fontSize="8" fill="#0891b2" fontWeight="700">air</text>

        {/* vessel */}
        <rect x="150" y="82" width="210" height="160" rx="26" fill="url(#vessel)" stroke="#0f766e" strokeWidth="2" />
        <rect x="150" y="150" width="210" height="92" rx="22" fill="url(#liquid)" />
        <rect x="150" y="150" width="210" height="92" fill="url(#hatch)" opacity="0.7" />
        <ellipse cx="255" cy="82" rx="105" ry="12" fill="#ffffff" fillOpacity="0.55" stroke="#0f766e" strokeWidth="2" />

        {/* impeller */}
        <line x1="255" y1="90" x2="255" y2="208" stroke="#0b1f24" strokeWidth="2.5" />
        <path d="M220 202 H290 M230 190 L280 214 M280 190 L230 214" stroke="#0b1f24" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="255" cy="208" r="5" fill="#0b1f24" />

        {/* bubbles */}
        <g fill="#2dd4bf" opacity="0.65">
          <circle cx="190" cy="206" r="3" />
          <circle cx="206" cy="184" r="2.2" />
          <circle cx="220" cy="198" r="2.6" />
          <circle cx="300" cy="194" r="2.3" />
          <circle cx="314" cy="176" r="3" />
          <circle cx="286" cy="210" r="2" />
          <circle cx="326" cy="204" r="2.5" />
        </g>

        {/* sensors */}
        <path d="M360 110 H410" stroke="#6d28d9" strokeWidth="1.8" />
        <circle cx="360" cy="110" r="4" fill="#6d28d9" />
        <rect x="410" y="96" width="62" height="28" rx="6" fill="#f3efff" stroke="#6d28d9" strokeWidth="1.2" />
        <text x="441" y="114" textAnchor="middle" fontSize="9" fill="#6d28d9" fontWeight="700">DO / pH</text>

        <path d="M360 176 H404" stroke="#0f766e" strokeWidth="1.8" strokeDasharray="3 3" />
        <circle cx="360" cy="176" r="4" fill="#0f766e" />
        <rect x="404" y="162" width="70" height="28" rx="6" fill="#e2f1ed" stroke="#0f766e" strokeWidth="1.2" />
        <text x="439" y="180" textAnchor="middle" fontSize="9" fill="#0f766e" fontWeight="700">off-gas</text>

        {/* harvest */}
        <path d="M360 226 H430 V262" fill="none" stroke="#64748b" strokeWidth="2" />
        <rect x="418" y="262" width="28" height="20" rx="4" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.2" />
        <text x="432" y="276" textAnchor="middle" fontSize="8" fill="#64748b" fontWeight="700">P</text>

        {/* labels */}
        <text x="255" y="64" textAnchor="middle" fontSize="10" fill="#0b1f24" fontWeight="700">stirred-tank bioreactor</text>
        <text x="255" y="126" textAnchor="middle" fontSize="9" fill="#5b6f6b">X · S · A · P · V</text>
        <text x="255" y="262" textAnchor="middle" fontSize="9" fill="#5b6f6b">2 L bench scale · 37 °C · pH 7</text>

        {/* state tags */}
        <g fontSize="8" fontWeight="700">
          <rect x="172" y="136" width="22" height="14" rx="4" fill="#ffffff" stroke="#0f766e" strokeOpacity="0.35" />
          <text x="183" y="146" textAnchor="middle" fill="#0f766e">X</text>
          <rect x="200" y="136" width="22" height="14" rx="4" fill="#ffffff" stroke="#b45309" strokeOpacity="0.35" />
          <text x="211" y="146" textAnchor="middle" fill="#b45309">S</text>
          <rect x="228" y="136" width="22" height="14" rx="4" fill="#ffffff" stroke="#b91c1c" strokeOpacity="0.35" />
          <text x="239" y="146" textAnchor="middle" fill="#b91c1c">A</text>
          <rect x="256" y="136" width="22" height="14" rx="4" fill="#ffffff" stroke="#6d28d9" strokeOpacity="0.35" />
          <text x="267" y="146" textAnchor="middle" fill="#6d28d9">P</text>
        </g>
      </svg>
    </div>
  );
}
