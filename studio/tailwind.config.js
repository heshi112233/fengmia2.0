/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans SC"', '"Microsoft YaHei"', '"PingFang SC"', 'sans-serif'],
        brush: ['"Ma Shan Zheng"', '"STXingkai"', '"KaiTi"', 'serif'],
        serif: ['"Noto Serif SC"', '"Songti SC"', '"SimSun"', 'serif'],
        condensed: ['"Oswald"', '"Arial Narrow"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
