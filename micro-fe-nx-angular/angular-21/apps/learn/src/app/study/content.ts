export interface Question {
  ask: string;
  code?: string;
  answer: string;
  wrong: [string, string, string];
  why: string;
}

export interface LessonContent {
  checklist: string[];
  questions: Question[];
}

/** Khoá là `path` của bài trong lessons.ts. Chữ trong dấu ` được hiện dạng code. */
export const CONTENT: Record<string, LessonContent> = {
  signal: {
    checklist: [
      'Bấm `update: +1` và `set: về 0`, rồi tìm hai lệnh đó trong `01-signal.ts`.',
      'Bấm "Thêm sai cách" và nói được vì sao tổng đứng yên.',
      'Bấm "Thêm đúng cách" và so sánh hai hàm `addWrong`, `addRight`.',
      'Làm bài tập 1 trong `exercises.ts`.',
    ],
    questions: [
      {
        ask: 'Với `count = signal(0)`, hiển thị giá trị trong template thế nào?',
        answer: '`{{ count() }}`',
        wrong: [
          '`{{ count }}`',
          '`{{ count.value }}`',
          '`{{ count | async }}`',
        ],
        why: 'Signal là một hàm. Gọi nó thì nhận được giá trị, và Angular biết template đang dùng nó.',
      },
      {
        ask: 'Sau đoạn code này, `n()` bằng bao nhiêu?',
        code: 'const n = signal(1);\nn.update((v) => v + 1);\nn.set(n() * 10);',
        answer: '`20`',
        wrong: ['`10`', '`11`', '`2`'],
        why: '`update` đưa 1 lên 2, rồi `set` thay bằng 2 × 10.',
      },
      {
        ask: 'Vì sao `todos().push("x")` không làm `computed` tính lại?',
        answer: 'Mảng vẫn là mảng cũ, signal không được báo',
        wrong: [
          '`computed` chỉ theo dõi được số và chuỗi, không theo dõi mảng',
          '`push` chạy bất đồng bộ nên `computed` chưa kịp thấy',
          'Cần gọi `detectChanges()` ngay sau khi `push`',
        ],
        why: 'Signal chỉ báo khi bạn gọi `set` hoặc `update` với một giá trị khác.',
      },
      {
        ask: 'Cách nào thêm phần tử vào signal chứa mảng là đúng?',
        answer: '`todos.update((l) => [...l, "x"])`',
        wrong: [
          '`todos.update((l) => { l.push("x"); return l; })`',
          '`todos().push("x")`',
          '`todos = [...todos(), "x"]`',
        ],
        why: 'Phải trả về mảng mới. Trả lại đúng mảng cũ thì signal coi như chưa đổi.',
      },
      {
        ask: 'Service muốn cho bên ngoài đọc signal nhưng không sửa được. Dùng gì?',
        answer: '`asReadonly()`',
        wrong: ['`untracked()`', '`toObservable()`', '`linkedSignal()`'],
        why: '`asReadonly()` trả về signal không có `set` và `update`.',
      },
      {
        ask: 'Một effect đang đọc `a`, và `a` đang là 5. Gọi `a.set(5)` thì sao?',
        answer: 'Không có gì chạy lại',
        wrong: [
          'effect chạy lại một lần',
          'effect chạy lại hai lần',
          'Angular báo lỗi trùng giá trị',
        ],
        why: 'Giá trị mới bằng giá trị cũ, nên signal không báo cho ai.',
      },
    ],
  },
  computed: {
    checklist: [
      'Bấm "Thêm 1 món" và "Khách VIP", xem hai dòng tiền tự đổi.',
      'Bấm "Đọc total 100 lần" và giải thích con số 0.',
      'Mở `02-computed.ts`, chỉ ra `total` phụ thuộc vào những signal nào.',
      'Làm bài tập 2 trong `exercises.ts`.',
    ],
    questions: [
      {
        ask: 'Sau đoạn code này, `b()` bằng bao nhiêu?',
        code: 'const a = signal(2);\nconst b = computed(() => a() * 3);\na.set(4);',
        answer: '`12`',
        wrong: ['`6`', '`4`', '`undefined`'],
        why: '`b` tự cập nhật theo `a`: 4 × 3.',
      },
      {
        ask: 'Một `computed` đã có kết quả. Đọc thêm 100 lần, nguồn không đổi, thì hàm tính chạy thêm mấy lần?',
        answer: '`0`',
        wrong: ['`1`', '`100`', '`101`'],
        why: '`computed` nhớ kết quả, chỉ tính lại sau khi nguồn đổi.',
      },
      {
        ask: 'Gọi `total.set(5)` khi `total` là một `computed` thì sao?',
        answer: 'TypeScript báo lỗi, vì nó chỉ đọc',
        wrong: [
          'Giá trị thành 5 cho tới khi nguồn đổi',
          'Các signal nguồn được tính ngược lại cho khớp',
          'Được, nhưng chỉ khi gọi trong constructor',
        ],
        why: '`computed` không có `set`. Nếu cần sửa được, dùng `linkedSignal`.',
      },
      {
        ask: '`vip` đang là `false` và `total` đã được đọc. Đổi `rate` thì `total` có tính lại không?',
        code: 'const total = computed(() =>\n  vip() ? price() * rate() : price(),\n);',
        answer: 'Không, vì lần chạy gần nhất không đọc `rate`',
        wrong: [
          'Có, vì `rate` có mặt trong thân hàm',
          'Có, nhưng chỉ sau khi `price` đổi một lần',
          'Không, vì `computed` chỉ theo dõi signal đầu tiên',
        ],
        why: 'Angular chỉ theo dõi những signal thật sự được đọc ở lần chạy gần nhất.',
      },
      {
        ask: 'Việc nào KHÔNG nên làm bên trong `computed`?',
        answer: 'Gọi API',
        wrong: [
          'Đọc nhiều signal cùng lúc',
          'Đọc một `computed` khác',
          'Dùng `filter` hoặc `map` trên mảng',
        ],
        why: '`computed` chỉ để tính giá trị. Bạn không kiểm soát được khi nào nó chạy, nên đừng để nó gây tác động ra ngoài.',
      },
      {
        ask: 'Hàm bên trong `computed` chạy lần đầu khi nào?',
        answer: 'Khi có nơi đọc nó',
        wrong: [
          'Ngay khi khai báo',
          'Khi nguồn đổi lần đầu tiên',
          'Khi component vẽ xong lần đầu',
        ],
        why: '`computed` lười: chưa ai đọc thì chưa tính.',
      },
    ],
  },
  effect: {
    checklist: [
      'Gõ vào ô nội dung, chờ nửa giây, xem dòng trạng thái đổi.',
      'Tải lại trang và kiểm tra nội dung nháp vẫn còn.',
      'Chỉ sửa ô người viết, và giải thích vì sao không lưu lại.',
      'Làm bài tập 4 trong `exercises.ts`.',
    ],
    questions: [
      {
        ask: 'Việc nào hợp với `effect`?',
        answer: 'Ghi `localStorage` khi signal đổi',
        wrong: [
          'Tính tổng tiền từ giá và số lượng',
          'Lọc danh sách theo từ khoá đang gõ',
          'Ghép họ và tên thành tên đầy đủ',
        ],
        why: '`effect` dành cho việc với bên ngoài. Ba việc còn lại là tính giá trị, nên dùng `computed`.',
      },
      {
        ask: 'Trong effect, `untracked(this.author)` nghĩa là gì?',
        answer: 'Đọc `author`, nhưng không chạy lại khi nó đổi',
        wrong: [
          'Xoá `author` khỏi bộ nhớ sau khi effect chạy xong',
          'Chặn không cho nơi khác sửa `author`',
          'Chờ tới khi `author` có giá trị rồi mới đọc',
        ],
        why: 'Bình thường effect chạy lại vì mọi signal nó đọc. `untracked` tạo ngoại lệ.',
      },
      {
        ask: 'Hàm truyền vào `onCleanup` chạy khi nào?',
        answer: 'Trước lần chạy kế tiếp và khi effect bị huỷ',
        wrong: [
          'Ngay sau mỗi lần effect chạy xong',
          'Chỉ khi effect ném ra lỗi',
          'Chỉ khi người dùng tải lại trang',
        ],
        why: 'Nhờ vậy bộ hẹn giờ cũ được huỷ trước khi đặt bộ mới.',
      },
      {
        ask: 'Effect đã chạy lần đầu. Sau đó đoạn này chạy trong một lần bấm nút. Effect chạy thêm mấy lần?',
        code: 'effect(() => console.log(a()));\n\n// trong hàm xử lý click\na.set(1);\na.set(2);\na.set(3);',
        answer: '1 lần, in ra 3',
        wrong: ['3 lần, in ra 1, 2, 3', '2 lần, in ra 1 và 3', '0 lần'],
        why: 'Effect không chạy ngay lúc `set`. Angular gom lại rồi chạy một lần với giá trị cuối.',
      },
      {
        ask: 'Gọi `effect()` ở đâu thì chạy được ngay, không cần truyền thêm `injector`?',
        answer: 'Trong constructor của component',
        wrong: [
          'Trong hàm xử lý sự kiện click',
          'Trong hàm truyền cho `setTimeout`',
          'Trong `ngOnInit` của component',
        ],
        why: '`effect` cần biết nó thuộc về ai để tự huỷ. Constructor và chỗ khai báo thuộc tính có sẵn thông tin đó.',
      },
      {
        ask: 'Nên thay `effect(() => this.total.set(this.a() + this.b()))` bằng gì?',
        answer: '`total = computed(() => this.a() + this.b())`',
        wrong: [
          '`total = signal(this.a() + this.b())`',
          '`total = untracked(() => this.a() + this.b())`',
          '`total = toSignal(() => this.a() + this.b())`',
        ],
        why: 'Đây là tính giá trị. `computed` ngắn hơn và không bao giờ lệch với nguồn.',
      },
    ],
  },
  'linked-signal': {
    checklist: [
      'Gõ ghi chú rồi đổi sản phẩm, xem ghi chú tự xoá.',
      'Tăng bàn phím lên 5 rồi chọn chuột, và giải thích vì sao còn 3.',
      'So sánh dạng ngắn và dạng có `source` trong `04-linked-signal.ts`.',
      'Làm bài tập 3 trong `exercises.ts`.',
    ],
    questions: [
      {
        ask: '`linkedSignal` khác `computed` ở điểm nào?',
        answer: 'Có thể `set` giá trị mới',
        wrong: [
          'Chạy bất đồng bộ',
          'Không theo dõi signal nguồn',
          'Chỉ dùng được trong service',
        ],
        why: 'Cả hai đều tính từ nguồn, nhưng `linkedSignal` cho người dùng sửa cho tới lần nguồn đổi tiếp theo.',
      },
      {
        ask: 'Sau đoạn code này, `page()` bằng bao nhiêu?',
        code: 'const size = signal(10);\nconst page = linkedSignal({\n  source: size,\n  computation: () => 1,\n});\npage.set(4);\nsize.set(20);',
        answer: '`1`',
        wrong: ['`4`', '`20`', '`10`'],
        why: '`size` đổi nên `page` được tính lại, và số 4 bị thay bằng 1.',
      },
      {
        ask: 'Để ý dòng cuối: `size` vẫn là 10. `page()` bằng bao nhiêu?',
        code: 'const size = signal(10);\nconst page = linkedSignal({\n  source: size,\n  computation: () => 1,\n});\npage.set(4);\nsize.set(10);',
        answer: '`4`',
        wrong: ['`1`', '`10`', '`undefined`'],
        why: 'Đặt lại đúng giá trị cũ không tính là đổi, nên `page` giữ nguyên.',
      },
      {
        ask: 'Trong `computation: (product, previous) => ...`, `previous.value` là gì?',
        answer: 'Giá trị trước đó của chính `linkedSignal` này',
        wrong: [
          'Giá trị trước đó của signal nguồn `product`',
          'Giá trị mặc định bạn khai báo khi tạo',
          'Giá trị đã lưu từ lần tải trang trước',
        ],
        why: 'Giá trị trước của nguồn nằm ở `previous.source`.',
      },
      {
        ask: 'Vì sao phải viết `previous?.value` với dấu `?`',
        answer: 'Lần tính đầu tiên chưa có giá trị trước',
        wrong: [
          'Vì signal nguồn luôn có thể là `null`',
          'Để việc tính toán được hoãn lại một nhịp',
          'Vì `previous` chỉ tồn tại khi chạy dev',
        ],
        why: 'Lần đầu `previous` là `undefined`, nên cần giá trị dự phòng, ví dụ `?? 1`.',
      },
      {
        ask: 'Trường hợp nào hợp với `linkedSignal`?',
        answer: 'Ô chọn size về mặc định khi đổi sản phẩm',
        wrong: [
          'Hiển thị tổng tiền của giỏ hàng đang mở',
          'Ghi log mỗi khi người dùng đổi trang',
          'Giữ tên người dùng sau khi đăng nhập',
        ],
        why: 'Người dùng sửa được size, và size phải đặt lại theo một nguồn khác.',
      },
    ],
  },
  'component-io': {
    checklist: [
      'Chấm sao và xem số ở component cha đổi theo.',
      'Bấm "Cha đặt lại về 0" và xem component con đổi theo.',
      'Xoá `label="Chất lượng"` trong code, đọc lỗi build, rồi hoàn tác.',
      'Tìm trong `05-component-io.ts` chỗ `computed` dùng trực tiếp input.',
    ],
    questions: [
      {
        ask: 'Component cha quên truyền một `input.required` thì sao?',
        answer: 'Build báo lỗi',
        wrong: [
          'Input nhận `undefined`',
          'Input nhận chuỗi rỗng',
          'Chỉ có cảnh báo trong console',
        ],
        why: 'Trình biên dịch kiểm tra template, nên bạn biết lỗi trước khi chạy.',
      },
      {
        ask: 'Component con cần vừa nhận, vừa đổi giá trị của cha qua `[(value)]`. Dùng gì?',
        answer: '`model()`',
        wrong: ['`input()`', '`output()`', '`viewChild()`'],
        why: '`model` là input ghi được, và tự báo thay đổi lên cha.',
      },
      {
        ask: 'Trong component con có `label = input("")`. Gọi `this.label.set("x")` thì sao?',
        answer: 'TypeScript báo lỗi, vì input chỉ đọc',
        wrong: [
          'Con đổi, và giá trị ở cha cũng đổi theo',
          'Con đổi, còn giá trị ở cha giữ nguyên',
          'Đổi được cho tới khi cha truyền giá trị mới',
        ],
        why: 'Chỉ cha được đổi input. Nếu con cần đổi, dùng `model`.',
      },
      {
        ask: 'Với `confirmed = output<number>()`, con gửi sự kiện thế nào?',
        answer: '`this.confirmed.emit(3)`',
        wrong: [
          '`this.confirmed.set(3)`',
          '`this.confirmed.next(3)`',
          '`this.confirmed(3)`',
        ],
        why: '`output` không phải signal. Nó gửi sự kiện bằng `emit`.',
      },
      {
        ask: 'Muốn tính một giá trị từ input và tự cập nhật khi input đổi. Cách nào gọn nhất?',
        answer: 'Viết `computed` đọc input đó',
        wrong: [
          'Tính một lần trong constructor',
          'Viết `ngOnChanges` rồi gán vào biến thường',
          'Dùng `setInterval` để kiểm tra input',
        ],
        why: 'Input là signal nên `computed` theo dõi được. Trong constructor thì input còn chưa có giá trị.',
      },
      {
        ask: 'Cha viết `max="3"`, con khai báo như dưới. `max()` trả về gì?',
        code: 'max = input(5, { transform: numberAttribute });',
        answer: 'Số `3`',
        wrong: ['Chuỗi `"3"`', 'Số `5`', '`NaN`'],
        why: 'Thuộc tính không có ngoặc vuông luôn là chuỗi. `numberAttribute` đổi nó thành số.',
      },
    ],
  },
  'control-flow': {
    checklist: [
      'Bấm "Xoá hết" và xem khối `@empty` hiện ra.',
      'Mở tab Network, bấm "Bấm để tải phần nặng", tìm file JavaScript mới.',
      'Tìm trong `06-control-flow.ts` chỗ dùng `@let` và `@switch`.',
      'Thử xoá `track order.id`, đọc lỗi build, rồi hoàn tác.',
    ],
    questions: [
      {
        ask: 'Phần nào bắt buộc phải có trong `@for`?',
        answer: '`track`',
        wrong: ['`$index`', '`@empty`', '`trackBy`'],
        why: 'Angular cần `track` để biết phần tử nào là phần tử nào. `trackBy` là của `*ngFor` cũ.',
      },
      {
        ask: 'Khối `@empty` hiện khi nào?',
        answer: 'Danh sách không có phần tử nào',
        wrong: [
          'Danh sách còn đang được tải về',
          'Một phần tử trong danh sách là chuỗi rỗng',
          'Không có nhánh `@if` nào đúng',
        ],
        why: '`@empty` đi liền sau `@for` và thay cho danh sách rỗng.',
      },
      {
        ask: 'Danh sách đơn hàng được tải lại từ API nhiều lần, thứ tự có thể đổi. Nên `track` theo gì?',
        answer: '`order.id`',
        wrong: ['`$index`', '`order`', '`order.status`'],
        why: 'Mỗi lần tải tạo ra object mới, nhưng `id` không đổi. Nhờ vậy Angular giữ lại phần tử cũ trên màn hình.',
      },
      {
        ask: '`@defer (on interaction)` tải nội dung khi nào?',
        answer: 'Khi bấm hoặc gõ phím vào phần placeholder',
        wrong: [
          'Khi cuộn tới phần placeholder trên màn hình',
          'Khi trình duyệt rảnh',
          'Ngay khi trang vừa hiển thị xong',
        ],
        why: 'Cuộn tới là `on viewport`, trình duyệt rảnh là `on idle`, ngay sau khi vẽ là `on immediate`.',
      },
      {
        ask: '`@defer` giải quyết việc gì?',
        answer: 'Tải code của phần nặng sau, khi cần',
        wrong: [
          'Chờ API trả dữ liệu rồi mới hiện nội dung',
          'Ẩn phần tử bằng CSS cho tới khi cần',
          'Giữ lại trạng thái khi chuyển trang',
        ],
        why: '`@defer` nói về code JavaScript, không phải dữ liệu. Chờ dữ liệu thì dùng `@if`.',
      },
      {
        ask: 'Component cần import gì để dùng `@if` và `@for`?',
        answer: 'Không cần import gì',
        wrong: ['`CommonModule`', '`NgIf` và `NgFor`', '`BrowserModule`'],
        why: 'Đây là cú pháp của template, không phải directive.',
      },
    ],
  },
  rxjs: {
    checklist: [
      'Gõ nhanh "chuột" và xem danh sách chỉ đổi sau khi ngừng gõ.',
      'Đọc `07-rxjs.ts`, nói được dữ liệu đi qua những bước nào.',
      'Đổi `debounceTime(300)` thành `2000`, thử lại, rồi hoàn tác.',
    ],
    questions: [
      {
        ask: '`toSignal` làm gì?',
        answer: 'Biến Observable thành signal',
        wrong: [
          'Biến signal thành Observable',
          'Biến Promise thành Observable',
          'Biến biến thường thành signal',
        ],
        why: 'Chiều ngược lại là `toObservable`.',
      },
      {
        ask: 'Vì sao bài học truyền `initialValue: []` cho `toSignal`?',
        answer: 'Observable chưa phát giá trị ngay',
        wrong: [
          'Để Observable chạy nhanh hơn ở lần đầu',
          'Vì `toSignal` chỉ làm việc với mảng',
          'Để xoá kết quả cũ mỗi lần tìm',
        ],
        why: 'Signal lúc nào cũng phải có giá trị, kể cả khi API chưa trả lời.',
      },
      {
        ask: 'Không truyền `initialValue`, thì trước khi Observable phát, signal có giá trị gì?',
        answer: '`undefined`',
        wrong: ['`null`', '`[]`', '`false`'],
        why: 'Vì vậy kiểu của signal sẽ có thêm `undefined`.',
      },
      {
        ask: 'Gõ `a`, `ab`, `abc` trong 200 ms, với `debounceTime(300)`. API được gọi mấy lần?',
        answer: '1 lần, với `abc`',
        wrong: ['1 lần, với `a`', '3 lần', '2 lần, với `a` và `abc`'],
        why: '`debounceTime` chờ 300 ms yên lặng rồi mới cho giá trị cuối đi qua.',
      },
      {
        ask: '`switchMap` giúp gì khi tìm kiếm?',
        answer: 'Bỏ lần tìm cũ khi có lần tìm mới',
        wrong: [
          'Chạy song song mọi lần tìm rồi gộp kết quả',
          'Xếp các lần tìm vào hàng đợi, lần lượt từng cái',
          'Nhớ kết quả cũ để không gọi lại API',
        ],
        why: 'Nhờ vậy kết quả cũ về muộn không đè lên kết quả mới.',
      },
      {
        ask: 'Dùng `toSignal` trong component thì có cần tự `unsubscribe` không?',
        answer: 'Không, nó tự huỷ cùng component',
        wrong: [
          'Có, phải gọi trong `ngOnDestroy`',
          'Có, nhưng chỉ khi Observable là HTTP',
          'Không, vì nó không hề subscribe',
        ],
        why: '`toSignal` subscribe ngay, và gắn việc huỷ với vòng đời của component.',
      },
    ],
  },
  resource: {
    checklist: [
      'Bấm "Chuột" và xem trạng thái chuyển từ loading sang resolved.',
      'Bấm "Danh mục bị lỗi" và tìm khối code hiện thông báo lỗi.',
      'Mở tab Network, bấm "Tải lại", thấy request mới.',
      'Nói được vì sao template kiểm tra `error()` trước `value()`.',
    ],
    questions: [
      {
        ask: 'Khi nào `httpResource` tự tải lại?',
        answer: 'Khi signal dùng trong URL đổi',
        wrong: [
          'Mỗi lần template được vẽ lại',
          'Cứ sau một khoảng thời gian cố định',
          'Chỉ khi bạn gọi `reload()`',
        ],
        why: 'Hàm tạo URL được theo dõi giống `computed`.',
      },
      {
        ask: 'Vì sao kiểm tra `error()` trước khi đọc `value()`?',
        answer: 'Khi đang lỗi, đọc `value()` sẽ ném ra lỗi',
        wrong: [
          'Vì `value()` chỉ đọc được đúng một lần',
          'Vì `error()` chỉ có giá trị sau khi được đọc trước',
          'Vì trình biên dịch bắt buộc thứ tự này',
        ],
        why: 'Có thể dùng `hasValue()` để kiểm tra an toàn trước khi đọc.',
      },
      {
        ask: 'Gửi đơn hàng mới lên server (POST) thì nên dùng gì?',
        answer: '`HttpClient`',
        wrong: ['`httpResource`', '`toSignal`', '`linkedSignal`'],
        why: '`httpResource` dành cho đọc dữ liệu. Nó có thể tự gọi lại, rất nguy hiểm với thao tác ghi.',
      },
      {
        ask: 'Hàm tạo URL trả về `undefined` thì sao?',
        code: 'user = httpResource(() =>\n  this.id() ? `/api/users/${this.id()}` : undefined,\n);',
        answer: 'Không gửi request, trạng thái là `idle`',
        wrong: [
          'Gửi request tới địa chỉ `/undefined`',
          'Trạng thái chuyển thành `error`',
          'Gửi lại request với URL lần trước',
        ],
        why: 'Đây là cách để chờ tới khi có đủ thông tin rồi mới tải.',
      },
      {
        ask: 'Nút "Tải lại" nên gọi hàm nào?',
        answer: '`products.reload()`',
        wrong: [
          '`products.refresh()`',
          '`products.value()`',
          '`products.status()`',
        ],
        why: '`reload()` gửi lại request với đúng URL hiện tại.',
      },
      {
        ask: 'Ở Angular 21, `httpResource` đang ở trạng thái nào?',
        answer: 'Thử nghiệm, API có thể thay đổi',
        wrong: [
          'Ổn định, dùng thoải mái cho mọi dự án',
          'Đã lỗi thời, sắp bị gỡ bỏ',
          'Chỉ chạy được khi có Zone.js',
        ],
        why: 'Nên học, nhưng chưa nên dùng cho phần quan trọng của dự án thật.',
      },
    ],
  },
  zoneless: {
    checklist: [
      'Bấm nút đầu, chờ 1 giây, thấy số đứng yên.',
      'Bấm nút thứ hai và giải thích vì sao cả hai số cùng nhảy.',
      'Sửa `plain` thành signal, kiểm tra nút đầu đã chạy đúng, rồi hoàn tác.',
    ],
    questions: [
      {
        ask: 'Trong app zoneless, đoạn này gây ra điều gì? (`plain` là biến thường)',
        code: 'setTimeout(() => this.plain++, 500);',
        answer: 'Biến đổi, nhưng màn hình đứng yên',
        wrong: [
          'Màn hình cập nhật sau 500 ms',
          'Angular báo lỗi trong console',
          'Biến không đổi vì Angular chặn lại',
        ],
        why: 'JavaScript vẫn chạy bình thường. Chỉ là không ai báo cho Angular vẽ lại.',
      },
      {
        ask: 'App mới tạo bằng Angular 21 dùng Zone.js thế nào?',
        answer: 'Mặc định là không dùng',
        wrong: [
          'Bắt buộc phải có',
          'Chỉ dùng khi chạy dev',
          'Chỉ dùng cho request HTTP',
        ],
        why: 'Zoneless là mặc định từ Angular 21. Angular 13 thì luôn cần Zone.js nếu không cấu hình khác.',
      },
      {
        ask: 'Trong app zoneless, việc nào tự làm màn hình cập nhật?',
        answer: 'Đổi signal đang hiện trong template',
        wrong: [
          'Đổi biến thường bên trong `Promise.then`',
          'Đổi biến thường bên trong `setTimeout`',
          'Dùng `push` vào mảng nằm trong signal',
        ],
        why: 'Signal báo cho Angular dù bạn đổi nó ở đâu.',
      },
      {
        ask: 'Trong bài, vì sao bấm nút thứ hai thì số của biến thường cũng nhảy?',
        answer: 'Signal đổi làm Angular vẽ lại cả template',
        wrong: [
          'Nút thứ hai tăng luôn cả biến thường',
          'Biến thường được tự động đổi thành signal',
          'Đã chờ đủ lâu nên Angular tự kiểm tra lại',
        ],
        why: 'Biến thường đã đổi từ trước. Tới lúc vẽ lại, giá trị đó mới lộ ra.',
      },
      {
        ask: 'Vì sao `(click)="plain = plain + 1"` vẫn cập nhật màn hình dù zoneless?',
        answer: 'Sự kiện gắn trong template tự báo cho Angular',
        wrong: [
          'Zone.js vẫn chạy ngầm cho sự kiện click',
          'Trình duyệt tự vẽ lại chữ sau mỗi lần bấm',
          'Biến dùng trong template tự thành signal',
        ],
        why: 'Vì vậy lỗi thường chỉ lộ ra với code chạy sau, như `setTimeout` hoặc `subscribe`.',
      },
      {
        ask: 'Muốn hiện dữ liệu từ Observable trong app zoneless, cách nào đúng?',
        answer: 'Dùng `async` pipe hoặc `toSignal`',
        wrong: [
          'Gán vào biến thường trong `subscribe`',
          'Gọi `setTimeout` ngay sau `subscribe`',
          'Gán vào biến thường trong toán tử `tap`',
        ],
        why: 'Cả hai đều báo cho Angular mỗi khi có giá trị mới.',
      },
    ],
  },
  'signal-forms': {
    checklist: [
      'Bấm "Đăng ký" khi form trống và đọc các lỗi hiện ra.',
      'Nhập hai mật khẩu khác nhau, xem lỗi, rồi sửa cho khớp.',
      'Tìm trong `10-signal-forms.ts` chỗ kiểm tra chéo hai ô.',
      'Làm bài tập 5 trong `exercises.ts` để ôn cả khoá.',
    ],
    questions: [
      {
        ask: 'Với Signal Forms, dữ liệu của form nằm ở đâu?',
        answer: 'Trong một signal do bạn tạo',
        wrong: [
          'Trong một `FormGroup` do Angular tạo',
          'Trong thẻ `<form>` của trình duyệt',
          'Trong một service có sẵn của Angular',
        ],
        why: '`form()` không giữ bản sao. Sửa ô nhập là sửa thẳng vào signal đó.',
      },
      {
        ask: 'Chỉ có `minLength(path.password, 8)`. Để trống ô mật khẩu thì sao?',
        answer: 'Không báo lỗi, cần thêm `required`',
        wrong: [
          'Báo lỗi thiếu 8 ký tự như bình thường',
          'Báo lỗi, nhưng chỉ sau khi bấm gửi',
          'Angular không cho rời khỏi ô đó',
        ],
        why: '`minLength` bỏ qua ô trống, để ô không bắt buộc vẫn dùng được nó.',
      },
      {
        ask: 'Gắn ô nhập vào trường `email` của form `register` thế nào?',
        answer: '`[formField]="register.email"`',
        wrong: [
          '`formControlName="email"`',
          '`[(ngModel)]="register.email"`',
          '`[value]="register.email"`',
        ],
        why: '`formControlName` là của Reactive Forms, `ngModel` là của template-driven forms.',
      },
      {
        ask: 'Lấy danh sách lỗi của ô email thế nào?',
        answer: '`register.email().errors()`',
        wrong: [
          '`register.email.errors`',
          '`register.errors().email`',
          '`register.get("email").errors`',
        ],
        why: 'Gọi `register.email()` để lấy trạng thái của ô, trong đó `errors` là một signal.',
      },
      {
        ask: 'Kiểm tra hai ô mật khẩu có khớp nhau không thì dùng gì?',
        answer: '`validate` kết hợp `valueOf`',
        wrong: [
          '`required` đặt trên cả hai ô',
          '`minLength` cùng độ dài cho hai ô',
          '`email` cho ô thứ hai',
        ],
        why: '`valueOf` đọc giá trị của ô khác, nên lỗi tự cập nhật khi một trong hai ô đổi.',
      },
      {
        ask: 'Form thanh toán của dự án thật, đang dùng Angular 21. Bài học khuyên chọn gì?',
        answer: 'Reactive Forms có kiểu',
        wrong: [
          'Signal Forms cho mọi form',
          'Thẻ `<form>` thuần, không kiểm tra',
          'Reactive Forms với kiểu `any`',
        ],
        why: 'Signal Forms ở Angular 21 còn thử nghiệm. Phần quan trọng nên dùng API đã ổn định.',
      },
    ],
  },
  inject: {
    checklist: [
      'Bấm "Ẩn đồng hồ" và xem số timer đang chạy về 0, dù `Clock` không có `ngOnDestroy`.',
      'So sánh số dòng của hai bảng đơn hàng, và nói được số nào đến từ `factory`, số nào đến từ `providers`.',
      'Bấm "Gọi inject() khi bấm" và đọc lỗi NG0203, rồi bấm "Dùng service lấy sẵn" và xem kết quả.',
      'Trong `11-inject.ts`, xoá tạm khối `onDestroy`, ẩn rồi hiện đồng hồ vài lần, giải thích vì sao số timer chỉ tăng, rồi hoàn tác.',
    ],
    questions: [
      {
        ask: 'Gọi `inject()` ở chỗ nào thì báo lỗi NG0203?',
        answer: 'Trong `ngOnInit` của component',
        wrong: [
          'Trong constructor của service',
          'Ở giá trị đầu của một thuộc tính',
          'Trong `factory` của `InjectionToken`',
        ],
        why: 'Constructor, thuộc tính và `factory` chạy khi Angular đang tạo đối tượng. Tới `ngOnInit` thì component đã tạo xong, nên `inject()` không còn dùng được.',
      },
      {
        ask: '`loadUser()` chạy khi Angular tạo `Profile`. Dòng nào báo lỗi NG0203?',
        code: 'async function loadUser() {\n  const id = await inject(Session).id(); // A\n  return inject(UserApi).get(id); // B\n}\n\nclass Profile {\n  user = loadUser();\n}',
        answer: 'Chỉ dòng B',
        wrong: ['Chỉ dòng A', 'Cả hai dòng', 'Không dòng nào'],
        why: 'Phần sau `await` chạy khi `Profile` đã tạo xong, nên `inject()` không còn dùng được. Hãy gọi hết `inject()` trước `await` đầu tiên.',
      },
      {
        ask: '`LOGGER` không có `factory` và không nơi nào cung cấp. `inject(LOGGER, { optional: true })` cho kết quả gì?',
        answer: '`null`',
        wrong: ['`undefined`', 'Một object rỗng', 'Lỗi NG0201'],
        why: 'Thiếu `optional: true` thì Angular báo lỗi NG0201. Có nó thì bạn nhận `null` và phải tự xử lý trường hợp đó.',
      },
      {
        ask: 'Ba nơi cùng đặt giá trị cho `PAGE_SIZE`. `OrderTable` nằm trong `SidePanel` thì nhận số nào?',
        code: 'const PAGE_SIZE = new InjectionToken("PAGE_SIZE", {\n  factory: () => 20,\n});\n\n// app.config.ts\nproviders: [{ provide: PAGE_SIZE, useValue: 50 }]\n\n// SidePanel\nproviders: [{ provide: PAGE_SIZE, useValue: 10 }]\n\n// OrderTable\nsize = inject(PAGE_SIZE);',
        answer: '`10`',
        wrong: ['`20`', '`50`', 'Lỗi vì trùng provider'],
        why: 'Angular tìm từ component đang hỏi dần ra ngoài, và dừng ở nơi đầu tiên có provider. `factory` chỉ được dùng khi không tìm thấy nơi nào.',
      },
      {
        ask: 'Một service `providedIn: "root"` gọi `injectSeconds()` của bài này. Timer dừng khi nào?',
        answer: 'Khi cả app bị huỷ, vì service sống cùng app',
        wrong: [
          'Khi component dùng service đó bị huỷ',
          'Khi không còn nơi nào đọc signal',
          'Ngay khi `injectSeconds()` chạy xong',
        ],
        why: '`inject(DestroyRef)` thuộc về nơi gọi hàm. Gọi trong component thì timer dừng cùng component đó, gọi trong service ở root thì timer chạy tới khi đóng app.',
      },
      {
        ask: '`BasePage` lấy service bằng `inject()`. Class con có constructor riêng thì gọi `super` thế nào?',
        code: 'class BasePage {\n  protected api = inject(Api);\n  protected log = inject(Log);\n}',
        answer: '`super()`',
        wrong: [
          '`super(api, log)`',
          '`super(this.api, this.log)`',
          '`super(inject(Api), inject(Log))`',
        ],
        why: 'Class cha tự lấy service của nó. Sau này class cha cần thêm service, bạn không phải sửa các class con.',
      },
    ],
  },
  'guard-interceptor': {
    checklist: [
      'Khi chưa đăng nhập, bấm "Mở trang báo cáo" và xem URL chuyển sang `login` kèm `returnUrl`. Đăng nhập, rồi kiểm tra bạn tới đúng trang báo cáo.',
      'Bấm "Gọi file có thật" một lần khi chưa đăng nhập, một lần khi đã đăng nhập, rồi so sánh hai dòng được ghi lại.',
      'Bấm "Gọi file không có": interceptor ghi lại lỗi 404, và nơi gọi vẫn nhận được lỗi đó.',
      'Trong `12-interceptors.ts`, đổi chỗ hai phần tử của `demoInterceptors`, đăng nhập rồi gọi lại, giải thích vì sao dòng mới ghi "không có token", rồi hoàn tác.',
    ],
    questions: [
      {
        ask: 'Chưa đăng nhập, bạn mở `/reports`. Guard trả về `router.createUrlTree(["/login"])` thì sao?',
        answer: 'Huỷ lần chuyển trang này và mở `/login`',
        wrong: [
          'Vẫn vào `/reports`, vì kết quả khác `false`',
          'Hiện trang `/login`, còn URL vẫn là `/reports`',
          'Báo lỗi, vì guard phải trả về `true` hoặc `false`',
        ],
        why: 'Router xem `UrlTree` là lệnh chuyển hướng. Trong guard, bạn không cần tự gọi `router.navigate()`.',
      },
      {
        ask: 'Bạn đang ở trang có guard đọc `session.token()`. Token bị xoá, nhưng code không chuyển trang. Chuyện gì xảy ra?',
        answer: 'Không có gì, bạn vẫn ở trang đó',
        wrong: [
          'Guard chạy lại, vì signal nó đọc đã đổi',
          'Router tự chuyển bạn về trang đăng nhập',
          'Trang đó bị gỡ khỏi màn hình',
        ],
        why: 'Guard chỉ chạy khi chuyển trang và không theo dõi signal. Vì vậy hàm đăng xuất phải tự chuyển trang.',
      },
      {
        ask: 'Bạn đã đăng nhập, và `addToken` gắn `Authorization` vào mỗi request. Gọi API hai lần thì `logRequest` in ra gì?',
        code: 'withInterceptors([logRequest, addToken])\n\n// dòng đầu trong logRequest\nconsole.log(req.headers.has("Authorization"));',
        answer: '`false` cả hai lần',
        wrong: [
          '`true` cả hai lần',
          'Lần đầu `false`, lần sau `true`',
          'Không in gì, vì `addToken` chưa chạy',
        ],
        why: 'Interceptor chạy theo thứ tự trong mảng, nên `logRequest` nhận request chưa có token. Đổi chỗ hai phần tử thì nó thấy token.',
      },
      {
        ask: 'Interceptor này chạy xong thì server nhận được gì?',
        code: 'const addToken: HttpInterceptorFn = (req, next) => {\n  req.headers.set("Authorization", "Bearer abc");\n  return next(req);\n};',
        answer: 'Request không có `Authorization`',
        wrong: [
          'Request có `Authorization: Bearer abc`',
          'Không nhận được gì, vì `set` ném ra lỗi',
          'Request bị mất các header khác',
        ],
        why: '`set` không sửa header cũ mà trả về một bản mới, và code này bỏ bản đó đi. Hãy dùng `req.clone({ setHeaders: { ... } })` rồi đưa bản sao cho `next`.',
      },
      {
        ask: 'Interceptor này không gọi `next`. `http.get("/api/users")` cho kết quả gì?',
        code: 'const fakeApi: HttpInterceptorFn = () =>\n  of(new HttpResponse({ body: ["An"] }));',
        answer: 'Nhận `["An"]`, và không có request nào được gửi đi',
        wrong: [
          'Nhận dữ liệu thật, còn `["An"]` bị bỏ qua',
          'Không bao giờ nhận được kết quả',
          'Báo lỗi, vì interceptor phải gọi `next`',
        ],
        why: 'Có gọi `next` thì request mới được gửi đi. Không gọi thì giá trị bạn trả về là kết quả, và đây là cách làm API giả hoặc cache.',
      },
      {
        ask: 'Nâng cấp từ Angular 13, bạn giữ class interceptor cũ và khai báo như dưới. Class đó có chạy không?',
        code: 'providers: [\n  provideHttpClient(),\n  {\n    provide: HTTP_INTERCEPTORS,\n    useClass: TokenInterceptor,\n    multi: true,\n  },\n]',
        answer: 'Không, còn thiếu `withInterceptorsFromDi()`',
        wrong: [
          'Có, giống hệt ở Angular 13',
          'Có, nhưng chạy sau các interceptor dạng hàm',
          'Không, vì Angular 21 đã bỏ class interceptor',
        ],
        why: '`provideHttpClient()` bỏ qua `HTTP_INTERCEPTORS` mà không báo lỗi. Viết `provideHttpClient(withInterceptorsFromDi())` thì class cũ chạy lại.',
      },
    ],
  },
  'after-render-effect': {
    checklist: [
      'Bấm "Thêm tin nhắn" vài lần, xem danh sách tự cuộn tới tin mới nhất.',
      'So sánh hai số đếm sau mỗi lần thêm, và giải thích vì sao `effect` thiếu một tin.',
      'Cuộn danh sách lên đầu rồi gõ vào ô bản nháp: số lần chạy không tăng, danh sách không tự cuộn.',
      'Trong `13-after-render-effect.ts`, xoá `this.messages()` ở `earlyRead`, thêm tin lần nữa, giải thích vì sao danh sách hết tự cuộn, rồi hoàn tác.',
    ],
    questions: [
      {
        ask: 'Danh sách có 4 tin và đang ở cuối. Thêm tin thứ 5 thì đoạn này cuộn tới đâu?',
        code: 'effect(() => {\n  this.messages();\n  const list = this.list().nativeElement;\n  list.scrollTop = list.scrollHeight;\n});',
        answer: 'Tới tin thứ 4',
        wrong: [
          'Tới tin thứ 5',
          'Về lại tin đầu tiên',
          'Tới tin thứ 4, rồi tới tin thứ 5',
        ],
        why: '`effect` chạy trước khi tin mới có trong DOM, nên `scrollHeight` còn là chiều cao cũ. `afterRenderEffect` chạy sau nên cuộn đúng.',
      },
      {
        ask: 'Component vừa được tạo. Ba phần này chạy theo thứ tự nào?',
        answer: '`effect`, `ngAfterViewInit`, `afterRenderEffect`',
        wrong: [
          '`ngAfterViewInit`, `effect`, `afterRenderEffect`',
          '`effect`, `afterRenderEffect`, `ngAfterViewInit`',
          '`ngAfterViewInit`, `afterRenderEffect`, `effect`',
        ],
        why: '`effect` chạy trước khi DOM của component được cập nhật, `ngAfterViewInit` chạy ngay sau đó. `afterRenderEffect` chờ cả app vẽ xong.',
      },
      {
        ask: 'Template hiện cả `messages` và `draft`, còn callback của `afterRenderEffect` chỉ đọc `messages`. Đổi `draft` thì sao?',
        answer: 'Template vẽ lại, callback đứng yên',
        wrong: [
          'Template vẽ lại, rồi callback chạy lại',
          'Callback chạy lại, rồi template vẽ lại',
          'Cả template và callback đều đứng yên',
        ],
        why: 'Callback chỉ chạy lại khi signal nó đã đọc thay đổi. `ngAfterViewChecked` thì chạy sau mọi lần Angular kiểm tra component.',
      },
      {
        ask: 'Callback của `afterRenderEffect` không đọc signal nào. Component vẽ lần đầu, rồi vẽ lại 10 lần nữa. Callback chạy mấy lần?',
        answer: '1 lần',
        wrong: ['0 lần', '10 lần', '11 lần'],
        why: 'Nó luôn chạy một lần sau khi vẽ, rồi chỉ chạy lại khi signal đã đọc thay đổi. Muốn chạy sau mọi lần vẽ thì dùng `afterEveryRender`.',
      },
      {
        ask: 'Có tin mới, nhưng `scrollHeight` đo được vẫn bằng lần trước. Phần nào chạy lại?',
        code: 'afterRenderEffect({\n  earlyRead: () => {\n    this.messages();\n    return this.list().nativeElement.scrollHeight;\n  },\n  write: (height) => this.scrollTo(height()),\n});',
        answer: 'Chỉ `earlyRead`',
        wrong: [
          'Cả `earlyRead` và `write`',
          'Chỉ `write`',
          'Không phần nào chạy lại',
        ],
        why: '`write` nhận kết quả của `earlyRead` dưới dạng signal. Kết quả không đổi thì signal đó không đổi, nên `write` được bỏ qua.',
      },
      {
        ask: 'Hai component A và B đều dùng `afterRenderEffect` với `write` và `read`. Sau một lần vẽ, thứ tự chạy là gì?',
        answer: '`write` A, `write` B, `read` A, `read` B',
        wrong: [
          '`write` A, `read` A, `write` B, `read` B',
          '`read` A, `read` B, `write` A, `write` B',
          '`read` A, `write` A, `read` B, `write` B',
        ],
        why: 'Angular chạy từng bước cho cả app. Đọc và sửa DOM xen kẽ sẽ buộc trình duyệt tính lại bố cục nhiều lần.',
      },
    ],
  },
  animate: {
    checklist: [
      'Bấm "Đóng" ở một thông báo: số trong dữ liệu giảm ngay, số trong DOM giảm sau khoảng 2 giây.',
      'Mở tab Elements của DevTools, bấm "Đóng" và tìm class `leaving` trên thẻ `<li>` trước khi thẻ biến mất.',
      'Trong tab Rendering của DevTools, đặt `prefers-reduced-motion` thành `reduce`, rồi đóng một thông báo: thẻ biến mất ngay.',
      'Trong `14-animate.ts`, đổi `animate.leave="leaving"` thành một class không có trong CSS, đóng thử một thông báo, giải thích kết quả, rồi hoàn tác.',
    ],
    questions: [
      {
        ask: 'Danh sách có 3 thông báo, thẻ `<li>` có `animate.leave` với animation dài 2 giây. Xoá một thông báo khỏi signal, 1 giây sau thì sao?',
        answer: 'Signal có 2 phần tử, DOM có 3 thẻ `<li>`',
        wrong: [
          'Signal có 3 phần tử, DOM có 3 thẻ `<li>`',
          'Signal có 2 phần tử, DOM có 2 thẻ `<li>`',
          'Signal có 3 phần tử, DOM có 2 thẻ `<li>`',
        ],
        why: 'Dữ liệu đổi ngay. Angular chỉ giữ thẻ cũ lại trong DOM tới khi animation chạy xong.',
      },
      {
        ask: 'CSS chỉ có class `fade-out`, nhưng template gõ nhầm thành `animate.leave="fade-ot"`. Xoá phần tử thì sao?',
        answer: 'Thẻ biến mất ngay, không có lỗi nào',
        wrong: [
          'Build báo lỗi vì không tìm thấy class',
          'Thẻ nằm lại trong DOM mãi mãi',
          'Thẻ biến mất sau 4 giây',
        ],
        why: 'Angular thêm class, thấy thẻ không có animation nào thì gỡ luôn. Vì không có báo lỗi, hãy kiểm tra tên class trước khi animation không chạy.',
      },
      {
        ask: '`open()` chuyển thành `false` thì hộp thoại này đóng thế nào?',
        code: '@if (open()) {\n  <div class="backdrop">\n    <div class="dialog" animate.leave="slide-out">...</div>\n  </div>\n}',
        answer: 'Cả hai thẻ biến mất ngay, không có animation',
        wrong: [
          'Thẻ trong trượt ra xong thì cả hai thẻ biến mất',
          'Thẻ ngoài biến mất ngay, thẻ trong trượt ra rồi mới mất',
          'Build báo lỗi vì `animate.leave` nằm sai chỗ',
        ],
        why: '`animate.leave` chỉ chạy trên thẻ mà Angular gỡ trực tiếp, ở đây là `backdrop`. Hãy đặt nó lên thẻ ngoài cùng trong khối `@if`.',
      },
      {
        ask: 'Đoạn này quên gọi `event.animationComplete()`. Thẻ `<li>` bị gỡ khi nào?',
        code: '// <li (animate.leave)="onLeave($event)">\nonLeave(event: AnimationCallbackEvent) {\n  event.target.animate([{ opacity: 0 }], 500);\n}',
        answer: 'Sau 4 giây',
        wrong: [
          'Sau 0,5 giây, khi animation xong',
          'Ngay khi dữ liệu đổi',
          'Không bao giờ',
        ],
        why: 'Angular không biết animation viết bằng JavaScript xong lúc nào, nên chờ bạn báo. Quá `MAX_ANIMATION_TIMEOUT`, mặc định 4000 ms, nó tự gỡ thẻ.',
      },
      {
        ask: 'Một thẻ có `animate.enter="fade-in"`. Animation chạy xong thì class `fade-in` ở đâu?',
        answer: 'Angular đã gỡ nó khỏi thẻ',
        wrong: [
          'Vẫn nằm trên thẻ',
          'Nằm trên thẻ tới khi `animate.leave` bắt đầu',
          'Được gỡ khi component vẽ lại lần sau',
        ],
        why: 'Class chỉ có mặt trong lúc animation chạy. Style cần giữ lại sau đó phải đặt ở class khác.',
      },
      {
        ask: 'Viết unit test cho component có `animate.leave`. Cần thêm gì vào `TestBed` để thẻ bị xoá biến mất ngay?',
        answer: 'Không cần thêm gì',
        wrong: [
          '`provideNoopAnimations()`',
          '`NoopAnimationsModule`',
          '`animationsEnabled: false`',
        ],
        why: '`TestBed` tắt sẵn `animate.enter` và `animate.leave`. Muốn thử animation trong test thì truyền `animationsEnabled: true`.',
      },
    ],
  },
};
