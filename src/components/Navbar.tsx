"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import RouteProgressBar from "@/components/utils/RouteProgressBar";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faBars,
    faTimes,
    faHome,
    faImages,
    faUser,
    IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import { site, nav as navStr, auth } from "@/lib/strings";

interface NavItem {
    label: string;
    href: string | string[];
    icon: IconDefinition;
}

const navItemsTheme: NavItem[] = [
    { label: navStr.items.home, href: "/", icon: faHome },
    { label: navStr.items.worklist, href: ["/worklist", "/book"], icon: faUser },
    { label: navStr.items.explore, href: "/explore", icon: faImages },
];

const title = site.name;

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const [, startTransition] = useTransition();
    const [menuOpen, setMenuOpen] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const navItems = navItemsTheme;
    const [isScrolled, setIsScrolled] = useState(false);
    const [isSpinning, setIsSpinning] = useState(false);
    const [user, setUser] = useState<{ id: string; role: string; username?: string; avatarUrl?: string | null } | null>(null);
    const profileHref = user?.role === "viewer" ? "/settings" : "/dashboard";

    const headerClasses = "bg-pink-300 text-white shadow-md";

    const isActive = (href: string | string[]) => {
        if (Array.isArray(href)) {
            return href.some(path => path === "/" ? pathname === "/" : pathname.startsWith(path));
        }
        return href === "/" ? pathname === "/" : pathname.startsWith(href);
    };

    const getLinkHref = (href: string | string[]): string => {
        return Array.isArray(href) ? href[0] : href;
    };

    const getItemKey = (href: string | string[]): string => {
        return Array.isArray(href) ? href.join("-") : href;
    };

    useEffect(() => {
        const handleScroll = () => {
            requestAnimationFrame(() => {
                setIsScrolled(window.scrollY > 0);
            });
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        let mounted = true;
        fetch("/api/auth/me")
            .then((res) => (res.ok ? res.json() : null))
            .then((payload) => {
                if (!mounted) return;
                setUser(payload?.user ?? null);
            })
            .catch(() => {
                if (!mounted) return;
                setUser(null);
            });

        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (!dropdownOpen) return;
        const handleOutsideClick = () => {
            setDropdownOpen(false);
        };
        window.addEventListener("click", handleOutsideClick);
        return () => window.removeEventListener("click", handleOutsideClick);
    }, [dropdownOpen]);

    const handleUserClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setDropdownOpen((prev) => !prev);
    };

    const handleLogout = () => {
        startTransition(async () => {
            try {
                await fetch("/api/auth/logout", { method: "POST" });
                setUser(null);
                window.location.href = "/login";
            } catch (err) {
                console.error("Logout failed", err);
            }
        });
    };

    return (
        <header
            className={`sticky top-0 left-0 right-0 z-50 relative ${headerClasses} lg:px-24 px-4 h-full font-bold transition-all duration-300 
            ${isScrolled ? "bg-pink-300/90" : ""}`}
        >
            <nav className="container mx-auto flex justify-between items-center py-2 px-2">
                {/* Logo (現在會靠最左邊，因為 nav 開了 justify-between) */}
                <h1 className="flex items-center text-xl md:text-lg font-bold transition-all duration-300 drop-shadow">
                    <img
                        src="/logo.png"
                        className="h-[60px] md:h-[50px] mr-2 transition-transform duration-500 ease-in-out hover:rotate-[360deg]"
                        style={isSpinning ? { animation: "spin 0.5s ease-in-out 1" } : undefined}
                        alt=""
                        onClick={() => {
                            if (!isSpinning) {
                                setIsSpinning(true);
                                setTimeout(() => setIsSpinning(false), 500);
                            }
                        }}
                    />
                    <Link href="/">{title}</Link>
                </h1>

                {/* 右側區塊：選單 + 登入按鈕全部包在這裡，自動靠右 */}
                <div className="flex items-center gap-6">
                    {/* PC 版選單 (移到這裡，並跟登入按鈕保持 gap-6 社交距離) */}
                    <ul className="hidden md:flex text-sm md:text-md space-x-2">
                        {navItems.map((item) => (
                            <li key={getItemKey(item.href)}>
                                <Link
                                    href={getLinkHref(item.href)}
                                    className={`group flex items-center px-4 py-1 text-lg font-bold rounded-full transition-all duration-300 hover:shadow-md ${isActive(item.href)
                                        ? "bg-white text-pink-500 shadow-md"
                                        : "hover:bg-white hover:text-pink-500"
                                        }
                                        ${isScrolled ? "drop-shadow-glow" : ""}
                                    `}
                                >
                                    <span>{item.label}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    {/* PC 版登入按鈕/頭像下拉選單 */}
                    <div className="loginBtn hidden md:block relative">
                        {user ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleUserClick}
                                    className="group relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-pink-400 text-white text-xs font-bold uppercase shadow-md ring-2 ring-white transition hover:ring-pink-300 hover:shadow-lg cursor-pointer border-0 shrink-0 overflow-hidden"
                                    aria-label={navStr.profileMenuLabel}
                                    title={user.username || navStr.defaultUsername}
                                >
                                    {user.avatarUrl ? (
                                        <img src={user.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                                    ) : (
                                        (user.username || navStr.defaultUsername).slice(0, 2)
                                    )}
                                </button>

                                {dropdownOpen && (
                                    <div className="absolute right-0 mt-2 w-40 rounded-2xl border border-pink-100 bg-white p-2 shadow-lg z-50 text-gray-800">
                                        <Link
                                            href={profileHref}
                                            className="block w-full rounded-xl px-4 py-2 text-left text-sm font-semibold text-pink-900 hover:bg-pink-50 hover:text-pink-600 transition"
                                            onClick={() => setDropdownOpen(false)}
                                        >
                                            {navStr.profileMenu}
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="block w-full rounded-xl px-4 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer border-0 bg-transparent"
                                        >
                                            {auth.logout}
                                        </button>
                                    </div>
                                )}
                            </>
                        ) : (
                            <Link
                                href="/login"
                                className={`flex w-full items-center justify-center gap-2 px-4 py-1 text-center rounded-full transition-all hover:bg-pink-400 duration-200 bg-gradient-to-r shadow-sm from-pink-400 to-pink-500 hover:scale-105 hover:shadow-md text-white`}
                            >
                                {auth.login}
                            </Link>
                        )}
                    </div>

                    {/* 手機版漢堡選單 (只在手機版顯示) */}
                    <div
                        className="md:hidden text-2xl text-white cursor-pointer"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        aria-label={navStr.toggleMenuLabel}
                    >
                        <FontAwesomeIcon icon={menuOpen ? faTimes : faBars} />
                    </div>
                </div>
            </nav>

            {/* Sidebar (mobile) */}
            <div
                className={`md:hidden fixed top-0 right-0 h-[100dvh] w-64 transform transition-transform duration-300 ease-in-out z-40 ${menuOpen ? "translate-x-0" : "translate-x-full"
                    } bg-gradient-to-b from-pink-50 via-white to-pink-100 text-pink-950 flex flex-col`}
            >
                {/* Sidebar header */}
                <div
                    className="flex justify-between h-[76px] items-center p-4 mb-4 bg-pink-300"
                >
                    <h2 className="text-lg font-semibold text-white">{navStr.menuTitle}</h2>
                    <button
                        className="text-2xl text-white"
                        onClick={() => setMenuOpen(false)}
                    >
                        <FontAwesomeIcon icon={faTimes} />
                    </button>
                </div>

                {/* Sidebar nav list */}
                <ul className="flex-1 overflow-y-auto p-4 space-y-4 text-lg mb-2">
                    {navItems.map((item) => (
                        <li key={getItemKey(item.href)}>
                            <Link
                                href={getLinkHref(item.href)}
                                className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors duration-300 ${isActive(item.href)
                                    ? "bg-pink-200 text-pink-700"
                                    : "text-pink-900 font-semibold hover:bg-pink-100 hover:text-pink-700"
                                    }`}
                                onClick={() => setMenuOpen(false)}
                            >
                                <FontAwesomeIcon icon={item.icon} />
                                {item.label}
                            </Link>
                        </li>
                    ))}
                </ul>
                <div className="loginBtn w-full px-4 mx-auto mb-16 pb-4 flex flex-col gap-3">
                    {user ? (
                        <>
                            {/* 行動端使用者頭貼資訊區 */}
                            <div className="flex items-center gap-3 px-4 py-2.5 mb-1 bg-pink-50/70 rounded-2xl border border-pink-100/60">
                                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-pink-200 to-pink-400 flex items-center justify-center text-xs font-bold text-white shrink-0 uppercase shadow ring-2 ring-white overflow-hidden">
                                    {user.avatarUrl ? (
                                        <img src={user.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                                    ) : (
                                        (user.username || navStr.defaultUsername).slice(0, 2)
                                    )}
                                </div>
                                <span className="text-sm font-bold text-pink-950 truncate">
                                    {user.username || navStr.defaultUsername}
                                </span>
                            </div>
                            <Link
                                href={profileHref}
                                className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-pink-200 text-pink-900 font-bold text-md"
                                onClick={() => setMenuOpen(false)}
                            >
                                <FontAwesomeIcon icon={faUser} />
                                {navStr.profileMenu}
                            </Link>
                            <button
                                type="button"
                                onClick={() => {
                                    setMenuOpen(false);
                                    handleLogout();
                                }}
                                className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-rose-100 text-rose-700 font-bold text-sm cursor-pointer border-0"
                            >
                                {auth.logout}
                            </button>
                        </>
                    ) : (
                        <Link
                            href="/login"
                            className={`flex w-full h-10 items-center justify-center gap-2 px-4 py-1 text-center rounded-full transition-all hover:bg-pink-400 duration-200 bg-gradient-to-r shadow-sm from-pink-400 to-pink-500 hover:scale-105 hover:shadow-md text-white`}
                            onClick={() => setMenuOpen(false)}
                        >
                            {auth.login}
                        </Link>
                    )}
                </div>
            </div>

            {/* Overlay */}
            {menuOpen && (
                <div
                    className="fixed inset-0 w-[100vw] h-[100vh] bg-black/40 z-30"
                    onClick={() => setMenuOpen(false)}
                />
            )}

            <RouteProgressBar />
        </header>
    );
}