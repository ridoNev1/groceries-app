// Foto produk di MinIO (S3). Bucket dibuat otomatis dengan akses baca publik untuk prefix produk/.
import { S3Client, PutObjectCommand, HeadBucketCommand, CreateBucketCommand, PutBucketPolicyCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

const bucket = () => process.env.S3_BUCKET ?? "grocery";

let client: S3Client | null = null;
const s3 = () =>
  (client ??= new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    region: "us-east-1",
    forcePathStyle: true,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY!, secretAccessKey: process.env.S3_SECRET_KEY! },
  }));

export async function siapkanBucket() {
  try {
    await s3().send(new HeadBucketCommand({ Bucket: bucket() }));
  } catch {
    await s3().send(new CreateBucketCommand({ Bucket: bucket() }));
  }
  const policy = {
    Version: "2012-10-17",
    Statement: [{ Effect: "Allow", Principal: { AWS: ["*"] }, Action: ["s3:GetObject"], Resource: [`arn:aws:s3:::${bucket()}/produk/*`] }],
  };
  await s3().send(new PutBucketPolicyCommand({ Bucket: bucket(), Policy: JSON.stringify(policy) }));
}

const EKSTENSI: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const tipeFotoDiizinkan = (mime: string) => mime in EKSTENSI;

export async function unggahFoto(isi: Buffer, mime: string): Promise<string> {
  const key = `produk/${randomUUID()}.${EKSTENSI[mime]}`;
  await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: isi, ContentType: mime, CacheControl: "public, max-age=31536000, immutable" }));
  return `${process.env.MEDIA_PUBLIC_URL}/${key}`;
}
