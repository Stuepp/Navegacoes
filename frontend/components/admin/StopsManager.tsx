'use client';

import React, { useState } from 'react';
import { Stop, StopCreate } from '@/types/api';

interface StopsManagerProps {
  stops: Stop[];
  onAddStop: (stop: StopCreate) => Promise<void> | void;
  onUpdateStop: (id: number, stop: StopCreate) => Promise<void> | void;
  onDeleteStop: (id: number) => Promise<void> | void;
}

export default function StopsManager({
  stops,
  onAddStop,
  onUpdateStop,
  onDeleteStop,
}: StopsManagerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<Stop | null>(null);
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState<StopCreate>({
    location: '',
    data: '',
    description: '',
  });

  const handleOpenAdd = () => {
    setEditingStop(null);
    setFormData({ location: '', data: '', description: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (stop: Stop) => {
    setEditingStop(stop);
    setFormData({
      location: stop.location,
      data: stop.data,
      description: stop.description,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.location || !formData.data) return;

    if (editingStop) {
      await onUpdateStop(editingStop.id, formData);
    } else {
      await onAddStop(formData);
    }
    setIsModalOpen(false);
  };

  const filteredStops = stops.filter(
    (s) =>
      s.location.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase()) ||
      s.data.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search stops by location, date..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
          />
        </div>
        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium rounded-lg transition shadow flex items-center justify-center gap-2"
        >
          <span>+</span>
          <span>Add Stop</span>
        </button>
      </div>

      {/* Table list */}
      <div className="bg-slate-800/80 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-slate-900/60 text-xs uppercase text-gray-400 border-b border-slate-700">
              <tr>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">Location</th>
                <th className="px-6 py-3">Date / Era</th>
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {filteredStops.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                    No stops found. Click "Add Stop" to create one.
                  </td>
                </tr>
              ) : (
                filteredStops.map((stop) => (
                  <tr key={stop.id} className="hover:bg-slate-700/30 transition">
                    <td className="px-6 py-4 font-mono text-xs text-gray-400">#{stop.id}</td>
                    <td className="px-6 py-4 font-semibold text-white">{stop.location}</td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded bg-slate-900 text-xs font-mono text-amber-300 border border-slate-700">
                        {stop.data}
                      </span>
                    </td>
                    <td className="px-6 py-4 max-w-xs truncate text-gray-300" title={stop.description}>
                      {stop.description}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleOpenEdit(stop)}
                        className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-xs font-medium rounded text-slate-200 transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDeleteStop(stop.id)}
                        className="px-3 py-1 bg-red-900/40 hover:bg-red-800/60 text-red-300 text-xs font-medium rounded border border-red-700/50 transition"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Create/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <h3 className="text-lg font-bold text-white">
                {editingStop ? `Edit Stop #${editingStop.id}` : 'Create New Stop'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Location (Name / Coords / City) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lisbon, Portugal"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Date / Era (Data) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1497-07-08 or 1498"
                  value={formData.data}
                  onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Historical context or significance of this stop..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg text-sm font-semibold text-white transition shadow"
                >
                  {editingStop ? 'Save Changes' : 'Create Stop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
