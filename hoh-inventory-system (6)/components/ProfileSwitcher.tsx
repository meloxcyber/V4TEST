import React, { useState, useRef, useEffect } from 'react';
import { Profile } from '../types';
import { UserIcon, ChevronDownIcon } from './Icons';

interface ProfileSwitcherProps {
  profiles: Profile[];
  activeProfile: Profile | null;
  onSelectProfile: (id: string) => void;
  onAddProfile: (name: string) => void;
}

const ProfileSwitcher: React.FC<ProfileSwitcherProps> = ({ profiles, activeProfile, onSelectProfile, onAddProfile }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsAdding(false);
        setNewProfileName('');
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);
  
  const handleSelect = (id: string) => {
    onSelectProfile(id);
    setIsOpen(false);
  }

  const handleConfirmAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newProfileName.trim()) {
      onAddProfile(newProfileName.trim());
      setNewProfileName('');
      setIsAdding(false);
      setIsOpen(false);
    }
  };

  if (!activeProfile) return null;

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 bg-secondary p-2 rounded-lg text-sm font-medium text-text-main hover:bg-gray-600"
      >
        <UserIcon />
        <span className="hidden md:inline">{activeProfile.name}</span>
        <ChevronDownIcon />
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 origin-top-right bg-secondary rounded-md shadow-lg z-50 ring-1 ring-black ring-opacity-5">
          <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
            {isAdding ? (
              <form onSubmit={handleConfirmAdd} className="p-2 space-y-2">
                <input
                  type="text"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder="New profile name"
                  className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2 text-sm text-white"
                  autoFocus
                  onClick={(e) => e.stopPropagation()} // Prevent closing dropdown
                  required
                />
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setIsAdding(false); setNewProfileName(''); }} className="w-full bg-secondary hover:bg-gray-600 text-white font-bold py-1 px-2 rounded text-xs">
                    Cancel
                  </button>
                  <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-1 px-2 rounded text-xs">
                    Save
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="px-4 py-2 text-xs text-subtle uppercase">Switch Profile</div>
                {profiles.map(profile => (
                  <a
                    key={profile.id}
                    href="#"
                    onClick={(e) => { e.preventDefault(); handleSelect(profile.id); }}
                    className={`block px-4 py-2 text-sm ${profile.id === activeProfile.id ? 'bg-primary text-white' : 'text-text-secondary hover:bg-gray-600'}`}
                    role="menuitem"
                  >
                    {profile.name}
                  </a>
                ))}
                <div className="border-t border-gray-700 my-1"></div>
                <a
                  href="#"
                  onClick={(e) => { e.preventDefault(); setIsAdding(true); }}
                  className="block px-4 py-2 text-sm text-text-secondary hover:bg-gray-600"
                  role="menuitem"
                >
                  Add New Profile
                </a>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileSwitcher;