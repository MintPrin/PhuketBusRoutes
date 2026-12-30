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
        drift: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-120px)" } },
        pulseRing: { "0%": { boxShadow: "0 0 0 0 rgba(30,142,90,.55)" }, "100%": { boxShadow: "0 0 0 9px rgba(30,142,90,0)" } },
      },
      animation: {
        "rise-in": "riseIn .5s cubic-bezier(.2,.7,.2,1) both",
        bob: "bob 2.4s ease-in-out infinite",
        drift: "drift 9s linear infinite",
        "pulse-ring": "pulseRing 1.8s ease-out infinite",
      },
    },
  },
  plugins: [],
};
