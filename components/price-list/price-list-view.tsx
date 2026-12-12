"use client";

import React, { useState } from "react";
import {
  usePriceList,
  useCreatePriceListItem,
  useUpdatePriceListItem,
  useDeletePriceListItem,
  usePriceListCategories,
  useCreatePriceListCategory,
  useRenamePriceListCategory,
  useDeletePriceListCategory,
} from "@/hooks/queries/use-price-list";
import { IconPlus, IconEdit, IconTrash } from "@/components/ui/icons";
import { AlertPopup, type AlertPopupState } from "@/components/ui/alert-popup";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { PriceListItem } from "@/types";

const EMPTY_FORM = {
  name: "",
  description: "",
  practicalBenefit: "",
  timeline: "",
  category: "",
  unitPrice: "0.00",
  unit: "pz",
  isActive: true,
};

export function PriceListView() {
  const { data: items = [], isLoading: loading } = usePriceList();
  const { data: dbCategories = [] } = usePriceListCategories();
  const createItem = useCreatePriceListItem();
  const updateItem = useUpdatePriceListItem();
  const deleteItem = useDeletePriceListItem();
  const createCategory = useCreatePriceListCategory();
  const renameCategory = useRenamePriceListCategory();
  const deleteCategory = useDeletePriceListCategory();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isNewCategory, setIsNewCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState("");
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState<{
    oldName: string;
    newName: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categorySaving =
    createCategory.isPending || renameCategory.isPending || deleteCategory.isPending;

  const allCategories = React.useMemo(() => {
    const set = new Set<string>(dbCategories.map((c) => c.name));
    for (const item of items) {
      const cat = item.category?.trim();
      if (cat) set.add(cat);
    }
    return Array.from(set);
  }, [dbCategories, items]);

  const filteredManagerCategories = React.useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return allCategories;
    return allCategories.filter((cat) => cat.toLowerCase().includes(q));
  }, [allCategories, categorySearch]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setError(null);
    try {
      await createCategory.mutateAsync(trimmed);
      setNewCategoryName("");
      setPopupAlert({
        title: "Categoria creata",
        message: `La categoria "${trimmed}" è stata creata con successo.`,
        variant: "info",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore nella creazione della categoria";
      setError(msg);
      setPopupAlert({
        title: "Errore",
        message: msg,
        variant: "error",
      });
    }
  };

  const handleRenameCategory = async (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingCategory(null);
      return;
    }
    setError(null);
    try {
      await renameCategory.mutateAsync({ oldName, newName: trimmed });
      if (categoryFilter === oldName) setCategoryFilter(trimmed);
      if (form.category === oldName) setForm((prev) => ({ ...prev, category: trimmed }));
      setEditingCategory(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore durante la rinomina della categoria");
    }
  };

  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<PriceListItem | null>(null);
  const [popupAlert, setPopupAlert] = useState<AlertPopupState | null>(null);

  const handleDeleteCategory = (catName: string) => {
    setCategoryToDelete(catName);
  };

  const confirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    const catName = categoryToDelete;
    setError(null);
    try {
      await deleteCategory.mutateAsync(catName);
      if (categoryFilter === catName) setCategoryFilter("all");
      if (form.category === catName) {
        setForm((prev) => ({ ...prev, category: "" }));
      }
      setCategoryToDelete(null);
      setPopupAlert({
        title: "Categoria eliminata",
        message: `La categoria "${catName}" è stata eliminata.`,
        variant: "info",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Errore durante l'eliminazione della categoria";
      setError(msg);
      setCategoryToDelete(null);
      setPopupAlert({
        title: "Errore",
        message: msg,
        variant: "error",
      });
    }
  };

  const saving = createItem.isPending || updateItem.isPending;

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setShowForm(true);
  };

  const openEdit = (item: PriceListItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description ?? "",
      practicalBenefit: item.practicalBenefit ?? "",
      timeline: item.timeline ?? "",
      category: item.category,
      unitPrice: item.unitPrice,
      unit: item.unit,
      isActive: item.isActive,
    });
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        ...form,
        unitPrice: parseFloat(form.unitPrice) || 0,
      };
      if (editingId) {
        await updateItem.mutateAsync({ id: editingId, payload });
      } else {
        await createItem.mutateAsync(payload);
        setPopupAlert({
          title: "Voce creata",
          message: `La voce "${form.name.trim()}" è stata creata con successo.`,
          variant: "info",
        });
      }
      setShowForm(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Errore nel salvataggio della voce.";
      setError(message);
      setPopupAlert({ title: "Errore", message, variant: "error" });
    }
  };

  const handleDelete = (item: PriceListItem) => {
    setItemToDelete(item);
  };

  const confirmDeleteItem = async () => {
    if (!itemToDelete) return;
    const item = itemToDelete;
    try {
      await deleteItem.mutateAsync(item.id);
      setItemToDelete(null);
      setPopupAlert({
        title: "Voce eliminata",
        message: `La voce "${item.name}" è stata eliminata.`,
        variant: "info",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Impossibile eliminare la voce.";
      setItemToDelete(null);
      setError(message);
      setPopupAlert({ title: "Errore", message, variant: "error" });
    }
  };

  const filtered = items.filter((item) => {
    const matchesCategory =
      categoryFilter === "all" || item.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      (item.description ?? "").toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="price-list-section space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Listino Prezzi
          </h2>
          <p className="text-sm text-slate-500">
            Voci frequenti riutilizzabili con prezzi base per velocizzare i preventivi.
          </p>
</div>
        <button
          type="button"
          onClick={openCreate}
          className="price-list-create-button inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563eb] border border-[#3b82f6] text-white text-sm font-semibold hover:bg-[#3b82f6] shadow-xs transition-colors cursor-pointer"
        >
          <IconPlus className="w-4 h-4" />
          Nuova Voce
        </button>
</div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
</div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cerca voce (es. finestra PVC, zanzariera...)"
          className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/20"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/20"
        >
          <option value="all">Tutte le categorie</option>
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowCategoryManager((prev) => !prev)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          {showCategoryManager ? "Chiudi categorie" : "Gestisci categorie"}
        </button>
</div>

      {/* Category Manager */}
      {showCategoryManager && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Gestione categorie
              </h3>
              <p className="text-xs text-slate-500">
                Crea, rinomina o elimina le categorie del listino.
              </p>
</div>
</div>

          <form onSubmit={handleAddCategory} className="price-list-category-form flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Nuova categoria (es. tapparelle)..."
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={!newCategoryName.trim() || categorySaving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] border border-[#3b82f6] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#3b82f6] disabled:opacity-50 cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              Aggiungi
            </button>
          </form>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              placeholder="Filtra categorie..."
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
</div>

          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {filteredManagerCategories.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500">
                Nessuna categoria trovata.
</div>
            ) : (
              filteredManagerCategories.map((cat) => {
                const count = items.filter((i) => i.category === cat).length;
                const isEditing = editingCategory?.oldName === cat;
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={editingCategory.newName}
                          onChange={(e) =>
                            setEditingCategory({
                              oldName: cat,
                              newName: e.target.value,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleRenameCategory(cat, editingCategory.newName);
                            } else if (e.key === "Escape") {
                              setEditingCategory(null);
                            }
                          }}
                          className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"
                        />
                        <button
                          type="button"
                          disabled={categorySaving}
                          onClick={() =>
                            handleRenameCategory(cat, editingCategory.newName)
                          }
                          className="rounded-lg bg-[#2563eb] border border-[#3b82f6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3b82f6] disabled:opacity-50"
                        >
                          Salva
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategory(null)}
                          className="cancel-button rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Annulla
                        </button>
</div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-800">{cat}</span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                            {count} {count === 1 ? "voce" : "voci"}
                          </span>
</div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={categorySaving}
                            onClick={() =>
                              setEditingCategory({ oldName: cat, newName: cat })
                            }
                            title="Rinomina categoria"
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 disabled:opacity-50"
                          >
                            <IconEdit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={categorySaving}
                            onClick={() => handleDeleteCategory(cat)}
                            title="Elimina categoria"
                            className="p-1.5 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 disabled:opacity-50"
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
</div>
                      </>
                    )}
</div>
                );
              })
            )}
</div>
</div>
      )}

      {/* Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            {editingId ? "Modifica voce di listino" : "Nuova voce di listino"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nome voce *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Es. Finestra PVC 2 ante"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
</div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Categoria
              </label>
              {isNewCategory ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    autoFocus
                    value={customCategory}
                    onChange={(e) => {
                      setCustomCategory(e.target.value);
                      setForm({ ...form, category: e.target.value });
                    }}
                    placeholder="Es. tapparelle"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewCategory(false);
                      setCustomCategory("");
                      setForm({ ...form, category: allCategories[0] || "" });
                    }}
                    className="cancel-button shrink-0 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Annulla
                  </button>
</div>
              ) : (
                <select
                  value={
                    form.category === "" || allCategories.includes(form.category)
                      ? form.category
                      : "__new__"
                  }
                  onChange={(e) => {
                    if (e.target.value === "__new__") {
                      setIsNewCategory(true);
                      setCustomCategory("");
                      setForm({ ...form, category: "" });
                    } else {
                      setForm({ ...form, category: e.target.value });
                    }
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Senza categoria</option>
                  {allCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__new__">+ Nuova categoria...</option>
                </select>
              )}
</div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Prezzo base (€) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.unitPrice}
                onChange={(e) =>
                  setForm({ ...form, unitPrice: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
</div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Unità
              </label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="pz / mq / ml"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
</div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                  className="rounded border-slate-300"
                />
                Attiva
              </label>
</div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Descrizione
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
</div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tempistiche
              </label>
              <input
                type="text"
                value={form.timeline}
                onChange={(e) =>
                  setForm({ ...form, timeline: e.target.value })
                }
                placeholder="Es. 3-4 settimane dalla conferma"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
</div>
</div>
          <div className="price-list-form-actions flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="cancel-button px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#2563eb] border border-[#3b82f6] text-white text-sm font-semibold hover:bg-[#3b82f6] disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Salvataggio..." : "Salva"}
            </button>
</div>
        </form>
      )}

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Caricamento listino...
</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Nessuna voce presente nel listino.
</div>
        ) : (
          <>
          <table className="hidden w-full text-left text-sm md:table">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Voce</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Prezzo base</th>
                <th className="px-4 py-3">Stato</th>
                <th className="px-4 py-3 text-right">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    {item.description && (
                      <div className="text-xs text-slate-500 truncate max-w-md">
                        {item.description}
</div>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-600">
                    {item.category}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    € {parseFloat(item.unitPrice).toFixed(2)} / {item.unit}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        item.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.isActive ? "Attiva" : "Disattiva"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                      title="Modifica"
                    >
                      <IconEdit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="inline-flex items-center p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Elimina"
                    >
                      <IconTrash className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="divide-y divide-slate-100 md:hidden">
            {filtered.map((item) => (
              <article key={item.id} className="price-list-mobile-item p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words text-sm font-semibold text-slate-900">
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="mt-1 break-words text-xs leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      item.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.isActive ? "Attiva" : "Disattiva"}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">Categoria</p>
                    <p className="mt-0.5 truncate capitalize text-slate-600">{item.category || "Senza categoria"}</p>
                  </div>
                  <div className="min-w-0 text-right">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">Prezzo base</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      € {parseFloat(item.unitPrice).toFixed(2)} / {item.unit}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <IconEdit className="h-3.5 w-3.5" />
                    Modifica
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-100 px-3 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                    Elimina
                  </button>
                </div>
              </article>
            ))}
          </div>
          </>
        )}
</div>

      <ConfirmDialog
        isOpen={itemToDelete !== null}
        title="Elimina voce"
        description={itemToDelete ? `Eliminare la voce \"${itemToDelete.name}\" dal listino?` : ""}
        confirmLabel="Elimina"
        onCancel={() => setItemToDelete(null)}
        onConfirm={confirmDeleteItem}
        loading={deleteItem.isPending}
      />
      <ConfirmDialog
        isOpen={categoryToDelete !== null}
        title="Elimina categoria"
        description={
          categoryToDelete
            ? (() => {
                const affectedCount = items.filter(
                  (item) => item.category === categoryToDelete
                ).length;
                return affectedCount > 0
                  ? `Eliminare la categoria "${categoryToDelete}"? Le ${affectedCount} voci associate resteranno senza categoria.`
                  : `Eliminare la categoria "${categoryToDelete}"?`;
              })()
            : ""
        }
        confirmLabel="Elimina"
        onCancel={() => setCategoryToDelete(null)}
        onConfirm={confirmDeleteCategory}
        loading={deleteCategory.isPending}
      />
      <AlertPopup alert={popupAlert} onClose={() => setPopupAlert(null)} />
</div>
  );
}
