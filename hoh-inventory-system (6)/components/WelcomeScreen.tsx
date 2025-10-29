import React, { useState } from 'react';
import { Profile } from '../types';
import { CubeIcon } from './Icons';

interface WelcomeScreenProps {
  profiles: Profile[];
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string) => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ profiles, onSelectProfile, onCreateProfile }) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');

  const handleConfirmCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (newProfileName.trim()) {
      onCreateProfile(newProfileName.trim());
      setNewProfileName('');
      setShowCreateForm(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen -mt-20 bg-base text-text-main">
      <div className="text-center bg-surface p-12 rounded-lg shadow-2xl max-w-md w-full">
        <div className="flex justify-center items-center mb-6">
            <CubeIcon />
            <h1 className="text-3xl font-bold ml-3">HOH Inventory System</h1>
        </div>
        
        {profiles.length > 0 ? (
          <>
            <h2 className="text-xl font-semibold mb-4 text-text-main">Select a Profile</h2>
            <div className="space-y-3 max-h-60 overflow-y-auto mb-6">
              {profiles.map(profile => (
                <button
                  key={profile.id}
                  onClick={() => onSelectProfile(profile.id)}
                  className="w-full text-left p-4 bg-secondary hover:bg-primary hover:text-white rounded-md transition-colors"
                >
                  {profile.name}
                </button>
              ))}
            </div>
            {showCreateForm ? (
              <form onSubmit={handleConfirmCreateProfile} className="mt-4 space-y-2">
                <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="Enter profile name..."
                    className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-2 text-white"
                    autoFocus
                    required
                />
                <div className="flex gap-2">
                    <button type="button" onClick={() => { setShowCreateForm(false); setNewProfileName(''); }} className="w-full bg-secondary hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md">
                        Cancel
                    </button>
                    <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
                        Create
                    </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setShowCreateForm(true)}
                className="w-full bg-primary bg-opacity-20 text-primary hover:bg-opacity-40 font-bold py-2 px-4 rounded-md"
              >
                Create New Profile
              </button>
            )}
          </>
        ) : (
          <>
            <h2 className="text-xl font-semibold mb-4 text-text-main">Welcome!</h2>
            <p className="text-subtle mb-8">
              To get started, create a profile. Each profile stores its own separate inventory, sales, and data.
            </p>
            <form onSubmit={handleConfirmCreateProfile} className="w-full space-y-4">
                <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="Enter your first profile name"
                    className="w-full bg-base border-secondary rounded-md shadow-sm focus:ring-primary focus:border-primary p-3 text-white"
                    autoFocus
                    required
                />
                <button
                type="submit"
                className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 px-4 rounded-md"
                >
                  Create Your First Profile
                </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default WelcomeScreen;