import multer from "multer";
import type { RequestHandler } from "express";
import { AppError } from "../types/app-errors.js";

// Read one multipart field named "file" into req.file.buffer without writing to disk.
export const uploadFile = multer({
  storage: multer.memoryStorage(),
  defParamCharset: "utf8", // Keep Hindi and other Unicode filenames intact.
  limits: {
    files: 1,
    fields: 2, // notebookId and optional title
    fieldSize: 4096,
    fileSize: 10 * 1024 * 1024, // 10 MB per upload
  },
}).single("file");

// Multer also reads the notebookId that requireImportAccess needs.
export const uploadPdf: RequestHandler = (req, res, next) => {
  uploadFile(req, res, (error) => {
    if (error?.code === "LIMIT_FILE_SIZE") {
      return next(new AppError(413, "The PDF must be 10 MB or smaller."));
    }
    if (error || !req.file) {
      return next(new AppError(400, "Choose one PDF in the file field."));
    }

    const { originalname, mimetype, buffer } = req.file;
    const isPdf = buffer.subarray(0, 5).toString() === "%PDF-";
    if (!isPdf || !originalname.toLowerCase().endsWith(".pdf") || mimetype !== "application/pdf") {
      return next(new AppError(400, "Choose a valid PDF file."));
    }
    next();
  });
};
