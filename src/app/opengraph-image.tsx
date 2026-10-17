import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/strings";

export const alt = site.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** 全站預設分享圖：品牌粉色背景 ＋ Logo ＋ 站名 */
export default async function OpengraphImage() {
    const [logo, font] = await Promise.all([
        readFile(join(process.cwd(), "public/logo.png")),
        readFile(join(process.cwd(), "public/fonts/ChenYuluoyan-2.0-Thin.ttf")),
    ]);
    const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 56,
                    background: "linear-gradient(135deg, #fff6fb 0%, #fce7f3 55%, #fbcfe8 100%)",
                    fontFamily: "Yuluoyan",
                }}
            >
                <img src={logoSrc} width={380} height={380} alt="" />
                <div style={{ display: "flex", flexDirection: "column", color: "#2d1c26" }}>
                    <div style={{ fontSize: 150, lineHeight: 1 }}>{site.name}</div>
                    <div style={{ fontSize: 52, letterSpacing: 18, marginTop: 24, color: "#6b5462" }}>{site.nameRomaji}</div>
                    <div style={{ fontSize: 40, marginTop: 36, color: "#db2777" }}>{site.tagline}</div>
                </div>
            </div>
        ),
        { ...size, fonts: [{ name: "Yuluoyan", data: font, style: "normal", weight: 400 }] },
    );
}
