/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#221c18",
        sand: "#f4ede1",
        clay: "#d98f5c",
        moss: "#47553f",
        berry: "#8c3b4a",
      },
      fontFamily: {
        sans: ["'Avenir Next'", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        panel: "0 20px 45px rgba(34, 28, 24, 0.12)",
      },
    },
  },
  plugins: [],
};
