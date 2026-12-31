/**
 * An original studio drawing of a black performance SUV in profile, used until a photo is uploaded.
 * It is not a photo of the vehicle, and carries no maker's marks. The lights brighten as savings grow.
 */
function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 372)`}>
      <circle r="76" fill="#040405" /><circle r="74" fill="none" stroke="#1b1d21" strokeWidth="2" />
      <circle r="58" fill="#0b0c0e" stroke="#3a3d44" strokeWidth="1.5" />
      <circle r="42" fill="#17181b" stroke="#26282d" strokeWidth="1" />
      <path d="M22 -36A42 42 0 0 1 41 9L30 7A31 31 0 0 0 16 -26Z" fill="#b3201c" /><path d="M24 -33A40 40 0 0 1 39 4" fill="none" stroke="#e2574c" strokeWidth="1.2" />
      {[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`rotate(${a + 10})`}><path d="M-6 -9L-13 -55H-3L0 -20L3 -55H13L6 -9Z" fill="#0a0b0d" stroke="#4a4d55" strokeWidth=".9" /></g>)}
      <circle r="11" fill="#101114" stroke="#5a5d66" strokeWidth="1" /><path d="M-58 0A58 58 0 0 1 0 -58" fill="none" stroke="#8d8f96" strokeWidth="1.6" opacity=".55" />
    </g>
  );
}
export function Beast({ light }: { light: number }) {
  return (
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" className="size-full" role="img" aria-label="Studio drawing of a black SUV in profile">
      <defs>
        <linearGradient id="b-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c2e34" /><stop offset=".22" stopColor="#141518" /><stop offset=".5" stopColor="#0b0c0e" /><stop offset=".62" stopColor="#1a1b1f" /><stop offset="1" stopColor="#050506" /></linearGradient>
        <linearGradient id="b-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a3d45" /><stop offset=".4" stopColor="#0d0e11" /><stop offset="1" stopColor="#050607" /></linearGradient>
        <linearGradient id="b-edge" x1="0" x2="1"><stop offset="0" stopColor="#c6a76b" stopOpacity="0" /><stop offset=".25" stopColor="#f2dfb6" /><stop offset=".8" stopColor="#c6a76b" stopOpacity=".7" /><stop offset="1" stopColor="#c6a76b" stopOpacity="0" /></linearGradient>
        <radialGradient id="b-studio" cx=".5" cy=".35" r=".7"><stop offset="0" stopColor="#26272b" /><stop offset=".55" stopColor="#0d0e10" /><stop offset="1" stopColor="#000" /></radialGradient>
        <radialGradient id="b-glow"><stop offset="0" stopColor="#fff1cf" stopOpacity=".9" /><stop offset=".3" stopColor="#e4c88e" stopOpacity=".3" /><stop offset="1" stopColor="#c6a76b" stopOpacity="0" /></radialGradient>
        <linearGradient id="b-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1b1e" /><stop offset="1" stopColor="#000" /></linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#b-studio)" />
      <rect x="250" y="34" width="700" height="7" rx="3.5" fill="#f4e9cf" opacity={0.12 + 0.25 * light} /><ellipse cx="600" cy="40" rx="470" ry="60" fill="url(#b-glow)" opacity=".16" />
      <rect y="440" width="1200" height="80" fill="url(#b-floor)" /><ellipse cx="590" cy="447" rx="440" ry="13" fill="#000" />
      {/* Body: tail on the left, nose on the right. */}
      <path d="M182 372C168 360 162 330 166 292C169 262 176 246 188 236L236 142C243 128 254 121 272 119C370 108 520 106 612 112C646 114 668 122 690 138L776 206C850 212 930 224 978 244C1004 255 1016 272 1018 300L1022 352C1022 368 1016 378 1002 380H962A84 84 0 0 0 794 380H436A84 84 0 0 0 268 380H206C196 380 188 378 182 372Z" fill="url(#b-body)" stroke="#2b2d33" strokeWidth="1.2" />
      <path d="M262 218L292 150C296 142 303 138 313 137C400 128 520 126 604 131C632 133 650 139 668 152L742 208C600 214 420 218 262 218Z" fill="url(#b-glass)" stroke="#33363d" strokeWidth="1.2" />
      <path d="M424 131L418 217M566 129L584 214" stroke="#08090a" strokeWidth="11" />
      <path d="M186 250C420 236 720 230 1004 262" fill="none" stroke="#5b5e67" strokeWidth="1.3" opacity=".7" /><path d="M432 336C560 330 680 330 794 338" fill="none" stroke="#3c3f46" strokeWidth="1.4" />
      <path d="M418 220C414 270 420 330 436 372M584 216C592 270 592 330 590 376M752 212C764 258 776 300 784 330" fill="none" stroke="#000" strokeWidth="2" opacity=".8" />
      <path d="M520 252h36M686 250h36" stroke="#4b4e56" strokeWidth="4" strokeLinecap="round" />
      <path d="M740 196C752 188 772 190 778 202L774 214C760 218 744 214 738 208Z" fill="#0c0d0f" stroke="#3c3f46" />
      <path d="M842 236C872 226 912 230 936 240M856 246C884 238 908 240 926 247" fill="none" stroke="#000" strokeWidth="3" opacity=".7" />
      <path d="M236 142C243 128 254 121 272 119C370 108 520 106 612 112C646 114 668 122 690 138L776 206C850 212 930 224 978 244" fill="none" stroke="url(#b-edge)" strokeWidth="2.6" opacity={0.6 + 0.4 * light} />
      <path d="M168 262C186 258 214 258 226 264L222 284C206 288 184 288 167 286Z" fill="#7d1512" stroke="#c43a31" strokeWidth=".8" style={{ opacity: 0.55 + 0.45 * light }} />
      <path d="M930 262C962 262 992 266 1012 278L1015 296C988 296 956 290 936 282Z" fill="#17181b" stroke="#6b6e77" />
      <g style={{ opacity: 0.35 + 0.65 * light }}><path d="M944 272L1008 283" stroke="#fff6df" strokeWidth="5" strokeLinecap="round" /><ellipse cx="1012" cy="284" rx="190" ry="96" fill="url(#b-glow)" /></g>
      <path d="M1004 316H1019L1021 352H994Z" fill="#050506" stroke="#25272c" /><path d="M448 378H786" stroke="#1f2126" strokeWidth="9" /><path d="M184 386H232" stroke="#6b6e77" strokeWidth="9" strokeLinecap="round" /><path d="M178 386h4" stroke="#17181b" strokeWidth="6" />
      <Wheel x={352} /><Wheel x={878} />
    </svg>
  );
}
