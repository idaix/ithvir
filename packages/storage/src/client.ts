import { S3Client } from "@aws-sdk/client-s3";
import { getStorageEnv } from "./env";

export const getS3Client = () => {
	const env = getStorageEnv();

	if (!env.GARAGE_S3_ACCESS_KEY_ID || !env.GARAGE_S3_SECRET_ACCESS_KEY) {
		throw new Error(
			"Missing GARAGE_S3_ACCESS_KEY_ID or GARAGE_S3_SECRET_ACCESS_KEY in environment variables",
		);
	}

	return new S3Client({
		endpoint: env.GARAGE_S3_ENDPOINT,
		region: env.GARAGE_S3_REGION,
		credentials: {
			accessKeyId: env.GARAGE_S3_ACCESS_KEY_ID,
			secretAccessKey: env.GARAGE_S3_SECRET_ACCESS_KEY,
		},
		forcePathStyle: true,
		requestChecksumCalculation: "WHEN_REQUIRED",
		responseChecksumValidation: "WHEN_REQUIRED",
	});
};

export const getS3Bucket = () => {
	return getStorageEnv().GARAGE_S3_BUCKET;
};
