import logoUrl from "@/assets/QIPStudy_Website_Logos_CORRECT/qipstudy_logo_transparent_800px.png";

export const APP_NAME = "QIP Study";
export const AI_NAME = "QIP Study AI";
export const BRAND_TAGLINE = "From First Grade to Graduation";
export const QIP_EXPERT_URL = "https://qipexpert.com";

export function BrandMark(props: { className?: string }) {
  return (
    <img
      src={logoUrl}
      alt={`${APP_NAME} logo`}
      className={`h-10 w-10 rounded-xl object-contain ${props.className ?? ""}`}
    />
  );
}

export function BrandLogo(props: { className?: string; markClassName?: string }) {
  return (
    <div className={`flex items-center ${props.className ?? ""}`}>
      <img
        src={logoUrl}
        alt={`${APP_NAME} - ${BRAND_TAGLINE}`}
        className={`h-14 w-auto max-w-[190px] object-contain ${props.markClassName ?? ""}`}
      />
    </div>
  );
}
