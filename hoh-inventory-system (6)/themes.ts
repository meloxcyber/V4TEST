export interface Theme {
  name: string;
  colors: {
    'base': string;
    'surface': string;
    'primary': string;
    'primary-hover': string;
    'secondary': string;
    'subtle': string;
    'text-main': string;
    'text-secondary': string;
    'accent': string;
    'success': string;
    'warning': string;
    'error': string;
    'text-on-primary': string;
  };
}

export const themes: Record<string, Theme> = {
  hohGreen: {
    name: 'HOH Green (Modern)',
    colors: {
      'base': '#0F172A',
      'surface': '#1E293B',
      'primary': '#22C55E',
      'primary-hover': '#4ADE80',
      'secondary': '#334155',
      'subtle': '#64748B',
      'text-main': '#E2E8F0',
      'text-secondary': '#94A3B8',
      'accent': '#3B82F6',
      'success': '#10B981',
      'warning': '#F59E0B',
      'error': '#EF4444',
      'text-on-primary': '#FFFFFF',
    }
  },
  darkKnight: {
    name: 'Dark Knight',
    colors: {
      'base': '#0d1117',
      'surface': '#161b22',
      'primary': '#f0b90b',
      'primary-hover': '#f8d32b',
      'secondary': '#21262d',
      'subtle': '#8b949e',
      'text-main': '#c9d1d9',
      'text-secondary': '#8b949e',
      'accent': '#58a6ff',
      'success': '#3fb950',
      'warning': '#d29922',
      'error': '#f85149',
      'text-on-primary': '#0d1117',
    }
  },
  lightMode: {
    name: 'Light Mode',
    colors: {
      'base': '#f0f2f5',
      'surface': '#ffffff',
      'primary': '#1877f2',
      'primary-hover': '#166fe5',
      'secondary': '#e4e6eb',
      'subtle': '#65676b',
      'text-main': '#050505',
      'text-secondary': '#65676b',
      'accent': '#8A33F2',
      'success': '#31A24C',
      'warning': '#F5C33B',
      'error': '#E42645',
      'text-on-primary': '#FFFFFF',
    }
  },
  synthwave: {
    name: 'Synthwave',
    colors: {
      'base': '#2d2a52',
      'surface': '#201f38',
      'primary': '#ff79c6',
      'primary-hover': '#ff92d3',
      'secondary': '#44475a',
      'subtle': '#bd93f9',
      'text-main': '#f8f8f2',
      'text-secondary': '#6272a4',
      'accent': '#8be9fd',
      'success': '#50fa7b',
      'warning': '#f1fa8c',
      'error': '#ff5555',
      'text-on-primary': '#201f38',
    }
  }
};
