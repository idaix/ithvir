import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getS3Bucket, getS3Client } from "./client";

/**
 * Generates a presigned URL that allows a client (e.g., a browser) to upload a file directly to Garage S3.
 *
 * @param key The destination path/filename in the bucket
 * @param contentType The MIME type of the file to be uploaded
 * @param expiresIn Time in seconds until the URL expires (default: 900s / 15m)
 * @returns The presigned URL
 */
export const generateUploadUrl = async (
	key: string,
	contentType: string,
	expiresIn = 900,
) => {
	const client = getS3Client();
	const bucket = getS3Bucket();

	const command = new PutObjectCommand({
		Bucket: bucket,
		Key: key,
		ContentType: contentType,
	});

	return getSignedUrl(client, command, {
		expiresIn,
		signableHeaders: new Set(["content-type"]),
	});
};

/**
 * Generates a presigned URL to securely download or view a private file.
 *
 * @param key The path/filename in the bucket
 * @param expiresIn Time in seconds until the URL expires (default: 900s / 15m)
 * @returns The presigned URL
 */
export const generateDownloadUrl = async (key: string, expiresIn = 900) => {
	const client = getS3Client();
	const bucket = getS3Bucket();

	const command = new GetObjectCommand({
		Bucket: bucket,
		Key: key,
	});

	return getSignedUrl(client, command, { expiresIn });
};
