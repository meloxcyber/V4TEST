import React, { useEffect } from 'react';
import { XIcon, CheckCircleIcon, ExclamationIcon } from './Icons';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000);

    return () => {
      clearTimeout(timer);
    };
  }, [onClose]);

  const config = {
    success: {
      bgColor: 'bg-primary',
      Icon: CheckCircleIcon,
    },
    error: {
      bgColor: 'bg-red-600',
      Icon: ExclamationIcon,
    },
  };

  const { bgColor, Icon } = config[type];

  return (
    <div className={`fixed top-24 right-8 z-[100] flex items-center p-4 rounded-lg shadow-lg text-white ${bgColor} animate-fade-in-right`}>
      <style>{`
        @keyframes fade-in-right {
          from { opacity: 0; transform: translateX(100%); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-fade-in-right {
          animation: fade-in-right 0.3s ease-out forwards;
        }
      `}</style>
      <div className="flex-shrink-0">
        <Icon />
      </div>
      <div className="ml-3 text-sm font-medium">{message}</div>
      <button onClick={onClose} className="ml-auto -mr-1.5 -my-1.5 bg-white bg-opacity-0 hover:bg-opacity-20 rounded-lg p-1.5 inline-flex h-8 w-8 text-white focus:outline-none focus:ring-2 focus:ring-white">
        <span className="sr-only">Dismiss</span>
        <XIcon />
      </button>
    </div>
  );
};

export default Toast;