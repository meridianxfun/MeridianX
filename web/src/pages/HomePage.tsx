import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { getPairTicker } from "../config/stocks";
import { StockBadge, formatUsd } from "../components/Brand";
import { TokenExplorer } from "../components/TokenExplorer";
import { useLaunchpadData } from "../hooks/useLaunchpadData";
import { useWallet } from "../context/WalletContext";
import { getChainById } from "../config/chains";

export function HomePage() {
  const { tokens, vaults, anchors, loading, refresh } = useLaunchpadData();
  const { selectedChainId } = useWallet();
  const activeChain = getChainById(selectedChainId);

  const totalVolume24h = tokens.reduce((s, t) => s + t.volume24hUsd, 0);
  const totalTrades = tokens.reduce((s, t) => s + t.tradeCount, 0);
  const totalFeesUsd = tokens.reduce((s, t) => s + t.claimedFeesUsd + t.unclaimedFeesUsd, 0);
  const totalVaultTvl = vaults.reduce((s, v) => s + v.tvlUsd, 0);

  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-12">
      {/* Montra-Style Editorial Hero */}
      <section className="space-y-8">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-white border border-[#E2E4EA] shadow-2xs">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live on Ink
            </span>
            <span className="flex items-center -space-x-1.5">
              {["ETH", "USDC", "QUOTRON", "NVDA", "AAPL"].map((s) => (
                <StockBadge key={s} symbol={s} size="xs" />
              ))}
            </span>
            <span className="text-xs font-medium text-[#525866]">
              {anchors.length || 47} verified Ink pairs · Uniswap V3
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl lg:text-[62px] leading-[1.04] tracking-tight text-[#0B0D12] max-w-3xl">
            The house of all <em className="italic text-[#059669]">launches</em> on Ink.
          </h1>

          <p className="max-w-xl text-sm sm:text-base text-[#525866] leading-relaxed">
            Launch permissionless coins on an official Uniswap V3 bonding curve paired with{" "}
            <span className="font-semibold text-[#0B0D12]">ETH, USDC, QUOTRON</span>, or official Ink{" "}
            <span className="font-semibold text-[#0B0D12]">xStocks</span> — indexed live on DexScreener from block one.
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
            <Link
              to="/create"
              className="swiss-btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-semibold"
            >
              Launch a token
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#markets-title"
              className="text-sm font-medium text-[#0B0D12] underline underline-offset-4 decoration-[#D1D5DB] hover:decoration-[#0B0D12] transition"
            >
              See what&apos;s trading
            </a>
            <Link
              to="/docs"
              className="text-sm font-medium text-[#525866] hover:text-[#0B0D12] transition"
            >
              How MERIDIAN works
            </Link>
          </div>
        </div>

        {/* Montra 4-Column Hairline Platform Figures */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-6 pt-2">
          <div className="border-t border-[#E6E7EC] pt-4">
            <dt className="text-xs text-[#6B7280]">Volume 24h</dt>
            <dd className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono text-[#0B0D12] tracking-tight">
              {formatUsd(totalVolume24h)}
            </dd>
            <dd className="mt-1 text-xs text-[#6B7280] font-mono">{totalTrades} trades</dd>
          </div>

          <div className="border-t border-[#E6E7EC] pt-4">
            <dt className="text-xs text-[#6B7280]">Creator &amp; burn fees</dt>
            <dd className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono text-[#059669] tracking-tight">
              {formatUsd(totalFeesUsd)}
            </dd>
            <dd className="mt-1 text-xs text-[#6B7280]">1% Uniswap V3 LP</dd>
          </div>

          <div className="border-t border-[#E6E7EC] pt-4">
            <dt className="text-xs text-[#6B7280]">Tokens launched</dt>
            <dd className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono text-[#0B0D12] tracking-tight">
              {tokens.length}
            </dd>
            <dd className="mt-1 text-xs text-[#6B7280]">Live on Ink 57073</dd>
          </div>

          <div className="border-t border-[#E6E7EC] pt-4">
            <dt className="text-xs text-[#6B7280]">Official pairs</dt>
            <dd className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono text-[#0B0D12] tracking-tight">
              {anchors.length || 47}
            </dd>
            <dd className="mt-1 text-xs text-[#6B7280]">xStocks &amp; Crypto</dd>
          </div>
        </dl>
      </section>

      {/* Montra-Style Sleek Horizontal Vaults Banner */}
      <Link
        to="/deepx"
        className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#0B0D12] text-white px-6 py-5 overflow-hidden shadow-sm hover:shadow-md transition"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-violet-500/20 blur-3xl group-hover:bg-emerald-500/20 transition-colors duration-500" />
        <div className="flex items-center gap-4 min-w-0 relative z-10">
          <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="font-serif text-xl sm:text-2xl leading-tight">
              MeridianX Vaults, <em className="italic text-emerald-400">3× &amp; 5× leverage</em>
            </div>
            <div className="text-xs text-white/65 mt-0.5">
              Zero liquidations · Backed by official Ink xStocks
              {totalVaultTvl > 0 ? ` · TVL ${formatUsd(totalVaultTvl)}` : ` · ${vaults.length} active vaults`}
            </div>
          </div>
        </div>
        <span className="relative z-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#0B0D12] group-hover:bg-emerald-400 text-xs font-semibold transition self-start sm:self-center shrink-0">
          Open vaults
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </Link>

      {/* Living Official Pairs Marquee */}
      <section className="relative overflow-hidden py-1 -mx-4 sm:mx-0">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[#FAFAF8] to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#FAFAF8] to-transparent z-10" />
        <div className="meridian-marquee-track gap-2">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-2 pr-2">
              {["ETH", "USDC", "QUOTRON", "NVDA", "AAPL", "TSLA", "MSFT", "COIN", "GOOGL", "AMZN", "KBTC", "WEETH", "PLTR", "MSTR", "WSPY"].map(
                (sym) => (
                  <Link
                    key={`${dup}-${sym}`}
                    to={`/create?anchor=${sym}`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E6E7EC] hover:border-[#0B0D12]/30 transition text-xs font-semibold text-[#0B0D12] shrink-0"
                  >
                    <StockBadge symbol={sym} size="xs" />
                    <span>{getPairTicker(sym)}</span>
                  </Link>
                )
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Montra Trending Carousel + Markets Explorer (with Mcap / New / Vol + Pair Tiles) */}
      <TokenExplorer
        tokens={tokens}
        anchors={anchors}
        loading={loading}
        onRefresh={refresh}
        title="Markets"
        explorerUrl={activeChain.blockExplorers.default.url}
        syncUrl
        showTrending
      />
    </main>
  );
}
