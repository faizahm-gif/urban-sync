import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import type { Classifier, ClassifyResult } from "./ai-client.js";

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);

const brickResult: ClassifyResult = {
  category: "brickCeramic",
  confidence: 0.82,
  modelVersion: "zenodo-17447590-yolov11l",
  needsReview: false,
  detections: [{ label: "Brick", category: "brickCeramic", confidence: 0.82, box: [1, 2, 3, 4] }],
};

function post(classify: Classifier | null, body: Buffer, contentType = "image/jpeg") {
  return request(createApp({ aqiService: null, classify }))
    .post("/api/classifications/preview")
    .set("Content-Type", contentType)
    .send(body);
}

describe("POST /api/classifications/preview", () => {
  it("passes the photo to the detector and returns its suggestion", async () => {
    const classify = vi.fn<Classifier>(async () => brickResult);
    const response = await post(classify, jpeg);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(brickResult);
    expect(classify).toHaveBeenCalledWith(jpeg, "image/jpeg");
  });

  it("refuses a file whose bytes are not the image type it claims", async () => {
    const classify = vi.fn<Classifier>(async () => brickResult);
    const response = await post(classify, Buffer.from("<script>alert(1)</script>"));
    expect(response.status).toBe(415);
    expect(classify).not.toHaveBeenCalled();
  });

  it("refuses types other than JPEG, PNG and WebP", async () => {
    expect((await post(async () => brickResult, jpeg, "image/gif")).status).toBe(415);
  });

  it("refuses photos over 10 MB", async () => {
    const huge = Buffer.concat([jpeg, Buffer.alloc(10 * 1024 * 1024)]);
    const response = await post(async () => brickResult, huge);
    expect(response.status).toBe(413);
    expect(response.body.message).toContain("10 MB");
  });

  it("answers 503 when the AI service is not configured or fails", async () => {
    expect((await post(null, jpeg)).status).toBe(503);
    const failing = await post(async () => Promise.reject(new Error("connection refused")), jpeg);
    expect(failing.status).toBe(503);
    expect(failing.body.message).toContain("vision model");
  });
});
