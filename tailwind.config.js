/** @type {import('tailwindcss').Config} */
module.exports = {
  // Los efectos hover: solo con ratón; en pantallas táctiles no se quedan pegados
  future: { hoverOnlyWhenSupported: true },
  content: ['./src/**/*.njk', './js/**/*.js'],
  theme: {
    extend: {
      screens: {
        menu: '1200px',        // desde aquí el menú completo cabe en una línea de la cabecera
        // móviles de poca altura: el primer bloque se compacta para que se vean los botones
        bajo: { raw: '(max-width: 767px) and (max-height: 740px)' },
      },
      colors: {
        // Paleta del rediseño (azul y naranja del logo)
        ink: '#0F1B2D',          // títulos y fondos oscuros
        body: '#334155',         // texto principal
        muted: '#566579',        // texto secundario
        surface: '#F6F8FB',      // fondo alterno
        line: '#E3E8EF',         // bordes
        primary: {
          DEFAULT: '#0B4A9E',    // botones y enlaces (8,4:1 con blanco)
          dark: '#083A7D',       // hover
        },
        accent: {
          DEFAULT: '#F28C28',    // botón de presupuesto (con texto ink: 7,3:1)
          dark: '#E07813',       // hover del botón de presupuesto
          text: '#C2410C',       // texto naranja sobre blanco (5,2:1)
        },
        sky: '#EAF1FA',          // azul muy claro para bandas suaves
      },
      fontFamily: {
        sans: ['"Hanken Grotesk"', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        prose: '65ch',
      },
    }
  }
};
