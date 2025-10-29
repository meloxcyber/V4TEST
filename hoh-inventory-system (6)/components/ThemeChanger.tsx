

import React, { useState, useRef, useEffect } from 'react';
import { Theme } from '../themes';
import { PaintBrushIcon, CheckCircleIcon } from './Icons';

interface ThemeChangerProps {
  themes: Record<string, Theme>;
  activeTheme: string;
  onChangeTheme: (themeName: string) => void;
}

const ThemeChanger: React.FC<ThemeChangerProps> = ({ themes, activeTheme, onChangeTheme }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);
  
  const handleSelect = (themeName: string) => {
    onChangeTheme(themeName);
    setIsOpen(false);
  }

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center p-2 rounded-lg text-sm font-medium text-text-main bg-secondary hover:bg-gray-600"
        title="Change Theme"
      >
        <PaintBrushIcon />
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 origin-top-right bg-secondary rounded-md shadow-lg z-50 ring-1 ring-black ring-opacity-5">
          <div className="py-1" role="menu" aria-orientation="vertical">
            <div className="px-4 py-2 text-xs text-subtle uppercase">Select Theme</div>
            {/* FIX: Explicitly type the destructured theme object to resolve 'unknown' type error. */}
            {Object.entries(themes).map(([themeKey, theme]: [string, Theme]) => (
              <a
                key={themeKey}
                href="#"
                onClick={(e) => { e.preventDefault(); handleSelect(themeKey); }}
                className={`block px-4 py-2 text-sm flex items-center justify-between ${themeKey === activeTheme ? 'text-white' : 'text-text-secondary hover:bg-gray-600'}`}
                role="menuitem"
              >
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full border border-gray-500" style={{ backgroundColor: theme.colors.primary }}></div>
                  <span>{theme.name}</span>
                </div>
                {themeKey === activeTheme && <CheckCircleIcon />}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeChanger;