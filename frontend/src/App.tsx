import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";
import { keccak256, toBytes } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "stamp", type: "function", stateMutability: "nonpayable", inputs: [{ name: "description", type: "string" }, { name: "category", type: "string" }, { name: "fileHash", type: "bytes32" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "verify", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getStamp", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "creator", type: "address" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "fileHash", type: "bytes32" }, { name: "verifications", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyStamps", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "creator", type: "address" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "fileHash", type: "bytes32" }, { name: "verifications", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "hasVerified", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalStamps", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fbbf24";
const CATS = ["💻 Code", "🎨 Design", "✍️ Writing", "📸 Photo", "🎵 Music", "🔬 Research", "🏗️ Build", "📦 Other"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"feed" | "mine" | "stamp">("feed");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATS[0]);
  const [fileContent, setFileContent] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalStamps" });
  const { data: recent, refetch: refetchRecent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)] });
  const { data: myIds, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyStamps", query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchRecent(); refetchMy(); setDescription(""); setFileContent(""); setTxHash(undefined); setTab("feed"); } }, [isSuccess]);

  const feed = (recent as any[]) ?? [];
  const myStampIds = (myIds as bigint[]) ?? [];
  const fileHash = fileContent ? keccak256(toBytes(fileContent)) as `0x${string}` : "0x0000000000000000000000000000000000000000000000000000000000000000" as `0x${string}`;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔨 ProofOfWork</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} works stamped on-chain</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
          {(["feed", "mine", "stamp"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#fff", fontWeight: 600, fontSize: 12 }}>
              {t === "feed" ? "Feed" : t === "mine" ? "Mine" : "+ Stamp"}
            </button>
          ))}
        </div>

        {tab === "feed" && (
          feed.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No stamps yet. Be the first!</div> : (
            feed.map((s: any, i: number) => (
              <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 8, borderLeft: `3px solid ${ACCENT}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: ACCENT }}>{s.category}</span>
                  <span style={{ fontSize: 11, color: "#475569" }}>{formatDistanceToNow(Number(s.createdAt))}</span>
                </div>
                <div style={{ color: "#e2e8f0", fontSize: 14, marginBottom: 4 }}>{s.description}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>{shortAddr(s.creator)} • ✓ {s.verifications.toString()} verifications</span>
                  {address && s.creator.toLowerCase() !== address.toLowerCase() && (
                    <VerifyBtn stampId={BigInt(Number(total ?? 0) - 1 - i)} address={address} writeContract={writeContract} isPending={isPending} onTx={h => setTxHash(h)} />
                  )}
                </div>
              </div>
            ))
          )
        )}

        {tab === "mine" && (
          !address ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet first</div> :
            myStampIds.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No stamps yet.</div> : (
              myStampIds.map(id => <StampDetail key={id.toString()} id={id} />)
            )
        )}

        {tab === "stamp" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe your work..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {CATS.map(c => (
                      <button key={c} onClick={() => setCategory(c)} style={{ padding: "4px 10px", background: category === c ? ACCENT : "#0f172a", color: category === c ? "#000" : "#94a3b8", border: `1px solid ${category === c ? ACCENT : "#334155"}`, borderRadius: 6, cursor: "pointer", fontSize: 11 }}>{c}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Content to hash (optional URL, text, or file content)</div>
                  <textarea value={fileContent} onChange={e => setFileContent(e.target.value)} placeholder="Paste URL or content to hash..." rows={2} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 12, resize: "vertical", boxSizing: "border-box" }} />
                  {fileContent && <div style={{ fontSize: 10, color: "#475569", marginTop: 4, fontFamily: "monospace", wordBreak: "break-all" }}>Hash: {fileHash}</div>}
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "stamp", args: [description, category, fileHash as `0x${string}`] }, { onSuccess: h => setTxHash(h) })} disabled={!description || isPending} style={{ width: "100%", padding: 12, background: description ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: description ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Stamping..." : isSuccess ? "✅ Stamped!" : "🔨 Stamp on Chain"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function StampDetail({ id }: { id: bigint }) {
  const { data: s } = useReadContract({ address: ADDR, abi: ABI, functionName: "getStamp", args: [id] });
  if (!s) return null;
  const stamp = s as any;
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 8, borderLeft: "3px solid #fbbf24" }}>
      <div style={{ color: "#fbbf24", fontSize: 12, marginBottom: 4 }}>{stamp.category}</div>
      <div style={{ color: "#e2e8f0", fontSize: 14 }}>{stamp.description}</div>
      <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>✓ {stamp.verifications.toString()} verifications • {formatDistanceToNow(Number(stamp.createdAt))}</div>
    </div>
  );
}

function VerifyBtn({ stampId, address, writeContract, isPending, onTx }: any) {
  const { data: verified } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasVerified", args: [stampId, address as `0x${string}`] });
  if (verified) return <span style={{ fontSize: 11, color: "#4ade80" }}>✓ Verified</span>;
  return (
    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "verify", args: [stampId] }, { onSuccess: onTx })} disabled={isPending} style={{ padding: "4px 10px", background: "#fbbf2422", color: "#fbbf24", border: "1px solid #fbbf2444", borderRadius: 6, cursor: "pointer", fontSize: 11 }}>✓ Verify</button>
  );
}
