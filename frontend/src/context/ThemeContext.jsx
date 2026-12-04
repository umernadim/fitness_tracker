import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { getStorageItem, setStorageItem } from '../utils/localStorage';
import { useAuth } from './AuthContext';

const ThemeContext = createContext();

const STORAGE_KEY_THEME = 'fitnexus_theme_preferences';

const defaultThemeSettings = {
  theme: 'dark', // Dark theme is standard per requirements
  accentColor: '#16B8B0', // Primary teal
  units: {
    weight: 'kg', // kg or lbs
    height: 'cm', // cm or ft
    water: 'ml', // ml or oz
    energy: 'kcal' // kcal or kJ
  },
  soundEnabled: true,
  hapticFeedback: true
};

const hexToRgb = (hex) => {
  if (!hex) return null;
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  if (c.length !== 6) return null;
  const num = parseInt(c, 16);
  if (isNaN(num)) return null;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
};

export const ThemeProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const activeUserId = user?._id || user?.id || null;
  const syncedUserKeyRef = useRef(null);

  const [settings, setSettings] = useState(() => {
    const stored = getStorageItem(STORAGE_KEY_THEME, defaultThemeSettings);
    const authUser = getStorageItem('fitnexus_auth_user', null);
    if (authUser?.preferences?.theme) {
      return {
        ...stored,
        theme: authUser.preferences.theme,
        accentColor: authUser.preferences.accentColor || stored.accentColor || '#16B8B0'
      };
    }
    return stored;
  });

  // Sync theme & accent color whenever authenticated user changes or logs out
  useEffect(() => {
    if (!isAuthenticated || !activeUserId) {
      syncedUserKeyRef.current = null;
      setSettings((prev) => ({
        ...prev,
        theme: 'dark',
        accentColor: '#16B8B0'
      }));
      return;
    }

    const userTheme = user?.preferences?.theme || 'dark';
    const userAccent = user?.preferences?.accentColor || '#16B8B0';
    const syncKey = `${activeUserId}:${userTheme}:${userAccent}`;

    if (syncedUserKeyRef.current !== syncKey) {
      syncedUserKeyRef.current = syncKey;
      setSettings((prev) => ({
        ...prev,
        theme: userTheme,
        accentColor: userAccent
      }));
    }
  }, [isAuthenticated, activeUserId, user?.preferences?.theme, user?.preferences?.accentColor]);

  useEffect(() => {
    setStorageItem(STORAGE_KEY_THEME, settings);
    const currentTheme = settings.theme || 'dark';
    // Apply CSS variables and dataset attributes to root element and body
    document.documentElement.setAttribute('data-theme', currentTheme);
    document.documentElement.classList.remove('theme-dark', 'theme-light');
    document.documentElement.classList.add(currentTheme === 'light' ? 'theme-light' : 'theme-dark');
    if (document.body) {
      document.body.setAttribute('data-theme', currentTheme);
      document.body.classList.remove('theme-dark', 'theme-light');
      document.body.classList.add(currentTheme === 'light' ? 'theme-light' : 'theme-dark');
    }
    
    const hex = settings.accentColor || '#16B8B0';
    document.documentElement.style.setProperty('--primary-teal', hex);
    
    const rgb = hexToRgb(hex);
    if (rgb) {
      document.documentElement.style.setProperty('--teal-glow', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.28)`);
      document.documentElement.style.setProperty('--teal-subtle', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.12)`);
      document.documentElement.style.setProperty('--border-hover', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.38)`);
      const hoverR = Math.min(255, Math.round(rgb.r + (255 - rgb.r) * 0.15));
      const hoverG = Math.min(255, Math.round(rgb.g + (255 - rgb.g) * 0.15));
      const hoverB = Math.min(255, Math.round(rgb.b + (255 - rgb.b) * 0.15));
      document.documentElement.style.setProperty('--hover-teal', `rgb(${hoverR}, ${hoverG}, ${hoverB})`);
    }
  }, [settings]);

  const updateUnits = (newUnits) => {
    setSettings(prev => ({
      ...prev,
      units: { ...prev.units, ...newUnits }
    }));
  };

  const setAccentColor = (color) => {
    setSettings(prev => ({ ...prev, accentColor: color }));
  };

  const toggleTheme = () => {
    setSettings(prev => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark'
    }));
  };

  return (
    <ThemeContext.Provider
      value={{
        settings,
        units: settings.units,
        theme: settings.theme,
        accentColor: settings.accentColor,
        updateUnits,
        setAccentColor,
        toggleTheme
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
