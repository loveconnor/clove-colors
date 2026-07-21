import type { SVGProps } from "react";

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{children}</svg>;
}

export const SparkIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="m12 2 1.35 5.1L18 8.5l-4.65 1.4L12 15l-1.35-5.1L6 8.5l4.65-1.4L12 2Z"/><path d="m19 15 .65 2.35L22 18l-2.35.65L19 21l-.65-2.35L16 18l2.35-.65L19 15Z"/></Icon>;
export const LockIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></Icon>;
export const UnlockIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/></Icon>;
export const ArrowLeftIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="m15 18-6-6 6-6"/></Icon>;
export const ArrowRightIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="m9 18 6-6-6-6"/></Icon>;
export const CopyIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><rect x="8" y="8" width="14" height="14" rx="2"/><path d="M16 8V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4"/></Icon>;
export const PlusIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="M12 5v14M5 12h14"/></Icon>;
export const MinusIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="M5 12h14"/></Icon>;
export const CheckIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="m5 12 4 4L19 6"/></Icon>;
export const AlertIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v4M12 17h.01"/></Icon>;
export const DownloadIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14"/></Icon>;
export const SunIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/></Icon>;
export const MoonIcon = (props: SVGProps<SVGSVGElement>) => <Icon {...props}><path d="M20.5 14.5A8 8 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></Icon>;
