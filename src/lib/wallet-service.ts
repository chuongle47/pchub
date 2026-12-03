export interface WalletData {
  walletcode: string;
  balance: number;
  currency: string;
}

export interface WalletTransaction {
  code: string;
  sender_wallet_code: string | null;
  receiver_wallet_code: string | null;
  type: 'TRANSFER' | 'DEPOSIT' | 'WITHDRAW' | 'PAYMENT' | 'REFUND' | string;
  amount: number;
  fee: number;
  currency: string;
  description: string;
  date?: string;
  created_at?: string;
}

export interface LinkedWallet {
  id: string;
  type: 'momo' | 'zalopay' | 'nks' | 'vnpay';
  name: string;
  accountInfo?: string;
  accountNumber?: string;
  accountName?: string;
  status?: string;
  connectedAt?: string;
}

export interface WalletResponse {
  success: boolean;
  message?: string;
  data?: any;
  balance?: number;
  currency?: string;
  transactions?: WalletTransaction[];
}

export interface WalletHistoryParams {
  page?: number;
  limit?: number;
  type?: string;
}

export interface WalletTransferParams {
  ruser_id?: string | number;
  to_email?: string;
  to_username?: string;
  to_user_id?: string | number;
  amount: number;
  fee?: number;
  currency?: string;
  description?: string;
  note?: string;
}

const DISABLED_MSG = 'Chức năng ví NKS cũ đã được ngưng để chuyển sang thanh toán trực tiếp qua VNPAY / COD tại PCHub.';

export const WalletService = {
  async getWallet(_token: string, currency: string = 'VND'): Promise<WalletResponse> {
    return {
      success: true,
      balance: 0,
      currency,
      data: { balance: 0, currency },
    };
  },

  async deposit(_token: string, _amount: number, _currency: string = 'VND'): Promise<WalletResponse> {
    return { success: false, message: DISABLED_MSG };
  },

  async withdraw(_token: string, _amount: number, _currency: string = 'VND'): Promise<WalletResponse> {
    return { success: false, message: DISABLED_MSG };
  },

  async getTransactions(_token: string, _params: WalletHistoryParams = {}): Promise<WalletResponse> {
    return { success: true, transactions: [], data: { transactions: [] } };
  },

  async transfer(_token: string, _params: WalletTransferParams): Promise<WalletResponse> {
    return { success: false, message: DISABLED_MSG };
  },
};
