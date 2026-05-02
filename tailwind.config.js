/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#1E90FF",
        secondary: "#FF69B4",
        accent: "#32CD32",
        background: "#F5F5F5",
      light: {
        100: "#E0E0E0",
        200: "#C0C0C0",
        300: "#A0A0A0",
        400: "#808080"},
      dark : {
        100: "#2E2E2E",
        200: "#1C1C1C",
        300: "#0A0A0A",
        400: "#000000"}
      }
    },
  },
  plugins: [],
}
