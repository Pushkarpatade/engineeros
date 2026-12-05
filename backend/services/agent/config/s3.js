import { S3Client } from "@aws-sdk/client-s3"

let s3Client = null

if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_KEY && process.env.AWS_BUCKET_NAME) {
    s3Client = new S3Client({
        region: process.env.AWS_REGION || "ap-south-1",
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_KEY
        }
    })
}

export const s3 = s3Client
