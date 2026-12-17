import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Send, X } from "lucide-react";
import { useDeployment } from "../hooks/useLaunchpadData";
import { getExplorerUrl } from "../config/chains";
import { useWallet } from "../context/WalletContext";

type LegalKey = "terms" | "privacy" | "risk" | "takedown" | null;

const LEGAL_CONTENT: Record<Exclude<LegalKey, null>, { title: string; body: string }> = {
  terms: {
    title: "Terms of Use",
    body: "MERIDIAN is a noncustodial open web interface for interacting with permissionless smart contracts deployed on Ink Mainnet. You retain full custody and sole responsibility for your private keys, transactions, and compliance with applicable local laws. All smart-contract interactions are irreversible once confirmed on-chain.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "MERIDIAN does not require account registration, does not custody user funds, and does not collect private keys or personal identifying documents. Standard public blockchain data (wallet addresses, token launches, and on-chain swaps) is publicly visible on Ink Mainnet.",
  },
  risk: {
    title: "Risk Disclosure",
    body: "Permissionless tokens and leveraged vaults are highly volatile and may lose all value or become illiquid. Tokens launched via MERIDIAN are created independently by third-party deployers. Listing or ranking on this interface is not an endorsement or investment advice.",
  },
  takedown: {
    title: "Takedown & Compliance Requests",
    body: "Because MERIDIAN smart contracts are permissionless and immutable on Ink Mainnet, on-chain contracts cannot be altered or reversed. Requests regarding frontend display or intellectual property concerns can be submitted through our official channels with verifiable documentation.",
  },
};

export function Footer() {
  const { deployment } = useDeployment();
  const { selectedChainId } = useWallet();
  const [legalModal, setLegalModal] = useState<LegalKey>(null);

  const factoryUrl = deployment?.deepFactory
    ? getExplorerUrl(selectedChainId, "address", deployment.deepFactory)
    : "https://explorer.inkonchain.com";
  const vaultFactoryUrl = deployment?.deepXVaultFactory
    ? getExplorerUrl(selectedChainId, "address", deployment.deepXVaultFactory)
    : "https://explorer.inkonchain.com";

  return (
    <>
      <footer className="relative z-10 border-t border-[#E6E7EC] bg-[#FAFAF8] text-[#0B0D12]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-12 pb-28 md:pb-14 space-y-10">
          {/* Columns Grid (2-col on mobile, 3-col on desktop matching reference) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-10">
            {/* Launchpad */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#0B0D12]">Launchpad</h3>
              <ul className="space-y-2.5 text-sm text-[#4B5563]">
                <li>
                  <Link to="/create" className="hover:text-[#0B0D12] transition">
                    Create a token
                  </Link>
                </li>
                <li>
                  <Link to="/tokens" className="hover:text-[#0B0D12] transition">
                    Launches
                  </Link>
                </li>
                <li>
                  <Link to="/deepx" className="hover:text-[#0B0D12] transition">
                    MeridianX Vaults
                  </Link>
                </li>
                <li>
                  <Link to="/profile" className="hover:text-[#0B0D12] transition">
                    Profile
                  </Link>
                </li>
              </ul>
            </div>

            {/* Resources */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#0B0D12]">Resources</h3>
              <ul className="space-y-2.5 text-sm text-[#4B5563]">
                <li>
                  <Link to="/docs" className="hover:text-[#0B0D12] transition">
                    Docs
                  </Link>
                </li>
                <li>
                  <a
                    href="https://explorer.inkonchain.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#0B0D12] transition"
                  >
                    Explorer <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
                  </a>
                </li>
                <li>
                  <a
                    href={factoryUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#0B0D12] transition"
                  >
                    Factory Contract <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
                  </a>
                </li>
                <li>
                  <a
                    href={vaultFactoryUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#0B0D12] transition"
                  >
                    Vaults Contract <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://inkonchain.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#0B0D12] transition"
                  >
                    Ink Network <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="space-y-3 col-span-2 sm:col-span-1">
              <h3 className="text-sm font-semibold text-[#0B0D12]">Legal</h3>
              <ul className="space-y-2.5 text-sm text-[#4B5563]">
                <li>
                  <button type="button" onClick={() => setLegalModal("terms")} className="hover:text-[#0B0D12] transition">
                    Terms of Use
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal("privacy")} className="hover:text-[#0B0D12] transition">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal("risk")} className="hover:text-[#0B0D12] transition">
                    Risk Disclosure
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal("takedown")} className="hover:text-[#0B0D12] transition">
                    Takedown Requests
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Copyright + Telegram / Follow on X Pills */}
          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#ECEEF2]">
            <p className="text-xs sm:text-sm text-[#4B5563]">© 2026 MERIDIAN. All rights reserved.</p>
            <div className="flex items-center gap-2.5">
              <a
                href="https://t.me"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E2E4EA] hover:border-[#0B0D12]/30 text-xs font-semibold text-[#0B0D12] transition"
              >
                <Send className="w-3.5 h-3.5" />
                Telegram
              </a>
              <a
                href="https://x.com/meridianxfun"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E2E4EA] hover:border-[#0B0D12]/30 text-xs font-semibold text-[#0B0D12] transition"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                Follow on X
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Clean Legal Info Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white border border-[#E2E4EA] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-[#0B0D12]">{LEGAL_CONTENT[legalModal].title}</h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#525866]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[#4B5563]">{LEGAL_CONTENT[legalModal].body}</p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="swiss-btn-primary px-5 py-2 rounded-full text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
