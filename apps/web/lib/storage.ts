import { createHash, createHmac } from "node:crypto";

export interface StorageProvider {
  put(params: { key: string; body: Buffer; contentType: string }): Promise<string>;
  delete(key: string): Promise<void>;
  publicUrl(key: string): string;
}

export type SupportedImageFormat = {
  ext: "png" | "jpg" | "webp";
  mime: "image/png" | "image/jpeg" | "image/webp";
};

/**
 * Validates image file signature (magic bytes) rather than trusting client-supplied MIME type.
 */
export function detectImageFormat(buffer: Buffer): SupportedImageFormat | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  // WebP: RIFF .... WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

export function isValidBusinessLogoKey(key: string, businessId: string): boolean {
  const escaped = businessId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^logos/${escaped}-[a-zA-Z0-9-]+\\.(png|jpg|webp)$`).test(key);
}

function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

function signR2Request(params: {
  method: "PUT" | "DELETE";
  endpoint: string;
  bucket: string;
  key: string;
  accessKey: string;
  secretKey: string;
  payloadHash: string;
  contentType?: string;
}): { url: string; headers: Record<string, string> } {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";

  const baseEndpoint = params.endpoint.replace(/\/+$/, "");
  const urlObj = new URL(`${baseEndpoint}/${params.bucket}/${params.key}`);
  const host = urlObj.host;
  const canonicalUri = urlObj.pathname;

  const signedHeadersMap: Record<string, string> = {
    host,
    "x-amz-content-sha256": params.payloadHash,
    "x-amz-date": amzDate,
  };
  if (params.contentType) {
    signedHeadersMap["content-type"] = params.contentType;
  }

  const sortedHeaderKeys = Object.keys(signedHeadersMap).sort();
  const canonicalHeaders = sortedHeaderKeys
    .map((k) => `${k}:${signedHeadersMap[k]}\n`)
    .join("");
  const signedHeaders = sortedHeaderKeys.join(";");

  const canonicalRequest = [
    params.method,
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${params.secretKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${params.accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const headers: Record<string, string> = {
    "x-amz-date": amzDate,
    "x-amz-content-sha256": params.payloadHash,
    Authorization: authorization,
  };
  if (params.contentType) {
    headers["Content-Type"] = params.contentType;
  }

  return { url: urlObj.toString(), headers };
}

class R2StorageProvider implements StorageProvider {
  private readonly bucket: string;
  private readonly endpoint: string;
  private readonly accessKey: string;
  private readonly secretKey: string;
  private readonly basePublicUrl: string;

  constructor() {
    this.bucket = process.env.STORAGE_BUCKET ?? "";
    this.endpoint = process.env.STORAGE_ENDPOINT ?? "";
    this.accessKey = process.env.STORAGE_ACCESS_KEY ?? "";
    this.secretKey = process.env.STORAGE_SECRET_KEY ?? "";
    this.basePublicUrl = (process.env.STORAGE_PUBLIC_BASE_URL ?? "").replace(/\/+$/, "");
  }

  private assertConfigured() {
    if (!this.bucket || !this.endpoint || !this.accessKey || !this.secretKey) {
      throw new Error(
        "Cloudflare R2 não configurado (STORAGE_BUCKET, STORAGE_ENDPOINT, STORAGE_ACCESS_KEY, STORAGE_SECRET_KEY).",
      );
    }
  }

  async put(params: { key: string; body: Buffer; contentType: string }): Promise<string> {
    this.assertConfigured();
    const signed = signR2Request({
      method: "PUT",
      endpoint: this.endpoint,
      bucket: this.bucket,
      key: params.key,
      accessKey: this.accessKey,
      secretKey: this.secretKey,
      payloadHash: sha256Hex(params.body),
      contentType: params.contentType,
    });

    const res = await fetch(signed.url, {
      method: "PUT",
      headers: signed.headers,
      body: new Uint8Array(params.body),
    });

    if (!res.ok) {
      const msg = await res.text().catch(() => "");
      throw new Error(`Falha ao enviar arquivo para o R2 (${res.status}): ${msg}`);
    }

    return params.key;
  }

  async delete(key: string): Promise<void> {
    if (!key) return;
    this.assertConfigured();
    const signed = signR2Request({
      method: "DELETE",
      endpoint: this.endpoint,
      bucket: this.bucket,
      key,
      accessKey: this.accessKey,
      secretKey: this.secretKey,
      payloadHash: sha256Hex(""),
    });

    const res = await fetch(signed.url, {
      method: "DELETE",
      headers: signed.headers,
    });

    if (!res.ok && res.status !== 404) {
      const msg = await res.text().catch(() => "");
      throw new Error(`Falha ao remover arquivo no R2 (${res.status}): ${msg}`);
    }
  }

  publicUrl(key: string): string {
    if (!this.basePublicUrl) return `/${key}`;
    return `${this.basePublicUrl}/${key.replace(/^\/+/, "")}`;
  }
}

let cachedProvider: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (!cachedProvider) {
    cachedProvider = new R2StorageProvider();
  }
  return cachedProvider;
}

export function resolveLogoUrl(logoKey: string | null | undefined): string | null {
  if (!logoKey) return null;
  if (logoKey.startsWith("http://") || logoKey.startsWith("https://") || logoKey.startsWith("/")) {
    return logoKey;
  }
  return getStorageProvider().publicUrl(logoKey);
}
