import { Type } from '@angular/core';
import { Lab, LabPage } from '../lab';
import { provideFakeServer } from './fake-server';

/** Mỗi bản có server giả riêng, nên hai cuộc trò chuyện không lẫn vào nhau. */
const page = (loadComponent: () => Promise<Type<unknown>>): LabPage => ({
  routes: async () => [
    { path: '', providers: [provideFakeServer()], loadComponent },
  ],
});

export const CHAT: Lab = {
  path: 'chat',
  title: 'F. Chat thời gian thực',
  goal: 'Làm khung chat với nhân viên hỗ trợ qua WebSocket. Tin hiện ngay khi gửi, mất mạng thì tự kết nối lại, và danh sách không nhảy khi bạn đang đọc tin cũ.',
  uses: [
    '`signal` và `computed` cho kho dữ liệu (bài 1, 2)',
    '`output()` và `model()` cho ô soạn tin (bài 5)',
    '`@if`, `@for` và `track` (bài 6)',
    'RxJS lo việc chờ, signal giữ trạng thái (bài 7)',
    'App không có Zone.js (bài 9)',
    '`inject()`, `InjectionToken` và `DestroyRef` (bài 11)',
    '`afterRenderEffect` (bài 13)',
  ],
  rules: [
    '`types.ts` có sẵn kiểu dữ liệu, các hằng số thời gian, và `ChatStoreContract`, tức là những gì kho dữ liệu cần có. Test chỉ dùng giao diện, không gọi thẳng vào kho.',
    '`my-work/index.ts` phải export `Chat` (component của cả trang) và `STAGES_DONE`. Các file còn lại là gợi ý cách chia, bạn đổi được.',
    'Mở kết nối bằng hàm lấy từ `inject(OPEN_SOCKET)`, mỗi lần gọi là một kết nối mới. Dữ liệu hai chiều là chuỗi JSON theo kiểu `ServerEvent` và `ClientCommand`.',
    'Danh sách tin là phần tử cuộn được, mang `data-testid="messages"`. Mỗi tin bên trong là một phần tử mang `data-testid="message"`, chứa đủ chữ và nút của tin đó.',
    'Ô nhập là `<textarea>` có nhãn `Tin nhắn`. Nút gửi có chữ `Gửi`. Test giả lập phím Enter bằng sự kiện `keydown`.',
    'Trong test không có kích thước thật. Test tự đặt `scrollHeight`, `clientHeight`, `scrollTop` cho danh sách và phát sự kiện `scroll`. Vì vậy hãy cuộn bằng cách gán `scrollTop`: `scrollTo` và `scrollIntoView` không có trong test.',
    'Khung "Server giả" đã đặt sẵn trong `my-work/chat.ts`, bạn giữ nguyên nó. Tab Network không hiện kết nối giả, nên hãy mở "Nhật ký của server" để xem các lệnh bạn đã gửi.',
  ],
  solution: page(() => import('./solution').then((m) => m.Chat)),
  myWork: page(() => import('./my-work').then((m) => m.Chat)),
  stages: [
    {
      title: 'Nhận và gửi tin',
      todo: [
        'Vào trang thì mở một kết nối. Kết nối mở xong thì gửi lệnh `load` với `afterId` là 0 để xin lịch sử.',
        'Lịch sử và tin mới hiện theo `id` tăng dần, kể cả khi tin cũ tới sau tin mới. Bấm `Nạp 200 tin cũ` để thử.',
        'Mỗi tin ghi người gửi (`Bạn` hoặc `Nhân viên`), nội dung, và giờ dạng `09:30`.',
        'Tin nào cũng chỉ hiện một lần, dù server gửi nó nhiều lần. Server giả luôn gửi tin của nhân viên hai lần.',
        'Nhấn Enter hoặc bấm `Gửi` thì gửi lệnh `send` có nội dung tin và một `clientId` mới, rồi ô nhập trống lại. Trình duyệt không chèn thêm dòng trống nào vào ô.',
        'Server lưu tin của bạn rồi gửi nó về bằng `message`, lúc đó tin hiện ra. Ở chặng 2 nó sẽ hiện sớm hơn.',
        'Shift+Enter thì xuống dòng, không gửi. Tin nhiều dòng gửi đi vẫn đủ các dòng.',
        'Ô trống hoặc chỉ có khoảng trắng thì không gửi gì. Khoảng trắng và dòng trống ở hai đầu một tin thì cắt hay giữ đều được.',
        'Enter lúc bộ gõ còn đang ghép chữ (`event.isComposing` là `true`) thì chưa gửi.',
        'Rời trang thì kết nối được đóng. Để thử: sang tab `Đề bài`, quay lại, rồi xem nhật ký của server.',
      ],
      hints: [
        'Socket gọi hàm của bạn từ bên ngoài Angular. Không có Zone.js thì dữ liệu nhận được phải nằm trong signal, màn hình mới đổi (bài 9).',
        '`providedIn: "root"` giữ kho cho tới khi đóng cả ứng dụng, nên rời trang thì kết nối vẫn mở. Bài 11 có cách để một service được tạo và bị huỷ cùng component, và có `DestroyRef` để dọn dẹp.',
        'Cũng có thể bọc socket trong một `Observable`: mở khi subscribe, đóng khi unsubscribe. Khi đó `takeUntilDestroyed` lo phần dọn dẹp.',
        'Gộp tin mới vào các tin đã có theo `clientId`, rồi mới xếp thứ tự.',
        'Angular có sẵn cách nghe riêng phím Enter: `(keydown.enter)`. Nó không chạy khi có giữ thêm Shift.',
        '`crypto.randomUUID()` tạo ra mã không trùng. Hàm này chỉ có khi trang chạy bằng `https` hoặc ở `localhost`.',
      ],
    },
    {
      title: 'Hiện tin ngay khi gửi',
      todo: [
        'Tin vừa gửi hiện ngay ở cuối danh sách với chữ `Đang gửi`, không chờ server.',
        'Nhận được `ack` có `clientId` của tin thì chữ đó đổi thành `Đã gửi`. Tin của bạn có sẵn trong lịch sử cũng là `Đã gửi`.',
        'Server gửi cả `ack` lẫn `message` cho tin của bạn. Cái nào tới trước thì tin vẫn là một dòng, và là `Đã gửi`.',
        'Sau 5 giây (`ACK_TIMEOUT`) chưa có xác nhận thì tin hiện `Chưa gửi được` và nút `Gửi lại`. Các tin khác không bị ảnh hưởng. Chọn `Lưu tin nhưng không xác nhận` để thử.',
        'Bấm `Gửi lại` thì tin về `Đang gửi`, lệnh `send` được gửi lại với `clientId` cũ, và 5 giây được đếm lại từ đầu. Xem nhật ký: server không lưu tin đó lần thứ hai.',
        'Xác nhận tới muộn, khi tin đã hiện `Chưa gửi được`, thì tin vẫn đổi thành `Đã gửi`.',
      ],
      hints: [
        'Hãy giữ riêng tin server đã lưu và tin còn đang chờ. Danh sách trên màn hình là `computed` từ hai nhóm đó (bài 2).',
        '`clientId` có từ trước khi server biết tới tin, nên dùng nó để nhận ra tin của mình trong `ack`, `message` và `history`.',
        'Hai tin có thể cùng chờ, nên mỗi tin cần một đồng hồ riêng.',
      ],
    },
    {
      title: 'Cuộn đúng chỗ',
      todo: [
        'Vào trang thì thấy tin mới nhất, ở cuối danh sách.',
        'Đang ở cuối mà có tin mới thì danh sách tự cuộn để thấy trọn tin đó. Cách cuối tới 40px (`NEAR_END`) vẫn tính là đang ở cuối.',
        'Đang đọc tin cũ ở phía trên mà nhân viên nhắn thì danh sách đứng yên, và hiện một nút ghi số tin mới, ví dụ `2 tin mới`.',
        'Bấm nút đó thì tới cuối danh sách và nút biến mất. Tự cuộn xuống cuối thì nút cũng biến mất.',
        'Tin cũ được nạp thêm không tính là tin mới.',
        'Gửi tin thì luôn về cuối danh sách, dù đang đọc ở đâu. Bấm `Gửi lại` thì cuộn hay đứng yên đều được.',
      ],
      hints: [
        '`afterRenderEffect` chạy khi tin mới đã nằm trong DOM (bài 13). Lúc đó đo chiều cao mới đúng.',
        'Nhưng lúc đó hỏi "người dùng có đang ở cuối không" thì đã muộn, vì tin mới vừa làm danh sách dài ra. Hãy nhớ sẵn câu trả lời từ sự kiện `scroll` trước đó.',
        'Muốn về cuối khi bấm nút hoặc khi gửi tin, chỉ cần đổi signal mà `afterRenderEffect` đang đọc.',
        'Nhớ `id` của tin cuối cùng đã thấy thì tính ra được số tin mới, không cần đếm từng tin.',
      ],
    },
    {
      title: 'Tự kết nối lại',
      todo: [
        'Mất kết nối thì có một dòng `role="status"` chứa chữ `Mất kết nối`. Dòng đó chỉ hết khi đã kết nối lại được.',
        'Kết nối đóng thì chờ 1 giây rồi mở kết nối mới. Lần đó hỏng thì chờ 2 giây, rồi 4, 8, 16, và từ đó mỗi lần 30 giây (`MAX_RETRY_DELAY`). Chọn `Từ chối kết nối mới`, bấm `Ngắt kết nối`, rồi xem giờ trong nhật ký của server.',
        'Đã kết nối lại được thì lần mất sau lại bắt đầu từ 1 giây.',
        'Kết nối lại xong thì gửi `load` với `afterId` là `id` lớn nhất đã nhận, để lấy các tin bị lỡ. Tính cả `id` mới chỉ có trong `ack` hay không đều được.',
        'Tin còn `Đang gửi` được gửi lại qua kết nối mới, với `clientId` cũ và theo thứ tự cũ, và 5 giây chờ xác nhận được đếm lại từ đầu. Tin đã `Chưa gửi được` thì chờ người dùng bấm `Gửi lại`.',
        'Tin gửi lúc chưa có kết nối cũng hiện `Đang gửi`, và được gửi đi khi có kết nối. Console không có lỗi nào.',
        'Khi không có kết nối, 5 giây chờ xác nhận vẫn chạy. Vì vậy tin gửi lúc mất kết nối lâu sẽ thành `Chưa gửi được`, và không tự được gửi đi nữa.',
        'Tin server đã lưu mà `ack` bị mất thì có trong `history` sau khi kết nối lại. Nó vẫn là một dòng, và là `Đã gửi`. Để thử: chọn `Lưu tin nhưng không xác nhận`, gửi một tin, rồi bấm `Ngắt kết nối`.',
        'Rời trang thì mọi việc chờ đều dừng: không có kết nối nào được mở thêm, không còn hẹn giờ nào.',
      ],
      hints: [
        'Khi đóng kết nối lúc rời trang, socket cũng phát `close`. Đừng để nó hẹn thêm một lần kết nối.',
        '`send` của `WebSocket` ném lỗi khi kết nối chưa mở xong, và bỏ dữ liệu mà không báo gì khi đã đóng. Chỉ gọi khi kết nối đang mở.',
        'Nếu đã bọc socket trong `Observable`: `retry` của RxJS 7 nhận `delay` và `resetOnSuccess`.',
        'Nếu dùng `setTimeout`: `DestroyRef` cho biết lúc nào phải dọn (bài 11).',
      ],
    },
    {
      title: 'Thu nhỏ, tin chưa đọc và đang nhập',
      todo: [
        'Vào trang thì khung đang mở. Bấm `Thu nhỏ` thì danh sách tin và ô nhập không còn trên trang, chỉ còn nút `Mở chat`. Kết nối vẫn giữ nguyên. Dòng `Mất kết nối` thì ẩn theo hay vẫn hiện đều được, bản mẫu ẩn nó.',
        'Lúc thu nhỏ, nút `Mở chat` ghi số tin nhân viên gửi mà bạn chưa đọc, ví dụ `Mở chat (2 tin chưa đọc)`, tính cả tin tới trong lúc mất kết nối. Không có thì không ghi số.',
        'Bấm `Mở chat` thì thấy tin mới nhất, và các tin đó được tính là đã đọc.',
        'Chữ đang soạn dở vẫn còn sau khi thu nhỏ rồi mở lại.',
        'Nhận `typing` thì hiện `Nhân viên đang nhập`. Sau 3 giây (`TYPING_TIMEOUT`) không có `typing` mới thì chữ này mất.',
        'Tin của nhân viên tới thì chữ `Nhân viên đang nhập` mất ngay.',
        'Danh sách tin có `role="log"`, để trình đọc màn hình đọc tin mới. Có tin mới, hoặc một tin đổi từ `Đang gửi` sang `Đã gửi`, thì phần tử của các tin đang có không bị tạo lại. Bị tạo lại thì cả lịch sử được đọc lại từ đầu. Để thử: mở danh sách trong tab Elements của DevTools rồi gửi một tin, chỉ những chỗ vừa đổi mới nháy màu.',
      ],
      hints: [
        '`@if` huỷ component nằm trong nó. Thứ gì cần giữ khi thu nhỏ, như kết nối và chữ đang soạn, thì phải nằm ở component bên ngoài.',
        'Thu nhỏ khung cũng là một cách rời khỏi tin mới nhất, nên dùng lại được cách tính số tin mới ở chặng 3.',
        'Không có sự kiện báo nhân viên ngừng nhập. `switchMap` với `timer` bỏ lần chờ cũ mỗi khi có dấu hiệu mới (bài 7).',
        '`track` quyết định phần tử nào được giữ lại (bài 6). Hãy chọn thứ mà tin nào cũng có và không bao giờ đổi, kể cả khi tin còn `Đang gửi`.',
      ],
    },
  ],
};
