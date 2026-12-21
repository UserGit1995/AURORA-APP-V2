import React, { useState, useMemo, useDeferredValue, useEffect } from 'react';
import { useCardRenderer } from '../nuova/cardContext';
import { imageFirst } from '../utils/imageFirst';
import { AdminImageFinderButton } from './AdminImageFinderButton';
import { AdminRemoveBgButton } from './AdminRemoveBgButton';
import { Folder, Tag, Star, Flame, Filter, Heart, Plus, Check, Search, SlidersHorizontal, Scale, CheckSquare, Square, ShoppingBag, X, Layers, CheckCircle2, FileSpreadsheet, Download, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Category, Product } from '../types';
import { parseQuery, scoreAllProducts } from '../utils/productSearch';
import { NavTab } from './Sidebar';
import { exportProductsToCsv } from '../utils/catalogCsvExporter';
import { useAdmin } from '../context/AdminContext';
import { PLACEHOLDER_IMAGE } from '../utils/imageRepair';

interface CatalogViewProps {
  viewType: NavTab;
  categories: Category[];
  products: Product[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  // Se presente, all'apertura della categoria si parte già filtrando su questa sottocategoria
  initialSubcategoryId?: string | null;
  favorites: string[];
  onToggleFavorite: (productId: string) => void;
  comparedProductIds?: string[];
  onToggleCompare?: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, e: React.MouseEvent) => void;
  onBulkAddToCart?: (products: Product[]) => void;
  onBulkAddToFavorites?: (productIds: string[]) => void;
  searchQuery: string;
  onOpenRestockAnalysis?: (focusProductId?: string) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  viewType,
  categories,
  products,
  selectedCategoryId,
  onSelectCategory,
  initialSubcategoryId = null,
  favorites,
  onToggleFavorite,
  comparedProductIds = [],
  onToggleCompare,
  onSelectProduct,
  onAddToCart,
  onBulkAddToCart,
  onBulkAddToFavorites,
  searchQuery,
  onOpenRestockAnalysis,
}) => {
  const { isBusinessCustomer, vatFactor, vatPercent } = useAdmin();
  // Grafica nuova: schede prodotto disegnate dalla grafica nuova (null = grafica classica)
  const nuovaCard = useCardRenderer();
  const [activeFilterCategory, setActiveFilterCategory] = useState<string | null>(selectedCategoryId);
  const [quickFilter, setQuickFilter] = useState<'tutti' | 'offerta' | 'bestseller' | 'eco' | 'medico'>('tutti');
  const [sortBy, setSortBy] = useState<'popolarita' | 'prezzo-asc' | 'prezzo-desc' | 'nome'>('popolarita');
  // Con migliaia di prodotti, disegnarli tutti insieme nella pagina manda in
  // tilt lo scroll su telefono. Mostriamo un blocco alla volta e carichiamo
  // il resto solo quando l'utente arriva in fondo o clicca "Carica altri".
  // A PAGINE: nella pagina restano sempre al massimo PAGE_SIZE prodotti (e foto).
  // Prima con "Carica altri" si accumulavano centinaia di foto e i telefoni si bloccavano.
  const PAGE_SIZE = 48;
  const [page, setPage] = useState(0);
  const listTopRef = React.useRef<HTMLDivElement>(null);
  const goToPage = (n: number) => {
    setPage(n);
    listTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  };
  const [activeFilterSubCategory, setActiveFilterSubCategory] = useState<string | null>(null);
  const [activeFilterSubSubCategory, setActiveFilterSubSubCategory] = useState<string | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState<boolean>(false);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [isExportingCsv, setIsExportingCsv] = useState<boolean>(false);
  const [bulkFeedback, setBulkFeedback] = useState<{ type: 'cart' | 'fav' | 'csv'; count: number } | null>(null);

  React.useEffect(() => {
    setActiveFilterCategory(selectedCategoryId);
    const belongs =
      !!initialSubcategoryId &&
      !!categories.find((c) => c.id === selectedCategoryId)?.subCategories?.some((s) => s.id === initialSubcategoryId);
    setActiveFilterSubCategory(belongs ? initialSubcategoryId : null);
    setActiveFilterSubSubCategory(null);
  }, [selectedCategoryId, initialSubcategoryId]);

  React.useEffect(() => {
    setPage(0);
  }, [activeFilterCategory, activeFilterSubCategory, activeFilterSubSubCategory, quickFilter, sortBy, searchQuery, viewType]);

  const currentSelectedCategory = useMemo(() => {
    return categories.find((c) => c.id === activeFilterCategory);
  }, [categories, activeFilterCategory]);

  const currentSelectedSubCategory = useMemo(() => {
    return currentSelectedCategory?.subCategories?.find((s) => s.id === activeFilterSubCategory);
  }, [currentSelectedCategory, activeFilterSubCategory]);

  // Nelle categorie organizzate marca -> tipologia il cliente sceglie prima la TIPOLOGIA
  // (es. Shampoo) e poi, se vuole, la MARCA. Le categorie Ho.Re.Ca. (solo sezioni) restano come prima.
  const typeMode = !!currentSelectedCategory?.subCategories?.some((s) => (s.subSubCategories?.length || 0) > 0);
  const normName = (n?: string | null) => (n || '').trim().toLowerCase();
  const level2Options = useMemo(() => {
    const subs = currentSelectedCategory?.subCategories || [];
    if (!typeMode) return subs.map((s) => ({ id: s.id, name: s.name, image: s.image }));
    const inCategory = products.filter((p) => p.categoryId === currentSelectedCategory?.id);
    const names = new Map<string, string>();
    for (const p of inCategory) {
      const k = normName(p.subSubCategoryName);
      if (k && !names.has(k)) names.set(k, (p.subSubCategoryName || '').trim());
    }
    return Array.from(names.entries())
      .map(([k, name]) => ({ id: 't:' + k, name, image: undefined as string | undefined }))
      .sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }, [currentSelectedCategory, typeMode, products]);
  const level3Options = useMemo(() => {
    if (!activeFilterSubCategory) return [];
    if (!activeFilterSubCategory.startsWith('t:')) {
      return (currentSelectedSubCategory?.subSubCategories || []).map((s) => ({ id: s.id, name: s.name, image: s.image }));
    }
    const key = activeFilterSubCategory.slice(2);
    const brandIds = new Set(
      products
        .filter((p) => p.categoryId === currentSelectedCategory?.id && normName(p.subSubCategoryName) === key && p.subCategoryId)
        .map((p) => p.subCategoryId as string)
    );
    return (currentSelectedCategory?.subCategories || [])
      .filter((b) => brandIds.has(b.id))
      .map((b) => ({ id: b.id, name: b.name, image: b.image }))
      .sort((a, b) => {
        const other = (n: string) => (/^(altre marche|linea professionale)$/i.test(n) ? 1 : 0);
        return other(a.name) - other(b.name) || a.name.localeCompare(b.name, 'it');
      });
  }, [activeFilterSubCategory, currentSelectedSubCategory, currentSelectedCategory, products]);

  // il pulsante scelto (tipologia / marca) resta sempre in vista nella sua fila, anche sul telefono
  useEffect(() => {
    const t = window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('button[data-pill-on="1"]').forEach((b) => {
        const row = b.parentElement;
        if (!row || row.scrollWidth <= row.clientWidth) return;
        const left = b.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
        if (left < row.scrollLeft || left + b.offsetWidth > row.scrollLeft + row.clientWidth) {
          row.scrollLeft = Math.max(0, left - (row.clientWidth - b.offsetWidth) / 2);
        }
      });
    }, 60);
    return () => window.clearTimeout(t);
  }, [activeFilterSubCategory, activeFilterSubSubCategory]);

  const getHeaderInfo = () => {
    switch (viewType) {
      case 'offerte':
        return {
          title: 'Promozioni e Offerte del Mese',
          description: 'Sconti quantità e promozioni speciali riservate per distributori e rivenditori.',
          icon: <Tag className="w-5 h-5 fill-amber-400/30 text-amber-400" />,
        };
      case 'novita':
        return {
          title: 'Nuovi Arrivi e Nuove Formulazioni',
          description: 'Le ultime novità in catalogo per igiene professionale e sanificazione avanzata.',
          icon: <Star className="w-5 h-5 text-sky-400" />,
        };
      case 'piu-venduti':
        return {
          title: 'I Più Venduti - Top B2B',
          description: 'I prodotti con la maggiore rotazione di magazzino e gradimento dai clienti.',
          icon: <Flame className="w-5 h-5 text-amber-400" />,
        };
      case 'categorie':
      default:
        return {
          title: 'Catalogo Generale Prodotti',
          description: 'Tutte le linee di prodotto per la pulizia professionale, cura persona e igiene.',
          icon: <Folder className="w-5 h-5 text-sky-400" />,
        };
    }
  };

  const headerInfo = getHeaderInfo();

  // La ricerca su migliaia di prodotti viene calcolata "dietro le quinte":
  // mentre si scrive la tastiera resta fluida anche sui telefoni meno potenti
  const deferredQuery = useDeferredValue(searchQuery);
  const searchTokens = useMemo(() => parseQuery(deferredQuery), [deferredQuery]);
  // Punteggio di pertinenza di ogni prodotto trovato (null = nessuna ricerca attiva)
  const searchScores = useMemo(
    () => (searchTokens.length > 0 ? scoreAllProducts(products, deferredQuery) : null),
    [products, deferredQuery, searchTokens]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Tab filter
      if (viewType === 'offerte' && !product.isOffer && !product.discountPercent) {
        return false;
      }
      // Barra filtri rapidi
      if (quickFilter === 'offerta' && !product.isOffer && !product.discountPercent) {
        return false;
      }
      if (quickFilter === 'bestseller' && !product.isBestseller) {
        return false;
      }
      if (quickFilter === 'eco' && !product.isEco) {
        return false;
      }
      if (quickFilter === 'medico' && !product.isMedicalDevice) {
        return false;
      }
      // Category filter (Level 1)
      if (activeFilterCategory && product.categoryId !== activeFilterCategory) {
        return false;
      }
      // SubCategory filter (Level 2)
      if (activeFilterSubCategory) {
        if (activeFilterSubCategory.startsWith('t:')) {
          if ((product.subSubCategoryName || '').trim().toLowerCase() !== activeFilterSubCategory.slice(2)) return false;
        } else if (product.subCategoryId !== activeFilterSubCategory) {
          return false;
        }
      }
      // SubSubCategory filter (Level 3)
      if (activeFilterSubSubCategory) {
        // in modalità tipologia il secondo filtro è la marca (livello 1)
        const val = activeFilterSubCategory?.startsWith('t:') ? product.subCategoryId : product.subSubCategoryId;
        if (val !== activeFilterSubSubCategory) return false;
      }
      // Ricerca: tutte le parole devono comparire (singolare/plurale, accenti e maiuscole ignorati)
      if (searchScores && !searchScores.has(product)) {
        return false;
      }
      return true;
    });
  }, [products, viewType, activeFilterCategory, activeFilterSubCategory, activeFilterSubSubCategory, searchScores, quickFilter]);

  // In ogni ordinamento i prodotti senza foto vanno sempre in fondo
  const sortedProducts = useMemo(() => imageFirst(sortProducts()), [filteredProducts, sortBy, searchScores]);

  function sortProducts() {
    const arr = [...filteredProducts];
    switch (sortBy) {
      case 'prezzo-asc':
        return arr.sort((a, b) => a.price - b.price);
      case 'prezzo-desc':
        return arr.sort((a, b) => b.price - a.price);
      case 'nome':
        return arr.sort((a, b) => a.name.localeCompare(b.name, 'it'));
      case 'popolarita':
      default:
        // Con una ricerca attiva: prima le corrispondenze migliori. Altrimenti popolarità:
        // prima i più venduti, poi quelli in evidenza, poi il resto.
        if (searchScores) {
          return arr.sort((a, b) => (searchScores.get(b) || 0) - (searchScores.get(a) || 0));
        }
        return arr.sort((a, b) => {
          const score = (p: typeof a) => (p.isBestseller ? 2 : 0) + (p.isFeatured ? 1 : 0);
          return score(b) - score(a);
        });
    }
  }

  const selectedProducts = useMemo(() => {
    return products.filter((p) => selectedProductIds.includes(p.id));
  }, [products, selectedProductIds]);

  const totalSelectedPrice = useMemo(() => {
    return selectedProducts.reduce((acc, p) => acc + p.price, 0);
  }, [selectedProducts]);

  const toggleSelectProduct = (productId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleSelectAllVisible = () => {
    const visibleIds = sortedProducts.map((p) => p.id);
    const allSelected = visibleIds.every((id) => selectedProductIds.includes(id));
    if (allSelected) {
      setSelectedProductIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedProductIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleClearSelection = () => {
    setSelectedProductIds([]);
  };

  const handleExitSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedProductIds([]);
  };

  const handleBulkAddSelectedToCart = () => {
    if (selectedProducts.length === 0) return;
    if (onBulkAddToCart) {
      onBulkAddToCart(selectedProducts);
    } else {
      selectedProducts.forEach((p) => onAddToCart(p, {} as any));
    }
    const count = selectedProducts.length;
    setBulkFeedback({ type: 'cart', count });
    setTimeout(() => setBulkFeedback(null), 3000);
    setSelectedProductIds([]);
  };

  const handleBulkAddSelectedToFavorites = () => {
    if (selectedProductIds.length === 0) return;
    if (onBulkAddToFavorites) {
      onBulkAddToFavorites(selectedProductIds);
    } else {
      selectedProductIds.forEach((id) => {
        if (!favorites.includes(id)) {
          onToggleFavorite(id);
        }
      });
    }
    const count = selectedProductIds.length;
    setBulkFeedback({ type: 'fav', count });
    setTimeout(() => setBulkFeedback(null), 3000);
    setSelectedProductIds([]);
  };

  const handleExportSelectedToCsv = () => {
    if (selectedProducts.length === 0) return;
    setIsExportingCsv(true);
    try {
      exportProductsToCsv(selectedProducts, 'aurora_inventario_prodotti', vatPercent);
      const count = selectedProducts.length;
      setBulkFeedback({ type: 'csv', count });
      setTimeout(() => setBulkFeedback(null), 3500);
    } catch (err) {
      console.error('Errore durante esportazione CSV inventario:', err);
    } finally {
      setIsExportingCsv(false);
    }
  };

  const allVisibleSelected = 
    sortedProducts.length > 0 && 
    sortedProducts.every((p) => selectedProductIds.includes(p.id));

  return (
    <div className="w-full animate-in fade-in duration-200 relative pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#0d1420] border border-[#1c2433]">
            {headerInfo.icon}
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {headerInfo.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {headerInfo.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          {/* Selection Mode Toggle Button */}
          <button
            id="toggle-selection-mode-btn"
            type="button"
            onClick={() => {
              if (isSelectionMode) {
                handleExitSelectionMode();
              } else {
                setIsSelectionMode(true);
              }
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
              isSelectionMode
                ? 'bg-sky-500/20 text-sky-300 border-sky-400/50 shadow-xs shadow-sky-950/40'
                : 'bg-[#0d1420] hover:bg-[#1a2230] text-slate-500 hover:text-white border-[#1c2433]'
            }`}
            title={isSelectionMode ? 'Disattiva selezione multipla' : 'Attiva modalità selezione multipla'}
          >
            <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
            <span>{isSelectionMode ? 'Modalità Selezione Attiva' : 'Selezione Multipla'}</span>
            {selectedProductIds.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-sky-500 text-white text-[10px] font-bold">
                {selectedProductIds.length}
              </span>
            )}
          </button>

          {onOpenRestockAnalysis && (
            <button
              id="catalog-restock-analysis-btn"
              onClick={() => onOpenRestockAnalysis()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-sky-950/40 transition-all hover:scale-[1.02] shrink-0"
              title="Analisi previsionale del riordino merci"
            >
              <Star className="w-3.5 h-3.5 text-sky-200 animate-pulse" />
              <span>Analisi Riordino</span>
            </button>
          )}
        </div>
      </div>

      {/* Selection Mode Action Banner Toolbar (when active) */}
      <AnimatePresence>
        {isSelectionMode && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            className="mb-5 overflow-hidden"
          >
            <div className="bg-[#0d1420] border border-sky-500/40 rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg shadow-sky-950/30">
              <div className="flex items-center gap-2.5">
                <button
                  id="select-all-visible-btn"
                  type="button"
                  onClick={handleSelectAllVisible}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0d1420] hover:bg-[#1a2230] text-xs font-semibold text-sky-200 border border-sky-500/30 transition-colors"
                >
                  {allVisibleSelected ? (
                    <>
                      <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                      <span>Deseleziona Visibili ({sortedProducts.length})</span>
                    </>
                  ) : (
                    <>
                      <Square className="w-3.5 h-3.5 text-sky-400" />
                      <span>Seleziona Visibili ({sortedProducts.length})</span>
                    </>
                  )}
                </button>

                {selectedProductIds.length > 0 && (
                  <button
                    id="clear-selection-btn"
                    type="button"
                    onClick={handleClearSelection}
                    className="text-xs text-slate-500 hover:text-white underline transition-colors px-2 py-1"
                  >
                    Azzera ({selectedProductIds.length})
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-slate-300 font-medium mr-1 hidden sm:inline">
                  <strong className="text-sky-300">{selectedProductIds.length}</strong> selezionati
                  {selectedProductIds.length > 0 && (
                    <span className="text-slate-300 ml-1">
                      (€ {isBusinessCustomer ? (totalSelectedPrice * vatFactor).toFixed(2) : totalSelectedPrice.toFixed(2)}{' '}
                      )
                    </span>
                  )}
                </span>

                {/* Export Selected to CSV */}
                <button
                  id="bulk-export-csv-btn"
                  type="button"
                  disabled={selectedProductIds.length === 0 || isExportingCsv}
                  onClick={handleExportSelectedToCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0d1420] hover:bg-[#1a2230] disabled:opacity-40 disabled:cursor-not-allowed text-sky-200 border border-sky-400/30 transition-colors shadow-xs"
                  title="Esporta i prodotti selezionati in formato CSV per la gestione dell'inventario e riordini offline"
                >
                  {isExportingCsv ? (
                    <Loader2 className="w-3.5 h-3.5 text-sky-400 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="w-3.5 h-3.5 text-sky-400" />
                  )}
                  <span>Esporta CSV ({selectedProductIds.length})</span>
                </button>

                <button
                  id="bulk-add-favorites-btn"
                  type="button"
                  disabled={selectedProductIds.length === 0}
                  onClick={handleBulkAddSelectedToFavorites}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0d1420] hover:bg-[#1a2230] disabled:opacity-40 disabled:cursor-not-allowed text-rose-300 border border-rose-500/30 transition-colors"
                >
                  <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400/20" />
                  <span>Ai Preferiti ({selectedProductIds.length})</span>
                </button>

                <button
                  id="bulk-add-cart-btn"
                  type="button"
                  disabled={selectedProductIds.length === 0}
                  onClick={handleBulkAddSelectedToCart}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-md shadow-sky-950/40 transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Al Carrello ({selectedProductIds.length})</span>
                </button>

                <button
                  id="close-selection-mode-btn"
                  type="button"
                  onClick={handleExitSelectionMode}
                  className="p-1.5 rounded-xl text-slate-500 hover:text-white hover:bg-[#1a2230] transition-colors ml-1"
                  title="Esci dalla modalità selezione"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Feedback Toast Banner */}
      <AnimatePresence>
        {bulkFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mb-4 p-3 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 shadow-lg ${
              bulkFeedback.type === 'csv'
                ? 'bg-sky-950/90 border-sky-500/40 text-sky-200'
                : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {bulkFeedback.type === 'csv' ? (
                <FileSpreadsheet className="w-4 h-4 text-sky-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>
                {bulkFeedback.type === 'cart'
                  ? `${bulkFeedback.count} ${bulkFeedback.count === 1 ? 'prodotto aggiunto' : 'prodotti aggiunti'} al carrello con successo!`
                  : bulkFeedback.type === 'fav'
                  ? `${bulkFeedback.count} ${bulkFeedback.count === 1 ? 'prodotto salvato' : 'prodotti salvati'} nei preferiti con successo!`
                  : `File CSV generato e scaricato per ${bulkFeedback.count} ${bulkFeedback.count === 1 ? 'prodotto' : 'prodotti'}! Pronto per Excel & inventario.`}
              </span>
            </div>
            <button
              onClick={() => setBulkFeedback(null)}
              className="text-slate-500 hover:text-white p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3-Level Category Filter Bars */}
      <div className="space-y-2.5 mb-5">
        {/* Level 1: Main Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => {
              setActiveFilterCategory(null);
              setActiveFilterSubCategory(null);
              setActiveFilterSubSubCategory(null);
              onSelectCategory(null);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              !activeFilterCategory
                ? 'bg-[#0284c7] text-white shadow-sm'
                : 'bg-[#0d1420] text-slate-500 hover:text-white border border-[#1c2433]'
            }`}
          >
            Tutte le Categorie ({products.length})
          </button>

          {categories.map((cat) => {
            const isSelected = activeFilterCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  const next = isSelected ? null : cat.id;
                  setActiveFilterCategory(next);
                  setActiveFilterSubCategory(null);
                  setActiveFilterSubSubCategory(null);
                  onSelectCategory(next);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-[#0284c7] text-white shadow-sm'
                    : 'bg-[#0d1420] text-slate-500 hover:text-white border border-[#1c2433]'
                }`}
              >
                {cat.image && (
                  <img
                    src={cat.image}
                    alt=""
                    className="w-4 h-4 rounded object-cover"
                    referrerPolicy="no-referrer" loading="lazy" decoding="async"
                  />
                )}
                <span>{cat.name}</span>
                <span className="text-[10px] opacity-75">({cat.countNumber || 0})</span>
              </button>
            );
          })}
        </div>

        {/* Level 2: Subcategory Pills (Appears when a Level 1 Category with subcategories is active) */}
        {currentSelectedCategory && level2Options.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto p-2 bg-[#0d1420] border border-sky-950/80 rounded-xl scrollbar-none">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 pl-1 shrink-0 flex items-center gap-1">
              <Layers className="w-3 h-3" />
              <span>{typeMode ? 'Tipologia:' : 'Sottocategorie:'}</span>
            </span>

            <button
              onClick={() => {
                setActiveFilterSubCategory(null);
                setActiveFilterSubSubCategory(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                !activeFilterSubCategory
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40 font-bold'
                  : 'text-slate-400 hover:text-white bg-slate-900/50'
              }`}
            >
              Tutte
            </button>

            {level2Options.map((sub) => {
              const isSubSelected = activeFilterSubCategory === sub.id;
              return (
                <button
                  key={sub.id}
                  data-pill-on={isSubSelected ? '1' : undefined}
                  onClick={() => {
                    const next = isSubSelected ? null : sub.id;
                    setActiveFilterSubCategory(next);
                    setActiveFilterSubSubCategory(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs whitespace-nowrap transition-all ${
                    isSubSelected
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40 font-bold shadow-xs'
                      : 'text-slate-400 hover:text-white bg-slate-900/50 hover:bg-slate-800'
                  }`}
                >
                  {sub.image && (
                    <img
                      src={sub.image}
                      alt=""
                      className="w-3.5 h-3.5 rounded object-cover"
                      referrerPolicy="no-referrer" loading="lazy" decoding="async"
                    />
                  )}
                  <span>{sub.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Level 3: Micro-category Pills (Appears when a Level 2 Subcategory with micro-categories is active) */}
        {level3Options.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto p-2 bg-[#0d1420] border border-emerald-950/80 rounded-xl scrollbar-none">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 pl-1 shrink-0 flex items-center gap-1">
              <Tag className="w-3 h-3" />
              <span>{typeMode ? 'Marca:' : 'Micro-categorie:'}</span>
            </span>

            <button
              onClick={() => setActiveFilterSubSubCategory(null)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                !activeFilterSubSubCategory
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 font-bold'
                  : 'text-slate-400 hover:text-white bg-slate-900/50'
              }`}
            >
              Tutte
            </button>

            {level3Options.map((micro) => {
              const isMicroSelected = activeFilterSubSubCategory === micro.id;
              return (
                <button
                  key={micro.id}
                  data-pill-on={isMicroSelected ? '1' : undefined}
                  onClick={() => {
                    setActiveFilterSubSubCategory(isMicroSelected ? null : micro.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs whitespace-nowrap transition-all ${
                    isMicroSelected
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 font-bold shadow-xs'
                      : 'text-slate-400 hover:text-white bg-slate-900/50 hover:bg-slate-800'
                  }`}
                >
                  {micro.image && (
                    <img
                      src={micro.image}
                      alt=""
                      className="w-3.5 h-3.5 rounded object-cover"
                      referrerPolicy="no-referrer" loading="lazy" decoding="async"
                    />
                  )}
                  <span>{micro.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Barra filtri rapidi + ordinamento */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20 border border-[#1c2433] rounded-2xl px-3.5 py-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filtra:
          </span>
          {([
            { id: 'tutti', label: 'Tutti', activeClass: 'bg-sky-600 text-white border-sky-600' },
            { id: 'offerta', label: 'In Offerta', activeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
            { id: 'bestseller', label: 'I più venduti', activeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
            { id: 'eco', label: 'Eco-Bio', activeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
            { id: 'medico', label: 'Presidio Medico', activeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
          ] as const).map((f) => (
            <button
              key={f.id}
              onClick={() => setQuickFilter(f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                quickFilter === f.id ? f.activeClass : 'bg-[#0e1b30] text-slate-500 border-[#1c2433] hover:border-[#2a3444]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs shrink-0">
          <span className="hidden sm:inline text-slate-400">Ordina per:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="bg-[#0e1b30] border border-[#1c2433] rounded-lg pl-2.5 pr-7 py-1.5 text-xs font-semibold text-slate-300 outline-none focus:border-sky-400"
          >
            <option value="popolarita">Più richiesti / Popolarità</option>
            <option value="prezzo-asc">Prezzo: dal più basso</option>
            <option value="prezzo-desc">Prezzo: dal più alto</option>
            <option value="nome">Nome A-Z</option>
          </select>
        </label>
      </div>

      {/* Products Grid */}
      {sortedProducts.length === 0 ? (
        <div className="bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20 border border-[#1c2433] rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-sky-400 mx-auto flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-white">Nessun articolo trovato per questo filtro</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {activeFilterSubCategory
              ? 'Non ci sono ancora articoli assegnati a questa specifica sottocategoria.'
              : 'Prova a cambiare i filtri di ricerca o selezionare un\'altra categoria.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setActiveFilterCategory(null);
                setActiveFilterSubCategory(null);
                setActiveFilterSubSubCategory(null);
                onSelectCategory(null);
              }}
              className="bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
            >
              Mostra Tutti i Prodotti
            </button>
          </div>
        </div>
      ) : (
        <div ref={listTopRef} className={nuovaCard && !isSelectionMode ? 'n-pgrid scroll-mt-24' : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 scroll-mt-24'}>
          {sortedProducts.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE).map((product) => {
            if (nuovaCard && !isSelectionMode) return <React.Fragment key={product.id}>{nuovaCard(product)}</React.Fragment>;
            const isFav = favorites.includes(product.id);
            const isCompared = comparedProductIds.includes(product.id);
            const isLowStock = product.stock <= (product.lowStockThreshold ?? 100);
            const isSelected = selectedProductIds.includes(product.id);

            return (
              <div
                key={product.id}
                id={`catalog-product-card-${product.id}`}
                onClick={(e) => {
                  if (isSelectionMode) {
                    toggleSelectProduct(product.id, e);
                  } else {
                    onSelectProduct(product);
                  }
                }}
                className={`group relative cursor-pointer bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20 hover:from-slate-950/95 border rounded-2xl p-3 flex flex-col justify-between transition-all duration-200 hover:translate-y-[-2px] ${
                  isSelected
                    ? 'border-sky-400 bg-[#0d1420] ring-2 ring-sky-500/40 shadow-md shadow-sky-950/50'
                    : isCompared 
                    ? 'border-amber-500/50 ring-1 ring-amber-500/30' 
                    : 'border-[#1c2433] hover:border-sky-500/50'
                }`}
              >
                {/* Top Badge & Multi-Select Checkbox Bar */}
                <div className="flex items-center justify-between w-full mb-1 gap-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Multi-Select Checkbox (always visible in selection mode, or hover/always available) */}
                    {isSelectionMode ? (
                      <button
                        type="button"
                        id={`catalog-select-checkbox-${product.id}`}
                        onClick={(e) => toggleSelectProduct(product.id, e)}
                        className={`p-1 rounded-lg border transition-all flex items-center justify-center ${
                          isSelected
                            ? 'bg-sky-500 border-sky-400 text-white shadow-xs'
                            : 'bg-[#0d1420] border-slate-600 hover:border-sky-500/60 text-transparent'
                        }`}
                        title={isSelected ? 'Deseleziona' : 'Seleziona'}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </button>
                    ) : null}

                    {product.discountPercent ? (
                      <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-md border border-amber-500/30">
                        -{product.discountPercent}%
                      </span>
                    ) : product.isFeatured ? (
                      <span className="text-[10px] font-bold bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded-md border border-sky-500/30">
                        In Evidenza
                      </span>
                    ) : null}

                    {isLowStock && (
                      <button
                        type="button"
                        id={`catalog-low-stock-badge-${product.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenRestockAnalysis?.(product.id);
                        }}
                        className="inline-flex items-center gap-1 text-[9px] font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/35 px-1.5 py-0.5 rounded-md transition-colors cursor-pointer"
                        title={`Scorte basse (${product.stock} colli). Clicca per analisi riordino`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                        <span>Scorte basse</span>
                        <Star className="w-2.5 h-2.5 text-rose-300 ml-0.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {onOpenRestockAnalysis && (
                      <button
                        id={`catalog-ai-restock-btn-${product.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenRestockAnalysis(product.id);
                        }}
                        className="p-1.5 rounded-full backdrop-blur-xs transition-colors shrink-0 text-slate-400 hover:text-sky-300 bg-[#111826]/80 hover:bg-[#1a2230]"
                        title="Analisi Riordino per questo prodotto"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onToggleCompare && (
                      <button
                        id={`catalog-compare-btn-${product.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCompare(product.id);
                        }}
                        className={`p-1.5 rounded-full backdrop-blur-xs transition-colors shrink-0 ${
                          isCompared
                            ? 'text-amber-300 bg-amber-500/20 border border-amber-500/40'
                            : 'text-slate-400 hover:text-white bg-[#111826]/80 hover:bg-[#1a2230]'
                        }`}
                        title={isCompared ? 'Rimuovi dal confronto' : 'Aggiungi al confronto'}
                      >
                        <Scale className={`w-3.5 h-3.5 ${isCompared ? 'stroke-[2.5]' : ''}`} />
                      </button>
                    )}

                    <button
                      id={`catalog-fav-btn-${product.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(product.id);
                      }}
                      className={`p-1.5 rounded-full backdrop-blur-xs transition-colors shrink-0 ${
                        isFav
                          ? 'text-rose-400 bg-rose-500/10'
                          : 'text-slate-400 hover:text-white bg-[#111826]/80 hover:bg-[#1a2230]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-400 text-rose-400' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-white border border-slate-200 shadow-xs flex items-center justify-center p-2 my-1">
                  <AdminImageFinderButton product={product} className="bottom-1.5 left-1.5" />
                  <AdminRemoveBgButton product={product} className="bottom-1.5 right-1.5" />
                  <img data-autozoom
                    src={product.image || PLACEHOLDER_IMAGE}
                    alt={product.name}
                    referrerPolicy="no-referrer" loading="lazy" decoding="async"
                    className="max-w-full max-h-full w-auto h-auto object-contain transition-all duration-500 ease-out will-change-transform group-hover:scale-105 group-hover:brightness-105"
                  />
                  {isSelected && (
                    <div className="absolute inset-0 bg-sky-600/15 backdrop-blur-[0.5px] flex items-center justify-center">
                      <div className="w-8 h-8 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-lg">
                        <Check className="w-5 h-5 stroke-[3]" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-2 text-left">
                  <h3 className="text-white text-xs font-bold truncate leading-tight group-hover:text-sky-400">
                    {product.name}
                  </h3>
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <p className="text-slate-400 text-[11px] truncate">
                      {product.subCategoryName ? `${product.category} › ${product.subCategoryName}` : product.category}
                    </p>
                    {isLowStock && (
                      <span className="text-rose-400 text-[10px] font-medium shrink-0">
                        Solo {product.stock} colli
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-2.5 pt-1.5 border-t border-[#1c2433]">
                    <div>
                      {product.originalPrice && product.originalPrice > product.price && (
                        <span className="text-slate-500 text-[10px] line-through mr-1.5">
                          €{(isBusinessCustomer ? product.originalPrice * vatFactor : product.originalPrice).toFixed(2)}
                        </span>
                      )}
                      {isBusinessCustomer ? (
                        <span className="text-white text-xs font-bold">€{(product.price * vatFactor).toFixed(2)}</span>
                      ) : (
                        <span className="text-white text-xs font-bold">€{product.price.toFixed(2)}</span>
                      )}
                      {product.offerNote && (
                        <span className="block text-[10px] font-semibold text-amber-300 leading-tight mt-0.5">{product.offerNote}</span>
                      )}
                    </div>
                    <button
                      id={`catalog-add-cart-btn-${product.id}`}
                      onClick={(e) => onAddToCart(product, e)}
                      className="p-1 rounded-lg bg-[#161f30] hover:bg-[#0284c7] text-slate-500 hover:text-white transition-colors"
                      title="Aggiungi al carrello"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagine: avanti / indietro (massimo 48 prodotti alla volta, telefono sempre fluido) */}
      {sortedProducts.length > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => goToPage(Math.max(0, page - 1))}
            disabled={page === 0}
            className="px-4 py-2.5 bg-[#0e1b30] hover:bg-[#111826] border border-[#1c2433] text-slate-300 font-semibold text-sm rounded-full disabled:opacity-40"
          >
            ← Precedenti
          </button>
          <span className="text-xs text-slate-400 font-semibold">
            Pagina {page + 1} di {Math.ceil(sortedProducts.length / PAGE_SIZE)}
          </span>
          <button
            onClick={() => goToPage(Math.min(Math.ceil(sortedProducts.length / PAGE_SIZE) - 1, page + 1))}
            disabled={(page + 1) * PAGE_SIZE >= sortedProducts.length}
            className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm rounded-full disabled:opacity-40"
          >
            Successivi →
          </button>
        </div>
      )}

      {/* Floating Bottom Sticky Action Dock when multiple items are selected */}
      <AnimatePresence>
        {selectedProductIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl bg-[#0d1420]/95 backdrop-blur-md border border-sky-500/50 rounded-2xl p-3 sm:p-3.5 px-4 shadow-2xl shadow-sky-950/70 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/40 flex items-center justify-center font-bold text-xs">
                {selectedProductIds.length}
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>{selectedProductIds.length} {selectedProductIds.length === 1 ? 'prodotto selezionato' : 'prodotti selezionati'}</span>
                </div>
                <div className="text-[11px] text-sky-300 font-mono">
                  Totale:{' '}
                  <strong>
                    € {isBusinessCustomer ? (totalSelectedPrice * vatFactor).toFixed(2) : totalSelectedPrice.toFixed(2)}
                  </strong>{' '}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <button
                id="floating-bulk-csv-btn"
                type="button"
                disabled={selectedProductIds.length === 0 || isExportingCsv}
                onClick={handleExportSelectedToCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0d1420] hover:bg-[#1a2230] disabled:opacity-40 text-sky-200 border border-sky-400/40 transition-colors"
                title="Scarica file CSV per inventario e giacenze offline"
              >
                {isExportingCsv ? (
                  <Loader2 className="w-3.5 h-3.5 text-sky-400 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-sky-400" />
                )}
                <span className="hidden sm:inline">Esporta CSV</span>
              </button>

              <button
                id="floating-bulk-fav-btn"
                type="button"
                onClick={handleBulkAddSelectedToFavorites}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0d1420] hover:bg-[#1a2230] text-rose-300 border border-rose-500/30 transition-colors"
                title="Aggiungi tutti i prodotti selezionati ai preferiti"
              >
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400/20" />
                <span className="hidden sm:inline">Ai Preferiti</span>
              </button>

              <button
                id="floating-bulk-cart-btn"
                type="button"
                onClick={handleBulkAddSelectedToCart}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-[#0284c7] hover:bg-[#0369a1] text-white shadow-md shadow-sky-900/50 transition-colors"
                title="Aggiungi tutti i prodotti selezionati al carrello"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Aggiungi al Carrello</span>
              </button>

              <button
                id="floating-clear-selection-btn"
                type="button"
                onClick={handleClearSelection}
                className="p-1.5 rounded-xl text-slate-500 hover:text-white hover:bg-[#1a2230] transition-colors"
                title="Deseleziona tutti"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
