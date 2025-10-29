import React, { useState, useEffect } from 'react';
import { Credential } from '../types';
import { XIcon } from './Icons';

interface CredentialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (credential: Credential) => void;
  credentialToEdit: Credential | null;
}

const CredentialModal: React.FC<CredentialModalProps> = ({ isOpen, onClose, onSave, credentialToEdit }) => {
  const [entry, setEntry] = useState<Omit<Credential, 'id'>>({
    siteName: '',
    type: 'Login',
    username: '',
    password: '',
    notes: '',
  });

  useEffect(() => {
    if (credentialToEdit) {
      setEntry({ ...credentialToEdit });
    } else {
      setEntry({
        siteName: '',
        type: 'Login',
        username: '',
        password: '',
        notes: '',
      });
    }
  }, [credentialToEdit]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEntry(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalEntry: Credential = {
      ...entry,
      id: credentialToEdit ? credentialToEdit.id : new Date().toISOString(),
    };
    onSave(finalEntry);
    onClose();
  };
  
  const inputStyles = "mt-1 block w-full bg-base border border-subtle/50 rounded-md shadow-sm focus:ring-primary focus:border-primary p-2";


  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-surface rounded-lg p-8 w-full max-w-lg relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-main">
          <XIcon />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-text-main">{credentialToEdit ? 'Edit Entry' : 'Add New Entry'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="siteName" className="block text-sm font-medium text-text-secondary">Site Name / Title*</label>
            <input type="text" name="siteName" id="siteName" value={entry.siteName} onChange={handleChange} className={inputStyles} required />
          </div>
          <div>
            <label htmlFor="type" className="block text-sm font-medium text-text-secondary">Type*</label>
            <select name="type" id="type" value={entry.type} onChange={handleChange} className={inputStyles}>
              <option value="Login">Login</option>
              <option value="Manual">Manual</option>
            </select>
          </div>
          {entry.type === 'Login' && (
            <>
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-text-secondary">Username / Email</label>
                <input type="text" name="username" id="username" value={entry.username || ''} onChange={handleChange} className={inputStyles} />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-text-secondary">Password</label>
                <input type="password" name="password" id="password" value={entry.password || ''} onChange={handleChange} className={inputStyles} />
              </div>
            </>
          )}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-text-secondary">Notes / Manual Content</label>
            <textarea name="notes" id="notes" value={entry.notes} onChange={handleChange} rows={5} className={`${inputStyles} whitespace-pre-wrap`}></textarea>
          </div>
          <div className="flex justify-end pt-4">
            <button type="button" onClick={onClose} className="bg-secondary hover:bg-subtle/50 text-text-main font-bold py-2 px-4 rounded-md mr-2">Cancel</button>
            <button type="submit" className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-md">{credentialToEdit ? 'Save Changes' : 'Add Entry'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CredentialModal;