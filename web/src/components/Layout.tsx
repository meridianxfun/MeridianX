import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, Plus, Compass, Layers, ChevronDown, ShieldCheck, LogOut, User, Menu, X, Search, Send } from "lucide-react";
import { OnyxWordmark, shortAddr } from "./Brand";
import { useWallet } from "../context/WalletContext";
import { SUPPORTED_CHAINS, getChainById } from "../config/chains";
import { ConnectModal } from "./ConnectModal";
import { FaucetModal } from "./FaucetModal";
import { Footer } from "./Footer";

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { address, isConnected, selectedChainId, switchChain, setShowConnectModal, disconnect, privyEnabled, privyUserLabel } = useWallet();
  const [chainMenuOpen, setChainMenuOpen] = useState(false);
  const [xStocksOpen, setXStocksOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSearch, setDrawerSearch] = useState("");

  const activeChain = getChainById(selectedChainId);

  const isHome = location.pathname === "/";
  const isCreate = location.pathname === "/create";
  const isTokens = location.pathname.startsWith("/tokens");
  const isVaults = location.pathname.startsWith("/deepx");
  const isProfile = location.pathname.startsWith("/profile");
  const isDocs = location.pathname.startsWith("/docs");

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#0B0D12] flex flex-col relative">
      {/* Subtle Swiss architectural ambient tint */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-72 opacity-60 z-0 meridian-ambient"
        style={{
          background:
            "radial-gradient(ellipse 65% 50% at 50% -15%, rgba(16,185,129,0.10), rgba(109,40,217,0.06) 55%, transparent 100%)",
        }}
      />

      {/* Crisp Sticky Light Header */}
      <header className="sticky top-0 z-30 w-full border-b border-[#E6E7EC] bg-[#FAFAF8]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" aria-label="MERIDIAN home" className="hover:opacity-85 transition">
              <OnyxWordmark className="text-sm sm:text-base" />
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link
                to="/tokens"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  isTokens
                    ? "bg-[#0B0D12] text-white"
                    : "text-[#525866] hover:text-[#0B0D12] hover:bg-black/[0.04]"
                }`}
              >
                Markets
              </Link>
              <Link
                to="/deepx"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  isVaults
                    ? "bg-[#0B0D12] text-white"
                    : "text-[#525866] hover:text-[#0B0D12] hover:bg-black/[0.04]"
                }`}
              >
                MeridianX Vaults
              </Link>
              <Link
                to="/create"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  isCreate
                    ? "bg-[#0B0D12] text-white"
                    : "text-[#525866] hover:text-[#0B0D12] hover:bg-black/[0.04]"
                }`}
              >
                Launch
              </Link>
              <Link
                to="/profile"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  isProfile
                    ? "bg-[#0B0D12] text-white"
                    : "text-[#525866] hover:text-[#0B0D12] hover:bg-black/[0.04]"
                }`}
              >
                Profile
              </Link>
              <Link
                to="/docs"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  isDocs
                    ? "bg-[#0B0D12] text-white"
                    : "text-[#525866] hover:text-[#0B0D12] hover:bg-black/[0.04]"
                }`}
              >
                Docs
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Verified xStocks */}
            <button
              type="button"
              onClick={() => setXStocksOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-[#F3F4F6] border border-[#E2E4EA] text-[#059669] transition shadow-2xs"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              xStocks
            </button>

            {/* Ink Chain Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setChainMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-[#F3F4F6] border border-[#E2E4EA] text-[#0B0D12] transition"
              >
                <img
                  src="/logos/ink.svg"
                  alt="Ink"
                  className="w-4 h-4 rounded-full object-cover shrink-0"
                />
                <span>{activeChain.name}</span>
                <ChevronDown className="w-3 h-3 text-[#525866]" />
              </button>

              {chainMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-[#E2E4EA] p-1.5 shadow-xl z-40"
                  onMouseLeave={() => setChainMenuOpen(false)}
                >
                  {SUPPORTED_CHAINS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        switchChain(c.id);
                        setChainMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition ${
                        c.id === selectedChainId
                          ? "bg-[#F3F4F6] text-[#0B0D12] font-semibold"
                          : "text-[#525866] hover:bg-[#F8F9FA] hover:text-[#0B0D12]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <img src="/logos/ink.svg" alt="Ink" className="w-4 h-4 rounded-full object-cover" />
                        {c.name}
                      </span>
                      <span className="text-[10px] font-mono text-[#8A909E]">{c.id}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Connect / Account */}
            {isConnected && address ? (
              <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E2E4EA] pl-3 pr-1.5 py-1 shadow-2xs">
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 hover:opacity-80 transition mr-1"
                  title={privyUserLabel ? `${privyUserLabel} · Open Profile` : "Open Profile"}
                >
                  <span className="w-2 h-2 rounded-full bg-[#059669]" />
                  <span className="text-xs font-mono font-medium text-[#0B0D12]">{shortAddr(address)}</span>
                </Link>
                <button
                  type="button"
                  onClick={disconnect}
                  title="Disconnect"
                  className="p-1 rounded-full text-[#525866] hover:text-[#0B0D12] hover:bg-black/5 transition"
                >
                  <LogOut className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowConnectModal(true)}
                className="swiss-btn-primary px-4 py-1.5 rounded-full text-xs font-semibold"
              >
                {privyEnabled ? "Sign in" : "Connect"}
              </button>
            )}

            {/* Mobile Slide-Over Menu Trigger */}
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-white border border-[#E2E4EA] text-[#0B0D12] hover:bg-[#F3F4F6] transition"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Over Mobile Menu Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end md:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-[84%] max-w-sm h-full bg-[#FAFAF8] border-l border-[#E6E7EC] shadow-2xl flex flex-col justify-between p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <Link to="/" onClick={() => setDrawerOpen(false)}>
                  <OnyxWordmark className="text-base" />
                </Link>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 rounded-full text-[#525866] hover:text-[#0B0D12] hover:bg-black/5 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = drawerSearch.trim();
                  setDrawerOpen(false);
                  navigate(q ? `/tokens?q=${encodeURIComponent(q)}` : "/tokens");
                }}
                className="relative"
              >
                <Search className="w-4 h-4 text-[#8A909E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={drawerSearch}
                  onChange={(e) => setDrawerSearch(e.target.value)}
                  placeholder="Search tokens..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#E2E4EA] text-sm text-[#0B0D12] placeholder:text-[#8A909E] focus:outline-none focus:border-[#0B0D12]"
                />
              </form>

              <nav className="flex flex-col space-y-1">
                {[
                  { label: "Markets", to: "/tokens" },
                  { label: "MeridianX Vaults", to: "/deepx" },
                  { label: "Launch", to: "/create" },
                  { label: "Profile", to: "/profile" },
                  { label: "Docs", to: "/docs" },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`px-3 py-3 rounded-xl text-base font-medium transition ${
                      location.pathname.startsWith(item.to)
                        ? "bg-[#0B0D12] text-white"
                        : "text-[#0B0D12] hover:bg-black/[0.04]"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-[#E6E7EC]">
              <a
                href="https://t.me"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-full bg-white border border-[#E2E4EA] hover:border-[#0B0D12]/30 text-xs font-semibold text-[#0B0D12] transition"
              >
                <Send className="w-3.5 h-3.5" />
                Telegram
              </a>
              <a
                href="https://x.com/meridianxfun"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-full bg-white border border-[#E2E4EA] hover:border-[#0B0D12]/30 text-xs font-semibold text-[#0B0D12] transition"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                Follow on X
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Page Body */}
      <div key={location.pathname} className="flex-1 w-full pb-12 relative z-10 meridian-page-enter">
        {children}
      </div>

      {/* Editorial Footer */}
      <Footer />

      {/* Mobile-Only Floating Dock (never overlaps desktop cards!) */}
      <nav
        aria-label="Primary"
        className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 swiss-dock rounded-2xl px-2 py-1.5 flex items-center gap-1"
      >
        <button
          type="button"
          aria-label="Home"
          onClick={() => navigate("/")}
          className={`w-11 h-10 rounded-xl flex items-center justify-center transition ${
            isHome ? "text-[#0B0D12] bg-black/[0.06]" : "text-[#6B7280] hover:text-[#0B0D12]"
          }`}
        >
          <Home className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          aria-label="Markets"
          onClick={() => navigate("/tokens")}
          className={`w-11 h-10 rounded-xl flex items-center justify-center transition ${
            isTokens ? "text-[#0B0D12] bg-black/[0.06]" : "text-[#6B7280] hover:text-[#0B0D12]"
          }`}
        >
          <Compass className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          aria-label="Launch"
          onClick={() => navigate("/create")}
          className={`w-11 h-10 rounded-xl flex items-center justify-center transition ${
            isCreate
              ? "swiss-btn-primary"
              : "bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600/15"
          }`}
        >
          <Plus className="w-5 h-5" />
        </button>

        <button
          type="button"
          aria-label="MeridianX Vaults"
          onClick={() => navigate("/deepx")}
          className={`w-11 h-10 rounded-xl flex items-center justify-center transition ${
            isVaults ? "text-[#0B0D12] bg-black/[0.06]" : "text-[#6B7280] hover:text-[#0B0D12]"
          }`}
        >
          <Layers className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          aria-label="Profile"
          onClick={() => navigate("/profile")}
          className={`w-11 h-10 rounded-xl flex items-center justify-center transition ${
            isProfile ? "text-[#0B0D12] bg-black/[0.06]" : "text-[#6B7280] hover:text-[#0B0D12]"
          }`}
        >
          <User className="w-[18px] h-[18px]" />
        </button>
      </nav>

      <ConnectModal />
      <FaucetModal open={xStocksOpen} onClose={() => setXStocksOpen(false)} />
    </div>
  );
}
