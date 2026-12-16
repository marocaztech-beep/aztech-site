/** Same theme as the original site. */
module.exports = {
  content: ['./index.html', './admin/**/*.{html,js}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      colors: {
        brand: { blue: '#101012', light: '#29292D', orange: '#E5091B', silver: '#B7B9BE' }
      }
    }
  },
  plugins: []
};
