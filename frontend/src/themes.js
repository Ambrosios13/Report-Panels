/**
 * Theme Engine — Mapeia nomes de temas para estilos visuais completos
 * Cada tema define cores, formas, gradientes, efeitos e tipografia
 */

export const THEMES = {
  'tech-modern': {
    name: 'Tech Modern',
    colors: {
      primary: '#3b82f6',
      secondary: '#8b5cf6',
      accent: '#10b981',
      background: '#0f172a',
      surface: 'rgba(30, 41, 59, 0.8)',
      surfaceHover: 'rgba(51, 65, 85, 0.9)',
      text: '#e2e8f0',
      textMuted: '#94a3b8',
      border: 'rgba(59, 130, 246, 0.2)',
    },
    cardStyle: {
      borderRadius: '16px',
      backdropFilter: 'blur(12px)',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
    buttonGradient: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
    glowEffect: true,
    animation: 'pulse-slow',
    tagBg: 'rgba(59, 130, 246, 0.15)',
    tagColor: '#93c5fd',
  },

  'corporate-clean': {
    name: 'Corporate Clean',
    colors: {
      primary: '#1e40af',
      secondary: '#64748b',
      accent: '#059669',
      background: '#f8fafc',
      surface: '#ffffff',
      surfaceHover: '#f1f5f9',
      text: '#1e293b',
      textMuted: '#64748b',
      border: '#e2e8f0',
    },
    cardStyle: {
      borderRadius: '8px',
      backdropFilter: 'none',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #1e40af 0%, #1e3a8a 100%)',
    buttonGradient: 'linear-gradient(90deg, #1e40af, #1d4ed8)',
    glowEffect: false,
    animation: 'fade-in',
    tagBg: '#dbeafe',
    tagColor: '#1e40af',
  },

  'creative-vibrant': {
    name: 'Creative Vibrant',
    colors: {
      primary: '#ec4899',
      secondary: '#f59e0b',
      accent: '#a855f7',
      background: '#0a0a0a',
      surface: 'rgba(20, 20, 30, 0.9)',
      surfaceHover: 'rgba(30, 30, 40, 0.95)',
      text: '#f8fafc',
      textMuted: '#a1a1aa',
      border: 'rgba(236, 72, 153, 0.3)',
    },
    cardStyle: {
      borderRadius: '24px',
      backdropFilter: 'blur(20px)',
      boxShadow: '0 10px 40px rgba(236, 72, 153, 0.2)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #ec4899 0%, #f59e0b 50%, #a855f7 100%)',
    buttonGradient: 'linear-gradient(90deg, #ec4899, #f59e0b)',
    glowEffect: true,
    animation: 'glow',
    tagBg: 'rgba(236, 72, 153, 0.2)',
    tagColor: '#f9a8d4',
  },

  'nature-organic': {
    name: 'Nature Organic',
    colors: {
      primary: '#10b981',
      secondary: '#84cc16',
      accent: '#06b6d4',
      background: '#0a0f0a',
      surface: 'rgba(15, 25, 15, 0.85)',
      surfaceHover: 'rgba(20, 35, 20, 0.9)',
      text: '#d1fae5',
      textMuted: '#6ee7b7',
      border: 'rgba(16, 185, 129, 0.25)',
    },
    cardStyle: {
      borderRadius: '20px',
      backdropFilter: 'blur(8px)',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(135deg, #10b981 0%, #84cc16 100%)',
    buttonGradient: 'linear-gradient(90deg, #10b981, #059669)',
    glowEffect: false,
    animation: 'float',
    tagBg: 'rgba(16, 185, 129, 0.15)',
    tagColor: '#6ee7b7',
  },

  'dark-premium': {
    name: 'Dark Premium',
    colors: {
      primary: '#d4af37',
      secondary: '#1f2937',
      accent: '#fbbf24',
      background: '#000000',
      surface: 'rgba(20, 20, 20, 0.95)',
      surfaceHover: 'rgba(30, 30, 30, 0.95)',
      text: '#f5f5f5',
      textMuted: '#9ca3af',
      border: 'rgba(212, 175, 55, 0.3)',
    },
    cardStyle: {
      borderRadius: '2px',
      backdropFilter: 'none',
      boxShadow: '0 2px 10px rgba(212, 175, 55, 0.1)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #d4af37 0%, #fbbf24 50%, #d4af37 100%)',
    buttonGradient: 'linear-gradient(90deg, #d4af37, #b8860b)',
    glowEffect: true,
    animation: 'shimmer',
    tagBg: 'rgba(212, 175, 55, 0.15)',
    tagColor: '#fbbf24',
  },

  'health-wellness': {
    name: 'Health Wellness',
    colors: {
      primary: '#06b6d4',
      secondary: '#3b82f6',
      accent: '#10b981',
      background: '#f0f9ff',
      surface: '#ffffff',
      surfaceHover: '#ecfeff',
      text: '#0c4a6e',
      textMuted: '#64748b',
      border: '#bae6fd',
    },
    cardStyle: {
      borderRadius: '20px',
      backdropFilter: 'blur(4px)',
      boxShadow: '0 4px 12px rgba(6, 182, 212, 0.1)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
    buttonGradient: 'linear-gradient(90deg, #06b6d4, #0284c7)',
    glowEffect: false,
    animation: 'float',
    tagBg: '#cffafe',
    tagColor: '#0891b2',
  },

  // TEMA PADRÃO (fallback)
  'default': {
    name: 'Default',
    colors: {
      primary: '#3b82f6',
      secondary: '#8b5cf6',
      accent: '#10b981',
      background: '#0f172a',
      surface: 'rgba(30, 41, 59, 0.8)',
      surfaceHover: 'rgba(51, 65, 85, 0.9)',
      text: '#e2e8f0',
      textMuted: '#94a3b8',
      border: 'rgba(59, 130, 246, 0.2)',
    },
    cardStyle: {
      borderRadius: '12px',
      backdropFilter: 'blur(8px)',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
    buttonGradient: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
    glowEffect: true,
    animation: 'fade-in',
    tagBg: 'rgba(59, 130, 246, 0.15)',
    tagColor: '#93c5fd',
  },
};

/**
 * Normaliza um nome de tema para a chave correta
 */
export function getThemeKey(themeName) {
  if (!themeName) return 'default';
  const key = themeName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  return THEMES[key] ? key : 'default';
}

/**
 * Recupera o objeto de tema completo
 */
export function getTheme(themeName) {
  const key = getThemeKey(themeName);
  return THEMES[key] || THEMES['default'];
}

/**
 * Gera CSS Variables baseado no tema
 */
export function getThemeCSSVariables(theme) {
  return `
    --theme-primary: ${theme.colors.primary};
    --theme-secondary: ${theme.colors.secondary};
    --theme-accent: ${theme.colors.accent};
    --theme-bg: ${theme.colors.background};
    --theme-surface: ${theme.colors.surface};
    --theme-surface-hover: ${theme.colors.surfaceHover};
    --theme-text: ${theme.colors.text};
    --theme-text-muted: ${theme.colors.textMuted};
    --theme-border: ${theme.colors.border};
    --theme-gradient: ${theme.headerGradient};
    --theme-btn-gradient: ${theme.buttonGradient};
    --theme-tag-bg: ${theme.tagBg};
    --theme-tag-color: ${theme.tagColor};
    --theme-radius: ${theme.cardStyle.borderRadius};
    --theme-blur: ${theme.cardStyle.backdropFilter};
    --theme-shadow: ${theme.cardStyle.boxShadow};
    --theme-glow: ${theme.glowEffect ? 'true' : 'false'};
  `;
}
