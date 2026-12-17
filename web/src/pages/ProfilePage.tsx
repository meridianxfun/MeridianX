import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatEther, formatUnits, type Address } from "viem";
import {
  Copy,
  Check,
  ExternalLink,
  Plus,
  RefreshCw,
  Loader2,
  Wallet,
  Flame,
  Layers,
  Coins,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { useWallet } from "../context/WalletContext";
import { useLaunchpadData, useDeployment, type TokenItem, type VaultItem } from "../hooks/useLaunchpadData";
import { ANCHOR_TOKEN_ABI, DEEP_FACTORY_ABI, WETH_ABI } from "../config/abis";
import { getChainById, getExplorerUrl } from "../config/chains";
import { getPairTicker, getAnchorDecimals } from "../config/stocks";
import { StockBadge, TokenAvatar, formatUsd, formatCompact, shortAddr } from "../components/Brand";

type ProfileTab = "created" | "holdings" | "vaults" | "assets";

interface TokenHolding {
  token: TokenItem;
  balance: number;
  valueUsd: number;
}

interface VaultHolding {
  vault: VaultItem;
  shares: number;
  valueUsd: number;
}

interface AnchorBalance {
  symbol: string;
  ticker: string;
  name: string;
  address?: Address;
  balance: number;
  valueUsd: number;
  isNative?: boolean;
  isWeth?: boolean;
}

const WETH_ADDR = "0x4200000000000000000000000000000000000006";

export function ProfilePage() {
  const {
    address,
    isConnected,
    walletClient,
    publicClient,
    selectedChainId,
    chainId,
    switchChain,
    setShowConnectModal,
  } = useWallet();
  const { tokens, vaults, anchors, loading, refresh } = useLaunchpadData();
  const { deployment } = useDeployment();
  const activeChain = getChainById(selectedChainId);

  const [tab, setTab] = useState<ProfileTab>("created");
  const [copied, setCopied] = useState(false);
  const [loadingBalances, setLoadingBalances] = useState(false);
  const [nativeEth, setNativeEth] = useState<number>(0);
  const [wethBalWei, setWethBalWei] = useState<bigint>(0n);
  const [tokenHoldings, setTokenHoldings] = useState<TokenHolding[]>([]);
  const [vaultHoldings, setVaultHoldings] = useState<VaultHolding[]>([]);
  const [anchorBalances, setAnchorBalances] = useState<AnchorBalance[]>([]);
  const [busyAddr, setBusyAddr] = useState<string | null>(null);
  const [unwrapping, setUnwrapping] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const createdTokens = useMemo(() => {
    if (!address) return [];
    const lower = address.toLowerCase();
    return tokens.filter((t) => t.creator.toLowerCase() === lower);
  }, [tokens, address]);

  const fetchWalletPositions = async () => {
    if (!address) {
      setNativeEth(0);
      setWethBalWei(0n);
      setTokenHoldings([]);
      setVaultHoldings([]);
      setAnchorBalances([]);
      return;
    }

    setLoadingBalances(true);
    try {
      const [ethWei, wethRaw, tBals, vBals, aBals] = await Promise.all([
        publicClient.getBalance({ address }),
        publicClient
          .readContract({
            address: WETH_ADDR,
            abi: WETH_ABI,
            functionName: "balanceOf",
            args: [address],
          })
          .catch(() => 0n),
        Promise.all(
          tokens.map((t) =>
            publicClient
              .readContract({
                address: t.address,
                abi: ANCHOR_TOKEN_ABI,
                functionName: "balanceOf",
                args: [address],
              })
              .catch(() => 0n)
          )
        ),
        Promise.all(
          vaults.map((v) =>
            publicClient
              .readContract({
                address: v.address,
                abi: ANCHOR_TOKEN_ABI,
                functionName: "balanceOf",
                args: [address],
              })
              .catch(() => 0n)
          )
        ),
        Promise.all(
          anchors.slice(0, 24).map((a) =>
            publicClient
              .readContract({
                address: a.address,
                abi: ANCHOR_TOKEN_ABI,
                functionName: "balanceOf",
                args: [address],
              })
              .catch(() => 0n)
          )
        ),
      ]);

      const ethNum = Number(formatEther(ethWei));
      setNativeEth(ethNum);
      setWethBalWei(wethRaw);

      const tList: TokenHolding[] = [];
      tokens.forEach((t, i) => {
        const bal = Number(formatEther(tBals[i] ?? 0n));
        if (bal > 0) {
          tList.push({ token: t, balance: bal, valueUsd: bal * t.priceUsd });
        }
      });
      tList.sort((a, b) => b.valueUsd - a.valueUsd);
      setTokenHoldings(tList);

      const vList: VaultHolding[] = [];
      vaults.forEach((v, i) => {
        const shares = Number(formatEther(vBals[i] ?? 0n));
        if (shares > 0) {
          vList.push({ vault: v, shares, valueUsd: shares * v.navUsd });
        }
      });
      vList.sort((a, b) => b.valueUsd - a.valueUsd);
      setVaultHoldings(vList);

      const ethPrice = anchors.find((a) => a.symbol === "ETH")?.priceUsd ?? 2500;
      const aList: AnchorBalance[] = [
        {
          symbol: "ETH",
          ticker: "ETH",
          name: "Native Ink Ether",
          balance: ethNum,
          valueUsd: ethNum * ethPrice,
          isNative: true,
        },
      ];
      const wethNum = Number(formatEther(wethRaw));
      if (wethNum > 0) {
        aList.push({
          symbol: "ETH",
          ticker: "WETH",
          name: "Wrapped Ether",
          address: WETH_ADDR,
          balance: wethNum,
          valueUsd: wethNum * ethPrice,
          isWeth: true,
        });
      }
      anchors.slice(0, 24).forEach((a, i) => {
        if (a.address.toLowerCase() === WETH_ADDR) return;
        const dec = a.decimals ?? getAnchorDecimals(a.symbol);
        const bal = Number(formatUnits(aBals[i] ?? 0n, dec));
        if (bal > 0) {
          aList.push({
            symbol: a.symbol,
            ticker: a.xSymbol ?? getPairTicker(a.symbol),
            name: a.name,
            address: a.address,
            balance: bal,
            valueUsd: bal * a.priceUsd,
          });
        }
      });
      setAnchorBalances(aList);
    } finally {
      setLoadingBalances(false);
    }
  };

  useEffect(() => {
    fetchWalletPositions();
  }, [address, tokens, vaults, anchors, publicClient]);

  const handleCopy = () => {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleCycleFees = async (t: TokenItem) => {
    if (!walletClient || !deployment?.deepFactory) return;
    setActionErr(null);
    setActionMsg(null);
    setBusyAddr(t.address);
    try {
      if (chainId !== selectedChainId) await switchChain(selectedChainId);
      const hash = await walletClient.writeContract({
        address: deployment.deepFactory,
        abi: DEEP_FACTORY_ABI,
        functionName: "collectFees",
        args: [t.address],
        chain: walletClient.chain,
        account: walletClient.account!,
      });
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status === "reverted") throw new Error("Collect fees reverted on-chain.");
      setActionMsg(`Collected V3 LP fees for $${t.symbol}.`);
      await refresh();
    } catch (e: any) {
      setActionErr(e?.shortMessage || e?.message || "No fees to claim yet.");
    } finally {
      setBusyAddr(null);
    }
  };

  const handleUnwrapWeth = async () => {
    if (!walletClient || wethBalWei <= 0n) return;
    setActionErr(null);
    setActionMsg(null);
    setUnwrapping(true);
    try {
      if (chainId !== selectedChainId) await switchChain(selectedChainId);
      const hash = await walletClient.writeContract({
        address: WETH_ADDR,
        abi: WETH_ABI,
        functionName: "withdraw",
        args: [wethBalWei],
        chain: walletClient.chain,
        account: walletClient.account!,
      });
      await publicClient.waitForTransactionReceipt({ hash });
      setActionMsg(`Unwrapped ${Number(formatEther(wethBalWei)).toFixed(5)} WETH → native ETH.`);
      await fetchWalletPositions();
    } catch (e: any) {
      setActionErr(e?.shortMessage || e?.message || "Unwrap failed.");
    } finally {
      setUnwrapping(false);
    }
  };

  const totalPortfolioUsd =
    tokenHoldings.reduce((s, h) => s + h.valueUsd, 0) +
    vaultHoldings.reduce((s, h) => s + h.valueUsd, 0) +
    anchorBalances.reduce((s, h) => s + h.valueUsd, 0);

  const totalUnclaimedUsd = createdTokens.reduce((s, t) => s + t.unclaimedFeesUsd, 0);

  if (!isConnected || !address) {
    return (
      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-16 pb-12">
        <div className="swiss-card rounded-3xl p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#0B0D12] text-white flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-3xl sm:text-4xl text-[#0B0D12]">Your MERIDIAN Profile</h1>
            <p className="text-sm text-[#525866] max-w-md mx-auto">
              Connect your wallet on {activeChain.name} Mainnet to view tokens you launched, claim creator fees, and track your live on-chain holdings and MeridianX vaults.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowConnectModal(true)}
            className="swiss-btn-primary px-6 py-3 rounded-full text-sm font-semibold inline-flex items-center gap-2"
          >
            <Wallet className="w-4 h-4" />
            Connect wallet
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 space-y-6">
      {/* Profile Header Card */}
      <section className="swiss-card rounded-3xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0B0D12] flex items-center justify-center shrink-0 relative">
            <svg viewBox="0 0 68 68" className="w-9 h-9" fill="none">
              <circle cx="34" cy="34" r="19" stroke="#FFFFFF" strokeWidth="3" />
              <ellipse cx="34" cy="34" rx="8.5" ry="19" stroke="#FFFFFF" strokeWidth="2.4" />
              <line x1="15" y1="34" x2="53" y2="34" stroke="#FFFFFF" strokeWidth="2.2" />
              <circle cx="34" cy="34" r="3.6" fill="#10B981" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {activeChain.name} Mainnet · Noncustodial Profile
            </div>
            <div className="flex items-center flex-wrap gap-2">
              <h1 className="font-mono text-xl sm:text-2xl font-bold text-[#0B0D12]">{shortAddr(address)}</h1>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#525866] transition"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <a
                href={getExplorerUrl(selectedChainId, "address", address)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#525866] transition"
              >
                Explorer <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              refresh();
              fetchWalletPositions();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-semibold bg-white border border-[#E2E4EA] hover:bg-[#F3F4F6] text-[#0B0D12] transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading || loadingBalances ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            to="/create"
            className="swiss-btn-primary px-4 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Launch token
          </Link>
        </div>
      </section>

      {/* Summary Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="swiss-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Est. Portfolio</div>
          <div className="font-mono text-2xl font-bold text-[#0B0D12] mt-1">{formatUsd(totalPortfolioUsd)}</div>
          <div className="text-[11px] text-[#6B7280] mt-0.5">{nativeEth.toFixed(5)} native ETH</div>
        </div>
        <div className="swiss-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Tokens Launched</div>
          <div className="font-mono text-2xl font-bold text-[#0B0D12] mt-1">{createdTokens.length}</div>
          <div className="text-[11px] text-[#6B7280] mt-0.5">Live on MERIDIAN</div>
        </div>
        <div className="swiss-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Unclaimed Fees</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 mt-1">{formatUsd(totalUnclaimedUsd)}</div>
          <div className="text-[11px] text-[#6B7280] mt-0.5">Ready to cycle on-chain</div>
        </div>
        <div className="swiss-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Active Positions</div>
          <div className="font-mono text-2xl font-bold text-[#0B0D12] mt-1">
            {tokenHoldings.length + vaultHoldings.length}
          </div>
          <div className="text-[11px] text-[#6B7280] mt-0.5">
            {tokenHoldings.length} tokens · {vaultHoldings.length} vaults
          </div>
        </div>
      </section>

      {actionMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800">
          {actionMsg}
        </div>
      )}
      {actionErr && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
          {actionErr}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ["created", `Created (${createdTokens.length})`, Sparkles],
            ["holdings", `Holdings (${tokenHoldings.length})`, Coins],
            ["vaults", `Vaults (${vaultHoldings.length})`, Layers],
            ["assets", `Wallet Assets (${anchorBalances.length})`, Wallet],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition whitespace-nowrap ${
              tab === id
                ? "bg-[#0B0D12] text-white"
                : "bg-white border border-[#E2E4EA] text-[#525866] hover:text-[#0B0D12]"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "created" && (
        <section className="space-y-3">
          {createdTokens.length === 0 ? (
            <div className="swiss-card rounded-3xl p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0B0D12]">No tokens launched from this wallet yet</p>
              <p className="text-xs text-[#6B7280]">
                Launch your first token paired with ETH, USDC, or any of the 30 official Ink xStocks.
              </p>
              <Link
                to="/create"
                className="swiss-btn-primary px-5 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Create a token
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {createdTokens.map((t) => (
                <div key={t.address} className="swiss-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <TokenAvatar symbol={t.symbol} imageURI={t.imageURI} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[#0B0D12] truncate">{t.name}</span>
                          <span className="text-xs font-mono text-[#6B7280]">${t.symbol}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <StockBadge symbol={t.anchorSymbol} size="sm" />
                          <span className="text-[11px] text-[#6B7280]">
                            Paired with {getPairTicker(t.anchorSymbol)} · {(t.tradeFeeBps / 100).toFixed(1)}% fee
                          </span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to={`/tokens/${t.address}`}
                      className="p-2 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#0B0D12] transition"
                      title="Open token page"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8F9FA] p-3 text-xs">
                    <div>
                      <div className="text-[10px] text-[#6B7280]">FDV</div>
                      <div className="font-mono font-semibold text-[#0B0D12]">{formatUsd(t.fdvUsd)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#6B7280]">Volume</div>
                      <div className="font-mono font-semibold text-[#0B0D12]">{formatUsd(t.volume24hUsd)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#6B7280]">Unclaimed</div>
                      <div className="font-mono font-semibold text-emerald-700">{formatUsd(t.unclaimedFeesUsd)}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/tokens/${t.address}`}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#0B0D12] transition"
                    >
                      Trade & Chart
                    </Link>
                    <button
                      type="button"
                      disabled={busyAddr === t.address}
                      onClick={() => handleCycleFees(t)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white transition"
                    >
                      {busyAddr === t.address ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Flame className="w-3.5 h-3.5" />
                      )}
                      Claim / Cycle fees
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "holdings" && (
        <section className="swiss-card rounded-3xl overflow-hidden">
          {tokenHoldings.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B0D12]">No MERIDIAN token holdings yet</p>
              <p className="text-xs text-[#6B7280]">Tokens you buy on MERIDIAN will appear here with live USD value.</p>
              <Link to="/tokens" className="inline-block mt-2 text-xs font-semibold text-emerald-700 hover:underline">
                Explore markets →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#ECEEF2]">
              {tokenHoldings.map(({ token: t, balance, valueUsd }) => (
                <Link
                  key={t.address}
                  to={`/tokens/${t.address}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F8F9FA] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TokenAvatar symbol={t.symbol} imageURI={t.imageURI} size="sm" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#0B0D12] truncate">
                        {t.name} <span className="font-mono text-xs text-[#6B7280]">${t.symbol}</span>
                      </div>
                      <div className="text-[11px] text-[#6B7280]">Pair: {getPairTicker(t.anchorSymbol)}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-semibold text-[#0B0D12]">{formatUsd(valueUsd)}</div>
                    <div className="font-mono text-[11px] text-[#6B7280]">
                      {formatCompact(balance)} ${t.symbol}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "vaults" && (
        <section className="swiss-card rounded-3xl overflow-hidden">
          {vaultHoldings.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B0D12]">No MeridianX vault positions yet</p>
              <p className="text-xs text-[#6B7280]">Mint 2x–5x leveraged xStock vault shares on Ink Mainnet.</p>
              <Link to="/deepx" className="inline-block mt-2 text-xs font-semibold text-emerald-700 hover:underline">
                Open MeridianX Vaults →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#ECEEF2]">
              {vaultHoldings.map(({ vault: v, shares, valueUsd }) => (
                <Link
                  key={v.address}
                  to="/deepx"
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F8F9FA] transition"
                >
                  <div className="flex items-center gap-3">
                    <StockBadge symbol={v.anchorSymbol} size="sm" />
                    <div>
                      <div className="font-semibold text-sm text-[#0B0D12]">
                        {v.name}{" "}
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-violet-100 text-violet-700 font-mono text-[10px]">
                          {v.leverage}x
                        </span>
                      </div>
                      <div className="text-[11px] text-[#6B7280]">NAV: {formatUsd(v.navUsd)}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold text-[#0B0D12]">{formatUsd(valueUsd)}</div>
                    <div className="font-mono text-[11px] text-[#6B7280]">
                      {shares.toFixed(4)} {v.symbol}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "assets" && (
        <section className="swiss-card rounded-3xl overflow-hidden">
          <div className="divide-y divide-[#ECEEF2]">
            {anchorBalances.map((a) => (
              <div key={`${a.ticker}-${a.isNative ? "native" : "erc20"}`} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-3">
                  <StockBadge symbol={a.symbol} size="sm" />
                  <div>
                    <div className="font-semibold text-sm text-[#0B0D12] flex items-center gap-2">
                      {a.ticker}
                      {a.isNative && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          Native Gas &amp; Pair
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#6B7280]">{a.name}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {a.isWeth && wethBalWei > 0n && (
                    <button
                      type="button"
                      disabled={unwrapping}
                      onClick={handleUnwrapWeth}
                      className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#0B0D12] transition"
                    >
                      {unwrapping ? "Unwrapping..." : "Unwrap → ETH"}
                    </button>
                  )}
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold text-[#0B0D12]">{formatUsd(a.valueUsd)}</div>
                    <div className="font-mono text-[11px] text-[#6B7280]">
                      {a.balance.toFixed(a.balance < 1 ? 5 : 3)} {a.ticker}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
