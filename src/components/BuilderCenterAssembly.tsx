import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

/**
 * Signature Builder Center pixel assembly.
 *
 * A geometric composition of 10 square/rectangular pixel blocks tiles a perfect
 * 100x100 square with NO gaps and NO overlaps (the rectangles below partition
 * the square exactly). Each block samples a slice of ONE shared pink→magenta→
 * purple gradient, so as the blocks lock into place the gradient becomes
 * seamless across the whole artwork — the same "original asset, sliced, not
 * redrawn" idea behind the four-piece logo assembly.
 *
 * The timeline is driven entirely by real scroll progress (a sticky stage in a
 * 190vh section) so it is fully reversible: scrolling forward assembles the
 * blocks, scrolling backward returns them into the artwork. No autoplay, no
 * scroll hijacking, no opacity fades.
 *
 * Assembly completes at 0.62; the remaining scroll holds the finished artwork
 * while the pointer interaction and ambient sheen come online.
 */

type Block = {
  key: string;
  /** Final position + size, as a percentage of the square stage. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Disassembled state: horizontal/vertical travel, depth and rotation. */
  dx: number;
  dy: number;
  dz: number;
  rot: number;
};

// The ten rectangles below partition the square exactly (claim-checked):
//  a(0,0,20,30) b(20,0,40,30) c(0,30,60,30) d(0,60,30,40) e(30,60,30,40)
//  f(60,0,40,30) g(60,30,20,30) h(80,30,20,30) i(60,60,40,20) j(60,80,40,20)
const BLOCKS: Block[] = [
  { key: "a", x: 0, y: 0, w: 20, h: 30, dx: -26, dy: 74, dz: -320, rot: -13 },
  { key: "b", x: 20, y: 0, w: 40, h: 30, dx: 16, dy: 98, dz: -250, rot: 9 },
  { key: "c", x: 0, y: 30, w: 60, h: 30, dx: -32, dy: 122, dz: -430, rot: -7 },
  { key: "d", x: 0, y: 60, w: 30, h: 40, dx: 22, dy: 88, dz: -300, rot: 15 },
  { key: "e", x: 30, y: 60, w: 30, h: 40, dx: -15, dy: 132, dz: -370, rot: -11 },
  { key: "f", x: 60, y: 0, w: 40, h: 30, dx: 29, dy: 76, dz: -235, rot: 12 },
  { key: "g", x: 60, y: 30, w: 20, h: 30, dx: -21, dy: 108, dz: -410, rot: -15 },
  { key: "h", x: 80, y: 30, w: 20, h: 30, dx: 25, dy: 92, dz: -285, rot: 13 },
  { key: "i", x: 60, y: 60, w: 40, h: 20, dx: -28, dy: 124, dz: -345, rot: -9 },
  { key: "j", x: 60, y: 80, w: 40, h: 20, dx: 19, dy: 62, dz: -215, rot: 7 },
];

const ASSEMBLE_END = 0.62;

/** Each block carries the exact slice of the shared gradient it will occupy. */
function sliceStyle(block: Block): CSSProperties {
  return {
    left: `${block.x}%`,
    top: `${block.y}%`,
    width: `${block.w}%`,
    height: `${block.h}%`,
    backgroundSize: `${(100 / block.w) * 100}% ${(100 / block.h) * 100}%`,
    backgroundPosition: `${-(block.x / block.w) * 100}% ${-(block.y / block.h) * 100}%`,
  };
}

function PixelBlock({
  block,
  index,
  progress,
  simple,
}: {
  block: Block;
  index: number;
  progress: MotionValue<number>;
  simple: boolean;
}) {
  // A small stagger so the blocks land as a chain of clicks rather than a wall.
  const end = ASSEMBLE_END - (BLOCKS.length - 1 - index) * 0.028;
  const travel = simple ? 0.6 : 1;

  const x = useTransform(progress, [0, end], [`${block.dx * travel}%`, "0%"]);
  const y = useTransform(progress, [0, end], [`${block.dy * travel}%`, "0%"]);
  const z = useTransform(progress, [0, end], [simple ? block.dz * 0.5 : block.dz, 0]);
  const rotate = useTransform(progress, [0, end], [simple ? 0 : block.rot, 0]);
  const scale = useTransform(progress, [0, end], [0.9, 1]);
  // Depth cue: a heavier shadow while a tile is still in flight, gone at lock.
  const shadow = useTransform(progress, [0, end * 0.75, end], [0.5, 0.22, 0]);
  const boxShadow = useTransform(
    shadow,
    (v) => `0 ${Math.round(26 * v + 8)}px ${Math.round(48 * v + 12)}px rgba(4,6,16,${(0.5 * v + 0.12).toFixed(3)})`,
  );

  return (
    <div className="bc-block-slot" style={sliceStyle(block)}>
      <motion.div
        className="bc-block"
        style={{
          x,
          y,
          z,
          rotate,
          scale,
          boxShadow,
          transformPerspective: 900,
          backgroundImage: "var(--bc-gradient)",
        }}
      />
    </div>
  );
}

export default function BuilderCenterAssembly() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const reduce = useReducedMotion();
  const inView = useInView(sectionRef, { amount: 0.15 });

  // Simplify the choreography (no rotation, shorter travel) on small/touch
  // screens while keeping the signature assembly intact.
  const [simple, setSimple] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 720px), (hover: none)");
    const update = () => setSimple(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  // Pointer parallax — only once the artwork is assembled, desktop only.
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const tiltRaw = useTransform(pointerY, [-0.5, 0.5], [7, -7]);
  const panRaw = useTransform(pointerX, [-0.5, 0.5], [-9, 9]);
  const assembled = useTransform(progress, [ASSEMBLE_END - 0.05, ASSEMBLE_END + 0.05], [0, 1]);
  const tilt = useSpring(tiltRaw, { stiffness: 90, damping: 20 });
  const pan = useSpring(panRaw, { stiffness: 90, damping: 20 });
  const rotateX = useTransform([tilt, assembled], ([v, a]: number[]) => v * a);
  const rotateY = useTransform([pan, assembled], ([v, a]: number[]) => v * a);

  // The subtle pixel grid is revealed by a clip-path wipe as the artwork locks
  // (no opacity fade), and reverses on the way back up.
  const gridClip = useTransform(progress, [0.3, ASSEMBLE_END], ["inset(0 0 100% 0)", "inset(0 0 0% 0)"]);

  const showStatic = Boolean(reduce);
  const enablePointer = !reduce && !simple;

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!enablePointer || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function resetPointer() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <section
      className={`bc-assembly${inView ? " is-active" : ""}`}
      ref={sectionRef}
      aria-labelledby="bc-artwork-title"
    >
      <div className="bc-stage">
        <div className="bc-stage-head">
          <p className="eyebrow">THE BUILDER CENTER MARK</p>
          <h2 id="bc-artwork-title">
            AWS Builder Center<span>.</span>
          </h2>
          <p className="bc-stage-hint">
            {showStatic ? "Where builders become part of something bigger." : "Scroll to assemble the pixel mark"}
          </p>
        </div>

        <div
          className="bc-stage-frame"
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetPointer}
        >
          <div className="bc-stage-glow" aria-hidden="true" />
          <motion.div
            className="bc-stage-art"
            style={reduce ? undefined : { rotateX, rotateY, transformPerspective: 1200 }}
          >
            {BLOCKS.map((block, index) =>
              showStatic ? (
                <div className="bc-block-slot" key={block.key} style={sliceStyle(block)}>
                  <div className="bc-block" style={{ backgroundImage: "var(--bc-gradient)" }} />
                </div>
              ) : (
                <PixelBlock key={block.key} block={block} index={index} progress={progress} simple={simple} />
              ),
            )}
            <motion.div
              className="bc-block-grid"
              aria-hidden="true"
              style={reduce ? undefined : { clipPath: gridClip }}
            />
            <div className="bc-block-sheen" aria-hidden="true" />
          </motion.div>
          <span className="bc-sr-label">
            An abstract pink and purple pixel-block composition — the community’s Builder Center mark.
          </span>
        </div>
      </div>
    </section>
  );
}
