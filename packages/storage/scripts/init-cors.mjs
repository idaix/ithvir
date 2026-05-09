import { S3Client, PutBucketCorsCommand } from "@aws-sdk/client-s3";

const client = new S3Client({
  endpoint: "http://localhost:3900",
  region: "garage",
  credentials: {
    accessKeyId: process.env.GARAGE_S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.GARAGE_S3_SECRET_ACCESS_KEY,
  },
  forcePathStyle: true,
});

await client.send(
  new PutBucketCorsCommand({
    Bucket: "ithvir-uploads",
    CORSConfiguration: {
      CORSRules: [
        {
          AllowedHeaders: ["*"],
          AllowedMethods: ["GET", "PUT", "POST", "DELETE", "HEAD"],
          AllowedOrigins: ["*"],
          ExposeHeaders: ["ETag"],
          MaxAgeSeconds: 3000,
        },
      ],
    },
  }),
);
console.log("✅ S3 API CORS rules successfully applied!");
