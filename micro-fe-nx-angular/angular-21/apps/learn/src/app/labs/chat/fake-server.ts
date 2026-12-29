import { formatDate } from '@angular/common';
import { Injectable, Provider, inject, signal } from '@angular/core';
import {
  ChatMessage,
  ChatSocket,
  ClientCommand,
  OPEN_SOCKET,
  ServerEvent,
} from './types';

const CONNECT_TIME = 300;
/** Mỗi sự kiện mất chừng này mới tới trình duyệt. */
const LATENCY = 600;
/** Nhân viên nhập trong 5 giây rồi mới trả lời. */
const TYPING_AT = [1_000, 3_000];
const REPLY_AT = 5_000;

const FIRST_ID = 1_001;
const OLD_COUNT = 200;
const MINUTE = 60_000;
const LOG_SIZE = 30;

const SAMPLE: readonly Pick<ChatMessage, 'author' | 'text'>[] = [
  {
    author: 'support',
    text: 'Chào bạn, mình là Lan ở bộ phận hỗ trợ. Mình giúp gì được cho bạn?',
  },
  { author: 'me', text: 'Đơn A1024 của mình tới đâu rồi?' },
  { author: 'support', text: 'Bạn chờ một chút, mình kiểm tra nhé.' },
  {
    author: 'support',
    text: 'Đơn đang ở kho Thủ Đức, dự kiến giao trong hôm nay.',
  },
  { author: 'me', text: 'Cảm ơn bạn.' },
];

const REPLIES = [
  'Mình đã ghi nhận và chuyển cho bộ phận giao hàng.',
  'Bạn gửi giúp mình số điện thoại nhận hàng nhé.',
  'Nếu tới chiều chưa nhận được hàng, bạn nhắn lại cho mình.',
  'Bạn cần mình hỗ trợ thêm gì không?',
];

/** Đầu dây phía trình duyệt, chạy như một `WebSocket`. */
class FakeSocket implements ChatSocket {
  onopen: ChatSocket['onopen'] = null;
  onmessage: ChatSocket['onmessage'] = null;
  onclose: ChatSocket['onclose'] = null;

  /** Đã gửi `load`, nên được nhận tin mới. */
  joined = false;
  private state: 'connecting' | 'open' | 'closed' = 'connecting';

  constructor(
    private readonly receive: (command: ClientCommand) => void,
    private readonly closed: () => void,
  ) {}

  get isOpen(): boolean {
    return this.state === 'open';
  }

  get isConnecting(): boolean {
    return this.state === 'connecting';
  }

  send(data: string): void {
    if (this.isConnecting) {
      throw new DOMException('Kết nối chưa mở xong.', 'InvalidStateError');
    }
    if (this.isOpen) this.receive(JSON.parse(data));
  }

  close(): void {
    if (this.state === 'closed') return;
    this.closed();
    this.shut();
  }

  /** Phía server: nhận kết nối. */
  accept(): void {
    this.state = 'open';
    this.onopen?.(new Event('open'));
  }

  /** Phía server: ngắt kết nối. Sự kiện còn trên đường đi thì mất luôn. */
  shut(): void {
    this.state = 'closed';
    setTimeout(() => this.onclose?.(new CloseEvent('close')));
  }

  /** Phía server: gửi một sự kiện xuống trình duyệt. */
  emit(event: ServerEvent): void {
    const data = JSON.stringify(event);
    setTimeout(() => {
      if (this.isOpen) this.onmessage?.(new MessageEvent('message', { data }));
    }, LATENCY);
  }
}

/** Đóng vai server chat. File này có sẵn, bạn không cần sửa. */
@Injectable()
export class FakeServer {
  /** Việc vừa xảy ra trên server, mới nhất ở đầu. */
  readonly log = signal<readonly string[]>([]);
  readonly refusing = signal(false);
  /** Lưu tin nhận được nhưng không trả lời gì, như khi `ack` bị mất. */
  readonly silent = signal(false);
  readonly hasOldMessages = signal(false);

  private messages: ChatMessage[] = SAMPLE.map((message, i) => ({
    ...message,
    id: FIRST_ID + i,
    clientId: `mau-${i + 1}`,
    time: Date.now() - (60 - i) * MINUTE,
  }));
  private sockets: FakeSocket[] = [];
  private replyTimers: ReturnType<typeof setTimeout>[] = [];
  private replies = 0;

  connect(): ChatSocket {
    const socket: FakeSocket = new FakeSocket(
      (command) => this.handle(socket, command),
      () => this.write('Trình duyệt đóng kết nối'),
    );
    setTimeout(() => {
      if (!socket.isConnecting) return;
      if (this.refusing()) {
        this.write('Từ chối kết nối');
        socket.shut();
      } else {
        this.write('Kết nối mở');
        this.sockets = [...this.sockets.filter((item) => item.isOpen), socket];
        socket.accept();
      }
    }, CONNECT_TIME);
    return socket;
  }

  cut(): void {
    const open = this.sockets.filter((socket) => socket.isOpen);
    if (open.length) this.write('Kết nối bị ngắt');
    for (const socket of open) socket.shut();
  }

  /** Nhân viên nhắn ngay một tin. */
  supportSays(): void {
    const text = REPLIES[this.replies++ % REPLIES.length];
    const message = this.save('support', crypto.randomUUID(), text);
    // Cố ý gửi hai lần: nhiều hệ thống thật chỉ hứa gửi "ít nhất một lần".
    this.broadcast({ type: 'message', message });
    this.broadcast({ type: 'message', message });
  }

  /** Nạp thêm tin cũ, rồi gửi lại cả cuộc trò chuyện. */
  addOldMessages(): void {
    if (this.hasOldMessages()) return;
    this.hasOldMessages.set(true);
    const [first] = this.messages;
    const old = Array.from({ length: OLD_COUNT }, (_, i): ChatMessage => {
      const before = OLD_COUNT - i;
      return {
        id: first.id - before,
        clientId: `cu-${i + 1}`,
        author: i % 2 ? 'support' : 'me',
        text: `Tin cũ số ${i + 1}`,
        time: first.time - before * MINUTE,
      };
    });
    this.messages = [...old, ...this.messages];
    this.write(`Nạp ${OLD_COUNT} tin cũ`);
    this.broadcast({ type: 'history', messages: this.messages });
  }

  private handle(socket: FakeSocket, command: ClientCommand): void {
    switch (command.type) {
      case 'load': {
        const { afterId } = command;
        const messages = this.messages.filter(({ id }) => id > afterId);
        this.write(`load sau id ${afterId}: trả về ${messages.length} tin`);
        socket.joined = true;
        socket.emit({ type: 'history', messages });
        break;
      }
      case 'send':
        this.receive(socket, command.clientId, command.text);
        break;
    }
  }

  private receive(socket: FakeSocket, clientId: string, text: string): void {
    const known = this.messages.find((item) => item.clientId === clientId);
    const message = known ?? this.save('me', clientId, text);
    this.write(
      `send "${text}", clientId ${clientId}: ` +
        (known ? 'đã có, không lưu thêm' : `lưu với id ${message.id}`),
    );
    if (this.silent()) return;

    socket.emit({ type: 'ack', clientId, id: message.id, time: message.time });
    if (known) return;
    this.broadcast({ type: 'message', message });
    this.scheduleReply();
  }

  /** Khách nhắn tiếp trong lúc nhân viên đang nhập thì nhân viên nhập lại từ đầu. */
  private scheduleReply(): void {
    this.replyTimers.forEach((timer) => clearTimeout(timer));
    this.replyTimers = [
      ...TYPING_AT.map((at) =>
        setTimeout(() => this.broadcast({ type: 'typing' }), at),
      ),
      setTimeout(() => this.supportSays(), REPLY_AT),
    ];
  }

  private save(
    author: ChatMessage['author'],
    clientId: string,
    text: string,
  ): ChatMessage {
    const last = this.messages[this.messages.length - 1];
    const id = last.id + 1;
    const message = { id, clientId, author, text, time: Date.now() };
    this.messages = [...this.messages, message];
    return message;
  }

  private broadcast(event: ServerEvent): void {
    for (const socket of this.sockets) if (socket.joined) socket.emit(event);
  }

  private write(text: string): void {
    const line = `${formatDate(Date.now(), 'HH:mm:ss', 'en')} ${text}`;
    this.log.update((lines) => [line, ...lines].slice(0, LOG_SIZE));
  }
}

/** Nơi nào khai báo hàm này thì có một server giả, và một cuộc trò chuyện, riêng. */
export function provideFakeServer(): Provider[] {
  return [
    FakeServer,
    {
      provide: OPEN_SOCKET,
      useFactory: () => {
        const server = inject(FakeServer);
        return () => server.connect();
      },
    },
  ];
}
