import "dotenv/config";
import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { AppError } from "../types/app-errors.js";

const privateFile = { resource_type: "raw", type: "authenticated" } as const;

type UploadedFile = {
  publicId: string;
  url: string;
  sizeBytes: number;
};

function configureCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new AppError(503, "Cloudinary uploads are not configured.");
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });
}

// Pass the file from Multer here after checking the user's workspace access.
export async function uploadFileToCloudinary(file: Express.Multer.File): Promise<UploadedFile> {
  configureCloudinary();

  // Keep the file extension, but generate a new name for every upload.
  const extension = extname(file.originalname).toLowerCase();
  const publicId = `notebook-llm/${randomUUID()}${extension}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { public_id: publicId, ...privateFile },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error("Cloudinary returned no upload details"));

        // The stored URL requires signed access for downloads.
        resolve({
          publicId: result.public_id,
          url: result.secure_url,
          sizeBytes: result.bytes,
        });
      },
    );
    stream.on("error", reject);
    stream.end(file.buffer);
  });
}

// Each Inngest attempt gets a fresh signed URL, kept entirely on the server.
export async function downloadPdf(publicId: string) {
  configureCloudinary();
  const url = cloudinary.utils.private_download_url(publicId, "pdf", {
    ...privateFile,
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Cloudinary download failed (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

// A failed database write should not leave an upload without a source.
export async function removeUploadedFile(publicId: string) {
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, privateFile);
}
