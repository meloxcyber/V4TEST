import React, { useEffect, useRef, useState } from 'react';
import { XIcon } from './Icons';
import Spinner from './Spinner';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetect: (barcode: string) => void;
}

const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({ isOpen, onClose, onDetect }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!isOpen) {
        // Cleanup when modal is closed
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        return;
    }

    let animationFrameId: number;

    const setupScanner = async () => {
      setIsInitializing(true);
      setError(null);

      // @ts-ignore
      if (!('BarcodeDetector' in window)) {
        setError('Barcode Detector API is not supported in this browser.');
        setIsInitializing(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'environment' } 
        });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setIsInitializing(false);
        }

        // @ts-ignore
        const barcodeDetector = new window.BarcodeDetector({ formats: ['upc_a', 'upc_e', 'ean_13', 'ean_8'] });

        const detectFrame = async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) {
            animationFrameId = requestAnimationFrame(detectFrame);
            return;
          }

          try {
            const barcodes = await barcodeDetector.detect(videoRef.current);
            if (barcodes.length > 0) {
              onDetect(barcodes[0].rawValue);
            } else {
              animationFrameId = requestAnimationFrame(detectFrame);
            }
          } catch (e) {
            console.error("Barcode detection error:", e);
            animationFrameId = requestAnimationFrame(detectFrame);
          }
        };
        detectFrame();

      } catch (err) {
        if (err instanceof Error) {
            if (err.name === "NotAllowedError") {
                setError("Camera access was denied. Please allow camera permissions in your browser settings.");
            } else if (err.name === "NotFoundError") {
                setError("No camera found. Please ensure a camera is connected and enabled.");
            } else {
                setError(`An error occurred while accessing the camera: ${err.message}`);
            }
        } else {
            setError('An unknown error occurred.');
        }
        setIsInitializing(false);
      }
    };

    setupScanner();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, onDetect]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center p-4 z-[70]" onClick={onClose}>
      <div className="bg-surface rounded-lg shadow-xl w-full max-w-2xl h-full max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-4 border-b border-secondary flex-shrink-0">
          <h2 className="text-xl font-semibold">Scan Sneaker Barcode</h2>
          <button onClick={onClose} className="text-subtle hover:text-white"><XIcon/></button>
        </div>
        
        <div className="p-4 flex-grow relative overflow-hidden bg-black rounded-b-lg">
          <video ref={videoRef} className="w-full h-full object-contain" playsInline />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
             {isInitializing && (
                <div className="text-center text-white bg-black bg-opacity-50 p-4 rounded-lg">
                    <Spinner />
                    <p className="mt-2">Starting camera...</p>
                </div>
             )}
             {error && (
                <div className="p-4 text-sm text-center text-red-300 bg-red-900 bg-opacity-70 rounded-lg max-w-sm">
                    <h3 className="font-bold mb-2">Error</h3>
                    {error}
                </div>
             )}
             {!isInitializing && !error && (
                <div className="w-4/5 h-1/3 border-2 border-dashed border-primary rounded-lg opacity-75"></div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarcodeScannerModal;
