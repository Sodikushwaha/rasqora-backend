const path = require("path");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const uploadDir = require("../config/uploads");

const getCloudinaryConfig = () => ({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
  api_key: process.env.CLOUDINARY_API_KEY?.trim(),
  api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
});

const hasCloudinaryConfig = () =>
  Object.values(getCloudinaryConfig()).every(Boolean);

const isLocalUploadMode =
  process.env.NODE_ENV !== "production" && !hasCloudinaryConfig();

const storage = isLocalUploadMode
  ? multer.diskStorage({
      destination: (_req, _file, callback) => callback(null, uploadDir),
      filename: (_req, file, callback) => {
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        callback(null, uniqueName + path.extname(file.originalname));
      },
    })
  : multer.memoryStorage();

const upload = multer({ storage });

const cloudinaryImageUpload = (folder) => [
  upload.single("image"),
  (req, res, next) => {
    if (!req.file) {
      return next();
    }

    if (isLocalUploadMode) {
      req.file.filename = `/uploads/${req.file.filename}`;
      return next();
    }

    // const config = getCloudinaryConfig();

    // if (!Object.values(config).every(Boolean)) {
    //   console.error("Cloudinary image upload is not configured.");
    //   return res.status(503).json({
    //     message: "Image storage is not configured.",
    //   });
    // }

    // cloudinary.config(config);


        const config = getCloudinaryConfig();

    if (!Object.values(config).every(Boolean)) {
     console.error("Cloudinary image upload is not configured.");
      return res.status(503).json({
        message: "Image storage is not configured.",
      });
    }

    console.log(
      "cloud:", config.cloud_name,
      "| key:", config.api_key,
      "| secret length:", config.api_secret?.length
    );

    cloudinary.config(config);

    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) {
          console.error("========== CLOUDINARY ERROR ==========");
          console.error("Message:", error.message);
          console.error("HTTP Code:", error.http_code);
          console.error("Error Name:", error.name);
          console.error("Full Error:", JSON.stringify(error, null, 2));
          console.error("======================================");

          return res.status(502).json({
            message: "Image upload failed. Please try again.",
          });
        }

        if (!result?.secure_url) {
          console.error("Cloudinary upload returned no secure image URL.");
          return res.status(502).json({
            message: "Image upload failed. Please try again.",
          });
        }

        req.file.filename = result.secure_url;
        req.file.public_id = result.public_id;
        next();
      }
    );

    stream.end(req.file.buffer);
  },
];

module.exports = cloudinaryImageUpload;
