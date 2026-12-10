'use client';

import React, { useState } from 'react';
import { Character, CharacterCreate, Patron } from '@/types/api';
import { resolveMediaUrl } from '@/services/api';
import ImageUploader from '@/components/admin/ImageUploader';
import TranslationFieldsPanel from '@/components/admin/TranslationFieldsPanel';

interface CharactersManagerProps {
  characters: Character[];
  patrons: Patron[];
  onAddCharacter: (character: CharacterCreate) => Promise<void> | void;
  onUpdateCharacter: (id: number, character: CharacterCreate) => Promise<void> | void;
  onDeleteCharacter: (id: number) => Promise<void> | void;
}

export default function CharactersManager({
  characters,
  patrons,
  onAddCharacter,
  onUpdateCharacter,
  onDeleteCharacter,
}: CharactersManagerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState<CharacterCreate>({
    name: '',
    age: 35,
    gender: 'Male',
    patron: '',
    patron_id: null,
    char_class: 'Navigator',
    description: '',
    image_url: '',
    source_locale: 'pt-BR',
    translations: {},
  });

  const handleOpenAdd = () => {
    setEditingCharacter(null);
    setFormData({
      name: '',
      age: 35,
      gender: 'Male',
      patron: '',
      patron_id: null,
      char_class: 'Navigator',
      description: '',
      image_url: '',
      source_locale: 'pt-BR',
      translations: {},
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: Character) => {
    setEditingCharacter(c);
    setFormData({
      name: c.name,
      age: c.age,
      gender: c.gender,
      patron: c.patron,
      patron_id: c.patron_id ?? c.patron_entity?.id ?? null,
      char_class: c.char_class,
      description: c.description,
      image_url: c.image_url ?? '',
      source_locale: c.source_locale ?? 'pt-BR',
      translations: c.translations ?? {},
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    if (editingCharacter) {
      await onUpdateCharacter(editingCharacter.id, formData);
    } else {
      await onAddCharacter(formData);
    }
    setIsModalOpen(false);
  };

  const filteredCharacters = characters.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.char_class.toLowerCase().includes(search.toLowerCase()) ||
      c.patron.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by name, class, patron..."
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
          <span>Add Character</span>
        </button>
      </div>

      {/* Table list */}
      <div className="bg-slate-800/80 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-slate-900/60 text-xs uppercase text-gray-400 border-b border-slate-700">
              <tr>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Class</th>
                <th className="px-6 py-3">Age / Gender</th>
                <th className="px-6 py-3">Patron</th>
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {filteredCharacters.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-400">
                    No characters found. Click &ldquo;Add Character&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filteredCharacters.map((char) => (
                  <tr key={char.id} className="hover:bg-slate-700/30 transition">
                    <td className="px-6 py-4 font-mono text-xs text-gray-400">#{char.id}</td>
                    <td className="px-6 py-4 font-semibold text-white">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                          {char.image_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={resolveMediaUrl(char.image_url)}
                              alt={char.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-slate-500">👤</span>
                          )}
                        </div>
                        <span>{char.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded bg-slate-900 text-xs font-semibold text-blue-300 border border-slate-700">
                        {char.char_class}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-300">
                      {char.age} yrs • {char.gender}
                    </td>
                    <td className="px-6 py-4 text-xs text-amber-300/90">
                      {char.patron_entity?.name || char.patron || '—'}
                    </td>
                    <td className="px-6 py-4 max-w-xs truncate text-gray-400" title={char.description}>
                      {char.description || '—'}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleOpenEdit(char)}
                        className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-xs font-medium rounded text-slate-200 transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDeleteCharacter(char.id)}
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
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-lg shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <h3 className="text-lg font-bold text-white">
                {editingCharacter ? `Edit Character #${editingCharacter.id}` : 'Create New Character'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <ImageUploader
                label="Character Portrait"
                value={formData.image_url}
                onChange={(url) => setFormData({ ...formData, image_url: url })}
              />

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vasco da Gama"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Age</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.age}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      setFormData({ ...formData, age: isNaN(val) ? 0 : Math.max(0, val) });
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Gender</label>
                  <input
                    type="text"
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Class / Role *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Navigator, Noble, Captain"
                    value={formData.char_class}
                    onChange={(e) => setFormData({ ...formData, char_class: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Patron / Sponsor</label>
                  <select
                    value={formData.patron_id ?? ''}
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      const selected = patrons.find((p) => p.id === val);
                      setFormData({
                        ...formData,
                        patron_id: val,
                        patron: selected ? selected.name : formData.patron,
                      });
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">None / Custom text</option>
                    {patrons.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.title ? ` (${p.title})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Biography / Description</label>
                <textarea
                  rows={3}
                  placeholder="Historical biography and notable exploits..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <TranslationFieldsPanel
                entityType="character"
                entityId={editingCharacter?.id}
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
                  {
                    key: 'char_class',
                    label: 'Role / Class',
                    sourceValue: formData.char_class,
                  },
                  {
                    key: 'description',
                    label: 'Biography / Description',
                    multiline: true,
                    sourceValue: formData.description,
                  },
                ]}
              />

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
                  {editingCharacter ? 'Save Changes' : 'Create Character'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
