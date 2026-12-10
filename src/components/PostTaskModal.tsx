import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { CATEGORIES } from '../data/marketplaceData';
import type { UserLocation } from '../types/marketplace';

interface PostTaskModalProps {
  isOpen: boolean;
  initialCategory?: string;
  initialTitle?: string;
  userLocation: UserLocation;
  onClose: () => void;
  onCreateTask: (payload: {
    title: string;
    category: string;
    location: string;
    budget: number;
    when: string;
    desc: string;
  }) => void;
}

export default function PostTaskModal({
  isOpen,
  initialCategory = 'Furniture assembly',
  initialTitle = '',
  userLocation,
  onClose,
  onCreateTask,
}: PostTaskModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [category, setCategory] = useState(initialCategory);
  const [location, setLocation] = useState(userLocation.label);
  const [budget, setBudget] = useState('125');
  const [when, setWhen] = useState('This Weekend');
  const [desc, setDesc] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setCategory(initialCategory);
      setLocation(userLocation.label);
    }
  }, [isOpen, initialTitle, initialCategory, userLocation.label]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !desc.trim()) return;
    onCreateTask({
      title: title.trim(),
      category,
      location: location.trim() || userLocation.label,
      budget: Math.max(15, Number(budget) || 100),
      when: when.trim() || 'Flexible',
      desc: desc.trim(),
    });
    setTitle('');
    setDesc('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-task-heading"
        className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 id="post-task-heading" className="text-xl font-extrabold text-slate-950">
              Post a task for free
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Your task will appear on the live map and start with Pending Escrow protection.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post task dialog"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="post-title" className="block text-xs font-semibold text-slate-700 mb-1">
              What do you need done?
            </label>
            <input
              id="post-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Assemble IKEA PAX wardrobe in bedroom"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="post-category"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Category
              </label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="post-budget"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Estimated Budget (USD)
              </label>
              <input
                id="post-budget"
                type="number"
                min="15"
                required
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="post-location"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Neighborhood / Area
              </label>
              <input
                id="post-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., South Congress"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="post-when" className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Timing
              </label>
              <input
                id="post-when"
                type="text"
                required
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                placeholder="e.g., Today after 5 PM"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="post-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Task Details
            </label>
            <textarea
              id="post-desc"
              rows={3}
              required
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Describe dimensions, parking, stairs, or tools needed..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            Publish Task &amp; Initialize Escrow
          </button>
        </form>
      </div>
    </div>
  );
}
