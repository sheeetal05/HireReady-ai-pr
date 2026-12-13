import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export const DEFAULT_ATTENTION_THRESHOLDS = {
  sustainedGazeMs: 4000, // 4s sustained off-screen gaze or sharp head turn
  faceLossMs: 4000,      // 4s continuous no-face before flagging visibility loss
  multiFaceMs: 2500,     // 2.5s continuous multiple faces
  eventCooldownMs: 12000,
  yawThresholdDeg: 26,
  pitchThresholdDeg: 22,
  gazeBlendThreshold: 0.62,
};

let cachedLandmarkerPromise = null;

export async function getFaceLandmarker() {
  if (cachedLandmarkerPromise) return cachedLandmarkerPromise;

  cachedLandmarkerPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
    const modelAssetPath =
      'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

    try {
      return await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numFaces: 2,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      });
    } catch {
      return await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numFaces: 2,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      });
    }
  })().catch((err) => {
    cachedLandmarkerPromise = null;
    throw err;
  });

  return cachedLandmarkerPromise;
}

function extractHeadAnglesFromMatrix(matrixData) {
  if (!matrixData || matrixData.length < 12) {
    return { yawDeg: 0, pitchDeg: 0 };
  }
  // Column-major / row-major 4x4 rotation submatrix approximation for yaw & pitch
  const m02 = matrixData[2];
  const m12 = matrixData[6];
  const m22 = matrixData[10];
  const yawRad = Math.atan2(m02, m22);
  const pitchRad = Math.atan2(-m12, Math.sqrt(m02 * m02 + m22 * m22));
  return {
    yawDeg: Math.abs((yawRad * 180) / Math.PI),
    pitchDeg: Math.abs((pitchRad * 180) / Math.PI),
  };
}

function getBlendshapeScore(categories, name) {
  const hit = categories?.find((c) => c.categoryName === name);
  return hit ? hit.score : 0;
}

export function analyzeLandmarkerResult(result, thresholds = DEFAULT_ATTENTION_THRESHOLDS) {
  const faces = result?.faceLandmarks || [];
  const faceCount = faces.length;

  if (faceCount === 0) {
    return {
      faceStatus: 'Not Detected',
      faceCount: 0,
      inFrame: false,
      gazeDeviated: false,
      detail: 'No face visible in camera frame',
    };
  }

  if (faceCount > 1) {
    return {
      faceStatus: 'Multiple Faces',
      faceCount,
      inFrame: true,
      gazeDeviated: true,
      detail: `${faceCount} faces detected in camera frame`,
    };
  }

  // Check face bounding box framing
  const pts = faces[0];
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;
  for (let i = 0; i < pts.length; i += 4) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const wellFramed = centerX > 0.14 && centerX < 0.86 && centerY > 0.12 && centerY < 0.88;

  // Head orientation check
  const matrix = result?.facialTransformationMatrixes?.[0]?.data;
  const { yawDeg, pitchDeg } = extractHeadAnglesFromMatrix(matrix);
  const headTurned = yawDeg > thresholds.yawThresholdDeg || pitchDeg > thresholds.pitchThresholdDeg;

  // Eye gaze blendshapes check
  const cats = result?.faceBlendshapes?.[0]?.categories || [];
  const lookOutL = getBlendshapeScore(cats, 'eyeLookOutLeft');
  const lookInL = getBlendshapeScore(cats, 'eyeLookInLeft');
  const lookOutR = getBlendshapeScore(cats, 'eyeLookOutRight');
  const lookInR = getBlendshapeScore(cats, 'eyeLookInRight');
  const lookUp = Math.max(
    getBlendshapeScore(cats, 'eyeLookUpLeft'),
    getBlendshapeScore(cats, 'eyeLookUpRight')
  );
  const lookDown = Math.max(
    getBlendshapeScore(cats, 'eyeLookDownLeft'),
    getBlendshapeScore(cats, 'eyeLookDownRight')
  );

  const horizontalGaze = Math.max(lookOutL, lookInL, lookOutR, lookInR);
  const verticalGaze = Math.max(lookUp, lookDown);
  const strongEyeDeviation =
    horizontalGaze > thresholds.gazeBlendThreshold || verticalGaze > thresholds.gazeBlendThreshold + 0.08;

  const gazeDeviated = !wellFramed || headTurned || strongEyeDeviation;

  let detail = 'Attention within configured threshold';
  if (!wellFramed) detail = 'Face positioned near edge of frame';
  else if (headTurned) detail = 'Sustained head orientation away from screen';
  else if (strongEyeDeviation) detail = 'Sustained eye gaze away from screen';

  return {
    faceStatus: 'Visible',
    faceCount: 1,
    inFrame: wellFramed,
    gazeDeviated,
    detail,
  };
}

export function checkVideoFrameObstructed(videoEl, canvasEl) {
  if (!videoEl || !canvasEl || videoEl.readyState < 2) return false;
  try {
    const ctx = canvasEl.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    canvasEl.width = 48;
    canvasEl.height = 36;
    ctx.drawImage(videoEl, 0, 0, 48, 36);
    const { data } = ctx.getImageData(0, 0, 48, 36);
    let sum = 0;
    let maxVal = 0;
    for (let i = 0; i < data.length; i += 16) {
      const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
      sum += lum;
      if (lum > maxVal) maxVal = lum;
    }
    const samples = data.length / 16;
    const avg = sum / Math.max(1, samples);
    return avg < 8 && maxVal < 18;
  } catch {
    return false;
  }
}
