import "dotenv/config";
import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { v2 as cloudinary } from "cloudinary";

type UploadedFile = {
  publicId: string;
  url: string;
  sizeBytes: number;
};

// Pass the file from Multer here after checking the user's workspace access.
export async function uploadFileToCloudinary(file: Express.Multer.File): Promise<UploadedFile> {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error("Set the Cloudinary credentials in server/.env");
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  // Keep the file extension, but generate a new name for every upload.
  const extension = extname(file.originalname).toLowerCase();
  const publicId = `notebook-llm/${randomUUID()}${extension}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { public_id: publicId, resource_type: "raw", type: "authenticated" },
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
