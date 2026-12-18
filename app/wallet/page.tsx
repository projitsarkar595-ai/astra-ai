import Link from "next/link";
import { ArrowLeft, WalletCards } from "lucide-react";
import { WalletDemo } from "@/components/wallet/wallet-demo";

export default function WalletPage() {
  return <section className="wallet-page"><div className="container"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/dashboard">My space</Link><span>/</span><span>Wallet</span></div><div className="page-title-row"><div><span className="eyebrow"><WalletCards size={13} /> YOUR DEMO WALLET</span><h1>Clear balance.<br /><em>No surprises.</em></h1></div><Link className="back-link" href="/dashboard"><ArrowLeft size={15} /> Back to dashboard</Link></div><WalletDemo /></div></section>;
}
