import { analyzeImage, generateCongratulationMessage } from './gemini';
import { query } from '../config/database';
import { storeMemory } from './chroma';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export interface ImageAnalysisInput {
  userId: string;
  imageBuffer: Buffer;
  originalName: string;
  mimeType: string;
  farmingContext?: string;
}

export interface ImageAnalysisResult {
  diagnosisId: string;
  plantType?: string;
  growthStage?: string;
  conditionType: string;
  conditionName?: string;
  confidenceScore: number;
  isHarvest: boolean;
  recommendations?: string;
  congratulationMessage?: string;
}

export async function processImage(input: ImageAnalysisInput): Promise<ImageAnalysisResult> {
  try {
    // Save image to local storage
    const fileExtension = path.extname(input.originalName) || '.jpg';
    const fileName = `${uuidv4()}${fileExtension}`;
    const filePath = path.join(UPLOADS_DIR, fileName);
    
    fs.writeFileSync(filePath, input.imageBuffer);

    // Store image record
    const imageResult = await query(
      `INSERT INTO images (user_id, file_path, original_name, mime_type, file_size)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [input.userId, filePath, input.originalName, input.mimeType, input.imageBuffer.length]
    );
    const imageId = imageResult.rows[0].id;

    // Convert image to base64 for Gemini
    const base64Image = input.imageBuffer.toString('base64');

    // Analyze image with Gemini
    const analysis = await analyzeImage(base64Image, input.mimeType, input.farmingContext);

    // Store diagnosis
    const diagnosisResult = await query(
      `INSERT INTO diagnoses (image_id, user_id, plant_type, growth_stage, condition_type, condition_name, confidence_score, recommendations, is_harvest)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        imageId,
        input.userId,
        analysis.plantType || null,
        analysis.growthStage || null,
        analysis.conditionType,
        analysis.conditionName || null,
        analysis.confidenceScore,
        analysis.recommendations || null,
        analysis.isHarvest,
      ]
    );
    const diagnosisId = diagnosisResult.rows[0].id;

    // Generate congratulation message if harvest detected
    let congratulationMessage: string | undefined;
    if (analysis.isHarvest) {
      congratulationMessage = await generateCongratulationMessage({
        plantType: analysis.plantType,
        conditionName: analysis.conditionName,
      });

      // Update user's crops if harvest detected
      if (analysis.plantType) {
        await query(
          `INSERT INTO crops (user_id, crop_name, stage, harvest_date, notes)
           VALUES ($1, $2, 'harvested', CURRENT_DATE, $3)`,
          [input.userId, analysis.plantType, `Harvested with confidence ${analysis.confidenceScore}`]
        );
      }
    }

    // Store in memory for future context
    const memoryContent = analysis.isHarvest
      ? `Farmer harvested ${analysis.plantType || 'crops'} successfully! Confidence: ${analysis.confidenceScore}`
      : `Image analysis: ${analysis.plantType || 'Plant'} - ${analysis.conditionType} (${analysis.conditionName || 'unknown'})`;
    
    await storeMemory({
      userId: input.userId,
      content: memoryContent,
      metadata: {
        type: 'image_analysis',
        diagnosisId,
        imageId,
        conditionType: analysis.conditionType,
        isHarvest: analysis.isHarvest,
      },
    });

    // Update user's crops list
    if (analysis.plantType) {
      await query(
        `UPDATE users SET crops_cultivated = array_append(crops_cultivated, $1)
         WHERE id = $2 AND NOT ($1 = ANY(crops_cultivated))`,
        [analysis.plantType, input.userId]
      );
    }

    return {
      diagnosisId,
      plantType: analysis.plantType,
      growthStage: analysis.growthStage,
      conditionType: analysis.conditionType,
      conditionName: analysis.conditionName,
      confidenceScore: analysis.confidenceScore,
      isHarvest: analysis.isHarvest,
      recommendations: analysis.recommendations,
      congratulationMessage,
    };
  } catch (error) {
    console.error('Image processing error:', error);
    throw error;
  }
}

export async function getUserImageHistory(userId: string, limit: number = 20, offset: number = 0) {
  const result = await query(
    `SELECT d.*, i.original_name, i.file_path, i.mime_type, i.file_size, i.created_at as image_uploaded_at
     FROM diagnoses d
     JOIN images i ON d.image_id = i.id
     WHERE d.user_id = $1
     ORDER BY d.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const countResult = await query(
    `SELECT COUNT(*) as total FROM diagnoses WHERE user_id = $1`,
    [userId]
  );

  return {
    data: result.rows,
    total: parseInt(countResult.rows[0].total),
    limit,
    offset,
  };
}

export default {
  processImage,
  getUserImageHistory,
};
