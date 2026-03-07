export interface ZaloEventLog {
  id: string;
  receivedAt: string;
  payload: unknown;
}

export const zaloEvents: ZaloEventLog[] = [];
