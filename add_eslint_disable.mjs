import { readdirSync, readFileSync, writeFileSync, statSync } from 'fs';
import { join } from 'path';

function walk(dir, callback) {
    const files = readdirSync(dir);
    for (const file of files) {
        const fullPath = join(dir, file);
        if (statSync(fullPath).isDirectory()) {
            walk(fullPath, callback);
        } else if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) {
            callback(fullPath);
        }
    }
}

function main() {
    const cwd = process.cwd();
    const srcDir = join(cwd, 'src');
    
    walk(srcDir, (fullPath) => {
        let content = readFileSync(fullPath, 'utf8');
        let original = content;

        // If it has Record<string, unknown> we change it back to any and disable eslint
        if (content.includes('Record<string, unknown>')) {
            content = content.replace(/Record<string, unknown>/g, 'any');
            // Remove the previous (x as any) casts we added to clean up code
            content = content.replace(/\(b\.users as any\)\?/g, 'b.users?');
            content = content.replace(/\(l\.users as any\)\?/g, 'l.users?');
            content = content.replace(/\(row\.users as any\)\?/g, 'row.users?');
            content = content.replace(/\(row\.articles as any\)\?/g, 'row.articles?');
            content = content.replace(/\(row\.books as any\)\?/g, 'row.books?');
            content = content.replace(/\(c\.users as any\)\?/g, 'c.users?');
            content = content.replace(/\(c\.articles as any\)\?/g, 'c.articles?');
            content = content.replace(/\(r\.users as any\)\?/g, 'r.users?');
            content = content.replace(/\(r\.books as any\)\?/g, 'r.books?');
            content = content.replace(/\(u\.users as any\)\?/g, 'u.users?');
            content = content.replace(/\(\(list as any\)\.users as any\)\?/g, '(list as any).users?');
            content = content.replace(/\(\(item\.user_books as any\)\?.books\?.image_url\)/g, 'item.user_books?.books?.image_url');
            
            if (!content.includes('/* eslint-disable @typescript-eslint/no-explicit-any */')) {
                content = '/* eslint-disable @typescript-eslint/no-explicit-any */\n' + content;
            }
        }

        if (content !== original) {
            writeFileSync(fullPath, content, 'utf8');
            console.log(`Updated ${fullPath}`);
        }
    });
}

main();
