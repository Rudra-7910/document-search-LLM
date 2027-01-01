import multer from "multer";

// Read one multipart field named "file" into req.file.buffer without writing to disk.
export const uploadFile = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 1,
    fileSize: 10 * 1024 * 1024, // 10 MB per upload
  },
}).single("file");
