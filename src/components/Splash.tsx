import { Logo } from "./Logo";

/** Shown for a split second while Firebase restores the auth session. */
export const Splash = () => (
  <div
    className="splash min-h-dvh grid place-items-center bg-background"
    role="status"
    aria-label="Đang tải HóaĐơnTrọ"
  >
    <Logo className="splash-logo size-14" />
  </div>
);
