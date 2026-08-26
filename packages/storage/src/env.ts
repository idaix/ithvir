import { z } from "zod";

const envSchema = z.object({
	GARAGE_S3_ENDPOINT: z.string().url(),
	GARAGE_S3_REGION: z.string().default("garage"),
	GARAGE_S3_BUCKET: z.string(),
	GARAGE_S3_PUBLIC_URL: z.string().url().optional(),
	GARAGE_S3_ACCESS_KEY_ID: z.string().optional(),
	GARAGE_S3_SECRET_ACCESS_KEY: z.string().optional(),
});

export const getStorageEnv = () => {
	const parsed = envSchema.safeParse(process.env);
	if (!parsed.success) {
		console.error(
			"❌ Invalid Storage S3 environment variables:",
			parsed.error.flatten().fieldErrors,
		);
		throw new Error("Invalid Storage S3 environment variables");
	}
	return parsed.data;
};
