import React, { useState, useMemo } from 'react';
import { Credential } from '../types';
import { PencilIcon, TrashIcon, PlusIcon, KeyIcon, BookOpenIcon, EyeIcon, EyeOffIcon } from './Icons';

interface CredentialsPageProps {
  credentials: Credential[];
  onEdit: (credential: Credential) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

const CredentialCard: React.FC<{ credential: Credential, onEdit: () => void, onDelete: () => void }> = ({ credential, onEdit, onDelete }) => {
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);

    return (
        <div className="bg-surface p-5 rounded-lg flex flex-col justify-between">
            <div>
                <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                        {credential.type === 'Login' ? <KeyIcon className="h-6 w-6 text-text-secondary" /> : <BookOpenIcon className="h-6 w-6 text-text-secondary"/>}
                        <h3 className="text-lg font-bold text-text-main">{credential.siteName}</h3>
                    </div>
                    <div className="flex gap-3">
                        <button onClick={onEdit} className="text-text-secondary hover:text-primary" title="Edit"><PencilIcon /></button>
                        <button onClick={onDelete} className="text-text-secondary hover:text-red-500" title="Delete"><TrashIcon /></button>
                    </div>
                </div>

                {credential.type === 'Login' && credential.username && (
                    <div className="mb-2">
                        <p className="text-sm text-text-secondary">Username</p>
                        <p className="font-mono text-text-main">{credential.username}</p>
                    </div>
                )}
                {credential.type === 'Login' && credential.password && (
                     <div className="mb-2">
                        <p className="text-sm text-text-secondary">Password</p>
                        <div className="flex items-center gap-2">
                            <p className="font-mono text-text-main flex-grow">
                                {isPasswordVisible ? credential.password : '••••••••••••'}
                            </p>
                            <button onClick={() => setIsPasswordVisible(!isPasswordVisible)} className="text-text-secondary hover:text-text-main">
                                {isPasswordVisible ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                    </div>
                )}
                {credential.notes && (
                    <div className="mt-4">
                        <p className="text-sm text-text-secondary mb-1">Notes / Manual</p>
                        <div className="bg-base p-3 rounded-md max-h-48 overflow-y-auto">
                            <p className="text-text-main whitespace-pre-wrap text-sm">{credential.notes}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};


const CredentialsPage: React.FC<CredentialsPageProps> = ({ credentials, onEdit, onDelete, onAdd }) => {
  const [filter, setFilter] = useState<'ALL' | 'Login' | 'Manual'>('ALL');
  
  const filteredCredentials = useMemo(() => {
    if (filter === 'ALL') return credentials;
    return credentials.filter(c => c.type === filter);
  }, [credentials, filter]);

  const FilterButton: React.FC<{ value: typeof filter, label: string }> = ({ value, label }) => (
    <button
      onClick={() => setFilter(value)}
      className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${filter === value ? 'bg-primary text-white' : 'bg-secondary text-text-secondary hover:bg-subtle/50 hover:text-text-main'}`}>
      {label}
    </button>
  );

  return (
    <div className="bg-surface p-6 rounded-lg shadow-lg">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold">Manuals & Passwords</h2>
        <button onClick={onAdd} className="flex items-center bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">
            <PlusIcon />
            <span className="ml-2 hidden sm:inline">Add New Entry</span>
        </button>
      </div>
      
      <div className="flex items-center gap-2 mb-6 p-1 bg-base rounded-lg self-start">
        <FilterButton value="ALL" label="All" />
        <FilterButton value="Login" label="Logins" />
        <FilterButton value="Manual" label="Manuals" />
      </div>

      {filteredCredentials.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCredentials.map(cred => (
            <CredentialCard 
                key={cred.id} 
                credential={cred} 
                onEdit={() => onEdit(cred)} 
                onDelete={() => onDelete(cred.id)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-6 bg-secondary rounded-lg">
            <p className="text-text-secondary">No entries found for this category.</p>
            <p className="text-subtle mt-2 text-sm">Click "Add New Entry" to get started.</p>
        </div>
      )}
    </div>
  );
};

export default CredentialsPage;