import { useState, useEffect, useCallback } from "react";
import { formatEther, formatUnits, type Address } from "viem";
import deploymentsRaw from "../config/deployments.json";
import {
  DEEP_FACTORY_ABI,
  UNISWAP_V3_POOL_ABI,
  DEEPX_VAULT_FACTORY_ABI,
  DEEPX_VAULT_ABI,
} from "../config/abis";

export function sqrtPriceX96ToAnchorPrice(
  sqrtPriceX96: bigint,
  tokenAddr: string,
  anchorAddr: string,
  anchorDecimals: number
): number {
  if (sqrtPriceX96 <= 0n) return 0;
  const sqrtNum = Number(sqrtPriceX96) / 2 ** 96;
  const price1Per0Raw = sqrtNum * sqrtNum;
  if (!Number.isFinite(price1Per0Raw) || price1Per0Raw <= 0) return 0;
  const tokenIs0 = tokenAddr.toLowerCase() < anchorAddr.toLowerCase();
  const decScale = 10 ** (18 - anchorDecimals);
  return tokenIs0 ? price1Per0Raw * decScale : (1 / price1Per0Raw) * decScale;
}
import { getStockMeta, getAnchorDecimals } from "../config/stocks";
import { useWallet } from "../context/WalletContext";

export interface AnchorMarketItem {
  address: Address;
  symbol: string;
  xSymbol?: string;
  name: string;
  priceUsd: number;
  decimals?: number;
  category?: "stock" | "crypto";
  isNew?: boolean;
}

export interface TokenItem {
  address: Address;
  pool: Address;
  anchorToken: Address;
  anchorSymbol: string;
  creator: Address;
  name: string;
  symbol: string;
  imageURI: string;
  description: string;
  socials: string;
  createdAt: number;
  totalSupply: number;
  tradeFeeBps: number;
  feeMode: number;
  antiSnipe: boolean;
  spotPriceAnchor: number;
  priceUsd: number;
  fdvUsd: number;
  volume24hUsd: number;
  totalTokensBurned: number;
  claimedFeesUsd: number;
  unclaimedFeesUsd: number;
  unclaimedBurnTokens: number;
  tradeCount: number;
  isLive: boolean;
}

export interface VaultItem {
  address: Address;
  anchorToken: Address;
  anchorSymbol: string;
  name: string;
  symbol: string;
  underlyingSymbol: string;
  leverage: number;
  navAnchor: number;
  navUsd: number;
  tvlAnchor: number;
  tvlUsd: number;
  capAnchor: number;
  capUsd: number;
  capPct: number;
  isLive: boolean;
}

const deployments = deploymentsRaw as Record<string, any>;

// Hidden test tokens excluded from public listings
const HIDDEN_TOKENS = new Set<string>([
  "0x9eeacafa177bee42be90d6e6c30647c6ac7f06ab",
]);

export function useDeployment() {
  const { selectedChainId } = useWallet();
  const dep = deployments[String(selectedChainId)] ?? null;
  return {
    deployment: dep as {
      chainId: number;
      treasury: Address;
      deepFactory: Address;
      deepXVaultFactory: Address;
      factoryVersion?: string;
      uniswapV3?: {
        factory: Address;
        positionManager: Address;
        swapRouter: Address;
        quoterV2: Address;
        poolFee: number;
      };
      anchors: Record<
        string,
        {
          address: Address;
          symbol: string;
          xSymbol?: string;
          name: string;
          priceUsd: number;
          decimals?: number;
          category?: "stock" | "crypto";
          isNew?: boolean;
        }
      >;
    } | null,
    isDeployed: Boolean(dep?.deepFactory),
  };
}

export function useLaunchpadData() {
  const { publicClient, selectedChainId } = useWallet();
  const { deployment, isDeployed } = useDeployment();

  const [anchors, setAnchors] = useState<AnchorMarketItem[]>(() =>
    deployment ? Object.values(deployment.anchors) : []
  );
  const [tokens, setTokens] = useState<TokenItem[]>([]);
  const [vaults, setVaults] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isDeployed || !deployment) {
      setAnchors([]);
      setTokens([]);
      setVaults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const anchorEntries = Object.values(deployment.anchors);

      // Fetch live USD prices for Ink anchors via DexScreener API (best-effort with static fallback)
      const livePriceByAddr = new Map<string, number>();
      try {
        const addrs = anchorEntries.map((a) => a.address);
        const chunks: string[][] = [];
        for (let i = 0; i < addrs.length; i += 28) chunks.push(addrs.slice(i, i + 28));
        const resList = await Promise.all(
          chunks.map((c) =>
            fetch(`https://api.dexscreener.com/tokens/v1/ink/${c.join(",")}`)
              .then((r) => (r.ok ? r.json() : []))
              .catch(() => [])
          )
        );
        const bestLiqByAddr = new Map<string, number>();
        for (const list of resList) {
          if (!Array.isArray(list)) continue;
          for (const p of list) {
            const addr = String(p?.baseToken?.address || "").toLowerCase();
            const usd = Number(p?.priceUsd || 0);
            const liq = Number(p?.liquidity?.usd || 0);
            if (addr && usd > 0 && liq >= (bestLiqByAddr.get(addr) ?? 0)) {
              bestLiqByAddr.set(addr, liq);
              livePriceByAddr.set(addr, usd);
            }
          }
        }
      } catch {}

      const hydratedAnchors = anchorEntries.map((a) => {
        const liveUsd = livePriceByAddr.get(a.address.toLowerCase());
        return liveUsd && liveUsd > 0 ? { ...a, priceUsd: liveUsd } : a;
      });
      setAnchors(hydratedAnchors);

      const anchorByAddr = new Map(hydratedAnchors.map((a) => [a.address.toLowerCase(), a]));

      const [rawTokens, rawVaults] = await Promise.all([
        publicClient.readContract({
          address: deployment.deepFactory,
          abi: DEEP_FACTORY_ABI,
          functionName: "getAllTokens",
        }),
        publicClient.readContract({
          address: deployment.deepXVaultFactory,
          abi: DEEPX_VAULT_FACTORY_ABI,
          functionName: "getAllVaults",
        }),
      ]);

      const visibleRawTokens = rawTokens.filter(
        (t) => !HIDDEN_TOKENS.has(t.token.toLowerCase())
      );

      // Fetch live 24h volume & trade counts for launched Uniswap V3 pools from DexScreener API
      const dexStatsByPool = new Map<string, { volume24hUsd: number; tradeCount: number; fdvUsd?: number }>();
      if (visibleRawTokens.length > 0) {
        try {
          const poolAddrs = visibleRawTokens.map((t) => t.pool);
          const chunks: string[][] = [];
          for (let i = 0; i < poolAddrs.length; i += 28) chunks.push(poolAddrs.slice(i, i + 28));
          const resList = await Promise.all(
            chunks.map((c) =>
              fetch(`https://api.dexscreener.com/latest/dex/pairs/ink/${c.join(",")}`)
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null)
            )
          );
          for (const json of resList) {
            for (const p of json?.pairs || []) {
              const poolKey = String(p?.pairAddress || "").toLowerCase();
              if (!poolKey) continue;
              const vol24 = Number(p?.volume?.h24 || 0);
              const buys = Number(p?.txns?.h24?.buys || 0);
              const sells = Number(p?.txns?.h24?.sells || 0);
              dexStatsByPool.set(poolKey, {
                volume24hUsd: vol24,
                tradeCount: buys + sells,
                fdvUsd: Number(p?.fdv || 0) || undefined,
              });
            }
          }
        } catch {}
      }

      const enrichedTokens: TokenItem[] = await Promise.all(
        visibleRawTokens.map(async (t) => {
          const anchorInfo = anchorByAddr.get(t.anchorToken.toLowerCase());
          const anchorSymbol = anchorInfo?.symbol ?? "NVDA";
          const anchorPriceUsd = anchorInfo?.priceUsd ?? getStockMeta(anchorSymbol).priceUsd;

          const [slot0, claimedAnchor, burned] = await Promise.all([
            publicClient.readContract({ address: t.pool, abi: UNISWAP_V3_POOL_ABI, functionName: "slot0" }),
            publicClient.readContract({
              address: deployment.deepFactory,
              abi: DEEP_FACTORY_ABI,
              functionName: "tokenAnchorFeesClaimed",
              args: [t.token],
            }),
            publicClient.readContract({
              address: deployment.deepFactory,
              abi: DEEP_FACTORY_ABI,
              functionName: "tokenBurnedFromFees",
              args: [t.token],
            }),
          ]);

          const anchorDecimals = anchorInfo?.decimals ?? getAnchorDecimals(anchorSymbol);
          const totalSupply = Number(formatEther(t.totalSupply)) || 1_000_000_000;
          const spotPriceAnchor = sqrtPriceX96ToAnchorPrice(slot0[0], t.token, t.anchorToken, anchorDecimals);
          const priceUsd = spotPriceAnchor * anchorPriceUsd;
          const fdvUsd = priceUsd * totalSupply;
          const dexStats = dexStatsByPool.get(t.pool.toLowerCase());

          return {
            address: t.token,
            pool: t.pool,
            anchorToken: t.anchorToken,
            anchorSymbol,
            creator: t.creator,
            name: t.name,
            symbol: t.symbol,
            imageURI: t.imageURI,
            description: t.description,
            socials: t.socials,
            createdAt: Number(t.createdAt),
            totalSupply,
            tradeFeeBps: Number(t.tradeFeeBps) || 100,
            feeMode: Number(t.feeMode),
            antiSnipe: Boolean(t.antiSnipe),
            spotPriceAnchor,
            priceUsd,
            fdvUsd,
            volume24hUsd: dexStats?.volume24hUsd ?? 0,
            totalTokensBurned: Number(formatEther(burned)),
            claimedFeesUsd: Number(formatUnits(claimedAnchor, anchorDecimals)) * anchorPriceUsd,
            unclaimedFeesUsd: 0,
            unclaimedBurnTokens: 0,
            tradeCount: dexStats?.tradeCount ?? 0,
            isLive: true,
          };
        })
      );

      const enrichedVaults: VaultItem[] = await Promise.all(
        rawVaults.map(async (v) => {
          const anchorInfo = anchorByAddr.get(v.anchorToken.toLowerCase());
          const anchorSymbol = anchorInfo?.symbol ?? "NVDA";
          const anchorPriceUsd = anchorInfo?.priceUsd ?? getStockMeta(anchorSymbol).priceUsd;

          const [navE18, tvlAnchorWei] = await Promise.all([
            publicClient.readContract({ address: v.vault, abi: DEEPX_VAULT_ABI, functionName: "navPerShareE18" }),
            publicClient.readContract({ address: v.vault, abi: DEEPX_VAULT_ABI, functionName: "vaultBalanceAnchor" }),
          ]);

          const navAnchor = Number(formatEther(navE18));
          const tvlAnchor = Number(formatEther(tvlAnchorWei));
          const capAnchor = Number(formatEther(v.tvlCapAnchor));
          const tvlUsd = tvlAnchor * anchorPriceUsd;
          const capUsd = capAnchor * anchorPriceUsd;

          return {
            address: v.vault,
            anchorToken: v.anchorToken,
            anchorSymbol,
            name: v.name,
            symbol: v.symbol,
            underlyingSymbol: v.underlyingSymbol,
            leverage: Number(v.leverage),
            navAnchor,
            navUsd: navAnchor * anchorPriceUsd,
            tvlAnchor,
            tvlUsd,
            capAnchor,
            capUsd,
            capPct: capAnchor > 0 ? Math.min(100, Math.round((tvlAnchor / capAnchor) * 100)) : 0,
            isLive: true,
          };
        })
      );

      setTokens(enrichedTokens);
      setVaults(enrichedVaults);
    } catch (err) {
      console.error("Failed to fetch on-chain data:", err);
    } finally {
      setLoading(false);
    }
  }, [isDeployed, deployment, publicClient, selectedChainId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { anchors, tokens, vaults, loading, isDeployed, refresh };
}
