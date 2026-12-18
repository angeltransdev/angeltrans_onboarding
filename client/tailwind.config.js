/** @type {import('tailwindcss').Config} */
// Design tokens. Brand red is for identity and the primary action only;
// success / warning / info / danger carry status, so the two are never confused.
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#141d23", soft: "#212c34", line: "#2f3b44", muted: "#a9b6bf" },
        brand: { DEFAULT: "#9e2029", dark: "#80171e", tint: "#fbeeee" },
        page: "#f5f7f8",
        subtle: "#f0f3f5",
        line: "#e1e6ea",
        field: "#87939c",
        fg: "#16212a",
        muted: "#54636f",
        success: { DEFAULT: "#1c7048", tint: "#e8f5ee" },
        warning: { DEFAULT: "#8a5a0b", tint: "#fdf3dc" },
        info: { DEFAULT: "#24608a", tint: "#e8f2f9" },
        danger: { DEFAULT: "#b42318", dark: "#912018", tint: "#fef3f2" },
      },
      fontFamily: {
        heading: ["'Manrope Variable'", "system-ui", "sans-serif"],
        sans: ["'Inter Variable'", "system-ui", "sans-serif"],
        doc: ["'Source Serif 4 Variable'", "Georgia", "serif"],
      },
      fontSize: {
        title: ["1.75rem", { lineHeight: "2.25rem", letterSpacing: "-0.015em", fontWeight: "700" }],
        "title-sm": ["1.5rem", { lineHeight: "2rem", letterSpacing: "-0.01em", fontWeight: "700" }],
        section: ["1.125rem", { lineHeight: "1.625rem", letterSpacing: "-0.005em", fontWeight: "700" }],
        card: ["1rem", { lineHeight: "1.5rem", fontWeight: "600" }],
        body: ["0.9375rem", { lineHeight: "1.5rem" }],
        sm: ["0.875rem", { lineHeight: "1.25rem" }],
        caption: ["0.8125rem", { lineHeight: "1.125rem" }],
        badge: ["0.75rem", { lineHeight: "1rem", fontWeight: "600" }],
        doc: ["1.0625rem", { lineHeight: "1.75rem" }],
        signature: ["1.5rem", { lineHeight: "2rem" }],
      },
      boxShadow: {
        panel: "0 1px 2px rgba(20,29,35,0.05)",
        float: "0 12px 32px rgba(20,29,35,0.16), 0 2px 6px rgba(20,29,35,0.08)",
      },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: { rise: "rise 160ms ease-out" },
    },
  },
  plugins: [],
};
