/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'Inter', 'sans-serif'],
        display: ['Orbitron', 'sans-serif'],
      },
      colors: {
        // Vibrant Neon Colors
        neonBlue: '#00f3ff',     // Bright Cyan/Blue
        neonPurple: '#bc13fe',   // Electric Purple
        neonCyan: '#0affff',     // Bright Cyan
        neonPink: '#ff00ff',     // Magenta/Pink
        electricGreen: '#39ff14',// Neon Green
        
        // Status Colors (Vibrant)
        neonGreen: '#00ff00',
        neonRed: '#ff003c',
        neonYellow: '#ffea00',
        
        // Deep Dark Theme
        primary: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#00f3ff', // Using neon blue as primary-500
          600: '#00cbe6',
          700: '#00a3cc',
          900: '#005980',
        },
        darkBg: '#050505', // Deep black
        darkCard: '#111111', // Very dark grey
        darkBorder: '#222222', // Dark border
      },
      boxShadow: {
        // True glowing neon shadows
        'neon-blue': '0 0 10px rgba(0, 243, 255, 0.5), 0 0 20px rgba(0, 243, 255, 0.3)',
        'neon-purple': '0 0 10px rgba(188, 19, 254, 0.5), 0 0 20px rgba(188, 19, 254, 0.3)',
        'neon-pink': '0 0 10px rgba(255, 0, 255, 0.5), 0 0 20px rgba(255, 0, 255, 0.3)',
        'neon-green': '0 0 10px rgba(0, 255, 0, 0.5), 0 0 20px rgba(0, 255, 0, 0.3)',
        'neon-red': '0 0 10px rgba(255, 0, 60, 0.5), 0 0 20px rgba(255, 0, 60, 0.3)',
        'neon-amber': '0 0 10px rgba(255, 234, 0, 0.5), 0 0 20px rgba(255, 234, 0, 0.3)',
      }
    },
  },
  plugins: [],
}
