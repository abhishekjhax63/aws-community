import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

const BUILDER_CENTER_URL = "https://builder.aws.com?inviteId=15d4b912-4c66-47ff-b4d8-ef37fac8f664";

type Block = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  stagger: number;
};

// Coordinates follow the supplied 1200 x 630 reference artwork.
const BLOCKS: Block[] = [
  { id: "top", x: 648, y: 84, width: 92, height: 92, color: "#c52ee5", stagger: 0 },
  { id: "center", x: 464, y: 176, width: 184, height: 184, color: "#d52dc8", stagger: 0.015 },
  { id: "inner", x: 740, y: 176, width: 92, height: 92, color: "#c42de5", stagger: 0.03 },
  { id: "lower", x: 188, y: 360, width: 276, height: 276, color: "linear-gradient(135deg, #f33a83 0%, #ed2d9d 55%, #d62bc4 100%)", stagger: 0.045 },
  { id: "right", x: 1016, y: 268, width: 184, height: 184, color: "#bc2be6", stagger: 0.06 },
];

function ReferenceArtwork() {
  return (
    <svg
      className="bc-artwork-base"
      viewBox="0 0 1200 630"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="AWS Builder Center artwork with a charcoal grid, AWS logo, five pink and purple blocks, and AWS Builder Center lettering"
    >
      <rect width="1200" height="630" fill="#171d27" />
      <g fill="none" stroke="#5a626e" strokeWidth="1">
        <path d="M188 0V630 M280 0V452 M372 0V452 M464 0V452 M556 0V452 M648 0V452 M740 0V452 M832 0V452 M924 0V452 M1016 0V452 M1108 0V452" />
        <path d="M0 176H1200 M0 268H1200 M0 360H1200 M0 452H1200 M96 176V630 M96 545H188" />
        <path d="M188 84H1200" />
      </g>
      <g fill="#fff">
        <text x="41" y="89" fontFamily="Arial, Helvetica, sans-serif" fontSize="48" fontWeight="600" letterSpacing="-3">aws</text>
      </g>
      <path
        d="M40 101c29 22 74 25 108 5 4-2 7 0 4 4-25 29-82 24-112-5-3-3-3-6 0-4Z"
        fill="#fff"
      />
      <path d="m143 108 10-2-4 10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <text
        x="604"
        y="562"
        fill="#f5f5f6"
        fontFamily="'JetBrains Mono', 'Courier New', monospace"
        fontSize="40"
        fontWeight="400"
        letterSpacing="0.3"
      >
        AWS Builder Center
      </text>
    </svg>
  );
}

function AnimatedBlock({
  block,
  progress,
  reduced,
  active,
}: {
  block: Block;
  progress: MotionValue<number>;
  reduced: boolean;
  active: boolean;
}) {
  const reveal = useTransform(
    progress,
    [0, 0.15 + block.stagger, 0.4, 0.6, 0.9, 1],
    [
      "inset(100% 0% 0% 0%)",
      "inset(100% 0% 0% 0%)",
      "inset(0% 0% 0% 0%)",
      "inset(0% 0% 0% 0%)",
      "inset(100% 0% 0% 0%)",
      "inset(100% 0% 0% 0%)",
    ],
  );
  const shinePosition = useTransform(progress, [0, 0.4, 0.44, 0.5, 0.56, 0.6, 1], ["120%", "120%", "100%", "50%", "0%", "-20%", "-20%"]);

  return (
    <>
      <motion.div
        className={`bc-art-block${active ? " is-active" : ""}`}
        aria-hidden="true"
        style={{
          left: `${(block.x / 1200) * 100}%`,
          top: `${(block.y / 630) * 100}%`,
          width: `${(block.width / 1200) * 100}%`,
          height: `${(block.height / 630) * 100}%`,
          background: block.color,
          clipPath: reduced ? "inset(0% 0% 0% 0%)" : reveal,
        }}
      />
      <motion.div
        className={`bc-art-block-shine${active ? " is-active" : ""}`}
        aria-hidden="true"
        style={{
          left: `${(block.x / 1200) * 100}%`,
          top: `${(block.y / 630) * 100}%`,
          width: `${(block.width / 1200) * 100}%`,
          height: `${(block.height / 630) * 100}%`,
          clipPath: reduced ? "inset(0% 0% 0% 0%)" : reveal,
          backgroundPositionX: reduced ? "120%" : shinePosition,
          display: reduced ? "none" : "block",
        }}
      />
    </>
  );
}

export default function BuilderCenterBanner() {
  const artworkRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const inView = useInView(artworkRef, { amount: 0.08 });
  const { scrollYProgress } = useScroll({
    target: artworkRef,
    offset: ["start end", "end start"],
  });
  const progress = scrollYProgress;

  return (
    <section className="bc-home-banner" id="builder-center" aria-label="AWS Builder Center">
      <div className="bc-artwork-frame" ref={artworkRef}>
        <ReferenceArtwork />
        {BLOCKS.map((block) => (
          <AnimatedBlock
            key={`${block.id}-fill`}
            block={block}
            progress={progress}
            reduced={Boolean(reduced)}
            active={inView}
          />
        ))}
      </div>
      <a
        className="bc-join-button"
        href={BUILDER_CENTER_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>Join Now</span>
        <ArrowUpRight size={18} aria-hidden="true" />
      </a>
    </section>
  );
}
