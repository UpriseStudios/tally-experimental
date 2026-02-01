
// Tally Midnight - The new design system for a premium, modern feel.

const palette = {
  // Primary Palette
  navy: '#0D1117',       // Deep, dark background
  charcoal: '#161B22',   // Slightly lighter for cards and surfaces
  blueblack: '#010409',

  // Accent Palette
  mint: '#50E3C2',       // Vibrant accent for CTAs, icons, and highlights
  purple: '#A855F7',     // Secondary accent for variety
  pink: '#F472B6',       // Tertiary accent

  // Greyscale
  white: '#FFFFFF',
  lightGray: '#E6EDF3',   // Primary text
  midGray: '#8B949E',     // Secondary text
  darkGray: '#30363D',    // Borders and dividers
  darkerGray: '#21262D',
};

export const theme = {
  colors: {
    background: palette.navy,
    primary: palette.mint,
    card: 'rgba(22, 27, 34, 0.8)', // Semi-transparent "glassmorphism" effect
    cardBorder: 'rgba(255, 255, 255, 0.1)',
    
    text: palette.lightGray,
    textSecondary: palette.midGray,
    textMuted: palette.darkGray,

    // Accents for charts, etc.
    accentPurple: palette.purple,
    accentPink: palette.pink,

    // Legacy for compatibility
    teal: palette.mint,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  typography: {
    h1: {
      fontSize: 32,
      fontWeight: '800',
      color: palette.lightGray,
    },
    h2: {
      fontSize: 24,
      fontWeight: '700',
      color: palette.lightGray,
    },
    h3: {
      fontSize: 20,
      fontWeight: '600',
      color: palette.lightGray,
    },
    body: {
      fontSize: 16,
      color: palette.midGray,
    },
    label: {
      fontSize: 14,
      fontWeight: '500',
      color: palette.midGray,
    },
    caption: {
      fontSize: 12,
      color: palette.darkGray,
    },
  },
  radii: {
    sm: 8,
    md: 14,
    lg: 20,
  },
  shadows: {
    subtle: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 5,
    },
  },
  // Re-usable styles for "glass" cards
  cardStyles: {
    backgroundColor: 'rgba(22, 27, 34, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 14, // Default border radius
    backdropFilter: 'blur(20px)', // For future web/visionOS compatibility
  }
};

export default theme;
