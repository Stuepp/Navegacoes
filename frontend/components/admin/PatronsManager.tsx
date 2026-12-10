'use client';

import React, { useState } from 'react';
import { Patron, PatronCreate } from '@/types/api';
import { resolveMediaUrl } from '@/services/api';
import ImageUploader from '@/components/admin/ImageUploader';
import TranslationFieldsPanel from '@/components/admin/TranslationFieldsPanel';

interface PatronsManagerProps {
  patrons: Patron[];
  onAddPatron: (patron: PatronCreate) => Promise<void> | void;
  onUpdatePatron: (id: number, patron: PatronCreate) => Promise<void> | void;
  onDeletePatron: (id: number) => Promise<void> | void;
}

const EMPTY_FORM: PatronCreate = {
  name: '',
  title: '',
  kingdom_or_institution: '',
  era: '',
  description: '',
  image_url: '',
  source_locale: 'pt-BR',
  translations: {},
};

export default function PatronsManager({
  patrons,
  onAddPatron,
  onUpdatePatron,
  onDeletePatron,
}: PatronsManagerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPatron, setEditingPatron] = useState<Patron | null>(null);
  const [search, setSearch] = useState('');
  const [formData, setFormData] = useState<PatronCreate>(EMPTY_FORM);

  const handleOpenAdd = () => {
    setEditingPatron(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: Patron) => {
    setEditingPatron(p);
    setFormData({
      name: p.name,
      title: p.title ?? '',
      kingdom_or_institution: p.kingdom_or_institution ?? '',
      era: p.era ?? '',
      description: p.description ?? '',
      image_url: p.image_url ?? '',
      source_locale: p.source_locale ?? 'pt-BR',
      translations: p.translations ?? {},
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    const payload: PatronCreate = {
      ...formData,
      title: formData.title || null,
      kingdom_or_institution: formData.kingdom_or_institution || null,
      era: formData.era || null,
      description: formData.description || null,
      image_url: formData.image_url || null,
    };
    if (editingPatron) {
      await onUpdatePatron(editingPatron.id, payload);
    } else {
      await onAddPatron(payload);
    }
    setIsModalOpen(false);
  };

  const filtered = patrons.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.kingdom_or_institution ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.title ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by patron, title, kingdom..."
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
          <span>Add Patron</span>
        </button>
      </div>

      <div className="bg-slate-800/80 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/90 text-gray-400 text-xs uppercase tracking-wider border-b border-slate-700">
                <th className="py-3.5 px-4 font-semibold">Patron</th>
                <th className="py-3.5 px-4 font-semibold">Title / Role</th>
                <th className="py-3.5 px-4 font-semibold">Kingdom / Institution</th>
                <th className="py-3.5 px-4 font-semibold">Era</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400">
                    No patrons registered yet.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-700/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                          {p.image_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={resolveMediaUrl(p.image_url)}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-sm text-amber-400">👑</span>
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-white">{p.name}</div>
                          {p.description && (
                            <div className="text-xs text-gray-400 line-clamp-1 max-w-xs">
                              {p.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-amber-300 text-xs font-medium">
                      {p.title || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-gray-300 text-xs">
                      {p.kingdom_or_institution || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-gray-400 text-xs">{p.era || '—'}</td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="text-xs px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDeletePatron(p.id)}
                        className="text-xs px-2.5 py-1 bg-red-900/50 hover:bg-red-800/80 text-red-200 rounded transition"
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

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">
                {editingPatron ? 'Edit Patron' : 'Add Historical Patron'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white text-xl"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <ImageUploader
                label="Patron Portrait / Coat of Arms"
                value={formData.image_url}
                onChange={(url) => setFormData({ ...formData, image_url: url })}
              />

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. D. Manuel I"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Title / Role
                  </label>
                  <input
                    type="text"
                    value={formData.title ?? ''}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. King of Portugal"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Era / Reign
                  </label>
                  <input
                    type="text"
                    value={formData.era ?? ''}
                    onChange={(e) => setFormData({ ...formData, era: e.target.value })}
                    placeholder="e.g. 1495–1521"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Kingdom / Institution
                </label>
                <input
                  type="text"
                  value={formData.kingdom_or_institution ?? ''}
                  onChange={(e) =>
                    setFormData({ ...formData, kingdom_or_institution: e.target.value })
                  }
                  placeholder="e.g. Kingdom of Portugal / Casa da Índia"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Historical Biography / Sponsorship Notes
                </label>
                <textarea
                  rows={3}
                  value={formData.description ?? ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe how this patron financed or commissioned expeditions..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <TranslationFieldsPanel
                entityType="patron"
                entityId={editingPatron?.id}
                sourceLocale={formData.source_locale ?? 'pt-BR'}
                onSourceLocaleChange={(loc) =>
                  setFormData({ ...formData, source_locale: loc })
                }
                translations={formData.translations ?? {}}
                onTranslationsChange={(next) =>
                  setFormData({ ...formData, translations: next })
                }
                fields={[
                  { key: 'name', label: 'Name', sourceValue: formData.name },
                  { key: 'title', label: 'Title', sourceValue: formData.title ?? '' },
                  {
                    key: 'kingdom_or_institution',
                    label: 'Kingdom / Institution',
                    sourceValue: formData.kingdom_or_institution ?? '',
                  },
                  {
                    key: 'description',
                    label: 'Description',
                    multiline: true,
                    sourceValue: formData.description ?? '',
                  },
                ]}
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-300 hover:text-white bg-slate-800 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-500 rounded-lg transition"
                >
                  {editingPatron ? 'Save Changes' : 'Add Patron'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
