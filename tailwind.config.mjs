/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,ts,js}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', "system-ui", "-apple-system", "sans-serif"],
        display: ['"Instrument Serif"', "Georgia", "serif"],
      },
      colors: {
        // Bright cut-paper palette. Ink passes AA on every one of these.
        paper: { DEFAULT: "#FFF8EA", deep: "#D3EEF6", tint: "#FFFFFF" },
        ink: { DEFAULT: "#0E1733", soft: "#3A4562", mute: "#4A5573" },
        sea: { DEFAULT: "#6CC3D5", light: "#A6DEE8" },
        sun: "#FFD25E",
        warn: "#FFEDBE",
        leaf: "#A5D8AB",
      },
      borderRadius: { card: "20px" },
      boxShadow: {
        cut: "0 1px 0 rgba(14,23,51,.10), 0 3px 0 rgba(14,23,51,.06), 0 14px 22px -14px rgba(14,23,51,.45)",
        "cut-sm": "0 1px 0 rgba(14,23,51,.12), 0 6px 10px -6px rgba(14,23,51,.35)",
      },
      keyframes: {
        riseIn: { "0%": { transform: "translateY(14px)", opacity: "0" }, "100%": { transform: "none", opacity: "1" } },
        bob: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-3px)" } },
        drift: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-100px)" } },
        lay: { "0%": { opacity: "0", transform: "translateY(18px) rotate(-1.5deg)" }, "100%": { opacity: "1", transform: "none" } },
        ride: { "0%": { top: "0%" }, "100%": { top: "100%" } },
        draw: { "0%": { transform: "scaleY(0)" }, "100%": { transform: "scaleY(1)" } },
      },
      animation: {
        "rise-in": "riseIn .5s cubic-bezier(.2,.7,.2,1) both",
        bob: "bob 2.4s ease-in-out infinite",
        drift: "drift 14s linear infinite",
        lay: "lay .45s cubic-bezier(.2,.8,.2,1) calc(var(--i, 0) * 45ms) both",
        ride: "ride 1.4s cubic-bezier(.3,.7,.3,1) .35s both",
        draw: "draw .5s ease-out .2s both",
      },
    },
  },
  plugins: [],
};
