import type { ReactNode } from "react";

export function LandingSectionHeading({
  eyebrow,
  title,
  titleId,
  description,
  centered = false,
}: {
  eyebrow: string;
  title: ReactNode;
  titleId?: string;
  description?: string;
  centered?: boolean;
}) {
  return (
    <div className={centered ? "landing-heading is-centered" : "landing-heading"}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 id={titleId}>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}
