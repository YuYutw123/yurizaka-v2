// commit-msg hook：檢查提交訊息格式 `<type>: <說明>`（見 AGENTS.md §9）
import { readFileSync } from "node:fs";

const TYPES = ["feat", "fix", "refactor", "style", "docs", "chore", "test", "ci", "perf", "build", "revert"];
const PATTERN = new RegExp(`^(${TYPES.join("|")})(\\([\\w\\-./]+\\))?!?: \\S.*`);
// git 自動產生或之後會被 squash 的訊息不檢查
const SKIP = /^(Merge |Revert "|fixup! |squash! |amend! )/;

const file = process.argv[2];
const subject =
    readFileSync(file, "utf8")
        .split("\n")
        .find((line) => line.trim() && !line.startsWith("#")) ?? "";

if (SKIP.test(subject) || PATTERN.test(subject)) process.exit(0);

console.error(`
✖ commit 訊息格式不符：「${subject}」

  格式：<type>: <說明>     例：feat: 新增圖片管理頁
        <type>(scope): <說明>  例：fix(worklist): 修正分頁重設
  type：${TYPES.join(", ")}
`);
process.exit(1);
