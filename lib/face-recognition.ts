'use client';

import type * as FaceApiTypes from '@vladmandic/face-api';

// Đường dẫn models được host tĩnh trong public/models/face-api
const MODEL_URL = '/models/face-api';

let faceapiInstance: typeof FaceApiTypes | null = null;
let modelsLoadedPromise: Promise<typeof FaceApiTypes | null> | null = null;

/**
 * Tải face-api.js linh hoạt trong trình duyệt (tránh lỗi SSR khi prerender Node.js)
 */
export async function getFaceApi(): Promise<typeof FaceApiTypes | null> {
  if (typeof window === 'undefined') return null;
  if (!faceapiInstance) {
    faceapiInstance = await import('@vladmandic/face-api');
  }
  return faceapiInstance;
}

/**
 * Tải các model cần thiết của face-api.js:
 * 1. TinyFaceDetector: phát hiện khuôn mặt nhẹ, nhanh trên thiết bị di động
 * 2. FaceLandmark68Net: trích xuất 68 điểm đặc trưng để kiểm tra liveness (chớp mắt, nghiêng đầu)
 * 3. FaceRecognitionNet: trích xuất vector 128 chiều đặc trưng khuôn mặt (embedding)
 */
export async function loadFaceApiModels(): Promise<typeof FaceApiTypes | null> {
  if (typeof window === 'undefined') return null;

  if (!modelsLoadedPromise) {
    modelsLoadedPromise = (async () => {
      const faceapi = await getFaceApi();
      if (!faceapi) return null;

      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
      return faceapi;
    })();
  }

  return modelsLoadedPromise;
}

/**
 * Tính khoảng cách Euclidean giữa 2 vector 128 chiều:
 * d = sqrt(sum((a_i - b_i)^2))
 */
export function calculateEuclideanDistance(desc1: number[], desc2: number[]): number {
  if (desc1.length !== desc2.length) return 1.0;
  let sum = 0;
  for (let i = 0; i < desc1.length; i++) {
    const diff = desc1[i] - desc2[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

interface PointLike {
  x: number;
  y: number;
}

/**
 * Tính Eye Aspect Ratio (EAR) để phát hiện chớp mắt (Blink Detection)
 * Dựa trên thuật toán Real-Time Eye Blink Detection (Soukupová & Čech):
 * - Điểm mắt trái: 36, 37, 38, 39, 40, 41
 * - Điểm mắt phải: 42, 43, 44, 45, 46, 47
 * Khi mắt mở bình thường: EAR ~ 0.25 - 0.35
 * Khi chớp mắt: EAR sụt xuống < 0.20
 */
export function calculateEyeAspectRatio(landmarks: { positions: PointLike[] }): {
  leftEar: number;
  rightEar: number;
  avgEar: number;
} {
  const points = landmarks.positions;

  const dist = (p1: PointLike, p2: PointLike) =>
    Math.hypot(p1.x - p2.x, p1.y - p2.y);

  const leftVertical1 = dist(points[37], points[41]);
  const leftVertical2 = dist(points[38], points[40]);
  const leftHorizontal = dist(points[36], points[39]);
  const leftEar = (leftVertical1 + leftVertical2) / (2 * (leftHorizontal || 1));

  const rightVertical1 = dist(points[43], points[47]);
  const rightVertical2 = dist(points[44], points[46]);
  const rightHorizontal = dist(points[42], points[45]);
  const rightEar = (rightVertical1 + rightVertical2) / (2 * (rightHorizontal || 1));

  const avgEar = (leftEar + rightEar) / 2;
  return { leftEar, rightEar, avgEar };
}

/**
 * Tính tỷ lệ quay đầu (Head Yaw Ratio):
 * Mũi (p30), hàm trái (p2), hàm phải (p14)
 * - Nhìn thẳng: ~ 0.50 (sai lệch +- 0.08)
 * - Quay phải: > 0.58 (nới lỏng để dễ pass challenge hơn)
 * - Quay trái: < 0.42
 */
export function calculateHeadYawRatio(landmarks: { positions: PointLike[] }): number {
  const points = landmarks.positions;
  const noseX = points[30].x;
  const leftJawX = points[2].x;
  const rightJawX = points[14].x;

  const jawWidth = rightJawX - leftJawX;
  if (jawWidth <= 0) return 0.5;

  return (noseX - leftJawX) / jawWidth;
}

/**
 * Trích xuất khuôn mặt đơn kèm Landmark và Descriptor từ Video/Canvas/Image.
 * Tối ưu cho nhận diện nhanh và chính xác kể cả khi người dùng đeo kính:
 * - inputSize: 416 (lớn hơn 320) để phân tích chi tiết hơn trên khuôn mặt bị che một phần
 * - scoreThreshold: 0.35 (thấp hơn 0.5) để phát hiện khuôn mặt dễ hơn trong điều kiện
 *   ánh sáng thay đổi, kính mắt, hoặc góc nghiêng nhẹ
 */
export async function detectFaceWithDescriptor(
  input: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement
) {
  const faceapi = await loadFaceApiModels();
  if (!faceapi) return null;

  const options = new faceapi.TinyFaceDetectorOptions({
    inputSize: 416,
    scoreThreshold: 0.35,
  });

  const detection = await faceapi
    .detectSingleFace(input, options)
    .withFaceLandmarks()
    .withFaceDescriptor();

  return detection;
}

/**
 * Tính trung bình của nhiều vector descriptor 128 chiều.
 * Giúp tạo ra vector đại diện ổn định hơn khi enrollment hoặc khi check-in.
 * Đặc biệt quan trọng khi người dùng đeo kính - nhiều frame giúp trung bình hóa
 * sự biến động giữa các frame do phản chiếu ánh sáng qua gọng kính.
 * @param descriptors Mảng các Float32Array hoặc number[]
 * @returns Vector trung bình dạng number[]
 */
export function averageDescriptors(descriptors: (Float32Array | number[])[]): number[] {
  if (descriptors.length === 0) return new Array(128).fill(0);
  const avg = new Array(128).fill(0);
  for (const d of descriptors) {
    for (let i = 0; i < 128; i++) {
      avg[i] += d[i];
    }
  }
  return avg.map((v) => v / descriptors.length);
}

export type LivenessChallengeType = 'blink' | 'turn_right' | 'turn_left' | 'smile';

export interface LivenessState {
  currentChallenge: LivenessChallengeType;
  promptText: string;
  isCompleted: boolean;
  progress: number;
}
