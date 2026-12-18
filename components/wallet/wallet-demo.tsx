"use client";

import { useState } from "react";
import { ArrowDownToLine, ArrowUpRight, Check, CircleHelp, CreditCard, ReceiptText, WalletCards } from "lucide-react";
import { demoReceipt, demoTransactions, demoWallet } from "@/data/mock-data";
import { DemoNotice } from "@/components/demo-notice";
import { DashboardSectionHeading } from "@/components/dashboard/section-heading";

const packages = [
  { amount: 199, bonus: "A little time to explore", tag: "STARTER" },
  { amount: 499, bonus: "For a longer conversation", tag: "MOST POPULAR" },
  { amount: 999, bonus: "Room to go deeper", tag: "MORE TO EXPLORE" },
];

export function WalletDemo() {
  const [selected, setSelected] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  function choosePackage(amount: number) {
    setSelected(amount);
    setMessage("Demo only: no payment was initiated and your sample balance has not changed.");
  }
  function downloadReceipt() {
    setMessage(`Receipt ${demoReceipt.id} is illustrative; downloading a real payment receipt is not available in this phase.`);
  }
  return <div className="wallet-content">
    <DemoNotice>All balances, packages, transactions, and receipts are illustrative demo data. No payments, recharges, or wallet changes occur.</DemoNotice>
    <div className="wallet-balance-grid">
      <div className="wallet-balance-card"><div className="wallet-balance-top"><span className="balance-icon"><WalletCards size={20} /></span><span className="demo-pill">DEMO BALANCE</span></div><span className="wallet-balance-label">Available balance</span><div className="wallet-balance-number">₹{demoWallet.balance}<small>.00</small></div><p>Sample balance · not real funds</p><div className="wallet-balance-bottom"><span>8 complimentary demo minutes remain</span><span>Only for the sample experience</span></div></div>
      <div className="wallet-info-card"><span className="eyebrow"><CircleHelp size={13} /> BEFORE YOU EXPLORE</span><h3>No hidden billing.<br /><em>Not even demo billing.</em></h3><p>Packages below preview a possible future experience. Choosing one won’t take payment or add funds.</p><span className="wallet-safe"><Check size={14} /> No card details collected</span><span className="wallet-safe"><Check size={14} /> No automatic deductions</span></div>
    </div>
    <section className="wallet-section"><div className="dash-section-heading"><div><span className="eyebrow">ILLUSTRATIVE ONLY</span><h2>Explore sample packages</h2><p>Pricing and perks are examples—not offers or stored value.</p></div></div><div className="package-grid">{packages.map((item) => <article key={item.amount} className={`package-card ${selected === item.amount ? "selected" : ""}`}><span className="package-tag">{item.tag}</span><div className="package-amount">₹{item.amount}<small>.00</small></div><p>{item.bonus}</p><button className={selected === item.amount ? "button button-outline button-full" : "button button-gold button-full"} onClick={() => choosePackage(item.amount)}>{selected === item.amount ? "Selected · demo" : "Preview package"} <ArrowUpRight size={15} /></button></article>)}</div>{message && <p className="wallet-message"><Check size={15} />{message}</p>}</section>
    <div className="wallet-lower-grid"><section className="wallet-section transaction-section"><DashboardSectionHeading title="Transaction history" subtitle="Sample entries for layout preview." action={<span className="demo-pill">DEMO DATA</span>} /><div className="table-scroll"><table className="wallet-table"><thead><tr><th>Activity</th><th>Date</th><th>Status</th><th className="align-right">Amount</th></tr></thead><tbody>{demoTransactions.map((transaction) => <tr key={transaction.id}><td><span className={`transaction-kind ${transaction.kind}`}><CreditCard size={14} /></span>{transaction.label}<small>{transaction.id}</small></td><td>{transaction.date}</td><td><span className="status-tag">{transaction.status}</span></td><td className="align-right">{transaction.kind === "debit" ? "−" : "+"}₹{transaction.amount}</td></tr>)}</tbody></table></div></section>
      <aside className="receipt-card"><div className="receipt-top"><span className="receipt-icon"><ReceiptText size={18} /></span><span className="demo-pill">SAMPLE</span></div><span className="eyebrow">RECEIPT PREVIEW</span><h3>{demoReceipt.id}</h3><div className="receipt-line"><span>Welcome demo credit</span><strong>₹{demoReceipt.total}.00</strong></div><div className="receipt-line"><span>Date</span><span>{demoReceipt.issuedAt}</span></div><div className="receipt-total"><span>Total · illustrative</span><strong>₹{demoReceipt.total}.00</strong></div><button className="button button-outline button-full" onClick={downloadReceipt}><ArrowDownToLine size={16} /> Download receipt <span className="demo-label-inline">DEMO</span></button><p className="receipt-note">This is not a payment receipt. No transaction took place.</p></aside></div>
  </div>;
}
