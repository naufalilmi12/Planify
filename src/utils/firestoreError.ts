import { auth } from '@/src/config/firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser ?? null;

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };

  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function mapRawFirebaseErrorText(raw: string, fallback: string): string {
  const lower = raw.toLowerCase();

  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return 'Akses ditolak. Pastikan akun Anda sudah terverifikasi dan Anda memiliki izin atas data ini.';
  }
  if (lower.includes('unauthenticated') || lower.includes('auth/user-token-expired')) {
    return 'Sesi masuk Anda telah berakhir. Silakan masuk kembali.';
  }
  if (
    lower.includes('unavailable') ||
    lower.includes('network') ||
    lower.includes('offline') ||
    lower.includes('failed to get document because the client is offline')
  ) {
    return 'Koneksi sedang terganggu atau offline. Periksa jaringan internet Anda lalu coba lagi.';
  }
  if (lower.includes('deadline-exceeded') || lower.includes('timeout')) {
    return 'Permintaan memakan waktu terlalu lama. Silakan coba lagi.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Batas permintaan tercapai sementara. Tunggu beberapa saat lalu coba lagi.';
  }
  if (lower.includes('not-found') || lower.includes('no document to update')) {
    return 'Data yang dimaksud tidak ditemukan atau sudah dihapus.';
  }
  if (lower.includes('already-exists')) {
    return 'Data yang sama sudah tersedia.';
  }
  if (lower.includes('failed-precondition') || lower.includes('requires an index')) {
    return 'Konfigurasi data sedang disiapkan. Silakan coba beberapa saat lagi.';
  }
  if (lower.includes('invalid-argument')) {
    return 'Format data tidak valid. Periksa kembali isian Anda.';
  }

  return fallback;
}

export function getUserFriendlyErrorMessage(
  error: unknown,
  fallback = 'Terjadi kendala saat memproses data. Periksa koneksi internet Anda lalu coba lagi.'
): string {
  if (!error) return fallback;

  const raw =
    typeof error === 'string'
      ? error.trim()
      : error instanceof Error
        ? error.message.trim()
        : typeof (error as { message?: unknown }).message === 'string'
          ? String((error as { message?: unknown }).message).trim()
          : '';

  if (!raw) return fallback;

  if (raw.startsWith('{') && raw.includes('"authInfo"')) {
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      const inner = typeof parsed.error === 'string' ? parsed.error : '';
      return mapRawFirebaseErrorText(inner, fallback);
    } catch {
      return fallback;
    }
  }

  const lower = raw.toLowerCase();
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions') ||
    lower.includes('unauthenticated') ||
    lower.includes('unavailable') ||
    lower.includes('failed-precondition') ||
    lower.includes('deadline-exceeded') ||
    lower.includes('resource-exhausted') ||
    lower.includes('not-found') ||
    lower.includes('firebase:') ||
    lower.includes('firestore')
  ) {
    return mapRawFirebaseErrorText(raw, fallback);
  }

  return raw;
}
