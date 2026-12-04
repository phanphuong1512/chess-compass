# Hướng dẫn làm việc chung (Claude Code + Antigravity)

Tài liệu cho **người**. Luật cho **agent** nằm ở `AGENTS.md` (cả hai tool đều đọc).

## Cấu trúc nguồn sự thật

| File / thư mục | Vai trò | Ai đọc |
|---|---|---|
| `AGENTS.md` | Luật dự án duy nhất: lệnh, cấu trúc, quy ước, workflow | Mọi agent |
| `CLAUDE.md` | `@AGENTS.md` + ghi chú riêng Claude | Claude Code |
| `GEMINI.md` | Trỏ về `AGENTS.md` + ghi chú riêng Antigravity | Antigravity |
| `PRODUCT.md`, `DESIGN.md` | Bối cảnh sản phẩm, design system | Mọi agent (khi làm UI) |
| `openspec/specs/` | Hệ thống **đang** hoạt động thế nào (source of truth) | Mọi agent |
| `openspec/changes/<id>/` | Thay đổi đang làm: proposal, design, tasks, delta spec | Mọi agent — đây là "biên bản bàn giao" |
| `docs/adr/` | Quyết định kiến trúc lâu dài | Người + agent |
| `.agents/skills/` | Skill dùng chung (OpenSpec, impeccable, …) | Antigravity trực tiếp, Claude qua symlink `.claude/skills/` |

## Cài đặt lần đầu (mỗi người)

```bash
npm install
npm install -g @fission-ai/openspec@2.3.0   # để agent gọi được lệnh `openspec`
npm run check                               # typecheck + test + validate spec
```

Windows: bật `git config core.symlinks true` trước khi clone (cho `.claude/skills`).
Antigravity: mở repo xong thì restart để nhận skill trong `.agents/skills/`.

## Quy trình một tính năng

1. `git checkout -b <tên>/<change-id>` từ `main` mới nhất.
2. Bảo agent: **"openspec propose: <mô tả tính năng>"** (Claude: `/openspec-propose ...`).
   Agent tạo `openspec/changes/<change-id>/` gồm proposal, design, tasks, delta spec.
3. Push sớm, mở **draft PR** → người kia thấy và review proposal trước khi code.
4. Bảo agent: **"openspec apply <change-id>"**. Agent làm theo `tasks.md` và tick dần.
   Dừng giữa chừng? Agent ghi chú ở `## Notes` trong `tasks.md` — người/agent kia đọc là làm tiếp được.
5. `npm run check` pass → PR ready → người kia review → merge.
6. Sau merge: **"openspec archive <change-id>"** → delta spec gộp vào `openspec/specs/`.

Sửa bug nhỏ / chỉnh style / refactor không đổi hành vi: không cần change, PR thẳng.

## Tránh conflict

- Đầu mỗi phiên: `npm run spec:list` để xem người kia đang làm gì.
- File "nóng" — báo nhau trước khi sửa: `types/chess.ts`, `schema.sql`,
  `lib/db/index.ts`, `package.json`, `app/study/page.tsx`, `AGENTS.md`.
- Muốn đổi luật chung → sửa `AGENTS.md` qua PR riêng, không sửa trong `CLAUDE.md`/`GEMINI.md`.

## Nâng cấp OpenSpec

```bash
npm install -D @fission-ai/openspec@latest
npx openspec update
```
