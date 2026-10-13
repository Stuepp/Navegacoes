'use client';

import { useState } from 'react';

export interface FilterState {
  expeditionName: string;
  character: string;
  characterClass: string;
  vessel: string;
  stop: string;
}

interface FilterPanelProps {
  onFilterChange?: (filters: FilterState) => void;
}

export default function FilterPanel({ onFilterChange }: FilterPanelProps) {
  const [filters, setFilters] = useState<FilterState>({
    expeditionName: '',
    character: '',
    characterClass: '',
    vessel: '',
    stop: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Update local state
    const newFilters = { ...filters, [name]: value };
    setFilters(newFilters);
    
    // Pass to parent component if the prop exists
    if (onFilterChange) {
      onFilterChange(newFilters);
    }
  };

  return (
    <div className="w-80 shrink-0 bg-white text-slate-800 shadow-xl rounded-xl border border-slate-200 p-6 flex flex-col gap-6 overflow-y-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Filters</h2>
        <p className="text-sm text-slate-500 mt-1">Refine expeditions and routes</p>
      </div>

      {/* Expedition Name Search */}
      <div className="flex flex-col gap-2">
        <label htmlFor="expeditionName" className="text-sm font-semibold text-slate-700">
          Expedition Name
        </label>
        <input
          type="text"
          id="expeditionName"
          name="expeditionName"
          value={filters.expeditionName}
          onChange={handleChange}
          placeholder="e.g. First Voyage to India"
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <span className="text-xs text-slate-400">Search by expedition title</span>
      </div>

      {/* Character Search */}
      <div className="flex flex-col gap-2">
        <label htmlFor="character" className="text-sm font-semibold text-slate-700">
          Characters
        </label>
        <input
          type="text"
          id="character"
          name="character"
          value={filters.character}
          onChange={handleChange}
          placeholder="e.g. Vasco da Gama"
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <span className="text-xs text-slate-400">Find expeditions involving this person</span>
      </div>

      {/* Character Class Dropdown */}
      <div className="flex flex-col gap-2">
        <label htmlFor="characterClass" className="text-sm font-semibold text-slate-700">
          Character Class
        </label>
        <select
          id="characterClass"
          name="characterClass"
          value={filters.characterClass}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">All Classes</option>
          <option value="noble">Nobles</option>
          <option value="clergy">Clergy</option>
          <option value="merchant">Merchants</option>
          <option value="military">Military</option>
          <option value="explorer">Explorers</option>
        </select>
      </div>

      {/* Vessel Search */}
      <div className="flex flex-col gap-2">
        <label htmlFor="vessel" className="text-sm font-semibold text-slate-700">
          Vessels
        </label>
        <input
          type="text"
          id="vessel"
          name="vessel"
          value={filters.vessel}
          onChange={handleChange}
          placeholder="e.g. São Gabriel"
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Stops / Ports Search */}
      <div className="flex flex-col gap-2">
        <label htmlFor="stop" className="text-sm font-semibold text-slate-700">
          Stops & Locations
        </label>
        <input
          type="text"
          id="stop"
          name="stop"
          value={filters.stop}
          onChange={handleChange}
          placeholder="e.g. Calicut, Cape of Good Hope"
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>
      
      {/* Footer Info */}
      <div className="mt-auto pt-4 border-t border-slate-200">
         <p className="text-xs text-slate-400 text-center">
           Filters are applied automatically as you type.
         </p>
      </div>
    </div>
  );
}