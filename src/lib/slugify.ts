const NON_ASCII = /[^\x00-\x7F]+/g;
const INVALID = /[^a-z0-9-_]+/g;
const DASH_EDGES = /^-+|-+$/g;
const DUP_DASH = /-{2,}/g;

export function toSlug(input: string): string {
    const asciiOnly = input.normalize("NFKD").replace(NON_ASCII, "");
    const normalized = asciiOnly.toLowerCase().trim();
    const slug = normalized.replace(INVALID, "-").replace(DUP_DASH, "-").replace(DASH_EDGES, "");
    return slug || "post";
}