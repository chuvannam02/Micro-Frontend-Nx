# Micro frontend với Nx + Angular, cách dùng Claude Code và bảo mật frontend

Repo có hai thư mục làm **cùng một ứng dụng** bán hàng (shell, products, cart, orders) theo kiểu micro frontend:

- [`angular-13`](angular-13/README.md): Nx 14, Webpack Module Federation, cần Node 16.
- [`angular-21`](angular-21/README.md): Nx 22, Native Federation, signal, cần Node 22.12 (hoặc 20.19, 24). Có thêm app `learn` để học.

Tài liệu chung: [SO-SANH.md](SO-SANH.md) so sánh hai bản, [BUILD.md](BUILD.md) nói về build và tối ưu, [DOCKER.md](DOCKER.md) nói về đóng gói bằng Docker.

Phần còn lại của file này gồm hai chủ đề: từng khái niệm của **Claude Code** với ví dụ lấy từ chính repo, và **bảo mật ứng dụng web** cho người làm frontend.

## Mục lục

- [Tổng quan](#tổng-quan)
- [Trước khi bắt đầu](#trước-khi-bắt-đầu)
- Từng khái niệm: [CLAUDE.md](#1-claudemd) · [/init](#2-init) · [Rules](#3-rules) · [Auto memory](#4-auto-memory-và-memory) · [Skills](#5-skills) · [Subagents](#6-subagents) · [Hooks](#7-hooks) · [Spec](#8-spec) · [Plan mode](#9-plan-mode) · [Permissions](#10-permissions-và-settingsjson) · [MCP](#11-mcp) · [Plugins](#12-plugins)
- [Khi nào dùng cái nào](#khi-nào-dùng-cái-nào)
- [Quy trình cho một tính năng thật](#quy-trình-cho-một-tính-năng-thật)
- [Mẹo dùng hằng ngày](#mẹo-dùng-hằng-ngày)
- [Bảo mật ứng dụng web cho frontend](#bảo-mật-ứng-dụng-web-cho-frontend)
- [Nguồn về Claude Code](#nguồn-về-claude-code)

## Tổng quan

Hai từ cần biết trước:

- **Context**: mọi thứ Claude đang "nhìn thấy" trong phiên, gồm hội thoại, file đã đọc và kết quả lệnh. Context có giới hạn, càng nhiều thứ thừa thì càng tốn và càng dễ sai.
- **Frontmatter**: phần khai báo nằm giữa hai dòng `---` ở đầu một file Markdown.

| Khái niệm   | Là gì                                         | Nằm ở đâu                         | Ai kích hoạt                       | Dùng khi                                 |
| ----------- | --------------------------------------------- | --------------------------------- | ---------------------------------- | ---------------------------------------- |
| CLAUDE.md   | Hướng dẫn cho Claude về dự án                 | `CLAUDE.md`                       | Tự động nạp                        | Điều phải nhớ trong mọi phiên            |
| `/init`     | Lệnh tạo `CLAUDE.md` đầu tiên                 | Có sẵn                            | Bạn                                | Dự án chưa có `CLAUDE.md`                |
| Rules       | Hướng dẫn chỉ nạp khi đụng tới file phù hợp   | `.claude/rules/*.md`              | Tự động nạp                        | Quy ước riêng cho một nhóm file          |
| Auto memory | Ghi chú Claude tự viết cho lần sau            | `~/.claude/projects/.../memory/`  | Claude                             | Sở thích, điều bạn đã sửa                |
| Skill       | Quy trình viết sẵn                            | `.claude/skills/<tên>/SKILL.md`   | Bạn gõ `/tên`, hoặc Claude         | Việc nhiều bước, lặp lại                 |
| Subagent    | Một Claude khác, có context riêng             | `.claude/agents/<tên>.md`         | Claude, hoặc bạn gọi tên           | Việc tách riêng được, nhiều kết quả thừa |
| Hook        | Lệnh chạy ở thời điểm cố định                 | `.claude/settings.json`           | Tự động chạy                       | Luật không được có ngoại lệ              |
| Spec        | File mô tả thứ cần làm                        | `SPEC.md` (tên tự đặt)            | Bạn                                | Tính năng chưa nghĩ kỹ hoặc lớn          |
| Plan mode   | Chế độ tìm hiểu và lập kế hoạch trước khi sửa | Có sẵn                            | Bạn                                | Thay đổi đụng nhiều file                 |
| Permissions | Luật cho phép, hỏi lại hoặc cấm               | `.claude/settings.json`           | Tự động áp dụng                    | Bớt câu hỏi, chặn việc nguy hiểm         |
| MCP         | Cách nối Claude với công cụ bên ngoài         | `.mcp.json` hoặc `~/.claude.json` | Claude                             | Cần dữ liệu ngoài repo                   |
| Plugin      | Gói gồm skill, agent, hook và MCP server      | Cài qua `/plugin`                 | Bạn cài, sau đó có trong mọi phiên | Dùng lại bộ người khác làm sẵn           |

Chúng ghép với nhau trong một phiên như sau:

```mermaid
flowchart TD
  A["Mở claude"] --> B["Nạp CLAUDE.md, rules, MEMORY.md<br/>và mô tả của các skill"]
  B --> C["Bạn gõ yêu cầu hoặc /ten-skill"]
  C --> D{"Claude chọn<br/>bước tiếp theo"}
  D -->|"có quy trình sẵn"| E["Nạp nội dung skill"]
  D -->|"việc tách riêng được"| F["Subagent làm,<br/>trả về bản tóm tắt"]
  D -->|"đọc, sửa file, chạy lệnh,<br/>gọi MCP"| G["Hook PreToolUse"]
  D -->|"thấy đã xong"| K["Hook Stop"]
  G --> H["Permissions:<br/>deny, ask, allow"]
  H --> I["Chạy công cụ"]
  I --> J["Hook PostToolUse"]
  J --> D
  E --> D
  F --> D
  K --> L["Trả lời bạn"]
```

## Trước khi bắt đầu

Repo hiện **chỉ có sẵn** hai file [angular-13/CLAUDE.md](angular-13/CLAUDE.md) và [angular-21/CLAUDE.md](angular-21/CLAUDE.md). Chưa có thư mục `.claude`. Mọi file `.claude/...`, `.mcp.json`, `SPEC.md` bên dưới là ví dụ để bạn tự tạo.

Các ví dụ giả định bạn mở Claude ở thư mục này (`micro-fe-nx-angular`):

```powershell
cd micro-fe-nx-angular
claude
```

Nơi bạn mở Claude quan trọng, vì `.claude/settings.json` chỉ được đọc từ đúng thư mục đó. Nếu mở ở `angular-21` thì Claude không đọc settings đặt ở đây.

Hai bản cần Node khác nhau. Hãy chọn Node **trước** khi mở Claude, vì lệnh Claude chạy dùng Node đang được chọn:

```powershell
nvm use 22.12.0   # làm việc với angular-21
nvm use 16.14.0   # làm việc với angular-13
```

Trên Windows, `nvm use` đổi Node cho cả máy. Vì vậy nên làm xong một bản rồi mới chuyển sang bản kia.

## 1. CLAUDE.md

- **Là gì:** File Markdown chứa hướng dẫn cho Claude, được nạp vào đầu mỗi phiên.
- **Tại sao cần:** Mỗi phiên mới, Claude không nhớ phiên trước. Điều gì bạn phải nhắc lại nhiều lần thì ghi vào đây.

**Các vị trí**, theo thứ tự nạp:

| Phạm vi       | File                                             | Ai dùng                       |
| ------------- | ------------------------------------------------ | ----------------------------- |
| Công ty       | Windows: `C:\Program Files\ClaudeCode\CLAUDE.md` | Mọi người trong công ty       |
| Cá nhân       | `~/.claude/CLAUDE.md`                            | Bạn, ở mọi dự án              |
| Dự án         | `CLAUDE.md` hoặc `.claude/CLAUDE.md`             | Cả nhóm, nên commit           |
| Riêng của bạn | `CLAUDE.local.md`                                | Bạn, ở dự án này. Đừng commit |

- Claude nạp file ở thư mục đang mở và **các thư mục cha**, từ ngoài vào trong. Các file được nối lại, không ghi đè nhau.
- File ở **thư mục con** chỉ được nạp khi Claude đọc hoặc sửa file trong đó. Vì vậy khi mở ở `micro-fe-nx-angular`, `angular-21/CLAUDE.md` chỉ vào context lúc Claude đụng tới `angular-21`.
- Viết `@đường-dẫn` để nhúng file khác, ví dụ `@SO-SANH.md`. Đường dẫn tính từ file chứa nó và dùng dấu `/`. Nhúng được tối đa bốn tầng. Nhúng không giúp tiết kiệm context, vì file nhúng được nạp cùng lúc.

**Cách tạo.** Chạy `/init`, tự viết, hoặc bảo Claude "thêm điều này vào CLAUDE.md". Dưới đây là một `CLAUDE.md` chung có thể đặt ở `micro-fe-nx-angular`:

```markdown
# CLAUDE.md

- `angular-13` và `angular-21` là cùng một ứng dụng. Đổi hành vi ở bản này thì đổi cả bản kia.
- Chạy lệnh trong thư mục của từng bản. `angular-13` cần Node 16, `angular-21` cần Node 22.12.
- Tài liệu và chữ trên giao diện viết bằng tiếng Việt.
```

**Ví dụ có sẵn.** `angular-13/CLAUDE.md` yêu cầu giữ `webpack` đúng bản `5.76.1` và nói rõ lỗi gì xảy ra nếu có bản thứ hai. Đọc code không đoán ra được lý do đó, nên nó đáng được ghi lại.

| Nên viết                              | Không nên viết                                   |
| ------------------------------------- | ------------------------------------------------ |
| Lệnh build, lint, chạy một file test  | Danh sách thư mục, Claude tự xem được            |
| Chỗ dễ hiểu nhầm và lý do             | Lời khuyên chung như "viết code sạch"            |
| Quyết định không thấy được trong code | Quy trình nhiều bước, hãy chuyển thành skill     |
| Điều bạn đã phải sửa Claude hai lần   | Quy ước của một nhóm file, hãy chuyển thành rule |

**Lỗi hay gặp.**

- File quá dài thì Claude làm theo kém đi. Nên giữ dưới 200 dòng. `/doctor` gợi ý chỗ cắt bớt.
- Tưởng đây là luật bắt buộc. Nó chỉ là hướng dẫn. Việc phải luôn đúng thì dùng [hook](#7-hooks) hoặc [deny rule](#10-permissions-và-settingsjson).
- Không chắc file có được nạp không: gõ `/context all`, xem mục **Memory files**.

## 2. /init

- **Là gì:** Lệnh cho Claude đọc dự án rồi viết `CLAUDE.md` đầu tiên.
- **Tại sao cần:** Bạn có ngay bản nháp với lệnh build, lệnh test và kiến trúc, thay vì viết từ trang trắng.
- **Cách dùng:** Mở Claude ở thư mục dự án rồi gõ `/init`. Nếu đã có `CLAUDE.md`, lệnh này đề xuất chỗ cần cải thiện chứ không ghi đè.
- **Ví dụ có sẵn:** Hai file `CLAUDE.md` của repo bắt đầu từ `/init`, chạy riêng trong từng bản, rồi được bổ sung dần khi repo lớn lên.

**Lỗi hay gặp.** Giữ nguyên bản nháp. Việc chính sau `/init` là **xoá bớt** những dòng Claude tự đọc code cũng biết, rồi thêm điều chỉ bạn biết.

## 3. Rules

- **Là gì:** Các file hướng dẫn nhỏ trong `.claude/rules/`. Mỗi file nói về một chủ đề.
- **Tại sao cần:** Rule có khai báo `paths` chỉ được nạp khi Claude đọc hoặc sửa file khớp. Nhờ vậy context không phải chở những quy ước không liên quan.
- **Cách tạo:** Tạo file `.md` trong `.claude/rules/`. Đường dẫn trong `paths` tính từ thư mục chứa `.claude`. Không có `paths` thì rule được nạp ngay đầu phiên, giống `CLAUDE.md`.

**Ví dụ.** State dùng chung có ở cả hai bản. File `.claude/rules/shared-state.md` nhắc Claude sửa cả hai:

```markdown
---
paths:
  - 'angular-13/libs/shared/**/*.ts'
  - 'angular-21/libs/shared/**/*.ts'
---

- `CartStore` và `OrderStore` có ở cả hai bản. Đổi hành vi ở bản này thì đổi cả bản kia.
- Bản 13 dùng `BehaviorSubject`, bản 21 dùng `signal`. Không trộn hai cách.
- Có hành vi mới thì thêm test vào `cart.store.spec.ts` hoặc `order.store.spec.ts`.
```

**Lỗi hay gặp.**

- Quy ước chỉ thuộc một thư mục thì `CLAUDE.md` trong thư mục đó là đủ. Rule hợp với nhóm file nằm rải rác.
- Claude sửa file bằng lệnh như `sed -i` thì rule có `paths` không được nạp.

## 4. Auto memory và /memory

- **Là gì:** Ghi chú do **Claude tự viết** để dùng ở phiên sau. `CLAUDE.md` thì do bạn viết.
- **Tại sao cần:** Bạn sửa Claude một lần, lần sau không phải nhắc lại.
- **Cách hoạt động:** Ghi chú nằm trong `~/.claude/projects/<dự-án>/memory/`, trên máy bạn chứ không ở trong repo. `MEMORY.md` là mục lục, mỗi ghi chú có một file riêng. Đầu phiên, Claude nạp 200 dòng đầu hoặc 25KB đầu của `MEMORY.md`, tuỳ mức nào tới trước.

**Cách dùng.** Nói thẳng với Claude, hoặc gõ `/memory` để xem, sửa, bật và tắt:

```text
Nhớ giúp mình: luôn giải thích từng bước kèm lý do.
```

**Lỗi hay gặp.**

- Cả nhóm cần biết mà lại để trong memory. Đồng nghiệp không thấy được, hãy ghi vào `CLAUDE.md`.
- Ghi chú cũ đã sai nhưng vẫn còn. Mở `/memory` và xoá.

## 5. Skills

- **Là gì:** Quy trình viết sẵn trong một file `SKILL.md`. Bạn gọi bằng `/tên`, hoặc Claude tự dùng khi thấy hợp.
- **Tại sao cần:** Đầu phiên Claude chỉ thấy tên và mô tả của skill. Nội dung đầy đủ chỉ được nạp khi dùng tới, nên quy trình dài không chiếm chỗ như khi để trong `CLAUDE.md`.
- **Cách tạo:** Mỗi skill là một thư mục có file `SKILL.md`. Đặt ở `.claude/skills/` để chia sẻ với nhóm, hoặc `~/.claude/skills/` để dùng ở mọi dự án.

**Ví dụ.** Tạo remote mới trong `angular-21` có 9 bước, rất dễ sót. File `.claude/skills/new-remote/SKILL.md`:

```markdown
---
name: new-remote
description: Tạo một remote mới trong angular-21, từ sinh app tới thêm route vào shell
argument-hint: '[tên] [cổng]'
disable-model-invocation: true
---

Tạo remote `$0`, chạy ở cổng `$1`, trong `angular-21`.

1. Đọc phần "Tạo remote mới" trong `angular-21/README.md` và làm đủ 9 bước. Thay `orders` bằng `$0` và 4213 bằng `$1`.
2. Trong `angular-21`, chạy `npm run lint`, `npm test` và `npm run build`.
3. Báo lại file đã tạo, file đã sửa và kết quả của từng lệnh.
```

Gọi: `/new-remote payments 4214`. `$0` là tham số đầu, `$1` là tham số thứ hai, `$ARGUMENTS` là toàn bộ.

Vài khai báo hay dùng:

| Khai báo                         | Tác dụng                                                         |
| -------------------------------- | ---------------------------------------------------------------- |
| `description`                    | Claude dựa vào đây để biết khi nào nên dùng. Ghi ý chính lên đầu |
| `disable-model-invocation: true` | Chỉ bạn gọi được. Dùng cho việc có hậu quả như deploy, tạo app   |
| `allowed-tools`                  | Công cụ được dùng mà không hỏi lại trong lúc skill chạy          |
| `context: fork`                  | Chạy skill trong một subagent                                    |

Muốn đưa sẵn kết quả một lệnh vào skill, viết `` !`git diff --stat` ``. Lệnh chạy trước, Claude nhận kết quả thay cho dòng đó.

**Custom commands** là dạng cũ của skill, nằm trong `.claude/commands/<tên>.md`. Dạng này vẫn chạy và cũng gọi bằng `/tên`. Khi làm mới thì chọn skill, vì skill kèm được file phụ.

**Skill có sẵn.** `/code-review` tìm lỗi trong phần vừa sửa, `/simplify` làm gọn code, `/verify` chạy app để xác nhận thay đổi, `/doctor` kiểm tra cài đặt. Gõ `/skills` để xem tất cả.

**Lỗi hay gặp.**

- Mô tả mơ hồ nên Claude không tự dùng, hoặc dùng sai lúc. Hãy ghi rõ "dùng khi...".
- `SKILL.md` quá dài. Giữ dưới 500 dòng, phần tra cứu để ở file bên cạnh.

## 6. Subagents

- **Là gì:** Một Claude khác được giao một việc, làm trong context riêng rồi trả về bản tóm tắt.
- **Tại sao cần:** Kết quả dài như log hay hàng chục file tìm kiếm không tràn vào hội thoại chính. Bạn cũng có thể giới hạn công cụ, hoặc cho nhiều subagent làm song song.
- **Có sẵn:** `Explore` tìm kiếm trong code. `Plan` lập kế hoạch. Hai loại này không có công cụ sửa file. `general-purpose` làm được cả hai việc tìm và sửa.
- **Cách tạo:** Bảo Claude viết giúp, hoặc tạo file trong `.claude/agents/`. Bắt buộc có `name` và `description`. Phần thân là lời dặn cho subagent.

**Ví dụ.** Hai bản phải có hành vi giống nhau. File `.claude/agents/parity-reviewer.md`:

```markdown
---
name: parity-reviewer
description: So sánh hành vi của angular-13 và angular-21. Dùng sau khi sửa apps hoặc libs, trước khi commit.
tools: Read, Grep, Glob
---

Bạn đối chiếu hai bản của cùng một ứng dụng. Không sửa file.
Với mỗi file được giao, tìm file tương ứng theo bảng "File tương ứng" trong `SO-SANH.md`.
Chỉ báo chỗ hành vi khác nhau: route, dữ liệu, chữ trên giao diện. Ghi kèm đường dẫn và số dòng.
Bỏ qua khác biệt về cú pháp giữa hai phiên bản Angular.
```

Gọi:

```text
Dùng parity-reviewer so sánh OrderStore và trang đơn hàng của hai bản.
```

Hoặc gõ `@` rồi chọn tên subagent trong danh sách để chắc chắn nó được dùng.

**Lỗi hay gặp.**

- Tưởng subagent biết hết hội thoại. Nó bắt đầu từ đầu, chỉ biết điều Claude giao lại. Hãy nói đủ thông tin.
- Dùng cho việc nhỏ hoặc cần trao đổi qua lại. Khi đó làm ngay trong hội thoại chính nhanh hơn và ít tốn hơn.
- Viết sai tên khai báo, như `max-turns` thay cho `maxTurns`. Claude Code bỏ qua mà không báo lỗi.

## 7. Hooks

- **Là gì:** Lệnh do **Claude Code tự chạy** ở thời điểm cố định, không phụ thuộc Claude có nhớ hay không.
- **Tại sao cần:** `CLAUDE.md` là lời dặn, đa số được làm theo nhưng không phải mọi lần. Hook thì lần nào cũng chạy.

Các thời điểm hay dùng:

| Sự kiện            | Chạy khi                  | Chặn được không           |
| ------------------ | ------------------------- | ------------------------- |
| `SessionStart`     | Mở hoặc mở lại phiên      | Không                     |
| `UserPromptSubmit` | Bạn vừa gửi yêu cầu       | Có                        |
| `PreToolUse`       | Trước khi chạy công cụ    | Có                        |
| `PostToolUse`      | Sau khi công cụ chạy xong | Không, nhưng báo lại được |
| `Stop`             | Claude định dừng          | Có, bắt Claude làm tiếp   |

Hook nhận thông tin dạng JSON qua stdin và trả lời bằng exit code. `0` là cho qua. `2` là chặn, và nội dung ghi ra stderr được gửi cho Claude. Mã khác là hook bị lỗi, thường thì công việc vẫn tiếp tục.

**Ví dụ.** File `.claude/hooks/protect-files.mjs` chặn sửa tay `package-lock.json` và thư mục bài tập `my-work` của app `learn`. Hook viết bằng Node nên chạy được trên Windows mà không cần cài thêm gì:

```js
import { readFileSync } from 'node:fs';

const { tool_input } = JSON.parse(readFileSync(0, 'utf8'));
// Trên Windows đường dẫn dùng dấu \, phải đổi trước khi so sánh.
const file = tool_input.file_path.replaceAll('\\', '/');

const rules = [
  [/\/package-lock\.json$/, 'Hãy chạy npm install, không sửa tay file lock.'],
  [/\/labs\/[^/]+\/my-work\//, 'my-work là bài tập dành cho người học.'],
];

const hit = rules.find(([pattern]) => pattern.test(file));
if (hit) {
  console.error(`Đã chặn ${file}. ${hit[1]}`);
  process.exitCode = 2;
}
```

Đăng ký trong `.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/protect-files.mjs"]
          }
        ]
      }
    ]
  }
}
```

Gõ `/hooks` để xem hook nào đang có hiệu lực. Muốn format file sau mỗi lần sửa thì làm tương tự với `PostToolUse`: `Viết hook chạy Prettier của đúng bản sau khi sửa file .ts, .html, .scss`.

**Lỗi hay gặp.**

- Trên Windows, `command` đi kèm `args` phải là file `.exe` thật như `node`. `npx` và `prettier` là file `.cmd` nên không chạy được theo cách này.
- `matcher` ở trên chỉ bắt công cụ sửa file. Claude vẫn có thể đổi file bằng lệnh shell. Thêm [deny rule](#10-permissions-và-settingsjson) để chặn được nhiều hơn.
- Hook chạy lâu làm mọi lần sửa file đều chậm. Test và build nên để cuối, không đặt vào `PostToolUse`.

## 8. Spec

- **Là gì:** Một file mô tả thứ cần làm và thế nào là xong. Đây là cách làm việc chứ không phải tính năng riêng, nên tên `SPEC.md` là tuỳ bạn đặt.
- **Tại sao cần:** Claude làm khác ý bạn thường vì thiếu thông tin. Viết spec giúp bạn quyết định các chỗ còn mơ hồ trước khi có code. Sau đó spec là căn cứ để kiểm tra kết quả.

**Cách làm.**

1. Để Claude phỏng vấn bạn:

   ```text
   Mình muốn người dùng huỷ được đơn ở trang Đơn hàng, cho cả angular-13 và angular-21, nhưng chưa nghĩ kỹ.
   Hãy phỏng vấn mình tới khi đủ để viết spec, rồi ghi vào SPEC.md.
   ```

2. Đọc và sửa `SPEC.md`.
3. Mở **phiên mới** để làm. Phiên mới có context sạch và chỉ dựa vào spec.
4. Làm xong thì cho một subagent so phần đã sửa với `SPEC.md`.

**Ví dụ** một `SPEC.md` ngắn:

```markdown
# Huỷ đơn hàng

- Mục tiêu: người dùng huỷ được đơn vừa đặt ở trang Đơn hàng.
- Hành vi: đơn bị huỷ vẫn nằm trong danh sách, có nhãn "Đã huỷ" và không còn nút huỷ.
- Không làm: hoàn tiền, trả hàng về giỏ, gọi API.
- Phạm vi: `OrderStore` và app `orders`, ở cả hai bản.
- Xong khi: `order.store.spec.ts` có test cho việc huỷ, lint và build đạt ở cả hai bản.
```

**Lỗi hay gặp.** Thiếu mục "Không làm" nên Claude làm thêm việc ngoài ý bạn. Thiếu mục "Xong khi" nên không có gì để kiểm tra.

## 9. Plan mode

- **Là gì:** Chế độ Claude đọc code, viết kế hoạch rồi chờ bạn duyệt trước khi sửa.
- **Tại sao cần:** Sửa một dòng trong kế hoạch rẻ hơn nhiều so với sửa mười file đã viết sai hướng.

**Cách dùng.** Nhấn `Shift+Tab` tới khi thấy `plan mode on`, hoặc gõ `/plan` kèm việc cần làm:

```text
/plan Đọc SPEC.md rồi lập kế hoạch cho angular-21 trước, angular-13 sau. Nêu file sẽ sửa và test sẽ thêm.
```

Nhấn `Ctrl+G` để sửa kế hoạch trong editor. Sau đó duyệt, hoặc chọn **No, keep planning** để nói thêm.

**Khác gì spec?** Spec trả lời "làm **cái gì**". Plan trả lời "làm **như thế nào**, sửa file nào".

**Lỗi hay gặp.**

- Lúc hộp duyệt đang mở, `Shift+Tab` nghĩa là **duyệt**. Muốn thoát thì nhấn `Esc` trước.
- Plan mode chặn công cụ sửa file, nhưng lệnh shell chạy lúc tìm hiểu vẫn có thể đổi file.
- Dùng cho việc nhỏ như đổi một nhãn. Khi đó cứ yêu cầu thẳng.

## 10. Permissions và settings.json

- **Là gì:** Permissions quyết định Claude được tự làm gì, phải hỏi gì và bị cấm gì. `settings.json` là nơi ghi các luật đó, cùng với hook và cấu hình khác.
- **Tại sao cần:** Bớt bấm đồng ý cho lệnh an toàn, đồng thời chặn hẳn việc không muốn xảy ra.

| File                          | Áp dụng cho            | Commit không                 |
| ----------------------------- | ---------------------- | ---------------------------- |
| `~/.claude/settings.json`     | Bạn, ở mọi dự án       | Không                        |
| `.claude/settings.json`       | Mọi người trong dự án  | Có                           |
| `.claude/settings.local.json` | Bạn, ở riêng dự án này | Không, thêm vào `.gitignore` |

File dưới trong bảng thắng file trên khi cùng đặt một mục. Riêng danh sách như `allow` thì được gộp lại.

**Ví dụ.** Gộp phần này vào cùng file với `hooks` ở trên:

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": [
      "Bash(npx nx test *)",
      "Bash(npx nx lint *)",
      "PowerShell(npx nx test *)",
      "PowerShell(npx nx lint *)"
    ],
    "ask": ["Bash(git push *)", "PowerShell(git push *)"],
    "deny": ["Read(.env)", "Edit(package-lock.json)"]
  }
}
```

Luật được xét theo thứ tự `deny`, `ask`, `allow`, khớp cái nào trước thì theo cái đó. Trên Windows, Claude có thể chạy lệnh bằng Bash hoặc PowerShell nên cần ghi cho cả hai.

**Chế độ quyền** quyết định những gì luật chưa nói tới. Nhấn `Shift+Tab` để đổi:

| Chế độ              | Claude tự làm được gì                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `default`           | Đọc file. Sửa file và chạy lệnh thì hỏi                                                  |
| `acceptEdits`       | Sửa file và vài lệnh file cơ bản như `mkdir`, `mv`                                       |
| `plan`              | Tìm hiểu và lập kế hoạch                                                                 |
| `auto`              | Hầu hết mọi việc, có bộ kiểm tra tự động chặn việc rủi ro. Bản mới mở phiên ở chế độ này |
| `dontAsk`           | Chỉ việc đã cho phép trước, còn lại từ chối. Không có trong `Shift+Tab`                  |
| `bypassPermissions` | Gần như mọi việc. Chỉ dùng trong container hoặc máy ảo tách riêng                        |

**Lỗi hay gặp.**

- `settings.json` có chú thích hoặc dấu phẩy thừa. File phải là JSON chuẩn. Gõ `/status` để xem file nào đã được nạp.
- Tưởng `deny` chặn được tất cả. `Read(.env)` chặn công cụ đọc file và lệnh như `cat .env`, nhưng không chặn một script tự mở file đó.
- Cho phép quá rộng, như `Bash(npx *)`. Luật này cho chạy bất kỳ gói npm nào.

## 11. MCP

- **Là gì:** Model Context Protocol, chuẩn chung để nối Claude với công cụ bên ngoài như Notion, trình duyệt hay cơ sở dữ liệu. Mỗi kết nối gọi là một MCP server.
- **Tại sao cần:** Claude tự đọc được dữ liệu ngoài repo, bạn không phải sao chép vào khung chat.

**Cách thêm.** Server ở xa thì thêm bằng lệnh, rồi gõ `/mcp` trong phiên để đăng nhập:

```bash
claude mcp add --transport http notion https://mcp.notion.com/mcp
```

| Phạm vi            | Lưu ở            | Dùng cho            |
| ------------------ | ---------------- | ------------------- |
| `local` (mặc định) | `~/.claude.json` | Bạn, ở dự án này    |
| `project`          | `.mcp.json`      | Cả nhóm, nên commit |
| `user`             | `~/.claude.json` | Bạn, ở mọi dự án    |

Chọn phạm vi bằng `--scope project` hoặc `--scope user`.

**Ví dụ.** Angular CLI 21 có sẵn MCP server để tra tài liệu và cách viết mới nhất. File `.mcp.json` dưới đây dùng bản đã cài trong `angular-21`, nên cần chạy `npm ci` ở đó trước:

```json
{
  "mcpServers": {
    "angular-cli": {
      "command": "node",
      "args": ["angular-21/node_modules/@angular/cli/bin/ng.js", "mcp"]
    }
  }
}
```

Khi mở phiên, Claude Code hỏi bạn có tin server này không. Sau đó thử: `Dùng angular-cli tra cách viết linkedSignal`.

**Lỗi hay gặp.**

- Ghi token thẳng vào `.mcp.json` rồi commit. Hãy viết `${NOTION_TOKEN}` để lấy từ biến môi trường.
- Nối server không rõ nguồn gốc. Nội dung nó trả về có thể chứa câu lệnh lừa Claude làm theo.
- Server không lên: chạy `claude mcp list` hoặc gõ `/mcp` để xem trạng thái.

## 12. Plugins

- **Là gì:** Một gói gồm skill, subagent, hook và MCP server, cài một lần là có đủ.
- **Tại sao cần:** Dùng lại bộ công cụ người khác làm sẵn, hoặc chia sẻ bộ của bạn cho nhiều dự án.

**Cách dùng.** Gõ `/plugin` rồi chọn trong thẻ **Discover**, hoặc cài theo tên:

```text
/plugin install commit-commands@claude-plugins-official
```

Skill của plugin có tên dạng `/tên-plugin:tên-skill`. Chỉ dùng riêng cho repo này thì đặt thẳng vào `.claude/` là đủ, chưa cần làm plugin.

**Lỗi hay gặp.**

- Cài quá nhiều. Tên và mô tả của skill, agent trong plugin chiếm context ở mọi phiên, kể cả khi không dùng. Tắt bớt trong `/plugin`.
- Cài mà không xem nguồn. Plugin chạy lệnh với quyền của chính bạn.

## Khi nào dùng cái nào

| Bạn muốn                                          | Dùng                                   |
| ------------------------------------------------- | -------------------------------------- |
| Claude luôn biết một điều về dự án                | `CLAUDE.md`                            |
| Claude biết điều đó chỉ khi sửa một nhóm file     | Rule có `paths`                        |
| Claude làm đúng một quy trình nhiều bước          | Skill                                  |
| Giao việc tìm kiếm hoặc review, chỉ cần kết quả   | Subagent                               |
| Một việc **luôn** xảy ra, không có ngoại lệ       | Hook                                   |
| Cấm đọc hoặc sửa một file                         | Deny rule, thêm hook nếu cần nêu lý do |
| Lấy dữ liệu từ Notion, trình duyệt, cơ sở dữ liệu | MCP                                    |
| Mang cả bộ trên sang dự án khác                   | Plugin                                 |

Hãy bắt đầu với `CLAUDE.md`. Thêm thứ khác khi gặp đúng vấn đề mà nó giải quyết.

## Quy trình cho một tính năng thật

Ví dụ: cho người dùng huỷ đơn hàng, ở cả hai bản.

| Bước | Làm gì                                                                                           | Tại sao                                          |
| ---- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| 1    | `git switch -c huy-don-hang`                                                                     | Làm hỏng thì bỏ nhánh, `main` không bị ảnh hưởng |
| 2    | Để Claude phỏng vấn rồi viết `SPEC.md` ([mục 8](#8-spec))                                        | Chốt yêu cầu trước khi có code                   |
| 3    | `nvm use 22.12.0`, mở phiên mới, gõ `/plan Đọc SPEC.md, lập kế hoạch cho angular-21`             | Context sạch, duyệt hướng đi trước khi sửa       |
| 4    | Duyệt kế hoạch, dặn: `Viết test trước. Chạy lệnh kiểm tra tới khi đạt, rồi cho mình xem kết quả` | Claude tự biết đúng hay sai mà không cần chờ bạn |
| 5    | Mở app và bấm thử, hoặc gõ `/verify`                                                             | Test đạt chưa chắc màn hình đúng                 |
| 6    | `nvm use 16.14.0`, mở phiên mới, làm tương tự cho `angular-13`                                   | Bản 13 cần Node 16                               |
| 7    | `Dùng parity-reviewer so sánh phần vừa sửa của hai bản`, rồi `/code-review`                      | Người xem lại không phải người viết              |
| 8    | Đọc `/diff`, rồi: `Commit phần huỷ đơn hàng, chỉ các file liên quan`                             | Bạn là người chịu trách nhiệm cho commit         |

Lệnh kiểm tra ở bước 4 và 6, chạy trong thư mục của từng bản:

```bash
# angular-21
npx nx affected -t test lint build --base=main

# angular-13
npx nx affected --target=test --base=main
npx nx affected --target=lint --base=main
npx nx affected --target=build --base=main
```

## Mẹo dùng hằng ngày

### Viết yêu cầu

Nêu file, hiện tượng và thế nào là xong.

| Mơ hồ            | Rõ ràng                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Sửa giỏ hàng     | Trong `angular-21`, bấm "Đặt hàng" xong số trên menu vẫn còn. Tìm nguyên nhân, viết test tái hiện lỗi rồi mới sửa         |
| Thêm test        | Thêm test cho `OrderStore` ở `angular-21`: đặt hai đơn liên tiếp thì `id` tăng dần. Chạy `npx nx test order-state`        |
| Làm giống bản 21 | Làm trang đơn hàng của `angular-13` giống `@angular-21/apps/orders/src/app/orders-page.ts`, dùng NgModule và `async` pipe |

- Gõ `@` để đính kèm file. Dán ảnh chụp màn hình khi lỗi nằm ở giao diện.
- Cho Claude một lệnh trả về đạt hoặc không đạt. Đây là mẹo có ích nhất, vì Claude tự sửa tới khi đạt.
- Hỏi bằng chứng: "cho mình xem lệnh đã chạy và kết quả", đừng chỉ nhận câu "đã xong".

### Quản lý context

| Lệnh                         | Dùng khi                                                         |
| ---------------------------- | ---------------------------------------------------------------- |
| `/clear`                     | Chuyển sang việc khác. Phiên cũ vẫn mở lại được bằng `/resume`   |
| `/compact giữ lại lệnh test` | Đang làm dở mà hội thoại đã dài. Claude tóm tắt và giữ ý bạn dặn |
| `/context`                   | Xem thứ gì đang chiếm chỗ                                        |
| `/btw`                       | Hỏi nhanh một câu mà không thêm vào hội thoại                    |
| `/usage`                     | Xem đã dùng bao nhiêu                                            |

### Dừng và quay lại

- `Esc` dừng Claude ngay khi thấy đi sai hướng. Những gì đã làm vẫn còn.
- `/rewind`, hoặc `Esc` hai lần khi ô nhập trống, đưa code hoặc hội thoại về một điểm trước đó.
- `/rewind` chỉ hoàn tác file Claude sửa bằng công cụ sửa file, không hoàn tác thay đổi do lệnh shell. Vẫn cần commit bằng git.
- Sửa hai lần vẫn sai thì `/clear` và viết lại một yêu cầu đầy đủ hơn, đừng sửa lần thứ ba.

### Phiên song song

`claude -w huy-don-hang` mở phiên trong một **worktree**, tức là một bản sao riêng của repo. Hai phiên không ghi đè file của nhau. Worktree mới chưa có `node_modules`, nên phải chạy `npm ci` trước.

### Chạy không cần mở phiên

`claude -p` nhận một yêu cầu, in kết quả rồi thoát. Hợp để ghép với lệnh khác hoặc chạy trong CI. Ví dụ, trong `angular-21`:

```bash
npm run lint | claude -p "Tóm tắt các lỗi lint này và nêu file nên sửa trước"
```

Ở chế độ này không có ai bấm đồng ý, nên việc cần hỏi sẽ bị từ chối. Cho phép trước bằng `--allowedTools "Bash(npx nx test *)"`.

### Lỗi hay gặp khi dùng

| Hiện tượng                           | Nguyên nhân thường gặp          | Cách sửa                                                |
| ------------------------------------ | ------------------------------- | ------------------------------------------------------- |
| Làm ra thứ khác ý bạn                | Thiếu thông tin                 | Viết spec, nêu file và kết quả mong muốn                |
| Báo xong nhưng chưa chạy được        | Không có gì để tự kiểm tra      | Đưa lệnh test, hỏi bằng chứng                           |
| Làm điều đã cấm hoặc bỏ qua một bước | Chỉ dặn trong `CLAUDE.md`       | Chuyển thành hook hoặc deny rule                        |
| Đúng nhưng chậm và tốn               | Context đầy thứ không liên quan | `/clear` giữa các việc, giao phần tìm kiếm cho subagent |

## Bảo mật ứng dụng web cho frontend

Phần này dành cho người viết Angular, có ghi chỗ khác nhau giữa bản 13 và 21. Số liệu kiểm tra ngày 29/12/2026.

### Nguyên tắc gốc

**Mọi thứ ở trình duyệt đều xem và sửa được. Server mới là nơi quyết định quyền.**

- Người dùng đọc được toàn bộ JavaScript đã tải về, sửa được biến trong DevTools và gọi thẳng API bằng `curl`.
- Guard, `*ngIf`, `@if` hay nút bị ẩn chỉ giúp giao diện gọn. Chúng không chặn được ai.
- Vì vậy mỗi API phải tự kiểm tra: ai đang gọi, và người đó có được làm việc này trên đúng bản ghi này không.

### Bảng tóm tắt

| Rủi ro                | Hậu quả                                 | Việc quan trọng nhất                                      |
| --------------------- | --------------------------------------- | --------------------------------------------------------- |
| XSS                   | Kẻ xấu chạy code với quyền người dùng   | Để Angular hiển thị dữ liệu, tránh `bypassSecurityTrust…` |
| CSRF                  | Trang lạ gửi lệnh thay người dùng       | Cookie `SameSite` và token XSRF, server kiểm tra          |
| Lộ token              | Mất phiên đăng nhập                     | Không để token trong `localStorage`                       |
| Phân quyền ở frontend | Xem, sửa dữ liệu của người khác         | Kiểm tra quyền ở server                                   |
| Lộ bí mật             | Mất khoá API, mất tiền                  | Không đưa khoá bí mật vào bundle                          |
| Open redirect         | Lừa đảo mượn tên miền của bạn           | Chỉ chuyển hướng trong cùng origin                        |
| Clickjacking          | Người dùng bấm nhầm nút bị che          | Header `frame-ancestors`                                  |
| Chuỗi cung ứng npm    | Mã độc chạy trên máy dev và CI          | Lockfile, `npm ci`, hạn chế script cài đặt                |
| Remote bị chiếm       | Mất cả trang, không chỉ một phần        | Danh sách origin cho phép, HTTPS, kiểm tra hash           |
| AI                    | Code có lỗ hổng, gói giả, rò rỉ dữ liệu | Người đọc lại, quyền tối thiểu cho agent                  |

### Từng rủi ro

#### XSS: chèn mã vào trang

- **Là gì:** dữ liệu của kẻ xấu được trình duyệt chạy như code của bạn. Nó đọc được mọi thứ trang đọc được và gọi API thay người dùng.
- **Xảy ra thế nào:** bình luận chứa `<img src=x onerror=...>` được đưa vào trang bằng `element.innerHTML = comment`.
- **Angular đã làm gì:**

| Cách viết                        | Kết quả                                                     |
| -------------------------------- | ----------------------------------------------------------- |
| `{{ value }}`                    | Luôn là chữ, không thành HTML                               |
| `[innerHTML]="value"`            | Angular lọc, bỏ `script` và thuộc tính nguy hiểm            |
| `[href]="value"`                 | URL `javascript:` bị đổi thành `unsafe:javascript:`         |
| `<iframe [src]="value">`         | Báo lỗi, vì URL này nạp code, không lọc được                |
| `bypassSecurityTrustHtml(value)` | **Tắt bảo vệ.** Giá trị sai là có XSS                       |
| `el.nativeElement.innerHTML = …` | **Không có bảo vệ.** Angular không biết bạn vừa ghi vào DOM |

- **Cách phòng:**
  - Dùng `{{ }}`. Chỉ dùng `[innerHTML]` khi thật sự cần HTML.
  - Mỗi lần gọi `bypassSecurityTrust…` phải trả lời được: giá trị này từ đâu ra? Nếu có phần nào do người dùng nhập, hãy kiểm tra phần đó rồi tự ghép URL.
  - Không ghép chuỗi của người dùng vào template rồi biên dịch lúc chạy. Template là code. Bản production luôn build AOT.
- **13 và 21:** cơ chế giống nhau, nhưng bản 13 có vài lỗ hổng trong bộ lọc không được vá (xem [bảng ở dưới](#angular-13-đã-hết-hỗ-trợ)). Với `[href]`, bản 13 chỉ cho qua vài loại như `https:`, `mailto:`, `tel:`. Bản 21 chỉ chặn `javascript:`, nên `data:` và `blob:` lọt qua. Nếu chỉ muốn nhận `https:` thì phải tự kiểm tra.

#### CSP và Trusted Types: lớp chắn thứ hai

- **Là gì:** header `Content-Security-Policy` cho trình duyệt biết được chạy script từ đâu. Trusted Types cấm gán chuỗi thường vào những chỗ như `innerHTML`.
- **Tại sao cần:** khi lỡ có XSS, CSP tốt khiến đoạn mã chèn vào không chạy được.
- **13 và 21:**

| Việc                   | Angular 13                           | Angular 21                              |
| ---------------------- | ------------------------------------ | --------------------------------------- |
| Style của component    | Phải cho `style-src 'unsafe-inline'` | Có nonce: `ngCspNonce` hoặc `CSP_NONCE` |
| Tự tạo CSP cho script  | Không có                             | `security.autoCsp` (còn thử nghiệm)     |
| Critical CSS lúc build | Thêm mã inline vào `index.html`      | Giống vậy, nhưng dùng được nonce        |
| Trusted Types          | Policy `angular`, `angular#bundler`  | Policy `angular`                        |

- **Bẫy hay gặp:** `script-src 'self'` chặn mã inline do bước critical CSS thêm vào, và trang mất style. Khi không dùng nonce, đặt `optimization.styles.inlineCritical` là `false`.
- **Cách làm:** gửi `Content-Security-Policy-Report-Only` trước, sửa hết cảnh báo, rồi mới bật thật.

#### CSRF (XSRF): trang khác gửi lệnh thay bạn

- **Là gì:** trình duyệt tự đính kèm cookie, nên trang lạ có thể gửi `POST` tới server của bạn bằng phiên của người dùng.
- **Khi nào có:** khi đăng nhập bằng cookie. API chỉ nhận token trong header `Authorization` thì không bị kiểu này.
- **Cách phòng:** server đặt cookie `SameSite`, kiểm tra header `Sec-Fetch-Site` hoặc `Origin`, và kiểm tra token XSRF. `HttpClient` lo nửa phía client: đọc cookie `XSRF-TOKEN` rồi gửi lại trong header `X-XSRF-TOKEN`, trừ `GET` và `HEAD`.
- **13 và 21:** bản 13 chỉ nhận ra URL bên ngoài khi nó bắt đầu bằng `http://` hoặc `https://`. Với `//evil.example`, nó vẫn gửi kèm token. Bản 21 trong repo so sánh origin thật nên không bị.

#### Lưu token ở đâu

| Nơi lưu                          | XSS đọc được?                   | Tải lại trang | Nên dùng cho                            |
| -------------------------------- | ------------------------------- | ------------- | --------------------------------------- |
| `localStorage`, `sessionStorage` | Có, chỉ cần một dòng lệnh       | Còn           | Bản nháp, giao diện. **Không để token** |
| Cookie `HttpOnly`                | Không                           | Còn           | Phiên đăng nhập, refresh token          |
| Biến trong bộ nhớ (signal)       | Khó hơn, nhưng không phải không | Mất           | Access token sống ngắn                  |

Cookie phiên nên có đủ `HttpOnly; Secure; SameSite=Lax` (hoặc `Strict`). `HttpOnly` ngăn việc lấy trộm token, nhưng XSS vẫn gọi được API ngay trên trang. Vì vậy chống XSS vẫn là việc đầu tiên.

Lab [Đăng nhập và phân quyền](angular-21/apps/learn/src/app/labs/auth/brief.ts) dùng đúng cách này: access token trong signal, refresh token coi như ở cookie `HttpOnly`.

#### Lộ bí mật trong bundle

- **Là gì:** `environment.ts` được đóng gói thẳng vào JavaScript. Tên "environment" không có nghĩa là bí mật.
- **Cách phân biệt:** địa chỉ API, mã client OAuth công khai thì để được. Mật khẩu, khoá riêng, khoá API trả tiền theo lượt thì không. Hãy để server giữ khoá và gọi thay.
- **Source map:** bật ở production là đưa cả mã nguồn gốc cho mọi người. Nếu cần cho công cụ báo lỗi, dùng `"sourceMap": { "scripts": true, "hidden": true }`, tải file `.map` lên công cụ đó, và không đưa chúng lên web server. Tắt source map không giấu được bí mật, vì chuỗi vẫn nằm trong file JS.
- **Đã lỡ lộ:** đổi khoá ngay. Xoá khỏi commit mới nhất là chưa đủ, vì lịch sử git vẫn còn.

#### Open redirect và URL không tin cậy

- **Xảy ra thế nào:** link `https://shop.example/login?returnUrl=//evil.example`. Người dùng thấy tên miền quen, đăng nhập xong thì bị đưa sang trang giả.
- **Cách phòng:** để trình duyệt phân tích URL rồi so sánh `origin`. Đừng tự kiểm tra bằng `startsWith('/')`, vì `//evil.example` cũng bắt đầu bằng `/`.

```ts
const url = new URL(returnUrl, location.origin); // Chuỗi sai dạng sẽ ném lỗi
const safe = url.origin === location.origin;
```

Bản đầy đủ nằm trong [`guards.ts`](angular-21/apps/learn/src/app/labs/auth/solution/guards.ts) của lab đăng nhập.

#### Clickjacking

- **Là gì:** trang lạ nhúng trang của bạn trong `iframe` trong suốt để người dùng bấm nhầm.
- **Cách phòng:** header `Content-Security-Policy: frame-ancestors 'none'`, thêm `X-Frame-Options: DENY` cho trình duyệt cũ. Phải là header, đặt `frame-ancestors` trong thẻ `<meta>` không có tác dụng.

#### CORS: hiểu cho đúng

- CORS **nới lỏng** quy tắc cùng origin, không phải lớp phân quyền: `curl` không quan tâm đến CORS. Nó cũng không chặn CSRF, vì form `POST` từ trang lạ vẫn tới server.
- Server cần danh sách origin cố định. Đừng chép lại header `Origin` của request rồi bật `Access-Control-Allow-Credentials`.
- Gặp lỗi CORS thì sửa ở server hoặc dùng proxy lúc dev, đừng tắt bảo mật của trình duyệt.

#### `postMessage` và `iframe`

- **Khi nhận:** so sánh chính xác `event.origin === 'https://pay.example'`, vì `includes` hay `endsWith` đều bị lừa được. Không đưa dữ liệu nhận được vào `innerHTML`.
- **Khi gửi:** ghi rõ origin đích, không dùng `'*'`. Khi nhúng trang khác, thêm `sandbox` và chỉ mở quyền cần thiết.

#### Thư viện npm và chuỗi cung ứng

- **Là gì:** mỗi gói cài vào chạy với quyền của bạn, ngay lúc `npm install` qua script cài đặt.
- **Chuyện thật liên quan tới Nx:** ngày 26/8/2025, kẻ xấu dùng token phát hành đánh cắp được để đưa các bản `nx` độc lên npm, tồn tại khoảng 4 giờ. Script `postinstall` quét máy tìm khoá, thử dùng cả công cụ AI có sẵn trên máy, rồi đưa kết quả lên repo GitHub công khai của nạn nhân.

| Gói                                                 | Phiên bản độc                                                     |
| --------------------------------------------------- | ----------------------------------------------------------------- |
| `nx`                                                | 20.9.0, 20.10.0, 20.11.0, 20.12.0, 21.5.0, 21.6.0, 21.7.0, 21.8.0 |
| `@nx/devkit`, `@nx/js`, `@nx/workspace`, `@nx/node` | 20.9.0, 21.5.0                                                    |
| `@nx/eslint`                                        | 21.5.0                                                            |
| `@nx/key`, `@nx/enterprise-cloud`                   | 3.2.0                                                             |

Repo này dùng Nx **14.1.9** và **22.7.12**, không nằm trong danh sách trên.

- **Cách phòng:**
  - Commit lockfile. CI và người mới dùng `npm ci`, không dùng `npm install`.
  - Từ npm 11.10 có `min-release-age=7` trong `.npmrc`: bỏ qua bản phát hành dưới 7 ngày. Từ npm 12, script cài đặt của thư viện bị chặn sẵn cho tới khi bạn cho phép.
  - Với npm cũ hơn, dùng `npm ci --ignore-scripts` khi mở dự án lạ. Riêng bản 13 của repo này, làm vậy thì phải tự chạy lại lệnh `postinstall` trong `package.json`.
  - Không để token GitHub, npm hay cloud quyền rộng nằm sẵn trên máy dev.

#### Header nên có

Ví dụ cho nginx, đặt ở nơi trả về `index.html`:

```nginx
add_header Strict-Transport-Security "max-age=63072000; includeSubDomains" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), camera=(), microphone=()" always;
```

- `location` nào có `add_header` riêng thì **mất hết** header của cấp ngoài. Hãy để chúng trong một file rồi `include` ở từng nơi.
- `includeSubDomains` áp dụng cho mọi tên miền con. Chỉ bật khi tất cả đã có HTTPS.

### Riêng cho micro frontend

**Remote không bị cách ly.** Code của remote chạy trong cùng trang với shell, nên đọc được token trong bộ nhớ, `localStorage`, DOM và gọi được API. Một remote bị chiếm là cả trang bị chiếm. Nếu cần nhúng code của bên không tin cậy, dùng `iframe` khác origin.

| Điểm yếu                               | Cách phòng                                                                                         |
| -------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Manifest bị sửa thì shell nạp code lạ  | Giới hạn ai được sửa manifest, ghi lại mỗi lần đổi. Shell chỉ nhận origin trong danh sách cho phép |
| Đường truyền bị chen giữa              | HTTPS cho shell, mọi remote và manifest. `http://localhost` trong repo chỉ dành cho lúc dev        |
| Các app cùng origin dùng chung storage | Đặt tên khoá riêng cho từng app, không coi dữ liệu đọc ra là đáng tin                              |
| Một team lỡ thêm gói độc               | Mọi remote theo cùng quy định về lockfile, audit và review như shell                               |
| CORS của file remote mở cho mọi nơi    | Chấp nhận được với file JS công khai. Đừng áp dụng cấu hình đó cho API                             |

Shell chỉ nhận remote từ origin đã biết. Danh sách nằm trong code của shell, không nằm trong manifest:

```ts
const REMOTE_ORIGINS = [
  'https://products.example.com',
  'https://cart.example.com',
];

export function onlyKnownRemotes(manifest: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(manifest).filter(([, url]) =>
      REMOTE_ORIGINS.includes(new URL(url, document.baseURI).origin),
    ),
  );
}
```

- **Angular 13:** gọi hàm này trước `setRemoteDefinitions(...)` trong `main.ts` của shell.
- **Angular 21:** tự `fetch` manifest, lọc, rồi truyền object đã lọc cho `initFederation(...)` thay vì truyền đường dẫn.

**CSP khi có federation:**

| Chỉ thị         | Angular 13 (Module Federation)     | Angular 21 (Native Federation)                                          |
| --------------- | ---------------------------------- | ----------------------------------------------------------------------- |
| `script-src`    | `'self'` và origin của từng remote | Như bản 13. Thêm nonce cho script của trang, nếu không phải cho `blob:` |
| `connect-src`   | `'self'` và API                    | `'self'`, API và origin của từng remote                                 |
| `trusted-types` | `angular angular#bundler`          | `angular nfo es-module-shims`                                           |

Console báo trùng tên policy thì thêm `'allow-duplicates'` vào `trusted-types`. Bản 21 mặc định chạy ở chế độ shim: `es-module-shims` tải module bằng `fetch` rồi chạy từ địa chỉ `blob:`. Bảng này tổng hợp từ tài liệu và mã nguồn thư viện, **chưa chạy thử trên repo**, nên hãy bắt đầu bằng chế độ Report-Only.

**Kiểm tra hash (bản 21):** bật `features.integrityHashes: true` trong `federation.config.mjs` để ghi hash của từng file vào `remoteEntry.json`. Hash của `remoteEntry.json` thì ghi trong manifest, dạng `{ "url": "…", "integrity": "sha384-…" }`. Đổi lại, mỗi lần deploy remote phải cập nhật manifest. Repo chưa bật.

### Riêng cho thời AI

| Rủi ro                      | Xảy ra thế nào                                                                      | Cách phòng                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Code AI có lỗ hổng          | AI thêm `bypassSecurityTrustHtml` cho hết cảnh báo, hoặc chỉ kiểm tra quyền ở guard | Đọc diff như đọc code của người khác. Tìm các từ khoá trong checklist bên dưới                     |
| Gói npm không có thật       | AI bịa ra tên gói, kẻ xấu đăng ký sẵn tên đó (slopsquatting)                        | `npm view <tên gói>`, xem ngày tạo, lượt tải, repo. Tên có tồn tại **không** có nghĩa là an toàn   |
| Prompt injection            | Trang web, issue hay README chứa câu lệnh ẩn. Agent đọc rồi làm theo                | Coi nội dung bên ngoài là dữ liệu. Không để agent vừa đọc nguồn lạ vừa có quyền đẩy code, đọc khoá |
| Hiển thị câu trả lời của AI | Markdown thành HTML gây XSS. Ảnh từ URL lạ mang dữ liệu ra ngoài qua đường dẫn      | Dùng `[innerHTML]` để Angular lọc, không `bypass`. Chặn ảnh từ nơi khác, thêm `img-src` trong CSP  |
| Khoá API của LLM            | Gọi thẳng từ Angular thì ai cũng lấy được khoá                                      | Gọi qua server của bạn, có đăng nhập và giới hạn số lượt                                           |
| Dán dữ liệu nhạy cảm        | File `.env`, dữ liệu khách hàng, log có token được gửi đi theo câu hỏi              | Che trước khi dán. Theo đúng quy định của công ty về công cụ AI                                    |
| Agent và MCP quyền rộng     | Server MCP lạ, hoặc chế độ tự duyệt mọi lệnh                                        | Chỉ cài MCP tin cậy, token chỉ đọc nếu đủ dùng, không bỏ hỏi quyền trên máy có khoá thật           |

Về gói bịa: một nghiên cứu sinh 576.000 mẫu code bằng 16 mô hình cho thấy tỉ lệ gói không có thật ít nhất là 5,2% ở mô hình thương mại và 21,7% ở mô hình mã nguồn mở. Các mô hình trong nghiên cứu nay đã cũ, nên hãy hiểu đây là "có xảy ra", không phải tỉ lệ hiện tại.

### Hiện trạng của repo này

**Mã nguồn** (hai bản và app `learn`):

| Mục                                                                                       | Kết quả                                                               |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `innerHTML`, `bypassSecurityTrust…`, `eval`, `new Function`, `postMessage`, `window.open` | Không có                                                              |
| `nativeElement`                                                                           | Chỉ để focus, cuộn, đo kích thước và trong test                       |
| Khoá bí mật, file `.env`                                                                  | Không có. `environment.prod.ts` chỉ có `production: true`             |
| Source map ở production                                                                   | Tắt ở mọi app, chỉ bật ở `development`                                |
| `localStorage`                                                                            | Chỉ trong app `learn`: bản nháp, bảng Kanban, tiến độ. Không có token |
| Manifest                                                                                  | Địa chỉ `http://localhost` cho lúc dev, chưa có danh sách cho phép    |

**App `learn` là để học, không phải mẫu để đưa lên production nguyên xi:**

- Lab đăng nhập dùng **server giả** chạy ngay trong trình duyệt. Mật khẩu `demo-…` nằm trong code là cố ý, và `sessionStorage` chỉ đóng vai cookie `HttpOnly`. Không có bảo mật thật ở đó. Phần đáng học là cách chia việc ở phía client.
- Bài 12 gắn token vào mọi request cho dễ hiểu, và có ghi chú về việc này. App thật phải xem `req.url` trước, như interceptor của lab đăng nhập.
- Lab form nhiều bước lưu cả email và số điện thoại vào `localStorage`. Với app thật, hãy cân nhắc bỏ các trường đó khỏi bản nháp, nhất là khi dùng máy chung.

**`npm audit`** (đếm theo gói, chạy trên lockfile):

| Lệnh                   | Angular 13                                      | Angular 21                           |
| ---------------------- | ----------------------------------------------- | ------------------------------------ |
| `npm audit --omit=dev` | **37**: 2 critical, 18 high, 11 moderate, 6 low | **0**                                |
| `npm audit`            | 79: 5 critical, 39 high, 23 moderate, 12 low    | 57: 1 critical, 13 high, 43 moderate |

Đọc con số cho đúng:

- **Tới được người dùng cuối:** ở bản 13 là 8 gói `@angular/*`. Còn lại là công cụ như `nx`, `cypress`, `jest`, bị tính vào production vì `@nrwl/angular` nằm trong `dependencies`. Riêng `webpack` có một lỗi ở phần code đi vào bundle (GHSA-4vvj-4cpr-p986), nhưng lỗi đó cần `document.currentScript`, còn cấu hình module của repo dùng `import.meta.url`.
- **Bản 21:** cả 57 mục đều nằm ở công cụ dev. Mục critical là `websocket-driver`, thuộc `webpack-dev-server`. Chúng ảnh hưởng máy dev và CI, không ảnh hưởng người dùng.
- **Đừng chạy `npm audit fix --force`.** Ở bản 21, nó đề nghị cả việc hạ `@angular-devkit/build-angular` xuống 0.900.7. Hãy nâng cấp bằng `nx migrate`.
- Nx 14.1.9 dính lỗi chèn lệnh qua `defaultBase` trong `nx.json` (GHSA-w2vw-w76x-qr89), đã vá từ 22.7.8. Đừng chạy `nx affected` trên pull request của người lạ khi chưa xem `nx.json`, nhất là trên CI có khoá.

### Angular 13 đã hết hỗ trợ

LTS của Angular 13 kết thúc ngày 4/5/2023. Trang chính thức nay ghi rõ bản 2 đến 20 không còn được hỗ trợ. Lỗi mới tìm thấy sẽ **không có bản vá**. Repo dùng 13.3.12, và `npm audit` liệt kê 19 thông báo bảo mật cho các gói `@angular/*` của nó.

Phần lớn cần điều kiện riêng. Bảng này lọc theo app chỉ chạy ở trình duyệt, như repo này:

| Lỗ hổng                                             | Chỉ dính khi                                                               | Giảm nhẹ khi chưa nâng cấp                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
| CVE-2025-66035, CVE-2026-111753: lộ token XSRF      | Gửi `POST`, `PUT`… tới URL do người khác quyết định                        | Chỉ gọi origin đã biết (code bên dưới)                     |
| CVE-2025-66412, CVE-2026-22610: XSS qua SVG, MathML | Gắn dữ liệu lạ vào `xlink:href`, `<animate>`, `<script>` của SVG           | Không bind dữ liệu lạ vào các thuộc tính này               |
| CVE-2026-54265: XSS qua ràng buộc hai chiều         | Viết `[(innerHTML)]`, `[(href)]`, `[(src)]`                                | Dùng ràng buộc một chiều                                   |
| CVE-2026-88057: XSS qua host binding                | Directive có `@HostBinding('attr.href')` nhận dữ liệu lạ                   | Tự gọi `DomSanitizer.sanitize(SecurityContext.URL, value)` |
| CVE-2026-50557, CVE-2026-52725: XSS                 | Biên dịch template hoặc chọn thẻ gốc cho component theo dữ liệu người dùng | Không làm vậy                                              |
| CVE-2026-27970, CVE-2026-69151: XSS qua i18n        | Dùng i18n của Angular với file dịch bị sửa                                 | Review file dịch như code                                  |
| CVE-2026-54268, CVE-2026-50171: treo tab            | Người dùng quyết định chuỗi định dạng của `date`, `number`                 | Viết cứng chuỗi định dạng                                  |

Các mục còn lại chỉ dính khi dùng SSR hoặc hydration. Nếu dự án thật có dùng `@angular/service-worker`, xem thêm CVE-2026-54264, CVE-2026-50184 và CVE-2026-50169.

Repo này không có kiểu viết nào trong bảng. Dự án thật thì hãy tự tìm lại. Interceptor cho bản 13, chặn mọi request tới origin lạ:

```ts
const API_ORIGINS = [location.origin, 'https://api.example.com'];

@Injectable()
export class KnownOriginInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<unknown>, next: HttpHandler) {
    const { origin } = new URL(req.url, document.baseURI);
    return API_ORIGINS.includes(origin)
      ? next.handle(req)
      : throwError(() => new Error(`Không gửi tới ${origin}`));
  }
}
```

**Angular 21:** repo dùng 21.2.28, bản mới nhất của nhánh 21 và đã có bản vá cho mọi thông báo ở trên. Nhánh 21 đang ở giai đoạn LTS, được vá tới tháng 6/2027.

Biện pháp lâu dài vẫn là nâng cấp. Trong lúc chờ: thêm CSP, giữ các quy tắc ở bảng trên, và đưa lý do bảo mật này vào kế hoạch nâng cấp. Xem thêm [SO-SANH.md](SO-SANH.md).

### Checklist trước khi phát hành

- [ ] Mỗi API tự kiểm tra đăng nhập và quyền trên từng bản ghi.
- [ ] Đã xem lại mọi chỗ có `bypassSecurityTrust`, `innerHTML`, `nativeElement`, `eval`, `postMessage`.
- [ ] Không có token trong `localStorage`. Cookie phiên có `HttpOnly`, `Secure`, `SameSite`.
- [ ] Tìm trong thư mục `dist` không thấy khoá, mật khẩu, địa chỉ nội bộ hay file `.map`.
- [ ] `returnUrl` và mọi URL từ bên ngoài đều được so sánh origin.
- [ ] Interceptor chỉ gắn token cho API của mình.
- [ ] Có đủ header ở trên. CSP đã chạy qua chế độ Report-Only.
- [ ] Manifest và mọi remote dùng HTTPS, shell chỉ nhận origin đã biết.
- [ ] CI dùng `npm ci` và `npm audit --omit=dev`. Đã đọc từng mục mới xuất hiện.
- [ ] Gói mới do AI gợi ý đã được người kiểm tra.

### Dùng Claude Code để rà bảo mật

1. **`/security-review`**: xem thay đổi trên nhánh hiện tại so với nhánh mặc định của `origin`. Hãy chạy trên nhánh tính năng, trước khi gộp.
2. **Hỏi cụ thể**, ví dụ: "Tìm mọi chỗ trong `apps/` và `libs/` mà dữ liệu từ URL hoặc API đi vào `href`, `src`, `innerHTML` hay `navigateByUrl`. Với mỗi chỗ, ghi file, dòng, và dữ liệu đó từ đâu ra."
3. **Chặn đọc file nhạy cảm** trong `.claude/settings.json`:

```json
{
  "permissions": {
    "deny": ["Read(.env)", "Read(.env.*)", "Read(*.pem)", "Read(*.key)"],
    "ask": ["Bash(npm install *)", "PowerShell(npm install *)"]
  }
}
```

4. **Hook `PreToolUse`** cho việc bắt buộc, ví dụ từ chối lần sửa có `bypassSecurityTrust`.

Luật `Read` chặn được công cụ đọc file và lệnh như `cat .env`, nhưng không chặn được một script tự mở file đó. Cách chắc nhất là không để khoá thật trong thư mục dự án. Và Claude rà giúp chứ không thay được người review hay kiểm thử bảo mật.

### Nguồn về bảo mật

- Angular: [Security](https://angular.dev/best-practices/security), [phiên bản được hỗ trợ](https://angular.dev/reference/releases), [thông báo bảo mật](https://github.com/angular/angular/security/advisories). Ngày hết LTS của bản 13: [endoflife.date](https://endoflife.date/angular)
- Nx: [thông báo GHSA-cxm3-wv7p-598c](https://github.com/nrwl/nx/security/advisories/GHSA-cxm3-wv7p-598c), [bài phân tích sự cố](https://nx.dev/blog/s1ngularity-postmortem)
- OWASP: [HTML5](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html), [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), [CORS](https://cheatsheetseries.owasp.org/cheatsheets/CORS_Security_Cheat_Sheet.html), [HTTP header](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html), [npm](https://cheatsheetseries.owasp.org/cheatsheets/NPM_Security_Cheat_Sheet.html), [viết code với AI](https://cheatsheetseries.owasp.org/cheatsheets/Secure_Coding_with_AI_Cheat_Sheet.html), [prompt injection](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html), [MCP](https://cheatsheetseries.owasp.org/cheatsheets/MCP_Security_Cheat_Sheet.html)
- Native Federation: [CSP, Trusted Types và kiểm tra hash](https://github.com/native-federation/orchestrator/blob/main/docs/security.md)
- npm: [cấu hình `min-release-age`, `ignore-scripts`](https://docs.npmjs.com/cli/v12/using-npm/config/)
- Nghiên cứu về gói bịa: [arXiv 2406.10279](https://arxiv.org/abs/2406.10279)
- Claude Code: [quyền](https://code.claude.com/docs/en/permissions), [lệnh](https://code.claude.com/docs/en/commands)

## Nguồn về Claude Code

Tài liệu chính thức, đọc ngày 29/12/2026. Claude Code thay đổi nhanh, nên khi thấy khác thì tin tài liệu:

- [Best practices](https://code.claude.com/docs/en/best-practices)
- [CLAUDE.md và memory](https://code.claude.com/docs/en/memory)
- [Skills](https://code.claude.com/docs/en/skills)
- [Subagents](https://code.claude.com/docs/en/sub-agents)
- [Hướng dẫn hooks](https://code.claude.com/docs/en/hooks-guide) và [tham chiếu hooks](https://code.claude.com/docs/en/hooks)
- [Chế độ quyền](https://code.claude.com/docs/en/permission-modes) và [permissions](https://code.claude.com/docs/en/permissions)
- [Settings](https://code.claude.com/docs/en/settings)
- [MCP](https://code.claude.com/docs/en/mcp)
- [Plugins](https://code.claude.com/docs/en/plugins)
- [Danh sách lệnh](https://code.claude.com/docs/en/commands)
