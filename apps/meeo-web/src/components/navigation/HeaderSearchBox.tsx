'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight } from 'lucide-react';
import type { MeeoProduct } from '@/data/meeoData';
import { productService } from '@/services/product/productService';
import { searchService } from '@/services/search/searchService';
import { mapApiProductToMeeoProduct } from '@/services/product/productAdapter';
import type { SearchSuggestionsData } from '@/types/search/search.types';
import { AppRoute } from '@/routes';

const POPULAR_SEARCHES = [
  'Nike Air Force 1',
  'Samba OG',
  'New Balance 574',
  'Puma Suede',
  'Sneakers',
  'Audio',
];

interface HeaderSearchBoxProps {
  className?: string;
  inputHeightClass?: string;
  autoFocus?: boolean;
  alwaysShowDropdown?: boolean;
  onNavigate?: () => void;
}

export const HeaderSearchBox: React.FC<HeaderSearchBoxProps> = ({
  className = 'relative hidden md:block flex-1 max-w-2xl lg:max-w-3xl',
  inputHeightClass = 'h-11',
  autoFocus = false,
  alwaysShowDropdown = false,
  onNavigate,
}) => {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [searchCatalog, setSearchCatalog] = useState<MeeoProduct[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [liveSuggestions, setLiveSuggestions] = useState<SearchSuggestionsData | null>(null);
  const [isSearchingSuggestions, setIsSearchingSuggestions] = useState(false);

  // Lazy-load 1-char prefix fallback catalog only when user interacts with search
  const ensureCatalogLoaded = async () => {
    if (catalogLoaded) return;
    setCatalogLoaded(true);
    try {
      const res = await productService.getProducts({ limit: 20 });
      if (res.success && res.data && res.data.length > 0) {
        setSearchCatalog(res.data.map(mapApiProductToMeeoProduct));
      }
    } catch {
      // Ignore fallback load failure
    }
  };

  // Live fuzzy backend suggestions for 2+ character queries
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setLiveSuggestions(null);
      setIsSearchingSuggestions(false);
      return;
    }

    let cancelled = false;
    setIsSearchingSuggestions(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchService.getSuggestions(trimmed);
        if (!cancelled && res.success && res.data) {
          setLiveSuggestions(res.data);
        }
      } catch {
        // Fallback to local prefix match on error
      } finally {
        if (!cancelled) setIsSearchingSuggestions(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const closeSearch = () => {
    setIsFocused(false);
    onNavigate?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      closeSearch();
      router.push(AppRoute.CATEGORY_WITH_QUERY(searchQuery));
    }
  };

  const trimmedSearch = searchQuery.trim();
  const searchResults =
    trimmedSearch.length >= 2 && liveSuggestions
      ? liveSuggestions.products.map((raw) => {
          const p = raw as any;
          return {
            id: p.slug || p.id,
            name: p.name || p.title || 'Product',
            brand: p.brandName || p.brand?.name || p.brand || '',
            category: p.categoryName || p.category?.name || p.category || 'Product',
            price: Number(p.price || 0),
            image: p.thumbnail || p.thumbnailUrl || '/assets/meeo-icon.svg',
          };
        })
      : trimmedSearch.length === 1
      ? searchCatalog
          .filter((p) =>
            p.name
              .toLowerCase()
              .split(/\s+/)
              .some((word) => word.startsWith(trimmedSearch.toLowerCase()))
          )
          .slice(0, 8)
          .map((p) => ({
            id: p.id,
            name: p.name,
            brand: '',
            category: p.category,
            price: p.price,
            image: p.image,
          }))
      : [];

  const showDropdown = alwaysShowDropdown || isFocused;

  const renderSuggestionsContent = () => {
    if (!trimmedSearch) {
      return (
        <div className="p-3 sm:p-4">
          <div className="text-[11px] uppercase font-bold text-[#786C64] tracking-wider mb-2.5">
            Popular Searches
          </div>
          <div className="flex flex-wrap gap-2">
            {POPULAR_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setSearchQuery(term);
                  setIsFocused(true);
                }}
                className="px-3 py-1.5 rounded-full bg-[#F3EFEA] hover:bg-[#EAE4DC] text-xs font-medium text-[#2D2621] transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (isSearchingSuggestions) {
      return (
        <div className="py-8 text-center text-sm text-[#786C64]">
          Searching products, brands &amp; categories...
        </div>
      );
    }

    const hasResults =
      searchResults.length > 0 ||
      (liveSuggestions?.brands?.length ?? 0) > 0 ||
      (liveSuggestions?.categories?.length ?? 0) > 0;

    if (!hasResults) {
      return (
        <div className="p-6 text-center text-sm text-[#786C64]">
          No results for &quot;{searchQuery}&quot;. Try searching for Nike, Samba, or Sneakers.
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3 p-3 sm:p-4">
        {(liveSuggestions?.categories?.length ?? 0) > 0 && (
          <div>
            <div className="text-[11px] uppercase font-bold text-[#786C64] tracking-wider mb-1.5 px-2">
              Categories
            </div>
            <div className="flex flex-wrap gap-2 px-2">
              {liveSuggestions!.categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category?cat=${encodeURIComponent(cat.slug)}`}
                  onClick={closeSearch}
                  className="px-3 py-1.5 rounded-full bg-[#EFEAE4] hover:bg-[#8C5338] hover:text-white text-xs font-medium text-[#2D2621] transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {(liveSuggestions?.brands?.length ?? 0) > 0 && (
          <div>
            <div className="text-[11px] uppercase font-bold text-[#786C64] tracking-wider mb-1.5 px-2">
              Brands
            </div>
            <div className="flex flex-wrap gap-2 px-2">
              {liveSuggestions!.brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/category?brand=${encodeURIComponent(brand.name)}`}
                  onClick={closeSearch}
                  className="px-3 py-1.5 rounded-full bg-[#EFEAE4] hover:bg-[#8C5338] hover:text-white text-xs font-medium text-[#2D2621] transition-colors"
                >
                  {brand.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {searchResults.length > 0 && (
          <div className="flex flex-col gap-1">
            <div className="text-[11px] uppercase font-bold text-[#786C64] tracking-wider px-2 py-1">
              Products ({searchResults.length})
            </div>
            {searchResults.map((product) => (
              <Link
                key={product.id}
                href={AppRoute.PRODUCT(product.id)}
                onClick={closeSearch}
                className="flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-[#F3EFEA] transition-colors text-left w-full group"
              >
                <div className="relative w-12 h-12 rounded-xl bg-[#F3EFEA] border border-[#E8E2DA] overflow-hidden shrink-0">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="48px"
                    className="object-contain p-1"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[#2D2621] group-hover:text-[#8C5338] truncate transition-colors">
                    {product.name}
                  </div>
                  <div className="text-xs text-[#786C64] flex items-center gap-1.5 mt-0.5 truncate">
                    {product.brand && <span>{product.brand}</span>}
                    {product.brand && product.category && <span>•</span>}
                    {product.category && <span>{product.category}</span>}
                    {product.price > 0 && (
                      <>
                        <span>•</span>
                        <span className="font-semibold text-[#2D2621]">
                          ₹{product.price.toLocaleString('en-IN')}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#786C64] group-hover:text-[#8C5338] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        )}

        <Link
          href={AppRoute.CATEGORY_WITH_QUERY(searchQuery)}
          onClick={closeSearch}
          className="text-xs font-semibold text-[#8C5338] hover:underline pt-2.5 px-2 text-left border-t border-[#E8E2DA] flex items-center gap-1"
        >
          <span>View all results for &quot;{searchQuery}&quot;</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  };

  return (
    <div ref={containerRef} className={className}>
      <form onSubmit={handleSubmit} className="relative flex items-center w-full">
        <div className="relative flex items-center flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[#786C64] pointer-events-none" />
          <input
            type="text"
            autoFocus={autoFocus}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsFocused(true);
            }}
            onFocus={() => {
              setIsFocused(true);
              ensureCatalogLoaded();
            }}
            placeholder="Search Meeo for sneakers, brands, apparel, electronics..."
            className={`w-full ${inputHeightClass} pl-11 pr-10 rounded-l-xl bg-white text-sm text-[#2D2621] placeholder:text-[#786C64] border border-r-0 border-[#DDD5CA] focus:border-[#8C5338] focus:outline-none transition-colors shadow-2xs`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#786C64] hover:text-[#2D2621] cursor-pointer p-1"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className={`${inputHeightClass} px-5 rounded-r-xl bg-[#8C5338] hover:bg-[#72422C] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs`}
          aria-label="Search"
        >
          <Search className="w-4.5 h-4.5" />
        </button>
      </form>

      {showDropdown && (
        <div
          className={
            alwaysShowDropdown
              ? 'mt-2 bg-white rounded-2xl border border-[#E8E2DA] shadow-lg max-h-[60vh] overflow-y-auto'
              : 'absolute top-full mt-1.5 left-0 right-0 w-full bg-[#FAF8F5] rounded-2xl shadow-2xl border border-[#E8E2DA] z-50 max-h-[70vh] overflow-y-auto'
          }
        >
          {renderSuggestionsContent()}
        </div>
      )}
    </div>
  );
};
