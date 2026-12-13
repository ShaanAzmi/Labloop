import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function Modal({ open, onClose, title, subtitle, children }: ModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1e1533]/40 backdrop-blur-xs">
      <div className="lab-card w-full max-w-lg p-6 bg-white relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-xl text-[#7f7597] hover:text-[#231b36] hover:bg-purple-50 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="mb-5 pr-8">
          <h3 className="text-lg font-bold text-[#231b36]">{title}</h3>
          {subtitle && (
            <p className="text-xs text-[#7f7597] mt-1">{subtitle}</p>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
