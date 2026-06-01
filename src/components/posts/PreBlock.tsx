"use client";
import { useState, HTMLAttributes } from "react";
import { getTextFromReactNode } from "@/lib/getTextFromReactNode";

export default function PreBlock(props: HTMLAttributes<HTMLPreElement>) {
    const [copied, setCopied] = useState(false);

    const codeString = getTextFromReactNode(props.children).replace(/\n$/, "");

    const handleCopy = async (e?: React.MouseEvent<HTMLButtonElement>) => {
        e?.preventDefault();
        e?.stopPropagation();
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(codeString);
            } else {
                const textarea = document.createElement("textarea");
                textarea.value = codeString;
                textarea.setAttribute("readonly", "");
                textarea.style.position = "absolute";
                textarea.style.left = "-9999px";
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand("copy");
                document.body.removeChild(textarea);
            }

            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="relative group my-4">
            <pre {...props}>{props.children}</pre>
            <button
                type="button"
                onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                }}
                onClick={handleCopy}
                className="absolute top-2 right-2 px-2 py-1 text-xs 
                        bg-gray-200 hover:bg-gray-300 rounded-md
                        opacity-0 group-hover:opacity-100 transition"
                aria-live="polite"
            >
                {copied ? "Copied!" : "Copy"}
            </button>
        </div>
    );
}
