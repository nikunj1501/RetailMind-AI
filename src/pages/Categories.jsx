import React, { useState, useEffect, useMemo } from 'react';
import { getCategories, createCategory, deleteCategory, updateCategory } from '../api';
import { 
  Tags, 
  Plus, 
  Trash2, 
  FolderTree, 
  Tag, 
  X, 
  Pencil, 
  Search, 
  RotateCcw, 
  ArrowUpDown,
  Filter 
} from 'lucide-react';
import { cn } from '../utils/utils';
import ConfirmModal from '../components/ui/ConfirmModal';
import CustomSelect from '../components/ui/CustomSelect';
import Modal from '../components/ui/Modal';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'Category' | 'Sub-Category' | 'Brand'
  const [sortBy, setSortBy] = useState('NAME_ASC'); // 'NAME_ASC' | 'CODE_ASC'
  
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    type: 'Category',
    status: 'Active',
    parentCategory: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm({ name: '', code: '', description: '', type: 'Category', status: 'Active', parentCategory: '' });
  };

  const fetchCats = async () => {
    try {
      setLoading(true);
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCats();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const code = form.code || `CAT-${form.name.slice(0, 4).toUpperCase()}`;
      const payload = { ...form, code, active: form.status === 'Active' };
      if (editingId) {
        const updated = await updateCategory(editingId, payload);
        setCategories(categories.map(c => c._id === editingId ? updated : c));
      } else {
        const created = await createCategory(payload);
        setCategories([created, ...categories]);
      }
      handleCloseModal();
    } catch (err) {
      alert(`Error ${editingId ? 'updating' : 'creating'} category: ` + err.message);
    }
  };

  const handleEditClick = (category) => {
    setForm({
      name: category.name || '',
      code: category.code || '',
      description: category.description || '',
      type: category.type || 'Category',
      status: category.status || (category.active === false ? 'Inactive' : 'Active'),
      parentCategory: category.parentCategory || '',
    });
    setEditingId(category._id);
    setShowModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteCategory(deleteTarget._id);
      setCategories((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      alert('Failed to delete category: ' + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const normalizeCategoryType = (type) => {
    const t = String(type || 'Category').trim().toLowerCase().replace(/[\s_-]+/g, '');
    if (t === 'brand') return 'Brand';
    if (t === 'producttype' || t === 'subcategory' || t === 'subcat') return 'ProductType';
    return 'Category';
  };

  const typeCounts = useMemo(() => {
    const res = { ALL: categories.length, Category: 0, ProductType: 0, Brand: 0 };
    categories.forEach((c) => {
      const t = normalizeCategoryType(c.type);
      if (res[t] !== undefined) res[t]++;
      else res.Category++;
    });
    return res;
  }, [categories]);

  const hasActiveFilters = search || typeFilter !== 'ALL' || sortBy !== 'NAME_ASC';

  const handleClearFilters = () => {
    setSearch('');
    setTypeFilter('ALL');
    setSortBy('NAME_ASC');
  };

  const filtered = useMemo(() => {
    let list = categories.filter((c) => {
      const q = search.toLowerCase();
      const matchSearch = 
        !q || 
        (c.name || '').toLowerCase().includes(q) || 
        (c.code || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q);

      let matchType = true;
      if (typeFilter !== 'ALL') {
        matchType = normalizeCategoryType(c.type) === typeFilter;
      }

      return matchSearch && matchType;
    });

    if (sortBy === 'NAME_ASC') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortBy === 'CODE_ASC') {
      list.sort((a, b) => (a.code || '').localeCompare(b.code || ''));
    }

    return list;
  }, [categories, search, typeFilter, sortBy]);

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">Category Taxonomy</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              {filtered.length} of {categories.length} Taxonomies
            </span>
          </div>
          <p className="text-sm text-muted-foreground">Manage product categories, sub-types, and brand tags.</p>
        </div>
        <button 
          onClick={() => {
            setEditingId(null);
            setForm({ name: '', code: '', description: '', type: 'Category' });
            setShowModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      <div className="flex-1 bg-card border border-border rounded-xl shadow-sm flex flex-col min-h-0 overflow-hidden">
        {/* Search & Filter Bar */}
        <div className="p-3 border-b border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search category name, code, or description..."
              className="w-full pl-9 pr-8 py-1.5 bg-background border border-border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Type Filter Dropdown */}
            <CustomSelect
              value={typeFilter}
              onChange={setTypeFilter}
              icon={Filter}
              className="min-w-[170px]"
              options={[
                { value: 'ALL', label: `All Types (${typeCounts.ALL})` },
                { value: 'Category', label: `Categories (${typeCounts.Category})` },
                { value: 'ProductType', label: `Sub-Categories (${typeCounts.ProductType})` },
                { value: 'Brand', label: `Brand Tags (${typeCounts.Brand})` },
              ]}
            />

            {/* Sort Dropdown */}
            <CustomSelect
              value={sortBy}
              onChange={setSortBy}
              icon={ArrowUpDown}
              className="min-w-[150px]"
              options={[
                { value: 'NAME_ASC', label: 'Name: A to Z' },
                { value: 'CODE_ASC', label: 'Code: A to Z' },
              ]}
            />

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                title="Reset filters"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>
        
        <div className="flex-1 overflow-auto scrollbar-thin overflow-touch">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center space-y-4 min-h-[250px]">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm text-muted-foreground">Loading categories...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground min-h-[250px] p-8 text-center">
              <Tags className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-lg font-medium text-foreground">No categories match your filters</p>
              <p className="text-sm mt-1">Try broadening your search query or switching taxonomy types.</p>
              {hasActiveFilters ? (
                <button
                  onClick={handleClearFilters}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-sm font-medium transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Clear All Filters
                </button>
              ) : (
                <button 
                  onClick={() => setShowModal(true)}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-sm font-medium transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create Category
                </button>
              )}
            </div>
          ) : (
            <table className="w-full min-w-[620px] text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-4 font-medium">Code</th>
                  <th className="px-6 py-4 font-medium">Name</th>
                  <th className="px-6 py-4 font-medium">Type</th>
                  <th className="px-6 py-4 font-medium">Brands Included</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c) => (
                  <tr key={c._id} className="hover:bg-muted/30 transition-colors group">
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded-md bg-muted text-xs font-medium uppercase tracking-wider border border-border/50 text-muted-foreground">
                        {c.code || 'CAT-GEN'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-foreground">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-primary opacity-70" />
                        {c.name}
                      </div>
                      {c.description && <p className="text-xs text-muted-foreground font-normal mt-1">{c.description}</p>}
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-xs font-medium",
                        normalizeCategoryType(c.type) === 'Category' ? "bg-indigo-500/10 text-indigo-500" :
                        normalizeCategoryType(c.type) === 'Brand' ? "bg-emerald-500/10 text-emerald-500" :
                        "bg-amber-500/10 text-amber-500"
                      )}>
                        {c.type === 'ProductType' ? 'Product Type' : (c.type || 'Category')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {c.brands && c.brands.length > 0 ? (
                          c.brands.map((b, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded text-[10px] font-medium bg-foreground/10 text-foreground">
                              {b}
                            </span>
                          ))
                        ) : (
                          <span className="text-muted-foreground text-xs italic">None</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => handleEditClick(c)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                          title="Edit Category"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setDeleteTarget(c)}
                          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                          title="Delete Category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Category Modal */}
      <Modal
        isOpen={showModal}
        onClose={handleCloseModal}
        title={editingId ? 'Edit Category' : 'Add New Category'}
        subtitle={editingId ? `Update taxonomy attributes for "${form.name}"` : 'Define a category, brand tag, or sub-classification for your catalog.'}
        maxWidth="max-w-lg"
        onSubmit={handleSubmit}
        footer={
          <>
            <button
              type="button"
              onClick={handleCloseModal}
              className="px-4 py-2 bg-background border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-all shadow-xs cursor-pointer active:scale-[0.98]"
            >
              {editingId ? 'Save Changes' : 'Create Category'}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Taxonomy Name <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Footwear & Shoes"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Code (Optional)</label>
              <input
                type="text"
                placeholder="e.g. CAT-FOOT"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Taxonomy Type</label>
              <CustomSelect
                className="w-full"
                value={form.type}
                onChange={(val) => setForm({ ...form, type: val })}
                options={[
                  { value: 'Category', label: 'Primary Category' },
                  { value: 'ProductType', label: 'Sub-Category / Type' },
                  { value: 'Brand', label: 'Brand Tag' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Status</label>
              <CustomSelect
                className="w-full"
                value={form.status}
                onChange={(val) => setForm({ ...form, status: val })}
                options={[
                  { value: 'Active', label: 'Active (Visible in Store)' },
                  { value: 'Inactive', label: 'Inactive / Hidden' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Parent Category (Optional)</label>
              <CustomSelect
                className="w-full"
                value={form.parentCategory}
                onChange={(val) => setForm({ ...form, parentCategory: val })}
                options={[
                  { value: '', label: 'None (Top Level Root)' },
                  ...categories
                    .filter((c) => c._id !== editingId && c.type !== 'Brand')
                    .map((c) => ({ value: c.name, label: c.name })),
                ]}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Description &amp; Merchandising Notes</label>
            <textarea
              rows="3"
              placeholder="Brief description of this classification, SEO keywords, or merchandising guidelines..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
            />
          </div>
        </div>
      </Modal>

      {/* Delete Category Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isProcessing={isDeleting}
        title="Confirm Category Deletion"
        message={`Are you sure you want to delete category "${deleteTarget?.name || 'this category'}"? Products in this category may lose their taxonomy tag.`}
        confirmText="Yes, Delete Category"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}
