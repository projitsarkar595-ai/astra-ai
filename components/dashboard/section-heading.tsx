import type { ReactNode } from "react";

export function DashboardSectionHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <div className="dash-section-heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{action}</div>;
}
