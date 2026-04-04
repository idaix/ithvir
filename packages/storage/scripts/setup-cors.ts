import { S3Client, PutBucketCorsCommand } from "@aws-sdk/client-s3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the .env file from the server package
const envPath = path.resolve(__dirname, "../../../apps/server/.env");
if (!fs.existsSync(envPath)) {
  console.error("Missing .env at", envPath);
  process.exit(1);
}

const envStr = fs.readFileSync(envPath, "utf8");
const env: Record<string, string> = {};
envStr.split("\n").forEach((line) => {
  const [key, ...rest] = line.split("=");
  const val = rest.join("=");
  if (key && val) env[key.trim()] = val.trim();
});

const client = new S3Client({
  endpoint: env.GARAGE_S3_ENDPOINT || "http://localhost:3900",
  region: "garage",
  credentials: {
      accessKeyId: env.GARAGE_S3_ACCESS_KEY_ID,
      secretAccessKey: env.GARAGE_S3_SECRET_ACCESS_KEY,
  },
  forcePathStyle: true,
});

async function main() {
  const bucketName = env.GARAGE_S3_BUCKET || "ithvir-uploads";
  console.log(`Setting CORS for bucket: ${bucketName}`);
  const command = new PutBucketCorsCommand({
    Bucket: bucketName,
    CORSConfiguration: {
      CORSRules: [
        {
          AllowedHeaders: ["*"],
          AllowedMethods: ["PUT", "POST", "GET", "HEAD", "OPTIONS"],
          AllowedOrigins: ["*"],
          ExposeHeaders: ["ETag"],
          MaxAgeSeconds: 3000
        }
      ]
    }
  });

  try {
    await client.send(command);
    console.log("✅ CORS updated successfully");
  } catch(e) {
    console.error("❌ Failed to set CORS:", e);
  }
}

main();
