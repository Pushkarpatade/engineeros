import { PutObjectCommand } from "@aws-sdk/client-s3"
import { s3 } from "../config/s3.js"
import fs from "fs/promises"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const localUploadsDir = path.resolve(__dirname, "../../../uploads")

export const uploadToS3 = async (filename, buffer, contentType) => {
    if (s3 && process.env.AWS_BUCKET_NAME) {
        await s3.send(
            new PutObjectCommand({
                Bucket: process.env.AWS_BUCKET_NAME,
                Body: buffer,
                Key: filename,
                ContentType: contentType
            })
        )
        return filename
    }

    // ₹0 Local Disk Fallback
    await fs.mkdir(localUploadsDir, { recursive: true })
    await fs.writeFile(path.join(localUploadsDir, filename), buffer)
    return filename
}
