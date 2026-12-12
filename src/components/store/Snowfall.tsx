/**
 * Snow over the whole page.
 *
 * Pure CSS: a fixed field of flakes, each falling on its own clock. No
 * canvas, no JS loop, no scroll listener — it costs nothing after paint and
 * cannot stutter the page it is decorating.
 *
 * The flake positions are arithmetic rather than Math.random(), so the server
 * and the browser draw the same snow and hydration stays quiet. It sits under
 * the header and over nothing clickable (`pointer-events: none`), and the
 * whole field is hidden for anyone who has asked for less motion.
 */
const COUNT = 34;

const FLAKES = Array.from({ length: COUNT }, (_, i) => {
  // Two different step sizes over a prime-ish modulus scatter the flakes
  // across the width and across the clock without ever lining up into the
  // diagonal that an even spread would give.
  const left = ((i * 37) % 100) + ((i % 3) * 0.7);
  const size = 3 + ((i * 7) % 5); // 3–7px
  const duration = 11 + ((i * 13) % 9); // 11–19s
  const delay = -((i * 17) % 19); // negative: mid-fall at first paint
  const drift = ((i % 5) - 2) * 14; // -28–28px of sideways wander
  const fade = 0.45 + ((i * 11) % 5) / 10; // 0.45–0.85

  return { left, size, duration, delay, drift, fade };
});

export function Snowfall() {
  return (
    <div className="snow-field" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snow-flake"
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.fade,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ["--snow-drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
