"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import DosenSidebar from "@/components/sidebar";
import Navbar from "./Navbar";

import {
  Diamond,
  Star,
  Shield,
  BookOpen,
  Hexagon,
  Trophy,
  Award,
  Zap
} from "lucide-react";
import { ArrowLeft } from "lucide-react";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const isGameMode =
    pathname.startsWith("/arena/play") ||
    pathname.startsWith("/mahasiswa/arena/play") ||
    pathname.startsWith("/mahasiswa/play") ||
    pathname.startsWith("/play") ||
    pathname.startsWith("/game");

  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password");

  const isAdminPage = pathname.startsWith("/admin");

  const isDosen = pathname.startsWith("/Dosen");
  const isPublicOrSpecial =
    pathname.startsWith("/update-password") ||
    pathname.startsWith("/auth");
  const isMahasiswa = !isDosen && !isAdminPage && !isAuthPage;

  const isModulOrKuisPage =
    pathname.startsWith("/mahasiswa/modul") ||
    pathname.startsWith("/modul") ||
    pathname.startsWith("/mahasiswa/kuis") ||
    pathname.startsWith("/kuis");
  const lockMahasiswaScroll = isMahasiswa && !isModulOrKuisPage && !isPublicOrSpecial;

  useEffect(() => {
    const touchInput = window.matchMedia("(hover: none) and (pointer: coarse)");
    const expandSidebarForTouch = () => {
      if (touchInput.matches) setIsCollapsed(false);
    };

    expandSidebarForTouch();
    touchInput.addEventListener("change", expandSidebarForTouch);
    return () => touchInput.removeEventListener("change", expandSidebarForTouch);
  }, []);

  useEffect(() => {
    if (!lockMahasiswaScroll) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;

    const syncOverflow = () => {
      document.documentElement.style.overflow = isGameMode ? "hidden" : "";
      document.body.style.overflow = isGameMode ? "hidden" : "";
    };

    syncOverflow();
    window.addEventListener("resize", syncOverflow);
    window.addEventListener("orientationchange", syncOverflow);

    return () => {
      window.removeEventListener("resize", syncOverflow);
      window.removeEventListener("orientationchange", syncOverflow);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [lockMahasiswaScroll, isGameMode]);

  useEffect(() => {
    const handleOpenSidebar = () => {
      setIsCollapsed(false);
      setIsMobileMenuOpen(true);
    };
    window.addEventListener("sq-open-sidebar", handleOpenSidebar);
    return () => window.removeEventListener("sq-open-sidebar", handleOpenSidebar);
  }, []);

  // =========================================
  // AUTH / ADMIN — render minimal layout but hooks already ran
  // =========================================
  if (isAuthPage || isAdminPage) {
    return (
      <div className="min-h-screen bg-background">
        {children}
      </div>
    );
  }

  const desktopSidebarMargin = isDosen
    ? isCollapsed
      ? "md:ml-20"
      : "md:ml-72"
    : isCollapsed
      ? "md:ml-20 [@media(min-width:640px)_and_(max-height:539px)]:!ml-16"
      : "md:ml-72 [@media(min-width:640px)_and_(max-height:539px)]:!ml-48";

  const backdropHiddenClass = isDosen
    ? "md:hidden"
    : "md:hidden [@media(min-width:640px)_and_(max-height:539px)]:hidden";

  const outerLockClasses = !lockMahasiswaScroll
    ? "min-h-screen"
    : isGameMode
      ? "h-dvh overflow-hidden"
      : "min-h-dvh lg:h-dvh lg:overflow-hidden [@media(max-height:520px)]:!h-auto [@media(max-height:520px)]:!min-h-dvh [@media(max-height:520px)]:!overflow-visible";

  const innerLockClasses = !lockMahasiswaScroll
    ? "min-h-screen"
    : isGameMode
      ? "h-dvh min-h-0 overflow-hidden"
      : "min-h-dvh lg:h-dvh lg:min-h-0 lg:overflow-hidden [@media(max-height:520px)]:!h-auto [@media(max-height:520px)]:!min-h-dvh [@media(max-height:520px)]:!overflow-visible";

  const mainLockClasses = !lockMahasiswaScroll
    ? "overflow-x-clip"
    : isGameMode
      ? "min-h-0 overflow-hidden"
      : "min-h-0 overflow-x-clip lg:overflow-hidden [@media(max-height:520px)]:!overflow-visible";

  return (
    <div
      suppressHydrationWarning
      data-sq-game-layout={isGameMode ? "true" : undefined}
      data-sidebar-expanded={!isCollapsed}
      data-mobile-sidebar-open={isMobileMenuOpen}
      className={`flex ${outerLockClasses} ${isMahasiswa ? "bg-[#110b24] text-white" : "bg-background"}`}
    >

      {isDosen ? (
        <DosenSidebar
          isCollapsed={isCollapsed}
          setIsCollapsed={(val) => setIsCollapsed(val)}
          isMobileOpen={isMobileMenuOpen}
          setIsMobileOpen={(val) => setIsMobileMenuOpen(val)}
        />
      ) : (
        <Sidebar
          isCollapsed={isCollapsed}
          setIsCollapsed={(val) => setIsCollapsed(val)}
          isMobileOpen={isMobileMenuOpen}
          setIsMobileOpen={(val) => setIsMobileMenuOpen(val)}
        />
      )}

      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setIsMobileMenuOpen(false)}
          className={`fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm ${backdropHiddenClass}`}
        />
      )}

      <div
        className={`min-w-0 flex-1 flex flex-col transition-all duration-300 ${innerLockClasses} ${desktopSidebarMargin} ${isMahasiswa ? "bg-[#110b24]" : ""
          }`}
      >
        {!isGameMode && (
          <Navbar
            onOpenMobileMenu={() => {
              setIsCollapsed(false);
              setIsMobileMenuOpen(true);
            }}
            showBackButton={
              pathname !== "/dashboard" &&
              pathname !== "/mahasiswa/dashboard" &&
              pathname !== "/Dosen/Dashboard"
            }
          />
        )}

        <main
          className={`min-w-0 flex-1 flex flex-col ${mainLockClasses} ${isGameMode
              ? "p-0 bg-[#110b24]"
              : lockMahasiswaScroll
                ? "p-3 sm:p-4 lg:p-5 [@media(max-height:500px)]:p-2.5"
                : "p-4 sm:p-6 lg:p-8"
            } relative isolate ${isGameMode ? "z-30" : ""}`}
        >
          {isMahasiswa && !isGameMode && (
            <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#140e2b] via-[#100922] to-[#0c071a] overflow-hidden">
              {/* Deep RPG Ambient Cosmic Glows */}
              <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-purple-600/15 blur-3xl pointer-events-none" />
              <div className="absolute right-[-5rem] top-1/4 h-80 w-80 rounded-full bg-[#ffc94a]/10 blur-3xl pointer-events-none" />
              <div className="absolute bottom-[-4rem] left-1/3 h-80 w-80 rounded-full bg-indigo-600/15 blur-3xl pointer-events-none" />
              <div className="absolute right-10 bottom-10 h-72 w-72 rounded-full bg-fuchsia-600/10 blur-3xl pointer-events-none" />

              {/* Floating RPG Sigils & Glowing Gems */}
              <Diamond className="absolute left-[6%] top-[18%] h-6 w-6 rotate-12 text-[#ffc94a]/30 animate-pulse" strokeWidth={2.5} />
              <div className="absolute left-[14%] top-[12%] h-7 w-7 rounded-full border-2 border-dashed border-purple-400/30 animate-spin-slow" />
              <Star className="absolute right-[7%] top-[16%] h-5 w-5 rotate-12 fill-amber-300/40 text-amber-400/70" />
              <Shield className="absolute right-[14%] top-[24%] h-6 w-6 text-purple-400/30 -rotate-12" strokeWidth={1.8} />
              <BookOpen className="absolute left-[3%] top-[48%] h-7 w-7 text-purple-400/25 rotate-6" strokeWidth={1.8} />
              <Hexagon className="absolute left-[12%] top-[54%] h-8 w-8 text-amber-300/30 rotate-45" strokeWidth={2} />
              <Trophy className="absolute right-[4%] top-[52%] h-7 w-7 text-amber-400/40 -rotate-12" strokeWidth={1.8} />
              <Award className="absolute left-[8%] bottom-16 h-8 w-8 text-purple-400/30 rotate-12" strokeWidth={1.8} />
              <Zap className="absolute right-[15%] bottom-20 h-6 w-6 text-amber-400/50 -rotate-12" strokeWidth={2} />
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}