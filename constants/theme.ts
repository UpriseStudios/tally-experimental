
// --- Palettes --- //
const darkPalette = {
  navy: '#0D1117',
  charcoal: '#161B22',
  blueblack: '#010409',
  mint: '#50E3C2',
  purple: '#A855F7',
  pink: '#F472B6',
  white: '#FFFFFF',
  lightGray: '#E6EDF3',
  midGray: '#8B949E',
  darkGray: '#30363D',
  darkerGray: '#21262D',
};

const lightPalette = {
  white: '#FFFFFF',
  offWhite: '#F6F8FA',
  skyBlue: '#F0F6FC',
  mint: '#40C3A7', // Slightly darker mint for better contrast on light BG
  purple: '#A855F7',
  pink: '#F472B6',
  deepNavy: '#0D1117',
  slateGray: '#57606A',
  coolGray: '#8B949E',
  lightGray: '#D0D7DE',
};

// --- Shared Design Tokens --- //
const spacing = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
};

const radii = {
  sm: 8, md: 14, lg: 20,
};

const shadows = {
  subtle: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
};

const typography = {
  h1: { fontSize: 32, fontWeight: '800' },
  h2: { fontSize: 24, fontWeight: '700' },
  h3: { fontSize: 20, fontWeight: '600' },
  body: { fontSize: 16 },
  label: { fontSize: 14, fontWeight: '500' },
  caption: { fontSize: 12 },
};

// --- Theme Definitions --- //
export const darkTheme = {
  isDark: true,
  colors: {
    background: darkPalette.navy,
    primary: darkPalette.mint,
    card: 'rgba(22, 27, 34, 0.75)',
    cardBorder: 'rgba(255, 255, 255, 0.1)',
    text: darkPalette.lightGray,
    textSecondary: darkPalette.midGray,
    textMuted: darkPalette.darkGray,
    accentPurple: darkPalette.purple,
    accentPink: darkPalette.pink,
    charcoal: darkPalette.charcoal,
    darkerGray: darkPalette.darkerGray,
  },
  spacing, radii, shadows, typography,
  cardStyles: {
    backgroundColor: 'rgba(22, 27, 34, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: radii.md,
    backdropFilter: 'blur(20px)',
  }
};

export const lightTheme = {
  isDark: false,
  colors: {
    background: lightPalette.offWhite,
    primary: lightPalette.mint,
    card: 'rgba(255, 255, 255, 0.8)',
    cardBorder: 'rgba(0, 0, 0, 0.1)',
    text: lightPalette.deepNavy,
    textSecondary: lightPalette.slateGray,
    textMuted: lightPalette.coolGray,
    accentPurple: lightPalette.purple,
    accentPink: lightPalette.pink,
    charcoal: lightPalette.skyBlue,
    darkerGray: lightPalette.lightGray,
  },
  spacing, radii, shadows, typography,
  cardStyles: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    borderRadius: radii.md,
    backdropFilter: 'blur(20px)',
  }
};
