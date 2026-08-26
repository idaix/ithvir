import {
	DeleteObjectCommand,
	ListObjectsV2Command,
	PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getS3Bucket, getS3Client } from "./client";

/**
 * Uploads a buffer directly from the server to Garage S3.
 *
 * @param key The destination path/filename in the bucket
 * @param buffer The file data as a Buffer
 * @param contentType The MIME type of the file
 */
export const uploadBuffer = async (
	key: string,
	buffer: Buffer,
	contentType: string,
) => {
	const client = getS3Client();
	const bucket = getS3Bucket();

	const command = new PutObjectCommand({
		Bucket: bucket,
		Key: key,
		Body: buffer,
		ContentType: contentType,
	});

	const response = await client.send(command);
	return response;
};

/**
 * Deletes an object from the bucket.
 *
 * @param key The path/filename of the object to delete
 */
export const deleteObject = async (key: string) => {
	const client = getS3Client();
	const bucket = getS3Bucket();

	const command = new DeleteObjectCommand({
		Bucket: bucket,
		Key: key,
	});

	const response = await client.send(command);
	return response;
};

/**
 * Lists objects in the bucket, optionally filtered by a prefix.
 *
 * @param prefix An optional prefix to filter objects by (e.g., "users/avatars/")
 */
export const listObjects = async (prefix?: string) => {
	const client = getS3Client();
	const bucket = getS3Bucket();

	const command = new ListObjectsV2Command({
		Bucket: bucket,
		Prefix: prefix,
	});

	const response = await client.send(command);
	return response.Contents || [];
};
