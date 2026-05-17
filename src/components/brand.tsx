import { Sparkles } from "lucide-react";

export const APP_NAME = "Lumora";
export const AI_NAME = "Lumora AI";

export function BrandMark(props: { className?: string }) {
  return (
    <div
      className={`relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-lg ${props.className ?? ""}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,white_0%,transparent_34%)] opacity-35" />
      <div className="absolute h-7 w-7 rounded-full border border-current/35" />
      <div className="absolute h-4 w-4 rounded-full border border-current/55" />
      <Sparkles className="relative h-4 w-4" />
    </div>
  );
}

export function BrandLogo(props: { className?: string; markClassName?: string }) {
  return (
    <div className={`flex items-center gap-3 ${props.className ?? ""}`}>
      <BrandMark className={props.markClassName} />
      <span className="text-xl font-semibold tracking-normal">{APP_NAME}</span>
    </div>
  );
}
