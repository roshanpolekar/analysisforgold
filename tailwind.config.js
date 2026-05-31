/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          900: "#090d16",
          800: "#0f1422",
          700: "#171e30",
          600: "#222a42",
        },
        gold: {
          500: "#d4af37",
          600: "#c5a028",
          700: "#aa841c",
        }
      },
    },
  },
  plugins: [],
}
