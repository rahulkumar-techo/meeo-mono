'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Search, Heart, ShoppingBag, User, Menu, X, Sun, Moon, LogOut, Package, Settings as SettingsIcon } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useTheme } from '@/context/ThemeContext';
import { useUserStore } from '@/store/user.store';
import { authService } from '@/services/auth/authService';
import { useToast } from '@/context/ToastContext';
import { HeaderSearchBox } from '@/components/navigation/HeaderSearchBox';
import { AppRoute } from '@/routes';

const NAV_LINKS = [
  { label: 'Home', href: AppRoute.HOME },
  { label: 'Shop', href: AppRoute.CATEGORY },
  { label: 'Categories', href: `${AppRoute.CATEGORY}?view=categories` },
  { label: 'Deals', href: `${AppRoute.CATEGORY}?deals=true` },
  { label: 'Track Order', href: AppRoute.TRACK },
  { label: 'About', href: AppRoute.ABOUT },
];

export const MeeoHeader: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { itemCount, openCartDrawer } = useCart();
  const { wishlistCount } = useWishlist();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useUserStore();
  const { showToast } = useToast();

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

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
    <header className="sticky top-0 z-40 w-full bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E8E2DA] transition-all">
      {/* Main Row: Brand + Wide Amazon-style Fuzzy Search Box + Utility Icons */}
      <div className="max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-18 flex items-center justify-between gap-4 sm:gap-6">
        <Link
          href="/"
          className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#2D2621] hover:opacity-90 transition-opacity shrink-0"
          aria-label="Meeo Home"
        >
          Meeo
        </Link>

        {/* Reusable Fuzzy Search Box */}
        <HeaderSearchBox
          className="relative hidden md:block flex-1 max-w-2xl lg:max-w-3xl"
          inputHeightClass="h-11"
        />

        {/* Right Cluster: Utility Icons */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#F3EFEA] transition-colors"
            aria-label="Toggle search"
          >
            <Search className="w-4.5 h-4.5" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#F3EFEA] transition-colors cursor-pointer"
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-amber-400" />
            ) : (
              <Moon className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#2D2621]" />
            )}
          </button>

          {/* Account Profile / Dropdown */}
          <div ref={accountMenuRef} className="relative">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#F3EFEA] transition-colors cursor-pointer"
                  aria-label="User Account Menu"
                >
                  <User className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#8C5338]" />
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
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#F3EFEA] transition-colors"
                aria-label="Sign In"
                title="Sign In"
              >
                <User className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </Link>
            )}
          </div>

          <Link
            href="/wishlist"
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#F3EFEA] transition-colors"
            aria-label="Wishlist"
          >
            <Heart className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            {wishlistCount > 0 && (
              <span className="absolute top-1 right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#C27838] text-white text-[9px] sm:text-[10px] font-bold flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={openCartDrawer}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#F3EFEA] transition-colors cursor-pointer"
            aria-label={`Shopping Bag with ${itemCount} items`}
          >
            <ShoppingBag className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            <span className="absolute top-1 right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#8C5338] text-white text-[9px] sm:text-[10px] font-bold flex items-center justify-center shadow-2xs">
              {itemCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#2D2621] hover:bg-[#F3EFEA] transition-colors ml-0.5"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Desktop Sub-Navigation Bar (Home-only nav links) */}
      <div className="hidden lg:block border-t border-[#E8E2DA]/70 bg-[#FAF8F5]">
        <nav className="max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-10 h-10 flex items-center gap-8 text-xs sm:text-sm font-medium">
          {NAV_LINKS.map((link) => {
            const isDeals = searchParams?.get('deals') === 'true';
            const isCategoriesView = searchParams?.get('view') === 'categories';
            let isActive = false;

            if (link.label === 'Home') {
              isActive = pathname === '/';
            } else if (link.label === 'Deals') {
              isActive = pathname.startsWith('/category') && isDeals;
            } else if (link.label === 'Categories') {
              isActive = pathname.startsWith('/category') && isCategoriesView;
            } else if (link.label === 'Shop') {
              isActive = pathname.startsWith('/category') && !isDeals && !isCategoriesView;
            } else if (link.label === 'Track Order') {
              isActive = pathname.startsWith('/track') || pathname.startsWith('/orders/track');
            } else if (link.label === 'About') {
              isActive = pathname.startsWith('/about');
            }

            return (
              <Link
                key={link.label}
                href={link.href}
                className={`relative py-2 transition-colors ${
                  isActive
                    ? 'text-[#2D2621] font-semibold'
                    : 'text-[#786C64] hover:text-[#2D2621]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2D2621] rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Search Bar Expansion */}
      {mobileSearchOpen && (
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

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E8E2DA] bg-[#FAF8F5] px-6 py-5 shadow-lg">
          <nav className="flex flex-col gap-4">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`text-base font-medium py-1 transition-colors ${
                    isActive ? 'text-[#8C5338] font-semibold' : 'text-[#2D2621] hover:text-[#8C5338]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="pt-4 mt-4 border-t border-[#E8E2DA] flex items-center justify-between">
            <span className="text-xs font-bold text-[#786C64]">Appearance</span>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFEAE4] text-xs font-semibold text-[#2D2621] cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#2D2621]" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>
          </div>

          {isAuthenticated ? (
            <div className="pt-4 mt-4 border-t border-[#E8E2DA] flex items-center justify-between">
              <Link
                href={AppRoute.ACCOUNT}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-full bg-[#EFEAE4] border border-[#E8E2DA] flex items-center justify-center text-xs font-bold text-[#8C5338]">
                  {user?.firstName?.[0] || 'U'}
                </div>
                <div className="text-xs text-left">
                  <div className="font-bold text-[#2D2621]">{user?.firstName || 'My Account'}</div>
                  <div className="text-[11px] text-[#786C64] truncate max-w-[140px]">{user?.email}</div>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="pt-4 mt-4 border-t border-[#E8E2DA]">
              <Link
                href={AppRoute.AUTH.LOGIN_WITH_REDIRECT(pathname)}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center py-2.5 rounded-xl bg-[#8C5338] hover:bg-[#72422C] text-white text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Sign In / Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
