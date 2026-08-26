import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PutBucketPolicyCommand, S3Client } from "@aws-sdk/client-s3";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the .env file from the server package
const envPath = path.resolve(__dirname, "../../../apps/server/.env");
if (!fs.existsSync(envPath)) {
	console.error("Missing .env at", envPath);
	process.exit(1);
}

const envLines = fs.readFileSync(envPath, "utf-8").split("\n");
const env: Record<string, string> = {};
envLines.forEach((line) => {
	const [key, ...value] = line.split("=");
	if (key && value) {
		env[key.trim()] = value.join("=").trim();
	}
});

const accessKeyId = env.GARAGE_S3_ACCESS_KEY_ID;
const secretAccessKey = env.GARAGE_S3_SECRET_ACCESS_KEY;
if (!accessKeyId || !secretAccessKey) {
	console.error(
		"Missing GARAGE_S3_ACCESS_KEY_ID or GARAGE_S3_SECRET_ACCESS_KEY in .env",
	);
	process.exit(1);
}

const client = new S3Client({
	endpoint: env.GARAGE_S3_ENDPOINT || "http://localhost:3900",
	region: env.GARAGE_S3_REGION || "garage",
	credentials: { accessKeyId, secretAccessKey },
	forcePathStyle: true,
});

const bucketName = env.GARAGE_S3_BUCKET || "ithvir-uploads";

const policy = {
	Version: "2012-10-17",
	Statement: [
		{
			Sid: "PublicReadGetObject",
			Effect: "Allow",
			Principal: "*",
			Action: ["s3:GetObject"],
			Resource: [`arn:aws:s3:::${bucketName}/*`],
		},
	],
};

const main = async () => {
	console.log(`Setting public read policy for bucket: ${bucketName}`);
	try {
		await client.send(
			new PutBucketPolicyCommand({
				Bucket: bucketName,
				Policy: JSON.stringify(policy),
			}),
		);
		console.log("✅ Bucket policy updated successfully");
	} catch (error) {
		console.error("❌ Failed to set bucket policy:", error);
		process.exit(1);
	}
};

main();
