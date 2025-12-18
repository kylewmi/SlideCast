import React from 'react';
import { PlaySquare } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="w-full bg-white border-b border-gray-100 py-4 px-6 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-indigo-200">
          <PlaySquare size={24} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">SlideCast</h1>
          <p className="text-xs text-gray-500 font-medium">MVP Edition</p>
        </div>
      </div>
      <nav>
        <a href="#" className="text-sm font-medium text-gray-500 hover:text-indigo-600 transition-colors">
          How it works
        </a>
      </nav>
    </header>
  );
};
