/**
 * Beyza için tasarım tokenları (Tema & Buton Paleti).
 * Frontend bileşenlerinde doğrudan bu sabitleri veya globals.css içindeki
 * CSS değişkenlerini (--btn-*) kullanabilirsiniz.
 */
export const themeTokens = {
  buttons: {
    primary: '#00082D',
    primaryHover: '#0D1C4D',
    primaryActive: '#00105C',

    secondary: 'transparent',
    secondaryHover: '#15275A',

    text: '#F2F4FF',
    icon: '#B4B4B4',
    border: '#B4B4B4',

    disabled: '#273963',
    disabledText: '#B4B4B4',

    danger: '#E11D48',
    dangerHover: '#BE123C',

    focusRing: '#B4B4B4',
    radius: '12px',
  },
} as const;

export type ThemeTokens = typeof themeTokens;
