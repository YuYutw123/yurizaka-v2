import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import remarkAdmonition from "@/lib/remarkAdmonition";
import rehypeHighlight from "rehype-highlight";
import remarkBreaks from "remark-breaks";
import remarkSpoiler from "@/lib/remarkSpoiler";
import remarkDropdown from "@/lib/remarkDropdown"; // Adjust path as needed
// import remarkEmoji from "remark-emoji";
// import remarkGemoji from "remark-gemoji";
// import CodeBlock from "./CodeBlock";
import PreBlock from "./PreBlock";
import { DropdownBlock } from "./DropdownBlock";
import { generateId } from "@/lib/generateId";
import sanitizeHtml from "sanitize-html";

interface MarkdownRendererProps {
    content: string;
}

type CustomComponents = Components & {
    spoiler?: React.ComponentType<{ children?: React.ReactNode }>;
};

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
    const isHtml = /^\s*</.test(content);

    if (isHtml) {
        const sanitizedHtml = sanitizeHtml(content, {
            allowedTags: sanitizeHtml.defaults.allowedTags.concat([ 'img', 'iframe' ]),
            allowedAttributes: {
                ...sanitizeHtml.defaults.allowedAttributes,
                'img': ['src', 'alt', 'width', 'height'],
                'iframe': ['src', 'allow', 'allowfullscreen', 'frameborder', 'scrolling']
            },
            allowedIframeHostnames: ['www.youtube.com', 'player.vimeo.com']
        });

        return (
            <div
                className="markdown raw-html"
                dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
            />
        );
    }

    // Preprocess markdown content to clean up spaces inside bold markers
    const cleanContent = content
        .replace(/\*\*(\s*)([^\*]+?)(\s*)\*\*/g, "**$2**")
        .replace(/__(\s*)([^_]+?)(\s*)__/g, "__$2__");

    return (
        <div className="markdown relative">
            <ReactMarkdown
                remarkPlugins={[
                    remarkGfm,
                    remarkDirective,
                    remarkAdmonition,
                    remarkBreaks,
                    remarkSpoiler,
                    remarkDropdown,
                    // remarkEmoji,
                    // remarkGemoji
                ]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                    a: ({ children, ...props }) => (
                        <a
                            {...props}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                        >
                            {children}
                        </a>
                    ),
                    // code: CodeBlock,
                    pre: PreBlock,
                    details: DropdownBlock,
                    h1: ({ children, node }) => {
                        const text = String(children);
                        const lineNumber = node?.position?.start.line ?? 0;
                        const id = generateId(text, lineNumber);
                        return <h1 id={id}>{children}</h1>;
                    },
                    h2: ({ children, node }) => {
                        const text = String(children);
                        const lineNumber = node?.position?.start.line ?? 0;
                        const id = generateId(text, lineNumber);
                        return <h2 id={id}>{children}</h2>;
                    },
                    h3: ({ children, node }) => {
                        const text = String(children);
                        const lineNumber = node?.position?.start.line ?? 0;
                        const id = generateId(text, lineNumber);
                        return <h3 id={id}>{children}</h3>;
                    },
                    spoiler: ({ children }) => <span className="spoiler">{children}</span>,
                } as CustomComponents}
            >
                {cleanContent}
            </ReactMarkdown>
        </div>
    );
}