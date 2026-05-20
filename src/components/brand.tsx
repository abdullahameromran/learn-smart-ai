import { GraduationCap } from "lucide-react";

export const APP_NAME = "QIP Study";
export const AI_NAME = "QIP Study AI";
export const BRAND_TAGLINE = "From First Grade to Graduation";
export const QIP_EXPERT_URL = "https://qipexpert.com";

export function BrandMark(props: { className?: string }) {
  return (
    <div
      className={`relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-lg ${props.className ?? ""}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,white_0%,transparent_34%)] opacity-35" />
      <div className="absolute h-7 w-7 rounded-full border-2 border-current/50" />
      <div className="absolute bottom-2 right-2 h-3 w-3 rounded-full bg-accent" />
      <div className="absolute bottom-2 right-1 h-2 w-4 rotate-45 rounded-full bg-current/75" />
      <GraduationCap className="relative h-4 w-4 -translate-y-0.5" />
    </div>
  );
}

export function BrandLogo(props: { className?: string; markClassName?: string }) {
  return (
    <div className={`flex items-center gap-3 ${props.className ?? ""}`}>
      <BrandMark className={props.markClassName} />
      <span className="leading-tight">
        <span className="block text-xl font-semibold tracking-normal">{APP_NAME}</span>
        <span className="block text-[11px] font-medium text-muted-foreground">{BRAND_TAGLINE}</span>
      </span>
    </div>
  );
}
