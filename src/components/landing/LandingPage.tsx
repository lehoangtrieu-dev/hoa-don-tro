import { useEffect, useRef, useState } from "react";
import { Avatar, Button } from "@heroui/react";
import {
  ArrowRight,
  ArrowShapeTurnUpRight,
  Camera,
  Check,
  CloudCheck,
  Droplet,
  HeartFill,
  LogoGithub,
  Moon,
  Receipt,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
} from "@gravity-ui/icons";
import type { User } from "firebase/auth";
import GoogleLogo from "/src/assets/google.svg";
import { Logo } from "../Logo";
import { ScanDemo } from "./ScanDemo";
import { BillCalculator } from "./BillCalculator";
import { isPopupDismissed, signInWithGoogle } from "../../services/firebase";
import { setThemePreference } from "../../utils/theme";

interface Props {
  user: User | null;
  onSignedIn: (user: User) => void;
  onContinueAsGuest: () => void;
  onContinue: () => void;
}

const FEATURES = [
  {
    icon: Sparkles,
    iconClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    title: "Quét công tơ bằng Gemini AI",
    description:
      "Chụp ảnh đồng hồ cơ hay điện tử, AI tự đọc đúng số và bỏ phần số lẻ màu đỏ.",
  },
  {
    icon: Smartphone,
    iconClass: "bg-accent-soft text-accent",
    title: "Tối ưu một tay trên di động",
    description:
      "Chuyển nhanh qua hàng chục phòng theo thứ tự đi ghi mà không cần cuộn dài.",
  },
  {
    icon: Sliders,
    iconClass: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
    title: "Đơn giá theo nhà & từng phòng",
    description:
      "Đặt giá điện nước chung cho cả dãy và chỉnh riêng tiền phòng, phụ phí.",
  },
  {
    icon: Droplet,
    iconClass: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
    title: "Tính nước theo m³ hoặc người",
    description:
      "Chuyển nhanh giữa tính theo số khối đồng hồ hoặc cố định theo số người ở.",
  },
  {
    icon: ArrowShapeTurnUpRight,
    iconClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    title: "Gửi Zalo, Messenger & Excel",
    description:
      "Xuất ảnh hóa đơn sắc nét gửi cho khách thuê, hoặc tải bảng Excel tổng hợp.",
  },
  {
    icon: CloudCheck,
    iconClass: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    title: "Đồng bộ & dùng khi mất mạng",
    description:
      "Lưu ngay trên máy cả khi mất sóng; đăng nhập Google để đồng bộ nhiều máy.",
  },
] as const;

const STEPS = [
  {
    number: "01",
    icon: Camera,
    title: "Chụp ảnh công tơ",
    description: "Ảnh tự nén gọn ngay trên máy và Gemini nhận diện chỉ số điện nước.",
  },
  {
    number: "02",
    icon: Receipt,
    title: "Kiểm tra & tự tính",
    description: "Tự động trừ số tháng trước, nhân đơn giá và cộng tiền phòng, tiền rác.",
  },
  {
    number: "03",
    icon: ArrowShapeTurnUpRight,
    title: "Gửi hóa đơn 1 chạm",
    description: "Chia sẻ ảnh hóa đơn rõ nét qua Zalo, Messenger hoặc xuất bảng Excel.",
  },
] as const;

const FAQS = [
  {
    q: "HóaĐơnTrọ có miễn phí không?",
    a: "Hoàn toàn miễn phí, không quảng cáo và không giới hạn số lượng nhà trọ, số phòng hay số hóa đơn mỗi tháng.",
  },
  {
    q: "Dữ liệu phòng trọ của tôi được lưu ở đâu?",
    a: "Khi dùng không cần tài khoản, mọi dữ liệu được lưu ngay trên máy của bạn. Khi đăng nhập Google, dữ liệu được sao lưu riêng tư trên đám mây để dùng chung trên điện thoại và máy tính.",
  },
  {
    q: "Tôi có cần thiết lập AI mới dùng được ứng dụng không?",
    a: "Không bắt buộc. Bạn vẫn có thể nhập số điện nước bằng tay, tính tiền và xuất hóa đơn đầy đủ. Nếu muốn chụp ảnh để AI tự đọc số, bạn chỉ cần nhập khóa Gemini miễn phí trong mục Cài đặt.",
  },
  {
    q: "Dùng thử không cần tài khoản có bị mất dữ liệu không?",
    a: "Dữ liệu vẫn được giữ lại mỗi khi bạn mở lại trên cùng trình duyệt đó. Tuy nhiên nếu xóa dữ liệu trình duyệt hoặc đổi máy, dữ liệu trên máy cũ sẽ không tự chuyển sang. Bạn có thể đăng nhập Google bất cứ lúc nào trong Cài đặt để sao lưu.",
  },
  {
    q: "Ứng dụng có dùng được khi ở khu công tơ không có mạng không?",
    a: "Có. Ghi số, tính tiền và xem hóa đơn hoạt động mượt mà ngay cả khi không có mạng. Dữ liệu sẽ tự động đồng bộ lên đám mây ngay khi thiết bị có mạng trở lại.",
  },
] as const;

const getIsDark = () => document.documentElement.classList.contains("dark");

export const LandingPage = ({
  user,
  onSignedIn,
  onContinueAsGuest,
  onContinue,
}: Props) => {
  const [isDark, setIsDark] = useState(getIsDark);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const heroRef = useRef<HTMLElement>(null);
  const faqRef = useRef<HTMLElement>(null);

  // Keep header toggle icon in sync if system theme changes.
  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(getIsDark()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  // Fallback for browsers that do not yet support exclusive <details name="...">.
  useEffect(() => {
    if (Object.hasOwn(HTMLDetailsElement.prototype, "name")) return;
    const container = faqRef.current;
    if (!container) return;

    const handleToggle = (event: Event) => {
      const target = event.target;
      if (
        !(target instanceof HTMLDetailsElement) ||
        !target.open ||
        !target.hasAttribute("name")
      ) {
        return;
      }
      const groupName = target.getAttribute("name");
      if (!groupName) return;
      container
        .querySelectorAll<HTMLDetailsElement>(
          `details[name="${CSS.escape(groupName)}"]`,
        )
        .forEach((other) => {
          if (other !== target) other.open = false;
        });
    };

    container.addEventListener("toggle", handleToggle, { capture: true });
    return () =>
      container.removeEventListener("toggle", handleToggle, { capture: true });
  }, []);

  // Subtle pointer-follow glow in the hero (desktop pointer + non-reduced motion).
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (frame) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = hero.getBoundingClientRect();
        const x = ((clientX - rect.left) / rect.width) * 100;
        const y = ((clientY - rect.top) / rect.height) * 100;
        hero.style.setProperty("--mx", `${x.toFixed(1)}%`);
        hero.style.setProperty("--my", `${y.toFixed(1)}%`);
      });
    };

    hero.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      hero.removeEventListener("pointermove", handlePointerMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setThemePreference(nextDark ? "dark" : "light");
    setIsDark(nextDark);
  };

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGoogle();
      onSignedIn(signedInUser);
    } catch (err) {
      if (!isPopupDismissed(err)) {
        console.error("Google sign-in failed:", err);
        setAuthError(
          "Không thể đăng nhập bằng Google. Vui lòng thử lại hoặc dùng thử không cần tài khoản.",
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const renderPrimaryActions = (align: "start" | "center") => {
    const alignClass =
      align === "center"
        ? "items-center text-center"
        : "items-center lg:items-start text-center lg:text-left";

    if (user) {
      const displayName = user.displayName || user.email || "tài khoản của bạn";
      return (
        <div className={`flex flex-col gap-2.5 ${alignClass}`}>
          <Button
            size="lg"
            variant="primary"
            className="w-full max-w-xs sm:w-auto px-6 font-semibold"
            onPress={onContinue}
          >
            <Avatar size="sm" className="size-6">
              <Avatar.Image alt={displayName} src={user.photoURL || ""} />
              <Avatar.Fallback>{displayName[0]?.toUpperCase() || "U"}</Avatar.Fallback>
            </Avatar>
            <span className="truncate max-w-56">Tiếp tục với {displayName}</span>
            <ArrowRight className="size-4 shrink-0" />
          </Button>
          <p className="text-xs text-muted">
            Bạn đã đăng nhập · Dữ liệu đang được đồng bộ đám mây.
          </p>
        </div>
      );
    }

    return (
      <div className={`flex flex-col gap-2.5 ${alignClass}`}>
        <div className="inline-flex flex-col gap-2.5 w-full max-w-xs sm:w-fit">
          <Button
            size="lg"
            variant="primary"
            isDisabled={isSigningIn}
            className="w-full px-7 font-semibold whitespace-nowrap"
            onPress={handleGoogleSignIn}
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white shadow-xs">
              <img src={GoogleLogo} alt="" className="size-4" />
            </span>
            <span>
              {isSigningIn ? "Đang mở đăng nhập…" : "Đăng nhập bằng Google"}
            </span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="cta-guest-btn w-full px-5 font-medium whitespace-nowrap"
            onPress={onContinueAsGuest}
          >
            <span>Dùng thử không cần tài khoản</span>
            <ArrowRight className="cta-guest-arrow size-4 shrink-0" />
          </Button>
        </div>

        {authError && (
          <p role="alert" className="text-xs font-medium text-danger max-w-md">
            {authError}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="landing min-h-dvh bg-background text-foreground selection:bg-accent/20">
      {/* Sticky header */}
      <header className="landing-header sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 rounded-xl py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            <Logo className="size-8 shrink-0" />
            <span className="text-lg font-extrabold tracking-tight">
              HóaĐơnTrọ
            </span>
          </a>

          <nav
            aria-label="Điều hướng trang giới thiệu"
            className="hidden md:flex items-center gap-1 text-sm font-medium text-muted"
          >
            <a
              href="#tinh-thu"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-default/70 hover:text-foreground"
            >
              Tính thử
            </a>
            <a
              href="#tinh-nang"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-default/70 hover:text-foreground"
            >
              Tính năng
            </a>
            <a
              href="#hoi-dap"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-default/70 hover:text-foreground"
            >
              Hỏi đáp
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              variant="tertiary"
              size="sm"
              isIconOnly
              aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
              onPress={toggleTheme}
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero section */}
        <section
          ref={heroRef}
          className="hero-stage relative overflow-x-clip border-b border-border/50"
        >
          {/* Ambient blobs + architectural grid */}
          <div className="hero-backdrop" aria-hidden="true">
            <div className="hero-grid" />
            <div className="hero-spotlight" />
            <div className="hero-blob hero-blob--blue" />
            <div className="hero-blob hero-blob--amber" />
            <div className="hero-blob hero-blob--cyan" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:px-8 lg:py-24">
            {/* Hero copy + CTAs */}
            <div className="min-w-0 flex flex-col items-center text-center lg:items-start lg:text-left">
              <h1
                id="landing-heading"
                tabIndex={-1}
                className="text-4xl font-black tracking-tight leading-[1.12] outline-none sm:text-5xl lg:text-[3.4rem]"
              >
                Ghi điện nước.
                <br />
                Tính tiền trọ.
                <br />
                Gửi hóa đơn.{" "}
                <span className="hero-gradient-text whitespace-nowrap">
                  Trong 1 phút.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Chụp ảnh công tơ để{" "}
                <strong className="font-semibold text-foreground">
                  Gemini AI
                </strong>{" "}
                tự nhận diện chỉ số, tự động tính tiền phòng cho hàng chục phòng
                và gửi hóa đơn sắc nét qua Zalo, Messenger chỉ với một chạm.
              </p>

              <div className="mt-8 w-full">{renderPrimaryActions("start")}</div>

              <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-muted lg:justify-start">
                <li className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-success" />
                  Miễn phí 100%
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-success" />
                  Gửi ảnh Zalo 1 chạm
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-success" />
                  Dùng được khi mất mạng
                </li>
              </ul>
            </div>

            {/* Interactive AI Meter Scan Demo */}
            <div id="quet-ai" className="min-w-0 scroll-mt-24 w-full max-w-md mx-auto lg:max-w-none">
              <ScanDemo />
            </div>
          </div>
        </section>

        {/* Interactive Bill Calculator Section */}
        <section
          id="tinh-thu"
          aria-labelledby="calculator-heading"
          className="reveal scroll-mt-20 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
        >
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="calculator-heading"
              className="text-3xl font-black tracking-tight sm:text-4xl"
            >
              Thử tính hóa đơn
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              Kéo thanh trượt để xem tiền điện, tiền nước và tổng hóa đơn tự
              động cập nhật, hỗ trợ linh hoạt tính nước theo khối hoặc theo số
              người ở.
            </p>
          </div>

          <div className="mt-10">
            <BillCalculator />
          </div>
        </section>

        {/* Features + 3-step workflow section */}
        <section
          id="tinh-nang"
          aria-labelledby="features-heading"
          className="border-y border-border/50 bg-surface/40"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="reveal mx-auto max-w-4xl text-center">
              <h2
                id="features-heading"
                className="text-3xl font-black tracking-tight sm:text-4xl"
              >
                Mọi thứ chủ trọ cần mỗi kỳ thu tiền
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base lg:whitespace-nowrap">
                Thiết kế từ thực tế đi ghi đồng hồ hằng tháng: ít thao tác, khó
                nhầm số, và dễ gửi cho khách thuê.
              </p>
            </div>

            {/* Compact 3-step strip */}
            <ol className="reveal mt-10 grid gap-4 rounded-3xl border border-border bg-surface p-5 shadow-xs md:grid-cols-3 md:gap-6 md:p-6">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <li
                    key={step.number}
                    className={`relative flex items-start gap-3.5 ${
                      idx < STEPS.length - 1
                        ? "pb-4 border-b border-border/60 md:pb-0 md:border-b-0 md:border-r md:pr-6"
                        : ""
                    }`}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[0.7rem] font-bold tracking-wider text-accent">
                        BƯỚC {step.number}
                      </span>
                      <h3 className="mt-0.5 text-base font-bold leading-snug">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                        {step.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* 6-card features grid */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.title}
                    className="feature-card reveal group flex flex-col rounded-3xl border border-border bg-surface p-6 transition-colors"
                  >
                    <span
                      className={`grid size-11 place-items-center rounded-2xl ${feat.iconClass}`}
                    >
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mt-4 text-base font-bold leading-snug text-balance">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted text-pretty">
                      {feat.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section
          ref={faqRef}
          id="hoi-dap"
          aria-labelledby="faq-heading"
          className="reveal scroll-mt-20 mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
        >
          <div className="text-center">
            <h2
              id="faq-heading"
              className="text-3xl font-black tracking-tight sm:text-4xl"
            >
              Câu hỏi thường gặp
            </h2>
            <p className="mt-3 text-sm text-muted sm:text-base">
              Giải đáp nhanh trước khi bạn bắt đầu quản lý dãy trọ.
            </p>
          </div>

          <div className="faq-list mt-10 flex flex-col gap-3">
            {FAQS.map((item, idx) => (
              <details
                key={item.q}
                name="faq"
                open={idx === 0}
                className="faq-item rounded-2xl border border-border bg-surface"
              >
                <summary className="faq-summary px-5 py-4 text-sm font-semibold sm:text-base">
                  <span>{item.q}</span>
                </summary>
                <div className="faq-body px-5 pb-4 text-sm leading-relaxed text-muted">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* Closing CTA band */}
        <section className="reveal mx-auto max-w-5xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
          <div className="glow-card">
            <div className="glow-card-inner relative overflow-hidden px-6 py-10 text-center sm:px-10 sm:py-14">
              <div className="closing-glow" aria-hidden="true" />
              <div className="relative mx-auto max-w-xl">
                <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                  Sẵn sàng rút gọn kỳ tính tiền trọ tháng này?
                </h2>
                <p className="mt-3 text-sm text-muted sm:text-base">
                  Bắt đầu ngay trong vài giây. Không cần cài đặt ứng dụng, dùng
                  trực tiếp trên trình duyệt điện thoại và máy tính.
                </p>
                <div className="mt-7">{renderPrimaryActions("center")}</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 bg-surface/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 text-foreground">
            <Logo className="size-6" />
            <span className="font-bold">HóaĐơnTrọ</span>
          </div>

          <p className="flex items-center gap-1.5 text-xs sm:text-sm">
            <span>Làm với</span>
            <HeartFill className="size-3.5 text-danger" aria-label="trái tim" />
            <span>cho các chủ trọ</span>
          </p>

          <div className="flex items-center gap-4 text-xs sm:text-sm">
            <a
              href="https://github.com/lehoangtrieu-dev/hoa-don-tro"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <LogoGithub className="size-4" />
              <span>GitHub</span>
            </a>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <a
              href="https://github.com/lehoangtrieu-dev/hoa-don-tro/blob/main/LICENSE.md"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-foreground"
            >
              MIT License
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
