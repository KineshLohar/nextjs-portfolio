// src/types/action-response.ts

export type ServerResponse<T> =
  | {
      success: true;
      data: T;
      error: null;
      /** True when the database failed and this is the saved snapshot. */
      isFallback?: true;
    }
  | {
      success: false;
      data: null;
      error: string;
    };