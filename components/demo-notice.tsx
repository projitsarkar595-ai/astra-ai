import { Info } from "lucide-react";

export function DemoNotice({ children }: { children: string }) {
  return <div className="demo-notice"><Info size={16} aria-hidden="true" /><span>{children}</span></div>;
}
