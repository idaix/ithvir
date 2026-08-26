import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the .env file from the server package
const envPath = path.resolve(__dirname, "../../../apps/server/.env");
const envStr = fs.readFileSync(envPath, "utf8");
const env: Record<string, string> = {};
envStr.split("\n").forEach((line) => {
	const [key, ...rest] = line.split("=");
	const val = rest.join("=");
	if (key && val) env[key.trim()] = val.trim();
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
	region: "garage",
	credentials: { accessKeyId, secretAccessKey },
	forcePathStyle: true,
});

async function main() {
	const bucketName = env.GARAGE_S3_BUCKET || "ithvir-uploads";
	await client.send(
		new PutObjectCommand({
			Bucket: bucketName,
			Key: "verification-final.txt",
			Body: "ok-public",
			ContentType: "text/plain",
		}),
	);
	console.log("Uploaded successfully");
}

main();
