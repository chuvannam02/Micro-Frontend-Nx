import { Injectable, Signal, computed } from '@angular/core';
import { ChatLine, ChatStoreContract, ConnectionStatus } from '../types';

@Injectable()
export class ChatStore implements ChatStoreContract {
  readonly lines: Signal<readonly ChatLine[]> = computed(() => {
    throw new Error('Chặng 1 chưa làm');
  });
  readonly following: Signal<boolean> = computed(() => {
    throw new Error('Chặng 3 chưa làm');
  });
  readonly unread: Signal<number> = computed(() => {
    throw new Error('Chặng 3 chưa làm');
  });
  readonly connection: Signal<ConnectionStatus> = computed(() => {
    throw new Error('Chặng 4 chưa làm');
  });
  readonly supportTyping: Signal<boolean> = computed(() => {
    throw new Error('Chặng 5 chưa làm');
  });

  send(): void {
    throw new Error('Chặng 1 chưa làm');
  }

  resend(): void {
    throw new Error('Chặng 2 chưa làm');
  }

  follow(): void {
    throw new Error('Chặng 3 chưa làm');
  }
}
