/**
 * Theme Engine v2.0 — Motor de temas expandido com 20 estilos visuais
 * Cada tema define cores, formas, gradientes, efeitos e animações
 */

export const THEMES = {
  'tech-modern': {
    name: 'Tech Modern',
    description: 'Futurista com tons de azul e roxo',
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
      surfaceGlass: 'rgba(15, 23, 42, 0.6)',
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
    gridPattern: 'dots',
  },

  'corporate-clean': {
    name: 'Corporate Clean',
    description: 'Profissional e minimalista',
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
      surfaceGlass: 'rgba(255, 255, 255, 0.8)',
    },
    cardStyle: {
      borderRadius: '8px',
      backdropFilter: 'none',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #1e40af 0%, #1d4ed8 100%)',
    buttonGradient: 'linear-gradient(90deg, #1e40af, #1d4ed8)',
    glowEffect: false,
    animation: 'fade-in',
    tagBg: '#dbeafe',
    tagColor: '#1e40af',
    gridPattern: 'none',
  },

  'creative-vibrant': {
    name: 'Creative Vibrant',
    description: 'Criativo com cores vibrantes',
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
      surfaceGlass: 'rgba(10, 10, 10, 0.7)',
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
    gridPattern: 'gradients',
  },

  'nature-organic': {
    name: 'Nature Organic',
    description: 'Orgânico com tons verdes',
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
      surfaceGlass: 'rgba(10, 15, 10, 0.6)',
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
    gridPattern: 'leaves',
  },

  'dark-premium': {
    name: 'Dark Premium',
    description: 'Luxuoso dourado em preto',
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
      surfaceGlass: 'rgba(0, 0, 0, 0.7)',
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
    gridPattern: 'lines',
  },

  'health-wellness': {
    name: 'Health Wellness',
    description: 'Saúde com tons suaves',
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
      surfaceGlass: 'rgba(255, 255, 255, 0.8)',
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
    gridPattern: 'none',
  },

  'ocean-deep': {
    name: 'Ocean Deep',
    description: 'Profundezas do oceano',
    colors: {
      primary: '#0ea5e9',
      secondary: '#6366f1',
      accent: '#14b8a6',
      background: '#0c1421',
      surface: 'rgba(15, 25, 40, 0.9)',
      surfaceHover: 'rgba(25, 35, 55, 0.95)',
      text: '#e0f2fe',
      textMuted: '#64748b',
      border: 'rgba(14, 165, 233, 0.2)',
      surfaceGlass: 'rgba(12, 20, 33, 0.7)',
    },
    cardStyle: {
      borderRadius: '12px',
      backdropFilter: 'blur(16px)',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 50%, #06b6d4 100%)',
    buttonGradient: 'linear-gradient(90deg, #0284c7, #0ea5e9)',
    glowEffect: true,
    animation: 'wave',
    tagBg: 'rgba(14, 165, 233, 0.15)',
    tagColor: '#7dd3fc',
    gridPattern: 'waves',
  },

  'sunset-warm': {
    name: 'Sunset Warm',
    description: 'Tons quentes de pôr do sol',
    colors: {
      primary: '#f97316',
      secondary: '#ef4444',
      accent: '#f59e0b',
      background: '#1a0a0a',
      surface: 'rgba(30, 15, 15, 0.9)',
      surfaceHover: 'rgba(45, 20, 20, 0.95)',
      text: '#fef3c7',
      textMuted: '#a8a29e',
      border: 'rgba(249, 115, 22, 0.3)',
      surfaceGlass: 'rgba(26, 10, 10, 0.7)',
    },
    cardStyle: {
      borderRadius: '18px',
      backdropFilter: 'blur(12px)',
      boxShadow: '0 6px 24px rgba(239, 68, 68, 0.15)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #ea580c 0%, #ef4444 50%, #f59e0b 100%)',
    buttonGradient: 'linear-gradient(90deg, #ea580c, #ef4444)',
    glowEffect: true,
    animation: 'glow',
    tagBg: 'rgba(249, 115, 22, 0.2)',
    tagColor: '#fdba74',
    gridPattern: 'sunset',
  },

  'aurora-neon': {
    name: 'Aurora Neon',
    description: 'Aurora boreal com neons',
    colors: {
      primary: '#22d3ee',
      secondary: '#a78bfa',
      accent: '#34d399',
      background: '#020617',
      surface: 'rgba(5, 10, 25, 0.9)',
      surfaceHover: 'rgba(10, 20, 40, 0.95)',
      text: '#f0f9ff',
      textMuted: '#64748b',
      border: 'rgba(34, 211, 238, 0.25)',
      surfaceGlass: 'rgba(2, 6, 23, 0.7)',
    },
    cardStyle: {
      borderRadius: '14px',
      backdropFilter: 'blur(20px)',
      boxShadow: '0 0 20px rgba(34, 211, 238, 0.15), 0 8px 32px rgba(0, 0, 0, 0.5)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #06b6d4 0%, #8b5cf6 50%, #10b981 100%)',
    buttonGradient: 'linear-gradient(90deg, #22d3ee, #a78bfa)',
    glowEffect: true,
    animation: 'aurora',
    tagBg: 'rgba(34, 211, 238, 0.15)',
    tagColor: '#67e8f9',
    gridPattern: 'aurora',
  },

  'desert-sand': {
    name: 'Desert Sand',
    description: 'Tons de areia e terra',
    colors: {
      primary: '#d97706',
      secondary: '#92400e',
      accent: '#b45309',
      background: '#1c1610',
      surface: 'rgba(35, 28, 20, 0.9)',
      surfaceHover: 'rgba(50, 40, 30, 0.95)',
      text: '#fef3c7',
      textMuted: '#a8a29e',
      border: 'rgba(217, 119, 6, 0.25)',
      surfaceGlass: 'rgba(28, 22, 16, 0.7)',
    },
    cardStyle: {
      borderRadius: '10px',
      backdropFilter: 'blur(8px)',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #92400e 0%, #d97706 100%)',
    buttonGradient: 'linear-gradient(90deg, #b45309, #d97706)',
    glowEffect: false,
    animation: 'fade-in',
    tagBg: 'rgba(217, 119, 6, 0.15)',
    tagColor: '#fbbf24',
    gridPattern: 'sand',
  },

  'arctic-ice': {
    name: 'Arctic Ice',
    description: 'Gelado com tons de azul claro',
    colors: {
      primary: '#67e8f9',
      secondary: '#93c5fd',
      accent: '#a5b4fc',
      background: '#0a1628',
      surface: 'rgba(20, 35, 60, 0.85)',
      surfaceHover: 'rgba(30, 50, 80, 0.9)',
      text: '#e0f2fe',
      textMuted: '#94a3b8',
      border: 'rgba(103, 232, 249, 0.2)',
      surfaceGlass: 'rgba(10, 22, 40, 0.6)',
    },
    cardStyle: {
      borderRadius: '22px',
      backdropFilter: 'blur(16px)',
      boxShadow: '0 4px 20px rgba(103, 232, 249, 0.1)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(135deg, #0891b2 0%, #67e8f9 50%, #a5b4fc 100%)',
    buttonGradient: 'linear-gradient(90deg, #06b6d4, #67e8f9)',
    glowEffect: true,
    animation: 'float',
    tagBg: 'rgba(103, 232, 249, 0.12)',
    tagColor: '#cffafe',
    gridPattern: 'ice',
  },

  'midnight': {
    name: 'Midnight',
    description: 'Misterioso com roxo profundo',
    colors: {
      primary: '#8b5cf6',
      secondary: '#6d28d9',
      accent: '#c084fc',
      background: '#0a0014',
      surface: 'rgba(15, 5, 30, 0.9)',
      surfaceHover: 'rgba(25, 10, 45, 0.95)',
      text: '#ede9fe',
      textMuted: '#7c7c93',
      border: 'rgba(139, 92, 246, 0.25)',
      surfaceGlass: 'rgba(10, 0, 20, 0.7)',
    },
    cardStyle: {
      borderRadius: '16px',
      backdropFilter: 'blur(14px)',
      boxShadow: '0 8px 32px rgba(139, 92, 246, 0.15)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(135deg, #5b21b6 0%, #8b5cf6 50%, #a855f7 100%)',
    buttonGradient: 'linear-gradient(90deg, #7c3aed, #8b5cf6)',
    glowEffect: true,
    animation: 'pulse-slow',
    tagBg: 'rgba(139, 92, 246, 0.2)',
    tagColor: '#ddd6fe',
    gridPattern: 'stars',
  },

  'vintage': {
    name: 'Vintage',
    description: 'Clássico com tons sépia',
    colors: {
      primary: '#b45309',
      secondary: '#78350f',
      accent: '#a16207',
      background: '#1a1409',
      surface: 'rgba(30, 24, 14, 0.9)',
      surfaceHover: 'rgba(45, 36, 20, 0.95)',
      text: '#fef3c7',
      textMuted: '#a89060',
      border: 'rgba(180, 83, 9, 0.3)',
      surfaceGlass: 'rgba(26, 20, 9, 0.7)',
    },
    cardStyle: {
      borderRadius: '4px',
      backdropFilter: 'none',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
      borderWidth: '2px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #78350f 0%, #92400e 50%, #b45309 100%)',
    buttonGradient: 'linear-gradient(90deg, #92400e, #b45309)',
    glowEffect: false,
    animation: 'fade-in',
    tagBg: 'rgba(180, 83, 9, 0.2)',
    tagColor: '#fbbf24',
    gridPattern: 'vintage',
  },

  'pastel': {
    name: 'Pastel',
    description: 'Suave com cores pastel',
    colors: {
      primary: '#f472b6',
      secondary: '#a78bfa',
      accent: '#6ee7b7',
      background: '#faf5ff',
      surface: '#ffffff',
      surfaceHover: '#fdf2f8',
      text: '#44403c',
      textMuted: '#a8a29e',
      border: '#e9d5ff',
      surfaceGlass: 'rgba(255, 255, 255, 0.8)',
    },
    cardStyle: {
      borderRadius: '24px',
      backdropFilter: 'blur(8px)',
      boxShadow: '0 4px 16px rgba(244, 114, 182, 0.1)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #f9a8d4 0%, #c4b5fd 50%, #6ee7b7 100%)',
    buttonGradient: 'linear-gradient(90deg, #f472b6, #a78bfa)',
    glowEffect: false,
    animation: 'float',
    tagBg: '#fce7f3',
    tagColor: '#db2777',
    gridPattern: 'pastel',
  },

  'mono': {
    name: 'Mono',
    description: 'Monocromático minimalista',
    colors: {
      primary: '#ffffff',
      secondary: '#a1a1aa',
      accent: '#d4d4d8',
      background: '#09090b',
      surface: 'rgba(24, 24, 27, 0.8)',
      surfaceHover: 'rgba(39, 39, 42, 0.9)',
      text: '#fafafa',
      textMuted: '#71717a',
      border: 'rgba(255, 255, 255, 0.1)',
      surfaceGlass: 'rgba(9, 9, 11, 0.7)',
    },
    cardStyle: {
      borderRadius: '2px',
      backdropFilter: 'none',
      boxShadow: 'none',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #71717a 0%, #d4d4d8 100%)',
    buttonGradient: 'linear-gradient(90deg, #52525b, #71717a)',
    glowEffect: false,
    animation: 'fade-in',
    tagBg: 'rgba(255, 255, 255, 0.1)',
    tagColor: '#ffffff',
    gridPattern: 'grid',
  },

  'neon-dark': {
    name: 'Neon Dark',
    description: 'Cyberpunk com neon rosa/ciano',
    colors: {
      primary: '#ff006e',
      secondary: '#00f5d4',
      accent: '#fee440',
      background: '#0d0015',
      surface: 'rgba(15, 5, 25, 0.9)',
      surfaceHover: 'rgba(25, 10, 40, 0.95)',
      text: '#ffffff',
      textMuted: '#71717a',
      border: 'rgba(255, 0, 110, 0.4)',
      surfaceGlass: 'rgba(13, 0, 21, 0.7)',
    },
    cardStyle: {
      borderRadius: '0px',
      backdropFilter: 'blur(4px)',
      boxShadow: '0 0 15px rgba(255, 0, 110, 0.3), 0 4px 20px rgba(0, 0, 0, 0.6)',
      borderWidth: '2px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #ff006e 0%, #00f5d4 100%)',
    buttonGradient: 'linear-gradient(90deg, #ff006e, #8338ec)',
    glowEffect: true,
    animation: 'neon',
    tagBg: 'rgba(255, 0, 110, 0.2)',
    tagColor: '#ff70b8',
    gridPattern: 'neon',
  },

  'retro': {
    name: 'Retro',
    description: 'Anos 80 com cores saturadas',
    colors: {
      primary: '#ff6b35',
      secondary: '#f7c59f',
      accent: '#7b2d8e',
      background: '#1a0a1a',
      surface: 'rgba(30, 15, 30, 0.9)',
      surfaceHover: 'rgba(45, 20, 45, 0.95)',
      text: '#ffd700',
      textMuted: '#cc88aa',
      border: 'rgba(255, 107, 53, 0.4)',
      surfaceGlass: 'rgba(26, 10, 26, 0.7)',
    },
    cardStyle: {
      borderRadius: '8px',
      backdropFilter: 'none',
      boxShadow: '4px 4px 0px #7b2d8e',
      borderWidth: '2px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #ff6b35 0%, #f7c59f 50%, #7b2d8e 100%)',
    buttonGradient: 'linear-gradient(90deg, #ff6b35, #f72585)',
    glowEffect: false,
    animation: 'slide',
    tagBg: 'rgba(255, 107, 53, 0.3)',
    tagColor: '#ffd700',
    gridPattern: 'retro',
  },

  'forest': {
    name: 'Forest',
    description: 'Floresta com verdes profundos',
    colors: {
      primary: '#22c55e',
      secondary: '#166534',
      accent: '#84cc16',
      background: '#050a05',
      surface: 'rgba(10, 20, 10, 0.9)',
      surfaceHover: 'rgba(15, 30, 15, 0.95)',
      text: '#dcfce7',
      textMuted: '#4ade80',
      border: 'rgba(34, 197, 94, 0.2)',
      surfaceGlass: 'rgba(5, 10, 5, 0.7)',
    },
    cardStyle: {
      borderRadius: '12px',
      backdropFilter: 'blur(10px)',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(135deg, #14532d 0%, #16a34a 50%, #84cc16 100%)',
    buttonGradient: 'linear-gradient(90deg, #15803d, #22c55e)',
    glowEffect: false,
    animation: 'float',
    tagBg: 'rgba(34, 197, 94, 0.15)',
    tagColor: '#86efac',
    gridPattern: 'forest',
  },

  'galaxy': {
    name: 'Galaxy',
    description: 'Espaço com tons cósmicos',
    colors: {
      primary: '#d946ef',
      secondary: '#6366f1',
      accent: '#f472b6',
      background: '#050010',
      surface: 'rgba(10, 5, 25, 0.9)',
      surfaceHover: 'rgba(20, 10, 40, 0.95)',
      text: '#f5e6ff',
      textMuted: '#7777a0',
      border: 'rgba(217, 70, 239, 0.25)',
      surfaceGlass: 'rgba(5, 0, 16, 0.7)',
    },
    cardStyle: {
      borderRadius: '18px',
      backdropFilter: 'blur(18px)',
      boxShadow: '0 8px 32px rgba(217, 70, 239, 0.15), 0 0 60px rgba(99, 102, 241, 0.1)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #4c1d95 0%, #7c3aed 30%, #d946ef 60%, #f472b6 100%)',
    buttonGradient: 'linear-gradient(90deg, #7c3aed, #d946ef)',
    glowEffect: true,
    animation: 'galaxy',
    tagBg: 'rgba(217, 70, 239, 0.15)',
    tagColor: '#f0abfc',
    gridPattern: 'galaxy',
  },

  'cyberpunk': {
    name: 'Cyberpunk',
    description: 'Futurístico com alto contraste',
    colors: {
      primary: '#00ff41',
      secondary: '#ff003c',
      accent: '#00d4ff',
      background: '#0a0a0a',
      surface: 'rgba(5, 5, 5, 0.95)',
      surfaceHover: 'rgba(15, 15, 15, 0.95)',
      text: '#00ff41',
      textMuted: '#444444',
      border: 'rgba(0, 255, 65, 0.3)',
      surfaceGlass: 'rgba(10, 10, 10, 0.8)',
    },
    cardStyle: {
      borderRadius: '0px',
      backdropFilter: 'none',
      boxShadow: '0 0 10px rgba(0, 255, 65, 0.2), inset 0 0 20px rgba(0, 255, 65, 0.05)',
      borderWidth: '1px',
      borderStyle: 'solid',
    },
    headerGradient: 'linear-gradient(90deg, #00ff41 0%, #00d4ff 50%, #ff003c 100%)',
    buttonGradient: 'linear-gradient(90deg, #00ff41, #00d4ff)',
    glowEffect: true,
    animation: 'matrix',
    tagBg: 'rgba(0, 255, 65, 0.15)',
    tagColor: '#00ff41',
    gridPattern: 'matrix',
  },

  'terracotta': {
    name: 'Terracotta',
    description: 'Tons terrosos quentes',
    colors: { primary: '#c2410c', secondary: '#a16207', accent: '#b91c1c', background: '#1c1210', surface: 'rgba(35, 24, 18, 0.9)', surfaceHover: 'rgba(50, 35, 25, 0.95)', text: '#fef2e8', textMuted: '#c4a882', border: 'rgba(194, 65, 12, 0.25)', surfaceGlass: 'rgba(28, 18, 16, 0.7)' },
    cardStyle: { borderRadius: '10px', backdropFilter: 'blur(8px)', boxShadow: '0 4px 16px rgba(0,0,0,0.3)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #9a3412 0%, #c2410c 50%, #ea580c 100%)',
    buttonGradient: 'linear-gradient(90deg, #c2410c, #ea580c)', glowEffect: false, animation: 'fade-in', tagBg: 'rgba(194, 65, 12, 0.2)', tagColor: '#fb923c', gridPattern: 'sand',
  },

  'lavender-mist': {
    name: 'Lavender Mist',
    description: 'Lavanda suave e elegante',
    colors: { primary: '#7c3aed', secondary: '#a78bfa', accent: '#c084fc', background: '#f5f3ff', surface: '#ffffff', surfaceHover: '#ede9fe', text: '#1e1b4b', textMuted: '#6b7280', border: '#ddd6fe', surfaceGlass: 'rgba(255,255,255,0.8)' },
    cardStyle: { borderRadius: '18px', backdropFilter: 'blur(8px)', boxShadow: '0 4px 16px rgba(124, 58, 237, 0.08)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(135deg, #7c3aed 0%, #a78bfa 100%)',
    buttonGradient: 'linear-gradient(90deg, #7c3aed, #a78bfa)', glowEffect: false, animation: 'float', tagBg: '#ede9fe', tagColor: '#6d28d9', gridPattern: 'pastel',
  },

  'cherry-blossom': {
    name: 'Cherry Blossom',
    description: 'Rosa suave inspirado em sakura',
    colors: { primary: '#ec4899', secondary: '#f9a8d4', accent: '#be185d', background: '#fff1f2', surface: '#ffffff', surfaceHover: '#fce7f3', text: '#1f2937', textMuted: '#9ca3af', border: '#fecdd3', surfaceGlass: 'rgba(255,255,255,0.8)' },
    cardStyle: { borderRadius: '20px', backdropFilter: 'blur(6px)', boxShadow: '0 4px 12px rgba(236, 72, 153, 0.08)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(135deg, #ec4899 0%, #f9a8d4 100%)',
    buttonGradient: 'linear-gradient(90deg, #ec4899, #f472b6)', glowEffect: false, animation: 'float', tagBg: '#fce7f3', tagColor: '#be185d', gridPattern: 'pastel',
  },

  'emerald-night': {
    name: 'Emerald Night',
    description: 'Esmeralda em fundo escuro',
    colors: { primary: '#10b981', secondary: '#059669', accent: '#34d399', background: '#021a0f', surface: 'rgba(5, 30, 18, 0.9)', surfaceHover: 'rgba(10, 45, 25, 0.95)', text: '#d1fae5', textMuted: '#6ee7b7', border: 'rgba(16, 185, 129, 0.2)', surfaceGlass: 'rgba(2, 26, 15, 0.7)' },
    cardStyle: { borderRadius: '14px', backdropFilter: 'blur(14px)', boxShadow: '0 8px 32px rgba(16, 185, 129, 0.12)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(135deg, #047857 0%, #10b981 50%, #34d399 100%)',
    buttonGradient: 'linear-gradient(90deg, #059669, #10b981)', glowEffect: true, animation: 'pulse-slow', tagBg: 'rgba(16, 185, 129, 0.15)', tagColor: '#6ee7b7', gridPattern: 'forest',
  },

  'nordic-frost': {
    name: 'Nordic Frost',
    description: 'Nórdico frio e minimalista',
    colors: { primary: '#94a3b8', secondary: '#cbd5e1', accent: '#64748b', background: '#f8fafc', surface: '#ffffff', surfaceHover: '#f1f5f9', text: '#0f172a', textMuted: '#64748b', border: '#e2e8f0', surfaceGlass: 'rgba(255,255,255,0.9)' },
    cardStyle: { borderRadius: '6px', backdropFilter: 'none', boxShadow: '0 1px 2px rgba(0,0,0,0.05)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #64748b 0%, #94a3b8 100%)',
    buttonGradient: 'linear-gradient(90deg, #475569, #64748b)', glowEffect: false, animation: 'fade-in', tagBg: '#f1f5f9', tagColor: '#475569', gridPattern: 'grid',
  },

  'solar-flare': {
    name: 'Solar Flare',
    description: 'Explosão solar com tons intensos',
    colors: { primary: '#f59e0b', secondary: '#ef4444', accent: '#fbbf24', background: '#0a0500', surface: 'rgba(20, 12, 5, 0.9)', surfaceHover: 'rgba(35, 20, 8, 0.95)', text: '#fefce8', textMuted: '#a8a29e', border: 'rgba(245, 158, 11, 0.3)', surfaceGlass: 'rgba(10, 5, 0, 0.7)' },
    cardStyle: { borderRadius: '12px', backdropFilter: 'blur(10px)', boxShadow: '0 6px 24px rgba(245, 158, 11, 0.15)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #ef4444 0%, #f59e0b 50%, #fbbf24 100%)',
    buttonGradient: 'linear-gradient(90deg, #f59e0b, #fbbf24)', glowEffect: true, animation: 'glow', tagBg: 'rgba(245, 158, 11, 0.2)', tagColor: '#fde68a', gridPattern: 'sunset',
  },

  'deep-purple': {
    name: 'Deep Purple',
    description: 'Roxo profundo e misterioso',
    colors: { primary: '#9333ea', secondary: '#7e22ce', accent: '#d946ef', background: '#0c0015', surface: 'rgba(15, 5, 25, 0.9)', surfaceHover: 'rgba(25, 10, 40, 0.95)', text: '#f3e8ff', textMuted: '#a78bfa', border: 'rgba(147, 51, 234, 0.25)', surfaceGlass: 'rgba(12, 0, 21, 0.7)' },
    cardStyle: { borderRadius: '16px', backdropFilter: 'blur(16px)', boxShadow: '0 8px 32px rgba(147, 51, 234, 0.15)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(135deg, #6b21a8 0%, #9333ea 50%, #d946ef 100%)',
    buttonGradient: 'linear-gradient(90deg, #7e22ce, #9333ea)', glowEffect: true, animation: 'pulse-slow', tagBg: 'rgba(147, 51, 234, 0.2)', tagColor: '#d8b4fe', gridPattern: 'stars',
  },

  'ocean-breeze': {
    name: 'Ocean Breeze',
    description: 'Brisa oceânica clara',
    colors: { primary: '#0ea5e9', secondary: '#38bdf8', accent: '#06b6d4', background: '#f0f9ff', surface: '#ffffff', surfaceHover: '#e0f2fe', text: '#0c4a6e', textMuted: '#64748b', border: '#bae6fd', surfaceGlass: 'rgba(255,255,255,0.8)' },
    cardStyle: { borderRadius: '16px', backdropFilter: 'blur(6px)', boxShadow: '0 4px 12px rgba(14, 165, 233, 0.08)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 50%, #38bdf8 100%)',
    buttonGradient: 'linear-gradient(90deg, #0284c7, #0ea5e9)', glowEffect: false, animation: 'wave', tagBg: '#e0f2fe', tagColor: '#0284c7', gridPattern: 'waves',
  },

  'blood-moon': {
    name: 'Blood Moon',
    description: 'Carmesim intenso em fundo escuro',
    colors: { primary: '#dc2626', secondary: '#991b1b', accent: '#f87171', background: '#0a0000', surface: 'rgba(20, 5, 5, 0.9)', surfaceHover: 'rgba(35, 10, 10, 0.95)', text: '#fef2f2', textMuted: '#a1a1aa', border: 'rgba(220, 38, 38, 0.25)', surfaceGlass: 'rgba(10, 0, 0, 0.7)' },
    cardStyle: { borderRadius: '8px', backdropFilter: 'blur(10px)', boxShadow: '0 6px 24px rgba(220, 38, 38, 0.12)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #991b1b 0%, #dc2626 50%, #f87171 100%)',
    buttonGradient: 'linear-gradient(90deg, #b91c1c, #dc2626)', glowEffect: true, animation: 'pulse-slow', tagBg: 'rgba(220, 38, 38, 0.2)', tagColor: '#fca5a5', gridPattern: 'lines',
  },

  'mint-fresh': {
    name: 'Mint Fresh',
    description: 'Menta fresca e vibrante',
    colors: { primary: '#14b8a6', secondary: '#2dd4bf', accent: '#0d9488', background: '#f0fdfa', surface: '#ffffff', surfaceHover: '#ccfbf1', text: '#134e4a', textMuted: '#5eead4', border: '#99f6e4', surfaceGlass: 'rgba(255,255,255,0.8)' },
    cardStyle: { borderRadius: '14px', backdropFilter: 'blur(6px)', boxShadow: '0 4px 12px rgba(20, 184, 166, 0.08)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 50%, #2dd4bf 100%)',
    buttonGradient: 'linear-gradient(90deg, #0d9488, #14b8a6)', glowEffect: false, animation: 'float', tagBg: '#ccfbf1', tagColor: '#0d9488', gridPattern: 'none',
  },

  'noir': {
    name: 'Noir',
    description: 'Preto e branco cinematográfico',
    colors: { primary: '#e5e7eb', secondary: '#9ca3af', accent: '#f3f4f6', background: '#000000', surface: 'rgba(10, 10, 10, 0.95)', surfaceHover: 'rgba(20, 20, 20, 0.95)', text: '#f9fafb', textMuted: '#6b7280', border: 'rgba(255,255,255,0.08)', surfaceGlass: 'rgba(0,0,0,0.8)' },
    cardStyle: { borderRadius: '0px', backdropFilter: 'none', boxShadow: 'none', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #374151 0%, #9ca3af 50%, #e5e7eb 100%)',
    buttonGradient: 'linear-gradient(90deg, #4b5563, #6b7280)', glowEffect: false, animation: 'fade-in', tagBg: 'rgba(255,255,255,0.08)', tagColor: '#d1d5db', gridPattern: 'grid',
  },

  'tropical': {
    name: 'Tropical',
    description: 'Tropical vibrante com cores vivas',
    colors: { primary: '#06b6d4', secondary: '#f97316', accent: '#84cc16', background: '#042f2e', surface: 'rgba(10, 55, 50, 0.9)', surfaceHover: 'rgba(15, 70, 65, 0.95)', text: '#ecfdf5', textMuted: '#86efac', border: 'rgba(6, 182, 212, 0.25)', surfaceGlass: 'rgba(4, 47, 46, 0.7)' },
    cardStyle: { borderRadius: '18px', backdropFilter: 'blur(12px)', boxShadow: '0 6px 24px rgba(0,0,0,0.3)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #06b6d4 0%, #84cc16 50%, #f97316 100%)',
    buttonGradient: 'linear-gradient(90deg, #06b6d4, #0891b2)', glowEffect: true, animation: 'float', tagBg: 'rgba(6, 182, 212, 0.15)', tagColor: '#67e8f9', gridPattern: 'leaves',
  },

  'blueprint': {
    name: 'Blueprint',
    description: 'Planta técnica sobre azul',
    colors: { primary: '#93c5fd', secondary: '#60a5fa', accent: '#bfdbfe', background: '#0c1e3a', surface: 'rgba(15, 35, 65, 0.9)', surfaceHover: 'rgba(20, 45, 80, 0.95)', text: '#dbeafe', textMuted: '#7dd3fc', border: 'rgba(147, 197, 253, 0.2)', surfaceGlass: 'rgba(12, 30, 58, 0.7)' },
    cardStyle: { borderRadius: '2px', backdropFilter: 'none', boxShadow: 'none', borderWidth: '1px', borderStyle: 'dashed' },
    headerGradient: 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)',
    buttonGradient: 'linear-gradient(90deg, #3b82f6, #60a5fa)', glowEffect: false, animation: 'fade-in', tagBg: 'rgba(147, 197, 253, 0.15)', tagColor: '#bfdbfe', gridPattern: 'grid',
  },

  'rose-gold': {
    name: 'Rose Gold',
    description: 'Rosé dourado elegante',
    colors: { primary: '#e879a0', secondary: '#d4a76a', accent: '#f0b4c8', background: '#1a1014', surface: 'rgba(30, 20, 24, 0.9)', surfaceHover: 'rgba(45, 30, 36, 0.95)', text: '#fde8ef', textMuted: '#c8a0b0', border: 'rgba(232, 121, 160, 0.25)', surfaceGlass: 'rgba(26, 16, 20, 0.7)' },
    cardStyle: { borderRadius: '14px', backdropFilter: 'blur(10px)', boxShadow: '0 6px 24px rgba(232, 121, 160, 0.1)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #d4a76a 0%, #e879a0 100%)',
    buttonGradient: 'linear-gradient(90deg, #e879a0, #d4a76a)', glowEffect: true, animation: 'shimmer', tagBg: 'rgba(232, 121, 160, 0.15)', tagColor: '#f0b4c8', gridPattern: 'none',
  },

  'acid-green': {
    name: 'Acid Green',
    description: 'Verde ácido sobre preto',
    colors: { primary: '#84cc16', secondary: '#a3e635', accent: '#65a30d', background: '#050a00', surface: 'rgba(10, 15, 5, 0.9)', surfaceHover: 'rgba(15, 25, 8, 0.95)', text: '#ecfccb', textMuted: '#86efac', border: 'rgba(132, 204, 22, 0.2)', surfaceGlass: 'rgba(5, 10, 0, 0.7)' },
    cardStyle: { borderRadius: '4px', backdropFilter: 'blur(6px)', boxShadow: '0 0 10px rgba(132, 204, 22, 0.1)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #65a30d 0%, #84cc16 50%, #a3e635 100%)',
    buttonGradient: 'linear-gradient(90deg, #65a30d, #84cc16)', glowEffect: true, animation: 'neon', tagBg: 'rgba(132, 204, 22, 0.15)', tagColor: '#bef264', gridPattern: 'matrix',
  },

  'peach-cream': {
    name: 'Peach Cream',
    description: 'Pêssego cremoso e acolhedor',
    colors: { primary: '#f97316', secondary: '#fb923c', accent: '#ea580c', background: '#fffbeb', surface: '#ffffff', surfaceHover: '#fef3c7', text: '#451a03', textMuted: '#a8a29e', border: '#fed7aa', surfaceGlass: 'rgba(255,255,255,0.8)' },
    cardStyle: { borderRadius: '20px', backdropFilter: 'blur(6px)', boxShadow: '0 4px 12px rgba(249, 115, 22, 0.08)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(135deg, #ea580c 0%, #f97316 50%, #fb923c 100%)',
    buttonGradient: 'linear-gradient(90deg, #ea580c, #f97316)', glowEffect: false, animation: 'float', tagBg: '#fef3c7', tagColor: '#c2410c', gridPattern: 'none',
  },

  'steel-grey': {
    name: 'Steel Grey',
    description: 'Cinza industrial e robusto',
    colors: { primary: '#6b7280', secondary: '#9ca3af', accent: '#4b5563', background: '#111827', surface: 'rgba(31, 41, 55, 0.9)', surfaceHover: 'rgba(55, 65, 81, 0.95)', text: '#f3f4f6', textMuted: '#9ca3af', border: 'rgba(107, 114, 128, 0.3)', surfaceGlass: 'rgba(17, 24, 39, 0.7)' },
    cardStyle: { borderRadius: '6px', backdropFilter: 'blur(8px)', boxShadow: '0 2px 8px rgba(0,0,0,0.3)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #374151 0%, #6b7280 100%)',
    buttonGradient: 'linear-gradient(90deg, #4b5563, #6b7280)', glowEffect: false, animation: 'fade-in', tagBg: 'rgba(107, 114, 128, 0.2)', tagColor: '#d1d5db', gridPattern: 'grid',
  },

  'neon-violet': {
    name: 'Neon Violet',
    description: 'Violeta neon vibrante',
    colors: { primary: '#a855f7', secondary: '#7c3aed', accent: '#e879f9', background: '#0a0012', surface: 'rgba(12, 5, 20, 0.9)', surfaceHover: 'rgba(20, 10, 35, 0.95)', text: '#f5f3ff', textMuted: '#8b8b9e', border: 'rgba(168, 85, 247, 0.3)', surfaceGlass: 'rgba(10, 0, 18, 0.7)' },
    cardStyle: { borderRadius: '12px', backdropFilter: 'blur(14px)', boxShadow: '0 0 20px rgba(168, 85, 247, 0.15), 0 8px 32px rgba(0,0,0,0.5)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #7c3aed 0%, #a855f7 50%, #e879f9 100%)',
    buttonGradient: 'linear-gradient(90deg, #7c3aed, #a855f7)', glowEffect: true, animation: 'neon', tagBg: 'rgba(168, 85, 247, 0.2)', tagColor: '#d8b4fe', gridPattern: 'neon',
  },

  'autumn-leaf': {
    name: 'Autumn Leaf',
    description: 'Tons outonais quentes',
    colors: { primary: '#b45309', secondary: '#a16207', accent: '#dc2626', background: '#1a0f05', surface: 'rgba(30, 20, 10, 0.9)', surfaceHover: 'rgba(45, 30, 15, 0.95)', text: '#fef3c7', textMuted: '#d4a76a', border: 'rgba(180, 83, 9, 0.25)', surfaceGlass: 'rgba(26, 15, 5, 0.7)' },
    cardStyle: { borderRadius: '10px', backdropFilter: 'blur(8px)', boxShadow: '0 4px 16px rgba(0,0,0,0.3)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #92400e 0%, #b45309 50%, #d97706 100%)',
    buttonGradient: 'linear-gradient(90deg, #92400e, #b45309)', glowEffect: false, animation: 'fade-in', tagBg: 'rgba(180, 83, 9, 0.2)', tagColor: '#fbbf24', gridPattern: 'sand',
  },

  'electric-blue': {
    name: 'Electric Blue',
    description: 'Azul elétrico puro',
    colors: { primary: '#2563eb', secondary: '#1d4ed8', accent: '#3b82f6', background: '#000814', surface: 'rgba(5, 10, 25, 0.9)', surfaceHover: 'rgba(10, 20, 45, 0.95)', text: '#eff6ff', textMuted: '#93c5fd', border: 'rgba(37, 99, 235, 0.25)', surfaceGlass: 'rgba(0, 8, 20, 0.7)' },
    cardStyle: { borderRadius: '10px', backdropFilter: 'blur(14px)', boxShadow: '0 0 20px rgba(37, 99, 235, 0.15), 0 8px 32px rgba(0,0,0,0.5)', borderWidth: '1px', borderStyle: 'solid' },
    headerGradient: 'linear-gradient(90deg, #1d4ed8 0%, #2563eb 50%, #3b82f6 100%)',
    buttonGradient: 'linear-gradient(90deg, #1d4ed8, #2563eb)', glowEffect: true, animation: 'pulse-slow', tagBg: 'rgba(37, 99, 235, 0.2)', tagColor: '#93c5fd', gridPattern: 'lines',
  },

  // TEMA PADRÃO (fallback)
  'default': {
    name: 'Default',
    description: 'Padrão',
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
      surfaceGlass: 'rgba(15, 23, 42, 0.6)',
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
    gridPattern: 'none',
  },
};

/**
 * Mapeia nomes de temas para chaves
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

/* Identidade da landing page para os painéis: mesma base, 4 combinações de destaque. */
const ZINE_ACCENTS = [
  ['#ffe566', '#c9a0ff', '#ff7b7b'],
  ['#c9a0ff', '#ffe566', '#ff7b7b'],
  ['#ff7b7b', '#c9a0ff', '#ffe566'],
  ['#ffe566', '#ff7b7b', '#c9a0ff'],
];

export function getZineTheme(seed = '') {
  const hash = Array.from(String(seed)).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const [primary, secondary, accent] = ZINE_ACCENTS[hash % ZINE_ACCENTS.length];
  const base = THEMES.default;
  return {
    ...base,
    name: 'Zine',
    colors: {
      ...base.colors, primary, secondary, accent,
      background: '#1a1326', surface: '#231a33', surfaceHover: '#2d2242',
      text: '#f0eafc', textMuted: '#a99cc4', border: '#3d2e56',
    },
    cardStyle: { ...base.cardStyle, borderRadius: '0px', boxShadow: `6px 6px 0 ${primary}` },
    headerGradient: `linear-gradient(90deg, ${primary}, ${secondary})`,
    buttonGradient: `linear-gradient(90deg, ${primary}, ${primary})`,
    tagBg: '#231a33',
    tagColor: primary,
  };
}
