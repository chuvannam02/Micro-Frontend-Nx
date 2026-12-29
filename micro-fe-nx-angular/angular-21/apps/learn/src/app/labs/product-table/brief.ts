import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Lab } from '../lab';
import { fakeProductApi } from './fake-api';

export const PRODUCT_TABLE: Lab = {
  path: 'product-table',
  title: 'C. Danh sách lưu trên URL',
  goal: 'Danh sách sản phẩm có tìm kiếm, sắp xếp và phân trang. Mọi lựa chọn nằm trên URL, nên bạn gửi được liên kết, tải lại trang hay bấm Back mà vẫn thấy đúng danh sách.',
  experimental: true,
  uses: [
    '`input` có `transform`, nhận giá trị từ URL (bài 5)',
    '`httpResource` và các trạng thái của nó (bài 8)',
    '`linkedSignal` dạng đầy đủ, có dùng giá trị trước đó (bài 4)',
    'Chờ ngừng gõ: `effect` với `onCleanup` (bài 3), hoặc `toObservable` với `debounceTime` (bài 7)',
    '`inject()` và service có `signal` (bài 11)',
    '`router.navigate` với `queryParams`, giống Angular 13',
  ],
  rules: [
    'URL là nơi duy nhất giữ ba giá trị: `q` là chữ cần tìm, `sort` là cách sắp xếp, `page` là số trang tính từ 1.',
    'Router đã bật `withComponentInputBinding()`: component có `input` trùng tên với một tham số trên URL thì nhận được giá trị của tham số đó.',
    'Danh sách lấy từ `GET /api/products?q=&sort=&page=`. Luôn gửi đủ ba tham số, kể cả giá trị mặc định. Câu trả lời có kiểu `ProductPage`, mỗi trang có `PAGE_SIZE` sản phẩm.',
    'File `fake-api.ts` đóng vai server, nên tab Network không hiện các request này. Hãy xem chúng trong khung "Server giả" ở cuối trang. Khung này đã đặt sẵn trong `my-work/product-table.ts`, bạn giữ nguyên nó.',
    'Test tìm phần tử theo đúng chữ ghi trong đề: nhãn `<label>`, chữ trên nút, `aria-label`, `role` và `data-testid`. Chia file và đặt tên bên trong thế nào là tuỳ bạn, kể cả `my-work/favorites.ts` để sẵn cho chặng 5.',
  ],
  providers: [provideHttpClient(withInterceptors([fakeProductApi]))],
  solution: () => import('./solution').then((m) => m.ProductTable),
  myWork: () => import('./my-work').then((m) => m.ProductTable),
  stages: [
    {
      title: 'URL quyết định danh sách',
      todo: [
        'Mở một địa chỉ, ví dụ `?q=ban&sort=-price&page=2`, thì gửi đúng một request có `q`, `sort`, `page` của địa chỉ đó. Chặng này chưa cần hiện danh sách, bạn xem request trong khung "Server giả".',
        'Tham số thiếu hoặc sai thì dùng mặc định: `q` rỗng, `sort` là `name`, `page` là `1`. `sort` sai khi không có trong `SORT_OPTIONS`. `page` sai khi không phải số nguyên từ 1 trở lên, ví dụ `abc`, `-2`, `1.5`.',
        'Nút `Trang trước` và `Trang sau` đổi `page` trên URL, giữ nguyên `q` và `sort`. URL đổi thì tải trang mới.',
        'Ô chọn `Sắp xếp` có các mục của `SORT_OPTIONS` và luôn hiện đúng mục theo URL, kể cả khi vừa mở trang.',
        'Chọn cách sắp xếp khác thì đổi `sort` trên URL, giữ nguyên `q` và về trang 1.',
        'Giá trị mặc định không nằm trên URL: ở trang 1 thì URL không có `page`, sắp xếp theo tên thì không có `sort`.',
        'Nút Back của trình duyệt đưa về đúng danh sách trước đó.',
      ],
      hints: [
        '`httpResource` tự gửi lại request khi một signal dùng trong đó đổi, và `input` cũng là signal (bài 5 và 8).',
        'Request có `page=undefined`? Khi URL thiếu tham số, Router vẫn gán `undefined` cho `input`, nên giá trị mặc định viết trong `input(...)` bị mất. Giá trị có trên URL thì luôn là chuỗi. Hãy xem lại `transform` ở bài 5.',
        '`router.navigate([], ...)` đổi tham số mà giữ nguyên đường dẫn. Đọc tài liệu của `queryParamsHandling`, và thử cho một tham số giá trị `null`.',
        'Ô `Sắp xếp` hiện sai khi vừa mở trang? `[value]` của `<select>` được gán trước khi `@for` tạo ra các `<option>`. Hãy đánh dấu mục được chọn ở chính `<option>`.',
      ],
    },
    {
      title: 'Đang tải, trang rỗng và hai đầu danh sách',
      todo: [
        'Danh sách là một `<table>`. Mỗi sản phẩm là một `<tr>` có `data-testid="product"`, hiện tên và giá. Giá viết đủ chữ số, ví dụ `590.000 đ`.',
        'Có dòng `Trang 2/5`: trang hiện tại và tổng số trang, tính từ `total`. Trường hợp đặc biệt thì tuỳ bạn. Bản mẫu hiện `Trang 1/1` khi không có kết quả, `Trang 99/5` khi số trang vượt quá, và chỉ `Trang 1` khi chưa có câu trả lời đầu tiên.',
        'Ở trang 1 thì nút `Trang trước` bị khoá (`disabled`). Ở trang cuối thì nút `Trang sau` bị khoá.',
        'Lần tải đầu tiên hiện dòng `Đang tải...` và chưa hiện `Không có sản phẩm nào.`',
        'Trong lúc chờ danh sách khác, các dòng cũ vẫn ở trên bảng và `<table>` có `aria-busy="true"`. Có danh sách mới thì `aria-busy` không còn là `true`.',
        'Không có kết quả thì hiện `Không có sản phẩm nào.` Ví dụ `?q=zzz`. Đang ở trang 1 thì không có nút `Về trang 1`.',
        'Số trang vượt quá trang cuối, ví dụ `?page=99` hoặc `?q=zzz&page=3`, thì cũng hiện câu đó, kèm nút `Về trang 1`. Bấm nút thì về trang 1, giữ nguyên `q` và `sort`.',
      ],
      hints: [
        'URL vừa đổi thì `value()` của `httpResource` về `undefined` ngay, trước khi server trả lời. Vì vậy cần một nơi nhớ danh sách gần nhất.',
        'Hàm `computation` của `linkedSignal` nhận giá trị trước đó ở tham số thứ hai (bài 4).',
        '`isLoading()` cho biết resource có đang tải không (bài 8). Đừng nhầm "chưa có câu trả lời" với "câu trả lời không có sản phẩm nào".',
      ],
    },
    {
      title: 'Tìm kiếm khi đang gõ',
      todo: [
        'Ô `Tìm sản phẩm` hiện ngay chữ vừa gõ. URL chỉ đổi `q` khi đã ngừng gõ 300 ms, giữ nguyên `sort` và về trang 1. Xoá hết chữ thì URL không còn `q`.',
        'Không gõ gì thì ô tìm không được đổi URL. Mở `?page=3`, hoặc bấm một liên kết tới đó, rồi để yên thì vẫn ở trang 3. Gõ thêm rồi xoá về đúng chữ đang có trên URL trong lúc chờ thì cũng vậy.',
        'Tìm kiếm thay mục hiện tại trong lịch sử trình duyệt, không thêm mục mới. Tìm ba lần rồi bấm Back một lần là thoát khỏi cả ba lần tìm.',
        'Câu trả lời của lần tìm cũ về muộn không đè lên kết quả của lần tìm mới. Để thử: server giả trả lời chậm khi chỉ tìm một chữ cái, nên hãy gõ `b`, chờ một chút rồi gõ tiếp thành `ban`.',
        '`q` trên URL đổi từ bên ngoài (nút Back, một liên kết) thì ô hiện chữ trên URL, và chữ còn đang chờ 300 ms bị bỏ. Mở địa chỉ có sẵn `q` thì ô cũng hiện chữ đó.',
        'URL đổi vì chữ đã gõ ở ô này thì không đè lên chữ gõ thêm sau đó. Ví dụ URL vừa thành `?q=ban` mà ô đã là `ban ph`, thì ô vẫn là `ban ph`.',
        'Đang chờ 300 ms mà sang trang khác của ứng dụng thì ở lại trang đó, không bị kéo về danh sách.',
      ],
      hints: [
        'Chữ trong ô là giá trị sửa được, nhưng đổi theo URL khi URL đổi. Đó là việc của `linkedSignal` (bài 4).',
        '`router.navigate` chạy bất đồng bộ. Từ lúc gọi nó tới lúc `input` nhận giá trị mới, người dùng có thể đã gõ thêm. Bạn cần phân biệt URL đổi do ô này gửi đi với URL đổi từ bên ngoài.',
        'Vừa mở trang 3 đã bị đưa về trang 1? `effect` và `toObservable` chạy cả với giá trị đầu tiên, và cả khi ô đổi theo URL.',
        '`linkedSignal` chỉ lo chữ trong ô. Khi `q` đổi từ bên ngoài, lần chờ 300 ms đang chạy cũng phải bị huỷ, nếu không nó sẽ đưa chữ cũ lên URL.',
        'Xem tuỳ chọn `replaceUrl` của `router.navigate`.',
        'Nếu dùng `toObservable`: khi component bị huỷ, nó hoàn thành, và `debounceTime` phát nốt giá trị đang chờ khi nguồn hoàn thành.',
      ],
    },
    {
      title: 'Khi server lỗi',
      todo: [
        'Tải lỗi thì hiện một thông báo có `role="alert"` và nút `Thử lại`. Để thử, đánh dấu ô "Trả lời lỗi cho mọi request" trong khung "Server giả" rồi chuyển trang. Các dòng cũ giữ lại hay ẩn đi đều được.',
        'Bấm `Thử lại` thì gửi lại đúng request vừa lỗi. Tải được thì thông báo và nút biến mất, danh sách hiện ra.',
        'Trong lúc đang lỗi, ô tìm, ô `Sắp xếp` và hai nút chuyển trang vẫn dùng được. Dùng chúng thì tải danh sách mới. Lần tải đầu tiên đã lỗi thì chưa biết tổng số trang, khi đó `Trang sau` vẫn mở.',
      ],
      hints: [
        'Trang hỏng hẳn khi có lỗi? Đọc `value()` của resource đang lỗi sẽ ném ra lỗi, kể cả khi đọc bên trong `computed` hoặc `linkedSignal`. Xem lại `hasValue()` ở bài 8.',
        'Hai nút chuyển trang vẫn cần tổng số trang. Con số của lần tải thành công gần nhất là đủ.',
        '`reload()` gửi lại request với các tham số hiện tại.',
      ],
    },
    {
      title: 'Yêu thích, đổi trước khi server trả lời',
      todo: [
        'Mỗi dòng có một nút với `aria-label` là `Yêu thích` kèm tên sản phẩm, ví dụ `Yêu thích Bàn phím cơ`. `aria-pressed` là `true` khi đang yêu thích, `false` khi không.',
        'Bấm nút thì `aria-pressed` đổi ngay, và gửi `PATCH /api/products/<id>` với nội dung `{ favorite: true }` hoặc `{ favorite: false }`. Lưu xong thì nút giữ nguyên giá trị đó.',
        'Server từ chối thì nút trở về giá trị trước khi bấm, và một phần tử có `role="alert"` hiện `Chưa lưu được` kèm tên sản phẩm.',
        'Nhiều sản phẩm bị từ chối thì hiện đủ tên, gộp một thông báo hay tách riêng đều được. Bấm lại và lưu được sản phẩm nào thì tên của nó không còn trong thông báo.',
        'Sản phẩm đang được lưu thì bấm lại nút của nó không gửi gì và không đổi gì. Nút của sản phẩm khác vẫn dùng được.',
        'Chuyển trang khi đang lưu thì lần lưu vẫn chạy tiếp. Nếu bị từ chối thì vẫn có thông báo kèm tên, dù sản phẩm không còn trên trang.',
        'Giá trị vừa lưu không bị đổi ngược khi danh sách tải lại. Server có thể đọc danh sách trước khi nhận lần lưu, nên danh sách về sau vẫn có thể mang giá trị cũ. Để thử: bấm yêu thích, rồi trong khoảng một giây bấm `Trang sau` và `Trang trước`.',
      ],
      hints: [
        '`httpResource` chỉ dùng để đọc. Gửi `PATCH` bằng `HttpClient` (bài 8).',
        'Thử giữ các lần bấm ở một nơi riêng, theo `id` của sản phẩm, và ưu tiên chúng hơn dữ liệu trong danh sách.',
        'Mỗi sản phẩm đã bấm nằm ở một trong ba trạng thái: đang lưu, đã lưu, bị từ chối. Hãy viết ra nút hiện gì ở từng trạng thái trước khi viết code.',
        'Sửa trực tiếp vào `Map` hoặc mảng trong `signal` thì màn hình không đổi (bài 1).',
      ],
    },
  ],
};
