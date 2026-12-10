export type UploadedFile = {
  id: string;
  name: string;
  size: number;
  contentType: string;
};

export type UploadResult =
  | { file: UploadedFile }
  /** `invalid`: isi berkas tidak cocok dengan jenisnya; `failed`: gangguan jaringan atau server; `cancelled`: dibatalkan lewat `signal`. */
  | { file: null; reason: "invalid" | "failed" | "cancelled" };

export type UploadOptions = {
  /** Dipanggil dengan persentase 0–100 selama berkas dikirim. */
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
};

export const INVALID_FILE_MESSAGE =
  "Isi berkas tidak sesuai dengan jenisnya. Pilih berkas lain.";

/** Unggahan dianggap gagal bila tidak ada byte terkirim selama ini. */
const STALL_TIMEOUT_MS = 30_000;
/** Sisa persentase dipakai untuk verifikasi berkas di server. */
const SENT_PERCENT = 95;

function putWithProgress(
  url: string,
  headers: Record<string, string>,
  file: File,
  { onProgress, signal }: UploadOptions,
): Promise<"ok" | "failed" | "cancelled"> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    let stalled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const watch = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        stalled = true;
        xhr.abort();
      }, STALL_TIMEOUT_MS);
    };
    const abort = () => xhr.abort();
    const finish = (result: "ok" | "failed" | "cancelled") => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      resolve(result);
    };

    xhr.upload.onprogress = (event) => {
      watch();
      if (event.lengthComputable && event.total > 0)
        onProgress?.((event.loaded / event.total) * SENT_PERCENT);
    };
    xhr.onload = () =>
      finish(xhr.status >= 200 && xhr.status < 300 ? "ok" : "failed");
    xhr.onerror = () => finish("failed");
    xhr.onabort = () => finish(stalled ? "failed" : "cancelled");

    xhr.open("PUT", url);
    for (const [name, value] of Object.entries(headers))
      xhr.setRequestHeader(name, value);
    signal?.addEventListener("abort", abort);
    watch();
    xhr.send(file);
  });
}

/** Upload berkas ke storage privat lewat URL sementara (/api/files); membedakan berkas yang ditolak dari gangguan unggah. */
export async function uploadFileWithReason(
  file: File,
  options: UploadOptions = {},
): Promise<UploadResult> {
  const { onProgress, signal } = options;
  const failed = { file: null, reason: "failed" } as const;
  const cancelled = { file: null, reason: "cancelled" } as const;
  try {
    onProgress?.(0);
    const response = await fetch("/api/files", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: file.name,
        contentType: file.type,
        size: file.size,
      }),
      signal,
    });
    if (!response.ok) return failed;
    const { file: created, upload } = (await response.json()) as {
      file: UploadedFile;
      upload: { url: string; headers: Record<string, string> };
    };
    const put = await putWithProgress(
      upload.url,
      upload.headers,
      file,
      options,
    );
    if (put !== "ok") return put === "cancelled" ? cancelled : failed;
    const complete = await fetch(`/api/files/${created.id}/complete`, {
      method: "POST",
      signal,
    });
    if (complete.ok) {
      onProgress?.(100);
      return { file: created };
    }
    return complete.status === 400 ? { file: null, reason: "invalid" } : failed;
  } catch {
    return signal?.aborted ? cancelled : failed;
  }
}
