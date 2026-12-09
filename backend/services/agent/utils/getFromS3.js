import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { s3 } from "../config/s3.js"
import { GetObjectCommand } from "@aws-sdk/client-s3"

export const getFromS3 = async (filename, expiresIn = 600) => {
    if (s3 && process.env.AWS_BUCKET_NAME) {
        return await getSignedUrl(
            s3,
            new GetObjectCommand({
                Bucket: process.env.AWS_BUCKET_NAME,
                Key: filename
            }),
            { expiresIn }
        )
    }

    // ₹0 Local / Render Static File Fallback
    const baseUrl = process.env.PUBLIC_BACKEND_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 8000}`
    return `${baseUrl}/uploads/${encodeURIComponent(filename)}`
}
