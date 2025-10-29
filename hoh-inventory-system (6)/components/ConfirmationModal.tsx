
import React from 'react';
import { XIcon, ExclamationIcon } from './Icons';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  isDestructive?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", isDestructive = false }) => {
  if (!isOpen) return null;

  const confirmButtonClasses = isDestructive 
    ? "bg-red-600 hover:bg-red-700" 
    : "bg-primary hover:bg-primary-hover";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-[60]">
      <div className="bg-surface rounded-lg p-8 w-full max-w-md relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-subtle hover:text-white">
          <XIcon />
        </button>
        <div className="flex items-start">
          {isDestructive && (
            <div className="mr-4 flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-900 sm:h-10 sm:w-10">
              <ExclamationIcon />
            </div>
          )}
          <div>
            <h2 className="text-2xl font-bold mb-4">{title}</h2>
            <div className="text-text-secondary">{message}</div>
          </div>
        </div>
        <div className="flex justify-end pt-6">
          <button type="button" onClick={onClose} className="bg-secondary hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md mr-2">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className={`${confirmButtonClasses} text-white font-bold py-2 px-4 rounded-md`}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
