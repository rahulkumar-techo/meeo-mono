'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Search,
  Heart,
  ShoppingBag,
  User,
  Sun,
  Moon,
  LogOut,
  Package,
  Settings as SettingsIcon,
  ShieldCheck,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useTheme } from '@/context/ThemeContext';
import { useUserStore } from '@/store/user.store';
import { authService } from '@/services/auth/authService';
import { useToast } from '@/context/ToastContext';
import { HeaderSearchBox } from '@/components/navigation/HeaderSearchBox';
import { AppRoute } from '@/routes';

function getPageMeta(pathname: string, searchParams: URLSearchParams | null) {
  if (pathname.startsWith('/category')) {
    const isDeals = searchParams?.get('deals') === 'true';
    const isCategories = searchParams?.get('view') === 'categories';
    const query = searchParams?.get('q');
    const cat = searchParams?.get('cat') || searchParams?.get('category');

    if (query) return { title: `Search: "${query}"`, showSearch: true };
    if (isDeals) return { title: 'Exclusive Deals', showSearch: true };
    if (isCategories) return { title: 'All Categories', showSearch: true };
    if (cat && cat !== 'all') {
      return {
        title: cat.charAt(0).toUpperCase() + cat.slice(1),
        showSearch: true,
      };
    }
    return { title: 'Shop Collection', showSearch: true };
  }
  if (pathname.startsWith('/product')) {
    return { title: 'Product Details', showSearch: true };
  }
  if (pathname.startsWith('/cart')) {
    return { title: 'Shopping Cart', showSearch: false };
  }
  if (pathname.startsWith('/checkout')) {
    return { title: 'Secure Checkout', showSearch: false, minimal: true };
  }
  if (pathname.startsWith('/wishlist')) {
    return { title: 'My Wishlist', showSearch: true };
  }
  if (pathname.startsWith('/orders/track') || pathname.startsWith('/track')) {
    return { title: 'Track Order', showSearch: false };
  }
  if (pathname.startsWith('/orders')) {
    return { title: 'My Orders', showSearch: false };
  }
  if (pathname.startsWith('/account')) {
    return { title: 'My Account', showSearch: false };
  }
  if (pathname.startsWith('/about')) {
    return { title: 'About Meeo', showSearch: false };
  }
  if (pathname.startsWith('/login')) {
    return { title: 'Sign In', showSearch: false, minimal: true };
  }
  if (pathname.startsWith('/register')) {
    return { title: 'Create Account', showSearch: false, minimal: true };
  }
  if (
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/verify-otp')
  ) {
    return { title: 'Account Security', showSearch: false, minimal: true };
  }
  return { title: 'Meeo Store', showSearch: true };
}

export const PageHeader: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const { itemCount, openCartDrawer } = useCart();
  const { wishlistCount } = useWishlist();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useUserStore();
  const { showToast } = useToast();

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const meta = getPageMeta(pathname, searchParams);

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push(AppRoute.HOME);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Local fallback
    } finally {
      logout();
      setAccountMenuOpen(false);
      showToast('Logged out successfully.', 'success');
      router.push(AppRoute.HOME);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E8E2DA]">
      <div className="max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-17 flex items-center justify-between gap-3 sm:gap-5">
        {/* Left: Back button + Brand + Current Page Title */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#EFEAE4] transition-colors shrink-0 cursor-pointer"
            aria-label="Go back"
            title="Go back"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>

          <Link
            href={AppRoute.HOME}
            className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#2D2621] hover:opacity-85 transition-opacity shrink-0"
            aria-label="Meeo Home"
          >
            Meeo
          </Link>

          <span className="text-[#D4CBC0] select-none shrink-0 hidden sm:inline">/</span>

          <h1 className="text-sm font-semibold text-[#2D2621] truncate hidden sm:block max-w-[160px] lg:max-w-[200px]">
            {meta.title}
          </h1>
        </div>

        {/* Center: Reusable Fuzzy Search Box */}
        {meta.showSearch && !meta.minimal && (
          <HeaderSearchBox
            className="relative hidden md:block flex-1 max-w-xl lg:max-w-2xl"
            inputHeightClass="h-10"
          />
        )}

        {/* Right: Contextual Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {meta.minimal ? (
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-[#5A6B56] mr-2">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Secure</span>
            </div>
          ) : null}

          {meta.showSearch && !meta.minimal && (
            <button
              type="button"
              onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
              className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#EFEAE4] transition-colors cursor-pointer"
              aria-label="Search products"
            >
              <Search className="w-4.5 h-4.5" />
            </button>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#EFEAE4] transition-colors cursor-pointer"
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4.5 h-4.5 text-amber-400" />
            ) : (
              <Moon className="w-4.5 h-4.5 text-[#2D2621]" />
            )}
          </button>

          {!meta.minimal && (
            <>
              <div ref={accountMenuRef} className="relative">
                {isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#EFEAE4] transition-colors cursor-pointer"
                      aria-label="User Account Menu"
                    >
                      <User className="w-4.5 h-4.5 text-[#8C5338]" />
                    </button>

                    {accountMenuOpen && (
                      <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#E8E2DA] py-2 z-50">
                        <div className="px-4 py-2.5 border-b border-[#E8E2DA]">
                          <div className="text-xs font-bold text-[#2D2621] truncate">
                            {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'My Account'}
                          </div>
                          <div className="text-[11px] text-[#786C64] truncate">{user?.email}</div>
                        </div>

                        <div className="py-1">
                          <Link
                            href={AppRoute.ACCOUNT}
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#2D2621] hover:bg-[#FAF8F5] transition-colors"
                          >
                            <User className="w-4 h-4 text-[#8C5338]" />
                            <span>Profile &amp; Account</span>
                          </Link>
                          <Link
                            href={`${AppRoute.ACCOUNT}?tab=orders`}
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#2D2621] hover:bg-[#FAF8F5] transition-colors"
                          >
                            <Package className="w-4 h-4 text-[#8C5338]" />
                            <span>My Orders</span>
                          </Link>
                          <Link
                            href={`${AppRoute.ACCOUNT}?tab=settings`}
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#2D2621] hover:bg-[#FAF8F5] transition-colors"
                          >
                            <SettingsIcon className="w-4 h-4 text-[#8C5338]" />
                            <span>Settings &amp; Theme</span>
                          </Link>
                        </div>

                        <div className="pt-1 border-t border-[#E8E2DA]">
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-left"
                          >
                            <LogOut className="w-4 h-4 text-red-600" />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    href={AppRoute.AUTH.LOGIN_WITH_REDIRECT(pathname)}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#EFEAE4] transition-colors"
                    aria-label="Sign In"
                    title="Sign In"
                  >
                    <User className="w-4.5 h-4.5" />
                  </Link>
                )}
              </div>

              <Link
                href={AppRoute.WISHLIST}
                className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#EFEAE4] transition-colors"
                aria-label="Wishlist"
              >
                <Heart className="w-4.5 h-4.5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#C27838] text-white text-[9px] font-bold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={openCartDrawer}
                className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#EFEAE4] transition-colors cursor-pointer"
                aria-label={`Shopping Bag with ${itemCount} items`}
              >
                <ShoppingBag className="w-4.5 h-4.5" />
                <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#8C5338] text-white text-[9px] font-bold flex items-center justify-center shadow-2xs">
                  {itemCount}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Search Bar Expansion */}
      {meta.showSearch && !meta.minimal && mobileSearchOpen && (
        <div className="md:hidden px-4 pb-3 pt-2 border-t border-[#E8E2DA]/60 bg-[#FAF8F5]">
          <HeaderSearchBox
            className="relative w-full"
            inputHeightClass="h-11"
            autoFocus
            alwaysShowDropdown
            onNavigate={() => setMobileSearchOpen(false)}
          />
        </div>
      )}
    </header>
  );
};
